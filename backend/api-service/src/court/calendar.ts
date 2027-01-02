import { DAY_MS } from './rules'

/** One theme a day, on the same UTC clock as Case of the Day. No weekday in a name: a UTC day starts the evening before in America. */
export interface DayTheme {
  id: string
  name: string
  blurb: string
  categories: readonly string[]
}

// Monday first. Names are our own: never a real show, court or brand.
export const THEMES: readonly DayTheme[] = [
  { id: 'work', name: 'Workday Woes', blurb: 'Coworkers, meetings and stolen mugs', categories: ['Work'] },
  { id: 'roommates', name: 'Roommate Ruckus', blurb: 'Dishes, thermostats and missing spoons', categories: ['Roommates'] },
  { id: 'wildcard', name: 'The Wild Card', blurb: 'Pets, strangers and everything else', categories: ['Pets', 'Other'] },
  { id: 'family', name: 'Family Table', blurb: 'Nobody argues like family', categories: ['Family'] },
  { id: 'friends', name: 'Friendship Trials', blurb: 'Group chats, game nights and grudges', categories: ['Friends'] },
  { id: 'food', name: 'Food Fight', blurb: 'Fries, leftovers and the last slice', categories: ['Food'] },
  { id: 'couples', name: 'Couples’ Quarrels', blurb: 'Blankets, directions and dinner plans', categories: ['Couples'] },
]

// 1970-01-05, day 4, was a Monday.
const MONDAY = 4
const mod = (n: number, m: number) => ((n % m) + m) % m

export const dayIndex = (now = Date.now()) => Math.floor(now / DAY_MS)
export const weekIndex = (now = Date.now()) => Math.floor((dayIndex(now) - MONDAY) / 7)
export const themeFor = (day: number): DayTheme => THEMES[mod(day - MONDAY, 7)]!

interface Template {
  category: string
  defense: string | null
}

/** The court's own case for a day: from that day's theme, a different one each week, both sides told. */
export function dailyTemplate<T extends Template>(templates: T[], day: number): T | undefined {
  const two = templates.filter((t) => t.defense)
  const fits = two.filter((t) => themeFor(day).categories.includes(t.category))
  const from = fits.length ? fits : two.length ? two : templates
  return from[mod(Math.floor((day - MONDAY) / 7), from.length)]
}

/** One paid judge anyone can use for free this week. Everybody gets the same one, and it changes on Monday. */
export const judgeOfTheWeek = <J>(live: readonly J[], now = Date.now()): J | null => (live.length ? live[mod(weekIndex(now), live.length)]! : null)

/** When this week's judge goes back on the shelf: Monday, midnight UTC. */
export const weekEnds = (now = Date.now()) => new Date(((weekIndex(now) + 1) * 7 + MONDAY) * DAY_MS)

/** The calendar month a moment is in, as UTC start and end, or one of the months before it. */
export function monthRange(now = Date.now(), back = 0): { key: string; start: Date; end: Date } {
  const d = new Date(now)
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - back, 1))
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - back + 1, 1))
  return { key: start.toISOString().slice(0, 7), start, end }
}
