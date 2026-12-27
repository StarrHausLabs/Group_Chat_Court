// Rules for public cases, kept free of the database so they can be unit tested.

export const HOUR_MS = 3_600_000
export const DAY_MS = 24 * HOUR_MS

/** Voting windows a poster can choose, in hours. */
export const VOTING_HOURS = [24, 72, 168]

/** Juicy Cases: a share counts double, and both sides being in adds a nudge that activity easily beats. */
export const SHARE_WEIGHT = 2
export const BOTH_SIDES_BOOST = 1.15

/** Distinct reporters after which a public case leaves the feed and is closed to strangers, for review. */
export const REPORTS_TO_HIDE = 3

/** Votes a public case needs before it can be Case of the Day. */
export const MIN_FEATURED_VOTES = 3

export const HOT_SORTS = ['juicy', 'trending', 'voted', 'new'] as const
export type HotSort = (typeof HOT_SORTS)[number]

export function isHotSort(value: unknown): value is HotSort {
  return (HOT_SORTS as readonly unknown[]).includes(value)
}

export function isClosed(closesAt: Date | null, now = Date.now()): boolean {
  return closesAt !== null && closesAt.getTime() <= now
}

const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i
const PHONE = /(?:\+?\d[\s().-]*){10,15}/
// Capitalized names only, so "a 5 minute drive" is not an address.
const STREET = /\b\d{1,5}\s+(?:[A-Z][a-z]+\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr)\b/

/** Catches the obvious ways of exposing someone: an email, a phone number, a street address. */
export function hasContactInfo(...texts: string[]): boolean {
  return texts.some((text) => EMAIL.test(text) || PHONE.test(text) || STREET.test(text))
}

export const CHOICES = ['side_a', 'side_b', 'both', 'no_one'] as const
export type Choice = (typeof CHOICES)[number]
/** What the jury decided. `hung` is a tie or fewer than 3 votes. */
export type Ruling = Choice | 'hung'

export const REVIEWS = ['too_soft', 'fair', 'too_harsh'] as const
export type Review = (typeof REVIEWS)[number]

export const REVIEW_MS = DAY_MS
export const SUMMONS_MS = 48 * HOUR_MS
export const REBUTTAL_MS = 12 * HOUR_MS
export const REBUTTAL_MAX = 200
export const NICKNAME_MAX = 24

export const DISCLAIMER = 'For entertainment only. Not legal advice.'

/** Votes that must count before a juror is ranked. */
export const RANKED_VOTES = 10
/** Ranked jurors who match the majority less often than this are rebels. */
export const REBEL_BELOW = 40

export type Rank = 'Rookie Juror' | 'Juror' | 'Foreperson' | 'Legend'

export function jurorStanding(matched: number, counted: number): { match: number | null; rank: Rank | null; rebel: boolean } {
  const match = counted ? Math.round((matched / counted) * 100) : null
  if (match === null || counted < RANKED_VOTES) return { match, rank: null, rebel: false }
  const rank: Rank = match >= 85 ? 'Legend' : match >= 70 ? 'Foreperson' : match >= 50 ? 'Juror' : 'Rookie Juror'
  return { match, rank, rebel: match < REBEL_BELOW }
}

/** One line for share cards and previews. */
export function teaser(story: string): string {
  const line = story.replace(/\s+/g, ' ').trim()
  if (line.length <= 90) return line
  const cut = line.slice(0, 89)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 40))}…`
}
