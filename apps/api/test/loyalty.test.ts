import { afterEach, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { eq } from 'drizzle-orm';
import { loyaltyCard, orderCardLink, stampEntry } from '@hopsira/db';
import { testApp } from './helpers.ts';

type T = Awaited<ReturnType<typeof testApp>>;
let t: T;
afterEach(async () => t?.close());

const API = '/api/v1/public/demo';

async function order(app: T['app']) {
  const res = await app.inject({ method: 'POST', url: `${API}/orders`, payload: { locale: 'tr' } });
  return res.json() as { orderId: string; guestToken: string; staffToken: string };
}

/** A phone: keeps the card cookie between requests, like a browser. */
function phone(app: T['app']) {
  let cookie = '';
  const keep = (res: { headers: Record<string, unknown> }) => {
    const set = res.headers['set-cookie'];
    if (typeof set === 'string') cookie = set.includes('Max-Age=0') ? '' : (set.split(';')[0] ?? '');
  };
  return {
    get cookie() {
      return cookie;
    },
    async sync(guestToken: string, join = false) {
      const res = await app.inject({ method: 'POST', url: `${API}/guest/${guestToken}/loyalty`, payload: { join }, headers: cookie ? { cookie } : {} });
      keep(res);
      return res;
    },
    async forget(guestToken: string) {
      const res = await app.inject({ method: 'DELETE', url: `${API}/guest/${guestToken}/loyalty`, headers: cookie ? { cookie } : {} });
      keep(res);
      return res;
    },
  };
}

const setStatus = (app: T['app'], staffToken: string, status: string) =>
  app.inject({ method: 'POST', url: `${API}/staff/${staffToken}/status`, payload: { status } });
const redeem = (app: T['app'], staffToken: string) =>
  app.inject({ method: 'POST', url: `${API}/staff/${staffToken}/loyalty/redeem` });
const staffCard = async (app: T['app'], staffToken: string) =>
  (await app.inject({ url: `${API}/staff/${staffToken}/loyalty` })).json();

/** One full visit on this phone: order, open the guest page, staff press Ready and then Delivered. */
async function visit(app: T['app'], p: ReturnType<typeof phone>) {
  const o = await order(app);
  await p.sync(o.guestToken, true);
  await setStatus(app, o.staffToken, 'ready');
  await setStatus(app, o.staffToken, 'completed');
  return o;
}

describe('stamp card', () => {
  it('shows no card until the guest starts one, and asks for no personal data', async () => {
    t = await testApp();
    const p = phone(t.app);
    const o = await order(t.app);
    const before = await p.sync(o.guestToken);
    expect(before.json()).toEqual({ stampsRequired: 8, rewardText: null, card: null });
    expect(before.headers['set-cookie']).toBeUndefined();

    const joined = await p.sync(o.guestToken, true);
    expect(joined.json().card).toEqual({ stamps: 0, rewardReady: false, order: 'pending' });
    const set = String(joined.headers['set-cookie']);
    // The cookie lasts as long as an unused card is kept: 60 days.
    expect(set).toMatch(/^hopsira_card=[A-Za-z0-9_-]{32}; Path=\/api\/v1\/public\/demo\/guest; Max-Age=5184000; HttpOnly; SameSite=Lax$/);

    // Only a hash of the card token is stored, and nothing about the person.
    const [card] = await t.db.select().from(loyaltyCard);
    expect(Object.keys(card!).sort()).toEqual(['createdAt', 'id', 'lastUsedAt', 'programId', 'restaurantId', 'status', 'tokenHash']);
    expect(set).not.toContain(card!.tokenHash);
  });

  it('adds one stamp when the order is marked Delivered, not at Ready, decided by the server', async () => {
    t = await testApp();
    const p = phone(t.app);
    const o = await order(t.app);
    await p.sync(o.guestToken, true);
    await setStatus(t.app, o.staffToken, 'preparing');
    expect((await p.sync(o.guestToken)).json().card).toMatchObject({ stamps: 0, order: 'pending' });

    await setStatus(t.app, o.staffToken, 'ready');
    await t.app.inject({ method: 'POST', url: `${API}/guest/${o.guestToken}/ack` });
    expect((await p.sync(o.guestToken)).json().card).toMatchObject({ stamps: 0, order: 'pending' });
    expect(await t.db.select().from(stampEntry)).toHaveLength(0);

    await setStatus(t.app, o.staffToken, 'completed');
    expect((await p.sync(o.guestToken)).json().card).toEqual({ stamps: 1, rewardReady: false, order: 'earned' });
    expect(await staffCard(t.app, o.staffToken)).toMatchObject({ card: { stamps: 1, rewardReady: false } });
  });

  it('never gives the same order two stamps: refresh, reconnect, a second Delivered press, a second phone', async () => {
    t = await testApp();
    const p = phone(t.app);
    const o = await visit(t.app, p);
    for (let i = 0; i < 5; i++) await p.sync(o.guestToken, i % 2 === 0); // refreshes and reconnects
    expect((await setStatus(t.app, o.staffToken, 'completed')).statusCode).toBe(409);
    expect((await p.sync(o.guestToken)).json().card).toMatchObject({ stamps: 1, order: 'earned' });

    // Someone else opens the same order link: their card gets nothing from it.
    const other = phone(t.app);
    expect((await other.sync(o.guestToken, true)).json().card).toEqual({ stamps: 0, rewardReady: false, order: 'other_card' });
    expect(await t.db.select().from(stampEntry)).toHaveLength(1);
    expect(await t.db.select().from(orderCardLink)).toHaveLength(1);
  });

  it('holds when requests race: many joins and a Delivered press at once still make one stamp', async () => {
    t = await testApp();
    const p = phone(t.app);
    const o = await order(t.app);
    await p.sync(o.guestToken, true);
    await setStatus(t.app, o.staffToken, 'ready');
    await Promise.all([
      p.sync(o.guestToken),
      setStatus(t.app, o.staffToken, 'completed'),
      p.sync(o.guestToken),
      p.sync(o.guestToken),
    ]);
    expect((await p.sync(o.guestToken)).json().card).toMatchObject({ stamps: 1 });
    expect(await t.db.select().from(stampEntry)).toHaveLength(1);
  });

  it('still stamps a card started after the order was already Delivered', async () => {
    t = await testApp();
    const p = phone(t.app);
    const o = await order(t.app);
    await setStatus(t.app, o.staffToken, 'ready');
    await setStatus(t.app, o.staffToken, 'completed');
    expect((await p.sync(o.guestToken, true)).json().card).toEqual({ stamps: 1, rewardReady: false, order: 'earned' });
  });

  it('remembers the returning phone across orders, and a phone without the cookie starts from zero', async () => {
    t = await testApp();
    const p = phone(t.app);
    await visit(t.app, p);
    await visit(t.app, p);
    const third = await order(t.app);
    // No tap needed on a return visit: the cookie links the new order by itself.
    expect((await p.sync(third.guestToken)).json().card).toEqual({ stamps: 2, rewardReady: false, order: 'pending' });

    // Cleared browser = a phone we have never seen.
    const cleared = phone(t.app);
    const fourth = await order(t.app);
    expect((await cleared.sync(fourth.guestToken)).json().card).toBeNull();
  });

  it('fills the card, lets only staff mark the reward used, then starts again', async () => {
    t = await testApp({ DEMO_ORDER_LIMIT_PER_HOUR: '100' });
    const p = phone(t.app);
    let last = await order(t.app);
    for (let i = 0; i < 8; i++) last = await visit(t.app, p);
    expect((await p.sync(last.guestToken)).json().card).toEqual({ stamps: 8, rewardReady: true, order: 'earned' });

    // A guest token cannot redeem.
    expect((await redeem(t.app, last.guestToken)).statusCode).toBe(404);

    const used = await redeem(t.app, last.staffToken);
    expect(used.json().card).toEqual({ stamps: 0, rewardReady: false });
    expect((await redeem(t.app, last.staffToken)).statusCode).toBe(409); // double press
    expect((await redeem(t.app, last.staffToken)).json()).toEqual({ error: 'no_reward' });
    expect((await p.sync(last.guestToken)).json().card).toMatchObject({ stamps: 0, rewardReady: false });

    // The next visit starts the new card.
    const next = await visit(t.app, p);
    expect((await p.sync(next.guestToken)).json().card).toMatchObject({ stamps: 1, rewardReady: false });
  });

  it('carries a stamp earned while the reward waits over to the next card', async () => {
    t = await testApp({ DEMO_LOYALTY_STAMPS: '3', DEMO_ORDER_LIMIT_PER_HOUR: '100' });
    const p = phone(t.app);
    let last = await order(t.app);
    for (let i = 0; i < 4; i++) last = await visit(t.app, p);
    expect((await p.sync(last.guestToken)).json()).toMatchObject({ stampsRequired: 3, card: { stamps: 4, rewardReady: true } });
    expect((await redeem(t.app, last.staffToken)).json().card).toEqual({ stamps: 1, rewardReady: false });
  });

  it('refuses to redeem when no card is linked to the order', async () => {
    t = await testApp();
    const o = await order(t.app);
    expect(await staffCard(t.app, o.staffToken)).toMatchObject({ card: null });
    const res = await redeem(t.app, o.staffToken);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toEqual({ error: 'no_card' });
  });

  it('takes the stamp count and the reward wording from the venue settings', async () => {
    t = await testApp({ DEMO_LOYALTY_STAMPS: '5', DEMO_LOYALTY_REWARD: 'Tatlı bizden' });
    const o = await order(t.app);
    expect((await phone(t.app).sync(o.guestToken)).json()).toEqual({ stampsRequired: 5, rewardText: { default: 'Tatlı bizden' }, card: null });
    await t.close();
    t = await testApp({ DEMO_LOYALTY_STAMPS: '500' });
    const o2 = await order(t.app);
    expect((await phone(t.app).sync(o2.guestToken)).json().stampsRequired).toBe(30);
  });

  it('deletes the card and its stamps when the guest asks, and clears the cookie', async () => {
    t = await testApp();
    const p = phone(t.app);
    const o = await visit(t.app, p);
    const res = await p.forget(o.guestToken);
    expect(res.json().card).toBeNull();
    expect(String(res.headers['set-cookie'])).toContain('Max-Age=0');
    expect(p.cookie).toBe('');
    expect(await t.db.select().from(loyaltyCard)).toHaveLength(0);
    expect(await t.db.select().from(stampEntry)).toHaveLength(0);
    expect(await t.db.select().from(orderCardLink)).toHaveLength(0);
    expect((await p.sync(o.guestToken)).json().card).toBeNull();
  });

  it('ignores a made-up card cookie and removes it', async () => {
    t = await testApp();
    const o = await order(t.app);
    const res = await t.app.inject({
      method: 'POST',
      url: `${API}/guest/${o.guestToken}/loyalty`,
      payload: {},
      headers: { cookie: `hopsira_card=${'z'.repeat(32)}` },
    });
    expect(res.json().card).toBeNull();
    expect(String(res.headers['set-cookie'])).toContain('Max-Age=0');
  });

  it('deletes cards nobody has opened for 60 days, with their stamps', async () => {
    t = await testApp();
    const active = phone(t.app);
    const stale = phone(t.app);
    await visit(t.app, active);
    await visit(t.app, stale);
    const cards = await t.db.select().from(loyaltyCard);
    await t.db
      .update(loyaltyCard)
      .set({ lastUsedAt: new Date(Date.now() - 61 * 86_400_000) })
      .where(eq(loyaltyCard.id, cards[1]!.id));
    // 59 days is still inside the period: that card stays.
    await t.db
      .update(loyaltyCard)
      .set({ lastUsedAt: new Date(Date.now() - 59 * 86_400_000) })
      .where(eq(loyaltyCard.id, cards[0]!.id));
    await t.loyalty.purgeInactive();
    expect((await t.db.select().from(loyaltyCard)).map((c) => c.id)).toEqual([cards[0]!.id]);
    expect(await t.db.select().from(stampEntry)).toHaveLength(1);
  });

  it('tells open guest and staff pages to fetch the card again, without sending card data', async () => {
    t = await testApp();
    await t.app.listen({ port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${(t.app.server.address() as AddressInfo).port}${API}`;
    const p = phone(t.app);
    const o = await order(t.app);
    const ac = new AbortController();
    const res = await fetch(`${base}/staff/${o.staffToken}/stream`, { signal: ac.signal });
    const reader = res.body!.getReader();
    let text = '';
    const until = async (needle: string) => {
      while (!text.includes(needle)) {
        const { value, done } = await reader.read();
        if (done) break;
        text += new TextDecoder().decode(value);
      }
    };
    await until('ready-to-stream');
    await p.sync(o.guestToken, true);
    await until('event: loyalty');
    ac.abort();
    expect(text).toContain('event: loyalty\ndata: {}');
  });

  it('answers 404 for unknown order links', async () => {
    t = await testApp();
    const bad = 'a'.repeat(32);
    expect((await t.app.inject({ method: 'POST', url: `${API}/guest/${bad}/loyalty`, payload: {} })).statusCode).toBe(404);
    expect((await t.app.inject({ url: `${API}/staff/${bad}/loyalty` })).statusCode).toBe(404);
  });
});
