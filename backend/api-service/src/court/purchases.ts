import { SignJWT, decodeJwt, importPKCS8 } from 'jose'
import type { Bindings } from '../env'
import { judgeForProduct, type PaidJudge } from './judges'

export type Store = 'apple' | 'google'

/** What the store itself says was bought. Nothing the phone claims is trusted. */
export interface Purchase {
  judge: PaidJudge
  transactionId: string
}

type StoreEnv = Partial<Bindings>

export function storeReady(env: StoreEnv, store: Store): boolean {
  return store === 'apple'
    ? Boolean(env.APPLE_BUNDLE_ID && env.APPLE_IAP_ISSUER_ID && env.APPLE_IAP_KEY_ID && env.APPLE_IAP_PRIVATE_KEY)
    : Boolean(env.GOOGLE_PLAY_PACKAGE && env.GOOGLE_PLAY_CLIENT_EMAIL && env.GOOGLE_PLAY_PRIVATE_KEY)
}

// Secrets pasted into a settings form often arrive with their newlines written out.
const pem = (key: string) => key.replace(/\\n/g, '\n')

const APPLE_HOSTS = ['https://api.storekit.itunes.apple.com', 'https://api.storekit-sandbox.itunes.apple.com']

/** A product the store confirms this app sold, whatever it is. */
export interface StoreSale {
  productId: string
  transactionId: string
}

export async function appleTransaction(env: StoreEnv, transactionId: string): Promise<Purchase | null> {
  const sale = await appleSale(env, transactionId)
  const judge = sale ? judgeForProduct(sale.productId) : null
  return sale && judge ? { judge, transactionId: sale.transactionId } : null
}

export async function googlePurchase(env: StoreEnv, productId: string, purchaseToken: string): Promise<Purchase | null> {
  const judge = judgeForProduct(productId)
  if (!judge) return null
  const sale = await googleSale(env, productId, purchaseToken)
  return sale ? { judge, transactionId: sale.transactionId } : null
}

export async function appleSale(env: StoreEnv, transactionId: string): Promise<StoreSale | null> {
  if (!/^\d{1,40}$/.test(transactionId)) return null
  const token = await new SignJWT({ bid: env.APPLE_BUNDLE_ID })
    .setProtectedHeader({ alg: 'ES256', kid: env.APPLE_IAP_KEY_ID!, typ: 'JWT' })
    .setIssuer(env.APPLE_IAP_ISSUER_ID!)
    .setAudience('appstoreconnect-v1')
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(await importPKCS8(pem(env.APPLE_IAP_PRIVATE_KEY!), 'ES256'))
  // App review and TestFlight buy in the sandbox, which production doesn't know about.
  for (const host of APPLE_HOSTS) {
    const res = await fetch(`${host}/inApps/v1/transactions/${transactionId}`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) {
      if (res.status >= 500 || res.status === 429) throw new StoreError(res.status)
      continue
    }
    const { signedTransactionInfo } = (await res.json()) as { signedTransactionInfo: string }
    // Read straight from Apple over TLS, so the signature adds nothing here.
    const info = decodeJwt(signedTransactionInfo) as { bundleId?: string; productId?: string; originalTransactionId?: string; revocationDate?: number }
    if (info.bundleId !== env.APPLE_BUNDLE_ID || !info.productId || info.revocationDate || !info.originalTransactionId) return null
    return { productId: info.productId, transactionId: info.originalTransactionId }
  }
  return null
}

export async function googleSale(env: StoreEnv, productId: string, purchaseToken: string): Promise<StoreSale | null> {
  if (!productId || !purchaseToken) return null
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/androidpublisher' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(env.GOOGLE_PLAY_CLIENT_EMAIL!)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(await importPKCS8(pem(env.GOOGLE_PLAY_PRIVATE_KEY!), 'RS256'))
  const auth = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  })
  if (!auth.ok) throw new StoreError(auth.status)
  const { access_token } = (await auth.json()) as { access_token: string }
  const path = [env.GOOGLE_PLAY_PACKAGE!, 'purchases', 'products', productId, 'tokens', purchaseToken].map(encodeURIComponent).join('/')
  const res = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${path}`, {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  if (res.status === 400 || res.status === 404 || res.status === 410) return null
  if (!res.ok) throw new StoreError(res.status)
  const info = (await res.json()) as { purchaseState?: number }
  // 0 is bought; 1 is refunded and 2 is still pending.
  return info.purchaseState === 0 ? { productId, transactionId: purchaseToken } : null
}

export class StoreError extends Error {
  constructor(readonly status: number) {
    super(`store answered ${status}`)
  }
}
