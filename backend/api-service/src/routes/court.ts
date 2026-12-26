import { Hono } from 'hono'
import { and, desc, eq, gt, gte, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'
import { createDb, type DB } from '../db/client'
import { blocks, caseMembers, cases, featuredDays, reports, votes } from '../db/schema'
import { newlyAi, NewlyAiError } from '../platform/ai'

export const courtRoutes = new Hono<HonoEnv>()
courtRoutes.use('/court/*', authMiddleware)

const CHOICES = ['guilty', 'not_guilty', 'both', 'evidence'] as const
type Choice = (typeof CHOICES)[number]
const CATEGORIES = ['Dating', 'Marriage', 'Family', 'Roommates', 'Friendships', 'Work', 'Money']
const MAX_APPEALS = 2
const DEADLINE_HOURS = [24, 72, 168]
const HIDE_AFTER_REPORTS = 3

function isClosed(row: { closes_at: Date | null }): boolean {
  return Boolean(row.closes_at && row.closes_at.getTime() <= Date.now())
}

type CaseRow = typeof cases.$inferSelect

interface Verdict {
  ruling: 'guilty' | 'not_guilty' | 'both' | 'dismissed'
  headline: string
  reasoning: string
  sentence: string
  ruledAt: string
  appeal: number
}

function newId(): string {
  return crypto.randomUUID()
}

function newCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

function dayIndex(): number {
  return Math.floor(Date.now() / 86_400_000)
}

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

async function tally(db: DB, caseIds: string[]) {
  const counts: Record<string, Record<Choice, number>> = {}
  for (const id of caseIds) counts[id] = { guilty: 0, not_guilty: 0, both: 0, evidence: 0 }
  if (caseIds.length === 0) return counts
  const rows = await db
    .select({ case_id: votes.case_id, choice: votes.choice, n: sql<number>`count(*)::int` })
    .from(votes)
    .where(inArray(votes.case_id, caseIds))
    .groupBy(votes.case_id, votes.choice)
  for (const r of rows) {
    const bucket = counts[r.case_id]
    if (bucket && (CHOICES as readonly string[]).includes(r.choice)) bucket[r.choice as Choice] = Number(r.n)
  }
  return counts
}

async function roleOf(db: DB, caseId: string, userId: string): Promise<string | null> {
  const [m] = await db
    .select({ role: caseMembers.role })
    .from(caseMembers)
    .where(and(eq(caseMembers.case_id, caseId), eq(caseMembers.user_id, userId)))
  return m?.role ?? null
}

async function addMember(db: DB, caseId: string, userId: string, role: string) {
  await db
    .insert(caseMembers)
    .values({ case_id: caseId, user_id: userId, role })
    .onConflictDoUpdate({ target: [caseMembers.case_id, caseMembers.user_id], set: { role } })
}

// Only someone the plaintiff invited (joined by code or link) can answer as the defendant.
// Strangers who found a public case on Hot cases, and anyone who voted, are jurors.
function mayDefend(row: CaseRow, userId: string, member: boolean, voted: boolean): boolean {
  if (row.daily_day !== null || row.defense || row.author_id === userId || isClosed(row)) return false
  if (row.defendant_id) return row.defendant_id === userId
  return member && !voted
}

async function present(db: DB, row: CaseRow, userId: string) {
  const counts = (await tally(db, [row.id]))[row.id]!
  const [mine] = await db
    .select({ choice: votes.choice })
    .from(votes)
    .where(and(eq(votes.case_id, row.id), eq(votes.user_id, userId)))
  const role = row.author_id === userId ? 'plaintiff' : row.defendant_id === userId ? 'defendant' : 'juror'
  const member = role === 'juror' ? Boolean(await roleOf(db, row.id, userId)) : true
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    category: row.category,
    story: row.story,
    plaintiff: row.anonymous ? 'Anonymous plaintiff' : row.author_name,
    defendantName: row.defendant_name,
    defense: row.defense,
    evidence: row.evidence as { by: string; text: string; at: string }[],
    verdict: row.verdict as Verdict | null,
    appeals: row.appeals,
    appealsLeft: Math.max(0, MAX_APPEALS - row.appeals),
    isDaily: row.daily_day !== null,
    isPublic: row.is_public === 1,
    closesAt: row.closes_at ? row.closes_at.toISOString() : null,
    closed: isClosed(row),
    canDefend: mayDefend(row, userId, member, Boolean(mine)),
    role,
    myVote: (mine?.choice as Choice | undefined) ?? null,
    counts,
    total: counts.guilty + counts.not_guilty + counts.both + counts.evidence,
    createdAt: row.created_at,
  }
}

