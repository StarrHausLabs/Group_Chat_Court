import { Hono, type Context } from 'hono'
import { and, desc, eq, gt, inArray, isNotNull, isNull, lt, ne, or, sql } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import {
  bothSidesIn,
  canHaveAftermath,
  caseStamps,
  firstSideFor,
  flipRuns,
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
import { StoreError, ownedJudges } from '../court/purchases'
import { STORE_DOWN } from './judges'
import { CONSENT_NEEDED, ensureConsent, giveConsent, hasConsent, withdrawConsent } from '../court/consent'
import { isPaidJudge, liveJudges, toJudge, type Judge } from '../court/judges'
import { newToken, webLink } from '../court/links'
import { canFlagStory, canVote, deviceOf, flagCount, flagsNeeded, needsEmail, rememberDevice, suspect } from '../court/integrity'
import { AFTERMATH_MAX, dueForAftermath, greatDivide, monthInCourt, newEvidence, recentAftermaths } from '../court/aftermath'
import { THEMES, dailyTemplate, dayIndex, judgeOfTheWeek, themeFor } from '../court/calendar'
import { DETAIL_MAX, asksOf, detailsLeft, detailsOf, isFirstAsk, isNeed, updatesLeft, updatesOf, withDetails } from '../court/info'
import { allTime, usernameOf } from '../court/rewards'
import { FIRST_NAME_MESSAGE, isFirstName } from '../court/usernames'
import { dropPushes, planPushes, prefsOf, pushFiler, pushInfo, pushUpdate, pushVerdictNow, PUSH_KINDS } from '../court/push'
import {
  BOTH_SIDES_BOOST,
  CHOICES,
  DAY_MS,
  HOUR_MS,
  MIN_FEATURED_VOTES,
  NICKNAME_MAX,
  REBUTTAL_MAX,
  REPORTS_TO_HIDE,
  SHARE_WEIGHT,
  SUMMONS_MS,
  VOTING_HOURS,
  hasContactInfo,
  isClosed,
  isHotSort,
  rankFor,
  type Choice,
  type HotSort,
} from '../court/rules'
import { sha256Hex } from '../access/code'
import { sentencingCase, writeSentence } from '../court/sentence'
import { authMiddleware } from '../middleware/auth'
import { createDb, type DB } from '../db/client'
import {
  blocks,
  caseMembers,
  caseShares,
  cases,
  courtPasses,
  judgeNicknames,
  judgePurchases,
  jurorAvatars,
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
import { aiConsents, accountDevices, caseDetails, infoRequests, storyFlags, accountStatus, modAppeals, modItems, modLog, statements, statementAgrees, strikes, adUnlocks, removeAdsPurchases, pushPrefs } from '../db/schema'
import { flipStats } from '../court/cases'
import { AI_PROVIDER, OWNER_EMAIL } from '../court/rules'
import { HELD, accountHold, alertOwner, flag, log, newID, pauseCase, refusalBody, screen, turnsSerious, type Field } from '../court/safety'
import { reviewReport } from '../court/reports'

export const courtRoutes = new Hono<HonoEnv>()
courtRoutes.use('/court/*', authMiddleware)

const CATEGORIES = ['Food', 'Roommates', 'Friends', 'Family', 'Couples', 'Work', 'Pets', 'Other']
/** Three cases about the same nickname from one filer in 30 days is repeat targeting. */
const REPEAT_TARGET = 3
const CONTACT_INFO = { error: 'contact_info', message: 'Public cases can’t include emails, phone numbers or addresses. Take them out and try again.' }
const SEALED = { error: 'not_found', message: 'This case is sealed or has been removed.' }
const PAUSED = { error: 'paused', message: 'This case is paused while we take a look. Voting is on hold.' }
const MIN_FLIP_VOTES = 10

function newCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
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
    eq(cases.paused, false),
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
    // A popular case that fits the day's theme goes first.
    .orderBy(desc(inArray(cases.category, [...themeFor(dayIndex()).categories])), desc(recent), desc(sql`count(*)`), cases.id)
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
  const template = dailyTemplate(templates, today)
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
      defense: template.defense,
      both_in_at: template.defense ? opened : null,
      daily_day: template.daily_day,
      mode: template.defense ? 'both' : 'one',
      opened_at: opened,
      created_at: opened,
      closes_at: new Date(opened.getTime() + DAY_MS),
    })
    .onConflictDoNothing({ target: cases.id })
  return reload(db, id)
}

/** Public cases to vote on, topped up with the court's own when real ones are short. */
const OPEN_CASES = 30
/** They close one by one from 2 to 13 days out, so there are new verdicts every day. */
const FIRST_CLOSE = 2
const CLOSE_SPREAD = 12
/** A case that just closed doesn't come straight back: the people who voted on it are still here. */
const REST_MS = 14 * DAY_MS
/** Case of the Day for this many days ahead stays out of the feed. */
const DAILY_AHEAD = 7

