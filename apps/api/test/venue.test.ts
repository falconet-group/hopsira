import { afterEach, describe, expect, it } from 'vitest';
import { testApp } from './helpers.ts';

type T = Awaited<ReturnType<typeof testApp>>;
let t: T;
afterEach(async () => t?.close());

const API = '/api/v1/public/demo';
const post = (url: string, payload: object = {}, headers: Record<string, string> = {}) =>
  t.app.inject({ method: 'POST', url: `${API}${url}`, payload, headers });

async function venue(checkCode: boolean) {
  const res = await post('/venues', { locale: 'tr', checkCode });
  expect(res.statusCode).toBe(201);
  return res.json() as { slug: string; staffToken: string };
}
async function newOrder(staffToken: string, number?: number) {
  const res = await post(`/counter/${staffToken}/orders`, number ? { number } : {});
  return { res, body: res.json() as { order: { orderId: string; number: number; checkCode: string | null }; guestToken: string; staffToken: string } };
}
const setStatus = (staffToken: string, orderId: string, status: string) =>
  post(`/counter/${staffToken}/orders/${orderId}/status`, { status });
const lookup = (slug: string, payload: object) => post(`/venues/${slug}/lookup`, payload);

describe('counter QR: order numbers', () => {
  it('gives the next free number, takes a typed one, and refuses a number that is still open', async () => {
    t = await testApp();
    const v = await venue(false);
    expect((await newOrder(v.staffToken)).body.order.number).toBe(1);
    expect((await newOrder(v.staffToken)).body.order.number).toBe(2);

    const typed = await newOrder(v.staffToken, 57);
    expect(typed.res.statusCode).toBe(201);
    expect(typed.body.order).toMatchObject({ number: 57, checkCode: null });
    expect((await newOrder(v.staffToken)).body.order.number).toBe(58);

    const again = await newOrder(v.staffToken, 57);
    expect(again.res.statusCode).toBe(409);
    expect(again.res.json()).toEqual({ error: 'number_open' });

    // Once collected, the number is free again.
    await setStatus(v.staffToken, typed.body.order.orderId, 'ready');
    await setStatus(v.staffToken, typed.body.order.orderId, 'completed');
    expect((await newOrder(v.staffToken, 57)).res.statusCode).toBe(201);

    for (const bad of [0, 1000, 12.5]) expect((await newOrder(v.staffToken, bad || -1)).res.statusCode).toBe(400);

    const list = await t.app.inject({ url: `${API}/counter/${v.staffToken}` });
    expect(list.json().orders.map((o: { number: number }) => o.number).sort((a: number, b: number) => a - b)).toEqual([1, 2, 57, 57, 58]);
  });

  it('wraps from 999 to 1 and skips numbers still open', async () => {
    t = await testApp();
    const v = await venue(false);
    await newOrder(v.staffToken); // 1 stays open
    const two = await newOrder(v.staffToken); // 2 gets collected
    await setStatus(v.staffToken, two.body.order.orderId, 'ready');
    await setStatus(v.staffToken, two.body.order.orderId, 'completed');
    await newOrder(v.staffToken, 999);
    expect((await newOrder(v.staffToken)).body.order.number).toBe(2);
  });

  it('keeps one branch away from another', async () => {
    t = await testApp();
    const a = await venue(false);
    const b = await venue(false);
    const o = await newOrder(a.staffToken);
    expect((await newOrder(b.staffToken)).body.order.number).toBe(1);
    expect((await setStatus(b.staffToken, o.body.order.orderId, 'ready')).statusCode).toBe(404);
    expect((await t.app.inject({ url: `${API}/counter/${o.body.guestToken}` })).statusCode).toBe(404);
  });
});