async function blockedSet(db: DB, userId: string): Promise<Set<string>> {
  const rows = await db
    .select({ a: blocks.blocker_id, b: blocks.blocked_id })
    .from(blocks)
    .where(or(eq(blocks.blocker_id, userId), eq(blocks.blocked_id, userId)))
  return new Set(rows.map((r) => (r.a === userId ? r.b : r.a)))
}

// A case is hidden from anyone who blocked, or was blocked by, one of its parties.
// The plaintiff always keeps their own case.
function hiddenBy(row: CaseRow, userId: string, blocked: Set<string>): boolean {
  if (row.author_id === userId) return false
  if (row.author_id && blocked.has(row.author_id)) return true
  return Boolean(row.defendant_id && row.defendant_id !== userId && blocked.has(row.defendant_id))
}

async function loadVisible(db: DB, id: string, userId: string): Promise<CaseRow | null> {
  const [row] = await db.select().from(cases).where(eq(cases.id, id))
  if (!row) return null
  if (hiddenBy(row, userId, await blockedSet(db, userId))) return null
  if (row.daily_day !== null) return row
  if (row.author_id === userId || row.defendant_id === userId) return row
  if (await roleOf(db, id, userId)) return row
  if (row.is_public !== 1) return null
  // Strangers lose sight of a public case once it is reported often, or once they report it.
  const [flags] = await db
    .select({ n: sql<number>`count(*)::int`, mine: sql<number>`coalesce(sum(case when ${reports.user_id} = ${userId} then 1 else 0 end), 0)::int` })
    .from(reports)
    .where(eq(reports.case_id, id))
  if (Number(flags?.n ?? 0) >= HIDE_AFTER_REPORTS || Number(flags?.mine ?? 0) > 0) return null
  return row
}

// Once the deadline passes, whoever opens the case first gets the judge to rule.
async function settle(env: HonoEnv['Bindings'], db: DB, row: CaseRow, userId: string): Promise<CaseRow> {
  if (row.verdict || row.daily_day !== null || !isClosed(row)) return row
  const counts = (await tally(db, [row.id]))[row.id]!
  try {
    const verdict = await rule(env, userId, row, counts)
    const [updated] = await db
      .update(cases)
      .set({ verdict })
      .where(and(eq(cases.id, row.id), isNull(cases.verdict)))
      .returning()
    if (updated) return updated
    const [current] = await db.select().from(cases).where(eq(cases.id, row.id))
    return current ?? row
  } catch {
    return row
  }
}

function extractJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>
  } catch {
    return null
  }
}

