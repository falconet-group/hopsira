import { expect, test } from '@playwright/test';

test('Turkish landing shows the promise, lira prices and honest labels', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sen otur, telefonun seni çağırsın.');
  await expect(page.getByTestId('plan-starter')).toContainText('1.049');
  await expect(page.getByTestId('plan-pro')).toContainText('2.699');
  await expect(page.getByTestId('plan-free')).toContainText('Ücretsiz');
  await expect(page.getByTestId('plan-enterprise')).toContainText('Teklif ile');
  await expect(page.getByText('Yakında', { exact: true })).toHaveCount(4);
  await expect(page.getByTestId('whatsapp-placeholder')).toHaveAttribute('aria-disabled', 'true');
});

test('the example story changes the phone when a step is tapped', async ({ page }) => {
  await page.goto('/');
  const phone = page.getByTestId('story-phone');
  await page.getByTestId('story-step-0').click();
  await expect(phone).toHaveAttribute('data-view', 'enter');
  await expect(phone).toContainText('Sipariş numaran?');
  // While a game is open the buzzer stays as a chip, still counting, with the order number.
  await page.getByTestId('story-step-2').click();
  await expect(phone).toHaveAttribute('data-view', 'playing');
  await expect(phone.locator('.mini')).toContainText('112');
  await expect(page.getByTestId('story-step-2')).toContainText('Yakında');
  await page.getByTestId('story-step-3').click();
  await expect(phone).toContainText('Hop! Sıran geldi.');
  // Picking a step stops the automatic advance.
  await page.waitForTimeout(5500);
  await expect(phone).toHaveAttribute('data-view', 'ready');
});

test('Arabic is right-to-left and other languages have their own URL', async ({ page }) => {
  await page.goto('/ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('اجلس، وهاتفك سيناديك.');
  for (const [path, title] of [
    ['/en', 'Sit down. Your phone will call you.'],
    ['/ru', 'Садитесь. Телефон вас позовёт.'],
    ['/de', 'Setz dich. Dein Handy ruft dich.'],
  ]) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
});

test('legal pages are marked as drafts', async ({ page }) => {
  for (const path of ['/kvkk', '/privacy', '/cookies', '/terms', '/en/kvkk', '/de/privacy']) {
    await page.goto(path);
    await expect(page.getByTestId('legal-draft')).toBeVisible();
  }
});
