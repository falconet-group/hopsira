import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DemoOrderState, HistoryResponse, MonthReport, PanelState } from '@hopsira/contracts';
import { memoryMailer } from '../src/lib/mailer.ts';
import { businessDayOf } from '../src/lib/business-day.ts';
import { OrderNumber } from '@hopsira/contracts';
import { findOrderNumber, readOrderNumber } from '../src/modules/cashier/intake.ts';
import { testApp } from './helpers.ts';

type T = Awaited<ReturnType<typeof testApp>>;
let t: T;
vi.setConfig({ testTimeout: 40_000 });
afterEach(async () => {
  await t?.close();
  t = undefined as unknown as T;
});

const ADMIN = 'test-admin-key-0123456789abcdef';
const V1 = '/api/v1';
const admin = { authorization: `Bearer ${ADMIN}` };

interface Cafe {
  slug: string;
  pin: string;
  intakeKey: string;
  cookie: string;
}

async function start(extra: Parameters<typeof testApp>[1] = {}, env: Record<string, string> = {}) {
  t = await testApp({ HOPSIRA_ADMIN_KEY: ADMIN, ...env }, extra);
}

async function cafe(body: object = {}, signIn = true): Promise<Cafe> {
  const res = await t.app.inject({ method: 'POST', url: `${V1}/admin/cafes`, headers: admin, payload: { name: 'Kahve Durağı', ownerEmail: 'sahip@example.com', ...body } });
  expect(res.statusCode).toBe(201);
  const made = res.json() as { slug: string; pin: string; intakeKey: string };
  return { ...made, cookie: signIn ? await login(made.slug, made.pin) : '' };
}

async function login(slug: string, pin: string): Promise<string> {
  const res = await t.app.inject({ method: 'POST', url: `${V1}/cashier/${slug}/session`, payload: { pin } });
  expect(res.statusCode).toBe(200);
  const set = String(res.headers['set-cookie']);
  expect(set).toContain('HttpOnly');
  expect(set).toContain(`Path=/api/v1/cashier/${slug}`);
  return set.split(';')[0]!;
}

const call = (c: Cafe, method: 'GET' | 'POST', path: string, payload?: object) =>
  t.app.inject({ method, url: `${V1}/cashier/${c.slug}${path}`, headers: { cookie: c.cookie }, ...(payload ? { payload } : {}) });
const state = async (c: Cafe) => (await call(c, 'GET', '/state')).json() as PanelState;
async function add(c: Cafe, payload: object = {}) {
  const res = await call(c, 'POST', '/orders', payload);
  expect(res.statusCode).toBe(201);
  return res.json() as { order: PanelState['orders'][number]; guestToken: string };
}
const guest = async (token: string) => (await t.app.inject({ url: `${V1}/public/demo/guest/${token}` })).json() as DemoOrderState;
const intake = (c: Cafe, payload: object, key = c.intakeKey) =>
  t.app.inject({ method: 'POST', url: `${V1}/intake/${c.slug}/receipts`, headers: { authorization: `Bearer ${key}` }, payload });

/** Istanbul is UTC+3 all year. */
const istanbul = (iso: string) => Date.parse(`${iso}+03:00`);

