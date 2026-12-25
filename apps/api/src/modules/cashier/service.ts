// A real cafe and its cashier panel: the cafe is a venue that never expires (kind `cafe`),
// opened at /kasa/{slug} with the cafe's 6-digit PIN. Each signed-in till, tablet or PC holds
// its own device token (HttpOnly cookie, stored hashed), valid for 30 days.
import { randomInt } from 'node:crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import type { PanelState } from '@hopsira/contracts';
import { demoVenue, venueDevice, type Db } from '@hopsira/db';
import { cutoffMinutes, cutoffText, isTimeZone } from '../../lib/business-day.ts';
import { hashPin, newPin, verifyPin } from '../../lib/pin.ts';
import { hashToken, newToken } from '../../lib/tokens.ts';
import { DemoError } from '../demo/service.ts';
import type { VenueRow, VenueService } from '../venue/service.ts';
import type { DayStats } from './stats.ts';

export const DEVICE_DAYS = 30;
const NEVER = new Date('2999-12-31T00:00:00Z');
const SLUG_TAIL = 'abcdefghjkmnpqrstuvwxyz23456789';

export interface NewCafe {
  name: string;
  ownerEmail?: string;
  slug?: string;
  pin?: string;
  defaultPrepMinutes: number;
  dayCutoff: string;
  timezone: string;
  checkCode: boolean;
  receiptPattern?: string;
}

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);

export class CashierService {
  constructor(
    private db: Db,
    private venues: VenueService,
    private stats: DayStats,
  ) {}

  /** Create a cafe. The PIN and the printer key are returned once and stored only as hashes. */
  async createCafe(input: NewCafe) {
    if (!isTimeZone(input.timezone)) throw new DemoError('conflict', 400);
    const pin = input.pin ?? newPin();
    const intakeKey = newToken();
    const tail = Array.from({ length: 4 }, () => SLUG_TAIL[randomInt(SLUG_TAIL.length)]).join('');
    const slug = input.slug ?? `${slugify(input.name) || 'kafe'}-${tail}`;
    try {
      const [venue] = await this.db
        .insert(demoVenue)
        .values({
          slug,
          kind: 'cafe',
          name: input.name,
          // The panel signs in with the PIN; this token only fills the column and is thrown away.
          staffTokenHash: hashToken(newToken()),
          typedNumberPolicy: input.checkCode ? 'with_code' : 'number_only',
          timezone: input.timezone,
          dayCutoffMinutes: cutoffMinutes(input.dayCutoff),
          defaultPrepSeconds: input.defaultPrepMinutes * 60,
          pinHash: hashPin(pin),
          ownerEmail: input.ownerEmail ?? null,
          intakeKeyHash: hashToken(intakeKey),
          receiptPattern: input.receiptPattern ?? null,
          expiresAt: NEVER,
        })
        .returning();
      if (!venue) throw new Error('insert failed');
      return { venue, pin, intakeKey };
    } catch (e) {
      if ((e as { code?: string }).code === '23505' || ((e as { cause?: { code?: string } }).cause?.code ?? '') === '23505')
        throw new DemoError('conflict', 409);
      throw e;
    }
  }

  async bySlug(slug: string): Promise<VenueRow> {
    const venue = await this.venues.bySlug(slug);
    if (venue.kind !== 'cafe') throw new DemoError('not_found', 404);
    return venue;
  }

  async resetPin(venue: VenueRow, pin = newPin()): Promise<string> {
    await this.db.update(demoVenue).set({ pinHash: hashPin(pin) }).where(eq(demoVenue.id, venue.id));
    // A new PIN signs every device out.
    await this.db.delete(venueDevice).where(eq(venueDevice.venueId, venue.id));
    return pin;
  }

  /** Right PIN: a new device token. Wrong PIN: null. */
  async signIn(venue: VenueRow, pin: string): Promise<string | null> {
    if (!verifyPin(pin, venue.pinHash)) return null;
    const token = newToken();
    await this.db
      .insert(venueDevice)
      .values({ tokenHash: hashToken(token), venueId: venue.id, expiresAt: new Date(Date.now() + DEVICE_DAYS * 86_400_000) });
    return token;
  }

  async isSignedIn(venue: VenueRow, token: string | null): Promise<boolean> {
    if (!token) return false;
    const [d] = await this.db
      .select({ venueId: venueDevice.venueId })
      .from(venueDevice)
      .where(and(eq(venueDevice.tokenHash, hashToken(token)), eq(venueDevice.venueId, venue.id), gt(venueDevice.expiresAt, new Date())))
      .limit(1);
    return Boolean(d);
  }

  async signOut(token: string): Promise<void> {
    await this.db.delete(venueDevice).where(eq(venueDevice.tokenHash, hashToken(token)));
  }

  /** The print-capture agent's key opens only its own cafe. */
  intakeAllowed(venue: VenueRow, key: string | null): boolean {
    return Boolean(key && venue.intakeKeyHash && hashToken(key) === venue.intakeKeyHash);
  }

  async markIntake(venue: VenueRow): Promise<void> {
    await this.db.update(demoVenue).set({ intakeLastAt: new Date() }).where(eq(demoVenue.id, venue.id));
  }

  async panelState(venue: VenueRow): Promise<PanelState> {
    const businessDay = this.venues.today(venue);
    const [orders, today] = await Promise.all([this.venues.todaysOrders(venue, 500), this.stats.day(venue.id, businessDay)]);
    return {
      seq: Date.now(),
      slug: venue.slug,
      name: venue.name ?? venue.slug,
      policy: venue.typedNumberPolicy as PanelState['policy'],
      businessDay,
      defaultPrepMinutes: Math.max(1, Math.round(venue.defaultPrepSeconds / 60)),
      dayCutoff: cutoffText(venue.dayCutoffMinutes),
      timezone: venue.timezone,
      today,
      intakeLastAt: venue.intakeLastAt ? venue.intakeLastAt.toISOString() : null,
      orders: orders.map((r) => this.venues.toCounterOrder(venue, r)),
    };
  }

  async purgeDevices(): Promise<void> {
    await this.db.delete(venueDevice).where(lt(venueDevice.expiresAt, new Date()));
  }
}
