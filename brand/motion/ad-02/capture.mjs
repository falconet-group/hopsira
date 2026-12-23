// Captures the real screens for the ad from the site running locally (web on 3000, api on 3001).
// Usage (from D:/hopsira/brand/motion/ad-02): node capture.mjs
import { chromium } from '@playwright/test';
const O = 'assets/screens', B = 'http://localhost:3000';
const b = await chromium.launch({ channel: 'chrome' });
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'tr-TR' };
const ctx = await b.newContext(phone);
const staff = await (await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'tr-TR' })).newPage();
await staff.goto(B + '/#demo'); await staff.waitForTimeout(2500);
await staff.getByTestId('start-counter').click();
await staff.getByTestId('counter').waitFor({ timeout: 8000 }).catch(async () => { await staff.screenshot({ path: 'D:/claude-tmp/claude/s/511079251034/scratchpad/staff.png' }); console.log(await staff.locator('#demo').innerText()); process.exit(1); });
const href = await staff.getByTestId('counter-open-guest').getAttribute('href');
await staff.getByTestId('counter-typed').fill('42');
await staff.getByTestId('counter-add-typed').click();
const row = staff.locator('[data-testid="counter-order"][data-number="42"]');
const code = (await row.getByTestId('counter-code').innerText()).replace(/[^A-Z0-9]/g, '');
const g = await ctx.newPage();
const shot = (n, o = {}) => g.screenshot({ path: `${O}/${n}.png`, ...o });
await g.goto(new URL(href, B).href);
await g.waitForTimeout(1200);
await shot('entry_0');
await g.getByTestId('venue-number').pressSequentially('4'); await g.waitForTimeout(150); await shot('entry_1');
await g.getByTestId('venue-number').pressSequentially('2'); await g.waitForTimeout(150); await shot('entry_2');
await g.getByTestId('venue-code').pressSequentially(code[0]); await g.waitForTimeout(150); await shot('entry_3');
await g.getByTestId('venue-code').pressSequentially(code[1]); await g.waitForTimeout(150);
await g.evaluate(() => document.activeElement?.blur()); await g.waitForTimeout(200); await shot('entry_4');
const box = async id => JSON.stringify(await g.getByTestId(id).boundingBox());
const meta = { code, number: await box('venue-number'), codeBox: await box('venue-code'), track: await box('venue-track') };
await g.getByTestId('venue-track').click();
await g.getByTestId('order-number').waitFor(); await g.waitForTimeout(1500);
await shot('wait_0');
if (await g.getByTestId('unlock').count()) { await g.getByTestId('unlock').click(); await g.waitForTimeout(600); }
if (await g.getByTestId('loyalty-start').count()) { await g.getByTestId('loyalty-start').click(); await g.waitForTimeout(1200); }
await g.evaluate(() => scrollTo(0, 0)); await g.waitForTimeout(300);
await shot('wait');
await shot('wait_full', { fullPage: true });
meta.games = await box('open-games'); meta.waitH = await g.evaluate(() => document.documentElement.scrollHeight);
await row.getByTestId('counter-ready').click();
await g.getByRole('alertdialog').waitFor(); await g.waitForTimeout(700);
await shot('ready'); await g.waitForTimeout(350); await shot('ready_b');
// The simulated Wallet section on the landing page: each view of its phone screen.
const w = await (await b.newContext({ ...phone, deviceScaleFactor: 3, reducedMotion: 'reduce' })).newPage();
await w.goto(B + '/'); await w.getByTestId('wallet-section').scrollIntoViewIfNeeded(); await w.waitForTimeout(1500);
await w.evaluate(() => { const sec = document.querySelector('[data-testid=wallet-section]'); for (const e of document.querySelectorAll('body *')) if (!sec.contains(e) && !e.contains(sec) && ['fixed', 'sticky'].includes(getComputedStyle(e).position)) e.style.display = 'none'; });
for (const [i, n] of ['add', 'sheet', 'wallet', 'stamp', 'reward', 'back'].entries()) {
  await w.getByTestId(`wallet-step-${i}`).click(); await w.waitForTimeout(900);
  const el = w.locator('[data-testid="wallet-phone"] .screen').first();
  await el.screenshot({ path: `${O}/wallet_${n}.png` });
  if (n === 'add') meta.addBtn = JSON.stringify(await w.locator('[data-testid="wallet-phone"] .addbtn').boundingBox()), meta.screen = JSON.stringify(await el.boundingBox());
}
(await import('node:fs')).writeFileSync(`${O}/meta.json`, JSON.stringify(meta, null, 1));
console.log(meta);
await b.close();
