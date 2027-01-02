import { judgePurchases } from '../db/schema'
import { eq } from 'drizzle-orm'
import type { DB } from '../db/client'
import { passUntil } from './rewards'
import { PAID_JUDGES, PRODUCT_IDS, TRIO, TRIO_PRODUCT, liveJudges, type PaidJudge } from './judges'

/** One purchase that unlocks every judge, theme and card style. It never removes ads. */
export const ALL_ACCESS = 'all_access'

// The app's public SDK key: it ships inside the app and can only read a customer, never grant anything.
const PUBLIC_KEY = 'appl_DTafbnfYoaIpNXjOITSWiZUWnmg'

/** RevenueCat didn't answer, which says nothing about whether something was bought. */
export class StoreError extends Error {
  constructor(public status: number) {
    super(`store responded ${status}`)
    this.name = 'StoreError'
  }
}

interface Subscriber {
  subscriber?: { entitlements?: Record<string, { expires_date: string | null }> }
}

/** What RevenueCat says this account has unlocked right now. Nothing the phone claims is trusted. */
export async function unlocked(userId: string): Promise<Set<string>> {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${PUBLIC_KEY}` },
    signal: AbortSignal.timeout(6000),
  }).catch(() => null)
  if (!res?.ok) throw new StoreError(res?.status ?? 0)
  const body = (await res.json()) as Subscriber
  const active = Object.entries(body.subscriber?.entitlements ?? {}).filter(([, e]) => !e.expires_date || Date.parse(e.expires_date) > Date.now())
  return new Set(active.map(([id]) => id))
}

/** The paid judges an account can use: bought one by one, through All Access, or before purchases moved to RevenueCat. */
export async function ownedJudges(db: DB, userId: string): Promise<PaidJudge[]> {
  const [live, pass] = await Promise.all([liveJudges(db), passUntil(db, userId)])
  // A Court Pass opens every judge while it lasts, whatever the store says.
  if (pass) return live
  const [earlier, has] = await Promise.all([
    db.select({ judge: judgePurchases.judge }).from(judgePurchases).where(eq(judgePurchases.user_id, userId)),
    unlocked(userId),
  ])
  return judgesFrom(has, earlier.map((r) => r.judge)).filter((j) => live.includes(j))
}

export function judgesFrom(has: Set<string>, earlier: string[] = []): PaidJudge[] {
  return PAID_JUDGES.filter((j) => has.has(ALL_ACCESS) || has.has(PRODUCT_IDS[j]) || (has.has(TRIO_PRODUCT) && TRIO.includes(j)) || earlier.includes(j))
}
