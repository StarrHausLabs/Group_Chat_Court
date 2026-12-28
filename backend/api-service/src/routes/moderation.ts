import { Hono } from 'hono'
import { desc, eq, inArray, or, sql } from 'drizzle-orm'
import { requireRole } from '../access'
import { createDb } from '../db/client'
import { cases, judgeSettings, removalRequests, reports } from '../db/schema'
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
    await db.select({ done: sql`api.purge_case(${id})` }).from(sql`(select 1) as t`)
  } else if (action === 'restore') {
    await db.delete(reports).where(eq(reports.case_id, id))
    await db.delete(removalRequests).where(eq(removalRequests.case_id, id))
    await db.update(cases).set({ hidden: false }).where(eq(cases.id, id))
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
