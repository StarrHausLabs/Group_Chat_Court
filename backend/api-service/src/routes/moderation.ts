import { Hono } from 'hono'
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm'
import { requireRole } from '../access'
import { createDb, type DB } from '../db/client'
import { accountStatus, appSettings, caseMembers, cases, judgeSettings, jurorProfiles, modAppeals, modItems, modLog, removalRequests, reports, statementAgrees, statements } from '../db/schema'
import { checkContent, log, maybeSendSummary, outcomeOf, wordCheck, type Kind } from '../court/safety'
import { dropPushes, planPushes } from '../court/push'
import { DAY_MS, HOUR_MS } from '../court/rules'
import { HIDDEN_JUDGES, isPaidJudge, liveJudges } from '../court/judges'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'

// Cases hidden by reports, and requests to take a case down, wait here for one of the app's admins.
export const moderationRoutes = new Hono<HonoEnv>()
moderationRoutes.use('/moderation/*', authMiddleware, requireRole())

moderationRoutes.get('/moderation/cases', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const rows = await db
    .select({
      id: cases.id,
      title: cases.title,
      story: cases.story,
      defense: cases.defense,
      hidden: cases.hidden,
      reports: sql<number>`(select count(distinct r.user_id) from api.reports r where r.case_id = "cases"."id")`.mapWith(Number),
    })
    .from(cases)
    .where(or(eq(cases.hidden, true), sql`exists (select 1 from api.removal_requests q where q.case_id = "cases"."id")`))
    .orderBy(desc(cases.created_at))
    .limit(50)
  const requests = rows.length
    ? await db
        .select({ case_id: removalRequests.case_id, reason: removalRequests.reason })
        .from(removalRequests)
        .where(inArray(removalRequests.case_id, rows.map((r) => r.id)))
    : []
  return c.json({ cases: rows.map((r) => ({ ...r, requests: requests.filter((q) => q.case_id === r.id).map((q) => q.reason) })) })
})

moderationRoutes.post('/moderation/cases/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const id = c.req.param('id')
  const { action } = (await c.req.json().catch(() => ({}))) as { action?: unknown }
  if (action === 'remove') {
    await dropPushes(c, db, { caseID: id })
    await db.select({ done: sql`api.purge_case(${id})` }).from(sql`(select 1) as t`)
  } else if (action === 'restore') {
    await db.delete(reports).where(eq(reports.case_id, id))
    await db.delete(removalRequests).where(eq(removalRequests.case_id, id))
    await db.update(cases).set({ hidden: false, paused: false }).where(eq(cases.id, id))
    planPushes(c, db, { caseID: id })
  } else return c.json({ error: 'invalid', message: 'Choose restore or remove.' }, 400)
  return c.json({ ok: true })
})

// Switches for the judges that launch hidden.
moderationRoutes.get('/moderation/judges', async (c) => {
  const live = await liveJudges(createDb(c.env.DATABASE_URL))
  return c.json({ judges: HIDDEN_JUDGES.map((judge) => ({ judge, enabled: live.includes(judge) })) })
})

moderationRoutes.post('/moderation/judges/:judge', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const judge = c.req.param('judge')
  const { enabled } = (await c.req.json().catch(() => ({}))) as { enabled?: unknown }
  if (!isPaidJudge(judge) || typeof enabled !== 'boolean') return c.json({ error: 'invalid' }, 400)
  await db
    .insert(judgeSettings)
    .values({ judge, enabled })
    .onConflictDoUpdate({ target: judgeSettings.judge, set: { enabled, updated_at: new Date() } })
  return c.json({ judge, enabled })
})

// ---- Review queue ----

const CASE_KINDS = ['case', 'defense', 'rebuttal', 'evidence', 'person']
const SETTINGS = ['ads_enabled', 'public_statements', 'verified_only'] as const

/** A banned account's votes stop counting on every case still open. Closed verdicts stand. */
async function dropOpenVotes(db: DB, userID: string) {
  await db.execute(sql`delete from api.votes v using api.cases c where c.id = v.case_id and v.user_id = ${userID} and c.ruling is null`)
}

const PRIORITY_ORDER = sql`case ${modItems.priority} when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end`

