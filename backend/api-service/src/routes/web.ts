import { Hono, type Context } from 'hono'
import { html, raw } from 'hono/html'
import type { HtmlEscapedString } from 'hono/utils/html'
import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import { sha256Hex } from '../access/code'
import { isShareable, settle, sidesLabel, type CaseRow, type Verdict } from '../court/cases'
import { APP_STORE_URL, PLAY_STORE_URL, appLink, newToken, siteLink } from '../court/links'
import { tellFiler } from '../court/notify'
import { FIRST_NAME_MESSAGE, isFirstName } from '../court/usernames'
import { DISCLAIMER, NICKNAME_MAX, REBUTTAL_MAX, REBUTTAL_MS, hasContactInfo, isClosed, teaser, type Ruling } from '../court/rules'
import { createDb, type DB } from '../db/client'
import { AI_PROVIDER } from '../court/rules'
import { alertOwner, pauseCase, screen, turnsSerious } from '../court/safety'
import { cases, removalRequests, summonses } from '../db/schema'
import type { HonoEnv } from '../env'

// Pages for people without the app: a shared case, a jury invite, and the summons the other side answers.
export const webRoutes = new Hono<HonoEnv>()

type Html = HtmlEscapedString | Promise<HtmlEscapedString>

const STYLE = `
:root{--bg:#f8efa8;--ink:#1c2550;--paper:#fff9d6;--muted:#5d6288;--line:#d9cd7c;--red:#c8302a;--gold:#d9b84a;--gold-ink:#1c2550;--gray:#dddcd6;--gray-ink:#50535f}
@media(prefers-color-scheme:dark){:root{--bg:#141a2e;--ink:#f3e9a0;--paper:#1d2540;--muted:#a3a8c6;--line:#2f3a60;--red:#f0574f;--gray:#3b3f4b;--gray-ink:#d3d5dc}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
main{max-width:560px;margin:0 auto;padding:32px 20px 48px;display:grid;gap:20px}
h1{font:600 30px/1.25 Georgia,serif;margin:0;overflow-wrap:anywhere}h2{font:600 19px/1.3 Georgia,serif;margin:0}p{margin:0;overflow-wrap:anywhere;white-space:pre-line}
.mono{font:12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.1em;color:var(--muted)}.red{color:var(--red);font-weight:700}.muted{color:var(--muted);font-size:14px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:16px;display:grid;gap:12px}
.two{display:grid;gap:12px}@media(min-width:520px){.two{grid-template-columns:1fr 1fr}}
.tag{display:inline-flex;gap:6px;align-items:center;border-radius:8px;padding:3px 10px;font-size:13px;font-weight:600;background:var(--gray);color:var(--gray-ink);justify-self:start}
.tag.both{background:var(--gold);color:var(--gold-ink)}
.stamp{justify-self:center;border:4px solid;border-radius:8px;padding:6px 18px;font-size:26px;font-weight:900;letter-spacing:.1em;transform:rotate(-5deg);color:var(--red);text-align:center}
.check{font-weight:400}.check a{color:inherit}form{display:grid;gap:12px;margin:0}label{display:grid;gap:6px;font-weight:600}input,textarea{font:inherit;font-weight:400;width:100%;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px}
input[type=checkbox]{width:auto;margin-right:6px}textarea{min-height:120px;resize:vertical}button,.btn{font:600 16px system-ui,sans-serif;border:0;border-radius:999px;padding:13px 20px;background:var(--ink);color:var(--paper);text-align:center;text-decoration:none;cursor:pointer;display:block;width:100%}
.quiet{background:transparent;color:var(--ink);border:1px solid var(--ink)}.err{color:var(--red);font-weight:600}summary{cursor:pointer;color:var(--muted);font-size:14px}details form{margin-top:12px}`

const COUNTDOWN = `for(const e of document.querySelectorAll('[data-until]')){const t=()=>{const s=Math.max(0,Math.floor((Date.parse(e.dataset.until)-Date.now())/1000));e.textContent=s?Math.floor(s/3600)+'h '+Math.floor(s%3600/60)+'m '+s%60+'s left':'Time is up'};t();setInterval(t,1000)}`