// Fresh copies of the court's own cases, the one seen longest ago first. They carry no votes but real
// ones, are labeled as written by the court, and step aside as people file their own.
async function openHouseCases(db: DB): Promise<void> {
  const [open] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(cases)
    .where(and(eq(cases.is_public, true), eq(cases.hidden, false), eq(cases.paused, false), isNull(cases.ruling), gt(cases.closes_at, sql`now()`)))
  const need = OPEN_CASES - Number(open?.n ?? 0)
  if (need <= 0) return
  const today = dayIndex()
  const templates = await db
    .select()
    .from(cases)
    .where(and(isNotNull(cases.daily_day), isNull(cases.closes_at)))
    .orderBy(cases.daily_day)
  if (!templates.length) return
  const copies = await db
    .select({ id: cases.id, opened: cases.opened_at, closes: cases.closes_at })
    .from(cases)
    .where(sql`${cases.id} like 'house-%'`)
  const last = new Map<string, { opened: number; closes: number }>()
  for (const copy of copies) {
    const key = copy.id.replace(/^house-/, '').replace(/-\d+$/, '')
    const opened = copy.opened?.getTime() ?? 0
    if (opened >= (last.get(key)?.opened ?? 0)) last.set(key, { opened, closes: copy.closes?.getTime() ?? 0 })
  }
  const daily = new Set(Array.from({ length: DAILY_AHEAD }, (_, i) => dailyTemplate(templates, today + i)!.id))
  const picks = templates
    .filter((t) => t.defense && !daily.has(t.id) && (last.get(t.id)?.closes ?? 0) <= Date.now() - REST_MS)
    .sort((a, b) => (last.get(a.id)?.opened ?? 0) - (last.get(b.id)?.opened ?? 0) || a.daily_day! - b.daily_day!)
    .slice(0, need)
  if (!picks.length) return
  const opened = new Date(today * DAY_MS)
  await db
    .insert(cases)
    .values(
      picks.map((t, i) => ({
        id: `house-${t.id}-${today}`,
        code: newCode(),
        author_name: t.author_name,
        title: t.title,
        category: t.category,
        story: t.story,
        defendant_name: t.defendant_name,
        defense: t.defense,
        both_in_at: opened,
        is_public: true,
        mode: 'both',
        opened_at: opened,
        created_at: opened,
        closes_at: new Date(opened.getTime() + (FIRST_CLOSE + (i % CLOSE_SPREAD)) * DAY_MS),
      })),
    )
    .onConflictDoNothing({ target: cases.id })
}

courtRoutes.get('/court/hot', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await openHouseCases(db)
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
  const [tallies, stamps, fresh] = await Promise.all([visibleTallies(db, rows.map((r) => r.id), userId), caseStamps(db, rows), newEvidence(db, rows.map((r) => r.id))])
  return c.json({
    cases: rows.map((r) => {
      const tally = tallies.get(r.id)
      return {
        id: r.id,
        title: r.title,
        category: r.category,
        stamp: stamps.get(r.id)?.scale ?? null,
        // The Flip: the preview never gives away the side this juror hears second.
        excerpt: ((flipRuns(r) && firstSideFor(r.id, userId) === 'b' ? r.defense : r.story) ?? '').slice(0, 140),
        closesAt: r.closes_at,
        sides: sidesLabel(r),
        byCourt: r.author_id === null,
        newEvidence: fresh.has(r.id),
        total: tally ? totalOf(tally) : null,
      }
    }),
  })
})

courtRoutes.get('/court/daily', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = (await featuredCase(db, userId)) ?? (await builtInCase(db))
  const theme = themeFor(dayIndex())
  // Only when the case really fits: a popular case from another category takes the day without the label.
  const fits = row !== null && theme.categories.includes(row.category)
  return c.json({ case: row ? await present(db, row, userId) : null, theme: fits ? { id: theme.id, name: theme.name, blurb: theme.blurb } : null })
})

// Today's theme and the six after it. `at` is 18:00 UTC, so it lands on the right weekday in America too.
courtRoutes.get('/court/calendar', (c) => {
  const today = dayIndex()
  return c.json({
    days: THEMES.map((_, i) => {
      const { id, name, blurb } = themeFor(today + i)
      return { id, name, blurb, at: new Date((today + i + 0.75) * DAY_MS), today: i === 0 }
    }),
  })
})

// What happened after the verdict, and the week's closest call.
courtRoutes.get('/court/stories', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const [aftermaths, divide] = await Promise.all([recentAftermaths(db, userId), greatDivide(db, userId)])
  return c.json({ aftermaths, divide })
})

courtRoutes.get('/court/month', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  return c.json({ month: await monthInCourt(db, c.get('userId'), c.req.query('which') === 'last' ? 1 : 0) })
})

