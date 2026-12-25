// Response times of the API calls a guest and a cashier make, against a running API.
// Usage: node scripts/api-timings.mjs [apiBaseUrl] (default http://127.0.0.1:3001)
// N=200 requests per call one after another, then 50 at once for the guest state call.
// Needs a high DEMO_ORDER_LIMIT_PER_HOUR on the API (the test settings in playwright.config.ts).
const base = (process.argv[2] ?? 'http://127.0.0.1:3001').replace(/\/$/, '');
const N = Number(process.env.N) || 200;
const api = (path, init) => fetch(`${base}/api/v1${path}`, init);
const json = (body) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const order = await api('/public/demo/orders', json({ locale: 'tr' })).then((r) => r.json());
if (!order.guestToken) {
  console.error('Could not create a test order:', order);
  process.exit(1);
}

const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
const ms = (n) => n.toFixed(1);

async function series(name, call, n = N) {
  const times = [];
  let bytes = 0;
  for (let i = 0; i < n; i++) {
    const t = performance.now();
    const res = await call();
    bytes = (await res.arrayBuffer()).byteLength;
    times.push(performance.now() - t);
    if (res.status >= 400) return { name, error: res.status };
  }
  times.sort((a, b) => a - b);
  return { name, n, p50: pct(times, 50), p95: pct(times, 95), max: times.at(-1), bytes };
}

async function burst(name, call, n = 50) {
  const t = performance.now();
  const times = await Promise.all(
    Array.from({ length: n }, async () => {
      const s = performance.now();
      await (await call()).arrayBuffer();
      return performance.now() - s;
    }),
  );
  times.sort((a, b) => a - b);
  return { name, n, p50: pct(times, 50), p95: pct(times, 95), max: times.at(-1), wall: performance.now() - t };
}

/** Time until the first event arrives on the guest's live stream. */
async function streamFirstEvent() {
  const times = [];
  for (let i = 0; i < 20; i++) {
    const ctl = new AbortController();
    const t = performance.now();
    const res = await api(`/public/demo/guest/${order.guestToken}/stream?after=0`, { signal: ctl.signal });
    await res.body.getReader().read();
    times.push(performance.now() - t);
    ctl.abort();
  }
  times.sort((a, b) => a - b);
  return { name: 'Guest live stream: first bytes', n: 20, p50: pct(times, 50), p95: pct(times, 95), max: times.at(-1) };
}

const rows = [
  await series('Health', () => api('/health')),
  await series('Guest order state', () => api(`/public/demo/guest/${order.guestToken}`)),
  await series('Staff order state', () => api(`/public/demo/staff/${order.staffToken}`)),
  await series('Demo config', () => api('/public/demo/config')),
  await series('Create test order', () => api('/public/demo/orders', json({ locale: 'tr' })), Math.min(N, 50)),
  await streamFirstEvent(),
  await burst('Guest order state, 50 at once', () => api(`/public/demo/guest/${order.guestToken}`)),
];

console.log(`API timings against ${base}, Node ${process.version}`);
console.log('| Call | Requests | Median (ms) | 95th pct (ms) | Slowest (ms) | Body (bytes) |');
console.log('|---|---|---|---|---|---|');
for (const r of rows) {
  if (r.error) console.log(`| ${r.name} | failed with ${r.error} | | | | |`);
  else console.log(`| ${r.name} | ${r.n} | ${ms(r.p50)} | ${ms(r.p95)} | ${ms(r.max)} | ${r.bytes ?? '—'} |`);
}