describe('cashier panel: sign-in', () => {
  it('needs the cafe PIN, keeps cafes apart and locks after wrong tries', async () => {
    await start();
    const a = await cafe();
    const b = await cafe({ name: 'Başka Kafe' });

    expect((await t.app.inject({ url: `${V1}/cashier/${a.slug}/state` })).statusCode).toBe(401);
    // Another cafe's device cookie does not open this cafe.
    expect((await t.app.inject({ url: `${V1}/cashier/${a.slug}/state`, headers: { cookie: b.cookie } })).statusCode).toBe(401);
    expect((await call(a, 'GET', '/state')).statusCode).toBe(200);

    const made = await add(a, { number: 12 });
    // Another cafe cannot touch the order, even with its id.
    const other = await call(b, 'POST', `/orders/${made.order.orderId}/status`, { status: 'ready' });
    expect(other.statusCode).toBe(404);

    const info = (await t.app.inject({ url: `${V1}/cashier/${a.slug}` })).json();
    expect(info).toEqual({ slug: a.slug, name: 'Kahve Durağı', signedIn: false });

    for (let i = 0; i < 5; i++) {
      const wrong = await t.app.inject({ method: 'POST', url: `${V1}/cashier/${a.slug}/session`, payload: { pin: '000000' === a.pin ? '111111' : '000000' } });
      expect(wrong.statusCode).toBe(401);
    }
    // Sixth try within 15 minutes is refused before the PIN is looked at, even when right.
    const locked = await t.app.inject({ method: 'POST', url: `${V1}/cashier/${a.slug}/session`, payload: { pin: a.pin } });
    expect(locked.statusCode).toBe(429);

    // Signing out ends this device only.
    await t.app.inject({ method: 'DELETE', url: `${V1}/cashier/${b.slug}/session`, headers: { cookie: b.cookie } });
    expect((await call(b, 'GET', '/state')).statusCode).toBe(401);
  });

  it('has no admin routes without the admin key, and refuses a wrong one', async () => {
    t = await testApp();
    expect((await t.app.inject({ method: 'POST', url: `${V1}/admin/cafes`, headers: admin, payload: { name: 'X Kafe' } })).statusCode).toBe(404);
    await t.close();
    await start();
    const res = await t.app.inject({ method: 'POST', url: `${V1}/admin/cafes`, headers: { authorization: 'Bearer wrong-key-wrong-key-wrong-key' }, payload: { name: 'X Kafe' } });
    expect(res.statusCode).toBe(401);
  });
});

