import { Hono, type Context } from 'hono'
import { and, desc, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import {
  bothSidesIn,
  isShareable,
  isSide,
  isTemplate,
  loadVisible,
  notBlocked,
  present,
  roleOf,
  settle,
  sidesLabel,
  totalOf,
  visibleTallies,
  type CaseRow,
  type Verdict,
} from '../court/cases'
import { isPaidJudge, liveJudges, toJudge, type Judge } from '../court/judges'
import { newToken, webLink } from '../court/links'
import {
  BOTH_SIDES_BOOST,
  CHOICES,
  DAY_MS,
  HOUR_MS,
  MIN_FEATURED_VOTES,
  NICKNAME_MAX,
  REBUTTAL_MAX,
  REPORTS_TO_HIDE,
  REVIEWS,
  REVIEW_MS,
  SHARE_WEIGHT,
  SUMMONS_MS,
  VOTING_HOURS,
  hasContactInfo,
  isClosed,
  isHotSort,
  jurorStanding,
  type Choice,
  type HotSort,
  type Review,
} from '../court/rules'
import { sha256Hex } from '../access/code'
import { writeSentence, type Resentence } from '../court/sentence'
import { authMiddleware } from '../middleware/auth'
import { createDb, type DB } from '../db/client'
import {
  blocks,
  caseMembers,
  caseShares,
  cases,
  judgePurchases,
  jurorProfiles,
  jurorResults,
  removalRequests,
  reports,
  sealedStories,
  sentenceReviews,
  summonses,
  votes,
} from '../db/schema'
import { NewlyAiError } from '../platform/ai'

export const courtRoutes = new Hono<HonoEnv>()
courtRoutes.use('/court/*', authMiddleware)

const CATEGORIES = ['Dating', 'Marriage', 'Family', 'Roommates', 'Friendships', 'Work', 'Money']
const CONTACT_INFO = { error: 'contact_info', message: 'Public cases can’t include emails, phone numbers or addresses. Take them out and try again.' }
const SEALED = { error: 'not_found', message: 'This case is sealed or has been removed.' }

function newCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

function dayIndex(): number {
  return Math.floor(Date.now() / DAY_MS)
}

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

async function readBody(c: Context<HonoEnv>): Promise<Record<string, unknown>> {
  return (await c.req.json().catch(() => ({}))) as Record<string, unknown>
}

/** Turns a rule the database refused into an answer for the person. Anything else is a real error. */
function refused(c: Context<HonoEnv>, err: unknown, messages: Record<string, string>) {
  const code = String((err as { code?: unknown } | null)?.code ?? '')
  const message = messages[code]
  if (!message) throw err
  return c.json({ error: 'refused', message }, code === 'CV002' ? 403 : 409)
}

async function addMember(db: DB, caseId: string, userId: string, role: string) {
  await db
    .insert(caseMembers)
    .values({ case_id: caseId, user_id: userId, role })
    .onConflictDoUpdate({ target: [caseMembers.case_id, caseMembers.user_id], set: { role } })
}

async function reload(db: DB, id: string): Promise<CaseRow | null> {
  const [row] = await db.select().from(cases).where(eq(cases.id, id))
  return row ?? null
}

function aiError(c: Context<HonoEnv>, err: unknown) {
  if (err instanceof NewlyAiError) {
    const status = err.status === 429 ? 429 : 503
    const message = err.status === 429 ? 'The judge has heard enough cases today. Try again tomorrow.' : 'The judge stepped out. Try again in a moment.'
    return c.json({ error: err.code, message }, status)
  }
  throw err
}

const notReportedBy = (userId: string) =>
  sql`not exists (select 1 from ${reports} where ${reports.case_id} = ${cases.id} and ${reports.user_id} = ${userId})`

/** Public cases this person can be shown in a feed: open for voting, not hidden, not reported or blocked by them. */
const listed = (userId: string) =>
  and(
    eq(cases.is_public, true),
    eq(cases.hidden, false),
    isNotNull(cases.opened_at),
    isNull(cases.ruling),
    gt(cases.closes_at, sql`now()`),
    notReportedBy(userId),
    notBlocked(userId),
  )

// The most voted public case from before today that stays open all day. Counting only votes from
// before midnight UTC keeps the pick the same until the next day.
async function featuredCase(db: DB, userId: string): Promise<CaseRow | null> {
  const dayStart = new Date(dayIndex() * DAY_MS)
  const dayBefore = new Date(dayStart.getTime() - DAY_MS)
  const recent = sql`count(*) filter (where ${votes.created_at} >= ${dayBefore.toISOString()}::timestamptz)`
  const [pick] = await db
    .select({ id: cases.id })
    .from(cases)
    .innerJoin(votes, and(eq(votes.case_id, cases.id), lt(votes.created_at, dayStart)))
    .where(and(listed(userId), gt(cases.closes_at, new Date(dayStart.getTime() + DAY_MS))))
    .groupBy(cases.id)
    .having(sql`count(*) >= ${MIN_FEATURED_VOTES}`)
    .orderBy(desc(recent), desc(sql`count(*)`), cases.id)
    .limit(1)
  return pick ? reload(db, pick.id) : null
}

// Built-in cases repeat, but a vote is final, so each run is a fresh copy that closes at midnight UTC.
async function builtInCase(db: DB): Promise<CaseRow | null> {
  const templates = await db
    .select()
    .from(cases)
    .where(and(isNotNull(cases.daily_day), isNull(cases.closes_at)))
    .orderBy(cases.daily_day)
  const today = dayIndex()
  const template = templates[today % (templates.length || 1)]
  if (!template) return null
  const id = `${template.id}-${today}`
  const opened = new Date(today * DAY_MS)
  await db
    .insert(cases)
    .values({
      id,
      code: newCode(),
      author_name: template.author_name,
      title: template.title,
      category: template.category,
      story: template.story,
      defendant_name: template.defendant_name,
      daily_day: template.daily_day,
      mode: 'one',
      opened_at: opened,
      created_at: opened,
      closes_at: new Date(opened.getTime() + DAY_MS),
    })
    .onConflictDoNothing({ target: cases.id })
  return reload(db, id)
}

courtRoutes.get('/court/hot', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const wanted = c.req.query('sort')
  const sort: HotSort = isHotSort(wanted) ? wanted : 'trending'
  // Written with aliases: these subqueries have to refer to the outer row.
  const total = sql`(select count(*) from api.votes v where v.case_id = "cases"."id")`
  const recent = sql`(select count(*) from api.votes v where v.case_id = "cases"."id" and v.created_at > now() - interval '24 hours')`
  const shared = sql`(select count(*) from api.case_shares s where s.case_id = "cases"."id" and s.created_at > now() - interval '24 hours')`
  const juicy = sql`(${recent} + ${SHARE_WEIGHT}::int * ${shared}) * (case when ${bothSidesIn} then ${BOTH_SIDES_BOOST}::numeric else 1 end)`
  const order = {
    juicy: [desc(juicy), desc(cases.opened_at)],
    trending: [desc(recent), desc(total), desc(cases.opened_at)],
    voted: [desc(total), desc(cases.opened_at)],
    new: [desc(cases.opened_at)],
  }[sort]
  const rows = await db
    .select()
    .from(cases)
    .where(and(listed(userId), c.req.query('both') === '1' ? bothSidesIn : undefined))
    .orderBy(...order)
    .limit(30)
  const tallies = await visibleTallies(db, rows.map((r) => r.id), userId)
  return c.json({
    cases: rows.map((r) => {
      const tally = tallies.get(r.id)
      return {
        id: r.id,
        title: r.title,
        category: r.category,
        excerpt: r.story.slice(0, 140),
        closesAt: r.closes_at,
        sides: sidesLabel(r),
        total: tally ? totalOf(tally) : null,
      }
    }),
  })
})