async function rule(env: HonoEnv['Bindings'], userId: string, row: CaseRow, counts: Record<Choice, number>): Promise<Verdict> {
  const total = counts.guilty + counts.not_guilty + counts.both + counts.evidence
  const evidence = (row.evidence as { by: string; text: string }[])
    .map((e, i) => `Exhibit ${i + 1} (from ${e.by}): ${e.text}`)
    .join('\n')
  const prompt = `You are the Honorable Judge of The Group Chat Court, a witty, fair TV-courtroom judge ruling on petty everyday disputes between friends, partners and family. Be funny and dry, never cruel, never insulting about appearance, identity or anything serious. Explain your reasoning like a real judge. Weigh BOTH sides equally: do not favour the person who filed first.

The question before the court is whether the PLAINTIFF (the person who filed) is in the wrong.
- "guilty" = the plaintiff is in the wrong
- "not_guilty" = the plaintiff is in the right (the other party is wrong)
- "both" = both parties share the blame
- "dismissed" = the case is too unclear or the matter is serious (abuse, safety, crime). For serious matters, gently suggest real help instead of joking.

CASE: ${row.title}
CATEGORY: ${row.category}
PLAINTIFF'S STATEMENT: ${row.story}
DEFENDANT: ${row.defendant_name}
DEFENDANT'S STATEMENT: ${row.defense ?? '(The defendant has not responded. Do not assume they agree.)'}
${evidence ? `NEW EVIDENCE ON APPEAL:\n${evidence}\n` : ''}JURY VOTES SO FAR (${total} jurors): guilty ${counts.guilty}, not guilty ${counts.not_guilty}, both wrong ${counts.both}, need more evidence ${counts.evidence}. The jury informs you but does not bind you.
${row.verdict ? `This is appeal number ${row.appeals}. The previous ruling was "${(row.verdict as Verdict).ruling}". Reconsider honestly with the new evidence; change the ruling only if it warrants it.` : ''}

Reply with ONLY a JSON object, no markdown:
{"ruling":"guilty|not_guilty|both|dismissed","headline":"one punchy sentence under 90 characters a person would share, e.g. 'Fries are not community property.'","reasoning":"2 to 4 sentences of judicial reasoning that references specific facts from both statements","sentence":"a funny, harmless, specific sentence for the guilty party, starting with who must do what, under 120 characters"}`

  let text = ''
  const key = `verdict-${crypto.randomUUID()}`
  const stream = newlyAi(env, userId).streamText({ prompt, maxTokens: 700 }, key)
  for await (const chunk of stream) text += chunk
  const parsed = extractJson(text)
  const ruling = parsed?.ruling
  const valid = ruling === 'guilty' || ruling === 'not_guilty' || ruling === 'both' || ruling === 'dismissed'
  if (!parsed || !valid) throw new NewlyAiError('bad_ruling', 'The judge mumbled. Try again.', 502)
  return {
    ruling,
    headline: clean(parsed.headline, 160) || 'The court has spoken.',
    reasoning: clean(parsed.reasoning, 1200),
    sentence: clean(parsed.sentence, 240),
    ruledAt: new Date().toISOString(),
    appeal: row.appeals,
  }
}

function aiError(c: { json: (b: unknown, s: number) => Response }, err: unknown) {
  if (err instanceof NewlyAiError) {
    const status = err.status === 429 ? 429 : 503
    const message = err.status === 429 ? 'The judge has heard enough cases today. Try again tomorrow.' : 'The judge stepped out. Try again in a moment.'
    return c.json({ error: err.code, message }, status)
  }
  throw err
}

courtRoutes.get('/court/daily', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const [countRow] = await db.select({ n: sql<number>`count(*)::int` }).from(cases).where(isNotNull(cases.daily_day))
  const n = countRow?.n ?? 0
  if (!n) return c.json({ case: null })
  const day = dayIndex() % Number(n)
  const [row] = await db.select().from(cases).where(eq(cases.daily_day, day))
  if (!row) return c.json({ case: null })
  return c.json({ case: await present(db, row, userId) })
})