const SCALES = raw(
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16M8 20h8M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/></svg>',
)

function page(c: Context<HonoEnv>, title: string, body: Html, options: { status?: 200 | 400 | 404 | 409 | 410; description?: string } = {}) {
  const nonce = newToken()
  // Links hold private tokens and cases can be removed at any time: never cached, never passed on.
  c.header('Cache-Control', 'no-store')
  c.header('Referrer-Policy', 'no-referrer')
  c.header('X-Robots-Tag', 'noindex')
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Content-Security-Policy', `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`)
  return c.html(
    html`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta property="og:site_name" content="Mountain v. Molehill"><meta property="og:title" content="${title}"><meta property="og:type" content="website">
${options.description ? html`<meta name="description" content="${options.description}"><meta property="og:description" content="${options.description}">` : ''}
<style nonce="${nonce}">${raw(STYLE)}</style></head>
<body><main><div class="mono red">MOUNTAIN V. MOLEHILL</div>${body}</main><script nonce="${nonce}">${raw(COUNTDOWN)}</script></body></html>`,
    options.status ?? 200,
  )
}

const gone = (c: Context<HonoEnv>, title: string, text: string, status: 404 | 409 | 410 = 404) =>
  page(c, title, html`<h1>${title}</h1><div class="card"><p>${text}</p></div>`, { status })

const removed = (c: Context<HonoEnv>) => gone(c, 'This case isn’t available', 'It may have been removed, made private, or the link is wrong.')

function getApp(c: Context<HonoEnv>, path: string, open: string): Html {
  const stores = [
    { url: APP_STORE_URL, label: 'Get the app for iPhone' },
    { url: PLAY_STORE_URL, label: 'Get the app for Android' },
  ].filter((s) => s.url)
  return html`<a class="btn" href="${appLink(c.env, path)}">${open}</a>
${
  stores.length
    ? stores.map((s) => html`<a class="btn quiet" href="${s.url}">${s.label}</a>`)
    : html`<a class="btn quiet" href="${c.env.NEWLY_SITE_HOST ? `https://${c.env.NEWLY_SITE_HOST}` : appLink(c.env, path)}">Get the app</a>`
}`
}

function sidesTag(row: CaseRow): Html | '' {
  const sides = sidesLabel(row)
  if (sides === 'both') return html`<span class="tag both" role="img" aria-label="Both sides submitted.">${SCALES}Both Sides In</span>`
  return sides === 'one' ? html`<span class="tag">One Side Only</span>` : ''
}

const STAMP: Record<Ruling, string> = { side_a: 'GUILTY', side_b: 'GUILTY', both: 'BOTH GUILTY', no_one: 'CASE DISMISSED', hung: 'HUNG JURY' }

function finding(row: CaseRow): string {
  return {
    side_a: `${row.author_name} is guilty.`,
    side_b: `${row.defendant_name} is guilty.`,
    both: `${row.author_name} and ${row.defendant_name} are both guilty.`,
    no_one: 'No one is guilty. It was a misunderstanding.',
    hung: 'The jury couldn’t decide, so there’s no sentence.',
  }[row.ruling as Ruling]
}

function outcome(row: CaseRow): Html {
  const verdict = row.verdict as Verdict | null
  const hung = row.ruling === 'hung'
  return html`<div class="card"><div class="mono">${hung ? 'THE JURY COULDN’T AGREE' : 'THE JURY HAS SPOKEN'}</div><div class="stamp">${STAMP[row.ruling as Ruling]}</div><p>${finding(row)}</p>
${verdict ? html`<div class="mono">${row.ruling === 'no_one' ? 'THE JUDGE’S PEACE ORDER' : 'THE JUDGE’S SENTENCE'}</div><p>${verdict.sentence}</p>` : hung ? '' : html`<div class="mono">THE JUDGE’S SENTENCE</div><p>The judge is still writing the sentence.</p>`}<p class="muted">${hung ? '' : 'The jury decides the verdict. Sentences are written by AI. '}${DISCLAIMER}</p></div>`
}