courtRoutes.get('/court/daily', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = (await featuredCase(db, userId)) ?? (await builtInCase(db))
  return c.json({ case: row ? await present(db, row, userId) : null })
})

courtRoutes.get('/court/cases', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await settle(db)
  const [memberships, ballots, reviewed] = await Promise.all([
    db.select({ id: caseMembers.case_id }).from(caseMembers).where(eq(caseMembers.user_id, userId)),
    db.select({ id: votes.case_id }).from(votes).where(eq(votes.user_id, userId)),
    db.select({ id: sentenceReviews.case_id }).from(sentenceReviews).where(eq(sentenceReviews.user_id, userId)),
  ])
  const member = new Set(memberships.map((r) => r.id))
  const voted = new Set(ballots.map((r) => r.id))
  const rated = new Set(reviewed.map((r) => r.id))
  const mine = or(eq(cases.author_id, userId), eq(cases.defendant_id, userId))
  const joined = member.size ? inArray(cases.id, [...member]) : undefined
  // Cases they voted on from a feed, for as long as they could still open them.
  const judged = voted.size
    ? and(
        inArray(cases.id, [...voted]),
        or(and(isNotNull(cases.daily_day), isNotNull(cases.closes_at)), and(eq(cases.is_public, true), eq(cases.hidden, false))),
      )
    : undefined
  const rows = await db
    .select()
    .from(cases)
    .where(or(mine, and(or(joined, judged), isNotNull(cases.opened_at), notBlocked(userId))))
    .orderBy(desc(cases.created_at))
    .limit(60)
  const waiting = rows.filter((r) => !r.opened_at).map((r) => r.id)
  const [tallies, out] = await Promise.all([
    visibleTallies(db, rows.map((r) => r.id), userId),
    waiting.length ? db.select().from(summonses).where(inArray(summonses.case_id, waiting)) : [],
  ])
  const summonsOf = new Map(out.map((s) => [s.case_id, s]))
  return c.json({
    cases: rows.map((r) => {
      const tally = tallies.get(r.id)
      const verdict = r.verdict as Verdict | null
      const s = summonsOf.get(r.id)
      const summons = !s ? null : s.status === 'pending' && isClosed(s.expires_at) ? 'expired' : s.status
      const canRate =
        voted.has(r.id) && !rated.has(r.id) && !verdict?.final && r.sentenced_at !== null && r.sentenced_at.getTime() + REVIEW_MS > Date.now()
      const news =
        r.author_id === userId && (r.author_notice || summons === 'expired')
          ? (r.author_notice ?? 'expired')
          : canRate
            ? 'rate'
            : r.ruling && r.ruling !== 'hung' && !verdict
              ? 'ruled'
              : null
      return {
        id: r.id,
        title: r.title,
        category: r.category,
        defendantName: r.defendant_name,
        role: r.author_id === userId ? 'plaintiff' : r.defendant_id === userId ? 'defendant' : 'juror',
        ruling: r.ruling,
        sides: sidesLabel(r),
        summons,
        summonsEndsAt: s?.expires_at ?? null,
        // What to nudge them about on Home.
        news,
        total: tally ? totalOf(tally) : null,
        isPublic: r.is_public,
        closesAt: r.closes_at,
        createdAt: r.created_at,
      }
    }),
  })
})

