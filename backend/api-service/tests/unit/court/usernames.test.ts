import { describe, expect, it } from 'vitest'
import { isFirstName, similarUsernames, usernameProblem } from '../../../src/court/usernames'

describe('usernames', () => {
  it.each(['FryThief', 'Lid_Thief_9', 'JordanOfFries', 'SaltySam'])('allows %s', (n) => expect(usernameProblem(n)).toBeNull())
  it.each(['Jordan', 'jordan22', '_Sam_', 'ab', 'has space', '12345', 'x'.repeat(21), 'emoji😀'])('refuses %s', (n) => expect(usernameProblem(n)).not.toBeNull())
  it('knows a first name with numbers stuck on', () => expect(isFirstName('Chris_1987')).toBe(true))
  it.each(['FryThief', 'Jordan', '!!', 'x'.repeat(40)])('suggests at least 3 usable names for %s', (n) => {
    const ideas = similarUsernames(n)
    expect(ideas.length).toBeGreaterThanOrEqual(3)
    for (const i of ideas) expect(usernameProblem(i)).toBeNull()
  })
})
