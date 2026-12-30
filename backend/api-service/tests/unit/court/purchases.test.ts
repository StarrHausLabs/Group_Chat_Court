import { afterEach, describe, expect, it, vi } from 'vitest'
import { StoreError, judgesFrom, unlocked } from '../../../src/court/purchases'
import { PAID_JUDGES } from '../../../src/court/judges'

afterEach(() => vi.unstubAllGlobals())
const answers = (status: number, entitlements: Record<string, { expires_date: string | null }> = {}) => {
  const fetch = vi.fn(async (_url: string) => new Response(JSON.stringify({ subscriber: { entitlements } }), { status }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

describe('unlocked', () => {
  it('counts lifetime and running purchases, not lapsed ones', async () => {
    answers(200, {
      judge_rude: { expires_date: null },
      ad_free: { expires_date: new Date(Date.now() + 1000_000).toISOString() },
      judge_mom: { expires_date: '2020-01-01T00:00:00Z' },
    })
    expect([...(await unlocked('u1'))].sort()).toEqual(['ad_free', 'judge_rude'])
  })
  it('escapes the account id', async () => {
    const fetch = answers(200)
    await unlocked('../x')
    expect(String(fetch.mock.calls[0]![0])).toMatch(/subscribers\/\.\.%2Fx$/)
  })
  it('reports an outage instead of a refusal', async () => {
    answers(500)
    await expect(unlocked('u1')).rejects.toBeInstanceOf(StoreError)
  })
})

describe('judgesFrom', () => {
  it('gives the one judge that was bought', () => expect(judgesFrom(new Set(['judge_rude']))).toEqual(['rude']))
  it('gives every judge with All Access', () => expect(judgesFrom(new Set(['all_access']))).toEqual([...PAID_JUDGES]))
  it('gives nothing for Ad-Free or a theme', () => expect(judgesFrom(new Set(['ad_free', 'theme_soft']))).toEqual([]))
  it('keeps judges bought before the move', () => expect(judgesFrom(new Set(), ['mom'])).toEqual(['mom']))
})