describe('cashier panel: order lifecycle', () => {
  it('adds by hand, moves the ready time, rings the guest, rings again and closes', async () => {
    await start();
    const c = await cafe();
    expect((await state(c)).defaultPrepMinutes).toBe(5);

    const auto = await add(c);
    expect(auto.order).toMatchObject({ number: 1, source: 'issued', status: 'waiting', note: null });
    const typed = await add(c, { number: 57, note: '  2 latte ', etaMinutes: 10 });
    expect(typed.order).toMatchObject({ number: 57, source: 'typed', note: '2 latte' });
    expect((await call(c, 'POST', '/orders', { number: 57 })).json()).toEqual({ error: 'number_open' });
    // The order number is digits only: letters are refused, not trimmed into another number.
    for (const bad of ['A58', '58b', '5 8', '1e2']) expect((await call(c, 'POST', '/orders', { number: bad })).statusCode).toBe(400);

    // Default ready time 5 minutes; the typed one asked for 10.
    const eta = (o: { etaAt?: string; createdAt: string }) => Math.round((Date.parse(o.etaAt!) - Date.parse(o.createdAt)) / 1000);
    expect(eta(auto.order)).toBe(300);
    expect(eta(typed.order)).toBe(600);

    // +5 minutes: the guest's page gets the new time as a live event.
    const plus = await call(c, 'POST', `/orders/${auto.order.orderId}/eta`, { addMinutes: 5 });
    expect(plus.statusCode).toBe(200);
    expect(eta(plus.json())).toBe(600);
    const g1 = await guest(auto.guestToken);
    expect(g1.etaSeconds).toBe(600);
    expect((await t.demo.eventsAfter(auto.order.orderId, 0)).map((e) => e.type)).toEqual(['order.eta']);

    // A set time counts from now.
    const set = await call(c, 'POST', `/orders/${auto.order.orderId}/eta`, { minutesFromNow: 20 });
    const setEta = eta(set.json());
    expect(setEta).toBeGreaterThanOrEqual(1199);
    expect(setEta).toBeLessThanOrEqual(1202);
    expect((await call(c, 'POST', `/orders/${auto.order.orderId}/eta`, { minutesFromNow: 0 })).statusCode).toBe(400);
    expect((await call(c, 'POST', `/orders/${auto.order.orderId}/eta`, { addMinutes: 5, minutesFromNow: 5 })).statusCode).toBe(400);

    // The note is the cashier's: the guest never gets it.
    expect(JSON.stringify(await guest(typed.guestToken))).not.toContain('latte');

    // Ready: the same path as before rings the guest.
    const ready = await call(c, 'POST', `/orders/${auto.order.orderId}/status`, { status: 'ready' });
    expect(ready.json()).toMatchObject({ status: 'ready' });
    const g2 = await guest(auto.guestToken);
    expect(g2.status).toBe('ready');
    expect(g2.readyAt).not.toBeNull();
    // The ready time cannot move once the order is Ready.
    expect((await call(c, 'POST', `/orders/${auto.order.orderId}/eta`, { addMinutes: 5 })).statusCode).toBe(409);

    // Ring again: not before Ready, not within seconds of the last ring.
    expect((await call(c, 'POST', `/orders/${typed.order.orderId}/ring`)).json()).toEqual({ error: 'not_ready' });
    expect((await call(c, 'POST', `/orders/${auto.order.orderId}/ring`)).json()).toEqual({ error: 'too_soon' });

    // The guest said "Geliyorum" and then did not come.
    await t.app.inject({ method: 'POST', url: `${V1}/public/demo/guest/${auto.guestToken}/ack` });
    expect((await guest(auto.guestToken)).acknowledgedAt).not.toBeNull();
    const row = await t.demo.find('guest', auto.guestToken);
    const rung = await t.demo.ringAgain({ ...row, readyAt: new Date(Date.now() - 60_000) });
    expect(rung.rungAt).not.toBeNull();
    const g3 = await guest(auto.guestToken);
    expect(g3.rungAt).not.toBeNull();
    expect(g3.acknowledgedAt).toBeNull(); // the Ready card comes back
    expect((await t.demo.eventsAfter(auto.order.orderId, 0)).at(-1)?.type).toBe('order.ring');

    const done = await call(c, 'POST', `/orders/${auto.order.orderId}/status`, { status: 'completed' });
    expect(done.json()).toMatchObject({ status: 'completed' });

    const s = await state(c);
    expect(s.today.orders).toBe(2);
    expect(s.today.readyCount).toBe(1);
    expect(s.today.avgWaitSeconds).not.toBeNull();
    expect(s.orders.map((o) => [o.number, o.status])).toEqual([
      [57, 'waiting'],
      [1, 'completed'],
    ]);
  });

  it('tells every open panel of the cafe about a change, and no other cafe', async () => {
    await start();
    const a = await cafe();
    const b = await cafe({ name: 'Başka Kafe' });
    const seen: string[] = [];
    const { venueChannel } = await import('../src/modules/demo/service.ts');
    const ids = new Map<string, string>();
    for (const c of [a, b]) {
      const v = await t.app.inject({ url: `${V1}/public/demo/venues/${c.slug}` });
      expect(v.statusCode).toBe(200);
    }
    const { demoVenue } = await import('@hopsira/db');
    for (const v of await t.db.select().from(demoVenue)) ids.set(v.slug, v.id);
    t.bus.subscribe(venueChannel(ids.get(a.slug)!), () => seen.push('a'));
    t.bus.subscribe(venueChannel(ids.get(b.slug)!), () => seen.push('b'));

    const made = await add(a);
    await call(a, 'POST', `/orders/${made.order.orderId}/eta`, { addMinutes: 5 });
    await call(a, 'POST', `/orders/${made.order.orderId}/status`, { status: 'ready' });
    await t.app.inject({ method: 'POST', url: `${V1}/public/demo/guest/${made.guestToken}/ack` });
    expect(seen).toEqual(['a', 'a', 'a', 'a']);
  });

  it('lets a guest reach a cafe order from the counter QR by its number', async () => {
    await start();
    const c = await cafe();
    await add(c, { number: 41 });
    const looked = await t.app.inject({ method: 'POST', url: `${V1}/public/demo/venues/${c.slug}/lookup`, payload: { number: 41 } });
    expect(looked.statusCode).toBe(200);
    const { guestToken } = looked.json() as { guestToken: string };
    expect((await guest(guestToken)).number).toBe(41);
  });
});