courtRoutes.get('/court/cases', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await settle(db)
  const [memberships, ballots] = await Promise.all([
    db.select({ id: caseMembers.case_id }).from(caseMembers).where(eq(caseMembers.user_id, userId)),
    db.select({ id: votes.case_id }).from(votes).where(eq(votes.user_id, userId)),
  ])
  const member = new Set(memberships.map((r) => r.id))
  const voted = new Set(ballots.map((r) => r.id))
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
    // Never a stock copy of a court case: those are never in session.
    .where(and(or(isNull(cases.daily_day), isNotNull(cases.closes_at)), or(mine, and(or(joined, judged), isNotNull(cases.opened_at), eq(cases.paused, false), notBlocked(userId)))))
    // Their own first, so a busy juror's votes never push their cases past the limit.
    .orderBy(sql`coalesce(${mine}, false) desc`, desc(cases.created_at))
    .limit(60)
  const waiting = rows.filter((r) => !r.opened_at).map((r) => r.id)
  const [tallies, out, stamps, untold] = await Promise.all([
    visibleTallies(db, rows.map((r) => r.id), userId),
    waiting.length ? db.select().from(summonses).where(inArray(summonses.case_id, waiting)) : [],
    caseStamps(db, rows),
    dueForAftermath(db, rows, userId),
  ])
  const summonsOf = new Map(out.map((s) => [s.case_id, s]))
  return c.json({
    cases: rows.map((r) => {
      const tally = tallies.get(r.id)
      const verdict = r.verdict as Verdict | null
      const s = summonsOf.get(r.id)
      const summons = !s ? null : s.status === 'pending' && isClosed(s.expires_at) ? 'expired' : s.status
      const news =
        r.author_id === userId && (r.author_notice || summons === 'expired')
          ? (r.author_notice ?? 'expired')
          : r.ruling && r.ruling !== 'hung' && !verdict
              ? 'ruled'
              : untold.has(r.id)
                ? 'tell_us'
                : null
      return {
        id: r.id,
        title: r.title,
        category: r.category,
        defendantName: r.defendant_name,
        role: r.author_id === userId ? 'plaintiff' : r.defendant_id === userId ? 'defendant' : 'juror',
        ruling: r.ruling,
        stamp: stamps.get(r.id)?.scale ?? null,
        sides: sidesLabel(r),
        summons,
        summonsEndsAt: s?.expires_at ?? null,
        // What to nudge them about on Home.
        news,
        total: tally ? totalOf(tally) : null,
        isPublic: r.is_public,
        paused: r.paused,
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
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  const email = await needsEmail(db, userId)
  if (email) return c.json(email.body, email.status)
  if (!(await ensureConsent(db, userId, body))) return c.json(CONSENT_NEEDED, 428)
  const title = clean(body.title, 200)
  const story = clean(body.story, 2000)
  const evidence = clean(body.evidence, 1200) || null
  // Whoever files goes by their username. The other side gets a made-up name, never a real one.
  const profile = await usernameOf(db, userId)
  if (!profile) return c.json({ error: 'username_needed', message: 'Pick your username first.' }, 409)
  await rememberDevice(c, db, userId)
  // Anonymous to everyone but the owner, who can still act on a report.
  const anonymous = body.anonymous === true
  const sideA = anonymous ? 'Anonymous' : profile.nickname
  const sideB = clean(body.sideB, NICKNAME_MAX)
  const category = CATEGORIES.includes(String(body.category)) ? String(body.category) : 'Other'
  if (title.length < 8) return c.json({ error: 'invalid', message: 'Give the court a question of at least 8 characters.' }, 400)
  if (story.length < 20) return c.json({ error: 'invalid', message: 'Tell your side in at least 20 characters.' }, 400)
  if (!sideB) return c.json({ error: 'invalid', message: 'Give the other side a silly name.' }, 400)
  if (isFirstName(sideB)) return c.json({ error: 'invalid', message: FIRST_NAME_MESSAGE }, 400)
  if (sideA.toLowerCase() === sideB.toLowerCase()) return c.json({ error: 'invalid', message: 'Give the other side a name that isn’t yours.' }, 400)
  const isPublic = body.isPublic === true
  const hours = VOTING_HOURS.find((h) => h === body.votingHours) ?? null
  if (isPublic && !hours) return c.json({ error: 'invalid', message: 'Choose when voting closes on a public case.' }, 400)
  if (isPublic && hasContactInfo(title, story, evidence ?? '', sideA, sideB)) return c.json(CONTACT_INFO, 400)
  let judge: Judge = 'main'
  if (isPaidJudge(body.judge)) {
    const live = await liveJudges(db)
    if (!live.includes(body.judge)) return c.json({ error: 'not_available', message: 'That judge isn’t taking cases right now.' }, 403)
    // Judge of the Week is free for everyone, whatever the store says.
    let owned = judgeOfTheWeek(live) === body.judge
    try {
      owned ||= (await ownedJudges(db, userId)).includes(body.judge)
    } catch (err) {
      if (!(err instanceof StoreError)) throw err
      return c.json(STORE_DOWN, 503)
    }
    if (!owned) return c.json({ error: 'not_owned', message: 'You don’t own that judge yet.' }, 403)
    judge = body.judge
  }
  const id = crypto.randomUUID()
  const fields: Field[] = [
    { label: 'title', text: title },
    { label: 'story', text: story },
    { label: 'evidence', text: evidence ?? '' },
    { label: 'other side’s nickname', text: sideB },
  ]
  const checked = await screen(c, db, userId, { kind: 'case', caseID: id, fields })
  if (checked.outcome === 'block') return c.json(refusalBody(checked.refusal!), 400)
  let paused = checked.outcome === 'hold'
  const since = new Date(Date.now() - 30 * DAY_MS)
  const [repeat] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(cases)
    .where(and(eq(cases.author_id, userId), gt(cases.created_at, since), sql`lower(${cases.defendant_name}) = lower(${sideB})`))
  if (Number(repeat?.n ?? 0) + 1 >= REPEAT_TARGET && !paused) {
    paused = true
    await flag(c, db, {
      kind: 'case',
      source: 'auto',
      caseID: id,
      authorID: userId,
      excerpt: `${title}\n${story}`.slice(0, 600),
      outcome: 'held',
      category: 'harassment',
      reason: `Possible repeat targeting: case number ${Number(repeat?.n ?? 0) + 1} about “${sideB}” from the same person in 30 days.`,
      priority: 'high',
      status: 'open',
    })
  }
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
      flip_on: twoSided && body.flip !== false,
      anonymous: anonymous ? 1 : 0,
      statements_off: body.comments === false,
      voting_hours: hours,
      paused,
      opened_at: twoSided ? null : now,
      closes_at: hours && !twoSided ? new Date(now.getTime() + hours * HOUR_MS) : null,
    })
    .returning()
  await addMember(db, id, userId, 'plaintiff')
  planPushes(c, db, { userId })
  return c.json({ case: await present(db, row!, userId), held: paused ? HELD : null })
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
  planPushes(c, db, { userId })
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
  if (row.paused) return c.json(PAUSED, 409)
  const { choice, firstChoice } = await readBody(c)
  if (!CHOICES.includes(choice as Choice)) return c.json({ error: 'invalid', message: 'Pick who’s guilty.' }, 400)
  // The Flip: the vote before the other side's story. Only the final choice counts.
  const stop = await canVote(c, db, userId, [row.author_id, row.defendant_id])
  if (stop) return c.json(stop.body, stop.status)
  const first = flipRuns(row) && CHOICES.includes(firstChoice as Choice) ? (firstChoice as Choice) : null
  try {
    await db.insert(votes).values({ case_id: row.id, user_id: userId, choice: choice as Choice, first_choice: first, device: deviceOf(c) })
  } catch (err) {
    // The same phone, another account.
    if ((err as { constraint?: unknown } | null)?.constraint === 'votes_one_per_device') {
      await suspect(c, db, userId, 'Tried to vote again on a case from a phone that already voted on it.')
      return c.json({ error: 'already_voted', message: 'This phone already voted on this case. One person, one vote.' }, 409)
    }
    return refused(c, err, {
      '23505': 'You already voted on this case. Votes are final.',
      CV001: 'Voting on this case has closed.',
      CV002: 'You’re one of the two sides, so you can’t vote on this case.',
    })
  }
  planPushes(c, db, { userId })
  return c.json({ case: await present(db, row, userId) })
})

// After the final vote: was this a mountain or a molehill? Once, and only by someone who voted.
courtRoutes.post('/court/cases/:id/scale', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const { scale } = await readBody(c)
  if (scale !== 'mountain' && scale !== 'molehill') return c.json({ error: 'invalid', message: 'Pick Mountain or Molehill.' }, 400)
  try {
    const [done] = await db
      .update(votes)
      .set({ scale })
      .where(and(eq(votes.case_id, row.id), eq(votes.user_id, userId), isNull(votes.scale)))
      .returning({ id: votes.case_id })
    if (!done) return c.json({ error: 'refused', message: 'Vote first, then call it.' }, 409)
  } catch (err) {
    return refused(c, err, {
      CV001: 'Voting on this case has closed.',
      CV003: 'You already called this one.',
      CV005: 'You said no one is guilty, so there’s nothing to call.',
    })
  }
  return c.json({ case: await present(db, row, userId) })
})

// Cases where the most jurors changed their mind after hearing the other side.
courtRoutes.get('/court/flips', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const rows = await db
    .select()
    .from(cases)
    .where(and(eq(cases.is_public, true), eq(cases.hidden, false), eq(cases.paused, false), isNotNull(cases.both_in_at), notReportedBy(userId), notBlocked(userId)))
    .orderBy(desc(cases.opened_at))
    .limit(100)
  const stats = await flipStats(db, rows.map((r) => r.id))
  const list = rows
    .map((r) => ({ r, s: stats.get(r.id) }))
    .filter((x) => x.s && x.s.flips >= MIN_FLIP_VOTES && x.s.flipped > 0)
    .sort((a, b) => b.s!.percent - a.s!.percent || b.s!.flips - a.s!.flips)
    .slice(0, 10)
  return c.json({
    cases: list.map(({ r, s }) => ({ id: r.id, title: r.title, category: r.category, flipped: s!.percent, votes: s!.flips, closed: Boolean(r.ruling) || isClosed(r.closes_at) })),
  })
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
  const defenseBody = await readBody(c)
  const defense = clean(defenseBody.defense, 2000)
  if (defense.length < 20) return c.json({ error: 'invalid', message: 'Tell your side in at least 20 characters.' }, 400)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  if (!(await ensureConsent(db, userId, defenseBody))) return c.json(CONSENT_NEEDED, 428)
  const checked = await screen(c, db, userId, { kind: 'defense', caseID: row.id, fields: [{ label: 'your side', text: defense }] })
  if (checked.outcome === 'block') {
    if (turnsSerious(checked.check)) await pauseCase(c, db, row.id, checked.check.reason, true)
    return c.json(refusalBody(checked.refusal!), 400)
  }
  if (checked.outcome === 'hold') await pauseCase(c, db, row.id, `Response held: ${checked.check.reason}`)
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
  const body = await readBody(c)
  const text = clean(body.text, REBUTTAL_MAX)
  if (!text) return c.json({ error: 'invalid', message: 'Write your rebuttal first.' }, 400)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  if (!(await ensureConsent(db, userId, body))) return c.json(CONSENT_NEEDED, 428)
  const checked = await screen(c, db, userId, { kind: 'rebuttal', caseID: row.id, fields: [{ label: 'rebuttal', text }] })
  if (checked.outcome === 'block') {
    if (turnsSerious(checked.check)) await pauseCase(c, db, row.id, checked.check.reason, true)
    return c.json(refusalBody(checked.refusal!), 400)
  }
  if (checked.outcome === 'hold') await pauseCase(c, db, row.id, `Rebuttal held: ${checked.check.reason}`)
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

// "Something's missing: need more info." It isn't a vote: the juror can still cast one whenever they like.
courtRoutes.post('/court/cases/:id/ask-info', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  if (!row.author_id || isSide(row, userId)) return c.json({ error: 'forbidden', message: 'You can’t ask for more info on this case.' }, 403)
  if (row.paused) return c.json(PAUSED, 409)
  if (!row.opened_at || row.ruling || isClosed(row.closes_at)) return c.json({ error: 'closed', message: 'Voting isn’t open on this case.' }, 409)
  const { need } = await readBody(c)
  if (!isNeed(need)) return c.json({ error: 'invalid', message: 'Pick what’s missing.' }, 400)
  const email = await needsEmail(db, userId)
  if (email) return c.json(email.body, email.status)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  const [voted] = await db.select({ id: votes.user_id }).from(votes).where(and(eq(votes.case_id, row.id), eq(votes.user_id, userId)))
  if (voted) return c.json({ error: 'voted', message: 'You already voted on this case.' }, 409)
  const [added] = await db.insert(infoRequests).values({ case_id: row.id, user_id: userId, need }).onConflictDoNothing().returning({ id: infoRequests.case_id })
  if (added && isFirstAsk(await asksOf(db, row.id), await detailsOf(db, row.id))) {
    await db.update(cases).set({ author_notice: 'needs_info' }).where(and(eq(cases.id, row.id), isNull(cases.author_notice)))
    await pushInfo(c, db, row, 'needs_info', [row.author_id, row.defendant_id])
  }
  return c.json({ case: await present(db, (await reload(db, row.id))!, userId) })
})

// A side adds what jurors said was missing. Nothing already on the case changes.
courtRoutes.post('/court/cases/:id/add-info', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || !isSide(row, userId)) return c.json(SEALED, 404)
  if (row.paused) return c.json(PAUSED, 409)
  if (!row.opened_at || row.ruling || isClosed(row.closes_at)) return c.json({ error: 'closed', message: 'Voting isn’t open on this case.' }, 409)
  const side = row.author_id === userId ? 'a' : 'b'
  if (detailsLeft(await detailsOf(db, row.id), side) === 0) return c.json({ error: 'limit', message: 'You’ve added all you can to this case.' }, 409)
  const body = await readBody(c)
  const text = clean(body.text, DETAIL_MAX)
  if (!text) return c.json({ error: 'invalid', message: 'Write the missing details first.' }, 400)
  if (row.is_public && hasContactInfo(text)) return c.json(CONTACT_INFO, 400)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  if (!(await ensureConsent(db, userId, body))) return c.json(CONSENT_NEEDED, 428)
  const checked = await screen(c, db, userId, { kind: 'evidence', caseID: row.id, fields: [{ label: 'added details', text }] })
  if (checked.outcome === 'block') {
    if (turnsSerious(checked.check)) await pauseCase(c, db, row.id, checked.check.reason, true)
    return c.json(refusalBody(checked.refusal!), 400)
  }
  if (checked.outcome === 'hold') await pauseCase(c, db, row.id, `Added details held: ${checked.check.reason}`)
  await db.insert(caseDetails).values({ id: newID(), case_id: row.id, user_id: userId, side, text })
  const now = (await reload(db, row.id))!
  const voted = new Set((await db.select({ id: votes.user_id }).from(votes).where(eq(votes.case_id, row.id))).map((v) => v.id))
  await pushInfo(c, db, now, 'more_info', (await asksOf(db, row.id)).map((a) => a.user_id).filter((id) => !voted.has(id)))
  // Votes are final, but the people who cast them still want to know.
  await pushUpdate(c, db, row.id, userId, 'evidence')
  return c.json({ case: await present(db, now, userId) })
})

