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
  // points to the demo.
  await expect(page.getByText('Yakında', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('loyalty-section')).not.toContainText('Tasarım örneği');
  await expect(page.getByTestId('loyalty-section')).toContainText('3 damga kaldı');
  await expect(page.getByTestId('loyalty-section')).toContainText('8. damgada içeceğin bizden');
  await expect(page.getByTestId('loyalty-try')).toHaveAttribute('href', '#demo');
  // The platform cards and the venue-reviews placeholders were removed (founder, 17 Dec 2026).
  await expect(page.locator('#platform')).toHaveCount(0);
  await expect(page.locator('[data-testid^="feature-"]')).toHaveCount(0);
  await expect(page.getByTestId('bento-games')).not.toContainText('Yakında');
  await expect(page.getByTestId('voice-placeholder')).toHaveCount(0);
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
  // No other company's name or logo anywhere on the page: the phones show Hopsira's own brand.
  await expect(page.locator('img[src*="kfc"]')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('KFC');
  await expect(page.getByTestId('story-phone').locator('img[src^="/brands/hopsira"]').first()).toBeAttached();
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

test('the Apple Wallet card simulation plays through and can be replayed', async ({ page }) => {
  await page.goto('/');
  const phone = page.getByTestId('wallet-phone');
  await page.getByTestId('wallet-step-2').click();
  await expect(phone).toHaveAttribute('data-view', 'wallet');
  await expect(phone).toContainText('5/8');
  await page.getByTestId('wallet-step-3').click();
  await expect(phone).toContainText('6/8');
  await page.getByTestId('wallet-step-4').click();
  await expect(phone).toContainText('Ödülün hazır: 1 içecek bizden');
  await page.getByTestId('wallet-replay').click();
  await expect(phone).toHaveAttribute('data-view', 'add');
  await expect(page.getByTestId('wallet-section')).not.toContainText('KFC');
});

test('the language menu closes after a language is chosen', async ({ page }) => {
  await page.goto('/');
  const menu = page.locator('header details.lang');
  // Twice: the header stays mounted between languages, so the open state could carry over.
  for (const [name, lang] of [['English', 'en'], ['Deutsch', 'de']] as const) {
    await menu.locator('summary').click();
    await menu.getByRole('link', { name }).click();
    await expect(page).toHaveURL(new RegExp(`/${lang}$`));
    await expect(menu).not.toHaveAttribute('open');
    await expect(menu.getByRole('link', { name })).toBeHidden();
  }
});

test('switching language from the menu also switches the reading direction', async ({ page }) => {
  for (const path of ['', '/faq']) {
    await page.goto(path || '/');
    const menu = page.locator('header details.lang');
    for (const [name, lang, dir] of [['العربية', 'ar', 'rtl'], ['English', 'en', 'ltr']] as const) {
      await menu.locator('summary').click();
      await menu.getByRole('link', { name }).click();
      await expect(page).toHaveURL(new RegExp(`/${lang}${path}$`));
      await expect(page.locator('html')).toHaveAttribute('dir', dir);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
    }
  }
});

test('buzzer or Hopsira: four problems, four answers, and the stamp', async ({ page }) => {
  await page.goto('/en');
  await expect(page.getByRole('heading', { name: 'Buzzer or Hopsira?' })).toBeVisible();
  const compare = page.getByTestId('compare');
  await expect(compare.locator('.buzzer li')).toHaveCount(4);
  await expect(compare.locator('.hop li')).toHaveCount(4);
  await expect(compare).toContainText('Had its day');
  await expect(compare.locator('.device')).toContainText('42');
});

test('the buzzer light keeps circling even when the device asks for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  const led = page.getByTestId('compare').locator('.led');
  const angle = () => led.evaluate((e) => getComputedStyle(e).transform);
  const first = await angle();
  expect(first).toContain('matrix');
  await expect.poll(angle).not.toBe(first);
});

test('the Wallet demo plays by itself even when the device asks for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const phone = page.getByTestId('wallet-phone');
  await expect(phone).toHaveAttribute('data-view', 'sheet', { timeout: 8000 });
  await expect(phone).toHaveAttribute('data-view', 'wallet', { timeout: 8000 });
  // Choosing a step still stops it there.
  await page.getByTestId('wallet-step-3').click();
  await page.waitForTimeout(4000);
  await expect(phone).toHaveAttribute('data-view', 'stamp');
});
