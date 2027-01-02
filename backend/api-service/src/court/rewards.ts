import { and, desc, eq, gt, inArray, sql } from 'drizzle-orm'
import { jurorAvatars, courtPasses, jurorProfiles } from '../db/schema'
import type { DB } from '../db/client'
import { DAY_MS } from './rules'

// The weekly race, badges, streaks and Court Passes. Everything here is counted from real votes on the
// server, so nothing the phone sends can move a ranking.

export const WEEK_MS = 7 * DAY_MS
// The Jury Score. It pays for taking part, explaining and turning up, and never for agreeing with the
// majority: that would teach people to guess the crowd instead of judging the case.
export const POINTS_PER_VOTE = 5
export const POINTS_PER_EXPLANATION = 5
export const POINTS_PER_DAY = 10
/** Past these in a day, more votes and explanations still count for the case, just not for points. */
export const SCORED_VOTES_PER_DAY = 10
export const SCORED_EXPLANATIONS_PER_DAY = 3
/** Shorter than this isn't an explanation. */
export const EXPLANATION_MIN = 40
/** Fewer votes than this can't win the week. */
export const MIN_WEEK_VOTES = 5
export const WINNERS = 3

export const AD_PASS_MS = 30 * 60_000
export const AD_PASSES_PER_DAY = 2
export const STREAK_EVERY = 7
export const WEEK_PASS_MS = WEEK_MS

/** Monday, midnight UTC: the same clock Case of the Day runs on. */
export function weekStart(now = Date.now()): Date {
  // 1970-01-05 was a Monday.
  const monday = 4 * DAY_MS
  return new Date(Math.floor((now - monday) / WEEK_MS) * WEEK_MS + monday)
}

/** Days in a row with a vote. Today still counts as alive until it's over. */
export function streakOf(days: number[], today: number): { streak: number; votedToday: boolean; startedOn: number | null } {
  const voted = new Set(days)
  const votedToday = voted.has(today)
  let day = votedToday ? today : today - 1
  let streak = 0
  while (voted.has(day)) {
    streak += 1
    day -= 1
  }
  return { streak, votedToday, startedOn: streak ? day + 1 : null }
}

export interface Tallied {
  cases: number
  firsts: number
  recentCounted: number
  recentMatched: number
  flips: number
  flipped: number
  calls: number
  mountains: number
  filed: number
  aftermaths: number
  bestStreak: number
  wins: number
}

export interface Badge {
  id: string
  name: string
  how: string
  progress: number
  goal: number
  earned: boolean
}

/** What each badge takes. `progress` never passes `goal`, so the app can draw it as a bar. */
export function badgesFor(t: Tallied): Badge[] {
  const badge = (id: string, name: string, how: string, count: number, goal: number, also = true): Badge => ({
    id,
    name,
    how,
    progress: Math.min(count, goal),
    goal,
    earned: count >= goal && also,
  })
  const share = (n: number, of: number) => (of ? n / of : 0)
  return [
    badge('holdout', 'The Holdout', 'Vote against the majority in 6 of your last 10 cases.', t.recentCounted - t.recentMatched, 6, t.recentCounted >= 10),
    badge('first', 'First to the Stand', 'Be the first juror to vote on 5 cases.', t.firsts, 5),
    badge('streak', 'Perfect Attendance', 'Vote 7 days in a row.', t.bestStreak, 7),
    badge('open-mind', 'Open Mind', 'Flip your vote 5 times after hearing both sides.', t.flipped, 5),
    badge('stone', 'Set in Stone', 'Hear both sides 10 times and keep your vote on at least 9.', t.flips, 10, share(t.flips - t.flipped, t.flips) >= 0.9),
    badge('drama', 'Drama Detector', 'Make 10 calls and pick Mountain at least 7 in 10.', t.calls, 10, share(t.mountains, t.calls) >= 0.7),
    badge('chill', 'Unbothered', 'Make 10 calls and pick Molehill at least 7 in 10.', t.calls, 10, share(t.calls - t.mountains, t.calls) >= 0.7),
    badge('filer', 'Frequent Filer', 'File 3 cases of your own.', t.filed, 3),
    badge('bench', 'Seat Warmer', 'Vote on 50 cases.', t.cases, 50),
    badge('veteran', 'The Veteran', 'Vote on 100 cases.', t.cases, 100),
    badge('closure', 'Closure', 'Tell the jury what happened after a verdict.', t.aftermaths, 1),
    badge('champ', 'Weekly Champ', 'Finish a week in the top 3.', t.wins, 1),
  ]
}