// Picks today's Case of the Day once: the most-voted open public case filed in the last
// three days that nobody has flagged heavily. Everyone sees the same pick until tomorrow.
async function pickFeatured(db: DB, day: number): Promise<string | null> {
  const [existing] = await db.select().from(featuredDays).where(eq(featuredDays.day, day))
  if (existing) return existing.case_id
  const since = new Date(Date.now() - 3 * 86_400_000)
  const pool = await db
    .select({ id: cases.id })
    .from(cases)
    .where(and(eq(cases.is_public, 1), isNull(cases.daily_day), isNull(cases.verdict), gt(cases.closes_at, new Date()), gte(cases.created_at, since)))
    .limit(200)
  if (pool.length === 0) return null
  const ids = pool.map((r) => r.id)
  const reportRows = await db
    .select({ case_id: reports.case_id, n: sql<number>`count(*)::int` })
    .from(reports)
    .where(inArray(reports.case_id, ids))
    .groupBy(reports.case_id)
  const flagged = new Set(reportRows.filter((r) => Number(r.n) > 0).map((r) => r.case_id))
  const pastPicks = await db.select({ id: featuredDays.case_id }).from(featuredDays).where(inArray(featuredDays.case_id, ids))
  const used = new Set(pastPicks.map((r) => r.id))
  const counts = await tally(db, ids)
  const best = ids
    .filter((id) => !flagged.has(id) && !used.has(id))
    .map((id) => {
      const k = counts[id]!
      const total = k.guilty + k.not_guilty + k.both + k.evidence
      // A close split makes a better Case of the Day than a landslide.
      const split = total ? 1 - Math.abs(k.guilty - k.not_guilty) / total : 0
      return { id, score: total + split * 2 }
    })
    .sort((a, b) => b.score - a.score)[0]
  if (!best) return null
  await db.insert(featuredDays).values({ day, case_id: best.id }).onConflictDoNothing()
  const [chosen] = await db.select().from(featuredDays).where(eq(featuredDays.day, day))
  return chosen?.case_id ?? best.id
}

courtRoutes.get('/court/featured', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const id = await pickFeatured(db, dayIndex())
  if (!id) return c.json({ case: null })
  const row = await loadVisible(db, id, userId)
  if (!row) return c.json({ case: null })
  return c.json({ case: await present(db, await settle(c.env, db, row, userId), userId) })
})

courtRoutes.get('/court/cases', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const memberRows = await db.select({ id: caseMembers.case_id }).from(caseMembers).where(eq(caseMembers.user_id, userId))
  const ids = memberRows.map((r) => r.id)
  if (ids.length === 0) return c.json({ cases: [] })
  const rows = await db.select().from(cases).where(inArray(cases.id, ids)).orderBy(desc(cases.created_at))
  const counts = await tally(db, ids)
  const blocked = await blockedSet(db, userId)
  return c.json({
    cases: rows
      .filter((r) => r.daily_day === null && !hiddenBy(r, userId, blocked))
      .map((r) => {
        const k = counts[r.id]!
        return {
          id: r.id,
          title: r.title,
          category: r.category,
          defendantName: r.defendant_name,
          role: r.author_id === userId ? 'plaintiff' : r.defendant_id === userId ? 'defendant' : 'juror',
          ruling: (r.verdict as Verdict | null)?.ruling ?? null,
          total: k.guilty + k.not_guilty + k.both + k.evidence,
          isPublic: r.is_public === 1,
          closesAt: r.closes_at ? r.closes_at.toISOString() : null,
          createdAt: r.created_at,
        }
      }),
  })
})