const stories = (row: CaseRow): Html => html`<div class="two">
<div class="card"><h2>${row.author_name}</h2><p>${row.story}</p>${row.rebuttal_a ? html`<div class="mono">REBUTTAL</div><p>${row.rebuttal_a}</p>` : ''}</div>
<div class="card"><h2>${row.defendant_name}</h2><p>${row.defense ?? 'They haven’t told their side.'}</p>${row.rebuttal_b ? html`<div class="mono">REBUTTAL</div><p>${row.rebuttal_b}</p>` : ''}</div></div>`

async function field(c: Context<HonoEnv>, names: string[]): Promise<Record<string, string>> {
  const body = await c.req.parseBody().catch(() => ({}) as Record<string, unknown>)
  return Object.fromEntries(names.map((n) => [n, typeof body[n] === 'string' ? (body[n] as string).trim() : '']))
}

async function sharedCase(db: DB, id: string): Promise<CaseRow | null> {
  await settle(db)
  const [row] = await db.select().from(cases).where(eq(cases.id, id))
  return row && isShareable(row) ? row : null
}

webRoutes.get('/c/:id', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const row = await sharedCase(db, c.req.param('id'))
  if (!row) return removed(c)
  const line = teaser(row.story)
  return page(
    c,
    row.title,
    html`${sidesTag(row)}<h1>${row.title}</h1><p>${line}</p><p class="muted">${row.author_name} vs. ${row.defendant_name}</p>
${
  row.ruling
    ? outcome(row)
    : html`<div class="card"><h2>You’re on the jury.</h2><p class="red" data-until="${row.closes_at?.toISOString() ?? ''}">Voting is open</p><p>Read both sides and cast your vote in the app.</p></div>`
}
${getApp(c, `case/${row.id}`, row.ruling ? 'See the case in the app' : 'Vote in the app')}
${
  row.daily_day === null
    ? html`<details><summary>This case is about me. Ask to remove it.</summary>
<form method="post" action="/c/${row.id}/removal"><label>What should we know?<textarea name="reason" required minlength="5" maxlength="500"></textarea></label><button class="quiet">Send request</button></form></details>`
    : ''
}`,
    { description: row.ruling ? finding(row) : `${line} You’re on the jury.` },
  )
})

webRoutes.post('/c/:id/removal', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const row = await sharedCase(db, c.req.param('id'))
  if (!row || row.daily_day !== null) return removed(c)
  const { reason = '' } = await field(c, ['reason'])
  if (reason.length < 5) return page(c, 'Tell us a little more', html`<h1>Tell us a little more</h1><p>Go back and say briefly why this case is about you.</p>`, { status: 400 })
  // No account is needed to ask, so the queue for one case is kept short enough to read.
  const [waiting] = await db.select({ n: sql<number>`count(*)::int` }).from(removalRequests).where(eq(removalRequests.case_id, row.id))
  if ((waiting?.n ?? 0) < 20) {
    await db.insert(removalRequests).values({ id: crypto.randomUUID(), case_id: row.id, reason: reason.slice(0, 500) })
    await alertOwner(c.env, `Removal request: ${row.title}`, `Someone who says a public case is about them asked for it to be removed.\n\nCase: ${row.title} (${row.id})\nTheir reason: ${reason.slice(0, 500)}\n\nOpen Moderation in the app to review it.`)
  }
  return page(c, 'Request sent', html`<h1>Request sent</h1><div class="card"><p>The court will review this case. If it’s removed, every link to it stops working.</p></div>`)
})

webRoutes.get('/j/:code', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const code = c.req.param('code').toUpperCase().slice(0, 12)
  const [row] = await db
    .select({ id: cases.id })
    .from(cases)
    .where(and(eq(cases.code, code), isNotNull(cases.opened_at), isNull(cases.daily_day)))
  if (!row) return removed(c)
  return page(
    c,
    'You’re called for jury duty',
    html`<h1>You’re called for jury duty</h1><div class="card"><p>Someone wants you on their jury. The case opens in the app.</p><div class="mono">CASE CODE ${code}</div></div>${getApp(c, `join/${code}`, 'Take my seat in the app')}`,
    { description: 'Someone wants you on their jury.' },
  )
})

