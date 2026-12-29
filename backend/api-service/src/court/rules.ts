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

/** Every report, removal request and ad report is emailed here. */
export const OWNER_EMAIL = 'misslilamist@gmail.com'

// Typed to dodge a filter: "k1ll", "$lut", "s.l.u.t".
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[0@4]/g, (ch) => (ch === '0' ? 'o' : 'a'))
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[5$]/g, 's')
    .replace(/7/g, 't')
    .replace(/\b(\w)[.\-*_](?=\w\b)/g, '$1')
}

const SLURS =
  /\b(n[i1]gg(?:a|er|ah|uh)s?|f[a@]gg?(?:ot|ots|y)?|dykes?|trann(?:y|ies)|retard(?:s|ed)?|sp[i1]cs?|ch[i1]nks?|k[i1]kes?|wetbacks?|gooks?|beaners?|towelheads?|raghead|coons?|jungle ?bunn(?:y|ies)|sandn[i1]gg\w*|paki|tard)\b/
const THREATS =
  /\b(i(?:'?ll| will| am going to|'?m gonna| gonna)\s+(?:kill|murder|stab|shoot|hurt|beat|end|find|destroy)\s+(?:you|u|him|her|them)|kill (?:yo)?urself|kys|go die|hope (?:you|u|he|she|they) (?:die|get hurt)|watch your back|i know where (?:you|u|he|she|they) live)\b/
const SEXUAL =
  /\b(porn\w*|nudes?|naked pics?|dick ?pics?|send (?:me )?nudes|blow ?jobs?|hand ?jobs?|horny|boobs|tits|titties|penis|vagina|pussy|cock|cum(?:ming|shot)?|orgasm\w*|masturbat\w*|onlyfans|sexting|hookup pics|threesome|anal|milf|xxx)\b/
const HARASSMENT =
  /\b(whores?|sluts?|cunts?|bitch(?:es)?|skank\w*|worthless piece|piece of shit|ugly (?:ass|bitch|whore)|fat (?:ass|bitch|pig)|nobody loves you|everyone hates you|you should(?:n'?t)? (?:die|exist|be alive))\b/
// A handle or profile link points straight at a real person.
const HANDLE = /(?:^|\s)@[a-z0-9_.]{3,30}\b|\b(?:instagram|tiktok|facebook|snapchat|twitter|x|linkedin)\.com\/\S+|\bsnap(?:chat)?:\s*\S+/i
const SSN = /\b\d{3}-\d{2}-\d{4}\b/

export type ContentProblem = 'slur' | 'threat' | 'sexual' | 'harassment' | 'personal'

/** The first rule a text breaks, or null when it may be shown. */
export function contentProblem(...texts: (string | null | undefined)[]): ContentProblem | null {
  for (const raw of texts) {
    if (!raw) continue
    const text = normalize(raw)
    if (SLURS.test(text)) return 'slur'
    if (THREATS.test(text)) return 'threat'
    if (SEXUAL.test(text)) return 'sexual'
    if (HARASSMENT.test(text)) return 'harassment'
    if (hasContactInfo(raw) || HANDLE.test(raw) || SSN.test(raw)) return 'personal'
  }
  return null
}

export const CONTENT_MESSAGES: Record<ContentProblem, string> = {
  slur: 'The court doesn’t allow slurs. Take them out and try again.',
  threat: 'The court doesn’t allow threats, even as a joke. Take them out and try again.',
  sexual: 'The court doesn’t allow sexual content. Keep it PG and try again.',
  harassment: 'Name-calling isn’t allowed. Describe what happened instead and try again.',
  personal: 'Leave out emails, phone numbers, addresses and social handles, then try again.',
}

export const AI_PROVIDER = 'OpenAI'
