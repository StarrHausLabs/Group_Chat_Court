import { pgSchema, text, integer, timestamp, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core';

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

// The Group Chat Court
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
    // 1 = strangers can find it on Hot cases and vote.
    is_public: integer('is_public').notNull().default(0),
    // Voting closes at this time and the judge rules automatically. Null = no deadline.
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
  (t) => ({ pk: uniqueIndex('case_members_uq').on(t.case_id, t.user_id), userIdx: index('case_members_user_idx').on(t.user_id) }),
);

export const votes = apiSchema.table(
  'votes',
  {
    case_id: text('case_id').notNull(),
    user_id: text('user_id').notNull(),
    choice: text('choice').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ pk: uniqueIndex('votes_case_user_uq').on(t.case_id, t.user_id), userIdx: index('votes_user_idx').on(t.user_id) }),
);

export const reports = apiSchema.table('reports', {
  id: text('id').primaryKey(),
  case_id: text('case_id').notNull(),
  user_id: text('user_id').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const blocks = apiSchema.table(
  'blocks',
  {
    blocker_id: text('blocker_id').notNull(),
    blocked_id: text('blocked_id').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    pk: uniqueIndex('blocks_pair_uq').on(t.blocker_id, t.blocked_id),
    blockedIdx: index('blocks_blocked_idx').on(t.blocked_id),
  }),
);

// Case of the Day: one public case picked per day (days since epoch, UTC), the same for everyone.
export const featuredDays = apiSchema.table('featured_days', {
  day: integer('day').primaryKey(),
  case_id: text('case_id').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
