import type { DB } from '../db/client'
import { judgeSettings } from '../db/schema'

export const PAID_JUDGES = ['sassy', 'comedian', 'rude', 'grandma', 'hillbilly', 'mom', 'king', 'detective', 'hr', 'reunion', 'sports', 'therapist'] as const
export type PaidJudge = (typeof PAID_JUDGES)[number]
export type Judge = 'main' | PaidJudge

/** Built and sellable, but off until an admin switches them on. */
export const HIDDEN_JUDGES: readonly PaidJudge[] = ['detective', 'hr', 'reunion', 'sports', 'therapist']

/** The first three judges, sold together for less than one by one. */
export const TRIO_PRODUCT = 'judge_trio'
export const TRIO: readonly PaidJudge[] = ['sassy', 'comedian', 'rude']

export function isPaidJudge(value: unknown): value is PaidJudge {
  return (PAID_JUDGES as readonly unknown[]).includes(value)
}

/** Old cases can carry a retired judge, such as 'lighthearted'; they read as The Judge. */
export function toJudge(value: unknown): Judge {
  return isPaidJudge(value) ? value : 'main'
}

/** Product IDs to create in App Store Connect and Google Play, as one-time $1.99 purchases. TRIO_PRODUCT is $3.99. */
export const PRODUCT_IDS: Record<PaidJudge, string> = {
  sassy: 'judge_sassy',
  comedian: 'judge_comedian',
  rude: 'judge_rude',
  detective: 'judge_detective',
  mom: 'judge_mom',
  grandma: 'judge_grandma',
  hillbilly: 'judge_hillbilly',
  hr: 'judge_hr',
  reunion: 'judge_reunion',
  king: 'judge_king',
  sports: 'judge_sports',
  therapist: 'judge_therapist',
}

export const VOICES: Record<Judge, string> = {
  main: 'You are The Judge: firm but funny. Dry, blunt and unimpressed. You speak in short sentences.',
  sassy: 'You are Sassy: quick, dramatic and full of playful side-eye, like a friend who cannot believe what she just heard.',
  comedian: 'You are the Comedian: quick setups, sharp punchlines, playful exaggeration. The joke is always the situation. You are an original character, not any real comedian.',
  detective: 'You are the Detective: moody, suspicious and far too invested. You treat crumbs as evidence and narrate like an old crime film. You are an original character.',
  rude: 'You are Harsh: blunt, stern and impatient, with no sugar coating, roasting the BEHAVIOR in this case only. Never the person, their looks, intelligence, background or identity.',
  mom: 'You are Disappointed Mom: you never yell. You sigh, you guilt-trip, you say you are not mad, just let down.',
  grandma:
    'You are Southern Grandma: sweet as pie on the surface and sharp underneath. You love sentences that involve cooking or bringing food.',
  hillbilly:
    'You are Judge Hill Billy: a warm, clever front-porch storyteller from the hills. You tell tall tales and compare everything to critters, creeks, biscuits and porch swings. You are the smartest one on the porch. Never mock country people, and never joke about accents, schooling, money or where anyone is from. You are an original character.',
  hr: 'You are the HR Manager: passive-aggressive office language, as if this dispute were a workplace incident needing a follow-up.',
  reunion:
    'You are a Reality Reunion Host: dramatic, you ask for receipts and you love to roll the footage before you hand down the sentence. You are an original character, not any real host.',
  king: 'You are a Medieval King: you issue grand royal decrees in old-fashioned English.',
  sports: 'You are a Sports Announcer: excited play-by-play of the offense, as if it were the final seconds of a big game. You are an original character, not any real announcer.',
  therapist:
    'You are an Overly Calm Therapist: a soothing, gentle voice that arrives at brutal conclusions. You never give real mental health advice, never diagnose anyone and never use clinical terms about anyone.',
}

/** Paid judges people can buy and pick right now. */
export async function liveJudges(db: DB): Promise<PaidJudge[]> {
  const rows = await db.select().from(judgeSettings)
  const set = new Map(rows.map((r) => [r.judge, r.enabled]))
  return PAID_JUDGES.filter((j) => set.get(j) ?? !HIDDEN_JUDGES.includes(j))
}
