import { sql } from 'drizzle-orm';
import { pgSchema, text, integer, timestamp, jsonb, index, uniqueIndex, primaryKey, boolean } from 'drizzle-orm/pg-core';

// api-service tables live in their own Postgres schema so the auth-service
// (which shares the tenant Neon DB) can migrate without touching api
// tables / sequences, and vice versa. The Worker connects
// with the default search_path; queries against these tables use the
// schema-qualified names emitted by drizzle.
export const apiSchema = pgSchema('api');

export const newlyMeta = apiSchema.table(
  '_newly_meta',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    project_id: text('project_id').notNull(),
    env: text('env').notNull(),
    template_version: text('template_version').notNull(),
  },
  (table) => ({
    projectIdIdx: index('_newly_meta_project_id_idx').on(table.project_id),
  }),
);

export type NewlyMetaRow = typeof newlyMeta.$inferSelect;
export type NewlyMetaInsert = typeof newlyMeta.$inferInsert;

export const kvEntries = apiSchema.table(
  'kv_entries',
  {
    key: text('key').primaryKey(),
    value: jsonb('value'),
    expires_at: timestamp('expires_at', { withTimezone: true }),
  },
  (table) => ({
    expiresAtIdx: index('kv_entries_expires_at_idx').on(table.expires_at),
  }),
);

export type KvEntriesRow = typeof kvEntries.$inferSelect;
export type KvEntriesInsert = typeof kvEntries.$inferInsert;

// App access (src/access): who may see the app's private areas. Roles are free-form
// strings the app picks; 'admin' is the one that manages access.
export const appMembers = apiSchema.table('app_members', {
  user_id: text('user_id').primaryKey(),
  role: text('role').notNull(),
  added_by: text('added_by'),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const appInvites = apiSchema.table('app_invites', {
  id: text('id').primaryKey(),
  token_hash: text('token_hash').notNull().unique(),
  role: text('role').notNull(),
  // Null when Newly sent it (an admin invite the owner asked for).
  created_by: text('created_by'),
  // Who it was emailed to. An admin invite only works for an account with this address, confirmed.
  email: text('email'),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  max_uses: integer('max_uses').notNull().default(1),
  uses: integer('uses').notNull().default(0),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const appJoinRequests = apiSchema.table('app_join_requests', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull().unique(),
  note: text('note'),
  status: text('status', { enum: ['pending', 'approved', 'declined'] }).notNull().default('pending'),
  role: text('role'),
  decided_by: text('decided_by'),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  decided_at: timestamp('decided_at', { withTimezone: true }),
});

// Nonces of the platform's signed requests: the primary key makes each request single-use.
export const appPlatformNonces = apiSchema.table('app_platform_nonces', {
  nonce: text('nonce').primaryKey(),
  used_at: timestamp('used_at', { withTimezone: true }).notNull().defaultNow(),
});

// Mountain v. Molehill
export const cases = apiSchema.table(
  'cases',
  {
    id: text('id').primaryKey(),
    code: text('code').notNull().unique(),
    author_id: text('author_id'),
    author_name: text('author_name').notNull(),
    anonymous: integer('anonymous').notNull().default(0),
    title: text('title').notNull(),
    category: text('category').notNull(),
    story: text('story').notNull(),
    defendant_name: text('defendant_name').notNull(),
    defendant_id: text('defendant_id'),
    defense: text('defense'),
    evidence: jsonb('evidence').notNull().default([]),
    verdict: jsonb('verdict'),
    appeals: integer('appeals').notNull().default(0),
    daily_day: integer('daily_day'),
    // Open to strangers: listed in Hot Cases and anyone signed in can vote.
    is_public: boolean('is_public').notNull().default(false),
    // Reported by enough people: only the parties and invited jurors still see it.
    hidden: boolean('hidden').notNull().default(false),
    // 'both' waits for a summons before voting opens; 'one' opens at once. 'legacy' cases predate
    // summonses, and the other side can still answer them with the case code.
    mode: text('mode').notNull().default('legacy'),
    judge: text('judge').notNull().default('main'),
    // Null while a summons is out. The case isn't listed and nobody can vote.
    opened_at: timestamp('opened_at', { withTimezone: true }),
    voting_hours: integer('voting_hours'),
    // Set only by api.answer_summons, when the second story comes in.
    both_in_at: timestamp('both_in_at', { withTimezone: true }),
    // The other side asked to keep it private: is_public can never be true again.
    private_lock: boolean('private_lock').notNull().default(false),
    // What the jury decided, counted by api.case_outcome. The API can't write anything else here.
    ruling: text('ruling'),
    // When the current guilty sentence was handed down: jurors have 24 hours to rate it.
    sentenced_at: timestamp('sentenced_at', { withTimezone: true }),
    rebuttal_a: text('rebuttal_a'),
    rebuttal_b: text('rebuttal_b'),
    // News for the filer about their summons, cleared when they open the case.
    author_notice: text('author_notice'),
    // Voting ends here and the verdict waits for it. Null means no deadline.
    closes_at: timestamp('closes_at', { withTimezone: true }),
    // Either side turned Juror Statements off.
    statements_off: boolean('statements_off').notNull().default(false),
    // Held for the owner's review: hidden from everyone but the two sides, no voting, sharing or sentencing.
    paused: boolean('paused').notNull().default(false),
    // Private cases: a verdict card can be made only once both sides say yes.
    share_ok_a: boolean('share_ok_a').notNull().default(false),
    // The Flip: jurors hear one side, vote, then hear the other. The filer can turn it off.
    flip_on: boolean('flip_on').notNull().default(true),
    // Enough jurors called the story made up: out of public view, still open to friends.
    flagged_fiction: boolean('flagged_fiction').notNull().default(false),
    // The owner looked and put it back. Flags can't hide it again.
    flags_cleared: boolean('flags_cleared').notNull().default(false),
    share_ok_b: boolean('share_ok_b').notNull().default(false),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ dailyIdx: index('cases_daily_idx').on(t.daily_day), publicIdx: index('cases_public_idx').on(t.is_public, t.closes_at) }),
);

export const caseMembers = apiSchema.table(
  'case_members',
  {
    case_id: text('case_id').notNull(),
    user_id: text('user_id').notNull(),
    role: text('role').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }), userIdx: index('case_members_user_idx').on(t.user_id) }),
);

