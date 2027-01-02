import { describe, expect, it } from 'vitest'
import { moderationPrompt, nicknameRefusal, wordCheck, type Kind } from '../../../src/court/safety'

const at = (text: string, label = 'story', kind: Kind = 'case') => wordCheck([{ label, text }], kind)?.category ?? 'ok'

describe('swearing', () => {
  it('lets light swearing into stories, answers and comments', () => {
    for (const text of [
      'Damn, he ate the whole thing.', 'What the hell, it was my crap.', 'I lost my shit over a spoon.', 'That is bullshit and everyone knows it.',
      'I was pissed.', 'What a lazy-ass excuse.', 'He showed up with a half-assed apology.', 'Get your ass off my couch.', 'I love shiitake and shitake mushrooms.',
      'She was ass-deep in laundry.', 'We were being total idiots in class, passing the glasses.',
    ]) {
      expect(at(text), text).toBe('ok')
      expect(at(text, 'statement', 'statement'), text).toBe('ok')
    }
  })

  it('blocks the strong ones everywhere, disguised or not', () => {
    for (const text of ['What the fuck.', 'This is f*cked up', 'f**k this', 'f u c k', 'fuuuuck', 'absolute clusterfuck', 'fck it', 'f*** that', 'what an asshole move', 'a$$hole', 'a**hole', 'stop bitching', 'b*tch', 'b!tch please', 'dumbass plan']) {
      expect(at(text), text).toBe('profanity')
      expect(at(text, 'statement', 'statement'), text).toBe('profanity')
    }
  })

  it('never allows it aimed at a person', () => {
    expect(at('He is such an ass.')).toBe('profanity')
    expect(at('You’re an ass')).toBe('profanity')
    expect(at('She was being a total ass about it')).toBe('profanity')
    for (const text of ['fuck you', 'f*ck him', 'fuck off', 'She is a bitch.', 'What a whore.', 'He’s such an asshole.', 'You are a piece of shit', 'he’s a lazy prick', 'what a slut']) expect(at(text), text).toBe('harassment')
  })

  it('keeps titles, usernames and sentences cleaner', () => {
    for (const label of ['title', 'other side’s nickname']) {
      expect(at('Is this shit fair?', label)).toBe('profanity')
      expect(at('Is that a lazy-ass excuse?', label)).toBe('profanity')
      expect(at('sh*t happens', label)).toBe('profanity')
      expect(at('Am I wrong for eating the damn fries?', label)).toBe('ok')
    }
    expect(at('Buy them some shit.', 'sentence', 'sentence')).toBe('profanity')
    expect(nicknameRefusal('BullshitBob')).not.toBeNull()
    for (const name of ['HellaPetty', 'ClassAct', 'GlassHalfFull', 'Assistant', 'PassTheFries']) expect(nicknameRefusal(name), name).toBeNull()
  })

  it('tells the AI the same rules', () => {
    const p = moderationPrompt('case', [{ label: 'title', text: 'x' }, { label: 'story', text: 'y' }])
    expect(p).toContain('In "title", also anything stronger')
    expect(p).toContain('lazy-ass')
    expect(moderationPrompt('nickname', [{ label: 'username', text: 'x' }])).not.toContain('lazy-ass')
    expect(moderationPrompt('statement', [{ label: 'statement', text: 'x' }])).not.toContain('also anything stronger')
  })
})