// Hot cases: open public cases, ranked by votes in the last two days, then all-time votes.
courtRoutes.get('/court/hot', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const open = await db
    .select()
    .from(cases)
    .where(and(eq(cases.is_public, 1), isNull(cases.daily_day), isNull(cases.verdict), gt(cases.closes_at, new Date())))
    .orderBy(desc(cases.created_at))
    .limit(200)
  if (open.length === 0) return c.json({ cases: [] })
  const ids = open.map((r) => r.id)
  const reportRows = await db
    .select({ case_id: reports.case_id, n: sql<number>`count(*)::int`, mine: sql<number>`sum(case when ${reports.user_id} = ${userId} then 1 else 0 end)::int` })
    .from(reports)
    .where(inArray(reports.case_id, ids))
    .groupBy(reports.case_id)
  const flagged = new Set(reportRows.filter((r) => Number(r.n) >= HIDE_AFTER_REPORTS || Number(r.mine) > 0).map((r) => r.case_id))
  const since = new Date(Date.now() - 48 * 3_600_000)
  const recentRows = await db
    .select({ case_id: votes.case_id, n: sql<number>`count(*)::int` })
    .from(votes)
    .where(and(inArray(votes.case_id, ids), gte(votes.created_at, since)))
    .groupBy(votes.case_id)
  const recent = new Map(recentRows.map((r) => [r.case_id, Number(r.n)]))
  const counts = await tally(db, ids)
  const blocked = await blockedSet(db, userId)
  const ranked = open
    .filter((r) => !flagged.has(r.id) && !hiddenBy(r, userId, blocked))
    .map((r) => {
      const k = counts[r.id]!
      const total = k.guilty + k.not_guilty + k.both + k.evidence
      return { row: r, total, heat: (recent.get(r.id) ?? 0) * 3 + total }
    })
    .sort((a, b) => b.heat - a.heat || b.row.created_at.getTime() - a.row.created_at.getTime())
    .slice(0, 10)
  return c.json({
    cases: ranked.map(({ row, total, heat }) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      total,
      recent: recent.get(row.id) ?? 0,
      heat,
      closesAt: row.closes_at!.toISOString(),
      mine: row.author_id === userId,
    })),
  })
})

courtRoutes.post('/court/cases', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const title = clean(body.title, 200)
  const story = clean(body.story, 2000)
  const defendantName = clean(body.defendantName, 60) || 'The other party'
  const authorName = clean(body.authorName, 60) || 'A plaintiff'
  const category = CATEGORIES.includes(String(body.category)) ? String(body.category) : 'Friendships'
  if (title.length < 8) return c.json({ error: 'invalid', message: 'Give the court a question of at least 8 characters.' }, 400)
  if (story.length < 20) return c.json({ error: 'invalid', message: 'Tell your side in at least 20 characters.' }, 400)
  const hours = DEADLINE_HOURS.includes(Number(body.deadlineHours)) ? Number(body.deadlineHours) : 24
  const id = newId()
  const [row] = await db
    .insert(cases)
    .values({
      id,
      code: newCode(),
      author_id: userId,
      author_name: authorName,
      anonymous: body.anonymous ? 1 : 0,
      title,
      category,
      story,
      defendant_name: defendantName,
      is_public: body.isPublic ? 1 : 0,
      closes_at: new Date(Date.now() + hours * 3_600_000),
    })
    .returning()
  await addMember(db, id, userId, 'plaintiff')
  return c.json({ case: await present(db, row!, userId) })
})

courtRoutes.post('/court/join', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const code = clean(body.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '')
  const [row] = await db.select().from(cases).where(eq(cases.code, code))
  if (!row || hiddenBy(row, userId, await blockedSet(db, userId))) return c.json({ error: 'not_found', message: 'No case has that code. Check it and try again.' }, 404)
  const existing = await roleOf(db, row.id, userId)
  if (!existing) await addMember(db, row.id, userId, 'juror')
  return c.json({ id: row.id })
})

courtRoutes.get('/court/cases/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json({ error: 'not_found', message: 'This case is sealed.' }, 404)
  return c.json({ case: await present(db, await settle(c.env, db, row, userId), userId) })
})

courtRoutes.post('/court/cases/:id/vote', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json({ error: 'not_found', message: 'This case is sealed.' }, 404)
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  if (isClosed(row) || (row.verdict && row.daily_day === null)) return c.json({ error: 'closed', message: 'The jury is closed. Voting has ended on this case.' }, 409)
  const choice = String(body.choice)
  if (!(CHOICES as readonly string[]).includes(choice)) return c.json({ error: 'invalid', message: 'Pick a verdict.' }, 400)
  await db
    .insert(votes)
    .values({ case_id: row.id, user_id: userId, choice })
    .onConflictDoUpdate({ target: [votes.case_id, votes.user_id], set: { choice, created_at: new Date() } })
  if ((row.daily_day !== null || row.is_public === 1) && !(await roleOf(db, row.id, userId))) await addMember(db, row.id, userId, 'juror')
  return c.json({ case: await present(db, row, userId) })
})

