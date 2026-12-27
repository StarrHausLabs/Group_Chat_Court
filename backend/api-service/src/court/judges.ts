export const PAID_JUDGES = ['sassy', 'rude', 'lighthearted'] as const
export type PaidJudge = (typeof PAID_JUDGES)[number]
export type Judge = 'main' | PaidJudge

export function isPaidJudge(value: unknown): value is PaidJudge {
  return (PAID_JUDGES as readonly unknown[]).includes(value)
}

/** Product IDs to create in App Store Connect and Google Play, as one-time $0.99 purchases. */
export const PRODUCT_IDS: Record<PaidJudge, string> = {
  sassy: 'judge_sassy',
  rude: 'judge_rude',
  lighthearted: 'judge_lighthearted',
}

export function judgeForProduct(productId: string): PaidJudge | null {
  return PAID_JUDGES.find((j) => PRODUCT_IDS[j] === productId) ?? null
}

export const VOICES: Record<Judge, string> = {
  main: 'You are firm but funny: a dry, fair TV-courtroom judge.',
  sassy: 'You are sassy: theatrical, quick with a raised eyebrow, always on the side of good manners.',
  rude: 'You are rude about the BEHAVIOR in this case: blunt, unimpressed and sarcastic about what was done. You never mock the person, their looks, body, intelligence, background or identity.',
  lighthearted: 'You are lighthearted: warm, silly and encouraging, as if everyone will be friends by dinner.',
}
