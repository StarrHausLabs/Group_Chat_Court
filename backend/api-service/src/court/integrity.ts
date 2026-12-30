import { and, count, countDistinct, eq, gt, sql } from 'drizzle-orm'
import type { Context } from 'hono'
import type { DB } from '../db/client'
import { accountDevices, appSettings, storyFlags, votes } from '../db/schema'
import type { HonoEnv } from '../env'
import { DAY_MS, HOUR_MS } from './rules'
import { flag } from './safety'

// One person, one vote. Nothing here can prove someone is a real person, so it makes cheating slow and
// visible instead: a confirmed email, one vote per phone, a speed limit, and a flag to the owner.

export interface Refused {
  status: 400 | 403 | 429
  body: { error: string; message: string }
}

export const ACCOUNTS_PER_DEVICE = 3
/** Faster than anyone reads a case. */
export const MIN_GAP_MS = 2000
export const VOTES_PER_10_MIN = 30

const DEVICE = /^[a-f0-9-]{16,64}$/i

/** A random code the app makes once per phone. It says nothing about the phone or the person. */
export function deviceOf(c: Context<HonoEnv>): string | null {
  const value = c.req.header('x-court-device') ?? ''
  return DEVICE.test(value) ? value.toLowerCase() : null
}

export async function isVerified(db: DB, userId: string): Promise<boolean> {
  const rows = (await db.execute(sql`select "emailVerified" as ok from "auth"."user" where id = ${userId}`)).rows as { ok: boolean }[]
  return rows[0]?.ok === true
}

/** On unless the owner turned it off, for the day the confirmation emails stop arriving. */
async function emailRequired(db: DB): Promise<boolean> {
  const [row] = await db.select({ enabled: appSettings.enabled }).from(appSettings).where(eq(appSettings.key, 'verified_only'))
  return row?.enabled !== false
}

/** Voting, filing, commenting and flagging are for confirmed accounts. Reading isn't. */
export async function needsEmail(db: DB, userId: string): Promise<Refused | null> {
  if (!(await emailRequired(db)) || (await isVerified(db, userId))) return null
  return { status: 403, body: { error: 'verify_email', message: 'Confirm your email first. It’s how we keep the jury to real people.' } }
}

export async function rememberDevice(c: Context<HonoEnv>, db: DB, userId: string): Promise<void> {
  const device = deviceOf(c)
  if (device) await db.insert(accountDevices).values({ user_id: userId, device }).onConflictDoNothing()
}

/** The checks before a ballot. The database has the last word on duplicates. */
export async function canVote(c: Context<HonoEnv>, db: DB, userId: string, sides: (string | null)[]): Promise<Refused | null> {
  const device = deviceOf(c)
  if (!device) return { status: 400, body: { error: 'update', message: 'Update the app to vote.' } }
  const email = await needsEmail(db, userId)
  if (email) return email

  await rememberDevice(c, db, userId)
  const seen = await db.select({ user_id: accountDevices.user_id }).from(accountDevices).where(eq(accountDevices.device, device)).orderBy(accountDevices.first_seen, accountDevices.user_id)
  if (seen.findIndex((s) => s.user_id === userId) >= ACCOUNTS_PER_DEVICE) {
    await suspect(c, db, userId, `Account number ${seen.length} to vote from the same phone.`)
    return { status: 403, body: { error: 'too_many_accounts', message: 'Too many accounts have voted from this phone. One person, one account.' } }
  }

  if (seen.some((s) => sides.includes(s.user_id))) {
    await suspect(c, db, userId, 'Tried to vote on a case from a phone that belongs to one of its two sides.')
    return { status: 403, body: { error: 'forbidden', message: 'This phone belongs to someone in the case, so it can’t vote on it.' } }
  }

  const since = new Date(Date.now() - HOUR_MS / 6)
  const [recent] = await db
    .select({ n: count(), last: sql<string | null>`max(${votes.created_at})` })
    .from(votes)
    .where(and(eq(votes.user_id, userId), gt(votes.created_at, since)))
  if (recent?.last && Date.now() - new Date(recent.last).getTime() < MIN_GAP_MS) {
    return { status: 429, body: { error: 'slow_down', message: 'Hold on. Give this case a read first.' } }
  }
  if ((recent?.n ?? 0) >= VOTES_PER_10_MIN) {
    await suspect(c, db, userId, `More than ${VOTES_PER_10_MIN} votes in 10 minutes.`)
    return { status: 429, body: { error: 'slow_down', message: 'That’s a lot of votes very fast. Take a break and come back in a few minutes.' } }
  }
  return null
}

