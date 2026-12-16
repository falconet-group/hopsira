import { expect, test, type Page } from '@playwright/test';
import { REVIEW_URL } from '../../playwright.config';

async function startDemo(page: Page) {
  await page.goto('/#demo');
  await page.getByTestId('start-demo').click();
  await expect(page.getByTestId('staff-panel')).toBeVisible();
  return (await page.getByTestId('open-guest').getAttribute('href'))!;
}

test('make your phone ring: unlock, Ready, takeover, Geliyorum opens the Google review page', async ({ page, context }) => {
  // Answer the review link locally so the test never reaches Google.
  await context.route('https://g.page/**', (r) => r.fulfill({ contentType: 'text/html', body: '<title>review</title>' }));
  const guestHref = await startDemo(page);
  const number = await page.getByTestId('staff-number').innerText();
  await expect(page.getByTestId('guest-presence')).toContainText('kapalı');

  const guest = await context.newPage();
  await guest.goto(guestHref);
  await expect(guest.getByTestId('order-number')).toHaveText(number);
  await expect(guest.getByTestId('status-pill')).toHaveText('Bekliyor');
  await guest.getByTestId('unlock').click();
  await expect(guest.getByTestId('sound-on')).toContainText('Ses açık');

  // Staff screen sees the guest page open, then presses Ready.
  await expect(page.getByTestId('guest-presence')).toContainText('açık');
  const pressed = Date.now();
  await page.getByTestId('press-ready').click();

  const takeover = guest.getByRole('alertdialog');
  await expect(takeover).toBeVisible({ timeout: 2000 });
  expect(Date.now() - pressed).toBeLessThan(2000);
  await expect(takeover).toContainText('Hop! Sıran geldi.');
  await expect(takeover).toContainText(number);
  await expect(takeover).toHaveAttribute('data-ringing', 'true');
  await expect(takeover).toBeFocused();
  await expect(guest).toHaveTitle(`${number} HAZIR · Hopsira`);

  await expect(takeover).toContainText('Google yorum sayfası açılır');

  // Geliyorum: the card closes, the staff screen sees it, the review page opens in a new tab.
  const [review] = await Promise.all([
    context.waitForEvent('page'),
    takeover.getByRole('link', { name: 'Geliyorum' }).click(),
  ]);
  await review.waitForLoadState();
  expect(review.url()).toBe(REVIEW_URL);
  await expect(takeover).toBeHidden();
  await expect(guest.getByTestId('ack')).toContainText('Personel geldiğini gördü.');
  await expect(guest.getByTestId('review')).toHaveAttribute('href', REVIEW_URL);
  await expect(page.getByTestId('ack-state')).toHaveAttribute('data-ack', 'true');

  // Reloading does not bring the card back once the guest said Geliyorum.
  await guest.reload();
  await expect(guest.getByTestId('ack')).toBeVisible();
  await expect(guest.getByRole('alertdialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'Teslim edildi' }).click();
  await expect(guest.getByTestId('thanks')).toBeVisible();
  await expect(guest.getByTestId('thanks').getByTestId('review')).toHaveText('Google’da değerlendir');
});

test('a guest who opens the page after Ready sees the takeover at once', async ({ page, context }) => {
  const guestHref = await startDemo(page);
  await page.getByTestId('press-ready').click();
  await expect(page.getByTestId('staff-status')).toHaveText('Hazır');
  const guest = await context.newPage();
  await guest.goto(guestHref);
  await expect(guest.getByRole('alertdialog')).toBeVisible();
});

test('the guest page re-fetches state when it comes back to the foreground', async ({ page, context }) => {
  const guestHref = await startDemo(page);
  const guest = await context.newPage();
  // Simulate a stream frozen in the background: it connects but never delivers anything.
  await guest.route('**/stream**', () => {});
  await guest.goto(guestHref);
  await expect(guest.getByTestId('status-pill')).toHaveText('Bekliyor');
  await page.getByRole('button', { name: 'Hazırlanıyor' }).click();
  await expect(page.getByTestId('staff-status')).toHaveText('Hazırlanıyor');
  await guest.waitForTimeout(1000);
  await expect(guest.getByTestId('status-pill')).toHaveText('Bekliyor'); // the hung stream showed nothing
  // Coming back to the page (pageshow) must re-fetch state without waiting for the stream.
  await guest.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow')));
  await expect(guest.getByTestId('status-pill')).toHaveText('Hazırlanıyor', { timeout: 2000 });
});

test('unknown demo links explain themselves', async ({ page }) => {
  await page.goto(`/demo/o/${'x'.repeat(32)}`);
  await expect(page.getByRole('alert')).toContainText('bulamadık');
});

test('guest page language switch keeps the order and flips to RTL', async ({ page, context }) => {
  const guestHref = await startDemo(page);
  const guest = await context.newPage();
  await guest.goto(guestHref);
  await guest.locator('summary', { hasText: 'Dil' }).click();
  await guest.getByRole('link', { name: 'العربية' }).click();
  await expect(guest.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(guest.getByTestId('unlock')).toContainText('شغّل الصوت');
  await expect(guest).toHaveURL(/lang=ar/);
});