courtRoutes.post('/court/cases/:id/defense', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || row.daily_day !== null) return c.json({ error: 'not_found', message: 'This case is sealed.' }, 404)
  if (row.author_id === userId) return c.json({ error: 'forbidden', message: 'The plaintiff can’t also be the defendant.' }, 403)
  if (isClosed(row)) return c.json({ error: 'closed', message: 'This case has closed. The defense can’t be added now.' }, 409)
  if (row.defendant_id && row.defendant_id !== userId) return c.json({ error: 'taken', message: 'The defendant has already responded.' }, 409)
  const [voted] = await db.select({ id: votes.case_id }).from(votes).where(and(eq(votes.case_id, row.id), eq(votes.user_id, userId)))
  if (!mayDefend(row, userId, Boolean(await roleOf(db, row.id, userId)), Boolean(voted)))
    return c.json({ error: 'forbidden', message: 'Only the person the plaintiff invited can answer as the defendant.' }, 403)
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const defense = clean(body.defense, 2000)
  if (defense.length < 20) return c.json({ error: 'invalid', message: 'Tell your side in at least 20 characters.' }, 400)
  const [updated] = await db
    .update(cases)
    .set({ defense, defendant_id: userId })
    .where(eq(cases.id, row.id))
    .returning()
  await addMember(db, row.id, userId, 'defendant')
  return c.json({ case: await present(db, updated!, userId) })
})

courtRoutes.post('/court/cases/:id/verdict', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json({ error: 'not_found', message: 'This case is sealed.' }, 404)
  if (row.verdict) return c.json({ case: await present(db, row, userId) })
  const isParty = row.author_id === userId || row.defendant_id === userId
  if (row.daily_day === null && !isParty) return c.json({ error: 'forbidden', message: 'Only the plaintiff or defendant can call for the verdict.' }, 403)
  const counts = (await tally(db, [row.id]))[row.id]!
  try {
    const verdict = await rule(c.env, userId, row, counts)
    const [updated] = await db.update(cases).set({ verdict }).where(eq(cases.id, row.id)).returning()
    return c.json({ case: await present(db, updated!, userId) })
  } catch (err) {
    return aiError(c, err)
  }
})

courtRoutes.post('/court/cases/:id/appeal', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || row.daily_day !== null) return c.json({ error: 'not_found', message: 'Daily cases can’t be appealed.' }, 404)
  const isPlaintiff = row.author_id === userId
  if (!isPlaintiff && row.defendant_id !== userId) return c.json({ error: 'forbidden', message: 'Only the plaintiff or defendant can appeal.' }, 403)
  if (!row.verdict) return c.json({ error: 'invalid', message: 'There is no verdict to appeal yet.' }, 400)
  if (row.appeals >= MAX_APPEALS) return c.json({ error: 'limit', message: 'This case has used all its appeals. The ruling stands.' }, 409)
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const text = clean(body.evidence, 1200)
  if (text.length < 10) return c.json({ error: 'invalid', message: 'Add at least a sentence of new evidence.' }, 400)
  const evidence = [
    ...(row.evidence as { by: string; text: string; at: string }[]),
    { by: isPlaintiff ? 'the plaintiff' : 'the defendant', text, at: new Date().toISOString() },
  ]
  const next: CaseRow = { ...row, evidence, appeals: row.appeals + 1 }
  const counts = (await tally(db, [row.id]))[row.id]!
  try {
    const verdict = await rule(c.env, userId, next, counts)
    const [updated] = await db
      .update(cases)
      .set({ evidence, appeals: next.appeals, verdict })
      .where(eq(cases.id, row.id))
      .returning()
    return c.json({ case: await present(db, updated!, userId) })
  } catch (err) {
    return aiError(c, err)
  }
})

