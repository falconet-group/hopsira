import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function demoToken(request: APIRequestContext): Promise<string> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return (await res.json()).guestToken;
}

/** Without waiting: is it this phone's turn right now? */
const mine = async (p: Page) => (await p.locator('[data-testid="turn"][data-mine="true"]').count()) > 0;
const ended = async (p: Page) => (await p.getByTestId('result').count()) > 0;
const at = async (p: Page, who: 'me' | 'them') => Number(await p.getByTestId('sl-board').getAttribute(`data-${who}`));

test('Snake and Ladders: two guests roll in turn, pieces move as the server says, one reaches 100', async ({ context, request }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  const [a, b] = [await demoToken(request), await demoToken(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];
  // One phone with reduced motion: pieces jump instead of hopping, and the game is the same.
  await pb.emulateMedia({ reducedMotion: 'reduce' });
  for (const p of [pa, pb]) p.on('pageerror', (e) => errors.push(e.message));

  await pa.goto(`/demo/o/${a}/games/snake-and-ladders`);
  await pa.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('searching')).toBeVisible();
  await pb.goto(`/demo/o/${b}/games/snake-and-ladders`);
  await pb.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('sl-board')).toBeVisible();
  await expect(pb.getByTestId('sl-board')).toBeVisible();
  // Both start off the board.
  await expect(pa.getByTestId('sl-start')).toBeVisible();
  await expect(pa.getByTestId('sl-token')).toHaveCount(0);

  await expect(pa.getByTestId('turn')).toBeVisible();
  const [first, second] = (await mine(pa)) ? [pa, pb] : [pb, pa];
  await expect(second.getByTestId('sl-roll')).toBeDisabled();

  // First roll: the roller's piece lands where the server put it, and the other phone agrees.
  await first.getByTestId('sl-roll').click();
  await expect(first.getByTestId('sl-note')).toContainText('attın');
  const square = await at(first, 'me');
  expect(square).toBeGreaterThan(0);
  expect(await at(second, 'them')).toBe(square);
  await expect(first.locator('[data-testid="sl-token"]')).toHaveAttribute('data-square', String(square));
  await expect(second.getByTestId('sl-note')).toContainText('Rakibin');
  const die = Number(await first.getByTestId('sl-die').getAttribute('data-value'));
  await expect(second.getByTestId('sl-die')).toHaveAttribute('data-value', String(die));

  // Play on until someone reaches 100.
  for (let i = 0; i < 400; i++) {
    if ((await ended(pa)) && (await ended(pb))) break;
    const p = (await mine(pa)) ? pa : (await mine(pb)) ? pb : null;
    if (!p) {
      await pa.waitForTimeout(100);
      continue;
    }
    await expect(p.getByTestId('sl-roll')).toBeEnabled({ timeout: 8000 });
    await p.getByTestId('sl-roll').click();
    // The turn passes to the other phone, or the round is over.
    await expect.poll(async () => (await ended(p)) || !(await mine(p)), { timeout: 8000 }).toBe(true);
  }
  await expect(pa.getByTestId('result-title')).toBeVisible();
  await expect(pb.getByTestId('result-title')).toBeVisible();
  const [ta, tb] = [await pa.getByTestId('result-title').textContent(), await pb.getByTestId('result-title').textContent()];
  expect([ta, tb].sort()).toEqual(['Kaybettin', 'Kazandın!']);
  const winner = ta === 'Kazandın!' ? pa : pb;
  expect(await at(winner, 'me')).toBe(100);
  expect(errors).toEqual([]);
});
