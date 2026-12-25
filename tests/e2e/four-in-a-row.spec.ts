import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function demoToken(request: APIRequestContext): Promise<string> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return (await res.json()).guestToken;
}

const col = (p: Page, c: number) => p.locator(`[data-testid="c4-col"][data-col="${c}"]`);
const discs = (p: Page, owner: 0 | 1) => p.locator(`[data-testid="c4-cell"][data-owner="${owner}"]`);
const mine = (p: Page) => p.getByTestId('turn').getAttribute('data-mine').then((v) => v === 'true');

test('Four in a Row: two guests play to four in a column', async ({ context, request }) => {
  const [a, b] = [await demoToken(request), await demoToken(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];
  await pa.goto(`/demo/o/${a}/games/four-in-a-row`);
  await pa.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('searching')).toBeVisible();
  await pb.goto(`/demo/o/${b}/games/four-in-a-row`);
  await pb.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('c4-board')).toBeVisible();
  await expect(pb.getByTestId('c4-cell')).toHaveCount(42);
  const [first, second] = (await mine(pa)) ? [pa, pb] : [pb, pa];

  // A tap out of turn drops nothing.
  await col(second, 3).click({ force: true });
  await expect(second.locator('[data-testid="c4-cell"][data-owner="0"], [data-testid="c4-cell"][data-owner="1"]')).toHaveCount(0);

  const drop = async (p: Page, c: number, total: number) => {
    await expect(p.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
    await col(p, c).click();
    await expect(pa.locator('[data-testid="c4-cell"]:not([data-owner=""])')).toHaveCount(total);
  };
  // The first player stacks column 0, the second column 1: four down wins.
  let n = 0;
  for (let i = 0; i < 3; i++) {
    await drop(first, 0, ++n);
    await drop(second, 1, ++n);
  }
  await drop(first, 0, ++n);
  // The disc landed at the bottom of column 0 first: cell 35 is the bottom-left.
  await expect(first.locator('[data-testid="c4-cell"][data-index="35"]')).not.toHaveAttribute('data-owner', '');
  await expect(first.getByTestId('result-title')).toHaveText('Kazandın!');
  await expect(second.getByTestId('result-title')).toHaveText('Kaybettin');
  await expect(first.locator('.disc.win')).toHaveCount(4);
});

test('Four in a Row against the computer: no network room, the computer answers, play to the end', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let workers = 0;
  page.on('worker', () => workers++);
  const t = await demoToken(request);
  await page.goto(`/demo/o/${t}/games/four-in-a-row`);
  await expect(page.getByTestId('vs-computer')).toBeVisible();
  // Snake and Ladders has a computer too, but no levels: the die decides every move.
  await page.goto(`/demo/o/${t}/games/snake-and-ladders`);
  await expect(page.getByTestId('vs-computer')).toBeVisible();
  await expect(page.locator('[data-testid="level"]')).toHaveCount(0);
  await page.goto(`/demo/o/${t}/games/four-in-a-row`);

  await page.locator('[data-testid="level"][data-level="easy"]').click();
  await expect(page.getByTestId('c4-board')).toBeVisible();
  await expect(page.getByTestId('opponent')).toContainText('Bilgisayar');
  // The guest starts the first round; no turn clock against the computer.
  await expect(page.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
  await expect(page.getByTestId('turn')).not.toContainText('sn');

  await col(page, 3).click();
  await expect(discs(page, 0)).toHaveCount(1);
  await expect(page.getByTestId('turn')).toContainText('Bilgisayar düşünüyor');
  await expect(discs(page, 1)).toHaveCount(1);
  await expect(page.getByTestId('turn')).toHaveAttribute('data-mine', 'true');

  // Keep dropping in the first column that has room until the round ends.
  for (let moves = 0; moves < 30; moves++) {
    // Wait for the computer: either it is the guest's turn again, or its move ended the round.
    await expect(page.locator('[data-testid="result"], [data-testid="turn"][data-mine="true"]').first()).toBeVisible({ timeout: 8000 });
    if ((await page.getByTestId('result').count()) > 0) break;
    const before = await discs(page, 0).count();
    for (let c = 0; c < 7; c++) {
      if ((await col(page, c).getAttribute('aria-label'))?.includes('dolu')) continue;
      await col(page, c).click();
      break;
    }
    await expect(discs(page, 0)).toHaveCount(before + 1);
  }
  await expect(page.getByTestId('result-title')).toHaveText(/Kazandın!|Kaybettin|Berabere/);
  await expect(page.getByTestId('new-opponent')).toHaveText('Seviye seç');

  // Play again: the computer starts round 2.
  await page.getByTestId('rematch').click();
  await expect(page.getByTestId('versus-bar')).toContainText('Tur 2');
  await expect(discs(page, 1)).toHaveCount(1);
  await expect(page.getByTestId('turn')).toHaveAttribute('data-mine', 'true');

  // Leaving goes back to the lobby.
  await page.getByTestId('leave-game').click();
  await expect(page.getByTestId('vs-computer')).toBeVisible();
  expect(errors).toEqual([]);
  // The computer thought in a Web Worker, off the page's main thread.
  expect(workers).toBeGreaterThan(0);
});