describe('cashier panel: daily total and rollover', () => {
  it('resets the counter at 04:00 Istanbul and keeps each day', async () => {
    let clock = istanbul('2027-03-10T23:30:00');
    await start({ now: () => clock });
    const c = await cafe();
    expect((await state(c)).dayCutoff).toBe('04:00');

    await add(c);
    await add(c);
    expect(await state(c)).toMatchObject({ businessDay: '2027-03-10', today: { orders: 2 } });

    // Past midnight the cafe is still in the same day; numbers keep counting up.
    clock = istanbul('2027-03-11T03:59:00');
    expect((await add(c)).order.number).toBe(3);
    const late = await state(c);
    expect(late).toMatchObject({ businessDay: '2027-03-10', today: { orders: 3 } });
    expect(late.today.hourly[23]).toBe(2);
    expect(late.today.hourly[3]).toBe(1);

    // 04:00: a new day. The counter and the list start again, numbers start at 1.
    clock = istanbul('2027-03-11T04:00:00');
    const fresh = await state(c);
    expect(fresh).toMatchObject({ businessDay: '2027-03-11', today: { orders: 0 }, orders: [] });
    expect((await add(c)).order.number).toBe(1);
    expect((await state(c)).today.orders).toBe(1);

    // Yesterday's total is saved.
    const history = (await call(c, 'GET', '/history')).json() as HistoryResponse;
    expect(history.days.map((d) => [d.businessDay, d.orders])).toEqual([
      ['2027-03-11', 1],
      ['2027-03-10', 3],
    ]);
  });

  it('follows each cafe’s own rollover hour; the demo counter keeps 05:00', async () => {
    expect(businessDayOf(istanbul('2027-03-11T04:30:00'))).toBe('2027-03-10');
    expect(businessDayOf(istanbul('2027-03-11T04:30:00'), 'Europe/Istanbul', 240)).toBe('2027-03-11');
    expect(businessDayOf(istanbul('2027-03-11T00:10:00'), 'Europe/Istanbul', 0)).toBe('2027-03-11');
    const clock = istanbul('2027-03-11T05:30:00');
    await start({ now: () => clock });
    const c = await cafe({ dayCutoff: '06:00' });
    expect((await state(c)).businessDay).toBe('2027-03-10');
  });
});