// After the verdict: each side can tell the jurors what happened next, or add evidence that turned up late.
// It stays with the case and never changes the verdict; that takes an appeal.
courtRoutes.post('/court/cases/:id/aftermath', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || !isSide(row, userId)) return c.json(SEALED, 404)
  if (row.paused) return c.json(PAUSED, 409)
  if (!canHaveAftermath(row)) return c.json({ error: 'not_ready', message: 'You can tell the aftermath once the verdict is in.' }, 409)
  const side = row.author_id === userId ? 'a' : 'b'
  if (updatesLeft(await updatesOf(db, row.id), side) === 0) return c.json({ error: 'limit', message: 'You’ve added all you can to this case.' }, 409)
  const body = await readBody(c)
  const kind = body.kind === 'late' ? 'late' : 'aftermath'
  const text = clean(body.text, AFTERMATH_MAX)
  if (text.length < 10) return c.json({ error: 'invalid', message: 'Tell the jury what happened in at least 10 characters.' }, 400)
  if (row.is_public && hasContactInfo(text)) return c.json(CONTACT_INFO, 400)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  if (!(await ensureConsent(db, userId, body))) return c.json(CONSENT_NEEDED, 428)
  const checked = await screen(c, db, userId, { kind: 'evidence', caseID: row.id, fields: [{ label: 'what happened after the verdict', text }] })
  if (checked.outcome === 'block') {
    if (turnsSerious(checked.check)) await pauseCase(c, db, row.id, checked.check.reason, true)
    return c.json(refusalBody(checked.refusal!), 400)
  }
  if (checked.outcome === 'hold') await pauseCase(c, db, row.id, `Aftermath held: ${checked.check.reason}`)
  await db.insert(caseDetails).values({ id: newID(), case_id: row.id, user_id: userId, side, kind, text })
  await pushUpdate(c, db, row.id, userId, kind)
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
  await dropPushes(c, db, { caseID: id, kinds: ['expiring'] })
  planPushes(c, db, { caseID: id })
  return c.json({ case: await present(db, (await reload(db, id))!, userId) })
})

