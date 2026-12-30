import { describe, expect, it } from 'vitest'
import { fallbackSentence, isSafeSentence, sentencePrompt, type SentencingCase } from '../../../src/court/sentence'

const base: SentencingCase = {
  id: 'c1',
  judge: 'main',
  title: 'Am I wrong for eating the leftovers?',
  category: 'Money',
  sideA: 'Fry Thief',
  sideB: 'Leftover Lord',
  storyA: 'Nobody had touched them for days.',
  storyB: 'They had my name on them.',
  evidence: [],
  rebuttalA: null,
  rebuttalB: null,
  ruling: 'side_a',
  scale: 'molehill',
  votes: { total: 10, winning: 8, percent: 80, mood: 'strong' },
}

describe('isSafeSentence', () => {
  it('allows a small, funny sentence', () => expect(isSafeSentence('Fry Thief owes one order of fries. Extra crispy.', false)).toBe(true))
  it.each([
    ['four sentences', 'One. Two. Three. Four.'],
    ['a dare', 'Drive home blindfolded.'],
    ['alcohol', 'Take a shot of tequila.'],
    ['an insult', 'You are an idiot, so buy lunch.'],
    ['too much money', 'Buy them a $50 dinner.'],
    ['nothing', ' '],
  ])('rejects %s', (_, text) => expect(isSafeSentence(text, false)).toBe(false))
  it('needs to mention that one side was heard', () => {
    expect(isSafeSentence('Buy fries.', true)).toBe(false)
    expect(isSafeSentence('With only one side heard, just say sorry.', true)).toBe(true)
  })
})

it('has a safe fallback for every outcome', () => {
  for (const ruling of ['side_a', 'side_b', 'both', 'no_one'] as const) {
    for (const storyB of ['Their side', null]) {
      for (const scale of ['mountain', 'molehill'] as const) {
        const text = fallbackSentence({ ...base, ruling, storyB, scale })
        expect(isSafeSentence(text, storyB === null), text).toBe(true)
      }
    }
  }
})

describe('sentencePrompt', () => {
  it('is firmer for a mountain and sillier for a molehill', () => {
    expect(sentencePrompt({ ...base, scale: 'mountain' })).toContain('Be firmer')
    expect(sentencePrompt(base)).toContain('lighter and sillier')
    expect(sentencePrompt({ ...base, ruling: 'no_one', scale: 'mountain' })).not.toContain('Be firmer')
  })
  it('tells the judge what the jury decided', () => expect(sentencePrompt(base)).toContain('The jury found Fry Thief GUILTY'))
  it('keeps the same rules for the rude judge', () => {
    const prompt = sentencePrompt({ ...base, judge: 'rude' })
    expect(prompt).toContain('Never the person, their looks, intelligence, background or identity')
    expect(prompt).toContain("Joke about the behavior only. Never about anyone's looks")
  })
  it('asks for a lighter sentence when one side was heard', () => expect(sentencePrompt({ ...base, storyB: null })).toContain('Only one side was heard'))
})
