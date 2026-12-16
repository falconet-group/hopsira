import { afterEach, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import { testApp } from './helpers.ts';

type T = Awaited<ReturnType<typeof testApp>>;
let t: T;
afterEach(async () => t?.close());

async function create(app: T['app']) {
  const res = await app.inject({ method: 'POST', url: '/api/v1/public/demo/orders', payload: { locale: 'tr' } });
  expect(res.statusCode).toBe(201);
  return res.json() as { orderId: string; number: number; guestToken: string; staffToken: string };
}

describe('demo orders', () => {
  it('creates an order that guest and staff can read with their own tokens only', async () => {
    t = await testApp();
    const o = await create(t.app);
    expect(o.number).toBeGreaterThanOrEqual(100);
    expect(o.guestToken).not.toBe(o.staffToken);

    const g = await t.app.inject({ url: `/api/v1/public/demo/guest/${o.guestToken}` });
    expect(g.json()).toMatchObject({ status: 'waiting', number: o.number, seq: 0 });
    expect(g.json().guestsOnline).toBeUndefined();

    const s = await t.app.inject({ url: `/api/v1/public/demo/staff/${o.staffToken}` });
    expect(s.json()).toMatchObject({ status: 'waiting', guestsOnline: 0 });

    // A guest token cannot drive the staff routes.
    const bad = await t.app.inject({
      method: 'POST',
      url: `/api/v1/public/demo/staff/${o.guestToken}/status`,
      payload: { status: 'ready' },
    });
    expect(bad.statusCode).toBe(404);
  });

  it('gives the guest page the Google review link only when it is a real Google review link', async () => {
    t = await testApp();
    let o = await create(t.app);
    let g = await t.app.inject({ url: `/api/v1/public/demo/guest/${o.guestToken}` });
    expect(g.json().reviewUrl).toBeNull();
    await t.close();

    t = await testApp({ DEMO_GOOGLE_REVIEW_URL: 'https://g.page/r/demo-venue/review' });
    o = await create(t.app);
    g = await t.app.inject({ url: `/api/v1/public/demo/guest/${o.guestToken}` });
    expect(g.json().reviewUrl).toBe('https://g.page/r/demo-venue/review');
    await t.close();

    for (const bad of ['http://g.page/r/x/review', 'https://g.page.evil.example/r', 'https://example.com/review', 'javascript:alert(1)']) {
      t = await testApp({ DEMO_GOOGLE_REVIEW_URL: bad });
      o = await create(t.app);
      g = await t.app.inject({ url: `/api/v1/public/demo/guest/${o.guestToken}` });
      expect(g.json().reviewUrl).toBeNull();
      await t.close();
    }
    t = await testApp();
  }, 30_000);

  it('follows the lifecycle, rejects invalid moves and records the guest acknowledgement', async () => {
    t = await testApp();
    const o = await create(t.app);
    const post = (status: string) =>
      t.app.inject({ method: 'POST', url: `/api/v1/public/demo/staff/${o.staffToken}/status`, payload: { status } });

    expect((await post('completed')).statusCode).toBe(409);
    const ackEarly = await t.app.inject({ method: 'POST', url: `/api/v1/public/demo/guest/${o.guestToken}/ack` });
    expect(ackEarly.statusCode).toBe(409);

    expect((await post('preparing')).json()).toMatchObject({ status: 'preparing', seq: 1 });
    const ready = (await post('ready')).json();
    expect(ready).toMatchObject({ status: 'ready', seq: 2 });
    expect(ready.readyAt).toBeTruthy();
    expect((await post('ready')).statusCode).toBe(409); // double press is harmless

    const ack = await t.app.inject({ method: 'POST', url: `/api/v1/public/demo/guest/${o.guestToken}/ack` });
    expect(ack.json()).toMatchObject({ seq: 3 });
    expect(ack.json().acknowledgedAt).toBeTruthy();

    const events = await t.demo.eventsAfter(o.orderId, 1);
    expect(events.map((e) => [e.seq, e.type])).toEqual([
      [2, 'order.status'],
      [3, 'order.acknowledged'],
    ]);
  });

  it('fires a scheduled Ready when it is due', async () => {
    t = await testApp();
    const o = await create(t.app);
    const res = await t.app.inject({
      method: 'POST',
      url: `/api/v1/public/demo/staff/${o.staffToken}/status`,
      payload: { status: 'ready', delaySeconds: 1 },
    });
    expect(res.json()).toMatchObject({ status: 'waiting' });
    expect(res.json().scheduledReadyAt).toBeTruthy();
    await new Promise((r) => setTimeout(r, 1100));
    await t.demo.runDue();
    const g = await t.app.inject({ url: `/api/v1/public/demo/guest/${o.guestToken}` });
    expect(g.json()).toMatchObject({ status: 'ready' });
  });

  it('rate-limits order creation per IP', async () => {
    t = await testApp({ DEMO_ORDER_LIMIT_PER_HOUR: '2' });
    await create(t.app);
    await create(t.app);
    const res = await t.app.inject({ method: 'POST', url: '/api/v1/public/demo/orders' });
    expect(res.statusCode).toBe(429);
    expect(res.headers['retry-after']).toBeTruthy();
  });

  it('streams live events over SSE and replays missed ones after a reconnect', async () => {
    t = await testApp();
    await t.app.listen({ port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${(t.app.server.address() as AddressInfo).port}/api/v1/public/demo`;
    const o = await create(t.app);
    const setStatus = (status: string) =>
      fetch(`${base}/staff/${o.staffToken}/status`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status }),
      });

    const read = async (url: string, until: (text: string) => boolean) => {
      const ac = new AbortController();
      const res = await fetch(url, { signal: ac.signal });
      expect(res.headers.get('content-type')).toContain('text/event-stream');
      const reader = res.body!.getReader();
      let text = '';
      while (!until(text)) {
        const { value, done } = await reader.read();
        if (done) break;
        text += new TextDecoder().decode(value);
      }
      ac.abort();
      return text;
    };

    // Live: the guest stream receives the Ready event.
    const live = read(`${base}/guest/${o.guestToken}/stream`, (s) => s.includes('"status":"ready"'));
    await new Promise((r) => setTimeout(r, 100));
    await setStatus('ready');
    const liveText = await live;
    expect(liveText).toContain('id: 1\nevent: order.status');

    // Replay: a client that saw nothing (after=0) gets the missed event first.
    const replay = await read(`${base}/guest/${o.guestToken}/stream?after=0`, (s) => s.includes('ready-to-stream'));
    expect(replay.indexOf('id: 1')).toBeLessThan(replay.indexOf('ready-to-stream'));
    // A client already at seq 1 gets nothing replayed.
    const none = await read(`${base}/guest/${o.guestToken}/stream?after=1`, (s) => s.includes('ready-to-stream'));
    expect(none).not.toContain('id: 1');
  });

  it('returns 404 for unknown or malformed tokens', async () => {
    t = await testApp();
    expect((await t.app.inject({ url: '/api/v1/public/demo/guest/nope' })).statusCode).toBe(404);
    expect((await t.app.inject({ url: `/api/v1/public/demo/guest/${'a'.repeat(32)}` })).statusCode).toBe(404);
  });
});