export const votes = apiSchema.table(
  'votes',
  {
    case_id: text('case_id').notNull(),
    user_id: text('user_id').notNull(),
    choice: text('choice').notNull(),
    // The Flip: the vote before the juror read the other side. Null when the case had one side.
    first_choice: text('first_choice'),
    // Asked after the final vote: 'mountain' or 'molehill'.
    scale: text('scale'),
    // The random code of the phone it came from: one vote per phone on a case.
    device: text('device'),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.case_id, t.user_id] }),
    userIdx: index('votes_user_idx').on(t.user_id),
    perDevice: uniqueIndex('votes_one_per_device').on(t.case_id, t.device),
  }),
);

export const reports = apiSchema.table('reports', {
  id: text('id').primaryKey(),
  case_id: text('case_id').notNull(),
  user_id: text('user_id').notNull(),
  // What was reported: the case itself, a person on it, or one juror's statement.
  target: text('target').notNull().default('case'),
  reason: text('reason'),
  // The statement's author, for a statement report.
  target_user: text('target_user'),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// The filer's story while a summons is out. It moves to `cases` only when voting opens, so nothing
// that reads a case can leak it early.
export const sealedStories = apiSchema.table('sealed_stories', {
  case_id: text('case_id').primaryKey(),
  story: text('story').notNull(),
  evidence: text('evidence'),
});

export const summonses = apiSchema.table('summonses', {
  case_id: text('case_id').primaryKey(),
  token: text('token').notNull().unique(),
  // pending, answered or declined. A pending one past expires_at has run out.
  status: text('status').notNull().default('pending'),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  // Where to tell the filer about the answer.
  notify_email: text('notify_email'),
  // SHA-256 of the private link the other side gets after answering.
  side_key_hash: text('side_key_hash').unique(),
});

// Pushes waiting at OneSignal for their time, kept so they can be called off.
export const pushes = apiSchema.table(
  'pushes',
  {
    case_id: text('case_id')
      .notNull()
      .references(() => cases.id, { onDelete: 'cascade' }),
    user_id: text('user_id').notNull(),
    // verdict or expiring.
    kind: text('kind').notNull(),
    // Empty for the moment between claiming the row and OneSignal accepting the push.
    push_id: text('push_id'),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id, t.kind] }) }),
);

// No row means everything is on.
export const pushPrefs = apiSchema.table('push_prefs', {
  user_id: text('user_id').primaryKey(),
  verdict: boolean('verdict').notNull().default(true),
  answered: boolean('answered').notNull().default(true),
  expiring: boolean('expiring').notNull().default(true),
  // What happened after a case they judged.
  aftermath: boolean('aftermath').notNull().default(true),
});

export const sentenceReviews = apiSchema.table(
  'sentence_reviews',
  {
    case_id: text('case_id').notNull(),
    user_id: text('user_id').notNull(),
    choice: text('choice').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }) }),
);

