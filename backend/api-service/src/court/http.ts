import type { Context } from 'hono'
import type { HonoEnv } from '../env'

export function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export async function readBody(c: Context<HonoEnv>): Promise<Record<string, unknown>> {
  return (await c.req.json().catch(() => ({}))) as Record<string, unknown>
}

/** Turns a rule the database refused into an answer for the person. Anything else is a real error. */
export function refused(c: Context<HonoEnv>, err: unknown, messages: Record<string, string>) {
  const code = String((err as { code?: unknown } | null)?.code ?? '')
  const message = messages[code]
  if (!message) throw err
  return c.json({ error: 'refused', message }, code === 'CV002' ? 403 : 409)
}

export const SEALED = { error: 'not_found', message: 'This case is sealed or has been removed.' }