courtRoutes.post('/court/cases', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = await readBody(c)
  const title = clean(body.title, 200)
  const story = clean(body.story, 2000)
  const evidence = clean(body.evidence, 1200) || null
  const sideA = clean(body.sideA, NICKNAME_MAX)
  const sideB = clean(body.sideB, NICKNAME_MAX)
  const category = CATEGORIES.includes(String(body.category)) ? String(body.category) : 'Friendships'
  if (title.length < 8) return c.json({ error: 'invalid', message: 'Give the court a question of at least 8 characters.' }, 400)
  if (story.length < 20) return c.json({ error: 'invalid', message: 'Tell your side in at least 20 characters.' }, 400)
  if (!sideA || !sideB) return c.json({ error: 'invalid', message: 'Give both sides a nickname.' }, 400)
  if (sideA.toLowerCase() === sideB.toLowerCase()) return c.json({ error: 'invalid', message: 'The two sides need different nicknames.' }, 400)
  const isPublic = body.isPublic === true
  const hours = VOTING_HOURS.find((h) => h === body.votingHours) ?? null
  if (isPublic && !hours) return c.json({ error: 'invalid', message: 'Choose when voting closes on a public case.' }, 400)
  if (isPublic && hasContactInfo(title, story, evidence ?? '', sideA, sideB)) return c.json(CONTACT_INFO, 400)
  let judge: Judge = 'main'
  if (isPaidJudge(body.judge)) {
    if (!(await liveJudges(db)).includes(body.judge)) return c.json({ error: 'not_available', message: 'That judge isn’t taking cases right now.' }, 403)
    const [owned] = await db
      .select({ judge: judgePurchases.judge })
      .from(judgePurchases)
      .where(and(eq(judgePurchases.user_id, userId), eq(judgePurchases.judge, body.judge)))
      .limit(1)
    if (!owned) return c.json({ error: 'not_owned', message: 'You don’t own that judge yet.' }, 403)
    judge = body.judge
  }
  const id = crypto.randomUUID()
  const twoSided = body.twoSided === true
  if (twoSided) {
    // Before the case itself, so a case never exists without its summons.
    await db.insert(sealedStories).values({ case_id: id, story, evidence })
    await db.insert(summonses).values({
      case_id: id,
      token: newToken(),
      expires_at: new Date(Date.now() + SUMMONS_MS),
      notify_email: c.get('email') ?? null,
    })
  }
  const now = new Date()
  const [row] = await db
    .insert(cases)
    .values({
      id,
      code: newCode(),
      author_id: userId,
      author_name: sideA,
      title,
      category,
      story: twoSided ? '' : story,
      evidence: evidence && !twoSided ? [{ by: sideA, text: evidence, at: now.toISOString() }] : [],
      defendant_name: sideB,
      is_public: isPublic,
      judge,
      mode: twoSided ? 'both' : 'one',
      voting_hours: hours,
      opened_at: twoSided ? null : now,
      closes_at: hours && !twoSided ? new Date(now.getTime() + hours * HOUR_MS) : null,
    })
    .returning()
  await addMember(db, id, userId, 'plaintiff')
  return c.json({ case: await present(db, row!, userId) })
})

