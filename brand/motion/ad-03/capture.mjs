// Captures the real screens for ad 03 from the site running locally (web on 3000, api on 3001), once per language.
// The API must be started with DEMO_GOOGLE_REVIEW_URL set, or the thank-you screen has no "Review us on Google" button.
// Usage (from D:/hopsira/brand/motion/ad-03): node capture.mjs [tr en ar]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const B = 'http://localhost:3000', LANGS = process.argv.slice(2).length ? process.argv.slice(2) : ['tr', 'en', 'ar'];
const LOC = { tr: 'tr-TR', en: 'en-US', ar: 'ar-EG' };
// Founder's instruction (25 Dec 2026): nothing that is shared publicly says "demo" or "test". The trial site's own notes are
// taken off the screens before each capture and the trial venue's name is replaced by a neutral one. The product is not changed.
const SCRUB = {
  tr: { name: ['Demo Kafe', 'Kafe'], hide: ['Bu bir deneme siparişidir.', 'Bu bir deneme işletmesidir.', 'Tam takip için kasadaki QR’ı okut.'], drop: ['Deneme bitti. Hopsira’yı işletmende denemek ister misin?', 'Demo iste'] },
  en: { name: ['Demo Cafe', 'Café'], hide: ['This is a test order.', 'This is a test venue.', 'For full tracking, scan the QR at the counter.'], drop: ['The test is done. Would you like to try Hopsira at your venue?', 'Request a demo'] },
  ar: { name: ['مقهى تجريبي', 'الكافيه'], hide: ['هذا طلب تجريبي.', 'هذا مكان تجريبي.', 'للتتبع الكامل امسح رمز QR عند الكاشير.'], drop: ['انتهت التجربة. هل تود تجربة Hopsira في منشأتك؟', 'اطلب عرضًا'] },
};
const scrub = (page, L) => page.evaluate(({ name, hide, drop }) => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const todo = [];
  while (w.nextNode()) todo.push(w.currentNode);
  for (const n of todo) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t || !n.parentElement) continue;
    if (t === name[0]) n.nodeValue = name[1];
    else if (hide.includes(t)) n.parentElement.style.visibility = 'hidden';
    else if (drop.includes(t)) n.parentElement.style.display = 'none';
  }
  return document.body.innerText;
}, SCRUB[L]);
const b = await chromium.launch({ channel: 'chrome' });
for (const L of LANGS) {
  const O = `assets/${L}`; fs.mkdirSync(O, { recursive: true });
  const pre = L === 'tr' ? '' : '/' + L;
  const staff = await (await b.newContext({ viewport: { width: 760, height: 1200 }, deviceScaleFactor: 2, locale: LOC[L] })).newPage();
  await staff.goto(B + pre + '/#demo'); await staff.waitForTimeout(2500);
  await staff.getByTestId('start-counter').click();
  const counter = staff.getByTestId('counter'); await counter.waitFor({ timeout: 8000 });
  const href = await staff.getByTestId('counter-open-guest').getAttribute('href');
  const codes = staff.getByTestId('counter-codes');                 // number only: the two-character check code is switched off
  if (await codes.isChecked()) { await codes.uncheck(); await staff.waitForTimeout(600); }
  for (const n of ['40', '41', '42']) { await staff.getByTestId('counter-typed').fill(n); await staff.getByTestId('counter-add-typed').click(); await staff.waitForTimeout(500); }
  const row = staff.locator('[data-testid="counter-order"][data-number="42"]');
  const list = staff.locator('ul.orders'); await list.scrollIntoViewIfNeeded();
  const rel = async loc => { const a = await loc.boundingBox(), c = await list.boundingBox(); return { x: a.x - c.x, y: a.y - c.y, w: a.width, h: a.height }; };
  const meta = { list: await list.boundingBox(), row: await rel(row), readyBtn: await rel(row.getByTestId('counter-ready')) };
  await list.screenshot({ path: `${O}/counter_wait.png` });

  const g = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: LOC[L] })).newPage();
  const left = new Set();
  const shot = async (n, o = {}) => {
    const txt = await scrub(g, L);
    for (const m of txt.match(/demo|deneme|\btest\b|simul|simül|تجريب|تجربة/gi) || []) left.add(m);
    return g.screenshot({ path: `${O}/${n}.png`, ...o });
  };
  const u = new URL(href, B); u.searchParams.set('lang', L);
  await g.goto(u.href); await g.getByTestId('venue-number').waitFor({ timeout: 15000 }); await g.waitForTimeout(1200);
  await shot('entry_0');
  await g.getByTestId('venue-number').pressSequentially('4'); await g.waitForTimeout(150); await shot('entry_1');
  await g.getByTestId('venue-number').pressSequentially('2'); await g.waitForTimeout(150); await shot('entry_2');
  await g.evaluate(() => document.activeElement?.blur()); await g.waitForTimeout(200); await shot('entry_3');
  const box = async id => g.getByTestId(id).boundingBox();
  meta.track = await box('venue-track'); meta.hasCodeField = await g.getByTestId('venue-code').count();
  await g.getByTestId('venue-track').click();
  await g.getByTestId('order-number').waitFor(); await g.waitForTimeout(1500);
  if (await g.getByTestId('unlock').count()) { await g.getByTestId('unlock').click(); await g.waitForTimeout(600); }
  if (await g.getByTestId('loyalty-start').count()) { await g.getByTestId('loyalty-start').click(); await g.waitForTimeout(1200); }
  await g.evaluate(() => scrollTo(0, 0)); await g.waitForTimeout(300);
  await shot('wait'); await shot('wait_full', { fullPage: true });
  meta.games = await box('open-games'); meta.waitH = await g.evaluate(() => document.documentElement.scrollHeight);
  await g.getByTestId('open-games').click(); await g.waitForTimeout(1800);
  await g.evaluate(() => scrollTo(0, 0)); await shot('hub', { fullPage: true });
  meta.hubH = await g.evaluate(() => document.documentElement.scrollHeight);
  await g.goBack(); await g.getByTestId('order-number').waitFor(); await g.waitForTimeout(800);

  await row.getByTestId('counter-ready').click();
  await g.getByRole('alertdialog').waitFor(); await g.waitForTimeout(700);
  // The takeover flashes between orange and white: wait for the orange phase so every language shows the same screen.
  await g.waitForFunction(() => getComputedStyle(document.querySelector('[role=alertdialog]')).backgroundColor.replace(/\s/g, '').startsWith('rgb(255,90,32'), null, { timeout: 5000, polling: 40 }).catch(() => console.log('ready: orange phase not seen'));
  await shot('ready');
  await staff.waitForTimeout(400); await list.screenshot({ path: `${O}/counter_ready.png` });
  await row.getByTestId('counter-done').click();
  await g.getByTestId('thanks').waitFor({ timeout: 8000 }); await g.waitForTimeout(900);
  await shot('thanks');
  meta.review = (await g.getByTestId('review').count()) ? await box('review') : null;
  meta.dialogLeft = await g.getByRole('alertdialog').count(); meta.demoWordsLeft = [...left];
  fs.writeFileSync(`${O}/meta.json`, JSON.stringify(meta, null, 1));
  console.log(L, JSON.stringify(meta));
  await staff.context().close(); await g.context().close();
}
await b.close();
