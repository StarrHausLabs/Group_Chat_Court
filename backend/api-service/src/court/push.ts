import { and, eq, inArray, sql, type SQL } from 'drizzle-orm'
import type { Context } from 'hono'
import type { DB } from '../db/client'
import { blocks, cases, pushPrefs, pushes, votes } from '../db/schema'
import type { Bindings, HonoEnv } from '../env'

const API = 'https://api.onesignal.com/notifications'

export const PUSH_KINDS = ['verdict', 'answered', 'expiring', 'aftermath'] as const
export type PushKind = (typeof PUSH_KINDS)[number]
export type PushPrefs = Record<PushKind, boolean>

const EVERYTHING_ON: PushPrefs = { verdict: true, answered: true, expiring: true, aftermath: true }

/** Hours before a summons runs out that the filer hears about it. */
export const EXPIRING_LEAD_HOURS = 6

const HEADINGS = {
  verdict: 'The verdict is in',
  expiring: 'Your summons runs out soon',
  answered: 'The other side has answered',
  declined: 'Your summons was declined',
  private: 'The other side asked to keep it private',
  made_up: 'Your case left public view',
  needs_info: 'Jurors need more info',
  more_info: 'New evidence',
  evidence: 'New evidence',
  late: 'New evidence after the verdict',
  aftermath: 'The aftermath is in',
}

const BODIES: Record<keyof typeof HEADINGS, (title: string) => string> = {
  verdict: (title) => `“${title}” See what the jury decided.`,
  expiring: (title) => `“${title}” Under ${EXPIRING_LEAD_HOURS} hours left. Send the link again?`,
  answered: (title) => `“${title}” Both stories are in and voting is open.`,
  declined: (title) => `“${title}” Cancel it, or go on with one side.`,
  private: (title) => `“${title}” Your case can’t be made public now.`,
  made_up: (title) => `Jurors thought “${title}” was made up. You still have it, and friends can still join.`,
  needs_info: (title) => `“${title}” Something’s missing. Add details before voting ends.`,
  more_info: (title) => `“${title}” See what’s new, then vote.`,
  evidence: (title) => `“${title}” See what was just added to the case.`,
  late: (title) => `“${title}” The verdict stands, but there’s more to the story.`,
  aftermath: (title) => `“${title}” Find out what happened after the verdict.`,
}

interface Message {
  users: string[]
  what: keyof typeof HEADINGS
  caseID: string
  title: string
  at?: Date
}

function keysOf(env: Bindings): { app: string; key: string } | null {
  if (env.ONESIGNAL_APP_ID && env.ONESIGNAL_REST_API_KEY) return { app: env.ONESIGNAL_APP_ID, key: env.ONESIGNAL_REST_API_KEY }
  console.warn('push skipped: OneSignal is not set up for this deploy')
  return null
}

