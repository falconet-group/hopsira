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
/** 32 characters that are hard to mix up: no I, O, 0 or 1. */
export const CHECK_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const CreateVenueRequest = z.object({ locale: Locale.default('tr'), checkCode: z.boolean().default(true) }).default({});
export const CreateVenueResponse = z.object({ slug: z.string(), staffToken: z.string(), expiresAt: z.string() });
export type CreateVenueResponse = z.infer<typeof CreateVenueResponse>;

/** What the counter QR page needs before the guest types anything. */
export const VenueInfo = z.object({ slug: z.string(), needsCode: z.boolean() });
export type VenueInfo = z.infer<typeof VenueInfo>;

export const VenueLookupRequest = z.object({
  number: z.coerce.number().int().min(1).max(ORDER_NUMBER_MAX),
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
  .object({ number: z.coerce.number().int().min(1).max(ORDER_NUMBER_MAX).optional() })
  .default({});
/** The tokens are shown once, so the counter can also offer the order's own QR. */
export const CounterCreateOrderResponse = z.object({ order: CounterOrder, guestToken: z.string(), staffToken: z.string() });
export type CounterCreateOrderResponse = z.infer<typeof CounterCreateOrderResponse>;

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