export async function badgeCounts(db: DB, userId: string): Promise<Omit<Tallied, 'bestStreak'>> {
  const rows = (
    await db.execute(sql`
      with mine as (select * from api.votes where user_id = ${userId}),
      recent as (select matched from api.juror_results where user_id = ${userId} order by created_at desc, case_id limit 10)
      select
        (select count(*) from mine) as cases,
        (select count(*) from mine m where not exists (
          select 1 from api.votes o where o.case_id = m.case_id and (o.created_at, o.user_id) < (m.created_at, m.user_id)
        ) and exists (select 1 from api.votes o where o.case_id = m.case_id and o.user_id <> m.user_id)) as firsts,
        (select count(*) from recent) as recent_counted,
        (select count(*) from recent where matched) as recent_matched,
        (select count(*) from mine where first_choice is not null) as flips,
        (select count(*) from mine where first_choice is not null and first_choice <> choice) as flipped,
        (select count(*) from mine where scale is not null) as calls,
        (select count(*) from mine where scale = 'mountain') as mountains,
        (select count(*) from api.cases where author_id = ${userId}) as filed,
        (select count(*) from api.case_details where user_id = ${userId} and kind = 'aftermath') as aftermaths,
        (select count(*) from api.court_passes where user_id = ${userId} and source = 'week') as wins`)
  ).rows as Record<string, unknown>[]
  const r = rows[0] ?? {}
  const n = (key: string) => Number(r[key] ?? 0)
  return {
    cases: n('cases'),
    firsts: n('firsts'),
    recentCounted: n('recent_counted'),
    recentMatched: n('recent_matched'),
    flips: n('flips'),
    flipped: n('flipped'),
    calls: n('calls'),
    mountains: n('mountains'),
    filed: n('filed'),
    aftermaths: n('aftermaths'),
    wins: n('wins'),
  }
}

/** UTC day numbers this person voted on, newest first. */
export async function votedDays(db: DB, userId: string): Promise<number[]> {
  const rows = (
    await db.execute(sql`select distinct floor(extract(epoch from created_at) / 86400)::int as day from api.votes where user_id = ${userId} order by day desc limit 400`)
  ).rows as { day: number }[]
  return rows.map((r) => Number(r.day))
}

