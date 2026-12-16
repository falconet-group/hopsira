// Phase 0 tables: the public demo sandbox and marketing leads (spec 05 `lead`).
import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

/** A sandbox order on the Hopsira demo branch. Deleted after it expires. */
export const demoOrder = pgTable(
  'demo_order',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    number: integer('number').notNull(),
    status: text('status').notNull().default('waiting'),
    seq: integer('seq').notNull().default(0),
    /** SHA-256 of the guest and staff tokens; the raw tokens are never stored. */
    guestTokenHash: text('guest_token_hash').notNull().unique(),
    staffTokenHash: text('staff_token_hash').notNull().unique(),
    etaSeconds: integer('eta_seconds').notNull(),
    locale: text('locale').notNull().default('tr'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    readyAt: timestamp('ready_at', { withTimezone: true }),
    scheduledReadyAt: timestamp('scheduled_ready_at', { withTimezone: true }),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('demo_order_expires_idx').on(t.expiresAt),
    index('demo_order_scheduled_idx').on(t.scheduledReadyAt),
  ],
);

/** Append-only event log per order; `seq` lets a reconnecting client replay what it missed. */
export const demoOrderEvent = pgTable(
  'demo_order_event',
  {
    orderId: uuid('order_id')
      .notNull()
      .references(() => demoOrder.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    type: text('type').notNull(),
    data: jsonb('data').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.orderId, t.seq] })],
);

/** Demo requests from the website. Personal data, kept 12 months unless converted (spec 12 §7). */
export const lead = pgTable(
  'lead',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    name: text('name').notNull(),
    venueName: text('venue_name').notNull(),
    phone: text('phone'),
    email: text('email'),
    city: text('city').notNull(),
    message: text('message'),
    consentAt: timestamp('consent_at', { withTimezone: true }).notNull(),
    consentTextVersion: text('consent_text_version').notNull(),
    locale: text('locale').notNull(),
    source: text('source').notNull().default('landing'),
    converted: boolean('converted').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('lead_created_idx').on(t.createdAt)],
);

/** One finished round of a two-player game. No names: players appear only as pseudonymous refs
 *  derived from the order session. For match history, win/loss counts and branch leaderboards
 *  later (docs/games/game-architecture.md §6). Deleted after 30 days (spec 05 §5). */
export const gameMatch = pgTable(
  'game_match',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    roomId: text('room_id').notNull(),
    gameKey: text('game_key').notNull(),
    kind: text('kind').notNull(),
    restaurantId: text('restaurant_id').notNull(),
    branchId: text('branch_id').notNull(),
    player0Ref: text('player0_ref').notNull(),
    player1Ref: text('player1_ref').notNull(),
    /** 0 or 1, or null for a draw or a match ended by an order turning Ready. */
    winner: integer('winner'),
    reason: text('reason').notNull(),
    round: integer('round').notNull(),
    moves: integer('moves').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('game_match_branch_idx').on(t.branchId, t.gameKey, t.endedAt),
    index('game_match_ended_idx').on(t.endedAt),
  ],
);

/** A finished solo game. Reported by the phone, so `verified` stays false: fine for personal
 *  history, never for prizes. Deleted after 30 days. */
export const gameScore = pgTable(
  'game_score',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    gameKey: text('game_key').notNull(),
    variant: text('variant').notNull().default(''),
    restaurantId: text('restaurant_id').notNull(),
    branchId: text('branch_id').notNull(),
    playerRef: text('player_ref').notNull(),
    score: integer('score').notNull(),
    durationMs: integer('duration_ms').notNull(),
    verified: boolean('verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('game_score_branch_idx').on(t.branchId, t.gameKey, t.createdAt),
    index('game_score_created_idx').on(t.createdAt),
  ],
);