// Brings in whatever is due: closes a case that has no deadline when a side asks, has the judge write
// the sentence for the jury's ruling and their mountain-or-molehill call.
courtRoutes.post('/court/cases/:id/verdict', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  let row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  if (!row.opened_at) return c.json({ error: 'open', message: 'Voting hasn’t opened yet.' }, 409)
  if (!isTemplate(row) && !row.ruling && !isClosed(row.closes_at)) {
    if (row.closes_at) return c.json({ error: 'open', message: 'The jury’s verdict comes when voting closes.' }, 409)
    if (!isSide(row, userId)) return c.json({ error: 'forbidden', message: 'Only the two sides can close the voting.' }, 403)
    await db.update(cases).set({ closes_at: sql`now()` }).where(and(eq(cases.id, row.id), isNull(cases.closes_at)))
    await pushVerdictNow(c, db, row.id, userId)
  }
  await settle(db)
  row = await reload(db, row.id)
  if (!row) return c.json(SEALED, 404)

  if (row.paused || isTemplate(row) || !row.ruling || row.ruling === 'hung' || row.verdict) return c.json({ case: await present(db, row, userId) })

  try {
    // Mountain makes the judge firmer, molehill lighter and sillier. A tie is a molehill.
    const scale = (await caseStamps(db, [row])).get(row.id)?.scale ?? 'molehill'
    const counts = (await visibleTallies(db, [row.id], userId)).get(row.id)
    if (!counts) return c.json({ case: await present(db, row, userId) })
    const { sentence, serious } = await writeSentence(c.env, userId, sentencingCase(await withDetails(db, row), scale, counts))
    const first: Verdict = serious ? { sentence, serious } : { sentence, scale }
    // Two people can ask at once: the first sentence saved stands for both.
    await db
      .update(cases)
      .set({ verdict: first, sentenced_at: sql`now()`, ...(serious ? { hidden: true } : {}) })
      .where(and(eq(cases.id, row.id), isNull(cases.verdict)))
  } catch (err) {
    return aiError(c, err)
  }
  const ruled = await reload(db, row.id)
  if (!ruled) return c.json(SEALED, 404)
  return c.json({ case: await present(db, ruled, userId) })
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

courtRoutes.post('/court/cases/:id/card-approval', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const ok = (await readBody(c)).ok === true
  const row = await reload(db, c.req.param('id'))
  if (!row || row.is_public || row.daily_day !== null) return c.json({ error: 'forbidden', message: 'Only private cases need both sides to approve a card.' }, 403)
  const col = row.author_id === userId ? 'a' : row.defendant_id === userId ? 'b' : null
  if (!col) return c.json({ error: 'forbidden', message: 'Only the two sides of the case can approve a card.' }, 403)
  const [updated] = await db
    .update(cases)
    .set(col === 'a' ? { share_ok_a: ok } : { share_ok_b: ok })
    .where(eq(cases.id, row.id))
    .returning()
  if (!updated) return c.json(SEALED, 404)
  return c.json({ case: await present(db, updated, userId) })
})

