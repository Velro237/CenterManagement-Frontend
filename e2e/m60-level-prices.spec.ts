import { expect, test } from '@playwright/test';

import { loginEmail } from './helpers';

// Fixed price per level, own price per cohort (owner), read-only for the front desk
test.describe('prices per level', () => {
  // screenshots for the owner in German
  test.beforeEach(async ({ page }) => {
    if (process.env.E2E_SHOTS) await page.addInitScript(() => window.localStorage.setItem('cm.language', 'de'));
  });
  test('owner sets the central price and a cohort price', async ({ page }) => {
    await loginEmail(page, 'owner1@demo.cm');
    await page.goto('/level-prices');
    await expect(page.getByTestId('level-prices-hint')).toBeVisible();
    await expect(page.getByTestId('level-price-A1')).toBeVisible();
    await expect(page.getByTestId('level-price-C2')).toBeVisible();
    // a new value each run (the test is repeatable on the same database)
    const now = Number(await page.getByTestId('level-price-course-B2').inputValue());
    const central = now + 5000;
    const shown = central.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    await page.getByTestId('level-price-course-B2').fill(String(central));
    await page.getByTestId('level-price-save-B2').click();
    await expect(page.getByTestId('level-price-B2')).toContainText(shown);
    if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/01-preise-pro-niveau.png`, fullPage: true });

    await page.goto('/class/new');
    await page.getByTestId('class-level').click();
    await page.getByText(/^B2 ·/).first().click();
    await expect(page.getByTestId('cohort-price-course')).toHaveValue(String(central));
    await page.waitForTimeout(400); // level menu fades out
    await page.getByTestId('cohort-price-course').fill('95000');
    if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/02-neue-kohorte-preis.png`, fullPage: true });
    await page.getByTestId('class-name').fill('B2 Promo Janvier');
    await page.getByTestId('class-save').click();
    await expect(page.getByTestId('class-price')).toContainText('95 000');
    if (process.env.E2E_SHOTS) await page.screenshot({ path: `${process.env.E2E_SHOTS}/03-kurs-eigener-preis.png`, fullPage: true });
  });

  test('front desk sees the prices without editing', async ({ page }) => {
    await loginEmail(page, 'frontdesk1@demo.cm');
    await page.goto('/level-prices');
    await expect(page.getByTestId('level-price-A1')).toBeVisible();
    await expect(page.getByTestId('level-price-save-A1')).toHaveCount(0);
  });
});
