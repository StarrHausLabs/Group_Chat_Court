import { pgSchema, text, integer, timestamp, jsonb, index, primaryKey, boolean } from 'drizzle-orm/pg-core';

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
  // Who it was emailed to, for display only: access never matches on email.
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
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.case_id, t.user_id] }), userIdx: index('votes_user_idx').on(t.user_id) }),
);

export const reports = apiSchema.table('reports', {
  id: text('id').primaryKey(),
  case_id: text('case_id').notNull(),
  user_id: text('user_id').notNull(),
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

// Choosing a juror nickname is what puts someone on the leaderboard.
export const jurorProfiles = apiSchema.table('juror_profiles', {
  user_id: text('user_id').primaryKey(),
  nickname: text('nickname').notNull(),
});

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
