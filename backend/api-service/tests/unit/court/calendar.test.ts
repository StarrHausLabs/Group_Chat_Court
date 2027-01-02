import { describe, expect, it } from 'vitest'
import { THEMES, dailyTemplate, dayIndex, judgeOfTheWeek, monthRange, themeFor, weekEnds, weekIndex } from '../../../src/court/calendar'
import { weekStart } from '../../../src/court/rewards'

const MONDAY = Date.UTC(2027, 0, 4)
const DAY = 86_400_000

describe('court calendar', () => {
  it('runs every theme once a week, Monday first', () => {
    const week = Array.from({ length: 7 }, (_, i) => themeFor(dayIndex(MONDAY + i * DAY)).id)
    expect(week).toEqual(THEMES.map((t) => t.id))
  })

  it('picks a two-sided case from the theme, and a new one each week until they run out', () => {
    const templates = [
      { id: 'a', category: 'Work', defense: 'x' },
      { id: 'b', category: 'Work', defense: null },
      { id: 'c', category: 'Food', defense: 'x' },
      { id: 'd', category: 'Work', defense: 'x' },
    ]
    const picks = [0, 1, 2].map((w) => dailyTemplate(templates, dayIndex(MONDAY + w * 7 * DAY))!.id)
    expect(new Set(picks.slice(0, 2))).toEqual(new Set(['a', 'd']))
    expect(picks[2]).toBe(picks[0])
  })

  it('still finds a case when nothing fits the theme', () => {
    expect(dailyTemplate([{ category: 'Food', defense: 'x' }], dayIndex(MONDAY))?.category).toBe('Food')
    expect(dailyTemplate([], dayIndex(MONDAY))).toBeUndefined()
  })

  it('gives everyone one judge a week, on the same clock as the weekly race', () => {
    const live = ['x', 'y', 'z']
    expect(judgeOfTheWeek(live, MONDAY)).toBe(judgeOfTheWeek(live, MONDAY + 7 * DAY - 1))
    expect(judgeOfTheWeek(live, MONDAY)).not.toBe(judgeOfTheWeek(live, MONDAY + 7 * DAY))
    expect(judgeOfTheWeek([], MONDAY)).toBeNull()
    expect(weekEnds(MONDAY + DAY)).toEqual(weekStart(MONDAY + 8 * DAY))
    expect(weekIndex(MONDAY - 1)).toBe(weekIndex(MONDAY) - 1)
  })

  it('knows this month and last month, across a new year', () => {
    const now = Date.UTC(2027, 0, 1, 5)
    expect(monthRange(now).key).toBe('2027-01')
    expect(monthRange(now, 1)).toEqual({ key: '2026-12', start: new Date(Date.UTC(2026, 11, 1)), end: new Date(Date.UTC(2027, 0, 1)) })
  })
})
