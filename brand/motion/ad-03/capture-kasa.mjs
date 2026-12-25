// Captures the real cashier panel (/kasa/{slug}, branch claude/cashier-panel-617685) in dark mode for ad 03.
// The panel has Turkish and English only, so the Arabic cut uses the English captures.
// Needs that branch's web and API running locally with HOPSIRA_ADMIN_KEY set (a throwaway in-memory database is enough).
// Orders are sent through the real printer intake endpoint, as the till simulator does; no real till is involved.
// Usage (from D:/hopsira/brand/motion/ad-03):
//   KASA_WEB=http://localhost:3230 KASA_API=http://127.0.0.1:3231 HOPSIRA_ADMIN_KEY=... node capture-kasa.mjs [tr en]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const WEB = process.env.KASA_WEB, API = process.env.KASA_API, KEY = process.env.HOPSIRA_ADMIN_KEY;
if (!WEB || !API || !KEY) { console.error('Set KASA_WEB, KASA_API and HOPSIRA_ADMIN_KEY.'); process.exit(1); }
const LANGS = process.argv.slice(2).length ? process.argv.slice(2) : ['tr', 'en'];
const VIEW = { width: 960, height: 594 };   // a landscape tablet; the film's tablet screen is 840 x 520, so 1 page px = 0.875 film px
const CAFE = { tr: 'Kafe', en: 'Café' };
const NOTES = { 41: 'Türk Kahvesi, Tost', 42: 'Latte, Limonata' };
const post = async (url, key, body) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${url} ${r.status} ${JSON.stringify(j)}`); return j;
};
const b = await chromium.launch({ channel: 'chrome' });
for (const L of LANGS) {
  const O = `assets/${L}`; fs.mkdirSync(O, { recursive: true });
  const cafe = await post(`${API}/api/v1/admin/cafes`, KEY, { name: CAFE[L], checkCode: false });
  const intake = (n) => post(`${WEB}/api/v1/intake/${cafe.slug}/receipts`, cafe.intakeKey, { number: String(n), note: NOTES[n], externalId: `ad03-${L}-${n}` });
  const ctx = await b.newContext({ viewport: VIEW, deviceScaleFactor: 2, locale: L === 'tr' ? 'tr-TR' : 'en-GB', timezoneId: 'Europe/Istanbul' });
  await ctx.addInitScript(([l]) => { localStorage.setItem('hs_kasa_theme', 'dark'); localStorage.setItem('hs_kasa_lang', l); }, [L]);
  const p = await ctx.newPage();
  await p.goto(WEB + cafe.panelPath); await p.getByTestId('kasa-pin').fill(cafe.pin); await p.getByTestId('kasa-login-submit').click();
  await p.getByTestId('kasa-panel').waitFor({ timeout: 15000 });
  await intake(41);
  await p.locator('[data-testid="kasa-order"][data-number="41"]').waitFor(); await p.waitForTimeout(900);
  const rect = async (loc) => { const r = await loc.boundingBox(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  await p.screenshot({ path: `${O}/kasa_before.png`, fullPage: true });
  await intake(42);
  const tile = p.locator('[data-testid="kasa-order"][data-number="42"]'); await tile.waitFor(); await p.waitForTimeout(900);
  const meta = { view: VIEW, tile: await rect(tile), num: await rect(tile.locator('.num').first()), readyBtn: await rect(tile.getByTestId('kasa-ready')) };
  await p.screenshot({ path: `${O}/kasa_new.png`, fullPage: true });
  await tile.getByTestId('kasa-ready').click();
  const done = p.locator('[data-testid="kasa-order"][data-number="42"][data-status="ready"]'); await done.waitFor(); await p.waitForTimeout(900);
  meta.readyTile = await rect(done); meta.pageH = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.screenshot({ path: `${O}/kasa_ready.png`, fullPage: true });
  fs.writeFileSync(`${O}/kasa.json`, JSON.stringify(meta, null, 1));
  console.log(L, JSON.stringify(meta));
  await ctx.close();
}
await b.close();
const all = {};
for (const l of ['tr', 'en']) if (fs.existsSync(`assets/${l}/kasa.json`)) all[l] = JSON.parse(fs.readFileSync(`assets/${l}/kasa.json`, 'utf8'));
fs.writeFileSync('kasa.js', '// Written by capture-kasa.mjs from assets/<lang>/kasa.json: where things sit on the captured cashier panel, in page pixels.\nconst KASA = ' + JSON.stringify(all) + ';\n');
