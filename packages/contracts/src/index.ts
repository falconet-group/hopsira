// Shared request/response and event schemas for the phase 0 demo and lead form.
import { z } from 'zod';

export const LOCALES = ['tr', 'en', 'ar', 'ru', 'de'] as const;
export const Locale = z.enum(LOCALES);
export type Locale = z.infer<typeof Locale>;

/** Demo order statuses: a subset of the real order lifecycle (spec 03). */
export const DEMO_STATUSES = ['waiting', 'preparing', 'ready', 'completed'] as const;
export const DemoStatus = z.enum(DEMO_STATUSES);
export type DemoStatus = z.infer<typeof DemoStatus>;

/** Allowed staff transitions in the sandbox. */
export const DEMO_TRANSITIONS: Record<DemoStatus, DemoStatus[]> = {
  waiting: ['preparing', 'ready'],
  preparing: ['ready'],
  ready: ['completed'],
  completed: [],
};

export const CreateDemoOrderResponse = z.object({
  orderId: z.string().uuid(),
  number: z.number().int(),
  guestToken: z.string(),
  staffToken: z.string(),
  expiresAt: z.string(),
});
export type CreateDemoOrderResponse = z.infer<typeof CreateDemoOrderResponse>;

export const DemoOrderState = z.object({
  orderId: z.string().uuid(),
  number: z.number().int(),
  status: DemoStatus,
  seq: z.number().int(),
  etaSeconds: z.number().int(),
  createdAt: z.string(),
  readyAt: z.string().nullable(),
  scheduledReadyAt: z.string().nullable(),
  acknowledgedAt: z.string().nullable(),
  /** Last time staff rang the guest again after Ready; null if never. */
  rungAt: z.string().nullable().optional(),
  expiresAt: z.string(),
  pickupPoint: z.string(),
  /** The venue's Google review page; null when none is set (the demo by default). */
  reviewUrl: z.string().nullable(),
  /** Staff view only: number of open guest pages for this order. */
  guestsOnline: z.number().int().optional(),
  /** Guest state fetch only: true for a session opened by number alone, which may only watch. */
  reduced: z.boolean().optional(),
});
export type DemoOrderState = z.infer<typeof DemoOrderState>;

export const SetDemoStatusRequest = z.object({
  status: DemoStatus,
  /** Ready after this many seconds (lets a single-phone tester lock the screen). */
  delaySeconds: z.number().int().min(0).max(120).optional(),
});
export type SetDemoStatusRequest = z.infer<typeof SetDemoStatusRequest>;

/** Events on the order stream. Persisted events carry `seq` and are replayable. */
export const ORDER_EVENT_TYPES = [
  'order.status',
  'order.scheduled',
  'order.acknowledged',
  /** Staff changed the estimated ready time. */
  'order.eta',
  /** Staff rang the guest again: the guest did not come to pick up. */
  'order.ring',
] as const;
export type OrderEventType = (typeof ORDER_EVENT_TYPES)[number];

export interface OrderEvent {
  seq: number;
  type: OrderEventType;
  state: DemoOrderState;
}

/** A guest's stamp card as the guest page and the staff screen see it. */
export const LoyaltyState = z.object({
  /** Stamps that fill the card: a venue setting. */
  stampsRequired: z.number().int(),
  /** The venue's own reward wording per language (`default` = every language); null = Hopsira's wording. */
  rewardText: z.record(z.string()).nullable(),
  /** null: this phone has no card yet (guest), or no card is linked to the order (staff). */
  card: z
    .object({
      /** Current balance. Can be above `stampsRequired` while a reward waits to be used. */
      stamps: z.number().int(),
      rewardReady: z.boolean(),
      /** Guest view: did this order stamp this card, will it at Ready, or is it on another phone's card. */
      order: z.enum(['earned', 'pending', 'other_card']).optional(),
    })
    .nullable(),
});
export type LoyaltyState = z.infer<typeof LoyaltyState>;

export const LoyaltySyncRequest = z.object({ join: z.boolean().optional() }).default({});

/** Branch setting for the counter QR (spec 05 `typed_number_policy`). */
export const TYPED_NUMBER_POLICIES = ['with_code', 'number_only'] as const;
export const TypedNumberPolicy = z.enum(TYPED_NUMBER_POLICIES);
export type TypedNumberPolicy = z.infer<typeof TypedNumberPolicy>;

/** Order numbers run 1 to 999 inside a business day (spec 05 §4). */
export const ORDER_NUMBER_MAX = 999;
/**
 * An order number is digits only, everywhere: 57, never "A57" or "57b". Accepts the number or a
 * string of up to three digits ("057" is 57); letters, signs, spaces and decimals are refused.
 */
