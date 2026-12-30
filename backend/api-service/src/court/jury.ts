import type { Choice, Ruling } from './rules'

/** How the vote went, from all of one mind to no decision. */
export type Mood = 'unanimous' | 'strong' | 'close' | 'hung'

/** The winning share at which a verdict stops being close. */
export const STRONG_AT = 0.65

export interface VoteFacts {
  total: number
  /** Jurors who voted for the winning verdict, and their share in whole percent. */
  winning: number
  percent: number
  mood: Mood
}

/** Read straight from the counted votes, so the judge and the app always describe the same result. */
export function voteFacts(counts: Record<Choice, number>, ruling: Ruling): VoteFacts {
  const total = counts.side_a + counts.side_b + counts.both + counts.no_one
  const winning = ruling === 'hung' ? Math.max(...Object.values(counts)) : counts[ruling]
  const share = total ? winning / total : 0
  const mood: Mood = ruling === 'hung' ? 'hung' : winning === total ? 'unanimous' : share >= STRONG_AT ? 'strong' : 'close'
  return { total, winning, percent: Math.round(share * 100), mood }
}
