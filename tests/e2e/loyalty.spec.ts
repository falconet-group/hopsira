import { expect, test, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';

const API = '/api/v1/public/demo';
type Order = { guestToken: string; staffToken: string; number: number };

const newOrder = async (request: APIRequestContext) =>
  (await (await request.post(`${API}/orders`, { data: { locale: 'tr' } })).json()) as Order;
const setStatus = (request: APIRequestContext, o: Order, status: string) =>
  request.post(`${API}/staff/${o.staffToken}/status`, { data: { status } });
/** Staff press Ready, then "Teslim edildi" (Delivered): only the second one gives the stamp. */
async function deliver(request: APIRequestContext, o: Order) {
  await setStatus(request, o, 'ready');
  await setStatus(request, o, 'completed');
}

/** A finished visit without the screen: the context's request shares the phone's card cookie. */
async function quickVisit(context: BrowserContext) {
  const o = await newOrder(context.request);
  await context.request.post(`${API}/guest/${o.guestToken}/loyalty`, { data: { join: true } });
  await deliver(context.request, o);
}

const card = (p: Page) => p.getByTestId('loyalty');
const stamps = (p: Page) => card(p).locator('.slot.on');

test('earning a stamp: start the card, no stamp at Ready, the stamp lands at Delivered', async ({ page, context }) => {
  const o = await newOrder(context.request);
  await page.goto(`/demo/s/${o.staffToken}`);
  await expect(page.getByTestId('staff-loyalty')).toContainText('Misafir kart başlatmadı.');

  const guest = await context.newPage();
  await guest.goto(`/demo/o/${o.guestToken}`);
  // No card and no cookie until the guest asks for one.
  await expect(card(guest)).toContainText('Üyelik yok. İsim, telefon ya da e-posta istemiyoruz.');
  expect((await context.cookies()).filter((c) => c.name === 'hopsira_card')).toHaveLength(0);
  await guest.getByTestId('loyalty-start').click();
  await expect(card(guest)).toHaveAttribute('data-stamps', '0');
  await expect(guest.getByTestId('loyalty-order')).toHaveAttribute('data-order', 'pending');
  await expect(guest.getByTestId('loyalty-left')).toHaveText('8 damga kaldı');
  await expect(page.getByTestId('staff-stamps')).toHaveText('0/8');

  // The card is an HttpOnly cookie: the page's own scripts cannot read it.
  const [cookie] = (await context.cookies()).filter((c) => c.name === 'hopsira_card');
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/api/v1/public/demo/guest' });
  expect(await guest.evaluate(() => document.cookie + JSON.stringify(localStorage))).not.toContain(cookie!.value);

  // Ready rings the phone but gives no stamp yet.
  await page.getByTestId('press-ready').click();
  await expect(guest.getByRole('alertdialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Teslim edildi' })).toBeVisible();
  await expect(card(guest)).toHaveAttribute('data-stamps', '0');
  await expect(guest.getByTestId('loyalty-order')).toHaveAttribute('data-order', 'pending');
  await expect(page.getByTestId('staff-stamps')).toHaveText('0/8');

  await page.getByRole('button', { name: 'Teslim edildi' }).click();
  await expect(guest.getByTestId('thanks')).toBeVisible();
  await expect(card(guest)).toHaveAttribute('data-stamps', '1', { timeout: 3000 });
  await expect(stamps(guest)).toHaveCount(1);
  // The newest stamp is the one that animates in and keeps the ring.
  await expect(stamps(guest).first()).toHaveClass(/last/);
  expect(await stamps(guest).first().evaluate((el) => getComputedStyle(el).animationName)).toContain('stamp-in');
  await expect(guest.getByTestId('loyalty-order')).toHaveAttribute('data-order', 'earned');
  await expect(guest.getByTestId('loyalty-left')).toHaveText('7 damga kaldı');
  await expect(guest.getByRole('img', { name: 'Sadakat kartı: 1/8 damga' })).toBeVisible();
  await expect(page.getByTestId('staff-stamps')).toHaveText('1/8');
});

