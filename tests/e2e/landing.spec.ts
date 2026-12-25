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
  await expect(page.getByText('Yakında', { exact: true })).toHaveCount(0);
  // The separate stamp card section was removed (founder, 25 Dec 2026); the Wallet section shows the card.
  await expect(page.getByTestId('loyalty-section')).toHaveCount(0);
  await expect(page.getByTestId('wallet-section')).toBeVisible();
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

test('the Apple Wallet card simulation follows the chosen step', async ({ page }) => {
  await page.goto('/');
  const phone = page.getByTestId('wallet-phone');
  await page.getByTestId('wallet-step-2').click();
  await expect(phone).toHaveAttribute('data-view', 'wallet');
  await expect(phone).toContainText('5/8');
  await page.getByTestId('wallet-step-3').click();
  await expect(phone).toContainText('6/8');
  await page.getByTestId('wallet-step-4').click();
  await expect(phone).toContainText('Ödülün hazır: 1 içecek bizden');
  await page.getByTestId('wallet-step-0').click();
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
  // It sits between "How it works" and "One QR code." (founder, 25 Dec 2026).
  const order = await page.locator('main section').evaluateAll((all) => all.map((e) => e.id || e.className.match(/why|bento/)?.[0]));
  expect(order.slice(order.indexOf('how'), order.indexOf('how') + 3)).toEqual(['how', 'why', 'bento']);
});

test('the buzzer light keeps circling even when the device asks for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  const led = page.getByTestId('compare').locator('.led');
  // Endless animations rest while their section is off screen, so bring it into view first.
  await led.scrollIntoViewIfNeeded();
  const angle = () => led.evaluate((e) => getComputedStyle(e).transform);
  const first = await angle();
  expect(first).toContain('matrix');
  await expect.poll(angle).not.toBe(first);
});

test('scrolling walks through the Wallet steps while the phone stays on screen', async ({ page }) => {
  for (const size of [{ width: 412, height: 839 }, { width: 875, height: 897 }, { width: 1440, height: 800 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    const phone = page.getByTestId('wallet-phone');
    const scene = page.getByTestId('wallet-scene');
    await expect(scene).toHaveClass(/pinned/);
    const tops: number[] = [];
    for (const [i, view] of ['add', 'sheet', 'wallet', 'stamp', 'reward', 'back'].entries()) {
      await scene.evaluate((el, n) => {
        const top = el.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top + ((n + 0.5) / 6) * ((el as HTMLElement).offsetHeight - innerHeight), behavior: 'instant' });
      }, i);
      await expect(phone).toHaveAttribute('data-view', view);
      const box = (await phone.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      tops.push(Math.round(box.y));
    }
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(2);
  }
});

test('the opening logo fades where it stands and never flies to the header', async ({ page }) => {
  await page.goto('/');
  const logo = page.locator('.intro > svg');
  const spot = async () => logo.evaluate((e) => (({ x, y, width }) => [x, y, width].map(Math.round).join())(e.getBoundingClientRect()));
  const first = await spot();
  await page.waitForTimeout(1700);
  if (await logo.count()) expect(await spot()).toBe(first);
  await expect(logo).toHaveCount(0);
});

test('a refresh always starts at the top, also after a menu link', async ({ page }) => {
  const y = () => page.evaluate(() => Math.round(scrollY));
  for (const path of ['/', '/en#pricing', '/ar']) {
    await page.goto(path);
    await page.waitForTimeout(500);
    await page.evaluate(() => scrollTo({ top: 5000, behavior: 'instant' }));
    await expect.poll(y).toBeGreaterThan(4000);
    await page.reload();
    // Past the opening, when anything that restores a position has had its turn.
    await page.waitForTimeout(3500);
    expect(await y()).toBe(0);
    expect(new URL(page.url()).hash).toBe('');
  }
  // Menu links still go to their section.
  await page.goto('/en#pricing');
  await expect.poll(y).toBeGreaterThan(1000);
});
