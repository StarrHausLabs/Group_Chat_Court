import { Hono } from 'hono'
import { and, count, eq } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import { isTemplate, loadVisible, type Verdict } from '../court/cases'
import { clean, readBody, SEALED } from '../court/http'
import { isPaidJudge, liveJudges } from '../court/judges'
import { StoreError, appleSale, googleSale, storeReady, type Store } from '../court/purchases'
import { DAY_MS, type Choice } from '../court/rules'
import { alertOwner, newID } from '../court/safety'
import { writeSentence } from '../court/sentence'
import { createDb, type DB } from '../db/client'
import { adReports, adUnlocks, appSettings, removeAdsPurchases } from '../db/schema'
import { authMiddleware } from '../middleware/auth'

export const adRoutes = new Hono<HonoEnv>()
adRoutes.use('/ads/*', authMiddleware)

export const REMOVE_ADS_PRODUCT = 'remove_ads'
export const REWARDS_PER_DAY = 3

/** An owner switch. A key with no row is off. */
export async function settingOn(db: DB, key: string): Promise<boolean> {
  const [row] = await db.select({ enabled: appSettings.enabled }).from(appSettings).where(eq(appSettings.key, key))
  return row?.enabled === true
}

const today = () => Math.floor(Date.now() / DAY_MS)

async function ownsRemoveAds(db: DB, userId: string): Promise<boolean> {
  const [row] = await db.select({ n: count() }).from(removeAdsPurchases).where(eq(removeAdsPurchases.user_id, userId))
  return (row?.n ?? 0) > 0
}

async function rewardsUsed(db: DB, userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(adUnlocks)
    .where(and(eq(adUnlocks.user_id, userId), eq(adUnlocks.day, today())))
  return row?.n ?? 0
}

async function config(c: { env: HonoEnv['Bindings'] }, db: DB, userId: string) {
  const used = await rewardsUsed(db, userId)
  return {
    enabled: await settingOn(db, 'ads_enabled'),
    removeAds: await ownsRemoveAds(db, userId),
    rewardsLeft: Math.max(0, REWARDS_PER_DAY - used),
    rewardsPerDay: REWARDS_PER_DAY,
    productId: REMOVE_ADS_PRODUCT,
    ready: { apple: storeReady(c.env, 'apple'), google: storeReady(c.env, 'google') },
  }
}

adRoutes.get('/ads/config', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  return c.json(await config(c, db, c.get('userId')))
})

adRoutes.get('/ads/cases/:id/unlocks', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const rows = await db
    .select({ judge: adUnlocks.judge, sentence: adUnlocks.sentence })
    .from(adUnlocks)
    .where(and(eq(adUnlocks.user_id, userId), eq(adUnlocks.case_id, row.id)))
  return c.json({ unlocks: rows })
})

// Called once the rewarded video says it finished. The daily cap is kept here, not in the app.
adRoutes.post('/ads/reward', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = await readBody(c)
  if (!(await settingOn(db, 'ads_enabled'))) return c.json({ error: 'off', message: 'Bonus judges aren’t available right now.' }, 409)
  const judge = body.judge
  if (!isPaidJudge(judge) || !(await liveJudges(db)).includes(judge)) {
    return c.json({ error: 'invalid', message: 'That judge isn’t taking cases right now.' }, 400)
  }
  const row = await loadVisible(db, String(body.caseId ?? ''), userId)
  if (!row) return c.json(SEALED, 404)
  const verdict = row.verdict as Verdict | null
  if (row.paused || row.hidden || isTemplate(row) || !row.ruling || row.ruling === 'hung' || !verdict || verdict.serious) {
    return c.json({ error: 'unavailable', message: 'This case can’t get a bonus sentence.' }, 409)
  }
  if (row.judge === judge) return c.json({ error: 'invalid', message: 'This judge already sentenced the case.' }, 400)
  const [existing] = await db
    .select({ sentence: adUnlocks.sentence })
    .from(adUnlocks)
    .where(and(eq(adUnlocks.user_id, userId), eq(adUnlocks.case_id, row.id), eq(adUnlocks.judge, judge)))
  if (existing) return c.json({ judge, sentence: existing.sentence, ...(await config(c, db, userId)) })
  if ((await rewardsUsed(db, userId)) >= REWARDS_PER_DAY) {
    return c.json({ error: 'limit', message: 'That’s 3 bonus judges today. Come back tomorrow.' }, 429)
  }
  const { sentence, serious } = await writeSentence(
    c.env,
    userId,
    {
      id: row.id,
      judge,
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
    undefined,
    `${judge}-${userId.slice(0, 24)}`,
  )
  if (serious) return c.json({ error: 'unavailable', message: 'This case can’t get a bonus sentence.' }, 409)
  await db.insert(adUnlocks).values({ user_id: userId, case_id: row.id, judge, day: today(), sentence }).onConflictDoNothing()
  return c.json({ judge, sentence, ...(await config(c, db, userId)) })
})

// A new Remove Ads purchase and Restore Purchases both land here, like the judges.
adRoutes.post('/ads/purchase', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = await readBody(c)
  const store: Store = body.store === 'google' ? 'google' : 'apple'
  if (!storeReady(c.env, store)) return c.json({ error: 'store_unavailable', message: 'Remove Ads isn’t on sale yet.' }, 503)
  let sale
  try {
    sale =
      store === 'apple'
        ? await appleSale(c.env, String(body.transactionId ?? ''))
        : await googleSale(c.env, REMOVE_ADS_PRODUCT, String(body.token ?? ''))
  } catch (err) {
    if (!(err instanceof StoreError)) throw err
    return c.json({ error: 'store_unavailable', message: 'The store didn’t answer. Your purchase is safe: tap Restore Purchases in a moment.' }, 503)
  }
  if (!sale || sale.productId !== REMOVE_ADS_PRODUCT) {
    return c.json({ error: 'not_purchased', message: 'The store has no completed Remove Ads purchase.' }, 402)
  }
  await db.insert(removeAdsPurchases).values({ store, transaction_id: sale.transactionId, user_id: userId }).onConflictDoNothing()
  const [held] = await db
    .select({ user_id: removeAdsPurchases.user_id })
    .from(removeAdsPurchases)
    .where(and(eq(removeAdsPurchases.store, store), eq(removeAdsPurchases.transaction_id, sale.transactionId)))
  if (held?.user_id !== userId) return c.json({ error: 'taken', message: 'This purchase belongs to another account in the app.' }, 409)
  return c.json(await config(c, db, userId))
})

const AD_REASONS = ['Offensive', 'Sexual or adult', 'Misleading or scam', 'Too loud or broken', 'Other']

adRoutes.post('/ads/report', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = await readBody(c)
  const reason = AD_REASONS.includes(String(body.reason)) ? String(body.reason) : 'Other'
  const details = clean(body.details, 300) || null
  const id = newID()
  await db.insert(adReports).values({ id, user_id: userId, reason, details })
  await alertOwner(
    c.env,
    `Ad reported: ${reason}`,
    `Someone reported an ad in Mountain v. Molehill.\n\nReason: ${reason}\nWhat they saw: ${details ?? '(not given)'}\nReport: ${id}\n\nYou can block this advertiser or ad category in your AdMob account under Blocking controls.`,
  )
  return c.json({ ok: true })
})