export function longestStreak(days: number[]): number {
  const sorted = [...new Set(days)].sort((a, b) => a - b)
  let best = 0
  let run = 0
  sorted.forEach((d, i) => {
    run = i > 0 && sorted[i - 1] === d - 1 ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

export interface Standing {
  user_id: string
  nickname: string
  score: number
  votes: number
  days: number
  explanations: number
}

/**
 * Jury Scores between two moments, best first. Only cases open to everyone count, so nobody can climb
 * on private cases with friends, and hidden explanations earn nothing.
 */
export async function standings(db: DB, start: Date, end: Date, only?: string): Promise<Standing[]> {
  const from = sql`${start.toISOString()}::timestamptz`
  const to = sql`${end.toISOString()}::timestamptz`
  const rows = (
    await db.execute(sql`
      with open_cases as (select id from api.cases where is_public or daily_day is not null or flagged_fiction),
      v as (
        select v.user_id, (v.created_at at time zone 'UTC')::date as day, count(*) as n
        from api.votes v join open_cases o on o.id = v.case_id
        where v.created_at >= ${from} and v.created_at < ${to} group by 1, 2
      ),
      e as (
        select s.user_id, (s.created_at at time zone 'UTC')::date as day, count(*) as n
        from api.statements s join open_cases o on o.id = s.case_id
        where s.created_at >= ${from} and s.created_at < ${to} and not s.hidden and char_length(s.text) >= ${EXPLANATION_MIN} group by 1, 2
      ),
      vt as (select user_id, sum(n) as votes, count(*) as days, sum(least(n, ${SCORED_VOTES_PER_DAY}::int)) as scored from v group by user_id),
      et as (select user_id, sum(n) as told, sum(least(n, ${SCORED_EXPLANATIONS_PER_DAY}::int)) as scored from e group by user_id)
      select p.user_id, p.nickname, vt.votes::int as votes, vt.days::int as days, coalesce(et.told, 0)::int as explanations,
        (vt.scored * ${POINTS_PER_VOTE}::int + vt.days * ${POINTS_PER_DAY}::int + coalesce(et.scored, 0) * ${POINTS_PER_EXPLANATION}::int)::int as score
      from vt join api.juror_profiles p on p.user_id = vt.user_id
      left join et on et.user_id = vt.user_id
      where ${only ? sql`p.user_id = ${only}` : sql`p.listed and not p.held and not exists (select 1 from api.account_status a where a.user_id = p.user_id and a.banned)`}`)
  ).rows as unknown as Standing[]
  return rank(rows.map((x) => ({ ...x, score: Number(x.score), votes: Number(x.votes), days: Number(x.days), explanations: Number(x.explanations) })))
}

/** Highest score first. A tie goes to whoever turned up on more days, then to the name, so the order never jumps about. */
export function rank(rows: Standing[]): Standing[] {
  return [...rows].sort((a, b) => b.score - a.score || b.days - a.days || a.nickname.localeCompare(b.nickname))
}

export const winnersOf = (rows: Standing[]) => rows.filter((x) => x.votes >= MIN_WEEK_VOTES).slice(0, WINNERS)

/** Hands over the prize for last week's race. Safe to call often: each week pays out once. */
export async function payLastWeek(db: DB, userId: string): Promise<void> {
  const start = weekStart()
  const lastStart = new Date(start.getTime() - WEEK_MS)
  const ref = `week-${lastStart.toISOString().slice(0, 10)}`
  const [paid] = await db
    .select({ ref: courtPasses.ref })
    .from(courtPasses)
    .where(and(eq(courtPasses.user_id, userId), eq(courtPasses.ref, ref)))
  if (paid) return
  // Most people didn't vote enough to win, and this is much cheaper than ranking everyone.
  const [mine] = await standings(db, lastStart, start, userId)
  if (!mine || mine.votes < MIN_WEEK_VOTES) return
  if (winnersOf(await standings(db, lastStart, start)).some((w) => w.user_id === userId)) await grantPass(db, userId, 'week', ref, WEEK_PASS_MS)
}

const ALL_TIME = new Date(0)

export const allTime = (db: DB, only?: string) => standings(db, ALL_TIME, new Date(Date.now() + DAY_MS), only)

/** When this person's Court Pass runs out, or null without one. */
export async function passUntil(db: DB, userId: string): Promise<Date | null> {
  const [row] = await db
    .select({ expires_at: courtPasses.expires_at })
    .from(courtPasses)
    .where(and(eq(courtPasses.user_id, userId), gt(courtPasses.expires_at, sql`now()`)))
    .orderBy(desc(courtPasses.expires_at))
    .limit(1)
  return row?.expires_at ?? null
}

/** Adds time on top of a pass that's still running. False when `ref` already paid out. */
export async function grantPass(db: DB, userId: string, source: 'ad' | 'week', ref: string, ms: number): Promise<boolean> {
  const running = await passUntil(db, userId)
  const from = Math.max(Date.now(), running?.getTime() ?? 0)
  const done = await db
    .insert(courtPasses)
    .values({ user_id: userId, source, ref, expires_at: new Date(from + ms) })
    .onConflictDoNothing()
    .returning({ ref: courtPasses.ref })
  return done.length > 0
}

export async function adPassesUsed(db: DB, userId: string): Promise<number> {
  const day = Math.floor(Date.now() / DAY_MS)
  const refs = Array.from({ length: AD_PASSES_PER_DAY }, (_, i) => `ad-${day}-${i}`)
  const rows = await db
    .select({ ref: courtPasses.ref })
    .from(courtPasses)
    .where(and(eq(courtPasses.user_id, userId), inArray(courtPasses.ref, refs)))
  return rows.length
}

/** The next free ad slot today. The slot is part of the key, so two taps at once can't both win it. */
export const adPassRef = (used: number) => `ad-${Math.floor(Date.now() / DAY_MS)}-${used}`

export async function avatarsOf(db: DB, ids: string[]): Promise<Map<string, unknown>> {
  if (!ids.length) return new Map()
  const rows = await db.select().from(jurorAvatars).where(inArray(jurorAvatars.user_id, ids))
  return new Map(rows.map((r) => [r.user_id, r.parts]))
}

export async function usernameOf(db: DB, userId: string): Promise<{ nickname: string; held: boolean; listed: boolean } | null> {
  const [row] = await db
    .select({ nickname: jurorProfiles.nickname, held: jurorProfiles.held, listed: jurorProfiles.listed })
    .from(jurorProfiles)
    .where(eq(jurorProfiles.user_id, userId))
  return row ?? null
}
