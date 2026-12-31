import { Hono } from 'hono'
import { and, eq, inArray, ne, sql } from 'drizzle-orm'
import { settle } from '../court/cases'
import { CONSENT_NEEDED, ensureConsent, hasConsent } from '../court/consent'
import {
  AD_PASSES_PER_DAY,
  MIN_WEEK_VOTES,
  allTime,
  STREAK_EVERY,
  STREAK_PASS_MS,
  WEEK_MS,
  payLastWeek,
  adPassesUsed,
  avatarsOf,
  badgeCounts,
  badgesFor,
  grantPass,
  longestStreak,
  passUntil,
  standings,
  streakOf,
  usernameOf,
  votedDays,
  weekStart,
  winnersOf,
  type Standing,
} from '../court/rewards'
import { DAY_MS, hasContactInfo, rankFor } from '../court/rules'
import { HELD, accountHold, nicknameRefusal, recheckNickname, refusalBody, screen } from '../court/safety'
import { isFirstName, similarUsernames, usernameProblem } from '../court/usernames'
import { createDb, type DB } from '../db/client'
import { jurorAvatars, jurorProfiles, modItems } from '../db/schema'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'

export const jurorRoutes = new Hono<HonoEnv>()
jurorRoutes.use('/jurors/*', authMiddleware)

const show = (avatars: Map<string, unknown>, me: string) => (x: Standing, i: number) => ({
  place: i + 1,
  nickname: x.nickname,
  avatar: avatars.get(x.user_id) ?? null,
  score: x.score,
  votes: x.votes,
  days: x.days,
  explanations: x.explanations,
  isMe: x.user_id === me,
})

/** The top 50, plus where this person stands and what it takes to pass the one above. */
async function board(db: DB, rows: Standing[], userId: string) {
  const top = rows.slice(0, 50)
  const at = rows.findIndex((x) => x.user_id === userId)
  const avatars = await avatarsOf(db, [...new Set([...top.map((x) => x.user_id), ...(at < 0 ? [] : [userId])])])
  const line = show(avatars, userId)
  return {
    jurors: top.map(line),
    me: at < 0 ? null : { ...line(rows[at]!, at), behind: at > 0 ? rows[at - 1]!.score - rows[at]!.score + 1 : 0 },
  }
}

// All-time Jury Scores.
jurorRoutes.get('/jurors/leaderboard', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const rows = await allTime(db)
  const { jurors, me } = await board(db, rows, userId)
  return c.json({ jurors: jurors.map((j) => ({ ...j, rank: rankFor(j.score) })), me: me ? { ...me, rank: rankFor(me.score) } : null })
})

// This week's race, and who won the last one. Last week's top 3 get their pass here or from /jurors/rewards, whichever they open first.
jurorRoutes.get('/jurors/week', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const start = weekStart()
  const end = new Date(start.getTime() + WEEK_MS)
  const lastStart = new Date(start.getTime() - WEEK_MS)
  const [now, last] = await Promise.all([standings(db, start, end), standings(db, lastStart, start)])
  const winners = winnersOf(last)
  if (winners.some((w) => w.user_id === userId)) await payLastWeek(db, userId)
  return c.json({ endsAt: end.toISOString(), minVotes: MIN_WEEK_VOTES, ...(await board(db, now, userId)), lastWinners: winners.map(show(new Map(), userId)) })
})

// Streak, badges and the Court Pass. Home opens this, so a 7-day streak and a top-3 week pay out here.
jurorRoutes.get('/jurors/rewards', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  await settle(db)
  await payLastWeek(db, userId)
  const [days, counts] = await Promise.all([votedDays(db, userId), badgeCounts(db, userId)])
  const { streak, votedToday, startedOn } = streakOf(days, Math.floor(Date.now() / DAY_MS))
  const full = Math.floor(streak / STREAK_EVERY)
  if (full > 0) await grantPass(db, userId, 'streak', `streak-${startedOn}-${full}`, STREAK_PASS_MS)
  const [until, used] = await Promise.all([passUntil(db, userId), adPassesUsed(db, userId)])
  return c.json({
    streak,
    votedToday,
    streakGoal: STREAK_EVERY,
    badges: badgesFor({ ...counts, bestStreak: longestStreak(days) }),
    passUntil: until,
    adPassesLeft: Math.max(0, AD_PASSES_PER_DAY - used),
  })
})

const TAKEN = 'Someone already has that username.'

/** Up to three free names close to the one they wanted. */
async function freeNames(db: DB, wanted: string): Promise<string[]> {
  const ideas = similarUsernames(wanted)
  if (!ideas.length) return []
  const rows = await db
    .select({ name: sql<string>`lower(${jurorProfiles.nickname})` })
    .from(jurorProfiles)
    .where(inArray(sql`lower(${jurorProfiles.nickname})`, ideas.map((i) => i.toLowerCase())))
  const taken = new Set(rows.map((r) => r.name))
  return ideas.filter((i) => !taken.has(i.toLowerCase())).slice(0, 3)
}