export const OrderNumber = z
  .union([z.number(), z.string().regex(/^\d{1,3}$/).transform(Number)])
  .pipe(z.number().int().min(1).max(ORDER_NUMBER_MAX));
/** 32 characters that are hard to mix up: no I, O, 0 or 1. */
export const CHECK_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const CreateVenueRequest = z.object({ locale: Locale.default('tr'), checkCode: z.boolean().default(true) }).default({});
export const CreateVenueResponse = z.object({ slug: z.string(), staffToken: z.string(), expiresAt: z.string() });
export type CreateVenueResponse = z.infer<typeof CreateVenueResponse>;

/** What the counter QR page needs before the guest types anything. */
export const VenueInfo = z.object({ slug: z.string(), needsCode: z.boolean() });
export type VenueInfo = z.infer<typeof VenueInfo>;

export const VenueLookupRequest = z.object({
  number: OrderNumber,
  code: z.string().trim().max(8).optional(),
  /** Random id kept in the browser, used only to count wrong tries (spec 12 §5). */
  clientKey: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/).optional(),
});
export const VenueLookupResponse = z.object({ guestToken: z.string(), reduced: z.boolean() });
export type VenueLookupResponse = z.infer<typeof VenueLookupResponse>;

export const CounterOrder = z.object({
  orderId: z.string().uuid(),
  number: z.number().int(),
  checkCode: z.string().nullable(),
  status: DemoStatus,
  typed: z.boolean(),
  acknowledgedAt: z.string().nullable(),
  createdAt: z.string(),
  /** `issued` by Hopsira, `typed` by the cashier, or read from a `printer` receipt. */
  source: z.enum(['issued', 'typed', 'printer']).optional(),
  note: z.string().nullable().optional(),
  /** Estimated ready time. */
  etaAt: z.string().optional(),
  readyAt: z.string().nullable().optional(),
  rungAt: z.string().nullable().optional(),
});
export type CounterOrder = z.infer<typeof CounterOrder>;

export const CounterState = z.object({
  slug: z.string(),
  policy: TypedNumberPolicy,
  businessDay: z.string(),
  expiresAt: z.string(),
  orders: z.array(CounterOrder),
});
export type CounterState = z.infer<typeof CounterState>;

export const CounterCreateOrderRequest = z
  .object({ number: OrderNumber.optional() })
  .default({});
/** The tokens are shown once, so the counter can also offer the order's own QR. */
export const CounterCreateOrderResponse = z.object({ order: CounterOrder, guestToken: z.string(), staffToken: z.string() });
export type CounterCreateOrderResponse = z.infer<typeof CounterCreateOrderResponse>;

// ----- Cashier panel of a real cafe (docs/cashier-panel.md) -----

export const CAFE_PIN = /^\d{6}$/;
export const NOTE_MAX = 80;
/** A ready time can be set at most this far ahead. */
export const ETA_MAX_MINUTES = 240;

export const CashierLoginRequest = z.object({ pin: z.string().regex(CAFE_PIN) });

const Note = z.string().trim().max(NOTE_MAX).optional();
const Minutes = z.coerce.number().int().min(1).max(ETA_MAX_MINUTES);

export const CashierCreateOrderRequest = z
  .object({
    number: OrderNumber.optional(),
    note: Note,
    /** Ready in this many minutes; the cafe's default when left out. */
    etaMinutes: Minutes.optional(),
  })
  .default({});

/** "+5 dk" adds to the current ready time (or to now, if that has passed); "Süre ayarla" sets minutes from now. */
export const CashierEtaRequest = z.union([
  z.object({ addMinutes: Minutes }).strict(),
  z.object({ minutesFromNow: Minutes }).strict(),
]);
export type CashierEtaRequest = z.infer<typeof CashierEtaRequest>;

export const DayTotal = z.object({
  businessDay: z.string(),
  orders: z.number().int(),
  manual: z.number().int(),
  printer: z.number().int(),
  readyCount: z.number().int(),
  /** Average seconds from created to Ready; null when nothing became Ready. */
  avgWaitSeconds: z.number().nullable(),
  hourly: z.array(z.number().int()),
});
export type DayTotal = z.infer<typeof DayTotal>;

export const PanelState = z.object({
  /** Server time in ms: grows with every fetch, so a late answer never replaces a newer one. */
  seq: z.number(),
  slug: z.string(),
  name: z.string(),
  policy: TypedNumberPolicy,
  businessDay: z.string(),
  defaultPrepMinutes: z.number().int(),
  /** "04:00" */
  dayCutoff: z.string(),
  timezone: z.string(),
  today: DayTotal,
  /** Last order that arrived from the till printer; null if none yet. */
  intakeLastAt: z.string().nullable(),
  orders: z.array(CounterOrder),
});
export type PanelState = z.infer<typeof PanelState>;