courtRoutes.post('/court/join', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = await readBody(c)
  const code = clean(body.code, 12).toUpperCase().replace(/[^A-Z0-9]/g, '')
  const [row] = await db
    .select()
    .from(cases)
    .where(and(eq(cases.code, code), isNotNull(cases.opened_at), isNull(cases.daily_day), notBlocked(userId)))
  if (!row) return c.json({ error: 'not_found', message: 'No case has that code. Check it and try again.' }, 404)
  if (!isSide(row, userId) && !(await roleOf(db, row.id, userId))) await addMember(db, row.id, userId, 'juror')
  return c.json({ id: row.id })
})

// The other side answered on the web, and is now signing in to the app: this ties the account to
// their side, which also means it can't vote on the case.
courtRoutes.post('/court/claim', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const key = clean((await readBody(c)).key, 100)
  const [s] = await db.select({ id: summonses.case_id }).from(summonses).where(eq(summonses.side_key_hash, await sha256Hex(key)))
  const row = s && (await reload(db, s.id))
  if (!row) return c.json(SEALED, 404)
  if (row.defendant_id === userId) return c.json({ id: row.id })
  if (row.author_id === userId) return c.json({ error: 'forbidden', message: 'You can’t be both sides of a case.' }, 403)
  try {
    const [claimed] = await db
      .update(cases)
      .set({ defendant_id: userId })
      .where(and(eq(cases.id, row.id), isNull(cases.defendant_id)))
      .returning({ id: cases.id })
    if (!claimed) return c.json({ error: 'taken', message: 'Another account already holds this side.' }, 409)
  } catch (err) {
    return refused(c, err, { CV002: 'You voted on this case, so you can’t also be one of its sides.' })
  }
  await addMember(db, row.id, userId, 'defendant')
  return c.json({ id: row.id })
})

courtRoutes.get('/court/cases/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await settle(db)
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  if (row.author_id === userId && row.author_notice) await db.update(cases).set({ author_notice: null }).where(eq(cases.id, row.id))
  return c.json({ case: await present(db, row, userId) })
})

courtRoutes.post('/court/cases/:id/vote', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const { choice } = await readBody(c)
  if (!CHOICES.includes(choice as Choice)) return c.json({ error: 'invalid', message: 'Pick a verdict.' }, 400)
  try {
    await db.insert(votes).values({ case_id: row.id, user_id: userId, choice: choice as Choice })
  } catch (err) {
    return refused(c, err, {
      '23505': 'You already voted on this case. Votes are final.',
      CV001: 'Voting on this case has closed.',
      CV002: 'You’re one of the two sides, so you can’t vote on this case.',
    })
  }
  return c.json({ case: await present(db, row, userId) })
})

