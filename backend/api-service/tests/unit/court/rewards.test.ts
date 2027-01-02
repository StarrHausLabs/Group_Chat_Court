import { describe, expect, it } from 'vitest'
import { badgesFor, longestStreak, rank, streakOf, weekStart, winnersOf } from '../../../src/court/rewards'

const zero = { cases: 0, firsts: 0, recentCounted: 0, recentMatched: 0, flips: 0, flipped: 0, calls: 0, mountains: 0, filed: 0, aftermaths: 0, bestStreak: 0, wins: 0 }
const earned = (t: Partial<typeof zero>) => badgesFor({ ...zero, ...t }).filter((b) => b.earned).map((b) => b.id)

describe('the week', () => {
  it('starts on Monday at midnight UTC', () => {
    expect(weekStart(Date.parse('2026-12-30T13:00:00Z')).toISOString()).toBe('2026-12-28T00:00:00.000Z')
    expect(weekStart(Date.parse('2026-12-28T00:00:00Z')).toISOString()).toBe('2026-12-28T00:00:00.000Z')
    expect(weekStart(Date.parse('2026-12-27T23:59:59Z')).toISOString()).toBe('2026-12-21T00:00:00.000Z')
  })
  it('ranks by Jury Score, then by days shown up', () => {
    const row = (user_id: string, score: number, votes: number, days: number) => ({ user_id, nickname: user_id, score, votes, days, explanations: 0 })
    const rows = rank([row('a', 40, 6, 1), row('b', 90, 4, 3), row('c', 40, 5, 2)])
    expect(rows.map((r) => r.user_id)).toEqual(['b', 'c', 'a'])
    // Under 5 votes can lead, but can't win.
    expect(winnersOf(rows).map((r) => r.user_id)).toEqual(['c', 'a'])
  })
})

describe('streaks', () => {
  it('counts back from today', () => expect(streakOf([10, 9, 8, 5], 10)).toEqual({ streak: 3, votedToday: true, startedOn: 8 }))
  it('is still alive before today’s vote', () => expect(streakOf([9, 8], 10)).toEqual({ streak: 2, votedToday: false, startedOn: 8 }))
  it('ends after a missed day', () => expect(streakOf([8, 7], 10)).toEqual({ streak: 0, votedToday: false, startedOn: null }))
  it('finds the longest run', () => expect(longestStreak([1, 2, 3, 7, 8, 20])).toBe(3))
})

describe('badges', () => {
  it('gives none to a new juror', () => expect(earned({})).toEqual([]))
  it('makes a holdout of someone often on the other side', () => {
    expect(earned({ recentCounted: 10, recentMatched: 4 })).toEqual(['holdout'])
    expect(earned({ recentCounted: 6, recentMatched: 0 })).toEqual([])
    expect(earned({ recentCounted: 10, recentMatched: 5 })).toEqual([])
  })
  it('notices who votes first', () => expect(earned({ firsts: 5 })).toEqual(['first']))
  it('never shows more progress than the goal', () => {
    for (const b of badgesFor({ ...zero, cases: 900, flips: 40, flipped: 40 })) expect(b.progress).toBeLessThanOrEqual(b.goal)
  })
})
