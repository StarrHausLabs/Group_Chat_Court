import { describe, expect, it } from 'vitest'
import { hasContactInfo, isClosed, isHotSort } from '../../../src/court/rules'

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
