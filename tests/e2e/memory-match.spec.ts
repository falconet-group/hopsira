import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function demoOrder(request: APIRequestContext): Promise<{ guestToken: string; staffToken: string; number: number }> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return res.json();
}

const mm = (p: Page) => p.getByTestId('mm');
const card = (p: Page, i: number) => p.locator(`[data-testid="mm-card"][data-index="${i}"]`);
const faces = async (p: Page) => (await mm(p).getAttribute('data-faces'))!.split(',').map(Number);

/** Cards as pairs [a, b] with the same picture, read from the page. */
async function pairs(p: Page): Promise<[number, number][]> {
  const f = await faces(p);
  const seen = new Map<number, number>();
  const out: [number, number][] = [];
  f.forEach((face, i) => (seen.has(face) ? out.push([seen.get(face)!, i]) : seen.set(face, i)));
  return out;
}

test('Memory: levels, a miss turns back, a pair stays, the game survives a reload', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games`);
  await page.locator('article[data-game="memory-match"]').getByTestId('play').click();
  await expect(mm(page)).toHaveAttribute('data-state', 'ready');
  // Orta (4 × 4) to start; Kolay is 3 × 4, Zor 4 × 5.
  await expect(page.getByTestId('mm-card')).toHaveCount(16);
  await page.locator('[data-testid="mm-level"][data-level="easy"]').click();
  await expect(page.getByTestId('mm-card')).toHaveCount(12);
  await page.locator('[data-testid="mm-level"][data-level="hard"]').click();
  await expect(page.getByTestId('mm-card')).toHaveCount(20);
  await page.locator('[data-testid="mm-level"][data-level="easy"]').click();
  await expect(card(page, 0)).toHaveAttribute('aria-label', 'Kart 1: kapalı');

  // A miss: both show their shapes, count one move, then turn back by themselves.
  const ps = await pairs(page);
  const [a] = ps[0]!;
  const b = ps[1]![0];
  await card(page, a).click();
  await expect(mm(page)).toHaveAttribute('data-state', 'playing');
  await card(page, b).click();
  await expect(card(page, a)).toHaveClass(/up/);
  await expect(card(page, b)).toHaveClass(/miss/);
  await expect(page.getByTestId('mm-moves')).toHaveText('1');
  await expect(card(page, a)).not.toHaveClass(/up/, { timeout: 2000 });
  // A pair stays up and says it was found.
  const [c, d] = ps[2]!;
  await card(page, c).click();
  await card(page, d).click();
  await expect(card(page, c)).toHaveClass(/done/);
  await expect(card(page, d)).toHaveAttribute('aria-label', /bulundu/);
  await expect(page.getByTestId('mm-moves')).toHaveText('2');
  // The clock runs once the first card is turned.
  await expect(page.getByTestId('mm-time')).not.toHaveText('0:00', { timeout: 3000 });

  // Back to the order and in again: the same cards, moves and found pairs.
  const f = await faces(page);
  await page.goto(`/demo/o/${o.guestToken}`);
  await page.goto(`/demo/o/${o.guestToken}/games/memory-match`);
  expect(await faces(page)).toEqual(f);
  await expect(page.getByTestId('mm-moves')).toHaveText('2');
  await expect(card(page, c)).toHaveClass(/done/);
  await expect(page.getByTestId('mm-time')).not.toHaveText('0:00');

  // "Yeni oyun" asks once more before throwing the game away.
  await page.getByTestId('mm-new').click();
  await expect(page.getByTestId('mm-new')).toHaveText('Emin misin?');
  await page.getByTestId('mm-new').click();
  await expect(mm(page)).toHaveAttribute('data-state', 'ready');
  await expect(page.getByTestId('mm-moves')).toHaveText('0');
  await expect(page.getByTestId('mm-time')).toHaveText('0:00');
  expect(errors).toEqual([]);
});

test('Memory: finding every pair ends the game with moves, time and a new best', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/memory-match`);
  await page.locator('[data-testid="mm-level"][data-level="easy"]').click();
  for (const [a, b] of await pairs(page)) {
    await card(page, a).click();
    await card(page, b).click();
  }
  await expect(mm(page)).toHaveAttribute('data-state', 'over');
  await expect(page.getByTestId('mm-veil')).toContainText('Hepsini buldun!');
  await expect(page.getByTestId('mm-final')).toHaveText(/^6 hamle, 0:\d\d$/);
  await expect(page.getByTestId('mm-new-best')).toHaveText('Yeni rekor!');
  await expect(page.getByTestId('mm-best')).toHaveText('6');
  // A finished game is not kept: a reload deals a fresh one, the best stays.
  await page.reload();
  await expect(mm(page)).toHaveAttribute('data-state', 'ready');
  await expect(page.getByTestId('mm-best')).toHaveText('6');
  // Each level keeps its own best.
  await page.locator('[data-testid="mm-level"][data-level="hard"]').click();
  await expect(page.getByTestId('mm-best')).toHaveText('–');
});

test('Memory stops the clock and takes no taps while the Ready alert shows', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/memory-match`);
  await card(page, 0).click();
  const res = await request.post(`/api/v1/public/demo/staff/${o.staffToken}/status`, { data: { status: 'ready' } });
  expect(res.ok()).toBe(true);
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 3000 });
  const shown = await page.getByTestId('mm-time').textContent();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('mm-time')).toHaveText(shown!);
  await card(page, 1).dispatchEvent('click');
  await expect(page.getByTestId('mm-moves')).toHaveText('0');
});
