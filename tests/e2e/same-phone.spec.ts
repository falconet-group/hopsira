// Every 1v1 game can be played by two people on one phone, and against the computer: with
// Kolay/Orta/Zor where skill matters, without levels in Snake and Ladders (pure dice).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function open(page: Page, request: APIRequestContext, game: string) {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  const t = (await res.json()).guestToken as string;
  await page.goto(`/demo/o/${t}/games/${game}`);
  await expect(page.getByTestId('lobby')).toBeVisible();
}

const cell = (p: Page, i: number) => p.locator(`[data-testid="ttt-cell"][data-index="${i}"]`);
const turn = (p: Page) => p.getByTestId('turn');

test('Tic-Tac-Toe on one phone: Player 1 and Player 2 take turns, the winner is named', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, request, 'tic-tac-toe');
  await page.getByTestId('play-shared').click();
  await expect(page.getByTestId('me')).toContainText('Oyuncu 1');
  await expect(page.getByTestId('opponent')).toContainText('Oyuncu 2');
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 1');

  // X on 0, 1, 2 and O on 3, 4: Player 1 wins the top row.
  for (const [i, next] of [[0, 2], [3, 1], [1, 2], [4, 1]] as const) {
    await cell(page, i).click();
    await expect(turn(page)).toHaveText(`Sıra: Oyuncu ${next}`);
  }
  await expect(cell(page, 3)).toHaveAttribute('data-mark', 'o');
  await cell(page, 2).click();
  await expect(page.getByTestId('result-title')).toHaveText('Oyuncu 1 kazandı!');
  await expect(page.getByTestId('result')).toHaveAttribute('data-winner', '0');
  await expect(page.getByTestId('new-opponent')).toHaveText('Seçeneklere dön');

  // Round 2: Player 2 starts.
  await page.getByTestId('rematch').click();
  await expect(page.getByTestId('versus-bar')).toContainText('Tur 2');
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 2');
  await cell(page, 4).click();
  await expect(cell(page, 4)).toHaveAttribute('data-mark', 'o');

  await page.getByTestId('leave-game').click();
  await expect(page.getByTestId('play-shared')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Tic-Tac-Toe against Zor: the computer answers and never loses', async ({ page, request }) => {
  await open(page, request, 'tic-tac-toe');
  await expect(page.locator('[data-testid="level"]')).toHaveCount(3);
  await page.locator('[data-testid="level"][data-level="hard"]').click();
  await expect(page.getByTestId('opponent')).toContainText('Bilgisayar');
  for (let moves = 0; moves < 5; moves++) {
    await expect(page.locator('[data-testid="result"], [data-testid="turn"][data-mine="true"]').first()).toBeVisible({ timeout: 8000 });
    if ((await page.getByTestId('result').count()) > 0) break;
    const before = await page.locator('[data-testid="ttt-cell"][data-mark="x"]').count();
    await page.locator('[data-testid="ttt-cell"][data-mark=""]').first().click();
    await expect(page.locator('[data-testid="ttt-cell"][data-mark="x"]')).toHaveCount(before + 1);
  }
  await expect(page.getByTestId('result-title')).toHaveText(/Kaybettin|Berabere/, { timeout: 8000 });
});

test('Dots and Boxes on one phone and against the computer', async ({ page, request }) => {
  await open(page, request, 'dots-and-boxes');
  await page.getByTestId('play-shared').click();
  await expect(page.getByTestId('dab-mine')).toContainText('Oyuncu 1');
  await expect(page.getByTestId('dab-theirs')).toContainText('Oyuncu 2');
  await page.locator('[data-testid="dab-line"][data-kind="h"][data-index="0"]').click();
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 2');
  await page.locator('[data-testid="dab-line"][data-kind="h"][data-index="10"]').click();
  await expect(page.locator('[data-testid="dab-line"][data-owner="1"]')).toHaveCount(1);
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 1');

  await page.getByTestId('leave-game').click();
  await page.locator('[data-testid="level"][data-level="medium"]').click();
  await expect(page.getByTestId('dab-theirs')).toContainText('Bilgisayar');
  await page.locator('[data-testid="dab-line"][data-kind="h"][data-index="0"]').click();
  // The computer draws a line of its own (more than one if it closes a box).
  await expect(page.locator('[data-testid="dab-line"][data-owner="1"]').first()).toBeVisible({ timeout: 5000 });
  await expect(turn(page)).toHaveAttribute('data-mine', 'true');
});

test('Four in a Row on one phone: the disc colour follows whose turn it is', async ({ page, request }) => {
  await open(page, request, 'four-in-a-row');
  await page.getByTestId('play-shared').click();
  await page.locator('[data-testid="c4-col"][data-col="3"]').click();
  await expect(page.locator('[data-testid="c4-cell"][data-owner="0"]')).toHaveCount(1);
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 2');
  await page.locator('[data-testid="c4-col"][data-col="3"]').click();
  await expect(page.locator('[data-testid="c4-cell"][data-owner="1"]')).toHaveCount(1);
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 1');
});

test('Snake and Ladders: a computer without levels, and two players on one phone', async ({ page, request }) => {
  await open(page, request, 'snake-and-ladders');
  // Pure dice: no Kolay/Orta/Zor, and the lobby says why.
  await expect(page.locator('[data-testid="level"]')).toHaveCount(0);
  await expect(page.getByTestId('no-levels')).toContainText('şans');
  await page.getByTestId('play-computer').click();
  await expect(page.getByTestId('opponent')).toContainText('Bilgisayar');
  await page.getByTestId('sl-roll').click();
  await expect(page.getByTestId('sl-note')).toContainText('Bilgisayar zarı attı', { timeout: 8000 });
  await expect(page.getByTestId('sl-roll')).toBeEnabled({ timeout: 8000 });

  await page.getByTestId('leave-game').click();
  await page.getByTestId('play-shared').click();
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 1');
  await page.getByTestId('sl-roll').click();
  await expect(page.getByTestId('sl-note')).toContainText('Oyuncu 1 zarı attı');
  await expect(turn(page)).toHaveText('Sıra: Oyuncu 2');
  // The roll button waits until Player 1's piece has finished moving, then Player 2 rolls.
  await expect(page.getByTestId('sl-roll')).toBeEnabled({ timeout: 5000 });
  await page.getByTestId('sl-roll').click();
  await expect(page.getByTestId('sl-note')).toContainText('Oyuncu 2 zarı attı');
});
