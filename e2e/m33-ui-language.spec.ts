import { expect, test } from '@playwright/test';

import { adminRest, DEMO_PASSWORD } from './helpers';

import de from '../src/i18n/locales/de.json';
import en from '../src/i18n/locales/en.json';
import fr from '../src/i18n/locales/fr.json';

// an account no other spec signs in with, so earlier specs cannot leave screens open on its home
const EMAIL = 'parent.c@demo.cm';

test.afterAll(async () => {
  // leave the demo profile in French for the other specs
  await adminRest(`profiles?email=eq.${EMAIL}`, { method: 'PATCH', body: { language: 'fr' } });
});

test('language: picked on the sign-in screen, saved on the profile, switchable from the header', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByText(fr.auth.title).first()).toBeVisible();
  await page.getByTestId('lang-menu').click();
  await page.getByTestId('lang-menu-de').click();
  await expect(page.getByTestId('login-submit')).toHaveText(de.auth.sign_in);

  await page.getByTestId('login-email').fill(EMAIL);
  await page.getByTestId('login-password').fill(DEMO_PASSWORD);
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('tab-home')).toContainText(de.tabs.home);
  // the choice made before sign-in is now the profile language
  await expect.poll(async () => (await adminRest(`profiles?email=eq.${EMAIL}&select=language`))[0].language).toBe('de');

  // header menu on every tab screen: English
  await expect(page.getByTestId('lang-menu')).toContainText('DE');
  await page.getByTestId('lang-menu').click();
  await expect(page.getByTestId('lang-menu-en')).toBeVisible();
  await page.getByTestId('lang-menu-en').click();
  await expect(page.getByTestId('tab-home')).toContainText(en.tabs.home);
  await expect.poll(async () => (await adminRest(`profiles?email=eq.${EMAIL}&select=language`))[0].language).toBe('en');

  // a reload keeps it
  await page.reload();
  await expect(page.getByTestId('tab-home')).toContainText(en.tabs.home);
  await expect(page.getByTestId('lang-menu')).toContainText('EN');
});