jurorRoutes.get('/jurors/me', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await usernameOf(db, userId)
  // Checking it again sends it to the AI, so not once they've taken their agreement back.
  if (row?.held && (await hasConsent(db, userId))) c.executionCtx.waitUntil(recheckNickname(c.env, db, userId, row.nickname).catch(() => console.warn('nickname recheck failed')))
  return c.json({ nickname: row?.nickname ?? null, listed: row?.listed ?? true, held: row?.held ?? false })
})

// Checked as they type. Nothing is reserved until it's saved.
jurorRoutes.get('/jurors/username', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const name = (c.req.query('name') ?? '').trim()
  const problem = usernameProblem(name)
  if (problem) return c.json({ ok: false, message: problem, suggestions: isFirstName(name) ? await freeNames(db, name) : [] })
  // Saving refuses these and counts it against them, so they hear it here first.
  const refused = nicknameRefusal(name)
  if (refused) return c.json({ ok: false, message: refused, suggestions: [] })
  const [row] = await db
    .select({ user_id: jurorProfiles.user_id })
    .from(jurorProfiles)
    .where(sql`lower(${jurorProfiles.nickname}) = lower(${name})`)
  if (row && row.user_id !== c.get('userId')) return c.json({ ok: false, message: TAKEN, suggestions: await freeNames(db, name) })
  return c.json({ ok: true, message: 'That one’s free.', suggestions: [] })
})

jurorRoutes.post('/jurors/me', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as { nickname?: unknown; listed?: unknown; aiConsent?: unknown }
  if (typeof body.nickname !== 'string') {
    if (typeof body.listed !== 'boolean') return c.json({ error: 'invalid', message: 'Pick a username.' }, 400)
    await db.update(jurorProfiles).set({ listed: body.listed }).where(eq(jurorProfiles.user_id, userId))
    const row = await usernameOf(db, userId)
    return c.json({ nickname: row?.nickname ?? null, listed: body.listed, held: null })
  }
  const nickname = body.nickname.trim()
  const problem = usernameProblem(nickname)
  if (problem) return c.json({ error: 'invalid', message: problem, suggestions: isFirstName(nickname) ? await freeNames(db, nickname) : [] }, 400)
  if (hasContactInfo(nickname)) return c.json({ error: 'contact_info', message: 'Pick a username without contact details.' }, 400)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  if (!(await ensureConsent(db, userId, body))) return c.json(CONSENT_NEEDED, 428)
  const checked = await screen(c, db, userId, { kind: 'nickname', fields: [{ label: 'username', text: nickname }] })
  if (checked.outcome === 'block') return c.json(refusalBody(checked.refusal!), 400)
  // A held username is saved but stays off the leaderboard until it's approved.
  const held = checked.outcome === 'hold'
  try {
    await db
      .insert(jurorProfiles)
      .values({ user_id: userId, nickname, held })
      .onConflictDoUpdate({ target: jurorProfiles.user_id, set: { nickname, held } })
  } catch (err) {
    // Two people can want the same name in the same second. The index lets only one have it.
    if ((err as { code?: unknown } | null)?.code !== '23505') throw err
    return c.json({ error: 'taken', message: TAKEN, suggestions: await freeNames(db, nickname) }, 409)
  }
  // An earlier name's review is moot: approving or removing it would change this name instead.
  await db
    .update(modItems)
    .set({ status: 'dismissed', resolved_at: new Date() })
    .where(and(eq(modItems.author_id, userId), eq(modItems.kind, 'nickname'), eq(modItems.status, 'open'), eq(modItems.outcome, 'held'), ne(modItems.id, checked.itemID ?? '')))
  const row = await usernameOf(db, userId)
  return c.json({ nickname, listed: row?.listed ?? true, held: held ? HELD : null })
})

/** Avatar parts are picked from the app's own drawings, so only small numbers per known part are kept. */
const AVATAR_PARTS = ['skin', 'face', 'hair', 'hairColor', 'glasses', 'outfit', 'outfitColor', 'accessory', 'background'] as const
const PART_MAX = 31

function cleanAvatar(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== 'object') return null
  const out: Record<string, number> = {}
  for (const key of AVATAR_PARTS) {
    const n = (value as Record<string, unknown>)[key]
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > PART_MAX) return null
    out[key] = n
  }
  return out
}

jurorRoutes.get('/jurors/avatar', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const [row] = await db.select({ parts: jurorAvatars.parts }).from(jurorAvatars).where(eq(jurorAvatars.user_id, c.get('userId')))
  return c.json({ avatar: row?.parts ?? null })
})

jurorRoutes.post('/jurors/avatar', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const body = (await c.req.json().catch(() => ({}))) as { avatar?: unknown }
  const parts = cleanAvatar(body.avatar)
  if (!parts) return c.json({ error: 'invalid', message: 'That avatar couldn’t be saved. Try again.' }, 400)
  await db
    .insert(jurorAvatars)
    .values({ user_id: userId, parts })
    .onConflictDoUpdate({ target: jurorAvatars.user_id, set: { parts, updated_at: new Date() } })
  return c.json({ avatar: parts })
})
