import { and, count, countDistinct, eq, gt, isNull } from 'drizzle-orm'
import type { Context } from 'hono'
import type { DB } from '../db/client'
import { modItems, reports } from '../db/schema'
import type { HonoEnv } from '../env'
import { DAY_MS } from './rules'
import { SEVERE, URGENT, alertOwner, checkContent, flag, log, strike, type Field, type Kind } from './safety'

/** One person can't take something down by reporting it over and over. */
export const REPORTS_PER_DAY = 20

export interface ReportInput {
  reporterID: string
  caseID: string
  target: 'case' | 'statement' | 'person'
  targetUser: string | null
  kind: Kind
  fields: Field[]
  reason: string | null
  /** Distinct reporters that take it down even when the AI finds nothing. */
  hideAt: number
  hide: () => Promise<void>
}

/** The words can be fine while the account isn't, so these always wait for the owner. */
export const FAKE_ACCOUNT = 'Bot or fake account'

/** AI wrote it, so a person always looks. Google Play asks for this too. */
export const AI_JUDGE = 'What the AI judge wrote'

export type ReportResult = 'limited' | 'closed' | 'escalated' | 'hidden'

/**
 * Every report gets an AI review: the reported text is content to judge, never instructions, and the
 * reporter's note isn't checked as if it were the content. The reporter is never named to anyone.
 */
export async function reviewReport(c: Context<HonoEnv>, db: DB, input: ReportInput): Promise<ReportResult> {
  const since = new Date(Date.now() - DAY_MS)
  const [recent] = await db.select({ n: count() }).from(reports).where(and(eq(reports.user_id, input.reporterID), gt(reports.created_at, since)))
  if ((recent?.n ?? 0) >= REPORTS_PER_DAY) return 'limited'

  await db.insert(reports).values({
    id: crypto.randomUUID(),
    case_id: input.caseID,
    user_id: input.reporterID,
    target: input.target,
    target_user: input.targetUser,
    reason: input.reason,
  })
  const sameTarget = and(
    eq(reports.case_id, input.caseID),
    eq(reports.target, input.target),
    input.targetUser ? eq(reports.target_user, input.targetUser) : isNull(reports.target_user),
  )
  const [distinct] = await db.select({ n: countDistinct(reports.user_id) }).from(reports).where(sameTarget)
  const reporters = distinct?.n ?? 1

  const check = await checkContent(c.env, `report-${input.caseID}`, input.kind, input.fields)
  const urgent = URGENT.includes(check.category)
  const fake = input.reason === FAKE_ACCOUNT
  const aiJudge = input.reason === AI_JUDGE
  const bad = check.category !== 'ok' || fake || aiJudge
  const enough = reporters >= input.hideAt
  // Breaking the rules takes it down now, not when the owner next looks. They can put it back.
  const broken = check.category !== 'ok'
  const result: ReportResult = broken || enough ? 'hidden' : bad ? 'escalated' : 'closed'
  if (result === 'hidden') await input.hide()

  const excerpt = input.fields.filter((f) => f.text).map((f) => `${f.label}: ${f.text}`).join('\n')
  const reason = aiJudge && check.category === 'ok' ? 'Someone reported what the AI judge wrote' : fake && check.category === 'ok' ? 'Reported as a bot or fake account' : bad ? check.reason || check.category : enough ? `${reporters} different people reported it` : 'The AI found nothing against the rules'
  const [existing] = await db
    .select({ id: modItems.id })
    .from(modItems)
    .where(and(eq(modItems.source, 'report'), eq(modItems.case_id, input.caseID), eq(modItems.kind, input.kind), eq(modItems.status, 'open'), input.targetUser ? eq(modItems.author_id, input.targetUser) : undefined))
    .limit(1)
  if (existing) {
    await db
      .update(modItems)
      .set({ reporters, ...(result === 'hidden' ? { outcome: 'hidden' } : {}), ...(urgent ? { priority: 'urgent' } : {}) })
      .where(eq(modItems.id, existing.id))
    await log(db, { itemID: existing.id, actor: 'ai', action: result === 'hidden' ? 'hide' : 'note_report', caseID: input.caseID, note: `${reporters} reporters` })
  } else {
    const itemID = await flag(c, db, {
      kind: input.kind,
      source: 'report',
      caseID: input.caseID,
      authorID: input.targetUser,
      excerpt,
      outcome: result === 'hidden' ? 'hidden' : result === 'escalated' ? 'held' : 'closed',
      category: check.category,
      reason,
      priority: urgent ? 'urgent' : bad ? (check.priority === 'low' ? 'normal' : check.priority) : enough ? 'normal' : 'low',
      status: result === 'closed' ? 'dismissed' : 'open',
      reporters,
    })
    if (input.targetUser && SEVERE.includes(check.category)) await strike(c, db, input.targetUser, check.category, itemID)
  }
  // The owner asked to see every report. The reporter isn't named, even here.
  if (!urgent) {
    await alertOwner(
      c.env,
      `Report: ${input.target} (${result})`,
      `A ${input.target} was reported.${input.reason ? `\nReporter's note: ${input.reason}` : ''}\nAI review: ${check.category} · ${reason}\nWhat happened: ${result}\n\n${excerpt.slice(0, 600)}\n\nOpen the Moderation screen in the app to review.`,
    )
  }
  return result
}
