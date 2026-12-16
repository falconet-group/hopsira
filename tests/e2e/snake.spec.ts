import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function demoOrder(request: APIRequestContext): Promise<{ guestToken: string; staffToken: string; number: number }> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return res.json();
}

const snake = (p: Page) => p.getByTestId('snake');
const attr = async (p: Page, name: string) => Number(await snake(p).getAttribute(`data-${name}`));

/** A little in-page player: steers the head towards the food. Returns a function that stops it. */
async function startBot(p: Page) {
  await p.evaluate(() => {
    const opposite: Record<string, string> = { up: 'down', down: 'up', left: 'right', right: 'left' };
    const key: Record<string, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    (window as unknown as { bot: number }).bot = window.setInterval(() => {
      const el = document.querySelector<HTMLElement>('[data-testid="snake"]');
      if (!el || el.dataset.state !== 'playing') return;
      const n = Number(el.dataset.size);
      const [h, f, dir] = [Number(el.dataset.head), Number(el.dataset.food), el.dataset.dir!];
      const [hr, hc, fr, fc] = [Math.floor(h / n), h % n, Math.floor(f / n), f % n];
      const want = [fc > hc && 'right', fc < hc && 'left', fr > hr && 'down', fr < hr && 'up'].filter(Boolean) as string[];
      const next = want.find((d) => d !== opposite[dir]) ?? (dir === 'left' || dir === 'right' ? (hr > 0 ? 'up' : 'down') : hc > 0 ? 'left' : 'right');
      if (next !== dir) window.dispatchEvent(new KeyboardEvent('keydown', { key: key[next] }));
    }, 25);
  });
  return () => p.evaluate(() => clearInterval((window as unknown as { bot: number }).bot));
}

test('Snake: start, turn by keys, swipe and arrow pad, pause, crash, play again', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games`);
  await page.locator('article[data-game="snake"]').getByTestId('play').click();
  await expect(snake(page)).toHaveAttribute('data-state', 'ready');
  await expect(page.getByTestId('snake-veil')).toContainText('Yılan');
  await expect(page.getByTestId('snake-best')).toHaveText('–');
  // A 360 px phone gets a board of at least 12 cells, each at least 20 px wide.
  const box = (await page.locator('.board').boundingBox())!;
  const size = await attr(page, 'size');
  expect(size).toBeGreaterThanOrEqual(12);
  expect(box.width / size).toBeGreaterThanOrEqual(20);

  await page.getByTestId('snake-start').click();
  await expect(snake(page)).toHaveAttribute('data-state', 'playing');
  const head0 = await attr(page, 'head');
  await expect.poll(() => attr(page, 'head')).not.toBe(head0);

  // Keys: W turns up; a reverse (down) is ignored.
  await page.keyboard.press('w');
  await expect(snake(page)).toHaveAttribute('data-dir', 'up');
  await page.keyboard.press('ArrowDown');
  await expect(snake(page)).toHaveAttribute('data-dir', 'up');
  // Swipe right on the board.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(snake(page)).toHaveAttribute('data-dir', 'right');

  // Pause: nothing moves until resumed.
  await page.getByTestId('snake-pause').click();
  await expect(snake(page)).toHaveAttribute('data-state', 'paused');
  const still = await attr(page, 'head');
  await page.waitForTimeout(600);
  expect(await attr(page, 'head')).toBe(still);
  await page.getByTestId('snake-resume').click();
  await expect(snake(page)).toHaveAttribute('data-state', 'playing');

  // Heading right into the wall ends the game (walls do not wrap by default).
  await expect(snake(page)).toHaveAttribute('data-state', 'over', { timeout: 6000 });
  await expect(page.getByTestId('snake-veil')).toContainText('Oyun bitti');
  const final = await attr(page, 'score');
  await expect(page.getByTestId('snake-final')).toHaveText(`${final} puan`);
  await expect(page.getByTestId('snake-best')).toHaveText(String(final));

  // The arrow pad option shows four buttons, is remembered, and turns the snake.
  await page.getByTestId('snake-pad-option').check();
  await expect(page.getByTestId('snake-pad').getByRole('button')).toHaveCount(4);
  await page.getByTestId('snake-again').click();
  await expect(snake(page)).toHaveAttribute('data-state', 'playing');
  await page.getByRole('button', { name: 'Yukarı' }).click();
  await expect(snake(page)).toHaveAttribute('data-dir', 'up');
  await page.reload();
  await expect(page.getByTestId('snake-pad')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Snake: eating scores and grows, a new best is kept on the phone', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/snake`);
  await page.getByTestId('snake-start').click();
  const stop = await startBot(page);
  await expect.poll(() => attr(page, 'score'), { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
  await stop();
  const score = await attr(page, 'score');
  expect(await attr(page, 'length')).toBeGreaterThanOrEqual(3 + score);
  await expect(snake(page)).toHaveAttribute('data-state', 'over', { timeout: 10_000 });
  await expect(page.getByTestId('snake-new-best')).toHaveText('Yeni rekor!');
  const best = await page.getByTestId('snake-best').textContent();
  expect(Number(best)).toBeGreaterThanOrEqual(3);
  await page.reload();
  await expect(page.getByTestId('snake-best')).toHaveText(best!);
  // Walls that wrap keep their own best.
  await page.getByTestId('snake-wrap').check();
  await expect(page.getByTestId('snake-best')).toHaveText('–');
});

test('Snake pauses for the Ready alert and when the page is hidden', async ({ page, request }) => {
  const o = await demoOrder(request);
  await page.goto(`/demo/o/${o.guestToken}/games/snake`);
  await page.getByTestId('snake-start').click();
  await page.keyboard.press('ArrowUp');

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(snake(page)).toHaveAttribute('data-state', 'paused');
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.getByTestId('snake-resume').click();
  await page.keyboard.press('ArrowLeft');
  await expect(snake(page)).toHaveAttribute('data-state', 'playing');

  const res = await request.post(`/api/v1/public/demo/staff/${o.staffToken}/status`, { data: { status: 'ready' } });
  expect(res.ok()).toBe(true);
  await expect(page.getByRole('alertdialog')).toBeVisible({ timeout: 3000 });
  await expect(snake(page)).toHaveAttribute('data-state', 'paused');
});
