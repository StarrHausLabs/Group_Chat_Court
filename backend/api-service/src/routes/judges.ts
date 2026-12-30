import { Hono } from 'hono'
import { and, eq } from 'drizzle-orm'
import { PRODUCT_IDS, liveJudges } from '../court/judges'
import { hasContactInfo } from '../court/rules'
import { accountHold, refusalBody, screen } from '../court/safety'
import { StoreError, ownedJudges } from '../court/purchases'
import { createDb, type DB } from '../db/client'
import { judgeNicknames } from '../db/schema'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'

export const judgeRoutes = new Hono<HonoEnv>()
judgeRoutes.use('/judges', authMiddleware)
judgeRoutes.use('/judges/*', authMiddleware)

export const STORE_DOWN = { error: 'store_unavailable', message: 'We couldn’t check your judges just now. Your purchases are safe. Try again in a moment.' }

export const JUDGE_NAME_MAX = 20

async function nicknamesOf(db: DB, userId: string): Promise<Record<string, string>> {
  const rows = await db.select({ judge: judgeNicknames.judge, name: judgeNicknames.name }).from(judgeNicknames).where(eq(judgeNicknames.user_id, userId))
  return Object.fromEntries(rows.map((r) => [r.judge, r.name]))
}

judgeRoutes.get('/judges', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  let owned: string[]
  try {
    owned = await ownedJudges(db, userId)
  } catch (err) {
    if (!(err instanceof StoreError)) throw err
    return c.json(STORE_DOWN, 503)
  }
  return c.json({
    owned,
    // What this person renamed their judges. The personality never changes, only the name on the case.
    nicknames: await nicknamesOf(db, userId),
    products: (await liveJudges(db)).map((judge) => ({ judge, productId: PRODUCT_IDS[judge] })),
  })
})

// Rename a judge you own: "Judge Pickles". Empty puts the usual name back.
judgeRoutes.post('/judges/nickname', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as { judge?: unknown; name?: unknown }
  const judge = typeof body.judge === 'string' ? body.judge : ''
  let owned = judge === 'main'
  try {
    owned ||= (await ownedJudges(db, userId) as string[]).includes(judge)
  } catch (err) {
    if (!(err instanceof StoreError)) throw err
    return c.json(STORE_DOWN, 503)
  }
  if (!owned) return c.json({ error: 'forbidden', message: 'You can only rename a judge you have.' }, 403)
  const name = typeof body.name === 'string' ? body.name.replace(/\s+/g, ' ').trim() : ''
  if (name.length > JUDGE_NAME_MAX) return c.json({ error: 'invalid', message: `Keep it to ${JUDGE_NAME_MAX} characters.` }, 400)
  if (!name) {
    await db.delete(judgeNicknames).where(and(eq(judgeNicknames.user_id, userId), eq(judgeNicknames.judge, judge)))
    return c.json({ nicknames: await nicknamesOf(db, userId) })
  }
  if (hasContactInfo(name)) return c.json({ error: 'contact_info', message: 'Pick a name without contact details.' }, 400)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  const checked = await screen(c, db, userId, { kind: 'judge_name', fields: [{ label: 'judge nickname', text: name }] })
  if (checked.outcome === 'block') return c.json(refusalBody(checked.refusal!), 400)
  // Shown to jurors, so anything short of a clean pass isn't saved.
  if (checked.outcome === 'hold') return c.json({ error: 'held', message: 'Try a different name: made-up names only, no real judges or celebrities.' }, 400)
  await db
    .insert(judgeNicknames)
    .values({ user_id: userId, judge, name })
    .onConflictDoUpdate({ target: [judgeNicknames.user_id, judgeNicknames.judge], set: { name, updated_at: new Date() } })
  return c.json({ nicknames: await nicknamesOf(db, userId) })
})
