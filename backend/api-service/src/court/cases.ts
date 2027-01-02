import { isVerified } from './integrity'
import { and, eq, sql, type SQL } from 'drizzle-orm'
import type { DB } from '../db/client'
import { asksOf, countNeeds, detailsLeft, detailsOf, updatesLeft, updatesOf } from './info'
import { blocks, caseMembers, cases, summonses, votes } from '../db/schema'
import { CHOICES, REBUTTAL_MS, isClosed, type Choice, type Ruling } from './rules'
import type { Scale } from './sentence'

export type CaseRow = typeof cases.$inferSelect

export interface Verdict {
  sentence: string
  /** The judge wouldn't joke about it. */
  serious?: boolean
  /** The jury's mountain-or-molehill call the sentence was written for. */
  scale?: Scale
}

/** Only the sentence goes out. Old cases also stored the judge's own take on guilt and a resentencing, never shown now. */
function sentenceOnly(v: Verdict | null): Verdict | null {
  if (!v) return null
  const { sentence, serious, scale } = v
  return { sentence, ...(serious ? { serious } : {}), ...(scale ? { scale } : {}) }
}

export interface Stamp {
  scale: Scale
  mountain: number
  molehill: number
  /** Share of the calls that went the stamp's way, for "71% say molehill". Null when nobody made a call. */
  percent: number | null
}

/** The mountain-or-molehill stamp, for closed cases only. A case with no stamp is still open or found no one guilty. */
export async function caseStamps(db: DB, rows: Pick<CaseRow, 'id' | 'ruling'>[]): Promise<Map<string, Stamp>> {
  const out = new Map<string, Stamp>()
  const ids = rows.filter((r) => r.ruling !== null && r.ruling !== 'no_one').map((r) => r.id)
  if (!ids.length) return out
  const found = (await db.execute(sql`select * from api.case_stamps(${JSON.stringify(ids)}::jsonb)`)).rows as {
    case_id: string
    scale: Scale
    mountain: number
    molehill: number
  }[]
  for (const r of found) {
    const mountain = Number(r.mountain)
    const molehill = Number(r.molehill)
    const total = mountain + molehill
    out.set(r.case_id, { scale: r.scale, mountain, molehill, percent: total ? Math.round(((r.scale === 'mountain' ? mountain : molehill) / total) * 100) : null })
  }
  return out
}

export type Tally = Record<Choice, number>

/** Vote counts for the cases where this viewer may see them. A case left out is hidden, not empty. */
export async function visibleTallies(db: DB, ids: string[], viewer: string | null): Promise<Map<string, Tally>> {
  const result = new Map<string, Tally>()
  if (!ids.length) return result
  const list = sql`${JSON.stringify(ids)}::jsonb`
  const [open, rows] = await Promise.all([
    db.select({ id: sql<string>`id` }).from(sql`jsonb_array_elements_text(${list}) as t(id)`).where(sql`api.can_see_votes(id, ${viewer})`),
    db.select({ case_id: sql<string>`case_id`, choice: sql<Choice>`choice`, n: sql<number>`n` }).from(sql`api.case_tallies(${list}, ${viewer})`),
  ])
  for (const { id } of open) result.set(id, { side_a: 0, side_b: 0, both: 0, no_one: 0 })
  for (const r of rows) {
    const tally = result.get(r.case_id)
    if (tally) tally[r.choice] = Number(r.n)
  }
  return result
}

export function totalOf(tally: Tally): number {
  return CHOICES.reduce((sum, c) => sum + tally[c], 0)
}

export async function settle(db: DB): Promise<void> {
  await db.select({ done: sql`api.settle_cases()` }).from(sql`(select 1) as t`)
}

export async function roleOf(db: DB, caseId: string, userId: string): Promise<string | null> {
  const [m] = await db
    .select({ role: caseMembers.role })
    .from(caseMembers)
    .where(and(eq(caseMembers.case_id, caseId), eq(caseMembers.user_id, userId)))
  return m?.role ?? null
}

