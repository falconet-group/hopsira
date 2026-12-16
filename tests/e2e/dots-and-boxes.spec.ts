import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function demoToken(request: APIRequestContext): Promise<string> {
  const res = await request.post('/api/v1/public/demo/orders', { data: { locale: 'tr' } });
  expect(res.status()).toBe(201);
  return (await res.json()).guestToken;
}

const line = (p: Page, kind: 'h' | 'v', i: number) => p.locator(`[data-testid="dab-line"][data-kind="${kind}"][data-index="${i}"]`);

async function draw(p: Page, kind: 'h' | 'v', i: number) {
  await expect(p.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
  await line(p, kind, i).click();
  await expect(line(p, kind, i)).not.toHaveAttribute('data-owner', '');
}

test('Dots and Boxes: two guests play; closing a box scores it and gives another turn', async ({ context, request }) => {
  const [a, b] = [await demoToken(request), await demoToken(request)];
  const [pa, pb] = [await context.newPage(), await context.newPage()];

  await pa.goto(`/demo/o/${a}/games`);
  await expect(pa.locator('article[data-game="dots-and-boxes"]').getByTestId('play')).toBeVisible();
  await pa.goto(`/demo/o/${a}/games/dots-and-boxes`);
  await pa.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('searching')).toBeVisible();
  await pb.goto(`/demo/o/${b}/games/dots-and-boxes`);
  await pb.getByTestId('find-opponent').click();
  await expect(pa.getByTestId('dab-board')).toBeVisible();
  await expect(pb.getByTestId('dab-board')).toBeVisible();
  await expect(pa.getByTestId('dab-line')).toHaveCount(40);
  await expect(pa.getByTestId('dab-box')).toHaveCount(16);

  const aFirst = (await pa.getByTestId('turn').getAttribute('data-mine')) === 'true';
  const [first, second] = aFirst ? [pa, pb] : [pb, pa];

  // A tap out of turn draws nothing.
  await line(second, 'h', 10).click({ force: true });
  await expect(line(second, 'h', 10)).toHaveAttribute('data-owner', '');

  // Three sides of the top-left box, then the second player closes it with the fourth.
  await draw(first, 'h', 0);
  await draw(second, 'h', 4);
  await draw(first, 'v', 0);
  await expect(first.getByTestId('turn')).toHaveAttribute('data-mine', 'false');
  await draw(second, 'v', 1);

  const box = (p: Page) => p.getByTestId('dab-box').first();
  await expect(box(second)).not.toHaveAttribute('data-owner', '');
  await expect(box(first)).toHaveAttribute('data-owner', await box(second).getAttribute('data-owner') ?? 'x');
  await expect(second.getByTestId('dab-mine')).toContainText('1');
  await expect(first.getByTestId('dab-theirs')).toContainText('1');
  // The box keeps the turn with its owner, and the board says so.
  await expect(second.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
  await expect(second.getByTestId('dab-again')).toHaveText('Kutu senin, bir daha!');
  await expect(first.getByTestId('dab-again')).toHaveText('');

  // A plain line passes the turn back.
  await draw(second, 'h', 19);
  await expect(first.getByTestId('turn')).toHaveAttribute('data-mine', 'true');
  await expect(second.getByTestId('dab-again')).toHaveText('');

  // Play every remaining line, whoever's turn it is, until all 16 boxes are taken.
  for (;;) {
    const free = pa.locator('[data-testid="dab-line"][data-owner=""]').first();
    if ((await free.count()) === 0) break;
    const [kind, index] = [(await free.getAttribute('data-kind')) as 'h' | 'v', Number(await free.getAttribute('data-index'))];
    const mover = (await pa.getByTestId('turn').getAttribute('data-mine')) === 'true' ? pa : pb;
    await draw(mover, kind, index);
    await expect(line(pa, kind, index)).not.toHaveAttribute('data-owner', '');
  }
  await expect(pa.locator('[data-testid="dab-box"][data-owner=""]')).toHaveCount(0);
  const mine = Number((await pa.getByTestId('dab-mine').locator('b').innerText()).trim());
  const theirs = Number((await pa.getByTestId('dab-theirs').locator('b').innerText()).trim());
  expect(mine + theirs).toBe(16);
  const want = mine > theirs ? ['Kazandın!', 'Kaybettin'] : mine < theirs ? ['Kaybettin', 'Kazandın!'] : ['Berabere', 'Berabere'];
  await expect(pa.getByTestId('result-title')).toHaveText(want[0]!);
  await expect(pb.getByTestId('result-title')).toHaveText(want[1]!);
});
