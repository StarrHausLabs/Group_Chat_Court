import { and, eq, sql, type SQL } from 'drizzle-orm'
import type { DB } from '../db/client'
import { blocks, caseMembers, cases, sentenceReviews, summonses, votes } from '../db/schema'
import { CHOICES, REBUTTAL_MS, REVIEW_MS, REVIEWS, isClosed, type Choice, type Review, type Ruling } from './rules'

export type CaseRow = typeof cases.$inferSelect

export interface Verdict {
  sentence: string
  /** The judge wouldn't joke about it, so jurors have nothing to rate. */
  serious?: boolean
  /** Set by a resentencing, which can happen once. */
  final?: boolean
  firstSentence?: string
  review?: 'too_soft' | 'too_harsh'
}

/** Only the sentence goes out. Cases from the old rules also stored the judge's own take on guilt, which is never shown. */
function sentenceOnly(v: Verdict | null): Verdict | null {
  if (!v) return null
  const { sentence, serious, final, firstSentence, review } = v
  return { sentence, ...(serious ? { serious } : {}), ...(final ? { final } : {}), ...(firstSentence ? { firstSentence } : {}), ...(review ? { review } : {}) }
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

/** "Both Sides In", "One Side Only", or neither for old cases answered after voting began. */
export function sidesLabel(row: Pick<CaseRow, 'opened_at' | 'both_in_at' | 'defense'>): 'both' | 'one' | 'waiting' | null {
  if (!row.opened_at) return 'waiting'
  if (row.both_in_at && row.defense) return 'both'
  return row.defense ? null : 'one'
}

/** The same rule as sidesLabel, for feeds. */
export const bothSidesIn = sql<boolean>`(${cases.both_in_at} is not null and ${cases.defense} is not null)`

/** Neither person blocked the other. */
export const notBlocked = (userId: string): SQL =>
  sql`not exists (select 1 from ${blocks} where (${blocks.user_id} = ${userId} and ${blocks.blocked_id} in (${cases.author_id}, ${cases.defendant_id})) or (${blocks.blocked_id} = ${userId} and ${blocks.user_id} in (${cases.author_id}, ${cases.defendant_id})))`

export const isSide = (row: CaseRow, userId: string) => row.author_id === userId || row.defendant_id === userId

export async function loadVisible(db: DB, id: string, userId: string): Promise<CaseRow | null> {
  const [row] = await db.select().from(cases).where(eq(cases.id, id))
  if (!row) return null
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

async function review(db: DB, row: CaseRow, userId: string, voted: boolean) {
  const verdict = row.verdict as Verdict | null
  if (!row.sentenced_at || !verdict) return null
  const endsAt = new Date(row.sentenced_at.getTime() + REVIEW_MS)
  const open = !verdict.final && endsAt.getTime() > Date.now()
  const [[mine], rows, [out]] = await Promise.all([
    db
      .select({ choice: sentenceReviews.choice })
      .from(sentenceReviews)
      .where(and(eq(sentenceReviews.case_id, row.id), eq(sentenceReviews.user_id, userId))),
    db.select({ choice: sql<Review>`choice`, n: sql<number>`n` }).from(sql`api.review_tally(${row.id}, ${userId})`),
    db.select({ outcome: sql<Review | null>`api.review_outcome(${row.id})` }).from(sql`(select 1) as t`),
  ])
  const counts: Record<Review, number> = { too_soft: 0, fair: 0, too_harsh: 0 }
  for (const r of rows) counts[r.choice] = Number(r.n)
  return {
    open,
    endsAt,
    myChoice: (mine?.choice as Review | undefined) ?? null,
    canReview: open && voted && !mine && !isSide(row, userId),
    counts: mine || !open ? counts : null,
    total: mine || !open ? REVIEWS.reduce((sum, c) => sum + counts[c], 0) : null,
    resentenceDue: !verdict.final && (out?.outcome === 'too_soft' || out?.outcome === 'too_harsh'),
  }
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
  const [tallies, [mine], role, [open]] = await Promise.all([
    visibleTallies(db, [row.id], userId),
    db
      .select({ choice: votes.choice, first: votes.first_choice, scale: votes.scale })
      .from(votes)
      .where(and(eq(votes.case_id, row.id), eq(votes.user_id, userId))),
    roleOf(db, row.id, userId),
    db.execute(sql`select api.statements_open(${row.id}) as open`).then((r) => r.rows as { open: boolean }[]),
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
  const [summons] = waiting && isAuthor ? await db.select().from(summonses).where(eq(summonses.case_id, row.id)) : []
  const reviewed = await review(db, row, userId, Boolean(mine))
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
    judge: row.judge,
    ruling: row.ruling as Ruling | null,
    verdict: sentenceOnly(row.verdict as Verdict | null),
    review: reviewed && { ...reviewed, resentenceDue: undefined },
    // Something for the judge to do: whoever opens the case brings it in.
    judgeDue: !isTemplate(row) && ((closed && !row.verdict && row.ruling !== 'hung') || Boolean(reviewed?.resentenceDue)),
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
    flip: sidesLabel(row) === 'both' && !isTemplate(row),
    firstSide: firstSideFor(row.id, userId),
    myFirstVote: (mine?.first as Choice | null | undefined) ?? null,
    myScale: (mine?.scale as 'mountain' | 'molehill' | null | undefined) ?? null,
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
