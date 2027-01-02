import { describe, expect, it } from 'vitest'
import { countNeeds, detailsLeft, isFirstAsk, isNeed, updatesLeft } from '../../../src/court/info'

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute))

describe('more info', () => {
  it('takes the presets and nothing else', () => {
    expect(isNeed('proof')).toBe(true)
    expect(isNeed('you are awful')).toBe(false)
    expect(isNeed(undefined)).toBe(false)
  })

  it('counts what jurors asked for', () => {
    expect(countNeeds([{ need: 'proof' }, { need: 'proof' }, { need: 'start' }, { need: 'old' }])).toEqual({ start: 1, proof: 2, often: 0, agreed: 0 })
  })

  it('gives each side its own three', () => {
    expect(detailsLeft([{ side: 'a' }, { side: 'a' }, { side: 'b' }], 'a')).toBe(1)
    expect(detailsLeft([{ side: 'a' }, { side: 'a' }, { side: 'a' }, { side: 'a' }], 'a')).toBe(0)
  })

  it('tells the sides once, then again only after they add something', () => {
    expect(isFirstAsk([{ created_at: at(1) }], [])).toBe(true)
    expect(isFirstAsk([{ created_at: at(1) }, { created_at: at(2) }], [])).toBe(false)
    expect(isFirstAsk([{ created_at: at(1) }, { created_at: at(5) }], [{ at: at(3) }])).toBe(true)
  })
})

describe('updates after the verdict', () => {
  it('gives each side its own three', () => {
    expect(updatesLeft([], 'a')).toBe(3)
    expect(updatesLeft([{ side: 'a' }, { side: 'b' }, { side: 'a' }], 'a')).toBe(1)
    expect(updatesLeft([{ side: 'b' }, { side: 'b' }, { side: 'b' }], 'b')).toBe(0)
  })
})