describe('cashier panel: printed orders', () => {
  const ESC = '\x1b';
  const GS = '\x1d';
  /** A till receipt as the printer gets it: init, centred double-size title, Turkish text in code page 1254, cut. */
  const receipt = (n: number) =>
    Buffer.concat([
      Buffer.from(`${ESC}@${ESC}a\x01${GS}!\x11`, 'latin1'),
      Buffer.from([0x4b, 0x41, 0x48, 0x56, 0x45, 0x20, 0x44, 0x55, 0x52, 0x41, 0xd0, 0x49, 0x0a]), // KAHVE DURAĞI
      Buffer.from(`${GS}!\x00${ESC}a\x00`, 'latin1'),
      Buffer.from([0x53, 0xdd, 0x50, 0x41, 0x52, 0xdd, 0xde, 0x20, 0x4e, 0x4f, 0x3a, 0x20]), // SİPARİŞ NO:
      Buffer.from(`${n}\n2 x Latte        180,00\nTOPLAM           180,00\n${ESC}d\x03${GS}V\x42\x00`, 'latin1'),
    ]).toString('base64');

  it('reads the order number from text, from raw printer bytes and with a cafe’s own pattern', () => {
    expect(findOrderNumber('Sipariş No: 57\nLatte')).toBe(57);
    expect(findOrderNumber('SIRA NO 8')).toBe(8);
    expect(findOrderNumber('Order #112')).toBe(112);
    expect(findOrderNumber('Z RAPORU\nTOPLAM 1.250,00')).toBeNull();
    expect(findOrderNumber('MASA/PAKET: A-33', 'PAKET:\\s*A-(\\d+)')).toBe(33);
    // Digits only: a series prefix and leading zeros on the receipt are dropped, not guessed around.
    expect(readOrderNumber('Sipariş No: A-057')).toEqual({ number: 57, printedAs: 'A-057' });
    expect(readOrderNumber('SIRA NO: B12')).toEqual({ number: 12, printedAs: 'B12' });
    expect(readOrderNumber('Fiş No: 0042')).toEqual({ number: 42, printedAs: '0042' });
    expect(readOrderNumber('Sipariş No: 57')).toEqual({ number: 57, printedAs: null });
    expect(readOrderNumber('PAKET: A-33', 'PAKET:\\s*(\\S+)')).toEqual({ number: 33, printedAs: 'A-33' });
    expect(findOrderNumber('Sipariş notu: 2 latte')).toBeNull();
    expect(OrderNumber.safeParse('057').data).toBe(57);
    for (const bad of ['A57', '57b', '5 7', '1e2', '-5', '5.0', '', '0', '1000', 5.5]) expect(OrderNumber.safeParse(bad).success).toBe(false);
  });

  it('turns a print job into a running order once, however often it arrives', async () => {
    await start();
    const c = await cafe();

    expect((await intake(c, { text: 'Sipariş No: 57' }, 'x'.repeat(32))).statusCode).toBe(401);
    const other = await cafe({ name: 'Başka Kafe' }, false);
    expect((await intake(c, { text: 'Sipariş No: 57' }, other.intakeKey)).statusCode).toBe(401);

    const first = await intake(c, { rawBase64: receipt(57), externalId: 'job-1' });
    expect(first.statusCode).toBe(201);
    expect(first.json()).toMatchObject({ duplicate: false, order: { number: 57, source: 'printer', status: 'waiting' } });

    // The agent retries the same job; the cashier reprints the receipt.
    expect((await intake(c, { rawBase64: receipt(57), externalId: 'job-1' })).json()).toMatchObject({ duplicate: true });
    expect((await intake(c, { rawBase64: receipt(57), externalId: 'job-2' })).json()).toMatchObject({ duplicate: true });

    expect((await intake(c, { text: 'Z RAPORU' })).statusCode).toBe(422);
    // Letters never get into an order number: refused from the agent, dropped from a printed label.
    expect((await intake(c, { number: 'A59' })).statusCode).toBe(400);
    expect((await intake(c, { text: 'Sipariş No: A-057' })).json()).toMatchObject({ duplicate: true, order: { number: 57 } });
    expect((await intake(c, { number: 58, note: 'paket' })).statusCode).toBe(201);
    expect((await intake(c, {})).statusCode).toBe(400);

    const s = await state(c);
    expect(s.orders.map((o) => [o.number, o.source])).toEqual([
      [58, 'printer'],
      [57, 'printer'],
    ]);
    expect(s.today).toMatchObject({ orders: 2, printer: 2, manual: 0 });
    expect(s.intakeLastAt).not.toBeNull();

    // The printed order runs like any other: Ready from the panel.
    const ready = await call(c, 'POST', `/orders/${s.orders[1]!.orderId}/status`, { status: 'ready' });
    expect(ready.json()).toMatchObject({ status: 'ready', number: 57 });
  });
});

