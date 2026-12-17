// Stamp cards (spec 09 §1–3, spec 05 §3.5). A card is a random token kept on the guest's phone;
// only its hash is stored, with no name, phone number or e-mail. Stamps live in an append-only
// ledger: +1 when a linked order is marked Delivered, minus a full card when staff mark the reward used.
// The server alone decides a stamp, and the database allows one earn per order, so a refresh,
// a reconnect or a second phone can never add a second one.
import { and, eq, lt, sql } from 'drizzle-orm';
import type { LoyaltyState } from '@hopsira/contracts';
import { demoOrder, loyaltyCard, loyaltyProgram, orderCardLink, stampEntry, type Db } from '@hopsira/db';
import type { Bus } from '../../lib/bus.ts';
import { hashToken, isTokenShape, newToken as makeToken } from '../../lib/tokens.ts';

/** The handle Drizzle gives inside `db.transaction`. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
type Program = typeof loyaltyProgram.$inferSelect;
type Card = typeof loyaltyCard.$inferSelect;

export const STAMPS_MIN = 2;
export const STAMPS_MAX = 30;
/** The stamp is earned when staff mark the order Delivered ("Teslim edildi"), not at Ready. */
const EARNING = ['completed'];

export class LoyaltyError extends Error {
  constructor(
    public code: 'no_card' | 'no_reward',
    public status: number,
  ) {
    super(code);
  }
}

export interface ProgramSettings {
  restaurantId: string;
  stampsRequired: number;
  /** The venue's own reward wording per language (`default` = every language); null = Hopsira's wording. */
  rewardText: Record<string, string> | null;
}

export class LoyaltyService {
  constructor(
    private db: Db,
    private bus: Bus,
    private settings: ProgramSettings,
    private inactiveDays: number,
    private channelFor: (orderId: string) => string,
  ) {}

  private programRow: Promise<Program> | undefined;

  /** The venue's programme row, written once from its settings (the demo's come from the environment).
   *  Always awaited before a transaction opens: PGlite has one connection. */
  program(): Promise<Program> {
    this.programRow ??= this.writeProgram().catch((e) => {
      this.programRow = undefined;
      throw e;
    });
    return this.programRow;
  }

  private async writeProgram(): Promise<Program> {
    const db = this.db;
    const stampsRequired = Math.min(STAMPS_MAX, Math.max(STAMPS_MIN, this.settings.stampsRequired));
    const values = { restaurantId: this.settings.restaurantId, stampsRequired, rewardText: this.settings.rewardText };
    const [row] = await db
      .insert(loyaltyProgram)
      .values(values)
      .onConflictDoUpdate({ target: loyaltyProgram.restaurantId, set: { stampsRequired, rewardText: values.rewardText } })
      .returning();
    if (!row) throw new Error('programme upsert failed');
    return row;
  }

  private async cardByToken(db: Db | Tx, token: string | null): Promise<Card | null> {
    if (!token || !isTokenShape(token)) return null;
    const [card] = await db
      .select()
      .from(loyaltyCard)
      .where(and(eq(loyaltyCard.tokenHash, hashToken(token)), eq(loyaltyCard.status, 'active')))
      .limit(1);
    return card ?? null;
  }

  private async balance(db: Db | Tx, cardId: string): Promise<number> {
    const [r] = await db
      .select({ n: sql<number>`coalesce(sum(${stampEntry.delta}), 0)::int` })
      .from(stampEntry)
      .where(eq(stampEntry.cardId, cardId));
    return Math.max(0, r?.n ?? 0);
  }

  private async cardState(db: Db | Tx, program: Program, cardId: string) {
    const stamps = await this.balance(db, cardId);
    return { stamps, rewardReady: stamps >= program.stampsRequired };
  }

  private toState(program: Program, card: LoyaltyState['card']): LoyaltyState {
    return { stampsRequired: program.stampsRequired, rewardText: program.rewardText ?? null, card };
  }

  /** +1 for this order on the card it is linked to, at most once ever. True when a stamp was added. */
  private async earn(tx: Tx, orderId: string): Promise<boolean> {
    const [link] = await tx.select().from(orderCardLink).where(eq(orderCardLink.orderId, orderId)).limit(1);
    if (!link) return false;
    const [card] = await tx.select().from(loyaltyCard).where(eq(loyaltyCard.id, link.cardId)).limit(1);
    if (!card) return false;
    const added = await tx
      .insert(stampEntry)
      .values({
        restaurantId: card.restaurantId,
        cardId: card.id,
        orderId,
        kind: 'earn',
        delta: 1,
        idempotencyKey: `earn:${orderId}`,
      })
      .onConflictDoNothing()
      .returning({ id: stampEntry.id });
    return added.length > 0;
  }

  /** Called by the order service inside the transaction that changes an order's status. */
  async onOrderStatus(tx: Tx, orderId: string, status: string): Promise<void> {
    if (EARNING.includes(status)) await this.earn(tx, orderId);
  }