async function findSummons(db: DB, token: string) {
  const [found] = await db.select().from(summonses).innerJoin(cases, eq(cases.id, summonses.case_id)).where(eq(summonses.token, token))
  return found ? { summons: found.summonses, row: found.cases } : null
}

type Answer = { name: string; story: string; evidence: string }

async function summonsPage(c: Context<HonoEnv>, db: DB, token: string, answer?: Answer, error?: string) {
  const found = await findSummons(db, token)
  if (!found) return gone(c, 'This summons isn’t valid', 'The case may have been cancelled, or the link is wrong.')
  const { summons, row } = found
  if (summons.status === 'answered') return gone(c, 'This summons was already used', 'Each summons works once. If you answered it, use the private link you were given then.', 410)
  if (summons.status === 'declined') return gone(c, 'This summons was declined', 'There’s nothing more to do.', 410)
  if (isClosed(summons.expires_at)) return gone(c, 'This summons ran out', 'The 48 hours to answer are over.', 410)
  const visibility = row.private_lock
    ? 'This case will stay private. Only invited people can see it.'
    : row.is_public
      ? 'This case will be public. Anyone can read it and vote.'
      : 'This case is private. Only invited people can see it.'
  return page(
    c,
    'You’ve been summoned',
    html`<h1>You’ve been summoned</h1>
<div class="card"><div class="mono">THE CASE</div><h2>${row.title}</h2><p>Filed by <strong>${row.author_name}</strong></p><p>${visibility}</p>
<p class="red" data-until="${summons.expires_at.toISOString()}">Answer within 48 hours</p></div>
<p class="muted">${row.author_name}’s story is sealed. You’ll both see each other’s side once yours is in, and then neither can be changed.</p>
${error ? html`<p class="err" role="alert">${error}</p>` : ''}
<form method="post" action="/s/${token}" class="card"><h2>Tell your side</h2>
<label>A made-up name for you (not your real one)<input name="name" required maxlength="${NICKNAME_MAX}" value="${answer?.name ?? ''}" autocomplete="off"></label>
<label>What happened?<textarea name="story" required minlength="20" maxlength="2000">${answer?.story ?? ''}</textarea></label>
<label>Evidence (optional)<textarea name="evidence" maxlength="1200" placeholder="Quote a message, a receipt, a promise…">${answer?.evidence ?? ''}</textarea></label>
<p class="muted">Keep it petty. Nothing serious, private or intimate. Leave out real full names, phone numbers, addresses and workplaces.</p>
<p class="muted">No harassment, threats, hate or sexual content, and nothing about a child. Breaking the rules gets a case hidden or removed.</p>
<label class="check"><span><input type="checkbox" name="rules" value="yes" required>I’m 18 or older, and I agree to the <a href="${siteLink(c.env, '/terms/')}" target="_blank" rel="noopener">rules and terms of use</a>. I’ve read the <a href="${siteLink(c.env, '/privacy/')}" target="_blank" rel="noopener">privacy policy</a>.</span></label>
<label class="check"><span><input type="checkbox" name="consent" value="yes" required>I agree that the name I choose and everything I write about this case are sent to ${AI_PROVIDER}, an AI service, to check them against the rules and to write the judge’s sentence. They aren’t used to train its models.</span></label><button>Respond</button></form>
${
  row.private_lock
    ? ''
    : html`<form method="post" action="/s/${token}/private" class="card"><h2>Keep this private</h2><p class="muted">The case can never be made public. You can still respond after.</p><button class="quiet">Keep this private</button></form>`
}
<form method="post" action="/s/${token}/decline" class="card"><h2>Decline</h2><p class="muted">You won’t tell your side. ${row.author_name} can cancel, or go on with a case marked “One Side Only.”</p><button class="quiet">Decline</button></form>
<p class="muted">${DISCLAIMER}</p>`,
    { status: error ? 400 : 200, description: `${row.author_name} filed a case and wants your side of it.` },
  )
}

webRoutes.get('/s/:token', (c) => summonsPage(c, createDb(c.env.DATABASE_URL), c.req.param('token')))

