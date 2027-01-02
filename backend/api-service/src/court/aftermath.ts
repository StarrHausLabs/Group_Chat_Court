import { and, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm'
import type { DB } from '../db/client'
import { caseDetails, cases, reports } from '../db/schema'
import { notBlocked, type CaseRow, type Verdict } from './cases'
import { DAY_MS } from './rules'
import { monthRange } from './calendar'

// What happened after the verdict, told once by each side, and what a juror's month added up to.

export const AFTERMATH_MAX = 500
/** When the filer is asked how it turned out, in days after voting closed. */
const ASK_FROM = 1
const ASK_UNTIL = 7
const SHOWN_DAYS = 14
const SHOWN = 5
/** Fewer votes than this and a close split is just a quiet case. */
export const MIN_SPLIT_VOTES = 10

/** A side can tell it once the jury has decided and the judge didn't find it too serious to joke about. */
export const canHaveAftermath = (row: CaseRow) =>
  row.ruling !== null && row.verdict !== null && !(row.verdict as Verdict).serious && !row.paused && !row.hidden && row.author_id !== null

/** Which of these cases the filer should be asked about: decided a day to a week ago, nothing told yet. */
export async function dueForAftermath(db: DB, rows: CaseRow[], userId: string): Promise<Set<string>> {
  const now = Date.now()
  const ids = rows
    .filter((r) => r.author_id === userId && canHaveAftermath(r) && r.closes_at && now - r.closes_at.getTime() > ASK_FROM * DAY_MS && now - r.closes_at.getTime() < ASK_UNTIL * DAY_MS)
    .map((r) => r.id)
  if (!ids.length) return new Set()
  const told = await db
    .select({ id: caseDetails.case_id })
    .from(caseDetails)
    .where(and(inArray(caseDetails.case_id, ids), eq(caseDetails.kind, 'aftermath'), eq(caseDetails.side, 'a')))
  const done = new Set(told.map((t) => t.id))
  return new Set(ids.filter((id) => !done.has(id)))
}

/** Cases with something new on them in the last two days: "New evidence". */
export async function newEvidence(db: DB, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set()
  const rows = await db
    .select({ id: caseDetails.case_id })
    .from(caseDetails)
    .where(and(inArray(caseDetails.case_id, ids), eq(caseDetails.kind, 'detail'), sql`${caseDetails.created_at} > now() - interval '2 days'`))
  return new Set(rows.map((r) => r.id))
}

/** Recent aftermaths this person may read, the ones they voted on first. */
export async function recentAftermaths(db: DB, userId: string) {
  const voted = sql<boolean>`exists (select 1 from api.votes v where v.case_id = ${cases.id} and v.user_id = ${userId})`
  const member = sql`exists (select 1 from api.case_members m where m.case_id = ${cases.id} and m.user_id = ${userId})`
  const at = sql<string>`max(${caseDetails.created_at})`
  const rows = await db
    .select({ id: cases.id, title: cases.title, category: cases.category, voted, at })
    .from(caseDetails)
    .innerJoin(cases, eq(cases.id, caseDetails.case_id))
    .where(
      and(
        eq(caseDetails.kind, 'aftermath'),
        sql`${caseDetails.created_at} > now() - make_interval(days => ${SHOWN_DAYS}::int)`,
        isNotNull(cases.ruling),
        eq(cases.hidden, false),
        eq(cases.paused, false),
        notBlocked(userId),
        sql`(${cases.is_public} or ${member})`,
        sql`${cases.author_id} is distinct from ${userId}`,
        sql`not exists (select 1 from ${reports} where ${reports.case_id} = ${cases.id} and ${reports.user_id} = ${userId})`,
      ),
    )
    .groupBy(cases.id)
    .orderBy(desc(voted), desc(at))
    .limit(SHOWN)
  return rows.map((r) => ({ ...r, at: new Date(r.at), voted: Boolean(r.voted) }))
}

/** The closest call among public cases decided in the last week. Real votes only, and only with enough of them. */
export async function greatDivide(db: DB, userId: string): Promise<{ id: string; title: string; votes: number; top: number; second: number } | null> {
  const rows = (
    await db.execute(sql`
      with closed as (
        select ${cases.id} as id, ${cases.title} as title from ${cases}
        where ${cases.is_public} and not ${cases.hidden} and not ${cases.paused} and ${cases.ruling} is not null
          and ${cases.closes_at} > now() - interval '7 days' and ${cases.closes_at} <= now() and ${notBlocked(userId)}
      ),
      n as (select v.case_id, v.choice, count(*) as n from api.votes v join closed c on c.id = v.case_id where v.choice in ('side_a', 'side_b', 'both', 'no_one') group by 1, 2),
      r as (select case_id, n, row_number() over (partition by case_id order by n desc) as place, sum(n) over (partition by case_id) as total from n)
      select c.id, c.title, r.total::int as votes, max(r.n) filter (where r.place = 1)::int as top, coalesce(max(r.n) filter (where r.place = 2), 0)::int as second
      from r join closed c on c.id = r.case_id
      where r.total >= ${MIN_SPLIT_VOTES}::int
      group by c.id, c.title, r.total
      order by (max(r.n) filter (where r.place = 1) - coalesce(max(r.n) filter (where r.place = 2), 0))::numeric / r.total, r.total desc, c.id
      limit 1`)
  ).rows as { id: string; title: string; votes: number; top: number; second: number }[]
  const r = rows[0]
  if (!r) return null
  const pct = (n: number) => Math.round((Number(n) / Number(r.votes)) * 100)
  const found = { id: r.id, title: r.title, votes: Number(r.votes), top: pct(r.top), second: pct(r.second) }
  // A landslide isn't a divide.
  return found.top - found.second <= 15 ? found : null
}

export interface Month {
  month: string
  votes: number
  days: number
  filed: number
  comments: number
  flipped: number
  topCategory: string | null
  calls: number
  mountain: number | null
}

/** One juror's calendar month, counted from their own votes. Nothing here compares them to the crowd. */
export async function monthInCourt(db: DB, userId: string, back: 0 | 1): Promise<Month> {
  const { key, start, end } = monthRange(Date.now(), back)
  const from = sql`${start.toISOString()}::timestamptz`
  const to = sql`${end.toISOString()}::timestamptz`
  const rows = (
    await db.execute(sql`
      with mine as (
        select v.*, c.category from api.votes v join api.cases c on c.id = v.case_id
        where v.user_id = ${userId} and v.created_at >= ${from} and v.created_at < ${to}
      )
      select
        (select count(*) from mine) as votes,
        (select count(distinct (created_at at time zone 'UTC')::date) from mine) as days,
        (select count(*) from api.cases where author_id = ${userId} and created_at >= ${from} and created_at < ${to}) as filed,
        (select count(*) from api.statements where user_id = ${userId} and not hidden and created_at >= ${from} and created_at < ${to}) as comments,
        (select count(*) from mine where first_choice is not null and first_choice <> choice) as flipped,
        (select category from mine group by category order by count(*) desc, category limit 1) as top_category,
        (select count(*) from mine where scale is not null) as calls,
        (select count(*) from mine where scale = 'mountain') as mountains`)
  ).rows as Record<string, unknown>[]
  const r = rows[0] ?? {}
  const n = (k: string) => Number(r[k] ?? 0)
  const calls = n('calls')
  return {
    month: key,
    votes: n('votes'),
    days: n('days'),
    filed: n('filed'),
    comments: n('comments'),
    flipped: n('flipped'),
    topCategory: (r.top_category as string | null) ?? null,
    calls,
    mountain: calls ? Math.round((n('mountains') / calls) * 100) : null,
  }
}