// Whether each juror matched the majority. Written by a trigger when a ruling lands, never for a hung jury.
export const jurorResults = apiSchema.table(
  'juror_results',
  {
    case_id: text('case_id').notNull(),
    user_id: text('user_id').notNull(),
    matched: boolean('matched').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }), userIdx: index('juror_results_user_idx').on(t.user_id) }),
);

// Everyone's username. One per person, and no two alike whatever the capitals.
export const jurorProfiles = apiSchema.table(
  'juror_profiles',
  {
    user_id: text('user_id').primaryKey(),
    nickname: text('nickname').notNull(),
    // Waiting on review: kept off the leaderboard.
    held: boolean('held').notNull().default(false),
    // Their own choice to show up in the rankings.
    listed: boolean('listed').notNull().default(true),
  },
  (t) => ({ username: uniqueIndex('juror_profiles_username').on(sql`lower(${t.nickname})`) }),
);

// Which phones an account has voted from. The code is random and made by the app.
export const accountDevices = apiSchema.table(
  'account_devices',
  {
    user_id: text('user_id').notNull(),
    device: text('device').notNull(),
    first_seen: timestamp('first_seen', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.user_id, t.device] }), deviceIdx: index('account_devices_device_idx').on(t.device) }),
);

// "This story is made up." One per juror per case.
export const storyFlags = apiSchema.table(
  'story_flags',
  {
    case_id: text('case_id')
      .notNull()
      .references(() => cases.id, { onDelete: 'cascade' }),
    user_id: text('user_id').notNull(),
    device: text('device').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }), userIdx: index('story_flags_user_idx').on(t.user_id) }),
);

// "Something's missing": a juror asks both sides for more info before voting. One per juror per case.
export const infoRequests = apiSchema.table(
  'info_requests',
  {
    case_id: text('case_id')
      .notNull()
      .references(() => cases.id, { onDelete: 'cascade' }),
    user_id: text('user_id').notNull(),
    need: text('need').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }), userIdx: index('info_requests_user_idx').on(t.user_id) }),
);

// What a side added while voting was open. Kept apart from the case, whose story and evidence never change.
export const caseDetails = apiSchema.table(
  'case_details',
  {
    id: text('id').primaryKey(),
    case_id: text('case_id')
      .notNull()
      .references(() => cases.id, { onDelete: 'cascade' }),
    user_id: text('user_id').notNull(),
    side: text('side').notNull(),
    // 'detail' while voting was open, or 'aftermath': what happened after the verdict, once per side.
    kind: text('kind').notNull().default('detail'),
    text: text('text').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ caseIdx: index('case_details_case_idx').on(t.case_id), userIdx: index('case_details_user_idx').on(t.user_id), oneAftermath: uniqueIndex('case_details_one_aftermath').on(t.case_id, t.side).where(sql`kind = 'aftermath'`) }),
);

// A Court Pass opens every judge, theme and card style for a while: from an ad or a top-3 week.
// `ref` names what earned it, so the same thing never pays out twice.
export const courtPasses = apiSchema.table(
  'court_passes',
  {
    user_id: text('user_id').notNull(),
    ref: text('ref').notNull(),
    source: text('source').notNull(),
    expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.user_id, t.ref] }), activeIdx: index('court_passes_active_idx').on(t.user_id, t.expires_at) }),
);

// A juror's drawn avatar: one pick per part, all original artwork. No photos.
export const jurorAvatars = apiSchema.table('juror_avatars', {
  user_id: text('user_id').primaryKey(),
  parts: jsonb('parts').notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// What someone calls a judge they own ("Judge Pickles"). Only the name changes, never the voice.
export const judgeNicknames = apiSchema.table(
  'judge_nicknames',
  {
    user_id: text('user_id').notNull(),
    judge: text('judge').notNull(),
    name: text('name').notNull(),
    updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.user_id, t.judge] }) }),
);

export const caseShares = apiSchema.table(
  'case_shares',
  {
    case_id: text('case_id').notNull(),
    user_id: text('user_id').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }) }),
);

export const blocks = apiSchema.table(
  'blocks',
  {
    user_id: text('user_id').notNull(),
    blocked_id: text('blocked_id').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.user_id, t.blocked_id] }) }),
);

export const removalRequests = apiSchema.table('removal_requests', {
  id: text('id').primaryKey(),
  case_id: text('case_id').notNull(),
  // Null when it came from the web page.
  user_id: text('user_id'),
  reason: text('reason').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Judges bought in the App Store or Google Play, checked with the store before a row is written.
export const judgePurchases = apiSchema.table(
  'judge_purchases',
  {
    store: text('store').notNull(),
    transaction_id: text('transaction_id').notNull(),
    user_id: text('user_id').notNull(),
    judge: text('judge').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.store, t.transaction_id] }), userIdx: index('judge_purchases_user_idx').on(t.user_id) }),
);

