import { Hono } from 'hono'
import { and, eq } from 'drizzle-orm'
import { PRODUCT_IDS, liveJudges } from '../court/judges'
import { hasContactInfo } from '../court/rules'
import { accountHold, refusalBody, screen } from '../court/safety'
import { StoreError, appleTransaction, googlePurchase, storeReady, type Store } from '../court/purchases'
import { createDb, type DB } from '../db/client'
import { judgeNicknames, judgePurchases } from '../db/schema'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'

export const judgeRoutes = new Hono<HonoEnv>()
judgeRoutes.use('/judges', authMiddleware)
judgeRoutes.use('/judges/*', authMiddleware)

async function ownedBy(db: DB, userId: string): Promise<string[]> {
  const rows = await db.select({ judge: judgePurchases.judge }).from(judgePurchases).where(eq(judgePurchases.user_id, userId))
  // A judge that is switched off, or retired, can't be picked, so the app isn't told about it.
  const live: string[] = await liveJudges(db)
  return [...new Set(rows.map((r) => r.judge))].filter((j) => live.includes(j))
}

export const JUDGE_NAME_MAX = 20

async function nicknamesOf(db: DB, userId: string): Promise<Record<string, string>> {
  const rows = await db.select({ judge: judgeNicknames.judge, name: judgeNicknames.name }).from(judgeNicknames).where(eq(judgeNicknames.user_id, userId))
  return Object.fromEntries(rows.map((r) => [r.judge, r.name]))
}

judgeRoutes.get('/judges', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  return c.json({
    owned: await ownedBy(db, userId),
    // What this person renamed their judges. The personality never changes, only the name on the case.
    nicknames: await nicknamesOf(db, userId),
    products: (await liveJudges(db)).map((judge) => ({ judge, productId: PRODUCT_IDS[judge] })),
    // The app sells nothing the server couldn't confirm afterwards.
    ready: { apple: storeReady(c.env, 'apple'), google: storeReady(c.env, 'google') },
  })
})

// Rename a judge you own: "Judge Pickles". Empty puts the usual name back.
judgeRoutes.post('/judges/nickname', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as { judge?: unknown; name?: unknown }
  const judge = typeof body.judge === 'string' ? body.judge : ''
  const owned = judge === 'main' || (await ownedBy(db, userId)).includes(judge)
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