async function settingsOf(db: DB) {
  const rows = await db.select().from(appSettings).where(inArray(appSettings.key, [...SETTINGS]))
  return Object.fromEntries(SETTINGS.map((k) => [k, rows.find((r) => r.key === k)?.enabled ?? k === 'verified_only']))
}

moderationRoutes.get('/moderation/queue', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  await maybeSendSummary(c, db).catch(() => undefined)
  const items = await db
    .select()
    .from(modItems)
    .where(eq(modItems.status, 'open'))
    .orderBy(PRIORITY_ORDER, desc(modItems.created_at))
    .limit(100)
  const appeals = await db.select().from(modAppeals).where(eq(modAppeals.status, 'open')).orderBy(desc(modAppeals.created_at)).limit(50)
  const history = await db.select().from(modLog).orderBy(desc(modLog.created_at)).limit(100)
  const accounts = (
    await db.execute(sql`
      select s.user_id, s.paused_until, s.banned, s.reason, u.name, u.email
      from api.account_status s left join "auth"."user" u on u.id = s.user_id
      where s.banned or s.paused_until > now()
      order by s.updated_at desc limit 50`)
  ).rows as unknown as { user_id: string; paused_until: string | null; banned: boolean; reason: string | null; name: string | null; email: string | null }[]
  return c.json({ items, appeals, log: history, accounts, settings: await settingsOf(db) })
})

async function approveItem(db: DB, item: typeof modItems.$inferSelect) {
  if (item.case_id && CASE_KINDS.includes(item.kind)) {
    // A story that jurors called made up goes back to public view, and flags can't hide it again.
    await db
      .update(cases)
      .set(item.category === 'made_up' ? { is_public: true, flagged_fiction: false, flags_cleared: true, author_notice: null } : { paused: false, hidden: false })
      .where(eq(cases.id, item.case_id))
  }
  if (item.kind === 'statement' && item.case_id && item.author_id) {
    await db.update(statements).set({ hidden: false }).where(and(eq(statements.case_id, item.case_id), eq(statements.user_id, item.author_id)))
  }
  if (item.kind === 'nickname' && item.author_id) {
    await db.update(jurorProfiles).set({ held: false }).where(eq(jurorProfiles.user_id, item.author_id))
  }
}

async function removeItem(db: DB, item: typeof modItems.$inferSelect) {
  // Made up isn't against the rules, only out of public view: the filer keeps the case.
  if (item.category === 'made_up') return
  if (item.case_id && CASE_KINDS.includes(item.kind)) {
    await db.select({ done: sql`api.purge_case(${item.case_id})` }).from(sql`(select 1) as t`)
  }
  if (item.kind === 'statement' && item.case_id && item.author_id) {
    await db.delete(statementAgrees).where(and(eq(statementAgrees.case_id, item.case_id), eq(statementAgrees.author_id, item.author_id)))
    await db.delete(statements).where(and(eq(statements.case_id, item.case_id), eq(statements.user_id, item.author_id)))
  }
  if (item.kind === 'nickname' && item.author_id) {
    await db.delete(jurorProfiles).where(eq(jurorProfiles.user_id, item.author_id))
  }
}

moderationRoutes.post('/moderation/items/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const { action, note } = (await c.req.json().catch(() => ({}))) as { action?: unknown; note?: unknown }
  if (action !== 'approve' && action !== 'remove' && action !== 'ban') return c.json({ error: 'invalid', message: 'Choose approve, remove or ban.' }, 400)
  const [item] = await db.select().from(modItems).where(eq(modItems.id, c.req.param('id')))
  if (!item) return c.json({ error: 'not_found' }, 404)
  if (action === 'approve') {
    await approveItem(db, item)
    if (item.case_id) planPushes(c, db, { caseID: item.case_id })
  } else {
    await removeItem(db, item)
  }
  const banID = action === 'ban' ? item.author_id : null
  if (banID && !banID.startsWith('summons-') && !banID.startsWith('side-')) {
    await db
      .insert(accountStatus)
      .values({ user_id: banID, banned: true, reason: item.reason })
      .onConflictDoUpdate({ target: accountStatus.user_id, set: { banned: true, reason: item.reason, updated_at: new Date() } })
    await dropOpenVotes(db, banID)
  }
  const status = action === 'approve' ? 'approved' : 'removed'
  await db.update(modItems).set({ status, resolved_at: new Date() }).where(eq(modItems.id, item.id))
  await log(db, { itemID: item.id, actor: 'owner', action, userID: item.author_id, caseID: item.case_id, note: typeof note === 'string' ? note.slice(0, 300) : null })
  return c.json({ ok: true, status })
})