describe('counter QR: the guest types the number', () => {
  it('opens the waiting page for an open order of today, and the order QR still works', async () => {
    t = await testApp();
    const v = await venue(true);
    const info = await t.app.inject({ url: `${API}/venues/${v.slug}` });
    expect(info.json()).toEqual({ slug: v.slug, needsCode: true });

    const o = await newOrder(v.staffToken);
    const code = o.body.order.checkCode!;
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{2}$/);

    const res = await lookup(v.slug, { number: o.body.order.number, code: code.toLowerCase() });
    expect(res.statusCode).toBe(200);
    const { guestToken, reduced } = res.json();
    expect(reduced).toBe(false);
    expect(guestToken).not.toBe(o.body.guestToken);

    const typed = await t.app.inject({ url: `${API}/guest/${guestToken}` });
    expect(typed.json()).toMatchObject({ orderId: o.body.order.orderId, number: o.body.order.number, status: 'waiting' });
    expect(typed.json().reduced).toBeUndefined();
    const byQr = await t.app.inject({ url: `${API}/guest/${o.body.guestToken}` });
    expect(byQr.json()).toMatchObject({ orderId: o.body.order.orderId });

    // Full session: "Geliyorum" and the stamp card work, and the stamp comes only at Delivered.
    const card = await post(`/guest/${guestToken}/loyalty`, { join: true });
    expect(card.statusCode).toBe(200);
    const cookie = String(card.headers['set-cookie']).split(';')[0]!;
    await setStatus(v.staffToken, o.body.order.orderId, 'ready');
    expect((await post(`/guest/${guestToken}/loyalty`, {}, { cookie })).json().card.stamps).toBe(0);
    expect((await post(`/guest/${guestToken}/ack`)).statusCode).toBe(200);
    await setStatus(v.staffToken, o.body.order.orderId, 'completed');
    expect((await post(`/guest/${guestToken}/loyalty`, {}, { cookie })).json().card.stamps).toBe(1);
  });

  it('answers a wrong number and a wrong check code the same way', async () => {
    t = await testApp();
    const v = await venue(true);
    const o = await newOrder(v.staffToken);
    const wrongCode = o.body.order.checkCode === 'AA' ? 'BB' : 'AA';
    const a = await lookup(v.slug, { number: o.body.order.number, code: wrongCode });
    const b = await lookup(v.slug, { number: 500, code: wrongCode });
    const c = await lookup(v.slug, { number: o.body.order.number });
    for (const r of [a, b, c]) {
      expect(r.statusCode).toBe(404);
      expect(r.json()).toEqual({ error: 'not_found' });
    }
    expect((await lookup('demo-nosuchxx', { number: 1 })).statusCode).toBe(404);
    expect((await lookup(v.slug, { number: 'abc' })).statusCode).toBe(400);
  });

  it('number only: a reduced session that can watch but not answer or claim a stamp', async () => {
    t = await testApp();
    const v = await venue(false);
    expect((await t.app.inject({ url: `${API}/venues/${v.slug}` })).json().needsCode).toBe(false);
    const o = await newOrder(v.staffToken);
    const res = await lookup(v.slug, { number: o.body.order.number });
    expect(res.json().reduced).toBe(true);
    const token = res.json().guestToken as string;

    expect((await t.app.inject({ url: `${API}/guest/${token}` })).json()).toMatchObject({ status: 'waiting', reduced: true });
    expect((await post(`/guest/${token}/loyalty`, { join: true })).statusCode).toBe(403);
    await setStatus(v.staffToken, o.body.order.orderId, 'ready');
    expect((await t.app.inject({ url: `${API}/guest/${token}` })).json().status).toBe('ready');
    const ack = await post(`/guest/${token}/ack`);
    expect(ack.statusCode).toBe(403);
    expect(ack.json()).toEqual({ error: 'reduced' });
    // The order's own QR stays a full session.
    expect((await post(`/guest/${o.body.guestToken}/ack`)).statusCode).toBe(200);

    // Turning check codes on at the counter asks the next guest for the code.
    const set = await post(`/counter/${v.staffToken}/settings`, { policy: 'with_code' });
    expect(set.json().policy).toBe('with_code');
    expect(set.json().orders[0].checkCode).toMatch(/^.{2}$/);
    expect((await lookup(v.slug, { number: o.body.order.number })).statusCode).toBe(404);
  });

  it('says so when the order was collected, or belongs to another day', async () => {
    let clock = Date.parse('2026-12-19T10:00:00+03:00');
    t = await testApp({}, { now: () => clock });
    const v = await venue(false);
    const done = await newOrder(v.staffToken);
    await setStatus(v.staffToken, done.body.order.orderId, 'ready');
    await setStatus(v.staffToken, done.body.order.orderId, 'completed');
    const collected = await lookup(v.slug, { number: done.body.order.number });
    expect(collected.statusCode).toBe(410);
    expect(collected.json()).toEqual({ error: 'collected' });

    const open = await newOrder(v.staffToken);
    // 04:30 the next morning is still the same business day; 05:30 is the next one.
    clock = Date.parse('2026-12-20T04:30:00+03:00');
    expect((await lookup(v.slug, { number: open.body.order.number })).statusCode).toBe(200);
    clock = Date.parse('2026-12-20T05:30:00+03:00');
    const old = await lookup(v.slug, { number: open.body.order.number });
    expect(old.statusCode).toBe(410);
    expect(old.json()).toEqual({ error: 'other_day' });
    // The new day starts again at 1, and yesterday's orders are off the counter list.
    expect((await t.app.inject({ url: `${API}/counter/${v.staffToken}` })).json().orders).toEqual([]);
    const first = await newOrder(v.staffToken);
    expect(first.body.order.number).toBe(1);
    expect((await lookup(v.slug, { number: 1 })).statusCode).toBe(200);
  });

  it('makes a guesser wait after five wrong tries in a minute, per browser', async () => {
    t = await testApp();
    const v = await venue(false);
    const o = await newOrder(v.staffToken);
    const guesser = { clientKey: 'guesser-0001' };
    for (let i = 0; i < 5; i++) expect((await lookup(v.slug, { number: 900 + i, ...guesser })).statusCode).toBe(404);
    const blocked = await lookup(v.slug, { number: o.body.order.number, ...guesser });
    expect(blocked.statusCode).toBe(429);
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    // Another guest at the same branch is not held up, and right answers never count as wrong.
    const other = { clientKey: 'another-guest-1' };
    for (let i = 0; i < 6; i++) expect((await lookup(v.slug, { number: o.body.order.number, ...other })).statusCode).toBe(200);
  });

  it('limits all tries from one address', async () => {
    t = await testApp();
    const v = await venue(false);
    const o = await newOrder(v.staffToken);
    let last = 200;
    for (let i = 0; i < 31; i++) last = (await lookup(v.slug, { number: o.body.order.number, clientKey: `client-key-${i}` })).statusCode;
    expect(last).toBe(429);
  });
});