// Old cases only: cases filed now use a summons.
courtRoutes.post('/court/cases/:id/defense', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || row.daily_day !== null || row.mode !== 'legacy') return c.json(SEALED, 404)
  if (row.author_id === userId) return c.json({ error: 'forbidden', message: 'The plaintiff can’t also be the defendant.' }, 403)
  if (!(await roleOf(db, row.id, userId))) return c.json({ error: 'forbidden', message: 'Join with the case code to answer as the defendant.' }, 403)
  if (row.ruling || isClosed(row.closes_at)) return c.json({ error: 'closed', message: 'This case has closed.' }, 409)
  if (row.defense) return c.json({ error: 'taken', message: 'The other side has already responded.' }, 409)
  const defense = clean((await readBody(c)).defense, 2000)
  if (defense.length < 20) return c.json({ error: 'invalid', message: 'Tell your side in at least 20 characters.' }, 400)
  if (row.is_public && hasContactInfo(defense)) return c.json(CONTACT_INFO, 400)
  try {
    await db.update(cases).set({ defense, defendant_id: userId }).where(and(eq(cases.id, row.id), isNull(cases.defense)))
  } catch (err) {
    return refused(c, err, { CV002: 'You voted on this case, so you can’t also be one of its sides.' })
  }
  await addMember(db, row.id, userId, 'defendant')
  return c.json({ case: await present(db, (await reload(db, row.id))!, userId) })
})

courtRoutes.post('/court/cases/:id/rebuttal', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || !isSide(row, userId)) return c.json(SEALED, 404)
  const text = clean((await readBody(c)).text, REBUTTAL_MAX)
  if (!text) return c.json({ error: 'invalid', message: 'Write your rebuttal first.' }, 400)
  if (row.is_public && hasContactInfo(text)) return c.json(CONTACT_INFO, 400)
  try {
    await db
      .update(cases)
      .set(row.author_id === userId ? { rebuttal_a: text } : { rebuttal_b: text })
      .where(eq(cases.id, row.id))
  } catch (err) {
    return refused(c, err, { CV001: 'Rebuttals have closed.', CV003: 'You already used your rebuttal.' })
  }
  return c.json({ case: await present(db, (await reload(db, row.id))!, userId) })
})

// The other side declined or ran out of time, and the filer goes on alone.
courtRoutes.post('/court/cases/:id/continue', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const id = c.req.param('id')
  try {
    await db.select({ done: sql`api.continue_one_sided(${id}, ${userId})` }).from(sql`(select 1) as t`)
  } catch (err) {
    return refused(c, err, { CV001: 'The other side still has time to answer.', CV002: 'Only the person who filed can do this.' })
  }
  return c.json({ case: await present(db, (await reload(db, id))!, userId) })
})

// Brings in whatever is due: closes a case that has no deadline when a side asks, has the judge write
// the sentence for the jury's ruling, or resentences once when the jurors rejected it.
courtRoutes.post('/court/cases/:id/verdict', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  let row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  if (!row.opened_at) return c.json({ error: 'open', message: 'Voting hasn’t opened yet.' }, 409)
  if (!isTemplate(row) && !row.ruling && !isClosed(row.closes_at)) {
    if (row.closes_at) return c.json({ error: 'open', message: 'The verdict comes when voting closes.' }, 409)
    if (!isSide(row, userId)) return c.json({ error: 'forbidden', message: 'Only the two sides can close the voting.' }, 403)
    await db.update(cases).set({ closes_at: sql`now()` }).where(and(eq(cases.id, row.id), isNull(cases.closes_at)))
  }
  await settle(db)
  row = await reload(db, row.id)
  if (!row) return c.json(SEALED, 404)

  const verdict = row.verdict as Verdict | null
  let again: Resentence | undefined
  if (verdict && !verdict.final && row.sentenced_at) {
    const [out] = await db.select({ outcome: sql<Review | null>`api.review_outcome(${row.id})` }).from(sql`(select 1) as t`)
    if (out?.outcome === 'too_soft' || out?.outcome === 'too_harsh') again = { previous: verdict.sentence, verdict: out.outcome }
  }
  if (isTemplate(row) || !row.ruling || row.ruling === 'hung' || (verdict && !again)) return c.json({ case: await present(db, row, userId) })

  try {
    const { sentence, serious } = await writeSentence(
      c.env,
      userId,
      {
        id: row.id,
        judge: toJudge(row.judge),
        title: row.title,
        category: row.category,
        sideA: row.author_name,
        sideB: row.defendant_name,
        storyA: row.story,
        storyB: row.defense,
        evidence: row.evidence as { by: string; text: string }[],
        rebuttalA: row.rebuttal_a,
        rebuttalB: row.rebuttal_b,
        ruling: row.ruling as Choice,
      },
      again,
    )
    // Two people can ask at once: the first sentence saved stands for both.
    if (again) {
      const next: Verdict = { sentence, final: true, firstSentence: again.previous, review: again.verdict }
      await db
        .update(cases)
        .set({ verdict: next })
        .where(and(eq(cases.id, row.id), sql`${cases.verdict}->>'final' is null`))
    } else {
      const first: Verdict = serious ? { sentence, serious } : { sentence }
      const rated = row.ruling !== 'no_one' && !serious
      await db
        .update(cases)
        .set({ verdict: first, sentenced_at: rated ? sql`now()` : null, ...(serious ? { hidden: true } : {}) })
        .where(and(eq(cases.id, row.id), isNull(cases.verdict)))
    }
  } catch (err) {
    return aiError(c, err)
  }
  const ruled = await reload(db, row.id)
  if (!ruled) return c.json(SEALED, 404)
  return c.json({ case: await present(db, ruled, userId) })
})