/** Anyone with the link may see it: a listed public case, or a built-in Case of the Day. */
export const isShareable = (row: CaseRow) =>
  !row.hidden && !row.paused && row.opened_at !== null && (row.is_public || (row.daily_day !== null && row.closes_at !== null))

/** A private verdict card: the jury has ruled, nothing is held for review, and both sides said yes. */
export const isPrivateCardOk = (row: CaseRow) =>
  !row.is_public && row.daily_day === null && !row.hidden && !row.paused && row.ruling !== null && row.ruling !== 'hung' && row.share_ok_a && row.share_ok_b

export const isTemplate = (row: CaseRow) => row.daily_day !== null && row.closes_at === null

/** The sides can update a case once the jury is done and the judge has spoken, unless it was too serious to joke about. */
export const canHaveAftermath = (row: CaseRow) =>
  row.author_id !== null && !row.paused && !row.hidden && (row.ruling === 'hung' || (row.ruling !== null && row.verdict !== null && !(row.verdict as Verdict).serious))

/** "Both Sides In", "One Side Only", or neither for old cases answered after voting began. */
export function sidesLabel(row: Pick<CaseRow, 'opened_at' | 'both_in_at' | 'defense'>): 'both' | 'one' | 'waiting' | null {
  if (!row.opened_at) return 'waiting'
  if (row.both_in_at && row.defense) return 'both'
  return row.defense ? null : 'one'
}

/** The Flip needs both stories, and the filer can turn it off. */
export const flipRuns = (row: CaseRow) => sidesLabel(row) === 'both' && !isTemplate(row) && row.flip_on

/** The same rule as sidesLabel, for feeds. */
export const bothSidesIn = sql<boolean>`(${cases.both_in_at} is not null and ${cases.defense} is not null)`

/** Neither person blocked the other. */
export const notBlocked = (userId: string): SQL =>
  sql`not exists (select 1 from ${blocks} where (${blocks.user_id} = ${userId} and ${blocks.blocked_id} in (${cases.author_id}, ${cases.defendant_id})) or (${blocks.blocked_id} = ${userId} and ${blocks.user_id} in (${cases.author_id}, ${cases.defendant_id})))`

export const isSide = (row: CaseRow, userId: string) => row.author_id === userId || row.defendant_id === userId

export async function loadVisible(db: DB, id: string, userId: string): Promise<CaseRow | null> {
  const [row] = await db.select().from(cases).where(eq(cases.id, id))
  // The stock copy of a court case is never in session: nobody votes on it, and it never gets a verdict.
  if (!row || isTemplate(row)) return null
  if (isSide(row, userId)) return row
  // Held for review: only the two sides can still open it.
  if (row.paused) return null
  // Until both stories are in, the case exists only for the two sides.
  if (!row.opened_at) return null
  if (row.daily_day !== null) return row
  const [free] = await db.select({ id: cases.id }).from(cases).where(and(eq(cases.id, id), notBlocked(userId)))
  if (!free) return null
  if (row.is_public && !row.hidden) return row
  return (await roleOf(db, id, userId)) ? row : null
}

/** Which story this juror reads first in The Flip: random per juror, the same every time they open it. */
export function firstSideFor(caseId: string, userId: string): 'a' | 'b' {
  let h = 0
  for (const ch of `${userId}:${caseId}`) h = (h * 31 + ch.charCodeAt(0)) | 0
  return h & 1 ? 'b' : 'a'
}

export interface FlipStats {
  flips: number
  flipped: number
  percent: number
  mountain: number
  molehill: number
}

