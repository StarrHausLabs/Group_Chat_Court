import { Hono } from 'hono'
import { judgeOfTheWeek, weekEnds } from '../court/calendar'
import { PRODUCT_IDS, liveJudges } from '../court/judges'
import { StoreError, ownedJudges } from '../court/purchases'
import { createDb } from '../db/client'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'

export const judgeRoutes = new Hono<HonoEnv>()
judgeRoutes.use('/judges', authMiddleware)
judgeRoutes.use('/judges/*', authMiddleware)

export const STORE_DOWN = { error: 'store_unavailable', message: 'We couldn’t check your judges just now. Your purchases are safe. Try again in a moment.' }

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
  const live = await liveJudges(db)
  return c.json({
    owned,
    // Free for everyone until Monday. Never counted as owned, so it can still be bought.
    week: judgeOfTheWeek(live),
    weekEnds: weekEnds(),
    products: live.map((judge) => ({ judge, productId: PRODUCT_IDS[judge] })),
  })
})