test('no double stamp: refresh, reconnect and a second phone add nothing', async ({ page, context, browser }) => {
  const o = await newOrder(context.request);
  const guest = await context.newPage();
  await guest.goto(`/demo/o/${o.guestToken}`);
  await guest.getByTestId('loyalty-start').click();
  await expect(card(guest)).toHaveAttribute('data-stamps', '0');
  await setStatus(context.request, o, 'ready');
  await expect(guest.getByRole('alertdialog')).toBeVisible();
  await expect(card(guest)).toHaveAttribute('data-stamps', '0');
  await page.goto(`/demo/s/${o.staffToken}`);
  await page.getByRole('button', { name: 'Teslim edildi' }).click();
  await expect(guest.getByTestId('thanks')).toBeVisible();
  await expect(card(guest)).toHaveAttribute('data-stamps', '1');

  for (let i = 0; i < 2; i++) {
    await guest.reload();
    await expect(card(guest)).toHaveAttribute('data-stamps', '1');
  }
  // Back from the background: the page reconnects and asks again.
  await guest.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow')));
  await page.reload();
  await expect(card(guest)).toHaveAttribute('data-stamps', '1');
  await expect(stamps(guest)).toHaveCount(1);
  await expect(page.getByTestId('staff-stamps')).toHaveText('1/8');

  // Another phone opens the same order link: its own card gets nothing from this order.
  const other = await browser.newContext();
  const stranger = await other.newPage();
  await stranger.goto(`/demo/o/${o.guestToken}`);
  await stranger.getByTestId('loyalty-start').click();
  await expect(card(stranger)).toHaveAttribute('data-stamps', '0');
  await expect(stranger.getByTestId('loyalty-order')).toHaveAttribute('data-order', 'other_card');
  await other.close();
  await guest.reload();
  await expect(card(guest)).toHaveAttribute('data-stamps', '1');
});

test('full card: the reward shows, staff mark it used, the card starts again', async ({ page, context }) => {
  for (let i = 0; i < 7; i++) await quickVisit(context);

  // The eighth visit. A returning phone needs no tap: the card is already there.
  const o = await newOrder(context.request);
  const guest = await context.newPage();
  await guest.goto(`/demo/o/${o.guestToken}`);
  await expect(card(guest)).toHaveAttribute('data-stamps', '7');
  await expect(guest.getByTestId('loyalty-start')).toHaveCount(0);
  await expect(guest.getByTestId('loyalty-left')).toHaveText('1 damga kaldı');

  await page.goto(`/demo/s/${o.staffToken}`);
  await expect(page.getByTestId('staff-stamps')).toHaveText('7/8');
  await expect(page.getByTestId('redeem')).toHaveCount(0);
  await page.getByTestId('press-ready').click();
  await page.getByRole('button', { name: 'Teslim edildi' }).click();

  await expect(card(guest)).toHaveAttribute('data-reward', 'true');
  await expect(stamps(guest)).toHaveCount(8);
  await expect(guest.getByTestId('loyalty-reward')).toContainText('Ödülün hazır!');
  await expect(guest.getByTestId('loyalty-reward')).toContainText('Kasada bu ekranı göster.');
  // The guest page has no way to use the reward by itself.
  await expect(guest.getByRole('button', { name: 'Ödül verildi' })).toHaveCount(0);

  await expect(page.getByTestId('staff-loyalty')).toContainText('Ödül hazır');
  await page.getByTestId('redeem').click();
  await expect(page.getByTestId('staff-stamps')).toHaveText('0/8');
  await expect(page.getByTestId('redeem')).toHaveCount(0);

  await expect(card(guest)).toHaveAttribute('data-stamps', '0');
  await expect(card(guest)).toHaveAttribute('data-reward', 'false');
  await expect(stamps(guest)).toHaveCount(0);
  await expect(guest.getByTestId('loyalty-left')).toHaveText('8 damga kaldı');

  // And the next visit puts the first stamp on the new card.
  await quickVisit(context);
  await guest.reload();
  await expect(card(guest)).toHaveAttribute('data-stamps', '1');
});

test('the guest can delete the card; Arabic reads right to left', async ({ context }) => {
  const o = await newOrder(context.request);
  const guest = await context.newPage();
  await guest.goto(`/demo/o/${o.guestToken}?lang=ar`);
  await expect(guest.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(card(guest)).toContainText('بطاقة ولائك');
  await guest.getByTestId('loyalty-start').click();
  await expect(guest.getByTestId('loyalty-left')).toHaveText('الأختام المتبقية: 8');
  // The page must not scroll sideways with the card on it.
  expect(await guest.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await guest.getByTestId('loyalty-remove').click();
  await guest.getByTestId('loyalty-remove-yes').click();
  await expect(guest.getByTestId('loyalty-start')).toBeVisible();
  expect((await context.cookies()).filter((c) => c.name === 'hopsira_card')).toHaveLength(0);
});
