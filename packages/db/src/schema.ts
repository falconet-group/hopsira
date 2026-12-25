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
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/** A throwaway demo branch with one counter QR: guests scan it and type their order number
 *  (spec 08 §1.1). `typedNumberPolicy` is the branch setting from spec 05: `with_code` asks for
 *  the 2-character check code too, `number_only` gives the reduced view. */
export const demoVenue = pgTable(
  'demo_venue',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    slug: text('slug').notNull().unique(),
    staffTokenHash: text('staff_token_hash').notNull().unique(),
    typedNumberPolicy: text('typed_number_policy').notNull().default('with_code'),
    locale: text('locale').notNull().default('tr'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    /** `demo` branches are thrown away; a `cafe` is a real venue with a cashier panel and never expires. */
    kind: text('kind').notNull().default('demo'),
    name: text('name'),
    timezone: text('timezone').notNull().default('Europe/Istanbul'),
    /** Minutes after local midnight at which the business day rolls over (300 = 05:00). */
    dayCutoffMinutes: integer('day_cutoff_minutes').notNull().default(300),
    /** Ready time a new order starts with. */
    defaultPrepSeconds: integer('default_prep_seconds').notNull().default(180),
    /** scrypt hash of the cafe's panel PIN (`salt:hash`, hex). */
    pinHash: text('pin_hash'),
    /** Where the monthly report goes. */
    ownerEmail: text('owner_email'),
    /** SHA-256 of the key the print-capture agent on the till PC sends. */
    intakeKeyHash: text('intake_key_hash').unique(),
    /** Optional regular expression that finds the order number on this cafe's receipts. */
    receiptPattern: text('receipt_pattern'),
    intakeLastAt: timestamp('intake_last_at', { withTimezone: true }),
  },
  (t) => [index('demo_venue_expires_idx').on(t.expiresAt)],
);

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
    /** Set for orders made on a demo counter; null for the single-order demo. */
    venueId: uuid('venue_id').references(() => demoVenue.id, { onDelete: 'cascade' }),
    /** The branch's business day the order belongs to, as YYYY-MM-DD (spec 05 §4). */
    businessDay: text('business_day'),
    /** 2 characters the guest types with the number where the branch uses check codes. */
    checkCode: text('check_code'),
    /** `issued` by Hopsira or `typed` by the cashier from the till receipt. */
    numberSource: text('number_source'),
    /** Cashier's short note ("2 latte"). Never shown to the guest. */
    note: text('note'),
    /** The print-capture agent's id for the receipt, so a retry or a reprint makes no second order. */
    externalRef: text('external_ref'),
    /** Last "ring again" from the cashier panel. */
    rungAt: timestamp('rung_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('demo_order_external_ref').on(t.venueId, t.externalRef).where(sql`${t.externalRef} is not null`),
    index('demo_order_expires_idx').on(t.expiresAt),
    index('demo_order_scheduled_idx').on(t.scheduledReadyAt),
    // A number is unique among the open orders of one branch and business day.
    uniqueIndex('demo_order_open_number')
      .on(t.venueId, t.businessDay, t.number)
      .where(sql`${t.venueId} is not null and ${t.status} in ('waiting', 'preparing', 'ready')`),
  ],
);

/** A till, tablet or PC signed in to a cafe's cashier panel with the cafe PIN. */
export const venueDevice = pgTable(
  'venue_device',
  {
    tokenHash: text('token_hash').primaryKey(),
    venueId: uuid('venue_id')
      .notNull()
      .references(() => demoVenue.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('venue_device_venue_idx').on(t.venueId)],
);

/** One row per cafe and business day: the saved daily total. Orders are deleted after their
 *  retention time; these rows stay and feed the monthly report. */
export const venueDayTotal = pgTable(
  'venue_day_total',
  {
    venueId: uuid('venue_id')
      .notNull()
      .references(() => demoVenue.id, { onDelete: 'cascade' }),
    businessDay: text('business_day').notNull(),
    orders: integer('orders').notNull().default(0),
    manual: integer('manual').notNull().default(0),
    printer: integer('printer').notNull().default(0),
    readyCount: integer('ready_count').notNull().default(0),
    /** Sum of seconds from created to Ready, over `readyCount` orders. */
    waitSeconds: integer('wait_seconds').notNull().default(0),
    /** Orders created per local hour, 24 numbers. */
    hourly: jsonb('hourly').$type<number[]>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.venueId, t.businessDay] })],
);

/** The monthly report as it was generated, and whether the e-mail went out. */
export const venueMonthReport = pgTable(
  'venue_month_report',
  {
    venueId: uuid('venue_id')
      .notNull()
      .references(() => demoVenue.id, { onDelete: 'cascade' }),
    /** YYYY-MM */
    month: text('month').notNull(),
    data: jsonb('data').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    sentTo: text('sent_to'),
    sendError: text('send_error'),
  },
  (t) => [primaryKey({ columns: [t.venueId, t.month] })],
);

/** A guest who reached an order by typing its number. The raw token is never stored.
 *  `verified` is false for number-only lookups: those get the reduced view (spec 12 §5). */
export const demoGuestSession = pgTable(
  'demo_guest_session',
  {
    tokenHash: text('token_hash').primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => demoOrder.id, { onDelete: 'cascade' }),
    verified: boolean('verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('demo_guest_session_order_idx').on(t.orderId)],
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

/** A venue's stamp card rule (spec 05 §3.5): how many stamps fill the card and what the reward is.
 *  `rewardText` is the venue's own wording per language; null shows Hopsira's default wording. */
export const loyaltyProgram = pgTable('loyalty_program', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  restaurantId: text('restaurant_id').notNull().unique(),
  stampsRequired: integer('stamps_required').notNull(),
  rewardText: jsonb('reward_text').$type<Record<string, string> | null>(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** A guest's stamp card at one venue. No personal data: the card is a random token kept on the
 *  phone, stored here only as a SHA-256 hash. Deleted when unused for a long time. */
export const loyaltyCard = pgTable(
  'loyalty_card',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    restaurantId: text('restaurant_id').notNull(),
    programId: uuid('program_id')
      .notNull()
      .references(() => loyaltyProgram.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('loyalty_card_last_used_idx').on(t.lastUsedAt)],
);

/** Append-only stamp ledger. The balance of a card is the sum of `delta`: +1 per earn,
 *  minus the stamps a reward costs per redeem. One earn per order, whatever the card. */
export const stampEntry = pgTable(
  'stamp_entry',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    restaurantId: text('restaurant_id').notNull(),
    cardId: uuid('card_id')
      .notNull()
      .references(() => loyaltyCard.id, { onDelete: 'cascade' }),
    /** The order that earned the stamp, or the order the reward was used on. Not a foreign key:
     *  demo orders are deleted after they expire, the stamp stays. */
    orderId: uuid('order_id'),
    kind: text('kind').notNull(),
    delta: integer('delta').notNull(),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('stamp_entry_one_earn_per_order').on(t.orderId).where(sql`${t.kind} = 'earn'`),
    index('stamp_entry_card_idx').on(t.cardId, t.at),
  ],
);

/** Which card an order's stamp goes to. One card per order; the first phone to link wins. */
export const orderCardLink = pgTable('order_card_link', {
  orderId: uuid('order_id').primaryKey(),
  cardId: uuid('card_id')
    .notNull()
    .references(() => loyaltyCard.id, { onDelete: 'cascade' }),
  method: text('method').notNull().default('guest_claim'),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
});
