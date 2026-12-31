import { Hono } from 'hono'
import { and, eq, sql } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import { isSide, loadVisible, present } from '../court/cases'
import { CONSENT_NEEDED, ensureConsent } from '../court/consent'
import { clean, readBody, refused, SEALED } from '../court/http'
import { needsEmail } from '../court/integrity'
import { reviewReport } from '../court/reports'
import { accountHold, refusalBody, screen } from '../court/safety'
import { createDb, type DB } from '../db/client'
import { blocks, cases, statementAgrees, statements } from '../db/schema'
import { authMiddleware } from '../middleware/auth'

export const statementRoutes = new Hono<HonoEnv>()
statementRoutes.use('/court/*', authMiddleware)

const STATEMENT_MAX = 120
/** Two different people reporting a statement hides it for review. */
const REPORTS_TO_HIDE_STATEMENT = 2
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|app|ly|me|gg|tv|xyz)\b)/i
const TAG = /(^|\s)@\w/

/** Who wrote the statement behind a key, without the app ever holding their account id. */
async function authorOf(db: DB, caseID: string, key: string): Promise<{ user_id: string; text: string } | null> {
  const [row] = await db
    .select({ user_id: statements.user_id, text: statements.text })
    .from(statements)
    .where(and(eq(statements.case_id, caseID), sql`md5(${statements.case_id} || ':' || ${statements.user_id}) = ${key}`))
  return row ?? null
}

const NOT_OPEN = {
  CV001: 'Statements are closed on this case.',
  CV002: 'Cast your final vote first, then you can add a statement.',
  CV003: 'You already made a statement on this case.',
  CV004: 'Keep it to 120 characters.',
  '23505': 'You already made a statement on this case.',
}

statementRoutes.post('/court/cases/:id/statements', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  if (row.paused) return c.json({ error: 'paused', message: 'This case is paused while we take a look.' }, 409)
  const hold = await accountHold(db, userId)
  if (hold) return c.json(refusalBody(hold), 403)
  const email = await needsEmail(db, userId)
  if (email) return c.json(email.body, email.status)
  const body = await readBody(c)
  const text = clean(body.text, STATEMENT_MAX + 1).replace(/\s+/g, ' ')
  if (!text) return c.json({ error: 'invalid', message: 'Write your statement first.' }, 400)
  if (text.length > STATEMENT_MAX) return c.json({ error: 'invalid', message: 'Keep it to 120 characters.' }, 400)
  if (LINK.test(text)) return c.json({ error: 'invalid', field: 'statement', message: 'Statements can’t include links.' }, 400)
  if (TAG.test(text)) return c.json({ error: 'invalid', field: 'statement', message: 'Statements can’t tag people.' }, 400)
  if (!(await ensureConsent(db, userId, body))) return c.json(CONSENT_NEEDED, 428)
  const checked = await screen(c, db, userId, { kind: 'statement', caseID: row.id, fields: [{ label: 'statement', text }] })
  if (checked.outcome === 'block') return c.json(refusalBody(checked.refusal!), 400)
  try {
    await db.insert(statements).values({ case_id: row.id, user_id: userId, text })
    // The database posts every new statement visible, so a held one is hidden straight after.
    if (checked.outcome === 'hold') {
      await db.update(statements).set({ hidden: true }).where(and(eq(statements.case_id, row.id), eq(statements.user_id, userId)))
    }
  } catch (err) {
    return refused(c, err, NOT_OPEN)
  }
  return c.json({ case: await present(db, row, userId), held: checked.outcome === 'hold' ? checked.refusal?.message ?? null : null })
})

statementRoutes.delete('/court/cases/:id/statements/mine', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  await db.delete(statementAgrees).where(and(eq(statementAgrees.case_id, row.id), eq(statementAgrees.author_id, userId)))
  await db.delete(statements).where(and(eq(statements.case_id, row.id), eq(statements.user_id, userId)))
  return c.json({ case: await present(db, row, userId) })
})

statementRoutes.post('/court/cases/:id/statements/:key/agree', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const author = await authorOf(db, row.id, c.req.param('key'))
  if (!author) return c.json({ error: 'not_found', message: 'That statement is gone.' }, 404)
  try {
    await db.insert(statementAgrees).values({ case_id: row.id, author_id: author.user_id, user_id: userId }).onConflictDoNothing()
  } catch (err) {
    return refused(c, err, { CV002: 'You can agree once you’ve cast your final vote.', CV004: 'You can’t agree with your own statement.' })
  }
  return c.json({ case: await present(db, row, userId) })
})

statementRoutes.post('/court/cases/:id/statements/:key/report', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const author = await authorOf(db, row.id, c.req.param('key'))
  if (!author) return c.json({ error: 'not_found', message: 'That statement is gone.' }, 404)
  if (author.user_id === userId) return c.json({ error: 'invalid', message: 'You can delete your own statement instead.' }, 400)
  const result = await reviewReport(c, db, {
    reporterID: userId,
    caseID: row.id,
    target: 'statement',
    targetUser: author.user_id,
    kind: 'statement',
    fields: [{ label: 'statement', text: author.text }],
    reason: clean((await readBody(c)).reason, 300) || null,
    hideAt: REPORTS_TO_HIDE_STATEMENT,
    hide: async () => {
      await db.update(statements).set({ hidden: true }).where(and(eq(statements.case_id, row.id), eq(statements.user_id, author.user_id)))
    },
  })
  if (result === 'limited') return c.json({ error: 'limited', message: 'You’ve sent a lot of reports today. Try again tomorrow.' }, 429)
  return c.json({ case: await present(db, row, userId) })
})

statementRoutes.post('/court/cases/:id/statements/:key/block', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row) return c.json(SEALED, 404)
  const author = await authorOf(db, row.id, c.req.param('key'))
  if (!author || author.user_id === userId) return c.json({ error: 'not_found', message: 'That statement is gone.' }, 404)
  await db.insert(blocks).values({ user_id: userId, blocked_id: author.user_id }).onConflictDoNothing()
  return c.json({ case: await present(db, row, userId) })
})

// Either side can turn statements off, or back on, whenever they like.
statementRoutes.post('/court/cases/:id/statements-off', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const userId = c.get('userId')
  const row = await loadVisible(db, c.req.param('id'), userId)
  if (!row || !isSide(row, userId)) return c.json({ error: 'forbidden', message: 'Only the two sides can turn statements off.' }, 403)
  const off = (await readBody(c)).off !== false
  await db.update(cases).set({ statements_off: off }).where(eq(cases.id, row.id))
  const [updated] = await db.select().from(cases).where(eq(cases.id, row.id))
  return c.json({ case: await present(db, updated!, userId) })
})
