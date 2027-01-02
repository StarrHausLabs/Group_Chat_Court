import { and, asc, eq } from 'drizzle-orm'
import type { DB } from '../db/client'
import { caseDetails, infoRequests } from '../db/schema'

/** What a juror can say is missing. Presets only, so nobody can use it to message the two sides. */
export const NEEDS = ['start', 'proof', 'often', 'agreed'] as const
export type Need = (typeof NEEDS)[number]

export const DETAIL_MAX = 500
export const DETAILS_PER_SIDE = 3

export function isNeed(value: unknown): value is Need {
  return typeof value === 'string' && (NEEDS as readonly string[]).includes(value)
}

export type Side = 'a' | 'b'

export interface Detail {
  side: Side
  text: string
  at: Date
}

export function countNeeds(asked: { need: string }[]): Record<Need, number> {
  const out: Record<Need, number> = { start: 0, proof: 0, often: 0, agreed: 0 }
  for (const { need } of asked) if (isNeed(need)) out[need] += 1
  return out
}

export function detailsLeft(details: { side: Side }[], side: Side): number {
  return Math.max(0, DETAILS_PER_SIDE - details.filter((d) => d.side === side).length)
}

/** The sides hear once, then not again until they've added something and a juror asks after that. */
export function isFirstAsk(asked: { created_at: Date }[], details: { at: Date }[]): boolean {
  const last = Math.max(0, ...details.map((d) => d.at.getTime()))
  return asked.filter((a) => a.created_at.getTime() > last).length === 1
}

export type DetailKind = 'detail' | 'aftermath'

export async function detailsOf(db: DB, caseID: string, kind: DetailKind = 'detail'): Promise<Detail[]> {
  const rows = await db.select().from(caseDetails).where(and(eq(caseDetails.case_id, caseID), eq(caseDetails.kind, kind))).orderBy(asc(caseDetails.created_at))
  return rows.map((r) => ({ side: r.side === 'b' ? 'b' : 'a', text: r.text, at: r.created_at }))
}

export async function asksOf(db: DB, caseID: string) {
  return db.select().from(infoRequests).where(eq(infoRequests.case_id, caseID))
}

interface Evidence {
  by: string
  text: string
  at: string
}

/** The case with the added details counted as evidence, for the judge's sentence. */
export async function withDetails<T extends { id: string; evidence: unknown; author_name: string; defendant_name: string }>(db: DB, row: T): Promise<T> {
  const added = (await detailsOf(db, row.id)).map((d) => ({ by: d.side === 'a' ? row.author_name : row.defendant_name, text: d.text, at: d.at.toISOString() }))
  return added.length ? { ...row, evidence: [...((row.evidence as Evidence[] | null) ?? []), ...added] } : row
}
