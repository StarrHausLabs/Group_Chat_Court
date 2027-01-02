import { describe, expect, it } from 'vitest'
import { flagsNeeded } from '../../../src/court/integrity'
import { voteFacts } from '../../../src/court/jury'
import { quotesRealVotes, sentencePrompt, type SentencingCase } from '../../../src/court/sentence'

const counts = (side_a: number, side_b = 0, both = 0, no_one = 0) => ({ side_a, side_b, both, no_one })

describe('voteFacts', () => {
  it.each([
    [counts(5), 'side_a', 'unanimous', 100],
    [counts(8, 2), 'side_a', 'strong', 80],
    [counts(6, 5), 'side_a', 'close', 55],
    [counts(5, 5), 'hung', 'hung', 50],
  ] as const)('reads %o', (c, ruling, mood, percent) => expect(voteFacts(c, ruling)).toMatchObject({ mood, percent }))
})

describe('the sentence', () => {
  const c = { id: 'x', judge: 'main', title: 'T', category: 'Food', sideA: 'A', sideB: 'B', storyA: 's', storyB: 's', evidence: [], rebuttalA: null, rebuttalB: null, ruling: 'side_a', scale: 'mountain', votes: voteFacts(counts(6, 5), 'side_a') } as SentencingCase
  it('hears the real vote', () => expect(JSON.stringify(sentencePrompt(c))).toContain('6 of 11'))
  it('can’t make up a percentage', () => {
    expect(quotesRealVotes(c, 'By 55%, buy the fries.')).toBe(true)
    expect(quotesRealVotes(c, 'By 90 percent, buy the fries.')).toBe(false)
    expect(quotesRealVotes(c, 'Buy the fries.')).toBe(true)
  })
})

it('needs more flags on a case more people voted on', () => {
  expect([0, 12, 20, 21, 100].map(flagsNeeded)).toEqual([5, 5, 5, 6, 25])
})

