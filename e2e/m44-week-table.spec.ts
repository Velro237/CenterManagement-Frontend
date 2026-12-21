import { expect, test } from '@playwright/test';

import { loginEmail, logout } from './helpers';

// Week table: Monday to Sunday across, hours down the side; list stays one tap away and the choice is remembered.
const shots = process.env.E2E_SHOTS;

test('A: staff timetable as a week table, switch to the list and back', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/timetable');
  const grid = page.getByTestId('week-grid');
  await expect(grid).toBeVisible();
  for (let d = 1; d <= 7; d++) await expect(page.getByTestId(`week-grid-day-${d}`)).toBeVisible();
  await expect(grid).toContainText('08:00');
  await expect(grid).toContainText('A1 Batch 1');
  if (shots) await page.screenshot({ path: `${shots}/01-leitung-wochentabelle.png`, fullPage: true });
  await page.getByTestId('view-list').click();
  await expect(grid).toHaveCount(0);
  await expect(page.getByTestId('timetable-screen')).toContainText('A1 Batch 1');
  await page.reload();
  await expect(page.getByTestId('timetable-screen')).toContainText('A1 Batch 1');
  await expect(page.getByTestId('week-grid')).toHaveCount(0);
  await page.getByTestId('view-grid').click();
  await expect(page.getByTestId('week-grid')).toBeVisible();
});

test('B: teacher week and student schedule as a week table', async ({ page }) => {
  await loginEmail(page, 'teacher.a3@demo.cm');
  await page.goto('/my-schedule');
  await expect(page.getByTestId('week-grid')).toBeVisible();
  await expect(page.getByTestId('week-grid')).toContainText('B1 Classe 1');
  if (shots) await page.screenshot({ path: `${shots}/02-lehrkraft-woche.png`, fullPage: true });
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'student.a@demo.cm');
  await page.goto('/my-schedule');
  await expect(page.getByTestId('week-grid')).toBeVisible();
  await expect(page.getByTestId('week-grid-day-1')).toBeVisible();
});

test('C: phone keeps the list by default and the table scrolls sideways', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
  const page = await ctx.newPage();
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/timetable');
  await expect(page.getByTestId('timetable-screen')).toContainText('A1 Batch 1');
  await expect(page.getByTestId('week-grid')).toHaveCount(0);
  await page.getByTestId('view-grid').click();
  await expect(page.getByTestId('week-grid')).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/03-handy-wochentabelle.png` });
  await ctx.close();
});
