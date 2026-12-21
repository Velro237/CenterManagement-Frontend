import { expect, test } from '@playwright/test';

import { loginEmail, seedId } from './helpers';

const SHOTS = process.env.E2E_SHOTS_DIR;

// QA 2026-12-20: after "Encaisser" the student page shows the new status and amount due without a manual reload;
// the owner sees cash vs mobile money and the revenue analysis.

test('desk payment by MoMo updates status and amount due on return, owner sees it as mobile money', async ({ page }) => {
  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/student/${seedId('profile:studentA:B1-1:5')}?tab=payments`);
  const balance = page.getByTestId('student-balance');
  await expect(balance).toBeVisible();
  const before = Number((await balance.innerText()).replace(/\D/g, ''));
  expect(before).toBeGreaterThan(10000);
  await page.getByTestId('fees-collect').click();
  await page.getByTestId('payment-amount').fill('10000');
  await page.getByTestId('method-momo').click();
  await page.getByTestId('payment-reference').fill('MP2612200001');
  await page.getByTestId('payment-submit').click();
  await expect(page.getByTestId('collect-success')).toBeVisible();
  await page.getByText(/Fermer/).click();
  // back on the student: amount due and status reloaded
  await expect.poll(async () => Number((await balance.innerText()).replace(/\D/g, ''))).toBe(before - 10000);
  await expect(page.getByTestId('student-pay-status')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/01-schueler-nach-encaisser.png` });

  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await loginEmail(page, 'owner.a@demo.cm');
  await page.getByTestId('tab-finance').click();
  await page.getByTestId('open-revenue').click();
  await expect(page.getByTestId('revenue-screen')).toBeVisible();
  await expect(page.getByTestId('revenue-mobile')).toBeVisible();
  expect(Number((await page.getByTestId('revenue-mobile').innerText()).replace(/\D/g, ''))).toBeGreaterThanOrEqual(10000);
  await expect(page.getByTestId('split-momo')).toBeVisible();
  if (SHOTS) {
    await page.setViewportSize({ width: 1280, height: 2300 });
    await page.screenshot({ path: `${SHOTS}/02-auswertung-monat.png` });
  }
  await page.getByTestId('revenue-preset-d365').click();
  await expect(page.getByTestId('revenue-series')).toContainText('par mois');
  await page.getByTestId('revenue-col-11').hover();
  await expect(page.getByTestId('revenue-tooltip')).toContainText('FCFA');
  if (SHOTS) {
    await page.screenshot({ path: `${SHOTS}/03-auswertung-12-monate.png` });
    await page.setViewportSize({ width: 390, height: 1400 });
    await page.screenshot({ path: `${SHOTS}/04-auswertung-handy.png` });
  }
});