// Judges an admin has switched on or off. A judge with no row uses its default (hidden judges start off).
export const judgeSettings = apiSchema.table('judge_settings', {
  judge: text('judge').primaryKey(),
  enabled: boolean('enabled').notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Agreeing that a case's text goes to the AI judge. Asked once, before the first case or answer.
export const aiConsents = apiSchema.table('ai_consents', {
  user_id: text('user_id').primaryKey(),
  provider: text('provider').notNull(),
  agreed_at: timestamp('agreed_at', { withTimezone: true }).notNull().defaultNow(),
});

// Switches the owner flips without a new build. A key with no row uses its default (off).
export const appSettings = apiSchema.table('app_settings', {
  key: text('key').primaryKey(),
  enabled: boolean('enabled').notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const removeAdsPurchases = apiSchema.table(
  'remove_ads_purchases',
  {
    store: text('store').notNull(),
    transaction_id: text('transaction_id').notNull(),
    user_id: text('user_id').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.store, t.transaction_id] }), userIdx: index('remove_ads_user_idx').on(t.user_id) }),
);

// A rewarded video watched to hear one case from another judge. Three a day, counted by `day`.
export const adUnlocks = apiSchema.table(
  'ad_unlocks',
  {
    user_id: text('user_id').notNull(),
    case_id: text('case_id').notNull(),
    judge: text('judge').notNull(),
    day: integer('day').notNull(),
    sentence: text('sentence').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.user_id, t.case_id, t.judge] }), dayIdx: index('ad_unlocks_day_idx').on(t.user_id, t.day) }),
);

export const adReports = apiSchema.table('ad_reports', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull(),
  reason: text('reason').notNull(),
  // What the ad showed, as the reporter saw it: the headline and advertiser. Never case text.
  details: text('details'),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Juror Statements: one per juror per case, read only through api.visible_statements.
export const statements = apiSchema.table(
  'statements',
  {
    case_id: text('case_id').notNull(),
    user_id: text('user_id').notNull(),
    text: text('text').notNull(),
    // Hidden for review after enough reports.
    hidden: boolean('hidden').notNull().default(false),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }) }),
);

export const statementAgrees = apiSchema.table(
  'statement_agrees',
  {
    case_id: text('case_id').notNull(),
    author_id: text('author_id').notNull(),
    user_id: text('user_id').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.author_id, t.user_id] }) }),
);

// Everything the automatic check stopped or held, and everything people reported.
export const modItems = apiSchema.table(
  'mod_items',
  {
    id: text('id').primaryKey(),
    // case, defense, rebuttal, evidence, statement, nickname, sentence, person
    kind: text('kind').notNull(),
    source: text('source').notNull(), // auto | report
    case_id: text('case_id'),
    author_id: text('author_id'),
    excerpt: text('excerpt').notNull(),
    // blocked (never posted), held (waiting on the owner), hidden (taken down), closed (report dismissed)
    outcome: text('outcome').notNull(),
    category: text('category').notNull(),
    reason: text('reason').notNull(),
    priority: text('priority').notNull(), // low | normal | high | urgent
    reporters: integer('reporters').notNull().default(0),
    status: text('status').notNull().default('open'), // open | approved | removed | dismissed
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    resolved_at: timestamp('resolved_at', { withTimezone: true }),
  },
  (t) => ({ statusIdx: index('mod_items_status_idx').on(t.status, t.created_at), authorIdx: index('mod_items_author_idx').on(t.author_id) }),
);

export const modLog = apiSchema.table(
  'mod_log',
  {
    id: text('id').primaryKey(),
    item_id: text('item_id'),
    actor: text('actor').notNull(), // ai | owner | system
    action: text('action').notNull(),
    user_id: text('user_id'),
    case_id: text('case_id'),
    note: text('note'),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ createdIdx: index('mod_log_created_idx').on(t.created_at) }),
);

export const strikes = apiSchema.table(
  'strikes',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    category: text('category').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ userIdx: index('strikes_user_idx').on(t.user_id, t.created_at) }),
);

// A pause lasts at most 24 hours. Only the owner can ban.
export const accountStatus = apiSchema.table('account_status', {
  user_id: text('user_id').primaryKey(),
  paused_until: timestamp('paused_until', { withTimezone: true }),
  banned: boolean('banned').notNull().default(false),
  reason: text('reason'),
  updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const modAppeals = apiSchema.table('mod_appeals', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull(),
  item_id: text('item_id'),
  text: text('text').notNull(),
  status: text('status').notNull().default('open'), // open | granted | denied
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
