import { expect, test } from '@playwright/test';

import { loginEmail } from './helpers';

// Filters and search in the main lists: students, classes, payments, staff.

test('owner filters students by payment state, level and status', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/students');
  const rows = page.getByTestId(/^student-row-[0-9a-f-]{36}$/);
  await expect(rows.first()).toBeVisible();
  const count = page.getByTestId('students-filters-count');
  const all = (await count.textContent()) ?? '';

  await expect(page.getByTestId('students-filter-pay-overdue')).toHaveCount(0);
  await page.getByTestId('students-filters-toggle').click();
  await page.getByTestId('students-filter-pay-overdue').click();
  await expect(page.getByTestId('students-filters-active')).toHaveText('1');
  await expect(rows.first()).toBeVisible();
  // every student shown is in arrears
  const n = await rows.count();
  for (let i = 0; i < Math.min(n, 5); i++) await expect(rows.nth(i)).toContainText(/retard/i);

  await page.getByTestId('students-filters-toggle').click();
  await expect(page.getByTestId('students-filter-pay-paid')).toHaveCount(0);
  await expect(page.getByTestId('students-filters-active')).toHaveText('1');
  await page.getByTestId('students-filters-toggle').click();
  await page.getByTestId('students-filter-pay-paid').click();
  await expect(rows.first()).toBeVisible();
  await expect(rows.first()).not.toContainText(/retard/i);

  await page.getByTestId('students-filters-reset').click();
  await expect(page.getByTestId('students-filters-active')).toHaveCount(0);
  await expect(count).toHaveText(all);

  // a level narrows the list to students of that level's classes
  const level = page.locator('[data-testid^="students-filter-level-"]').filter({ hasNotText: /^Tous|^Toutes/ }).nth(1);
  await level.click();
  await expect(rows.first()).toBeVisible();
  await expect(count).not.toHaveText(all);

  // status: nobody suspended in the demo
  await page.getByTestId('students-filters-reset').click();
  await page.getByTestId('students-filter-status-suspended').click();
  await expect(page.getByText('Aucun résultat')).toBeVisible();
});

test('owner filters classes, payments and staff', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');

  await page.goto('/classes');
  const classes = page.getByTestId(/^class-row-[0-9a-f-]{36}$/);
  await expect(classes.first()).toBeVisible();
  const total = await classes.count();
  await page.getByTestId('classes-filters-toggle').click();
  await page.getByTestId('classes-filter-timing-running').click();
  expect(await classes.count()).toBeLessThanOrEqual(total);
  await page.getByTestId('classes-filters-search').fill('zzzz-nothing');
  await expect(classes).toHaveCount(0);
  await page.getByTestId('classes-filters-reset').click();
  await expect(classes).toHaveCount(total);

  await page.goto('/finance');
  await page.getByTestId('finance-payments').click();
  const pays = page.getByTestId('payment-row');
  await expect(pays.first()).toBeVisible();
  await page.getByTestId('payments-filters-toggle').click();
  await page.getByTestId('payments-filter-method-cash').click();
  await expect(pays.first()).toBeVisible();
  const n = await pays.count();
  for (let i = 0; i < Math.min(n, 10); i++) await expect(pays.nth(i)).toContainText('Espèces');
  await page.getByTestId('payments-filter-period-today').click();
  await page.getByTestId('payments-filters-reset').click();
  await expect(pays.first()).toBeVisible();

  await page.goto('/staff');
  await page.getByTestId('staff-filters-toggle').click();
  await page.getByTestId('staff-filter-teacher').click();
  const staff = page.locator('[data-testid^="staff-"][role="button"]');
  await expect(staff.first()).toBeVisible();
  await page.getByTestId('staff-filter-status-suspended').click();
  await expect(page.getByTestId('staff-filters-count')).toContainText('0');
});