export async function flipStats(db: DB, ids: string[]): Promise<Map<string, FlipStats>> {
  const out = new Map<string, FlipStats>()
  if (!ids.length) return out
  const rows = (await db.execute(sql`select * from api.flip_counts(${JSON.stringify(ids)}::jsonb)`)).rows as {
    case_id: string
    flips: number
    flipped: number
    mountain: number
    molehill: number
  }[]
  for (const r of rows) {
    const flips = Number(r.flips)
    const flipped = Number(r.flipped)
    out.set(r.case_id, { flips, flipped, percent: flips ? Math.round((flipped / flips) * 100) : 0, mountain: Number(r.mountain), molehill: Number(r.molehill) })
  }
  return out
}

export interface StatementView {
  key: string
  body: string
  choice: Choice | null
  flipped: boolean
  agrees: number
  agreed: boolean
  mine: boolean
  hidden: boolean
}

/** What the database lets this viewer read. Empty until they've cast a final vote or the case closed. */
export async function statementsFor(db: DB, caseId: string, viewer: string): Promise<StatementView[]> {
  const rows = (
    await db.execute(
      sql`select key, body, choice, flipped, agrees, agreed, mine, hidden from api.visible_statements(${caseId}, ${viewer}) order by agrees desc, created_at asc`,
    )
  ).rows as unknown as StatementView[]
  return rows.map((r) => ({ ...r, agrees: Number(r.agrees) }))
}