const REFUSED = new Set(['CV001', 'CV003'])
/** The summons ran out or was used while the page was open: its page says which. */
async function onSummons(c: Context<HonoEnv>, db: DB, token: string, call: ReturnType<typeof sql>): Promise<string | null> {
  try {
    const [done] = await db.select({ id: sql<string>`${call}` }).from(sql`(select 1) as t`)
    return done?.id ?? null
  } catch (err) {
    if (REFUSED.has(String((err as { code?: unknown }).code))) return null
    throw err
  }
}

webRoutes.post('/s/:token', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const token = c.req.param('token')
  const form = await field(c, ['name', 'story', 'evidence', 'rules', 'consent'])
  const answer: Answer = { name: form.name!.slice(0, NICKNAME_MAX), story: form.story!.slice(0, 2000), evidence: form.evidence!.slice(0, 1200) }
  const found = await findSummons(db, token)
  if (!found) return summonsPage(c, db, token)
  const problem = !answer.name
    ? 'Choose a made-up name.'
    : isFirstName(answer.name)
      ? FIRST_NAME_MESSAGE
    : answer.name.toLowerCase() === found.row.author_name.toLowerCase()
      ? 'The other side already uses that name. Choose another.'
      : answer.story.length < 20
        ? 'Tell your side in at least 20 characters.'
        : found.row.is_public && hasContactInfo(answer.name, answer.story, answer.evidence)
          ? 'Public cases can’t include emails, phone numbers or addresses. Take them out and try again.'
          : form.rules !== 'yes'
            ? 'Tick the box to say you’re 18 or older and agree to the rules and terms of use.'
            : form.consent !== 'yes'
              ? `Tick the box to agree that what you write is sent to ${AI_PROVIDER}.`
              : null
  if (problem) return summonsPage(c, db, token, answer, problem)
  // No account here, so the summons itself stands in for the person answering.
  const answerer = found.row.defendant_id ?? `summons-${found.summons.case_id}`
  const checked = await screen(c, db, answerer, {
    kind: 'defense',
    caseID: found.row.id,
    fields: [
      { label: 'your nickname', text: answer.name },
      { label: 'your side', text: answer.story },
      { label: 'evidence', text: answer.evidence },
    ],
  })
  if (checked.outcome === 'block') {
    if (turnsSerious(checked.check)) await pauseCase(c, db, found.row.id, `Summons answer: ${checked.check.reason}`, true)
    const r = checked.refusal!
    return summonsPage(c, db, token, answer, r.support ? `${r.message} If you need to talk to someone now, call or text 988 (US), or find a helpline at findahelpline.com.` : r.message)
  }
  const key = newToken()
  const id = await onSummons(c, db, token, sql`api.answer_summons(${token}, ${answer.name}, ${answer.story}, ${answer.evidence || null}, ${await sha256Hex(key)})`)
  if (!id) return summonsPage(c, db, token)
  if (checked.outcome === 'hold') await pauseCase(c, db, id, `Summons answer held: ${checked.check.reason}`)
  await tellFiler(c, db, id, 'answered')
  return c.redirect(`/side/${key}`, 303)
})

webRoutes.post('/s/:token/decline', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const token = c.req.param('token')
  const id = await onSummons(c, db, token, sql`api.decline_summons(${token})`)
  if (id) await tellFiler(c, db, id, 'declined')
  return c.redirect(`/s/${token}`, 303)
})

webRoutes.post('/s/:token/private', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const token = c.req.param('token')
  const id = await onSummons(c, db, token, sql`api.keep_private(${token})`)
  if (id) await tellFiler(c, db, id, 'private')
  return c.redirect(`/s/${token}`, 303)
})

async function sideCase(db: DB, key: string): Promise<CaseRow | null> {
  await settle(db)
  const [found] = await db.select().from(summonses).innerJoin(cases, eq(cases.id, summonses.case_id)).where(eq(summonses.side_key_hash, await sha256Hex(key)))
  return found?.cases ?? null
}

