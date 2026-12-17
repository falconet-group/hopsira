// Not a test: refreshes the pictures in docs/testing/loyalty-screenshots. Skipped unless asked for:
//   LOYALTY_SHOTS=1 pnpm exec playwright test loyalty-screenshots
import { expect, test, type BrowserContext } from '@playwright/test';
test.skip(!process.env.LOYALTY_SHOTS, 'set LOYALTY_SHOTS=1 to refresh the docs screenshots');
const dir = 'docs/testing/loyalty-screenshots';
const API = '/api/v1/public/demo';
type Order = { guestToken: string; staffToken: string };

const newOrder = async (c: BrowserContext) => (await (await c.request.post(`${API}/orders`, { data: { locale: 'tr' } })).json()) as Order;
const ready = (c: BrowserContext, o: Order) => c.request.post(`${API}/staff/${o.staffToken}/status`, { data: { status: 'ready' } });
const ack = (c: BrowserContext, o: Order) => c.request.post(`${API}/guest/${o.guestToken}/ack`);

test('shots', async ({ context, browser }) => {
  test.setTimeout(120_000);
  const guest = await context.newPage();
  const staff = await context.newPage();
  const card = guest.getByTestId('loyalty');

  let o = await newOrder(context);
  await guest.goto(`/demo/o/${o.guestToken}`);
  await expect(guest.getByTestId('loyalty-start')).toBeVisible();
  await guest.waitForTimeout(600);
  await guest.screenshot({ path: `${dir}/01-no-card-yet.png`, fullPage: true });
  await guest.getByTestId('loyalty-start').click();
  await expect(card).toHaveAttribute('data-stamps', '0');
  await guest.waitForTimeout(500);
  await guest.screenshot({ path: `${dir}/02-card-started.png`, fullPage: true });
  await ready(context, o);
  await ack(context, o);
  await expect(card).toHaveAttribute('data-stamps', '1');
  await guest.waitForTimeout(450); // mid-landing: the stamp is still growing in
  await card.screenshot({ path: `${dir}/03-first-stamp-landing.png` });
  await guest.waitForTimeout(1500);
  await guest.screenshot({ path: `${dir}/04-first-stamp.png`, fullPage: true });

  // Four more visits: the card of the approved design, 5 of 8.
  for (let i = 0; i < 4; i++) {
    o = await newOrder(context);
    await context.request.post(`${API}/guest/${o.guestToken}/loyalty`, { data: {} });
    await ready(context, o);
    await ack(context, o);
  }
  await guest.goto(`/demo/o/${o.guestToken}`);
  await expect(card).toHaveAttribute('data-stamps', '5');
  await guest.waitForTimeout(2200);
  await guest.screenshot({ path: `${dir}/05-five-of-eight.png`, fullPage: true });
  await card.screenshot({ path: `${dir}/06-card-close-up.png` });

  for (let i = 0; i < 2; i++) {
    o = await newOrder(context);
    await context.request.post(`${API}/guest/${o.guestToken}/loyalty`, { data: {} });
    await ready(context, o);
    await ack(context, o);
  }
  o = await newOrder(context);
  await guest.goto(`/demo/o/${o.guestToken}`);
  await staff.goto(`/demo/s/${o.staffToken}`);
  await expect(staff.getByTestId('staff-stamps')).toHaveText('7/8');
  await staff.waitForTimeout(400);
  await staff.screenshot({ path: `${dir}/07-staff-seven-of-eight.png`, fullPage: true });
  await ready(context, o);
  await ack(context, o);
  await expect(card).toHaveAttribute('data-reward', 'true');
  await guest.waitForTimeout(2600);
  await guest.screenshot({ path: `${dir}/08-reward-ready.png`, fullPage: true });
  await expect(staff.getByTestId('redeem')).toBeVisible();
  await staff.screenshot({ path: `${dir}/09-staff-reward-ready.png`, fullPage: true });
  await staff.getByTestId('redeem').click();
  await expect(card).toHaveAttribute('data-stamps', '0');
  await guest.waitForTimeout(600);
  await guest.screenshot({ path: `${dir}/10-card-starts-again.png`, fullPage: true });
  await staff.screenshot({ path: `${dir}/11-staff-after-reward.png`, fullPage: true });

  // Arabic, right to left, on a phone that already has three stamps.
  const ar = await browser.newContext({ ...test.info().project.use });
  for (let i = 0; i < 3; i++) {
    o = await newOrder(ar);
    await ar.request.post(`${API}/guest/${o.guestToken}/loyalty`, { data: { join: true } });
    await ready(ar, o);
    await ack(ar, o);
  }
  const arPage = await ar.newPage();
  await arPage.goto(`/demo/o/${o.guestToken}?lang=ar`);
  await expect(arPage.getByTestId('loyalty')).toHaveAttribute('data-stamps', '3');
  await arPage.waitForTimeout(2000);
  await arPage.screenshot({ path: `${dir}/12-arabic.png`, fullPage: true });
  await arPage.getByTestId('loyalty-remove').click();
  await arPage.getByTestId('loyalty').screenshot({ path: `${dir}/13-arabic-delete-confirm.png` });
  await ar.close();

  // The landing section, now without the "design example" note.
  const land = await context.newPage();
  await land.goto('/#loyalty');
  await land.getByTestId('loyalty-section').scrollIntoViewIfNeeded();
  await land.waitForTimeout(2500);
  await land.getByTestId('loyalty-section').screenshot({ path: `${dir}/14-landing-section.png` });
});
