import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

interface DemoOrder {
  number: number;
  guestToken: string;
  staffToken: string;
}

async function demoOrder(request: APIRequestContext): Promise<DemoOrder> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return res.json();
}

const cell = (p: Page, i: number) => p.locator(`[data-testid="ttt-cell"][data-index="${i}"]`);

async function play(p: Page, i: number) {
  await expect(p.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
  await cell(p, i).click();
  await expect(cell(p, i)).not.toHaveAttribute('data-mark', '');
}

/** Two guests open Tic-Tac-Toe and press Find opponent. Returns [first mover, second mover]. */
async function matched(pa: Page, pb: Page, a: DemoOrder, b: DemoOrder): Promise<[Page, Page]> {
  await pa.goto(`/demo/o/${a.guestToken}/games/tic-tac-toe`);
  await pa.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('searching')).toBeVisible();
  await pb.goto(`/demo/o/${b.guestToken}/games/tic-tac-toe`);
  await pb.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('ttt-board')).toBeVisible();
  await expect(pb.getByTestId('ttt-board')).toBeVisible();
  await expect(pa.getByTestId('match-found')).toBeVisible();
  const aFirst = (await pa.getByTestId('turn').getAttribute('data-mine')) === 'true';
  return aFirst ? [pa, pb] : [pb, pa];
}

test('the order page opens a game library with all eight games and the order on top', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}`);
  await expect(page.getByTestId('order-number')).toHaveText(String(o.number));
  // The ready games sit right on the order screen, one tap each; planned ones do not.
  const quick = page.getByTestId('quick-game');
  await expect(quick).toHaveCount(6);
  await expect(page.locator('[data-testid="quick-game"][data-game="memory-match"]')).toHaveCount(0);
  await page.locator('[data-testid="quick-game"][data-game="snake"]').click();
  await expect(page.getByTestId('snake')).toBeVisible();
  await expect(page.getByTestId('order-bar')).toContainText(String(o.number));
  await page.goto(`/demo/o/${o.guestToken}`);
  await page.getByTestId('open-games').click();
  await expect(page.getByTestId('game-library')).toBeVisible();
  await expect(page.getByTestId('game-card')).toHaveCount(8);
  await expect(page.getByTestId('play')).toHaveCount(6);
  await expect(page.locator('article[data-game="memory-match"]')).toContainText('Yakında');
  await expect(page.getByTestId('order-bar')).toContainText(String(o.number));
  await expect(page.getByTestId('bar-status')).toHaveText('Bekliyor');

  // A planned game says so instead of pretending.
  await page.goto(`/demo/o/${o.guestToken}/games/minesweeper`);
  await expect(page.getByTestId('game-soon')).toBeVisible();
  // Back to the order keeps the same order.
  await page.getByTestId('back-to-order').click();
  await expect(page.getByTestId('order-number')).toHaveText(String(o.number));
});

test('two guests find each other, play to a win, and rematch with the other starting', async ({ context, request }) => {
  const [a, b] = [await demoOrder(request), await demoOrder(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];
  const [first, second] = await matched(pa, pb, a, b);

  await expect(second.getByTestId('turn')).toContainText('Rakibin oynuyor');
  // A tap out of turn does nothing.
  await cell(second, 8).click({ force: true });
  await expect(cell(second, 8)).toHaveAttribute('data-mark', '');

  await play(first, 0);
  await play(second, 3);
  await play(first, 1);
  await play(second, 4);
  await play(first, 2);
  await expect(first.getByTestId('result-title')).toHaveText('Kazandın!');
  await expect(second.getByTestId('result-title')).toHaveText('Kaybettin');
  await expect(first.getByTestId('me')).toContainText('1');

  await first.getByTestId('rematch').click();
  await expect(first.getByTestId('rematch-waiting')).toBeVisible();
  await expect(second.getByTestId('rematch-asked')).toBeVisible();
  await second.getByTestId('rematch').click();
  await expect(second.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
  await expect(first.getByTestId('turn')).toHaveAttribute('data-mine', 'false');
  await expect(first.locator('[data-testid="ttt-cell"][data-mark="x"], [data-testid="ttt-cell"][data-mark="o"]')).toHaveCount(0);

  // Reloading in the middle of a round comes back to the same board.
  await play(second, 4);
  await first.reload();
  await expect(cell(first, 4)).not.toHaveAttribute('data-mark', '');
  await expect(first.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
});

test('a friend joins with the 4-digit code; searching can be cancelled', async ({ context, request }) => {
  const [a, b] = [await demoOrder(request), await demoOrder(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];

  await pa.goto(`/demo/o/${a.guestToken}/games/tic-tac-toe`);
  await pa.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('searching')).toBeVisible();
  await pa.getByTestId('cancel-search').click();
  await expect(pa.getByTestId('find-opponent')).toBeVisible();

  await pa.getByTestId('create-code').click();
  const code = (await pa.getByTestId('room-code').innerText()).trim();
  expect(code).toMatch(/^\d{4}$/);

  await pb.goto(`/demo/o/${b.guestToken}/games/tic-tac-toe`);
  await pb.getByTestId('join-code-input').fill(code === '9999' ? '1000' : '9999');
  await pb.getByTestId('join-code').click();
  await expect(pb.getByTestId('lobby-notice')).toContainText('bulamadık');
  await pb.getByTestId('join-code-input').fill(code);
  await pb.getByTestId('join-code').click();
  await expect(pb.getByTestId('ttt-board')).toBeVisible();
  await expect(pa.getByTestId('ttt-board')).toBeVisible();
});

test('Ready during a game: the alert covers it, the opponent is told, the way back keeps the alert', async ({ context, request }) => {
  const [a, b] = [await demoOrder(request), await demoOrder(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];
  await matched(pa, pb, a, b);

  const pressed = await request.post(`/api/v1/public/demo/staff/${a.staffToken}/status`, { data: { status: 'ready' } });
  expect(pressed.ok()).toBe(true);

  const alert = pa.getByRole('alertdialog');
  await expect(alert).toBeVisible({ timeout: 3000 });
  await expect(pa.getByTestId('ready-kicker')).toHaveText('SİPARİŞİN HAZIR');
  await expect(alert).toContainText(String(a.number));
  await expect(pb.getByTestId('turn')).toContainText('Rakibinin siparişi hazır');
  await expect(pa.getByTestId('bar-status')).toHaveText('Hazır');

  await pa.getByTestId('ready-back').click();
  await expect(pa.getByTestId('order-number')).toHaveText(String(a.number));
  await expect(pa.getByRole('alertdialog')).toBeVisible();
});
