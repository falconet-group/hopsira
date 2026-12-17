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
