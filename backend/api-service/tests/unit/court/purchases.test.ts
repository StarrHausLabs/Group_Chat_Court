import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { SignJWT, exportPKCS8, generateKeyPair } from 'jose'
import { StoreError, appleTransaction, googlePurchase, storeReady } from '../../../src/court/purchases'

const env: Record<string, string> = {
  APPLE_BUNDLE_ID: 'app.court',
  APPLE_IAP_ISSUER_ID: 'issuer',
  APPLE_IAP_KEY_ID: 'key',
  GOOGLE_PLAY_PACKAGE: 'app.court',
  GOOGLE_PLAY_CLIENT_EMAIL: 'svc@test.example',
}
beforeAll(async () => {
  env.APPLE_IAP_PRIVATE_KEY = (await exportPKCS8((await generateKeyPair('ES256', { extractable: true })).privateKey)).replace(/\n/g, '\\n')
  env.GOOGLE_PLAY_PRIVATE_KEY = await exportPKCS8((await generateKeyPair('RS256', { extractable: true })).privateKey)
})
afterEach(() => vi.unstubAllGlobals())

const signed = async (payload: Record<string, unknown>) =>
  ({ signedTransactionInfo: await new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).sign(new Uint8Array(32)) })
const answers = (...list: [number, unknown][]) => {
  const fetch = vi.fn(async (_url: string) => {
    const [status, body] = list.shift()!
    return new Response(JSON.stringify(body), { status })
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}
const bought = { bundleId: 'app.court', productId: 'judge_rude', originalTransactionId: '77' }

it('sells nothing until the store is set up', () => {
  expect(storeReady({}, 'apple')).toBe(false)
  expect(storeReady(env, 'apple')).toBe(true)
  expect(storeReady(env, 'google')).toBe(true)
})

describe('appleTransaction', () => {
  it('falls through to the sandbox', async () => {
    const fetch = answers([404, {}], [200, await signed(bought)])
    expect(await appleTransaction(env, '78')).toEqual({ judge: 'rude', transactionId: '77' })
    expect(String(fetch.mock.calls[1]![0])).toContain('sandbox')
  })
  it.each([
    ['another app', { ...bought, bundleId: 'other.app' }],
    ['another product', { ...bought, productId: 'coins' }],
    ['a refund', { ...bought, revocationDate: 1 }],
  ])('refuses %s', async (_, payload) => {
    answers([200, await signed(payload)])
    expect(await appleTransaction(env, '78')).toBeNull()
  })
  it('never asks about a malformed id', async () => {
    const fetch = answers()
    expect(await appleTransaction(env, '../x')).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('reports an outage instead of a refusal', async () => {
    answers([500, {}])
    await expect(appleTransaction(env, '78')).rejects.toBeInstanceOf(StoreError)
  })
})

describe('googlePurchase', () => {
  it.each([
    [0, { judge: 'sassy', transactionId: 'tok' }],
    [1, null],
    [2, null],
  ])('state %i', async (purchaseState, expected) => {
    answers([200, { access_token: 'a' }], [200, { purchaseState }])
    expect(await googlePurchase(env, 'judge_sassy', 'tok')).toEqual(expected)
  })
})
