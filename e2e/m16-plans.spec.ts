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
  await page.getByTestId('tab-plans').click();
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
  // the message of the override save is still shown: wait for the payment itself
  await expect.poll(async () => (await adminRest(`centres?id=eq.${C3}&select=plan_until`))[0].plan_until > inDays(70)).toBe(true);
  const [c] = await adminRest(`centres?id=eq.${C3}&select=plan_until,feature_overrides`);
  expect(c.feature_overrides).toEqual({ import: false });
});

test('super admin creates a plan with all limits, renames it and deletes it', async ({ page }) => {
  const code = `e2e_${String(Date.now()).slice(-6)}`;
  await loginEmail(page, 'admin@demo.cm');
  await page.goto('/platform/plans');
  await page.getByTestId('plans-tab-plans').click();
  await page.getByTestId('plan-new-open').click();
  await page.getByTestId('plan-new-code').fill(code);
  await page.getByTestId('plan-new-name').fill('E2E Tarif');
  await page.getByTestId('plan-new-price').fill('5000');
  await page.getByTestId('plan-new-f-books').click();
  await page.getByTestId('plan-new-max_students').fill('40');
  await page.getByTestId('plan-new-max_staff').fill('4');
  await page.getByTestId('plan-new-max_teachers').fill('3');
  await page.getByTestId('plan-new-max_classes').fill('6');
  await page.getByTestId('plan-new-save').click();
  await page.getByTestId(`plan-select-${code}`).click();
  await expect(page.getByTestId(`plan-${code}`)).toBeVisible();
  const [row] = await adminRest(`plans?code=eq.${code}&select=limits,features`);
  expect(row.limits).toEqual({ max_students: 40, max_staff: 4, max_teachers: 3, max_classes: 6 });
  expect(row.features).toEqual({ books: true });

  await page.getByTestId(`plan-${code}-name`).fill('E2E Tarif neu');
  await page.getByTestId(`plan-${code}-save`).click();
  await expect(page.getByTestId(`plan-${code}`)).toContainText('E2E Tarif neu');
  await page.getByTestId(`plan-${code}-delete`).click();
  await page.getByTestId(`plan-${code}-delete-confirm`).click();
  await expect(page.getByTestId(`plan-${code}`)).toHaveCount(0);
});

test('the blocked feature disappears for the owner', async ({ page }) => {
  await loginEmail(page, 'owner3@demo.cm');
  await page.goto('/data');
  await expect(page.getByTestId('data-screen')).toBeVisible();
  await expect(page.getByTestId('import-pick')).toHaveCount(0);
  await expect(page.getByTestId('export-xlsx')).toBeVisible();
});
