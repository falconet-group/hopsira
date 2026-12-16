import { expect, test } from '@playwright/test';

test('demo request form validates, requires consent and stores the consent version', async ({ page }) => {
  await page.goto('/#contact');
  const form = page.getByTestId('lead-form');
  await form.getByRole('button', { name: 'Gönder' }).click();
  await expect(page.locator('#lead-name')).toBeFocused();
  await expect(form).toContainText('Bu alanı doldurun.');
  await expect(form).toContainText('Telefon ya da e-postadan en az birini yazın.');

  await page.getByLabel('Adınız').fill('Deneme Kişi');
  await page.getByLabel('İşletme adı').fill('Deneme Kahve');
  await page.getByLabel(/E-posta/).fill('deneme@example.com');
  await page.getByLabel('Şehir').fill('İstanbul');
  await form.getByRole('button', { name: 'Gönder' }).click();
  await expect(form).toContainText('Göndermek için onay kutusunu işaretleyin.');
  await expect(page.getByRole('link', { name: 'KVKK aydınlatma metni' }).first()).toHaveAttribute('href', '/kvkk');

  await page.getByLabel(/açık rıza/).check();
  const [request] = await Promise.all([
    page.waitForRequest((r) => r.url().endsWith('/api/v1/public/leads')),
    form.getByRole('button', { name: 'Gönder' }).click(),
  ]);
  const body = request.postDataJSON();
  expect(body).toMatchObject({ consent: true, locale: 'tr', email: 'deneme@example.com', website: '' });
  expect(body.consentTextVersion).toMatch(/^lead-notice-/);
  await expect(page.getByTestId('lead-success')).toContainText('Teşekkürler');
});

test('the form works in English too', async ({ page }) => {
  await page.goto('/en#contact');
  await page.getByLabel('Your name').fill('Test Person');
  await page.getByLabel('Venue name').fill('Test Cafe');
  await page.getByRole('textbox', { name: /Phone/ }).fill('+90 555 000 00 00');
  await page.getByLabel('City').fill('Antalya');
  await page.getByLabel(/explicit consent/).check();
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByTestId('lead-success')).toContainText('Thank you');
});
