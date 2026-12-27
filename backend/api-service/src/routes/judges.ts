import { Hono } from 'hono'
import { and, eq } from 'drizzle-orm'
import { PAID_JUDGES, PRODUCT_IDS } from '../court/judges'
import { StoreError, appleTransaction, googlePurchase, storeReady, type Store } from '../court/purchases'
import { createDb, type DB } from '../db/client'
import { judgePurchases } from '../db/schema'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'

export const judgeRoutes = new Hono<HonoEnv>()
judgeRoutes.use('/judges', authMiddleware)
judgeRoutes.use('/judges/*', authMiddleware)

async function ownedBy(db: DB, userId: string): Promise<string[]> {
  const rows = await db.select({ judge: judgePurchases.judge }).from(judgePurchases).where(eq(judgePurchases.user_id, userId))
  return [...new Set(rows.map((r) => r.judge))]
}

judgeRoutes.get('/judges', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  return c.json({
    owned: await ownedBy(db, c.get('userId')),
    products: PAID_JUDGES.map((judge) => ({ judge, productId: PRODUCT_IDS[judge] })),
    // The app sells nothing the server couldn't confirm afterwards.
    ready: { apple: storeReady(c.env, 'apple'), google: storeReady(c.env, 'google') },
  })
})

// A new purchase and Restore Purchases both land here.
judgeRoutes.post('/judges/purchase', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const store: Store = body.store === 'google' ? 'google' : 'apple'
  if (!storeReady(c.env, store)) return c.json({ error: 'store_unavailable', message: 'Judges aren’t on sale yet.' }, 503)
  let purchase
  try {
    purchase =
      store === 'apple'
        ? await appleTransaction(c.env, String(body.transactionId ?? ''))
        : await googlePurchase(c.env, String(body.productId ?? ''), String(body.token ?? ''))
  } catch (err) {
    if (!(err instanceof StoreError)) throw err
    return c.json({ error: 'store_unavailable', message: 'The store didn’t answer. Your purchase is safe: tap Restore Purchases in a moment.' }, 503)
  }
  if (!purchase) return c.json({ error: 'not_purchased', message: 'The store has no completed purchase for this judge.' }, 402)
  await db
    .insert(judgePurchases)
    .values({ store, transaction_id: purchase.transactionId, user_id: userId, judge: purchase.judge })
    .onConflictDoNothing()
  const [held] = await db
    .select({ user_id: judgePurchases.user_id })
    .from(judgePurchases)
    .where(and(eq(judgePurchases.store, store), eq(judgePurchases.transaction_id, purchase.transactionId)))
  if (held?.user_id !== userId) return c.json({ error: 'taken', message: 'This purchase belongs to another account in the app.' }, 409)
  return c.json({ owned: await ownedBy(db, userId) })
})