/** Sends or schedules one push. Returns its id, or null when nobody can receive it. */
async function deliver(env: Bindings, m: Message): Promise<string | null> {
  const keys = keysOf(env)
  if (!keys || m.users.length === 0) return null
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { authorization: `Key ${keys.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        app_id: keys.app,
        include_aliases: { external_id: m.users },
        target_channel: 'push',
        headings: { en: HEADINGS[m.what] },
        contents: { en: BODIES[m.what](m.title) },
        data: { path: `/case/${m.caseID}` },
        ...(m.at ? { send_after: m.at.toISOString() } : {}),
      }),
    })
    const body = (await res.json().catch(() => ({}))) as { id?: string; errors?: unknown }
    if (res.ok && body.id) return body.id
    console.warn('push not sent', res.status, m.what, JSON.stringify(body.errors ?? '').slice(0, 200))
  } catch (err) {
    console.warn('push failed', m.what, err instanceof Error ? err.message : 'unknown')
  }
  return null
}

async function cancel(env: Bindings, ids: string[]): Promise<void> {
  const keys = ids.length ? keysOf(env) : null
  if (!keys) return
  for (const id of ids) {
    try {
      const res = await fetch(`${API}/${id}?app_id=${keys.app}`, { method: 'DELETE', headers: { authorization: `Key ${keys.key}` } })
      if (!res.ok) console.warn('push not cancelled', res.status)
    } catch (err) {
      console.warn('push cancel failed', err instanceof Error ? err.message : 'unknown')
    }
  }
}

function later(c: Context<HonoEnv>, work: Promise<void>): void {
  c.executionCtx.waitUntil(work.catch((err) => console.error('push work failed', err instanceof Error ? err.message : 'unknown')))
}

export async function prefsOf(db: DB, userId: string): Promise<PushPrefs> {
  const [row] = await db.select().from(pushPrefs).where(eq(pushPrefs.user_id, userId))
  return row ? { verdict: row.verdict, answered: row.answered, expiring: row.expiring, aftermath: row.aftermath } : EVERYTHING_ON
}

interface Due {
  case_id: string
  user_id: string
  kind: 'verdict' | 'expiring'
  at: string
  title: string
}

/** Everything that should be scheduled and isn't yet, for one person or one case. */
async function dueFor(db: DB, who: { userId?: string; caseID?: string }): Promise<Due[]> {
  const only = (user: SQL, id: SQL) => and(who.userId ? sql`${user} = ${who.userId}` : undefined, who.caseID ? sql`${id} = ${who.caseID}` : undefined) ?? sql`false`
  const found = await db.execute(sql`
    select d.case_id, d.user_id, d.kind, d.at, d.title from (
      select c.id as case_id, u.user_id, 'verdict' as kind, c.closes_at as at, c.title
      from api.cases c
      join (
        select id as case_id, author_id as user_id from api.cases
        union select id, defendant_id from api.cases where defendant_id is not null
        union select case_id, user_id from api.votes
      ) u on u.case_id = c.id
      where c.ruling is null and not c.hidden and not c.paused and c.opened_at is not null and ${only(sql`u.user_id`, sql`c.id`)}
      union all
      select c.id, c.author_id, 'expiring', s.expires_at - make_interval(hours => ${EXPIRING_LEAD_HOURS}::int), c.title
      from api.summonses s join api.cases c on c.id = s.case_id
      where s.status = 'pending' and c.opened_at is null and not c.hidden and not c.paused and ${only(sql`c.author_id`, sql`c.id`)}
    ) d
    left join api.push_prefs p on p.user_id = d.user_id
    where d.user_id is not null and d.at > now() + interval '1 minute' and d.at < now() + interval '29 days'
      and case d.kind when 'verdict' then coalesce(p.verdict, true) else coalesce(p.expiring, true) end
      and not exists (select 1 from api.pushes x where x.case_id = d.case_id and x.user_id = d.user_id and x.kind = d.kind)
    order by d.at
    limit 40`)
  return found.rows as unknown as Due[]
}

async function plan(env: Bindings, db: DB, who: { userId?: string; caseID?: string }): Promise<void> {
  if (!keysOf(env)) return
  for (const due of await dueFor(db, who)) {
    // The row comes first, so two requests at once can't schedule the same push twice.
    const [mine] = await db.insert(pushes).values({ case_id: due.case_id, user_id: due.user_id, kind: due.kind }).onConflictDoNothing().returning({ id: pushes.case_id })
    if (!mine) continue
    const row = and(eq(pushes.case_id, due.case_id), eq(pushes.user_id, due.user_id), eq(pushes.kind, due.kind))
    const id = await deliver(env, { users: [due.user_id], what: due.kind, caseID: due.case_id, title: due.title, at: new Date(due.at) })
    if (!id) {
      await db.delete(pushes).where(row)
      continue
    }
    const kept = await db.update(pushes).set({ push_id: id }).where(row).returning({ id: pushes.case_id })
    // The case was closed, hidden or deleted while this was being scheduled.
    if (!kept.length) await cancel(env, [id])
  }
}

/** Schedules what's coming up. There are no timers here, so OneSignal holds each push until its time. */
export function planPushes(c: Context<HonoEnv>, db: DB, who: { userId: string } | { caseID: string }): void {
  later(c, plan(c.env, db, who))
}

/** Calls off pushes that no longer apply. Await it before deleting a case or an account. */
export async function dropPushes(c: Context<HonoEnv>, db: DB, where: { caseID?: string; userId?: string; authorID?: string; kinds?: PushKind[] }): Promise<void> {
  if (!where.caseID && !where.userId && !where.authorID) return
  const gone = await db
    .delete(pushes)
    .where(
      and(
        where.caseID ? eq(pushes.case_id, where.caseID) : undefined,
        where.userId ? eq(pushes.user_id, where.userId) : undefined,
        where.authorID ? inArray(pushes.case_id, db.select({ id: cases.id }).from(cases).where(eq(cases.author_id, where.authorID))) : undefined,
        where.kinds ? inArray(pushes.kind, where.kinds) : undefined,
      ),
    )
    .returning({ id: pushes.push_id })
  later(c, cancel(c.env, gone.flatMap((g) => (g.id ? [g.id] : []))))
}

/** Tells the filer what the other side did with the summons. */
export async function pushFiler(c: Context<HonoEnv>, db: DB, caseID: string, what: 'answered' | 'declined' | 'private' | 'made_up'): Promise<void> {
  const [row] = await db.select({ author: cases.author_id, title: cases.title, paused: cases.paused }).from(cases).where(eq(cases.id, caseID))
  if (!row?.author) return
  if (what !== 'private' && what !== 'made_up') await dropPushes(c, db, { caseID, kinds: ['expiring'] })
  if (what === 'answered') planPushes(c, db, { caseID })
  if (row.paused || !(await prefsOf(db, row.author)).answered) return
  later(c, deliver(c.env, { users: [row.author], what, caseID, title: row.title }).then(() => undefined))
}

/** A side closed the voting by hand: tells everyone else who has been waiting on it. */
export async function pushVerdictNow(c: Context<HonoEnv>, db: DB, caseID: string, closedBy: string): Promise<void> {
  const [row] = await db.select({ author: cases.author_id, defendant: cases.defendant_id, title: cases.title, paused: cases.paused }).from(cases).where(eq(cases.id, caseID))
  if (!row || row.paused) return
  const jurors = await db.select({ id: votes.user_id }).from(votes).where(eq(votes.case_id, caseID))
  const everyone = [...new Set([row.author, row.defendant, ...jurors.map((j) => j.id)])].filter((id): id is string => Boolean(id) && id !== closedBy)
  if (!everyone.length) return
  const off = await db.select({ id: pushPrefs.user_id }).from(pushPrefs).where(and(inArray(pushPrefs.user_id, everyone), eq(pushPrefs.verdict, false)))
  const muted = new Set(off.map((o) => o.id))
  later(c, deliver(c.env, { users: everyone.filter((id) => !muted.has(id)), what: 'verdict', caseID, title: row.title }).then(() => undefined))
}

/** Jurors want more info, or a side just added some. Follows the same switch as "the other side has answered". */
export async function pushInfo(c: Context<HonoEnv>, db: DB, row: { id: string; title: string; paused: boolean }, what: 'needs_info' | 'more_info', to: (string | null)[]): Promise<void> {
  const everyone = [...new Set(to)].filter((id): id is string => Boolean(id))
  if (row.paused || !everyone.length) return
  const off = await db.select({ id: pushPrefs.user_id }).from(pushPrefs).where(and(inArray(pushPrefs.user_id, everyone), eq(pushPrefs.answered, false)))
  const muted = new Set(off.map((o) => o.id))
  later(c, deliver(c.env, { users: everyone.filter((id) => !muted.has(id)), what, caseID: row.id, title: row.title }).then(() => undefined))
}

/** A side added to a case: everyone who already judged it, and the other side, hears about it. */
export async function pushUpdate(c: Context<HonoEnv>, db: DB, caseID: string, toldBy: string, what: 'evidence' | 'late' | 'aftermath'): Promise<void> {
  const [row] = await db.select({ author: cases.author_id, defendant: cases.defendant_id, title: cases.title, paused: cases.paused, hidden: cases.hidden }).from(cases).where(eq(cases.id, caseID))
  if (!row || row.paused || row.hidden) return
  const jurors = await db.select({ id: votes.user_id }).from(votes).where(eq(votes.case_id, caseID))
  const everyone = [...new Set([row.author, row.defendant, ...jurors.map((j) => j.id)])].filter((id): id is string => Boolean(id) && id !== toldBy)
  if (!everyone.length) return
  const [off, blocked] = await Promise.all([
    db.select({ id: pushPrefs.user_id }).from(pushPrefs).where(and(inArray(pushPrefs.user_id, everyone), eq(pushPrefs.aftermath, false))),
    db.select({ id: blocks.user_id }).from(blocks).where(and(inArray(blocks.user_id, everyone), eq(blocks.blocked_id, toldBy))),
  ])
  const skip = new Set([...off, ...blocked].map((o) => o.id))
  later(c, deliver(c.env, { users: everyone.filter((id) => !skip.has(id)), what, caseID, title: row.title }).then(() => undefined))
}