async function sidePage(c: Context<HonoEnv>, db: DB, key: string, error?: string) {
  const row = await sideCase(db, key)
  if (!row) return removed(c)
  const canRebut = !row.ruling && !isClosed(row.closes_at) && !row.rebuttal_b && row.opened_at !== null && row.opened_at.getTime() + REBUTTAL_MS > Date.now()
  return page(
    c,
    row.title,
    html`${sidesTag(row)}<h1>${row.title}</h1>
<div class="card"><h2>Your private link</h2><p>Save this page: it’s the only way back to your side. Don’t share it.</p></div>
${row.ruling ? outcome(row) : html`<p class="red">${row.closes_at ? html`Voting is open · <span data-until="${row.closes_at.toISOString()}"></span>` : 'Voting is open.'}</p>`}
${row.hidden ? html`<p class="muted">This case is hidden while the court reviews it.</p>` : ''}
${stories(row)}${error ? html`<p class="err" role="alert">${error}</p>` : ''}
${
  canRebut
    ? html`<form method="post" action="/side/${key}/rebuttal" class="card"><h2>Your one rebuttal</h2><label>Up to ${REBUTTAL_MAX} characters<textarea name="text" required maxlength="${REBUTTAL_MAX}"></textarea></label><p class="muted">The <a href="${siteLink(c.env, '/terms/')}" target="_blank" rel="noopener">rules and terms</a> you agreed to cover this too, and ${AI_PROVIDER} checks it before it posts.</p><button>Send rebuttal</button></form>`
    : ''
}
${getApp(c, `claim/${key}`, 'Follow it in the app')}
${
  row.is_public && !row.hidden
    ? html`<details><summary>Ask to remove this case</summary><form method="post" action="/side/${key}/removal"><label>What should we know?<textarea name="reason" required minlength="5" maxlength="500"></textarea></label><button class="quiet">Hide it and ask for removal</button></form></details>`
    : ''
}
<p class="muted">${DISCLAIMER}</p>`,
    { status: error ? 400 : 200 },
  )
}

webRoutes.get('/side/:key', (c) => sidePage(c, createDb(c.env.DATABASE_URL), c.req.param('key')))

webRoutes.post('/side/:key/rebuttal', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const key = c.req.param('key')
  const row = await sideCase(db, key)
  if (!row) return removed(c)
  const { text = '' } = await field(c, ['text'])
  if (!text) return sidePage(c, db, key, 'Write your rebuttal first.')
  if (row.is_public && hasContactInfo(text)) return sidePage(c, db, key, 'Public cases can’t include emails, phone numbers or addresses.')
  const checked = await screen(c, db, row.defendant_id ?? `side-${row.id}`, { kind: 'rebuttal', caseID: row.id, fields: [{ label: 'your rebuttal', text }] })
  if (checked.outcome === 'block') {
    if (turnsSerious(checked.check)) await pauseCase(c, db, row.id, `Rebuttal: ${checked.check.reason}`, true)
    return sidePage(c, db, key, checked.refusal!.message)
  }
  try {
    await db.update(cases).set({ rebuttal_b: text.slice(0, REBUTTAL_MAX) }).where(eq(cases.id, row.id))
  } catch (err) {
    if (!REFUSED.has(String((err as { code?: unknown }).code))) throw err
    return sidePage(c, db, key, 'Rebuttals have closed.')
  }
  if (checked.outcome === 'hold') await pauseCase(c, db, row.id, `Rebuttal held: ${checked.check.reason}`)
  return c.redirect(`/side/${key}`, 303)
})

webRoutes.post('/side/:key/removal', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const key = c.req.param('key')
  const row = await sideCase(db, key)
  if (!row) return removed(c)
  const { reason = '' } = await field(c, ['reason'])
  if (reason.length < 5) return sidePage(c, db, key, 'Say briefly why it should be removed.')
  await db.insert(removalRequests).values({ id: crypto.randomUUID(), case_id: row.id, reason: reason.slice(0, 500) })
  await db.update(cases).set({ hidden: true }).where(eq(cases.id, row.id))
  await alertOwner(c.env, `Removal request: ${row.title}`, `The other side of a case asked for it to be removed. It's hidden until you decide.\n\nCase: ${row.title} (${row.id})\nTheir reason: ${reason.slice(0, 500)}\n\nOpen Moderation in the app to review it.`)
  return c.redirect(`/side/${key}`, 303)
})
