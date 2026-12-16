// Not a test: refreshes the pictures in docs/games/screenshots. Skipped unless asked for:
//   GAME_SHOTS=1 pnpm exec playwright test games-screenshots
import { expect, test, type Page } from '@playwright/test';
test.skip(!process.env.GAME_SHOTS, 'set GAME_SHOTS=1 to refresh the docs screenshots');
const dir = 'docs/games/screenshots';
const order = async (request: import('@playwright/test').APIRequestContext) =>
  (await (await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } })).json()) as { guestToken: string; staffToken: string; number: number };
const cell = (p: Page, i: number) => p.locator(`[data-testid="ttt-cell"][data-index="${i}"]`);
test('shots', async ({ context, request }) => {
  const [a, b] = [await order(request), await order(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];
  await pa.goto(`/demo/o/${a.guestToken}`);
  await pa.waitForTimeout(600);
  await pa.screenshot({ path: `${dir}/01-order-page.png`, fullPage: true });
  await pa.getByTestId('open-games').click();
  await pa.waitForTimeout(900);
  await pa.screenshot({ path: `${dir}/02-library.png`, fullPage: true });
  await pa.goto(`/demo/o/${a.guestToken}/games/tic-tac-toe`);
  await pa.waitForTimeout(500);
  await pa.screenshot({ path: `${dir}/03-lobby.png`, fullPage: true });
  await pa.getByTestId('find-opponent').click();
  await pa.waitForTimeout(1200);
  await pa.screenshot({ path: `${dir}/04-searching.png` });
  await pb.goto(`/demo/o/${b.guestToken}/games/tic-tac-toe`);
  await pb.getByTestId('find-opponent').click();
  await pa.waitForTimeout(250);
  await pa.screenshot({ path: `${dir}/05-match-found.png` });
  await pa.waitForTimeout(1500);
  const aFirst = (await pa.getByTestId('turn').getAttribute('data-mine')) === 'true';
  const [f, s] = aFirst ? [pa, pb] : [pb, pa];
  const play = async (p: Page, i: number) => { await expect(p.getByTestId('turn')).toHaveAttribute('data-mine', 'true'); await cell(p, i).click(); await expect(cell(p, i)).not.toHaveAttribute('data-mark', ''); };
  await play(f, 4); await play(s, 0);
  await f.waitForTimeout(500);
  await f.screenshot({ path: `${dir}/06-board-turn.png` });
  await play(f, 2); await play(s, 6); await play(f, 3); await play(s, 5); await play(f, 8); await play(s, 1);
  await s.waitForTimeout(500);
  await play(s === pa ? pb : pa, 7).catch(() => {});
  await f.waitForTimeout(900);
  await f.screenshot({ path: `${dir}/07-result-a.png`, fullPage: true });
  await s.screenshot({ path: `${dir}/08-result-b.png`, fullPage: true });
  await f.getByTestId('rematch').click();
  await s.getByTestId('rematch').click();
  await request.post(`/api/v1/public/demo/staff/${a.staffToken}/status`, { data: { status: 'ready' } });
  await pa.waitForTimeout(1500);
  await pa.screenshot({ path: `${dir}/09-ready-over-game.png` });
  await pb.screenshot({ path: `${dir}/10-opponent-ready.png` });
  await pb.goto(`/demo/o/${b.guestToken}/games/tic-tac-toe?lang=ar`);
  await pb.waitForTimeout(800);
  await pb.screenshot({ path: `${dir}/11-arabic.png`, fullPage: true });
});
test('dots and boxes shots', async ({ context, request }) => {
  const [a, b] = [await order(request), await order(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];
  await pa.goto(`/demo/o/${a.guestToken}/games/dots-and-boxes`);
  await pa.getByTestId('find-opponent').click();
  await pb.goto(`/demo/o/${b.guestToken}/games/dots-and-boxes`);
  await pb.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('dab-board')).toBeVisible();
  await pa.waitForTimeout(1500);
  const line = (p: Page, k: string, i: number) => p.locator(`[data-testid="dab-line"][data-kind="${k}"][data-index="${i}"]`);
  // Lines in turn order; whoever's turn it is draws. Two boxes get closed along the way.
  const moves: [string, number][] = [['h', 0], ['h', 4], ['v', 0], ['v', 1], ['h', 8], ['v', 5], ['v', 6], ['h', 2], ['v', 13], ['h', 15], ['v', 9], ['h', 18]];
  for (const [k, i] of moves) {
    const p = (await pa.getByTestId('turn').getAttribute('data-mine')) === 'true' ? pa : pb;
    await line(p, k, i).click();
    await expect(line(p, k, i)).not.toHaveAttribute('data-owner', '');
  }
  await pa.waitForTimeout(700);
  const mover = (await pa.getByTestId('turn').getAttribute('data-mine')) === 'true' ? pa : pb;
  await mover.screenshot({ path: `${dir}/12-dots-and-boxes.png`, fullPage: true });
});
test('four in a row shots', async ({ page, request }) => {
  const a = await order(request);
  await page.goto(`/demo/o/${a.guestToken}/games/four-in-a-row`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${dir}/13-four-in-a-row-lobby.png`, fullPage: true });
  await page.locator('[data-testid="level"][data-level="medium"]').click();
  const col = (c: number) => page.locator(`[data-testid="c4-col"][data-col="${c}"]`);
  for (const c of [3, 2, 4, 3]) {
    await expect(page.getByTestId('turn')).toHaveAttribute('data-mine', 'true', { timeout: 8000 });
    await col(c).click();
  }
  await expect(page.getByTestId('turn')).toHaveAttribute('data-mine', 'true', { timeout: 8000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${dir}/14-four-in-a-row-computer.png`, fullPage: true });
});
test('snake shots', async ({ page, request }) => {
  const a = await order(request);
  await page.goto(`/demo/o/${a.guestToken}/games/snake`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${dir}/15-snake-start.png`, fullPage: true });
  await page.getByTestId('snake-pad-option').check();
  await page.getByTestId('snake-start').click();
  // Steer towards the food for a few points, then take the picture mid-game.
  await page.evaluate(() => {
    const opp: Record<string, string> = { up: 'down', down: 'up', left: 'right', right: 'left' };
    const key: Record<string, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
    setInterval(() => {
      const el = document.querySelector<HTMLElement>('[data-testid="snake"]')!;
      const n = Number(el.dataset.size);
      const [h, f, dir] = [Number(el.dataset.head), Number(el.dataset.food), el.dataset.dir!];
      const want = [f % n > h % n && 'right', f % n < h % n && 'left', Math.floor(f / n) > Math.floor(h / n) && 'down', Math.floor(f / n) < Math.floor(h / n) && 'up'].filter(Boolean) as string[];
      const next = want.find((d) => d !== opp[dir]) ?? (dir === 'left' || dir === 'right' ? 'up' : 'left');
      if (next !== dir) window.dispatchEvent(new KeyboardEvent('keydown', { key: key[next] }));
    }, 25);
  });
  // The simple steering can crash into the snake itself; start again until a game gets to 6.
  await expect
    .poll(
      async () => {
        if ((await page.getByTestId('snake').getAttribute('data-state')) === 'over') await page.getByTestId('snake-again').click();
        return Number(await page.getByTestId('snake').getAttribute('data-score'));
      },
      { timeout: 60_000 },
    )
    .toBeGreaterThanOrEqual(6);
  await page.screenshot({ path: `${dir}/16-snake-playing.png`, fullPage: true });
});
test('snake and ladders shots', async ({ context, request }) => {
  const [a, b] = [await order(request), await order(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];
  await pa.goto(`/demo/o/${a.guestToken}/games/snake-and-ladders`);
  await pa.getByTestId('find-opponent').click();
  await pb.goto(`/demo/o/${b.guestToken}/games/snake-and-ladders`);
  await pb.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('sl-board')).toBeVisible();
  await pa.waitForTimeout(1500);
  const mine = async (p: Page) => (await p.locator('[data-testid="turn"][data-mine="true"]').count()) > 0;
  // Eight rolls, then a picture from the phone whose turn it is.
  for (let i = 0; i < 8 && (await pa.getByTestId('result').count()) === 0; i++) {
    const p = (await mine(pa)) ? pa : pb;
    await expect(p.getByTestId('sl-roll')).toBeEnabled({ timeout: 8000 });
    await p.getByTestId('sl-roll').click();
    await expect.poll(async () => !(await mine(p)) || (await p.getByTestId('result').count()) > 0, { timeout: 8000 }).toBe(true);
  }
  const p = (await mine(pa)) ? pa : pb;
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${dir}/17-snake-and-ladders.png`, fullPage: true });
});
test('2048 shot', async ({ page, request }) => {
  const a = await order(request);
  await page.goto(`/demo/o/${a.guestToken}/games/2048`);
  await expect(page.getByTestId('g2048')).toHaveAttribute('data-state', 'playing');
  // A real game: sixty moves round the corner, the way people often play it.
  for (let i = 0; i < 60 && (await page.getByTestId('g2048').getAttribute('data-state')) === 'playing'; i++) {
    await page.keyboard.press(['ArrowLeft', 'ArrowDown', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][i % 5]!);
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/18-2048.png`, fullPage: true });
});
test('memory match shot', async ({ page, request }) => {
  const a = await order(request);
  await page.goto(`/demo/o/${a.guestToken}/games/memory-match`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${dir}/19-memory-start.png`, fullPage: true });
  // A game under way: three pairs found, then one miss left showing.
  const f = (await page.getByTestId('mm').getAttribute('data-faces'))!.split(',').map(Number);
  const at = (face: number) => f.flatMap((x, i) => (x === face ? [i] : []));
  const card = (i: number) => page.locator(`[data-testid="mm-card"][data-index="${i}"]`).click();
  for (const face of [...new Set(f)].slice(0, 3)) for (const i of at(face)) await card(i);
  const [x, y] = [...new Set(f)].slice(3, 5).map((face) => at(face)[0]!);
  await card(x!);
  await card(y!);
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${dir}/20-memory-playing.png`, fullPage: true });
});
test('minesweeper shots', async ({ page, request }) => {
  const a = await order(request);
  await page.goto(`/demo/o/${a.guestToken}/games/minesweeper`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${dir}/21-minesweeper-start.png`, fullPage: true });
  // A game under way: an area open and two mines flagged.
  const cell = (i: number) => page.locator(`[data-testid="ms-cell"][data-index="${i}"]`);
  await cell(27).click();
  const mines = (await page.getByTestId('ms').getAttribute('data-mines'))!.split(',').map(Number);
  await cell(mines[0]!).click({ button: 'right' });
  await cell(mines[1]!).click({ button: 'right' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/22-minesweeper-playing.png`, fullPage: true });
  await cell(mines[2]!).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${dir}/23-minesweeper-lost.png`, fullPage: true });
});