moderationRoutes.post('/moderation/appeals/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const { action } = (await c.req.json().catch(() => ({}))) as { action?: unknown }
  if (action !== 'grant' && action !== 'deny') return c.json({ error: 'invalid', message: 'Choose grant or deny.' }, 400)
  const [appeal] = await db.select().from(modAppeals).where(eq(modAppeals.id, c.req.param('id')))
  if (!appeal) return c.json({ error: 'not_found' }, 404)
  if (action === 'grant') {
    await db.update(accountStatus).set({ banned: false, paused_until: null, updated_at: new Date() }).where(eq(accountStatus.user_id, appeal.user_id))
    const [item] = appeal.item_id ? await db.select().from(modItems).where(eq(modItems.id, appeal.item_id)) : []
    if (item && item.status !== 'removed') {
      await approveItem(db, item)
      if (item.case_id) planPushes(c, db, { caseID: item.case_id })
      await db.update(modItems).set({ status: 'approved', resolved_at: new Date() }).where(eq(modItems.id, item.id))
    }
  }
  await db.update(modAppeals).set({ status: action === 'grant' ? 'granted' : 'denied' }).where(eq(modAppeals.id, appeal.id))
  await log(db, { itemID: appeal.item_id, actor: 'owner', action: `appeal_${action}`, userID: appeal.user_id })
  return c.json({ ok: true })
})

moderationRoutes.post('/moderation/users/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userID = c.req.param('id')
  const { action } = (await c.req.json().catch(() => ({}))) as { action?: unknown }
  if (action !== 'unban' && action !== 'unpause' && action !== 'ban') return c.json({ error: 'invalid' }, 400)
  if (action === 'ban') {
    await db
      .insert(accountStatus)
      .values({ user_id: userID, banned: true, reason: 'Banned by the owner' })
      .onConflictDoUpdate({ target: accountStatus.user_id, set: { banned: true, updated_at: new Date() } })
    await dropOpenVotes(db, userID)
  } else {
    await db
      .update(accountStatus)
      .set(action === 'unban' ? { banned: false, updated_at: new Date() } : { paused_until: null, updated_at: new Date() })
      .where(eq(accountStatus.user_id, userID))
  }
  await log(db, { actor: 'owner', action, userID })
  return c.json({ ok: true })
})

moderationRoutes.get('/moderation/settings', async (c) => c.json({ settings: await settingsOf(createDb(c.env.DATABASE_URL)) }))

moderationRoutes.post('/moderation/settings', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const { key, enabled } = (await c.req.json().catch(() => ({}))) as { key?: unknown; enabled?: unknown }
  if (!SETTINGS.includes(key as (typeof SETTINGS)[number]) || typeof enabled !== 'boolean') return c.json({ error: 'invalid' }, 400)
  await db
    .insert(appSettings)
    .values({ key: key as string, enabled })
    .onConflictDoUpdate({ target: appSettings.key, set: { enabled, updated_at: new Date() } })
  await log(db, { actor: 'owner', action: `setting_${key}_${enabled ? 'on' : 'off'}` })
  return c.json({ settings: await settingsOf(db) })
})

// Runs the safety check on sample text without recording anything, so the owner can see how it decides.
moderationRoutes.post('/moderation/test', async (c) => {
  const { texts, kind } = (await c.req.json().catch(() => ({}))) as { texts?: unknown; kind?: unknown }
  if (!Array.isArray(texts) || texts.length === 0 || texts.length > 40) return c.json({ error: 'invalid', message: 'Send 1 to 40 texts.' }, 400)
  const k = (typeof kind === 'string' ? kind : 'case') as Kind
  const userId = c.get('userId')
  const results = []
  for (const raw of texts) {
    const text = String(raw).slice(0, 1000)
    const fields = [{ label: 'story', text }]
    const instant = wordCheck(fields, k)
    const check = instant ?? (await checkContent(c.env, userId, k, fields))
    results.push({ text, by: instant ? 'word filter' : 'ai', outcome: outcomeOf(check), category: check.category, priority: check.priority, reason: check.reason })
  }
  return c.json({ results })
})

