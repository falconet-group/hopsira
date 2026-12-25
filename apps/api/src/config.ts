import { existsSync } from 'node:fs';
import { isGoogleReviewUrl } from '@hopsira/contracts';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

/** Load D:\hopsira\.env if present (Node's built-in loader, no dependency). */
export function loadRootEnv() {
  const file = resolve(repoRoot, '.env');
  if (existsSync(file)) process.loadEnvFile(file);
}

const int = (v: string | undefined, d: number) => {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export interface Config {
  port: number;
  host: string;
  databaseUrl?: string;
  pgliteDir: string;
  demoOrderLimitPerHour: number;
  leadLimitPerHour: number;
  demoTtlMinutes: number;
  /** How long a demo counter (venue QR) and its orders are kept. */
  demoVenueTtlHours: number;
  demoPublicOrigin: string | null;
  /** Google review link the demo opens after "Geliyorum"; null if unset or not a Google review link. */
  demoReviewUrl: string | null;
  /** Demo venue's stamp card: stamps that fill it, and its own reward wording (null = Hopsira's default text). */
  demoLoyaltyStamps: number;
  demoLoyaltyReward: string | null;
  /** A card nobody opens for this many days is deleted with its stamps. */
  loyaltyInactiveDays: number;
  lanHint: boolean;
  webPort: number;
  logLevel: string;
  /** Creates cafes and runs reports by hand; null switches those routes off. */
  adminKey: string | null;
  /** Outgoing mail; null writes .eml files to `outboxDir` instead of sending. */
  smtp: { host: string; port: number; secure: boolean; user?: string; pass?: string } | null;
  mailFrom: string;
  /** Hopsira's own address for a copy of every monthly report. */
  reportCopyTo: string | null;
  outboxDir: string;
}

export function readConfig(env = process.env): Config {
  const pglite = env.PGLITE_DIR || './.data/pglite';
  return {
    port: int(env.API_PORT, 3001),
    host: env.API_HOST || '127.0.0.1',
    databaseUrl: env.DATABASE_URL || undefined,
    pgliteDir: pglite.startsWith('memory://') ? pglite : resolve(repoRoot, pglite),
    demoOrderLimitPerHour: int(env.DEMO_ORDER_LIMIT_PER_HOUR, 5),
    leadLimitPerHour: int(env.LEAD_LIMIT_PER_HOUR, 5),
    demoTtlMinutes: int(env.DEMO_TTL_MINUTES, 30),
    demoVenueTtlHours: int(env.DEMO_VENUE_TTL_HOURS, 36),
    demoPublicOrigin: env.DEMO_PUBLIC_ORIGIN?.replace(/\/$/, '') || null,
    demoReviewUrl: env.DEMO_GOOGLE_REVIEW_URL && isGoogleReviewUrl(env.DEMO_GOOGLE_REVIEW_URL) ? env.DEMO_GOOGLE_REVIEW_URL : null,
    demoLoyaltyStamps: int(env.DEMO_LOYALTY_STAMPS, 8),
    demoLoyaltyReward: env.DEMO_LOYALTY_REWARD?.trim().slice(0, 80) || null,
    loyaltyInactiveDays: int(env.LOYALTY_INACTIVE_DAYS, 60),
    lanHint: env.NODE_ENV !== 'production' && env.DEMO_LAN_HINT !== '0',
    webPort: int(env.WEB_PORT, 3000),
    logLevel: env.LOG_LEVEL || 'info',
    // Shorter keys are refused: these routes sit behind the public web server.
    adminKey: env.HOPSIRA_ADMIN_KEY && env.HOPSIRA_ADMIN_KEY.length >= 24 ? env.HOPSIRA_ADMIN_KEY : null,
    smtp: env.SMTP_HOST
      ? {
          host: env.SMTP_HOST,
          port: int(env.SMTP_PORT, 587),
          secure: env.SMTP_SECURE === '1' || env.SMTP_PORT === '465',
          user: env.SMTP_USER || undefined,
          pass: env.SMTP_PASS || undefined,
        }
      : null,
    mailFrom: env.MAIL_FROM || 'Hopsira <rapor@hopsira.local>',
    reportCopyTo: env.REPORT_COPY_TO?.trim() || null,
    outboxDir: resolve(repoRoot, env.MAIL_OUTBOX_DIR || './.data/outbox'),
  };
}

/** First private IPv4 address of this PC, so a phone on the same Wi-Fi can open the demo. */
export function lanAddress(): string | null {
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) return a.address;
    }
  }
  return null;
}
