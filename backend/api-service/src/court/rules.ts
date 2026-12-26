// Rules for public cases, kept free of the database so they can be unit tested.

export const HOUR_MS = 3_600_000
export const DAY_MS = 24 * HOUR_MS

/** Voting windows a poster can choose, in hours. */
export const VOTING_HOURS = [24, 72, 168]

/** Distinct reporters after which a public case leaves the feed and is closed to strangers. */
export const REPORTS_TO_HIDE = 3

/** Votes a public case needs before it can be Case of the Day. */
export const MIN_FEATURED_VOTES = 3

export const HOT_SORTS = ['trending', 'voted', 'new'] as const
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
