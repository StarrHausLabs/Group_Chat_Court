import { eq } from 'drizzle-orm'
import type { DB } from '../db/client'
import { aiConsents } from '../db/schema'
import { AI_PROVIDER } from './rules'

/** What was agreed to. Change it when more is sent, so everyone is asked again. An agreement to the old wording covered cases only. */
export const CONSENT_SCOPE = `${AI_PROVIDER}: username and everything written`

/** Older apps show the message on its own, so it has to make sense without a button. */
export const CONSENT_NEEDED = {
  error: 'ai_consent',
  provider: AI_PROVIDER,
  message: `Your username and what you write here are sent to ${AI_PROVIDER}, an AI service, to check them against the rules. Cases are also sent to write the judge’s sentence, with the names on them. Your email and how you voted are never sent. You can turn this off in Profile.`,
}

export async function hasConsent(db: DB, userId: string): Promise<boolean> {
  const [row] = await db.select({ scope: aiConsents.provider }).from(aiConsents).where(eq(aiConsents.user_id, userId))
  return row?.scope === CONSENT_SCOPE
}

export async function giveConsent(db: DB, userId: string): Promise<void> {
  const agreed = { provider: CONSENT_SCOPE, agreed_at: new Date() }
  await db.insert(aiConsents).values({ user_id: userId, ...agreed }).onConflictDoUpdate({ target: aiConsents.user_id, set: agreed })
}

export async function withdrawConsent(db: DB, userId: string): Promise<void> {
  await db.delete(aiConsents).where(eq(aiConsents.user_id, userId))
}

/** Records the agreement when this request carries it; false when they still need to agree. */
export async function ensureConsent(db: DB, userId: string, body: Record<string, unknown>): Promise<boolean> {
  if (body.aiConsent !== true) return hasConsent(db, userId)
  await giveConsent(db, userId)
  return true
}
