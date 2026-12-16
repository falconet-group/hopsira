import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function demoOrder(request: APIRequestContext): Promise<{ guestToken: string; staffToken: string; number: number }> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return res.json();
}

const game = (p: Page) => p.getByTestId('g2048');
const boardOf = async (p: Page) => (await game(p).getAttribute('data-board'))!.split(',').map(Number);

/** Puts a game on the phone as if the guest had played to here, then reloads the page. */
async function seed(p: Page, rows: number[][], score = 0, best: number | null = null) {
  const tiles = rows.flat().flatMap((value, cell) => (value ? [{ value, cell }] : [])).map((t, i) => ({ id: i + 1, ...t }));
  const saved = { game: { size: 4, tiles, score, nextId: tiles.length + 1, won: false, over: false }, bestAtStart: best };
  await p.evaluate(
    ([s, b]) => {
      localStorage.setItem('hopsira.games.2048.game', s);
      if (b === null) localStorage.removeItem('hopsira.games.best.2048');
      else localStorage.setItem('hopsira.games.best.2048', String(b));
    },
    [JSON.stringify(saved), best] as const,
  );
  await p.reload();
  await expect(game(p)).toHaveAttribute('data-state', 'playing');
}

test('2048: opens from the library, slides by keys and swipes, keeps the game on the phone', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games`);
  await page.locator('article[data-game="2048"]').getByTestId('play').click();
  await expect(game(page)).toHaveAttribute('data-state', 'playing');
  // A new game: two tiles of 2 or 4, no points yet.
  const start = (await boardOf(page)).filter(Boolean);
  expect(start).toHaveLength(2);
  for (const v of start) expect([2, 4]).toContain(v);
  await expect(page.getByTestId('g2048-score')).toHaveText('0');
  await expect(page.getByTestId('g2048-best')).toHaveText('–');

  // A known board: 2 2 in the top row. Left merges them into a 4 for 4 points and adds a tile.
  await seed(page, [[0, 2, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('g2048-score')).toHaveText('4');
  let b = await boardOf(page);
  expect(b[0]).toBe(4);
  expect(b.filter(Boolean)).toHaveLength(2);
  await expect(page.getByTestId('g2048-best')).toHaveText('4');

  // A swipe down moves the 4 to the bottom row. The board is set first: the tile added after
  // the last move lands at random and could sit under the 4.
  await seed(page, [[4, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 2]], 4, 4);
  const box = (await page.locator('.board').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3 + 80, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await boardOf(page))[12]).toBe(4);

  // Back to the order and in again: the same board and score.
  b = await boardOf(page);
  await page.goto(`/demo/o/${o.guestToken}`);
  await page.goto(`/demo/o/${o.guestToken}/games/2048`);
  expect(await boardOf(page)).toEqual(b);
  await expect(page.getByTestId('g2048-score')).toHaveText('4');

  // "New game" with points on the board asks once more before throwing them away.
  await page.getByTestId('g2048-new').click();
  await expect(page.getByTestId('g2048-new')).toHaveText('Emin misin?');
  expect(await boardOf(page)).toEqual(b);
  await page.getByTestId('g2048-new').click();
  await expect(page.getByTestId('g2048-score')).toHaveText('0');
  expect((await boardOf(page)).filter(Boolean)).toHaveLength(2);
  expect(errors).toEqual([]);
});

test('2048: making 2048 shows the banner once, and the game goes on', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/2048`);
  await seed(page, [[1024, 1024, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 20000);
  await page.keyboard.press('a');
  await expect(game(page)).toHaveAttribute('data-state', 'won');
  await expect(page.getByTestId('g2048-veil')).toContainText('2048 yaptın!');
  expect((await boardOf(page))[0]).toBe(2048);
  await expect(page.getByTestId('g2048-score')).toHaveText('22048');
  // Moves wait while the banner shows.
  const b = await boardOf(page);
  await page.keyboard.press('ArrowRight');
  expect(await boardOf(page)).toEqual(b);
  await page.getByTestId('g2048-keep').click();
  await expect(game(page)).toHaveAttribute('data-state', 'playing');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => boardOf(page)).not.toEqual(b);
  await expect(game(page)).toHaveAttribute('data-state', 'playing');
});

test('2048: no moves left ends the game with the final score and a new best', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/2048`);
  // After sliding left the only empty cell is bottom right; whatever lands there, nothing can merge.
  await seed(page, [[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 8], [0, 16, 32, 64]], 500, 120);
  await expect(page.getByTestId('g2048-best')).toHaveText('120');
  await page.keyboard.press('ArrowLeft');
  await expect(game(page)).toHaveAttribute('data-state', 'over');
  await expect(page.getByTestId('g2048-veil')).toContainText('Hamle kalmadı');
  await expect(page.getByTestId('g2048-final')).toHaveText('500 puan');
  await expect(page.getByTestId('g2048-new-best')).toHaveText('Yeni rekor!');
  // A finished game starts again at once, without asking.
  await page.getByTestId('g2048-again').click();
  await expect(game(page)).toHaveAttribute('data-state', 'playing');
  await expect(page.getByTestId('g2048-score')).toHaveText('0');
  await expect(page.getByTestId('g2048-best')).toHaveText('500');
});

test('2048 takes no moves while the Ready alert shows', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/2048`);
  await seed(page, [[0, 0, 0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  const res = await request.post(`/api/v1/public/demo/staff/${o.staffToken}/status`, { data: { status: 'ready' } });
  expect(res.ok()).toBe(true);
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 3000 });
  await page.keyboard.press('ArrowLeft');
  expect((await boardOf(page))[3]).toBe(2);
});
