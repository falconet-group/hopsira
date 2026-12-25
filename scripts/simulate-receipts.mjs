// Stands in for the print-capture agent on a cafe's till PC (docs/cashier-panel.md §4): it builds
// sample till receipts as a receipt printer would get them (ESC/POS bytes, Turkish text in code
// page 1254) and posts them to the intake endpoint. No real POS or printer is involved.
//
//   node scripts/simulate-receipts.mjs <slug> <printer-key> [--count 3] [--start 101] [--every 2] [--origin http://localhost:3000] [--text]
//
// --text sends the receipt as plain text instead of raw bytes. Each run also sends one receipt
// twice (a reprint) and one Z report, to show that neither makes an order.
const [slug, key, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = rest.indexOf(`--${name}`);
  return i === -1 ? fallback : rest[i + 1];
};
if (!slug || !key) {
  console.error('Usage: node scripts/simulate-receipts.mjs <slug> <printer-key> [--count 3] [--start 101] [--every 2] [--origin http://localhost:3000] [--text]');
  process.exit(1);
}
const origin = flag('origin', 'http://localhost:3000');
const count = Number(flag('count', 3));
const start = Number(flag('start', 101));
const every = Number(flag('every', 2)) * 1000;
const asText = rest.includes('--text');

const ESC = 0x1b;
const GS = 0x1d;
/** Windows-1254 bytes for the Turkish letters a receipt uses. */
const CP1254 = { İ: 0xdd, ı: 0xfd, Ş: 0xde, ş: 0xfe, Ğ: 0xd0, ğ: 0xf0, Ü: 0xdc, ü: 0xfc, Ö: 0xd6, ö: 0xf6, Ç: 0xc7, ç: 0xe7 };
const enc = (s) => Buffer.from([...s].map((ch) => CP1254[ch] ?? ch.charCodeAt(0)));

const ITEMS = [
  ['Latte', 95], ['Türk Kahvesi', 70], ['Filtre Kahve', 80], ['Çay', 25], ['Tost', 110], ['Limonata', 85], ['Cheesecake', 140],
];
function lines(number) {
  const picked = Array.from({ length: 1 + (number % 3) }, (_, i) => ITEMS[(number + i * 2) % ITEMS.length]);
  const total = picked.reduce((n, [, p]) => n + p, 0);
  const now = new Date().toLocaleString('tr-TR');
  return {
    title: 'KAHVE DURAĞI',
    body: [
      'Örnek Mah. Deneme Sk. No:1',
      now,
      '--------------------------------',
      `SİPARİŞ NO: ${number}`,
      '--------------------------------',
      ...picked.map(([name, price]) => `1 x ${name.padEnd(18)}${price.toFixed(2).replace('.', ',').padStart(9)}`),
      '--------------------------------',
      `TOPLAM${total.toFixed(2).replace('.', ',').padStart(26)}`,
      'MALİ DEĞERİ YOKTUR',
    ],
    note: picked.map(([name]) => name).join(', '),
  };
}
/** Init, centred double-size title, normal body, feed, cut: what a thermal printer is sent. */
function escpos({ title, body }) {
  return Buffer.concat([
    Buffer.from([ESC, 0x40, ESC, 0x74, 0x2d, ESC, 0x61, 0x01, GS, 0x21, 0x11]),
    enc(`${title}\n`),
    Buffer.from([GS, 0x21, 0x00, ESC, 0x61, 0x00]),
    enc(`${body.join('\n')}\n`),
    Buffer.from([ESC, 0x64, 0x03, GS, 0x56, 0x42, 0x00]),
  ]);
}

async function send(label, payload) {
  const res = await fetch(`${origin}/api/v1/intake/${slug}/receipts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  const what = res.ok ? (json.duplicate ? `already open: order ${json.order.number}` : `new order ${json.order.number}`) : `no order (${res.status} ${json.error ?? ''})`;
  console.log(`${label.padEnd(26)} → ${what}`);
  return res.ok;
}

const run = Date.now().toString(36);
for (let i = 0; i < count; i++) {
  const number = start + i;
  const r = lines(number);
  const payload = asText ? { text: [r.title, ...r.body].join('\n') } : { rawBase64: escpos(r).toString('base64'), encoding: 'windows-1254' };
  await send(`receipt ${number}`, { ...payload, note: r.note, externalId: `sim-${run}-${number}` });
  if (i === 0) await send(`receipt ${number} (reprint)`, { ...payload, externalId: `sim-${run}-${number}-again` });
  if (i < count - 1) await new Promise((ok) => setTimeout(ok, every));
}
await send('Z report (not an order)', { text: 'Z RAPORU\nGÜNLÜK TOPLAM 4.250,00\nMALİ DEĞERİ YOKTUR' });
