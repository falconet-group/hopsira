import { expect, test, type Page } from '@playwright/test';

// One QR on the counter: the guest scans it, types the order number, and the phone rings.

async function openCounter(page: Page) {
  await page.goto('/#demo');
  await page.getByTestId('start-counter').click();
  await expect(page.getByTestId('counter')).toBeVisible();
  await expect(page.getByTestId('counter-empty')).toBeVisible();
  return (await page.getByTestId('counter-open-guest').getAttribute('href'))!;
}

const row = (page: Page, number: number) => page.locator(`[data-testid="counter-order"][data-number="${number}"]`);

test('scan the counter QR, type the number and check code, Ready rings, Teslim edildi closes', async ({ page, context }) => {
  await context.route('https://g.page/**', (r) => r.fulfill({ contentType: 'text/html', body: '<title>review</title>' }));
  const venueHref = await openCounter(page);

  // "Yeni sipariş" gives 1; a number typed from the till receipt is taken as it is.
  await page.getByTestId('counter-new').click();
  await expect(row(page, 1)).toHaveAttribute('data-status', 'waiting');
  await page.getByTestId('counter-typed').fill('57');
  await page.getByTestId('counter-add-typed').click();
  await expect(row(page, 57)).toContainText('fişten');
  await page.getByTestId('counter-typed').fill('57');
  await page.getByTestId('counter-add-typed').click();
  await expect(page.getByTestId('counter-error')).toHaveText('Bu numara açık.');
  await expect(page.getByTestId('counter-fresh')).toContainText('57'); // the order's own QR still on offer

  const code = (await row(page, 57).getByTestId('counter-code').innerText()).replace(/[^A-Z0-9]/g, '');
  expect(code).toMatch(/^[A-Z0-9]{2}$/);

  const guest = await context.newPage();
  await guest.goto(venueHref);
  await expect(guest.getByRole('heading')).toHaveText('Sipariş numaranı gir');
  const track = guest.getByTestId('venue-track');
  await expect(track).toBeDisabled();

  // A wrong number, or the right number with a wrong code, says the same thing.
  await guest.getByTestId('venue-number').fill('412');
  await guest.getByTestId('venue-code').fill(code);
  await track.click();
  await expect(guest.getByTestId('venue-problem')).toHaveText('Bu numarayı bulamadık. Fişteki numarayı kontrol et.');
  await guest.getByTestId('venue-number').fill('57');
  await guest.getByTestId('venue-code').fill(code === 'AA' ? 'BB' : 'AA');
  await track.click();
  await expect(guest.getByTestId('venue-problem')).toHaveAttribute('data-problem', 'notFound');

  await guest.getByTestId('venue-code').fill(code.toLowerCase());
  await expect(guest.getByTestId('venue-code')).toHaveValue(code);
  await track.click();

  // The same waiting page as the order's own QR: number, sound, stamp card, games.
  await expect(guest).toHaveURL(/\/demo\/o\//);
  await expect(guest.getByTestId('order-number')).toHaveText('57');
  await expect(guest.getByTestId('status-pill')).toHaveText('Bekliyor');
  await expect(guest.getByTestId('open-games')).toBeVisible();
  await expect(guest.getByTestId('reduced-note')).toHaveCount(0);
  await expect(guest.getByTestId('loyalty')).toBeVisible();
  await guest.getByTestId('unlock').click();
  await expect(guest.getByTestId('sound-on')).toBeVisible();

  await row(page, 57).getByTestId('counter-ready').click();
  const takeover = guest.getByRole('alertdialog');
  await expect(takeover).toBeVisible({ timeout: 3000 });
  await expect(takeover).toContainText('Hop! Sıran geldi.');
  await expect(takeover).toContainText('57');
  await expect(takeover).toHaveAttribute('data-ringing', 'true');

  await Promise.all([context.waitForEvent('page'), takeover.getByRole('link', { name: 'Geliyorum' }).click()]);
  await expect(takeover).toBeHidden();
  await expect(row(page, 57)).toContainText('Geliyorum', { timeout: 8000 });

  await row(page, 57).getByTestId('counter-done').click();
  await expect(row(page, 57)).toHaveAttribute('data-status', 'completed');
  await expect(guest.getByTestId('thanks')).toBeVisible();

  // The number is closed now: typing it again says it was collected.
  const late = await context.newPage();
  await late.goto(venueHref);
  await late.getByTestId('venue-number').fill('57');
  await late.getByTestId('venue-code').fill(code);
  await late.getByTestId('venue-track').click();
  await expect(late.getByTestId('venue-problem')).toHaveText('Bu sipariş teslim edildi.');
});

test('number only: the guest watches and is rung, without the stamp card; Arabic reads right to left', async ({ page, context }) => {
  const venueHref = await openCounter(page);
  await page.getByTestId('counter-codes').uncheck();
  await page.getByTestId('counter-new').click();
  await expect(row(page, 1)).toBeVisible();
  await expect(row(page, 1).getByTestId('counter-code')).toHaveCount(0);

  const guest = await context.newPage();
  await guest.goto(venueHref.replace('lang=tr', 'lang=ar'));
  await expect(guest.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(guest.getByRole('heading')).toHaveText('أدخل رقم طلبك');
  await expect(guest.getByTestId('venue-code')).toHaveCount(0);
  await expect(guest.getByTestId('venue-number')).toHaveAttribute('dir', 'ltr');
  await guest.getByTestId('venue-number').fill('1');
  await guest.getByTestId('venue-track').click();

  await expect(guest.getByTestId('order-number')).toHaveText('1');
  await expect(guest.getByTestId('reduced-note')).toBeVisible();
  await expect(guest.getByTestId('loyalty')).toHaveCount(0);

  await row(page, 1).getByTestId('counter-ready').click();
  await expect(guest.getByRole('alertdialog')).toBeVisible({ timeout: 3000 });
});

test('five wrong tries in a minute: a short wait', async ({ page, context }) => {
  const venueHref = await openCounter(page);
  await page.getByTestId('counter-codes').uncheck();
  const guest = await context.newPage();
  await guest.goto(venueHref);
  for (let i = 0; i < 5; i++) {
    await guest.getByTestId('venue-number').fill(String(200 + i));
    await guest.getByTestId('venue-track').click();
    await expect(guest.getByTestId('venue-problem')).toHaveAttribute('data-problem', 'notFound');
  }
  await guest.getByTestId('venue-number').fill('300');
  await guest.getByTestId('venue-track').click();
  await expect(guest.getByTestId('venue-problem')).toHaveAttribute('data-problem', 'wait');
  await expect(guest.getByTestId('venue-problem')).toContainText('Çok fazla deneme');
  await expect(guest.getByTestId('venue-track')).toBeDisabled();
});
