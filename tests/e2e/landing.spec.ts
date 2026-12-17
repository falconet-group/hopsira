import { expect, test } from '@playwright/test';

test('Turkish landing shows the promise, lira prices and honest labels', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hopsira’ya hoş geldin.');
  await expect(page.getByText('Sen otur, telefonun seni çağırsın.')).toBeVisible();
  await expect(page.getByTestId('plan-starter')).toContainText('1.049');
  await expect(page.getByTestId('plan-pro')).toContainText('2.699');
  await expect(page.getByTestId('plan-free')).toContainText('Ücretsiz');
  await expect(page.getByTestId('plan-enterprise')).toContainText('Teklif ile');
  // Order tracking, the Ready alert and the games are built and say so.
  // The stamp card works in the demo: its section no longer calls itself a design example and
  // points to the demo. Its platform card stays unmarked while its text still promises Apple Wallet.
  await expect(page.getByText('Yakında', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('loyalty-section')).not.toContainText('Tasarım örneği');
  await expect(page.getByTestId('loyalty-section')).toContainText('3 damga kaldı');
  await expect(page.getByTestId('loyalty-section')).toContainText('8. damgada içeceğin bizden');
  await expect(page.getByTestId('loyalty-try')).toHaveAttribute('href', '#demo');
  await expect(page.getByTestId('feature-track')).toContainText('Bugün hazır');
  await expect(page.getByTestId('feature-loyalty')).not.toContainText('Bugün hazır');
  await expect(page.getByTestId('feature-games')).toContainText('Bugün hazır');
  await expect(page.getByTestId('feature-pos')).toHaveCount(0);
  await expect(page.getByTestId('feature-kds')).toHaveCount(0);
  await expect(page.getByTestId('bento-games')).not.toContainText('Yakında');
  // No invented reviews: the three cards are marked as placeholders.
  await expect(page.getByTestId('voice-placeholder')).toHaveCount(3);
  await expect(page.getByTestId('voice-placeholder').first()).toContainText('Yer tutucu');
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
  await page.getByTestId('story-step-3').click();
  await expect(phone).toContainText('Hop! Sıran geldi.');
  // The scene is pinned: scrolling back up walks the steps backwards.
  await page.getByTestId('story-step-1').click();
  await expect(phone).toHaveAttribute('data-view', 'waiting');
});

test('Arabic is right-to-left and other languages have their own URL', async ({ page }) => {
  await page.goto('/ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('مرحبًا بك في Hopsira');
  for (const [path, title] of [
    ['/en', 'Welcome to Hopsira'],
    ['/ru', 'Добро пожаловать в Hopsira'],
    ['/de', 'Willkommen bei Hopsira'],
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

test('hero phone wears Hopsira branding; footer credits the group and links to Instagram', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero .stage img[src="/brands/hopsira-logo.svg"]')).toHaveCount(1);
  // The word Hopsira in the headline is the real logo, with the text kept for screen readers.
  await expect(page.locator('.hero h1 img[src="/brands/hopsira-logo.svg"]')).toHaveCount(1);
  await expect(page.locator('.rim:has(.progress)')).toHaveCSS('position', 'fixed');
  await expect(page.locator('.hero img[src*="kfc"]')).toHaveCount(0);
  await expect(page.locator('footer')).toContainText('Powered by TheFalconetGroup');
  await expect(page.getByTestId('instagram-link')).toHaveAttribute('href', 'https://www.instagram.com/hopsira.tr/');
});

test('questions live on their own page, linked from the header', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#faq')).toHaveCount(0);
  await page.goto('/en/faq');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Questions');
  await expect(page.getByTestId('faq-item')).toHaveCount(6);
  await page.goto('/faq');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
});