courtRoutes.post('/court/cases/:id/report', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const id = c.req.param('id')
  await db.insert(reports).values({ id: newId(), case_id: id, user_id: userId })
  await db.delete(caseMembers).where(and(eq(caseMembers.case_id, id), eq(caseMembers.user_id, userId), eq(caseMembers.role, 'juror')))
  return c.json({ ok: true })
})

courtRoutes.post('/court/cases/:id/block', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || row.daily_day !== null) return c.json({ error: 'not_found', message: 'This case is sealed.' }, 404)
  const target = row.author_id === userId ? row.defendant_id : row.author_id
  if (!target || target === userId) return c.json({ error: 'invalid', message: 'There’s nobody on this case to block yet.' }, 400)
  await db.insert(blocks).values({ blocker_id: userId, blocked_id: target }).onConflictDoNothing()
  await db.insert(reports).values({ id: newId(), case_id: row.id, user_id: userId })
  if (row.author_id !== userId) await db.delete(caseMembers).where(and(eq(caseMembers.case_id, row.id), eq(caseMembers.user_id, userId)))
  return c.json({ ok: true, leftCase: row.author_id !== userId })
})

courtRoutes.get('/court/record', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const mine = await db
    .select({ case_id: votes.case_id, choice: votes.choice, at: votes.created_at, title: cases.title, verdict: cases.verdict })
    .from(votes)
    .innerJoin(cases, eq(cases.id, votes.case_id))
    .where(eq(votes.user_id, userId))
    .orderBy(desc(votes.created_at))
  const counts = await tally(db, mine.map((m) => m.case_id))
  const split: Record<Choice, number> = { guilty: 0, not_guilty: 0, both: 0, evidence: 0 }
  let withMajority = 0
  let contested = 0
  let mostControversial: { id: string; title: string; share: number } | null = null
  const history = mine.map((m) => {
    const k = counts[m.case_id]!
    const total = k.guilty + k.not_guilty + k.both + k.evidence
    const choice = m.choice as Choice
    split[choice] = (split[choice] ?? 0) + 1
    const top = Math.max(k.guilty, k.not_guilty, k.both, k.evidence)
    const share = total ? Math.round((k[choice] / total) * 100) : 100
    if (total > 1) {
      contested += 1
      if (k[choice] === top) withMajority += 1
      if (!mostControversial || share < mostControversial.share) mostControversial = { id: m.case_id, title: m.title, share }
    }
    return { id: m.case_id, title: m.title, choice, share, total, ruling: (m.verdict as Verdict | null)?.ruling ?? null }
  })
  const [filedRow] = await db.select({ filed: sql<number>`count(*)::int` }).from(cases).where(eq(cases.author_id, userId))
  return c.json({
    votes: mine.length,
    filed: Number(filedRow?.filed ?? 0),
    split,
    majorityRate: contested ? Math.round((withMajority / contested) * 100) : null,
    mostControversial,
    history: history.slice(0, 30),
  })
})

courtRoutes.delete('/court/me', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const authored = await db.select({ id: cases.id }).from(cases).where(eq(cases.author_id, userId))
  const ids = authored.map((a) => a.id)
  if (ids.length) {
    await db.delete(votes).where(inArray(votes.case_id, ids))
    await db.delete(caseMembers).where(inArray(caseMembers.case_id, ids))
    await db.delete(cases).where(inArray(cases.id, ids))
  }
  await db.delete(votes).where(eq(votes.user_id, userId))
  await db.delete(caseMembers).where(eq(caseMembers.user_id, userId))
  await db.update(cases).set({ defendant_id: null, defense: null }).where(eq(cases.defendant_id, userId))
  return c.json({ ok: true })
})