export const MonthReport = z.object({
  month: z.string(),
  venue: z.object({ slug: z.string(), name: z.string() }),
  totalOrders: z.number().int(),
  manual: z.number().int(),
  printer: z.number().int(),
  daysWithOrders: z.number().int(),
  avgWaitSeconds: z.number().nullable(),
  /** Every calendar day of the month, in order. */
  days: z.array(z.object({ businessDay: z.string(), orders: z.number().int(), avgWaitSeconds: z.number().nullable() })),
  /** Orders per hour of day, 24 numbers. */
  hourly: z.array(z.number().int()),
  /** Up to three busiest hours, busiest first. */
  busiestHours: z.array(z.object({ hour: z.number().int(), orders: z.number().int() })),
});
export type MonthReport = z.infer<typeof MonthReport>;

export const HistoryResponse = z.object({
  days: z.array(DayTotal),
  reports: z.array(z.object({ month: z.string(), totalOrders: z.number().int(), sentAt: z.string().nullable(), sentTo: z.string().nullable() })),
});
export type HistoryResponse = z.infer<typeof HistoryResponse>;

export const CreateCafeRequest = z.object({
  name: z.string().trim().min(2).max(80),
  ownerEmail: z.string().trim().email().max(160).optional(),
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/).optional(),
  pin: z.string().regex(CAFE_PIN).optional(),
  defaultPrepMinutes: Minutes.default(5),
  /** "HH:MM", local time of the cafe. */
  dayCutoff: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default('04:00'),
  timezone: z.string().max(64).default('Europe/Istanbul'),
  checkCode: z.boolean().default(false),
  receiptPattern: z.string().max(200).optional(),
});

/** What the print-capture agent posts for each print job. One of `number`, `text` or `rawBase64`. */
export const IntakeReceiptRequest = z
  .object({
    /** The agent already knows the order number. */
    number: OrderNumber.optional(),
    /** The receipt as text. */
    text: z.string().max(8000).optional(),
    /** The raw print job (ESC/POS bytes), base64. */
    rawBase64: z.string().max(12000).optional(),
    /** Code page of `rawBase64`. */
    encoding: z.enum(['windows-1254', 'ibm857', 'utf-8']).default('windows-1254'),
    /** The agent's id for this print job; the same id never makes a second order. */
    externalId: z.string().regex(/^[A-Za-z0-9_.:-]{1,80}$/).optional(),
    note: Note,
  })
  .refine((v) => v.number !== undefined || v.text !== undefined || v.rawBase64 !== undefined, { message: 'empty', path: ['text'] });

export const CounterSettingsRequest = z.object({ policy: TypedNumberPolicy });

export const DemoConfigResponse = z.object({
  /** Origin to put in the guest QR code, or null to use the page's own origin. */
  publicOrigin: z.string().nullable(),
});

/** Lead (demo request) form. Version string is stored with the consent. */
export const LEAD_CONSENT_VERSION = 'lead-notice-2026-12-16-draft-1';

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

export const LeadRequest = z
  .object({
    name: trimmed(2, 80),
    venueName: trimmed(2, 120),
    phone: z
      .string()
      .trim()
      .max(25)
      .regex(/^\+?[0-9 ()-]{7,25}$/)
      .optional()
      .or(z.literal('')),
    email: z.string().trim().max(160).email().optional().or(z.literal('')),
    city: trimmed(2, 60),
    message: z.string().trim().max(1000).optional().or(z.literal('')),
    consent: z.literal(true),
    consentTextVersion: z.literal(LEAD_CONSENT_VERSION),
    locale: Locale,
    /** Honeypot: humans leave it empty. */
    website: z.string().max(200).optional(),
  })
  .refine((v) => Boolean(v.phone) || Boolean(v.email), {
    message: 'phone_or_email_required',
    path: ['phone'],
  });
export type LeadRequest = z.infer<typeof LeadRequest>;

export const ApiError = z.object({
  error: z.string(),
  fields: z.array(z.string()).optional(),
});
export type ApiError = z.infer<typeof ApiError>;

/** Hosts a review link may point to (spec 05, branch.google_review_url). */
export const GOOGLE_REVIEW_HOSTS = ['g.page', 'search.google.com', 'maps.app.goo.gl'] as const;

/** True for an https link on one of Google's review hosts; anything else is refused. */
export function isGoogleReviewUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && (GOOGLE_REVIEW_HOSTS as readonly string[]).includes(u.hostname);
  } catch {
    return false;
  }
}
