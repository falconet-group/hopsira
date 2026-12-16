import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function demoOrder(request: APIRequestContext): Promise<{ guestToken: string; staffToken: string; number: number }> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return res.json();
}

const ms = (p: Page) => p.getByTestId('ms');
const cell = (p: Page, i: number) => p.locator(`[data-testid="ms-cell"][data-index="${i}"]`);
const opened = (p: Page) => p.locator('[data-testid="ms-cell"].open');
const mines = async (p: Page) => (await ms(p).getAttribute('data-mines'))!.split(',').filter(Boolean).map(Number);
/** Closed squares without a mine, read from the page. */
async function safeClosed(p: Page): Promise<number[]> {
  const m = new Set(await mines(p));
  const open = await p.locator('[data-testid="ms-cell"]').evaluateAll((els) => els.map((e) => e.classList.contains('open')));
  return open.flatMap((o, k) => (o || m.has(k) ? [] : [k]));
}

test('Minesweeper: levels, a safe first tap, flags by mode, hold, right click and keys, kept on the phone', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games`);
  await page.locator('article[data-game="minesweeper"]').getByTestId('play').click();
  await expect(ms(page)).toHaveAttribute('data-state', 'ready');
  // Kolay (8 × 8) to start; Orta is 9 × 11, Zor 9 × 14.
  await expect(page.getByTestId('ms-cell')).toHaveCount(64);
  await page.locator('[data-testid="ms-level"][data-level="medium"]').click();
  await expect(page.getByTestId('ms-cell')).toHaveCount(99);
  await page.locator('[data-testid="ms-level"][data-level="hard"]').click();
  await expect(page.getByTestId('ms-cell')).toHaveCount(126);
  await page.locator('[data-testid="ms-level"][data-level="easy"]').click();
  await expect(page.getByTestId('ms-left')).toHaveText('10');
  await expect(cell(page, 0)).toHaveAttribute('aria-label', '1. satır, 1. sütun: kapalı');

  // The first tap never hits a mine and opens an area around it.
  await cell(page, 27).click();
  await expect(ms(page)).toHaveAttribute('data-state', 'playing');
  const m = await mines(page);
  expect(m).toHaveLength(10);
  for (const k of [18, 19, 20, 26, 27, 28, 34, 35, 36]) expect(m).not.toContain(k);
  expect(await opened(page).count()).toBeGreaterThan(1);

  // Flag mode: a tap flags a closed square, a second tap takes the flag off.
  const [a, b, c] = m;
  await page.getByTestId('ms-flag').click();
  await cell(page, a!).click();
  await expect(cell(page, a!)).toHaveAttribute('aria-label', /bayrak$/);
  await expect(page.getByTestId('ms-left')).toHaveText('9');
  await cell(page, a!).click();
  await expect(page.getByTestId('ms-left')).toHaveText('10');
  await page.getByTestId('ms-dig').click();
  // A right click flags, and a flagged square does not open on a tap.
  await cell(page, a!).click({ button: 'right' });
  await expect(page.getByTestId('ms-left')).toHaveText('9');
  await cell(page, a!).click();
  await expect(ms(page)).toHaveAttribute('data-state', 'playing');
  await expect(cell(page, a!)).not.toHaveClass(/open/);
  // Holding a square flags it; lifting the finger does not open it as well.
  const box = (await cell(page, b!).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await page.mouse.up();
  await expect(page.getByTestId('ms-left')).toHaveText('8');
  await expect(ms(page)).toHaveAttribute('data-state', 'playing');
  // Keys: arrows move along the field, F flags.
  await cell(page, c!).focus();
  await page.keyboard.press('f');
  await expect(page.getByTestId('ms-left')).toHaveText('7');
  await cell(page, 0).focus();
  await page.keyboard.press('ArrowRight');
  await expect(cell(page, 1)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(cell(page, 9)).toBeFocused();
  // The clock runs once the first square is open.
  await expect(page.getByTestId('ms-time')).not.toHaveText('0:00', { timeout: 3000 });

  // Back to the order and in again: the same field, flags and open squares.
  const shown = await opened(page).count();
  await page.goto(`/demo/o/${o.guestToken}`);
  await page.goto(`/demo/o/${o.guestToken}/games/minesweeper`);
  expect(await mines(page)).toEqual(m);
  await expect(opened(page)).toHaveCount(shown);
  await expect(page.getByTestId('ms-left')).toHaveText('7');
  await expect(page.getByTestId('ms-time')).not.toHaveText('0:00');

  // "Yeni oyun" asks once more before throwing the game away.
  await page.getByTestId('ms-new').click();
  await expect(page.getByTestId('ms-new')).toHaveText('Emin misin?');
  await page.getByTestId('ms-new').click();
  await expect(ms(page)).toHaveAttribute('data-state', 'ready');
  await expect(opened(page)).toHaveCount(0);
  await expect(page.getByTestId('ms-left')).toHaveText('10');
  await expect(page.getByTestId('ms-time')).toHaveText('0:00');
  expect(errors).toEqual([]);
});

test('Minesweeper: clearing the field wins with a time and a new best; a mine loses and shows them all', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/minesweeper`);
  await cell(page, 27).click();
  for (const k of await safeClosed(page)) {
    if (await cell(page, k).evaluate((e) => !e.classList.contains('open'))) await cell(page, k).click();
  }
  await expect(ms(page)).toHaveAttribute('data-state', 'won');
  await expect(page.getByTestId('ms-end')).toContainText('Tarlayı temizledin!');
  await expect(page.getByTestId('ms-final')).toHaveText(/^Süre: 0:\d\d$/);
  await expect(page.getByTestId('ms-new-best')).toHaveText('Yeni rekor!');
  await expect(page.getByTestId('ms-best')).toHaveText(/^0:\d\d$/);
  await expect(page.getByTestId('ms-left')).toHaveText('0');
  const best = await page.getByTestId('ms-best').textContent();

  // A finished game is not kept: a reload gives a fresh field, the best stays.
  await page.reload();
  await expect(ms(page)).toHaveAttribute('data-state', 'ready');
  await expect(page.getByTestId('ms-best')).toHaveText(best!);

  // A mine ends the game and every mine is shown; the best does not change.
  await cell(page, 27).click();
  const m = await mines(page);
  await cell(page, m[0]!).click();
  await expect(ms(page)).toHaveAttribute('data-state', 'lost');
  await expect(page.getByTestId('ms-end')).toContainText('Mayına bastın!');
  await expect(cell(page, m[0]!)).toHaveClass(/hit/);
  await expect(page.locator('[data-testid="ms-cell"].shown')).toHaveCount(9);
  await expect(page.getByTestId('ms-new-best')).toHaveCount(0);
  await expect(page.getByTestId('ms-best')).toHaveText(best!);
  // Each level keeps its own best.
  await page.locator('[data-testid="ms-end"] [data-testid="ms-level"][data-level="hard"]').click();
  await expect(page.getByTestId('ms-best')).toHaveText('–');
  await expect(page.getByTestId('ms-cell')).toHaveCount(126);
});

test('Minesweeper stops the clock and takes no taps while the Ready alert shows', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/minesweeper`);
  await cell(page, 27).click();
  const shown = await opened(page).count();
  const [next] = await safeClosed(page);
  const res = await request.post(`/api/v1/public/demo/staff/${o.staffToken}/status`, { data: { status: 'ready' } });
  expect(res.ok()).toBe(true);
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 3000 });
  const time = await page.getByTestId('ms-time').textContent();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('ms-time')).toHaveText(time!);
  await cell(page, next!).dispatchEvent('click');
  await expect(opened(page)).toHaveCount(shown);
});
