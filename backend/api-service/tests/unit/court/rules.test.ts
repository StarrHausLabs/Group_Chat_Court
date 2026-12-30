import { describe, expect, it } from 'vitest'
import { hasContactInfo, isClosed, isHotSort, rankFor, teaser } from '../../../src/court/rules'

describe('hasContactInfo', () => {
  it.each(['mail me at sam@example.com', 'call 555-010-1234 now', '+1 (555) 010 1234', 'lives at 12 Maple Street'])(
    'catches %s',
    (text) => expect(hasContactInfo('A fine title', text)).toBe(true),
  )
  it.each([
    'After a $240 gas bill I set it to 70. We split it 50/50.',
    'It is a 5 minute drive and he was 30 minutes down the road.',
    'She replied at 4:45 on 12/24/2026 and again at 5:10.',
  ])('allows %s', (text) => expect(hasContactInfo(text)).toBe(false))
})

describe('isClosed', () => {
  const now = Date.UTC(2026, 11, 26)
  it('never closes without a deadline', () => expect(isClosed(null, now)).toBe(false))
  it('closes exactly at the deadline', () => {
    expect(isClosed(new Date(now + 1), now)).toBe(false)
    expect(isClosed(new Date(now), now)).toBe(true)
  })
})

it('accepts only known sorts', () => {
  expect(isHotSort('voted')).toBe(true)
  expect(isHotSort('discussed')).toBe(false)
})

it.each([
  [0, 'Rookie Juror'],
  [99, 'Rookie Juror'],
  [100, 'Juror'],
  [500, 'Foreperson'],
  [2000, 'Legend'],
])('a Jury Score of %i is %s', (score, rank) => expect(rankFor(score)).toBe(rank))

it('cuts a teaser at a word', () => {
  expect(teaser('Short  story.')).toBe('Short story.')
  const long = teaser('word '.repeat(40))
  expect(long.length).toBeLessThanOrEqual(90)
  expect(long.endsWith('word…')).toBe(true)
})