courtRoutes.post('/court/cases/:id/review', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const { choice } = await readBody(c)
  if (!REVIEWS.includes(choice as Review)) return c.json({ error: 'invalid', message: 'Pick Too Soft, Fair or Too Harsh.' }, 400)
  try {
    await db.insert(sentenceReviews).values({ case_id: row.id, user_id: userId, choice: choice as Review })
  } catch (err) {
    return refused(c, err, {
      '23505': 'You already rated this sentence.',
      CV001: 'The 24 hours to rate this sentence are over.',
      CV002: 'Only jurors who voted on this case can rate the sentence.',
    })
  }
  return c.json({ case: await present(db, row, userId) })
})

// One way: a poster can always pull a case back from strangers, but not publish one that friends
// joined, or the other party answered, while it was private.
courtRoutes.post('/court/cases/:id/private', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const [updated] = await db
    .update(cases)
    .set({ is_public: false })
    .where(and(eq(cases.id, c.req.param('id')), eq(cases.author_id, userId)))
    .returning()
  if (!updated) return c.json({ error: 'forbidden', message: 'Only the plaintiff can make this case private.' }, 403)
  return c.json({ case: await present(db, updated, userId) })
})

courtRoutes.post('/court/cases/:id/share', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || !isShareable(row)) return c.json({ error: 'forbidden', message: 'Only public cases can be shared.' }, 403)
  // One per person, so sharing in a loop doesn't move the ranking.
  await db.insert(caseShares).values({ case_id: row.id, user_id: userId }).onConflictDoNothing()
  return c.json({ url: webLink(c, `/c/${row.id}`) })
})

courtRoutes.delete('/court/cases/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const row = await reload(db, c.req.param('id'))
  if (!row || row.author_id !== c.get('userId')) return c.json({ error: 'forbidden', message: 'Only the person who filed this case can delete it.' }, 403)
  await db.select({ done: sql`api.purge_case(${row.id})` }).from(sql`(select 1) as t`)
  return c.json({ ok: true })
})

courtRoutes.post('/court/cases/:id/report', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const id = row.id
  await db.insert(reports).values({ id: crypto.randomUUID(), case_id: id, user_id: userId })
  if (row.is_public) {
    const [count] = await db
      .select({ n: sql<number>`count(distinct ${reports.user_id})::int` })
      .from(reports)
      .where(eq(reports.case_id, id))
    if ((count?.n ?? 0) >= REPORTS_TO_HIDE) await db.update(cases).set({ hidden: true }).where(eq(cases.id, id))
  }
  await db.delete(caseMembers).where(and(eq(caseMembers.case_id, id), eq(caseMembers.user_id, userId), eq(caseMembers.role, 'juror')))
  return c.json({ ok: true })
})