courtRoutes.delete('/court/cases/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const row = await reload(db, c.req.param('id'))
  if (!row || row.author_id !== c.get('userId')) return c.json({ error: 'forbidden', message: 'Only the person who filed this case can delete it.' }, 403)
  await dropPushes(c, db, { caseID: row.id })
  await db.select({ done: sql`api.purge_case(${row.id})` }).from(sql`(select 1) as t`)
  return c.json({ ok: true })
})

courtRoutes.post('/court/cases/:id/report', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const id = row.id
  const reason = clean((await readBody(c)).reason, 300) || null
  const evidence = ((await withDetails(db, row)).evidence as { text: string }[]).map((e) => e.text).join('\n')
  const aftermath = (await updatesOf(db, id)).map((a) => a.text).join('\n')
  const result = await reviewReport(c, db, {
    reporterID: userId,
    caseID: id,
    target: 'case',
    targetUser: row.author_id,
    kind: 'case',
    fields: [
      { label: 'title', text: row.title },
      { label: 'story', text: row.story },
      { label: 'other side', text: row.defense ?? '' },
      { label: 'evidence', text: evidence },
      { label: 'rebuttals', text: [row.rebuttal_a, row.rebuttal_b].filter(Boolean).join('\n') },
      { label: 'the AI judge’s sentence', text: (row.verdict as Verdict | null)?.sentence ?? '' },
      { label: 'what happened after the verdict', text: aftermath },
    ],
    reason,
    hideAt: REPORTS_TO_HIDE,
    hide: async () => {
      await db.update(cases).set({ hidden: true, paused: true }).where(eq(cases.id, id))
      await dropPushes(c, db, { caseID: id })
    },
  })
  if (result === 'limited') return c.json({ error: 'limited', message: 'You’ve sent a lot of reports today. Try again tomorrow.' }, 429)
  await db.delete(caseMembers).where(and(eq(caseMembers.case_id, id), eq(caseMembers.user_id, userId), eq(caseMembers.role, 'juror')))
  return c.json({ ok: true })
})

