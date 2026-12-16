// Captures the phase 0 screens into docs/testing/phase0-screenshots/ from a running build.
// Usage: node scripts/screenshots.mjs [baseUrl]
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const out = 'docs/testing/phase0-screenshots';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desk = { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 };
const shot = (page, name, opts = {}) => page.screenshot({ path: `${out}/${name}.png`, ...opts });

// Landing, phone and desktop, Turkish and Arabic.
const m = await browser.newPage(phone);
await m.goto(`${base}/`);
await m.evaluate(() => document.fonts.ready);
await shot(m, '01-landing-phone-tr');
await shot(m, '02-landing-phone-tr-full', { fullPage: true });
await m.locator('#pricing').screenshot({ path: `${out}/03-pricing-phone-tr.png` });
await m.goto(`${base}/ar`);
await m.evaluate(() => document.fonts.ready);
await shot(m, '04-landing-phone-ar-rtl');
await m.goto(`${base}/kvkk`);
await shot(m, '05-kvkk-draft-phone');

const d = await browser.newPage(desk);
await d.goto(`${base}/`);
await d.evaluate(() => document.fonts.ready);
await shot(d, '06-landing-desktop-tr');

// The live demo: desktop is the staff screen, the phone is the guest.
await d.goto(`${base}/#demo`);
await d.getByTestId('start-demo').click();
await d.getByTestId('staff-panel').waitFor();
await d.waitForTimeout(500);
await d.locator('#demo').screenshot({ path: `${out}/07-demo-desktop-qr-and-staff.png` });
const guestHref = await d.getByTestId('open-guest').getAttribute('href');

const g = await browser.newPage(phone);
await g.goto(`${base}${guestHref}`);
await g.getByTestId('order-number').waitFor();
await g.evaluate(() => document.fonts.ready);
await shot(g, '08-guest-waiting-phone');
await g.getByTestId('unlock').click();
await g.getByTestId('sound-on').waitFor();
await d.getByRole('button', { name: 'Hazırlanıyor' }).click();
await g.getByText('Hazırlanıyor').first().waitFor();
await shot(g, '09-guest-sound-on-preparing-phone');
await d.getByTestId('press-ready').click();
await g.getByRole('alertdialog').waitFor();
await g.waitForTimeout(1400); // after the 2x flash
await shot(g, '10-ready-takeover-phone');
await g.getByRole('button', { name: 'Geliyorum' }).click();
await d.getByTestId('ack-state').filter({ hasText: '✓' }).waitFor();
await d.locator('#demo').screenshot({ path: `${out}/11-staff-sees-acknowledgement-desktop.png` });

// Lead form: errors, then success.
await m.goto(`${base}/#contact`);
await m.getByRole('button', { name: 'Gönder' }).click();
await m.locator('#contact').screenshot({ path: `${out}/12-lead-form-errors-phone.png` });

await browser.close();
console.log(`saved to ${out}`);