// Blocks whoever filed the case, without saying who that is. The filer blocks the other side.
courtRoutes.post('/court/cases/:id/block', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const target = row.author_id === userId ? row.defendant_id : row.author_id
  if (!target) return c.json({ error: 'invalid', message: 'There’s no account to block on this case.' }, 400)
  await db.insert(blocks).values({ user_id: userId, blocked_id: target }).onConflictDoNothing()
  return c.json({ ok: true })
})

// "This case is about me." The other side's own request hides a public case at once; anyone else's waits
// for a person, so one stranger can't take down a case by asking.
courtRoutes.post('/court/cases/:id/removal', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || row.daily_day !== null) return c.json(SEALED, 404)
  const reason = clean((await readBody(c)).reason, 500)
  if (reason.length < 5) return c.json({ error: 'invalid', message: 'Say briefly why this case is about you.' }, 400)
  await db.insert(removalRequests).values({ id: crypto.randomUUID(), case_id: row.id, user_id: userId, reason })
  if (row.defendant_id === userId) await db.update(cases).set({ hidden: true }).where(eq(cases.id, row.id))
  return c.json({ ok: true })
})

courtRoutes.get('/court/record', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await settle(db)
  const [mine, results, [profile], [filedRow]] = await Promise.all([
    db
      .select({
        case_id: votes.case_id,
        choice: votes.choice,
        title: cases.title,
        ruling: cases.ruling,
        sideA: cases.author_name,
        sideB: cases.defendant_name,
      })
      .from(votes)
      .innerJoin(cases, eq(cases.id, votes.case_id))
      .where(eq(votes.user_id, userId))
      .orderBy(desc(votes.created_at)),
    db.select({ matched: jurorResults.matched }).from(jurorResults).where(eq(jurorResults.user_id, userId)),
    db.select({ nickname: jurorProfiles.nickname }).from(jurorProfiles).where(eq(jurorProfiles.user_id, userId)),
    db.select({ filed: sql<number>`count(*)::int` }).from(cases).where(eq(cases.author_id, userId)),
  ])
  const tallies = await visibleTallies(db, mine.map((m) => m.case_id), userId)
  const split: Record<Choice, number> = { side_a: 0, side_b: 0, both: 0, no_one: 0 }
  let mostControversial: { id: string; title: string; share: number } | null = null
  const history = []
  for (const m of mine) {
    const tally = tallies.get(m.case_id)
    // Ballots for "need more evidence", which is no longer a choice, aren't counted anywhere.
    if (!tally || !CHOICES.includes(m.choice as Choice)) continue
    const choice = m.choice as Choice
    const total = totalOf(tally)
    const share = total ? Math.round((tally[choice] / total) * 100) : 100
    split[choice] += 1
    if (total > 1 && share < 50 && (!mostControversial || share < mostControversial.share)) mostControversial = { id: m.case_id, title: m.title, share }
    history.push({ id: m.case_id, title: m.title, choice, share, total, ruling: m.ruling, sideA: m.sideA, sideB: m.sideB })
  }
  const matched = results.filter((r) => r.matched).length
  return c.json({
    votes: history.length,
    filed: Number(filedRow?.filed ?? 0),
    split,
    counted: results.length,
    ...jurorStanding(matched, results.length),
    nickname: profile?.nickname ?? null,
    mostControversial,
    history: history.slice(0, 30),
  })
})

courtRoutes.delete('/court/me', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await db.select({ done: sql`api.purge_case(${cases.id})` }).from(cases).where(eq(cases.author_id, userId))
  await db.delete(votes).where(eq(votes.user_id, userId))
  await db.delete(sentenceReviews).where(eq(sentenceReviews.user_id, userId))
  await db.delete(caseMembers).where(eq(caseMembers.user_id, userId))
  await db.delete(caseShares).where(eq(caseShares.user_id, userId))
  await db.delete(jurorResults).where(eq(jurorResults.user_id, userId))
  await db.delete(jurorProfiles).where(eq(jurorProfiles.user_id, userId))
  await db.delete(judgePurchases).where(eq(judgePurchases.user_id, userId))
  await db.delete(blocks).where(eq(blocks.user_id, userId))
  await db
    .update(cases)
    .set({
      defendant_id: null,
      defense: null,
      rebuttal_b: null,
      evidence: sql`(select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(${cases.evidence}) e where e->>'by' <> ${cases.defendant_name})`,
    })
    .where(eq(cases.defendant_id, userId))
  return c.json({ ok: true })
})