  /**
   * The guest page calls this on every load. With a card on the phone it links this order to the
   * card (first phone wins) and adds the stamp if the order is already Delivered. With `join` and no
   * card it creates one. Returns the new card token only when a card was created.
   */
  async sync(orderId: string, cardToken: string | null, join: boolean): Promise<{ state: LoyaltyState; newToken: string | null; hasCard: boolean }> {
    const program = await this.program();
    const result = await this.db.transaction(async (tx) => {
      // Lock the order so a Delivered press cannot slip between reading its status and linking.
      const [order] = await tx.select().from(demoOrder).where(eq(demoOrder.id, orderId)).for('update');
      if (!order) throw new LoyaltyError('no_card', 404);

      let card = await this.cardByToken(tx, cardToken);
      let newToken: string | null = null;
      if (!card && join && program.active) {
        newToken = makeToken();
        const [created] = await tx
          .insert(loyaltyCard)
          .values({ restaurantId: program.restaurantId, programId: program.id, tokenHash: hashToken(newToken) })
          .returning();
        card = created ?? null;
      }
      if (!card) return { state: this.toState(program, null), newToken: null, hasCard: false, changed: false };

      await tx.insert(orderCardLink).values({ orderId, cardId: card.id }).onConflictDoNothing();
      const [link] = await tx.select().from(orderCardLink).where(eq(orderCardLink.orderId, orderId)).limit(1);
      const mine = link?.cardId === card.id;
      let changed = Boolean(newToken);
      if (mine && EARNING.includes(order.status)) changed = (await this.earn(tx, orderId)) || changed;
      await tx.update(loyaltyCard).set({ lastUsedAt: new Date() }).where(eq(loyaltyCard.id, card.id));

      const [earned] = await tx
        .select({ id: stampEntry.id })
        .from(stampEntry)
        .where(and(eq(stampEntry.orderId, orderId), eq(stampEntry.kind, 'earn'), eq(stampEntry.cardId, card.id)))
        .limit(1);
      const state = this.toState(program, {
        ...(await this.cardState(tx, program, card.id)),
        order: !mine ? 'other_card' : earned ? 'earned' : 'pending',
      });
      return { state, newToken, hasCard: true, changed };
    });
    if (result.changed) this.nudge(orderId);
    return { state: result.state, newToken: result.newToken, hasCard: result.hasCard };
  }

  /** Staff view: the card this order is linked to, if any. */
  async forOrder(orderId: string): Promise<LoyaltyState> {
    const program = await this.program();
    const [link] = await this.db.select().from(orderCardLink).where(eq(orderCardLink.orderId, orderId)).limit(1);
    if (!link) return this.toState(program, null);
    return this.toState(program, await this.cardState(this.db, program, link.cardId));
  }

  /** Staff marks the reward as used: one full card comes off the balance and the card starts again. */
  async redeem(orderId: string): Promise<LoyaltyState> {
    const program = await this.program();
    const state = await this.db.transaction(async (tx) => {
      const [link] = await tx.select().from(orderCardLink).where(eq(orderCardLink.orderId, orderId)).limit(1);
      if (!link) throw new LoyaltyError('no_card', 409);
      // Lock the card so two presses cannot both see a full card.
      const [card] = await tx.select().from(loyaltyCard).where(eq(loyaltyCard.id, link.cardId)).for('update');
      if (!card) throw new LoyaltyError('no_card', 409);
      if ((await this.balance(tx, card.id)) < program.stampsRequired) throw new LoyaltyError('no_reward', 409);
      await tx.insert(stampEntry).values({
        restaurantId: card.restaurantId,
        cardId: card.id,
        orderId,
        kind: 'redeem',
        delta: -program.stampsRequired,
        idempotencyKey: `redeem:${makeToken()}`,
      });
      return this.toState(program, await this.cardState(tx, program, card.id));
    });
    this.nudge(orderId);
    return state;
  }

  /** "Delete my card": removes the card, its stamps and its order links for good. */
  async forget(orderId: string, cardToken: string | null): Promise<LoyaltyState> {
    const card = await this.cardByToken(this.db, cardToken);
    if (card) await this.db.delete(loyaltyCard).where(eq(loyaltyCard.id, card.id));
    this.nudge(orderId);
    return this.toState(await this.program(), null);
  }

  /** Delete cards nobody has opened for `inactiveDays` (stamps and links go with them). */
  async purgeInactive(now = Date.now()): Promise<void> {
    await this.db.delete(loyaltyCard).where(lt(loyaltyCard.lastUsedAt, new Date(now - this.inactiveDays * 86_400_000)));
  }

  /** Tell open guest and staff pages of this order to fetch the card again. Carries no data. */
  private nudge(orderId: string) {
    this.bus.publish(this.channelFor(orderId), { loyalty: true });
  }
}
