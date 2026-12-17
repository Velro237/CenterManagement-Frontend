import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const C3 = seedId('centre:3');
const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

test.describe.configure({ mode: 'serial' });

test.afterAll(async () => {
  // re-runnable: centre 3 back to Standard for 20 days without overrides, E2E payments removed
  const [std] = await adminRest('plans?code=eq.standard&select=id');
  await adminRest(`centres?id=eq.${C3}`, { method: 'PATCH', body: { plan_id: std.id, plan_until: inDays(20), feature_overrides: {} } });
  await adminRest('subscription_payments?reference=eq.E2E-PLAN&deleted_at=is.null', { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
});

test('owner of a Standard centre sees the plan, its limits and locked features', async ({ page }) => {
  await loginEmail(page, 'owner3@demo.cm');
  await page.getByTestId('tab-more').click();
  await expect(page.getByTestId('more-stats')).toBeVisible();
  await expect(page.getByTestId('more-payroll')).toHaveCount(0);
  await page.getByTestId('more-plan').click();
  await expect(page.getByTestId('plan-current')).toContainText('Standard');
  await expect(page.getByTestId('plan-until')).toBeVisible();
  await expect(page.getByTestId('plan-feature-books-on')).toBeVisible();
  await expect(page.getByTestId('plan-feature-payroll-off')).toBeVisible();
  await expect(page.getByTestId('plan-usage-students')).toContainText('/ 300');
  await expect(page.getByText('MOMO-DEMO-01', { exact: false })).toBeVisible();
});

test('super admin blocks a feature for one centre and records a payment', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.goto('/admin');
  await page.getByTestId('platform-plans-open').click();
  await expect(page.getByTestId('sub-totals')).toBeVisible();
  await page.getByTestId(`sub-open-${C3}`).click();
  // ○ → + → −: import blocked although Standard includes it
  await page.getByTestId(`sub-ov-${C3}-import`).click();
  await page.getByTestId(`sub-ov-${C3}-import`).click();
  await page.getByTestId(`sub-save-${C3}`).click();
  await expect(page.getByTestId(`sub-msg-${C3}`)).toBeVisible();

  await page.getByTestId(`sub-months-${C3}`).fill('2');
  await page.getByTestId(`sub-ref-${C3}`).fill('E2E-PLAN');
  await page.getByTestId(`sub-pay-${C3}`).click();
  await expect(page.getByTestId(`sub-msg-${C3}`)).toBeVisible();
  const [c] = await adminRest(`centres?id=eq.${C3}&select=plan_until,feature_overrides`);
  expect(c.feature_overrides).toEqual({ import: false });
  expect(c.plan_until > inDays(70)).toBe(true);
});

test('the blocked feature disappears for the owner', async ({ page }) => {
  await loginEmail(page, 'owner3@demo.cm');
  await page.goto('/data');
  await expect(page.getByTestId('data-screen')).toBeVisible();
  await expect(page.getByTestId('import-pick')).toHaveCount(0);
  await expect(page.getByTestId('export-xlsx')).toBeVisible();
});
