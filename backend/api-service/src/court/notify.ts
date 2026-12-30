import { eq } from 'drizzle-orm'
import type { Context } from 'hono'
import type { DB } from '../db/client'
import { cases, summonses } from '../db/schema'
import type { HonoEnv } from '../env'
import { NewlyEmailError, sendEmail } from '../platform/email'
import { pushFiler } from './push'

const NEWS = {
  answered: { subject: 'The other side has answered', text: 'Both stories are in and voting is open. See what they said in the app.' },
  declined: { subject: 'Your summons was declined', text: 'You can cancel the case or continue with one side in the app.' },
  private: { subject: 'The other side asked to keep it private', text: 'Your case can’t be made public. They can still answer until the summons runs out.' },
}

/** Emails and notifies the filer. The app shows the same news on its own, so a failed email loses nothing. */
export async function tellFiler(c: Context<HonoEnv>, db: DB, caseId: string, news: keyof typeof NEWS): Promise<void> {
  await pushFiler(c, db, caseId, news)
  const [row] = await db
    .select({ email: summonses.notify_email, title: cases.title })
    .from(summonses)
    .innerJoin(cases, eq(cases.id, summonses.case_id))
    .where(eq(summonses.case_id, caseId))
  if (!row?.email) return
  const { subject, text } = NEWS[news]
  try {
    await sendEmail(c.env, { to: row.email, subject: `${subject} · Mountain v. Molehill`, text: `“${row.title}”\n\n${text}` })
  } catch (err) {
    if (!(err instanceof NewlyEmailError)) throw err
    console.warn('summons email not sent', err.code)
  }
}
