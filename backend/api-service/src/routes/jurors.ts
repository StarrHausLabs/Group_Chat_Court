import { Hono } from 'hono'
import { desc, eq, sql } from 'drizzle-orm'
import { settle } from '../court/cases'
import { NICKNAME_MAX, RANKED_VOTES, hasContactInfo, jurorStanding } from '../court/rules'
import { createDb } from '../db/client'
import { jurorProfiles, jurorResults } from '../db/schema'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'

export const jurorRoutes = new Hono<HonoEnv>()
jurorRoutes.use('/jurors/*', authMiddleware)

jurorRoutes.get('/jurors/leaderboard', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await settle(db)
  const matched = sql<number>`count(*) filter (where ${jurorResults.matched})`
  const counted = sql<number>`count(*)`
  const rows = await db
    .select({ user_id: jurorProfiles.user_id, nickname: jurorProfiles.nickname, matched: matched.mapWith(Number), counted: counted.mapWith(Number) })
    .from(jurorProfiles)
    .innerJoin(jurorResults, eq(jurorResults.user_id, jurorProfiles.user_id))
    .groupBy(jurorProfiles.user_id, jurorProfiles.nickname)
    .having(sql`count(*) >= ${RANKED_VOTES}`)
    .orderBy(desc(sql`${matched}::numeric / ${counted}`), desc(counted), jurorProfiles.nickname)
    .limit(50)
  return c.json({
    jurors: rows.map((r) => ({ nickname: r.nickname, counted: r.counted, ...jurorStanding(r.matched, r.counted), isMe: r.user_id === userId })),
  })
})

// An empty nickname takes the juror off the leaderboard.
jurorRoutes.post('/jurors/me', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as { nickname?: unknown }
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim().slice(0, NICKNAME_MAX) : ''
  if (hasContactInfo(nickname)) return c.json({ error: 'contact_info', message: 'Pick a nickname without contact details.' }, 400)
  if (!nickname) await db.delete(jurorProfiles).where(eq(jurorProfiles.user_id, userId))
  else await db.insert(jurorProfiles).values({ user_id: userId, nickname }).onConflictDoUpdate({ target: jurorProfiles.user_id, set: { nickname } })
  return c.json({ nickname: nickname || null })
})