/** A case as one signed-in person may see it. */
export async function present(db: DB, row: CaseRow, userId: string) {
  const [tallies, [mine], role, [open], stamps, verified, details, asks, aftermath] = await Promise.all([
    visibleTallies(db, [row.id], userId),
    db
      .select({ choice: votes.choice, first: votes.first_choice, scale: votes.scale })
      .from(votes)
      .where(and(eq(votes.case_id, row.id), eq(votes.user_id, userId))),
    roleOf(db, row.id, userId),
    db.execute(sql`select api.statements_open(${row.id}) as open`).then((r) => r.rows as { open: boolean }[]),
    caseStamps(db, [row]),
    row.author_id ? isVerified(db, row.author_id) : false,
    detailsOf(db, row.id),
    asksOf(db, row.id),
    row.ruling ? updatesOf(db, row.id) : [],
  ])
  const counts = tallies.get(row.id) ?? null
  const [flips, said] = counts ? await Promise.all([flipStats(db, [row.id]), statementsFor(db, row.id, userId)]) : [null, []]
  const flip = flips?.get(row.id) ?? null
  const shown = said.filter((s) => !s.hidden || s.mine)
  const top = shown.filter((s) => !s.hidden && s.agrees > 0).sort((a, b) => b.agrees - a.agrees)[0] ?? null
  const isAuthor = row.author_id === userId
  const side = isAuthor ? 'plaintiff' : row.defendant_id === userId ? 'defendant' : 'juror'
  const closed = isTemplate(row) || row.ruling !== null || isClosed(row.closes_at)
  const waiting = !row.opened_at
  const asked = asks.some((a) => a.user_id === userId)
  const left = side === 'juror' ? 0 : detailsLeft(details, side === 'plaintiff' ? 'a' : 'b')
  const live = !closed && !waiting && !row.paused
  const [summons] = waiting && isAuthor ? await db.select().from(summonses).where(eq(summonses.case_id, row.id)) : []
  const rebuttalEnds = row.opened_at && row.both_in_at ? new Date(row.opened_at.getTime() + REBUTTAL_MS) : null
  const rebuttalOpen = rebuttalEnds !== null && !closed && rebuttalEnds.getTime() > Date.now()
  const myRebuttal = isAuthor ? row.rebuttal_a : row.rebuttal_b
  return {
    id: row.id,
    // Only the filer hands out jury seats.
    code: isAuthor && !waiting ? row.code : null,
    invited: row.daily_day !== null || side !== 'juror' || role !== null,
    title: row.title,
    category: row.category,
    story: row.story,
    sideA: row.author_name,
    sideB: row.defendant_name,
    defense: row.defense,
    // Old cases only: the other side can still answer with the case code.
    canAnswer: row.mode === 'legacy' && row.daily_day === null && !row.defense && side === 'juror' && role !== null && !mine && !closed,
    evidence: row.evidence as { by: string; text: string; at: string }[],
    rebuttalA: row.rebuttal_a,
    rebuttalB: row.rebuttal_b,
    rebuttalEndsAt: rebuttalOpen ? rebuttalEnds : null,
    canRebut: rebuttalOpen && side !== 'juror' && !myRebuttal,
    sides: sidesLabel(row),
    // "Something's missing": only the two sides see how many jurors asked, and for what.
    info: {
      canAsk: live && side === 'juror' && !mine && !asked && row.author_id !== null,
      asked,
      needs: side === 'juror' ? null : countNeeds(asks),
      details,
      canAdd: live && left > 0,
      left,
    },
    // What happened after the verdict, and evidence that turned up late.
    aftermath,
    updatesLeft: side !== 'juror' && canHaveAftermath(row) ? updatesLeft(aftermath, isAuthor ? 'a' : 'b') : 0,
    judge: row.judge,
    ruling: row.ruling as Ruling | null,
    verdict: sentenceOnly(row.verdict as Verdict | null),
    // Never while voting is open.
    stamp: closed ? (stamps.get(row.id) ?? null) : null,
    // Something for the judge to do: whoever opens the case brings it in.
    judgeDue: !isTemplate(row) && closed && !row.verdict && row.ruling !== 'hung',
    isDaily: row.daily_day !== null,
    isPublic: row.is_public,
    canShare: isShareable(row),
    // Private cases never get a public link; the card alone, once both sides approve it.
    canShareCard: isShareable(row) || isPrivateCardOk(row),
    cardApproval:
      !row.is_public && row.daily_day === null && row.ruling !== null && row.ruling !== 'hung'
        ? { mine: side === 'plaintiff' ? row.share_ok_a : side === 'defendant' ? row.share_ok_b : null, other: side === 'plaintiff' ? row.share_ok_b : side === 'defendant' ? row.share_ok_a : null, both: row.share_ok_a && row.share_ok_b }
        : null,
    underReview: row.hidden && side !== 'juror',
    closed,
    closesAt: row.closes_at,
    role: side,
    myVote: (mine?.choice as Choice | undefined) ?? null,
    counts,
    total: counts && totalOf(counts),
    summons: summons
      ? {
          token: summons.token,
          status: summons.status === 'pending' && isClosed(summons.expires_at) ? 'expired' : summons.status,
          expiresAt: summons.expires_at,
        }
      : null,
    privateLock: row.private_lock,
    paused: row.paused,
    // The Flip: two stories, read one at a time. One-sided cases skip it.
    flip: flipRuns(row),
    // Written by the court: no one filed it, so there's no one to block and no one it's about.
    byCourt: row.author_id === null,
    // Whether the filer confirmed their account. It says nothing about whether the story is true.
    verifiedAuthor: verified,
    flaggedFiction: row.flagged_fiction,
    firstSide: firstSideFor(row.id, userId),
    myFirstVote: (mine?.first as Choice | null | undefined) ?? null,
    myScale: (mine?.scale as Scale | null | undefined) ?? null,
    // A juror's ballot is done after the guilt vote and the mountain-or-molehill call ("No one is guilty" skips the call).
    needsScale: side === 'juror' && !closed && Boolean(mine) && mine?.choice !== 'no_one' && !mine?.scale,
    flipStats: flip && counts ? flip : null,
    statementsOn: Boolean(open?.open),
    statementsOff: row.statements_off,
    canTurnOffStatements: side !== 'juror',
    statements: shown,
    jurorOfTheCase: top,
    canMakeStatement: Boolean(open?.open) && Boolean(mine) && side === 'juror' && !said.some((s) => s.mine),
    createdAt: row.created_at,
  }
}