// Sample cases for an App Review account. The reviewer signs up normally first.
// A review can start weeks after this runs, so the voting stays open long enough to be tried.
const REVIEWER_DAYS = 30
const SAMPLES = [
  { title: 'Who ate the last slice of pizza?', category: 'Food', a: 'Jess', b: 'Marco', story: 'I saved the last slice in the fridge with a sticky note that said MINE. Marco ate it at 2am and says the note “fell off”.', defense: 'The note was on the box, not the slice. Fridge rules say unlabeled slices are fair game after midnight.' },
  { title: 'The dishes have been “soaking” for three days', category: 'Roommates', a: 'Priya', b: 'Dan', story: 'Dan leaves pans to soak and calls it washing. It has been three days. The pan has its own ecosystem now.', defense: 'Soaking is a real step. I was going to get to it this weekend, which is literally two days away.' },
  { title: 'Spoiled the finale in the group chat', category: 'Friends', a: 'Alex', b: 'Sam', story: 'Sam posted a reaction GIF to the finale twenty minutes after it aired. Everyone knew what happened before I could watch it.', defense: 'It was a GIF of a cat looking shocked. That spoils nothing. Alex should mute the chat.' },
  { title: 'The dog sleeps on my side of the couch', category: 'Pets', a: 'Riley', b: 'Jordan', story: 'Jordan keeps letting Biscuit onto my couch cushion. Now the dog thinks it’s his spot and growls at me politely.', defense: 'Biscuit chose that cushion himself. You can’t argue with a dog’s heart.' },
  { title: 'Who owes $12 for the shared fries?', category: 'Friends', a: 'Taylor', b: 'Chris', story: 'Chris said “let’s split some fries” and then ate two thirds of them. I paid. He wants to split it 50/50.', defense: 'Splitting means splitting the bill, not counting fries. That’s how civilized people live.' },
]

moderationRoutes.post('/moderation/reviewer-samples', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const { email } = (await c.req.json().catch(() => ({}))) as { email?: unknown }
  if (typeof email !== 'string') return c.json({ error: 'invalid', message: 'Send the reviewer email.' }, 400)
  const found = (await db.execute(sql`select id, name from "auth"."user" where lower(email) = lower(${email}) limit 1`)).rows as unknown as { id: string; name: string }[]
  const reviewer = found[0]
  if (!reviewer) return c.json({ error: 'not_found', message: 'Sign up with that email in the app first.' }, 404)
  const now = Date.now()
  const made: string[] = []
  for (const [i, s] of SAMPLES.entries()) {
    const id = crypto.randomUUID()
    const opened = new Date(now - i * HOUR_MS)
    // The first sample is the reviewer's own, still open. The rest are private cases they've been invited to judge, with both sides in.
    const own = i === 0
    await db.insert(cases).values({
      id,
      code: Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''),
      author_id: own ? reviewer.id : `sample-${id.slice(0, 8)}`,
      author_name: own ? reviewer.name || s.a : s.a,
      title: s.title,
      category: s.category,
      story: s.story,
      defense: s.defense,
      evidence: [],
      defendant_name: s.b,
      is_public: false,
      judge: 'judge',
      mode: 'both',
      voting_hours: REVIEWER_DAYS * 24,
      opened_at: opened,
      both_in_at: opened,
      closes_at: new Date(now + REVIEWER_DAYS * DAY_MS),
    })
    await db
      .insert(caseMembers)
      .values({ case_id: id, user_id: reviewer.id, role: own ? 'plaintiff' : 'juror' })
      .onConflictDoNothing()
    made.push(id)
  }
  await log(db, { actor: 'owner', action: 'reviewer_samples', userID: reviewer.id, note: `${made.length} sample cases` })
  return c.json({ ok: true, cases: made })
})