describe('cashier panel: monthly report', () => {
  it('sends last month once, to the owner with a copy to Hopsira, with days, wait and busy hours', async () => {
    let clock = istanbul('2027-02-27T10:15:00');
    const mailer = memoryMailer();
    await start({ now: () => clock, mailer }, { REPORT_COPY_TO: 'rapor@hopsira.test' });
    const c = await cafe();
    // The cafe exists since the real today, so January is due first: an empty report.
    expect(await t.reports.runDue()).toEqual([{ slug: c.slug, month: '2027-01', sent: true, error: null }]);
    expect(mailer.sent.pop()?.subject).toContain('(0 sipariş)');

    const a = await add(c);
    await add(c);
    await call(c, 'POST', `/orders/${a.order.orderId}/status`, { status: 'ready' });
    clock = istanbul('2027-02-28T10:40:00');
    await add(c);
    clock = istanbul('2027-02-28T18:05:00');
    await add(c);
    // After midnight on the last night: still February's business day.
    clock = istanbul('2027-03-01T01:30:00');
    await add(c);

    // The month is not over until the last business day closes at 04:00.
    expect(await t.reports.runDue()).toEqual([]);
    clock = istanbul('2027-03-01T04:05:00');
    await add(c); // March
    const ran = await t.reports.runDue();
    expect(ran).toEqual([{ slug: c.slug, month: '2027-02', sent: true, error: null }]);
    expect(await t.reports.runDue()).toEqual([]); // once

    expect(mailer.sent).toHaveLength(1);
    const mail = mailer.sent[0]!;
    expect(mail.to).toEqual(['sahip@example.com', 'rapor@hopsira.test']);
    expect(mail.subject).toBe('Kahve Durağı: Şubat 2027 sipariş raporu (5 sipariş)');
    expect(mail.text).toContain('Toplam sipariş: 5');
    expect(mail.text).toContain('10:00–11:00 (3)');
    const csv = mail.attachments![0]!;
    expect(csv.filename).toBe(`hopsira-${c.slug}-2027-02.csv`);
    expect(csv.content).toContain('2027-02-27;2;');
    expect(csv.content).toContain('2027-02-28;3;');
    expect(csv.content).toContain('Toplam;5;');

    const report = (await call(c, 'GET', '/reports/2027-02')).json() as MonthReport;
    expect(report).toMatchObject({ month: '2027-02', totalOrders: 5, daysWithOrders: 2, manual: 5, printer: 0 });
    expect(report.days).toHaveLength(28);
    expect(report.avgWaitSeconds).not.toBeNull();
    expect(report.busiestHours[0]).toEqual({ hour: 10, orders: 3 });
    expect(report.hourly[1]).toBe(1);

    const download = await call(c, 'GET', '/reports/2027-02.csv');
    expect(download.headers['content-type']).toContain('text/csv');
    expect(download.body).toContain('2027-02-28;3;');
    expect((await call(c, 'GET', '/reports/2027-04')).statusCode).toBe(404); // a month that has not started

    const history = (await call(c, 'GET', '/history')).json() as HistoryResponse;
    expect(history.reports.slice(0, 1)).toEqual([{ month: '2027-02', totalOrders: 5, sentAt: expect.any(String), sentTo: 'sahip@example.com, rapor@hopsira.test (memory)' }]);
  });

  it('tries a failed send again, and can be run by hand for a test', async () => {
    let clock = istanbul('2027-05-20T12:00:00');
    const mailer = memoryMailer();
    await start({ now: () => clock, mailer });
    const c = await cafe();
    await t.reports.runDue(); // April, empty
    mailer.sent.length = 0;
    await add(c);
    clock = istanbul('2027-06-01T09:00:00');

    mailer.failWith = new Error('smtp down');
    expect(await t.reports.runDue()).toEqual([{ slug: c.slug, month: '2027-05', sent: false, error: 'smtp down' }]);
    mailer.failWith = null;
    expect(await t.reports.runDue()).toEqual([{ slug: c.slug, month: '2027-05', sent: true, error: null }]);
    expect(mailer.sent).toHaveLength(1);

    // By hand: last month again is not re-sent unless forced; the month in progress can be sent as a test.
    const run = (payload: object) => t.app.inject({ method: 'POST', url: `${V1}/admin/reports/monthly/run`, headers: admin, payload });
    expect((await run({ slug: c.slug })).json()).toMatchObject({ month: '2027-05', sent: false, error: null });
    expect((await run({ slug: c.slug, force: true })).json()).toMatchObject({ month: '2027-05', sent: true, report: { totalOrders: 1 } });
    await add(c);
    expect((await run({ slug: c.slug, month: '2027-06' })).json()).toMatchObject({ month: '2027-06', sent: true, report: { totalOrders: 1 } });
    expect(mailer.sent).toHaveLength(3);
    expect((await t.app.inject({ method: 'POST', url: `${V1}/admin/reports/monthly/run`, payload: {} })).statusCode).toBe(401);
  });

  it('sends nothing for a cafe without any address, and says so', async () => {
    let clock = istanbul('2027-05-20T12:00:00');
    const mailer = memoryMailer();
    await start({ now: () => clock, mailer });
    const c = await cafe({ ownerEmail: undefined });
    await t.reports.runDue(); // April
    clock = istanbul('2027-06-02T09:00:00');
    expect(await t.reports.runDue()).toEqual([{ slug: c.slug, month: '2027-05', sent: false, error: 'no_recipient' }]);
    expect(await t.reports.runDue()).toEqual([]);
    expect(mailer.sent).toHaveLength(0);
  });
});