// "This story is made up." Jurors who voted can say so. Enough of them, and the case leaves public view:
// it stays in the filer's My cases, open to friends with the code. The owner hears about every one and can
// put it back for good, so a group that just doesn't like someone can't keep them off.
courtRoutes.post('/court/cases/:id/made-up', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  if (!row.author_id || !row.is_public || isSide(row, userId)) return c.json({ error: 'forbidden', message: 'This case can’t be flagged.' }, 403)
  const device = deviceOf(c)
  if (!device) return c.json({ error: 'update', message: 'Update the app to flag a story.' }, 400)
  const email = await needsEmail(db, userId)
  if (email) return c.json(email.body, email.status)
  const problem = await canFlagStory(db, userId, row.id)
  if (problem) return c.json({ error: 'not_yet', message: problem }, 403)
  await db.insert(storyFlags).values({ case_id: row.id, user_id: userId, device }).onConflictDoNothing()
  if (row.flags_cleared) return c.json({ ok: true, hidden: false })
  const [jurors] = await db.select({ n: sql<number>`count(*)::int` }).from(votes).where(eq(votes.case_id, row.id))
  const flags = await flagCount(db, row.id)
  if (flags < flagsNeeded(Number(jurors?.n ?? 0))) return c.json({ ok: true, hidden: false })
  const [moved] = await db
    .update(cases)
    .set({ is_public: false, flagged_fiction: true, author_notice: 'made_up' })
    .where(and(eq(cases.id, row.id), eq(cases.is_public, true)))
    .returning({ id: cases.id })
  if (moved) {
    await pushFiler(c, db, row.id, 'made_up')
    await flag(c, db, {
      kind: 'case',
      source: 'report',
      caseID: row.id,
      authorID: row.author_id,
      excerpt: `${row.title}\n${row.story}`,
      outcome: 'hidden',
      category: 'made_up',
      reason: `${flags} jurors thought this story was made up, so it’s out of public view. It’s still in your cases, and friends can join with the case code.`,
      priority: 'normal',
      status: 'open',
      reporters: flags,
    })
    await alertOwner(
      c.env,
      'A story was flagged as made up',
      `${flags} jurors flagged “${row.title}” as made up, so it left public view. The filer can still share it with friends.\n\nIf it looks fine to you, allow it on the Admin screen and it goes back for good.`,
    )
  }
  return c.json({ ok: true, hidden: Boolean(moved) })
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
  await alertOwner(
    c.env,
    'Removal request: “this case is about me”',
    `Case: ${row.title}\nFrom: ${row.defendant_id === userId ? 'the other side of the case (hidden right away)' : 'someone who isn’t a side (still showing)'}\nReason: ${reason}\n\nReview it on the Moderation screen in the app.`,
  )
  return c.json({ ok: true })
})

courtRoutes.get('/court/record', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await settle(db)
  const [mine, results, [profile], [filedRow], mineScore] = await Promise.all([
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
    allTime(db, userId),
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
  const score = mineScore[0]?.score ?? 0
  return c.json({
    votes: history.length,
    filed: Number(filedRow?.filed ?? 0),
    split,
    counted: results.length,
    // Shown as a fun fact. It earns nothing.
    match: results.length ? Math.round((matched / results.length) * 100) : null,
    score,
    rank: rankFor(score),
    nickname: profile?.nickname ?? null,
    mostControversial,
    history: history.slice(0, 30),
  })
})

courtRoutes.get('/court/notifications', async (c) => c.json({ prefs: await prefsOf(createDb(c.env.DATABASE_URL), c.get('userId')) }))

courtRoutes.put('/court/notifications', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = await readBody(c)
  const prefs = await prefsOf(db, userId)
  for (const kind of PUSH_KINDS) if (typeof body[kind] === 'boolean') prefs[kind] = body[kind]
  await db.insert(pushPrefs).values({ user_id: userId, ...prefs }).onConflictDoUpdate({ target: pushPrefs.user_id, set: prefs })
  const off = PUSH_KINDS.filter((kind) => !prefs[kind])
  if (off.length) await dropPushes(c, db, { userId, kinds: off })
  planPushes(c, db, { userId })
  return c.json({ prefs })
})

// The phone just allowed notifications: schedules the ones it would have missed.
courtRoutes.post('/court/notifications/sync', async (c) => {
  planPushes(c, createDb(c.env.DATABASE_URL), { userId: c.get('userId') })
  return c.json({ ok: true })
})