/** Puts a possible bot or fake account in front of the owner, once a day at most. A person decides. */
export async function suspect(c: Context<HonoEnv>, db: DB, userId: string, why: string): Promise<void> {
  const day = Math.floor(Date.now() / DAY_MS)
  const first = await db
    .insert(appSettings)
    .values({ key: `suspect-${userId}-${day}`, enabled: true })
    .onConflictDoNothing()
    .returning({ key: appSettings.key })
  if (!first.length) return
  await flag(c, db, {
    kind: 'person',
    source: 'auto',
    authorID: userId,
    excerpt: 'Possible bot or fake account',
    outcome: 'held',
    category: 'bot',
    reason: why,
    priority: 'high',
    status: 'open',
  })
}

// ── "This story is made up" ────────────────────────────────────────────────

export const FLAGS_TO_HIDE = 5
/** And at least this share of the jury, so a popular case can't be sunk by five people. */
export const FLAG_SHARE = 0.25
export const FLAGS_PER_DAY = 3
export const FLAG_MIN_VOTES = 5
export const FLAG_MIN_AGE_MS = 3 * DAY_MS
/** Flags the owner overturned before someone loses the button. */
export const WRONG_FLAGS = 3

export const flagsNeeded = (jurors: number) => Math.max(FLAGS_TO_HIDE, Math.ceil(jurors * FLAG_SHARE))

/** Who may flag: someone who read and voted on this case, with a track record, a few times a day. */
export async function canFlagStory(db: DB, userId: string, caseId: string): Promise<string | null> {
  const [r] = (
    await db.execute(sql`
      select
        exists (select 1 from api.votes where case_id = ${caseId} and user_id = ${userId}) as voted,
        (select count(*) from api.votes where user_id = ${userId})::int as votes,
        (select min(created_at) from api.votes where user_id = ${userId}) as since,
        (select count(*) from api.story_flags where user_id = ${userId} and created_at > now() - interval '1 day')::int as today,
        (select count(*) from api.story_flags f join api.cases c on c.id = f.case_id where f.user_id = ${userId} and c.flags_cleared)::int as wrong`)
  ).rows as { voted: boolean; votes: number; since: string | null; today: number; wrong: number }[]
  if (!r?.voted) return 'Vote on this case first, then you can flag it.'
  if (Number(r.votes) < FLAG_MIN_VOTES || !r.since || Date.now() - new Date(r.since).getTime() < FLAG_MIN_AGE_MS) {
    return `Flagging opens after ${FLAG_MIN_VOTES} votes and 3 days on the jury.`
  }
  if (Number(r.wrong) >= WRONG_FLAGS) return 'Several of your flags were overturned, so you can’t flag stories anymore. You can still report a case.'
  if (Number(r.today) >= FLAGS_PER_DAY) return `You can flag ${FLAGS_PER_DAY} stories a day. Come back tomorrow.`
  return null
}

/** Different phones, not just different accounts. */
export async function flagCount(db: DB, caseId: string): Promise<number> {
  const [row] = await db.select({ n: countDistinct(storyFlags.device) }).from(storyFlags).where(eq(storyFlags.case_id, caseId))
  return row?.n ?? 0
}
