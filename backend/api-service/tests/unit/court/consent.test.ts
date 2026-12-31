import { describe, expect, it } from 'vitest'
import type { DB } from '../../../src/db/client'
import { CONSENT_SCOPE, ensureConsent, hasConsent } from '../../../src/court/consent'

/** Holds one agreement, the way the table does for one person. */
function fakeDb(scope: string | null) {
  const state = { scope }
  const db = {
    select: () => ({ from: () => ({ where: async () => (state.scope === null ? [] : [{ scope: state.scope }]) }) }),
    insert: () => ({ values: (v: { provider: string }) => ({ onConflictDoUpdate: async () => void (state.scope = v.provider) }) }),
  }
  return { state, db: db as unknown as DB }
}

describe('AI consent', () => {
  it('is missing until someone agrees', async () => {
    const { db } = fakeDb(null)
    expect(await ensureConsent(db, 'u', {})).toBe(false)
  })

  it('does not count an agreement to the older, narrower notice', async () => {
    const { db } = fakeDb('OpenAI')
    expect(await hasConsent(db, 'u')).toBe(false)
  })

  it('records an agreement sent with the request, replacing an old one', async () => {
    const { db, state } = fakeDb('OpenAI')
    expect(await ensureConsent(db, 'u', { aiConsent: true })).toBe(true)
    expect(state.scope).toBe(CONSENT_SCOPE)
    expect(await ensureConsent(db, 'u', {})).toBe(true)
  })

  it('only takes a real yes', async () => {
    const { db } = fakeDb(null)
    expect(await ensureConsent(db, 'u', { aiConsent: 'true' })).toBe(false)
  })
})
