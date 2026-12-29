import { Hono } from 'hono'
import { and, desc, eq, sql } from 'drizzle-orm'
import { settle } from '../court/cases'
import { NICKNAME_MAX, RANKED_VOTES, hasContactInfo, jurorStanding } from '../court/rules'
import { HELD, accountHold, refusalBody, screen } from '../court/safety'
import { createDb } from '../db/client'
import { jurorAvatars, jurorProfiles, jurorResults } from '../db/schema'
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
    .select({ user_id: jurorProfiles.user_id, nickname: jurorProfiles.nickname, avatar: jurorAvatars.parts, matched: matched.mapWith(Number), counted: counted.mapWith(Number) })
    .from(jurorProfiles)
    .innerJoin(jurorResults, eq(jurorResults.user_id, jurorProfiles.user_id))
    .leftJoin(jurorAvatars, eq(jurorAvatars.user_id, jurorProfiles.user_id))
    .where(and(eq(jurorProfiles.held, false)))
    .groupBy(jurorProfiles.user_id, jurorProfiles.nickname, jurorAvatars.parts)
    .having(sql`count(*) >= ${RANKED_VOTES}`)
    .orderBy(desc(sql`${matched}::numeric / ${counted}`), desc(counted), jurorProfiles.nickname)
    .limit(50)
  return c.json({
    jurors: rows.map((r) => ({ nickname: r.nickname, avatar: r.avatar ?? null, counted: r.counted, ...jurorStanding(r.matched, r.counted), isMe: r.user_id === userId })),
  })
})

// An empty nickname takes the juror off the leaderboard.
jurorRoutes.post('/jurors/me', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as { nickname?: unknown }
  const nickname = typeof body.nickname === 'string' ? body.nickname.trim().slice(0, NICKNAME_MAX) : ''
  if (hasContactInfo(nickname)) return c.json({ error: 'contact_info', message: 'Pick a nickname without contact details.' }, 400)
  if (!nickname) {
    await db.delete(jurorProfiles).where(eq(jurorProfiles.user_id, userId))
    return c.json({ nickname: null })
  }
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  const checked = await screen(c, db, userId, { kind: 'nickname', fields: [{ label: 'nickname', text: nickname }] })
  if (checked.outcome === 'block') return c.json(refusalBody(checked.refusal!), 400)
  // A held nickname is saved but stays off the leaderboard until it's approved.
  const held = checked.outcome === 'hold'
  await db
    .insert(jurorProfiles)
    .values({ user_id: userId, nickname, held })
    .onConflictDoUpdate({ target: jurorProfiles.user_id, set: { nickname, held } })
  return c.json({ nickname, held: held ? HELD : null })
})

/** Avatar parts are picked from the app's own drawings, so only small numbers per known part are kept. */
const AVATAR_PARTS = ['skin', 'face', 'hair', 'hairColor', 'glasses', 'outfit', 'outfitColor', 'accessory', 'background'] as const
const PART_MAX = 31

function cleanAvatar(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== 'object') return null
  const out: Record<string, number> = {}
  for (const key of AVATAR_PARTS) {
    const n = (value as Record<string, unknown>)[key]
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > PART_MAX) return null
    out[key] = n
  }
  return out
}

jurorRoutes.get('/jurors/avatar', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const [row] = await db.select({ parts: jurorAvatars.parts }).from(jurorAvatars).where(eq(jurorAvatars.user_id, c.get('userId')))
  return c.json({ avatar: row?.parts ?? null })
})

jurorRoutes.post('/jurors/avatar', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as { avatar?: unknown }
  const parts = cleanAvatar(body.avatar)
  if (!parts) return c.json({ error: 'invalid', message: 'That avatar couldn’t be saved. Try again.' }, 400)
  await db
    .insert(jurorAvatars)
    .values({ user_id: userId, parts })
    .onConflictDoUpdate({ target: jurorAvatars.user_id, set: { parts, updated_at: new Date() } })
  return c.json({ avatar: parts })
})
