import { Hono } from 'hono'
import { and, count, eq } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import { caseStamps, isTemplate, loadVisible, visibleTallies, type Verdict } from '../court/cases'
import { clean, readBody, SEALED } from '../court/http'
import { isPaidJudge, liveJudges } from '../court/judges'
import { AD_PASSES_PER_DAY, AD_PASS_MS, adPassRef, adPassesUsed, grantPass, passUntil } from '../court/rewards'
import { DAY_MS, type Choice } from '../court/rules'
import { alertOwner, newID } from '../court/safety'
import { withDetails } from '../court/info'
import { sentencingCase, writeSentence } from '../court/sentence'
import { createDb, type DB } from '../db/client'
import { adReports, adUnlocks, appSettings, removeAdsPurchases } from '../db/schema'
import { authMiddleware } from '../middleware/auth'

export const adRoutes = new Hono<HonoEnv>()
adRoutes.use('/ads/*', authMiddleware)

export const REWARDS_PER_DAY = 3

/** An owner switch. A key with no row is off. */
export async function settingOn(db: DB, key: string): Promise<boolean> {
  const [row] = await db.select({ enabled: appSettings.enabled }).from(appSettings).where(eq(appSettings.key, key))
  return row?.enabled === true
}

const today = () => Math.floor(Date.now() / DAY_MS)

// The one-time Remove Ads was replaced by the Ad-Free subscription. Anyone who bought it keeps it.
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

async function config(db: DB, userId: string) {
  const used = await rewardsUsed(db, userId)
  return {
    enabled: await settingOn(db, 'ads_enabled'),
    removeAds: await ownsRemoveAds(db, userId),
    rewardsLeft: Math.max(0, REWARDS_PER_DAY - used),
    rewardsPerDay: REWARDS_PER_DAY,
  }
}

adRoutes.get('/ads/config', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  return c.json(await config(db, c.get('userId')))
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

// A rewarded video watched to the end opens every judge, theme and card style for 30 minutes.
adRoutes.post('/ads/pass', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  if (!(await settingOn(db, 'ads_enabled'))) return c.json({ error: 'off', message: 'Ad rewards aren’t available right now.' }, 409)
  const used = await adPassesUsed(db, userId)
  if (used >= AD_PASSES_PER_DAY) return c.json({ error: 'limit', message: `That’s ${AD_PASSES_PER_DAY} today. Come back tomorrow.` }, 429)
  await grantPass(db, userId, 'ad', adPassRef(used), AD_PASS_MS)
  return c.json({ passUntil: await passUntil(db, userId), adPassesLeft: Math.max(0, AD_PASSES_PER_DAY - (await adPassesUsed(db, userId))) })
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
  if (existing) return c.json({ judge, sentence: existing.sentence, ...(await config(db, userId)) })
  if ((await rewardsUsed(db, userId)) >= REWARDS_PER_DAY) {
    return c.json({ error: 'limit', message: 'That’s 3 bonus judges today. Come back tomorrow.' }, 429)
  }
  const scale = verdict.scale ?? (await caseStamps(db, [row])).get(row.id)?.scale ?? 'molehill'
  const counts = (await visibleTallies(db, [row.id], userId)).get(row.id)
  if (!counts) return c.json({ error: 'unavailable', message: 'This case can’t get a bonus sentence.' }, 409)
  const { sentence, serious } = await writeSentence(c.env, userId, { ...sentencingCase(await withDetails(db, row), scale, counts), judge }, `${judge}-${userId.slice(0, 24)}`)
  if (serious) return c.json({ error: 'unavailable', message: 'This case can’t get a bonus sentence.' }, 409)
  await db.insert(adUnlocks).values({ user_id: userId, case_id: row.id, judge, day: today(), sentence }).onConflictDoNothing()
  return c.json({ judge, sentence, ...(await config(db, userId)) })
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
