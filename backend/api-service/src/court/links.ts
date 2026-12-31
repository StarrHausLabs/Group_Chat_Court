import type { Context } from 'hono'
import type { HonoEnv } from '../env'

/** Where "Get the app" goes. Fill these in once the app is in the stores. */
export const APP_STORE_URL = ''
export const PLAY_STORE_URL = ''

const BARE_SCHEME = /^[a-z][a-z0-9.+-]*$/i

export function appLink(env: Pick<HonoEnv['Bindings'], 'NEWLY_APP_SCHEME'>, path: string): string {
  const scheme = (env.NEWLY_APP_SCHEME ?? '')
    .split(',')
    .map((s) => s.trim())
    .find((s) => BARE_SCHEME.test(s) && !/^https?$/i.test(s))
  return `${scheme ?? 'expobase'}://${path}`
}

/** A page on the public website. The rules live on /terms/. */
export function siteLink(env: Pick<HonoEnv['Bindings'], 'NEWLY_SITE_HOST'>, path: string): string {
  return `https://${env.NEWLY_SITE_HOST || 'mtnvmolehill.app'}${path}`
}

export function webLink(c: Context<HonoEnv>, path: string): string {
  return `${new URL(c.req.url).origin}${path}`
}

export function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