courtRoutes.delete('/court/me', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await dropPushes(c, db, { authorID: userId })
  await dropPushes(c, db, { userId })
  await db.delete(pushPrefs).where(eq(pushPrefs.user_id, userId))
  await db.select({ done: sql`api.purge_case(${cases.id})` }).from(cases).where(eq(cases.author_id, userId))
  await db.delete(votes).where(eq(votes.user_id, userId))
  await db.delete(sentenceReviews).where(eq(sentenceReviews.user_id, userId))
  await db.delete(judgeNicknames).where(eq(judgeNicknames.user_id, userId))
  await db.delete(jurorAvatars).where(eq(jurorAvatars.user_id, userId))
  await db.delete(caseMembers).where(eq(caseMembers.user_id, userId))
  await db.delete(caseShares).where(eq(caseShares.user_id, userId))
  await db.delete(jurorResults).where(eq(jurorResults.user_id, userId))
  await db.delete(jurorProfiles).where(eq(jurorProfiles.user_id, userId))
  await db.delete(courtPasses).where(eq(courtPasses.user_id, userId))
  await db.delete(storyFlags).where(eq(storyFlags.user_id, userId))
  await db.delete(infoRequests).where(eq(infoRequests.user_id, userId))
  await db.delete(caseDetails).where(eq(caseDetails.user_id, userId))
  await db.delete(accountDevices).where(eq(accountDevices.user_id, userId))
  await db.delete(judgePurchases).where(eq(judgePurchases.user_id, userId))
  await db.delete(blocks).where(or(eq(blocks.user_id, userId), eq(blocks.blocked_id, userId)))
  await db.delete(statementAgrees).where(or(eq(statementAgrees.user_id, userId), eq(statementAgrees.author_id, userId)))
  await db.delete(statements).where(eq(statements.user_id, userId))
  await db.delete(reports).where(eq(reports.user_id, userId))
  await db.update(reports).set({ target_user: null }).where(eq(reports.target_user, userId))
  await db.delete(removalRequests).where(eq(removalRequests.user_id, userId))
  await db.delete(adUnlocks).where(eq(adUnlocks.user_id, userId))
  await db.delete(removeAdsPurchases).where(eq(removeAdsPurchases.user_id, userId))
  await db.delete(aiConsents).where(eq(aiConsents.user_id, userId))
  await db.delete(strikes).where(eq(strikes.user_id, userId))
  await db.delete(modAppeals).where(eq(modAppeals.user_id, userId))
  await db.delete(accountStatus).where(eq(accountStatus.user_id, userId))
  await db.delete(modLog).where(eq(modLog.user_id, userId))
  await db.delete(modItems).where(eq(modItems.author_id, userId))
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

const OUTCOME_TEXT: Record<string, string> = {
  held: 'Waiting for a quick review before it appears.',
  hidden: 'Hidden after a review.',
  blocked: 'Not posted.',
}

// What of theirs is hidden or waiting, why, and how to appeal. Never who reported it.
// A 'person' item is a note to the owner about a possible bot. Nothing of theirs is hidden or held by it, so it isn't shown.
courtRoutes.get('/court/notices', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const [items, appeals, hold, consent] = await Promise.all([
    db
      .select()
      .from(modItems)
      .where(and(eq(modItems.author_id, userId), inArray(modItems.outcome, ['held', 'hidden']), ne(modItems.kind, 'person'), sql`not (${modItems.kind} = 'nickname' and ${modItems.status} in ('dismissed', 'approved'))`, gt(modItems.created_at, new Date(Date.now() - 30 * DAY_MS))))
      .orderBy(desc(modItems.created_at))
      .limit(20),
    db.select().from(modAppeals).where(eq(modAppeals.user_id, userId)),
    accountHold(db, userId),
    hasConsent(db, userId),
  ])
  const appealed = new Map(appeals.map((a) => [a.item_id, a.status]))
  return c.json({
    account: hold ? refusalBody(hold) : null,
    accountAppeal: appeals.find((a) => !a.item_id)?.status ?? null,
    aiConsent: consent,
    aiProvider: AI_PROVIDER,
    notices: items.map((i) => ({
      id: i.id,
      kind: i.kind,
      caseID: i.case_id,
      status: i.status === 'open' ? OUTCOME_TEXT[i.outcome] ?? 'Under review.' : i.status === 'approved' ? 'Approved and back up.' : 'Removed.',
      reason: i.reason,
      appeal: appealed.get(i.id) ?? null,
      canAppeal: !appealed.has(i.id),
    })),
    appealTo: OWNER_EMAIL,
  })
})

// An appeal goes to a person: the AI never decides one.
courtRoutes.post('/court/appeals', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = await readBody(c)
  const text = clean(body.text, 500)
  if (text.length < 5) return c.json({ error: 'invalid', message: 'Say briefly why this should come back.' }, 400)
  const itemID = typeof body.itemID === 'string' ? body.itemID : null
  if (itemID) {
    const [item] = await db.select({ id: modItems.id }).from(modItems).where(and(eq(modItems.id, itemID), eq(modItems.author_id, userId)))
    if (!item) return c.json({ error: 'not_found', message: 'That notice is gone.' }, 404)
  }
  const [open] = await db
    .select({ id: modAppeals.id })
    .from(modAppeals)
    .where(and(eq(modAppeals.user_id, userId), itemID ? eq(modAppeals.item_id, itemID) : isNull(modAppeals.item_id), eq(modAppeals.status, 'open')))
  if (open) return c.json({ error: 'taken', message: 'Your appeal is already waiting for a review.' }, 409)
  const id = newID()
  await db.insert(modAppeals).values({ id, user_id: userId, item_id: itemID, text })
  await log(db, { itemID, actor: 'system', action: 'appeal', userID: userId, note: text.slice(0, 200) })
  await alertOwner(c.env, 'New appeal', `Someone appealed ${itemID ? 'a moderation decision' : 'their account pause'}:\n\n${text}\n\nDecide it on the Moderation screen in the app.`)
  return c.json({ ok: true })
})

courtRoutes.post('/court/consent', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  await giveConsent(db, c.get('userId'))
  return c.json({ ok: true, provider: AI_PROVIDER })
})

// Taking it back. Nothing new they write is sent until they agree again.
courtRoutes.delete('/court/consent', async (c) => {
  await withdrawConsent(createDb(c.env.DATABASE_URL), c.get('userId'))
  return c.json({ ok: true })
})
