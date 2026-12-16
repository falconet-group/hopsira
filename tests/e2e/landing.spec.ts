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
