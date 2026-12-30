import { describe, expect, it } from 'vitest'
import { nicknameRefusal } from '../../../src/court/safety'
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

describe('what the live check refuses beyond the shape', () => {
  it.each(['fuck', 'shithead'])('refuses a word-list name without repeating it: %s', (n) => {
    const message = nicknameRefusal(n)
    expect(message).toMatch(/court rules/)
    expect(message).not.toContain(n)
  })
  it('refuses a phone number', () => expect(nicknameRefusal('call5551234567')).toMatch(/contact details/))
  it.each(['FryThief', 'SaltyWalrus99', 'JordanOfFries', 'PettyOtter4471'])('leaves %s alone', (n) => expect(nicknameRefusal(n)).toBeNull())
})
