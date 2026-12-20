import { expect, test } from '@playwright/test';

import { loginEmail, logout } from './helpers';

// P2-11: the remote director (read-only) sees the centre's figures and the daily summary, nothing else;
// the owner opens the same view; B (no director abroad, no viewer) gets no summary.

test('A: the remote director sees figures only, steps through days and reads the daily summary', async ({ page }) => {
  await loginEmail(page, 'director.a@demo.cm');
  await expect(page.getByTestId('director-dashboard')).toBeVisible();
  await expect(page.getByTestId('director-dashboard')).toContainText('Biyem-Assi');
  await expect(page.getByTestId('director-attendance')).toBeVisible();
  await expect(page.getByTestId('director-overdue')).toContainText('FCFA');
  // read-only: only home and more, no students, payments or classes
  await expect(page.getByTestId('tab-more')).toBeVisible();
  for (const tab of ['students', 'finance', 'classes', 'grading', 'exams']) await expect(page.getByTestId(`tab-${tab}`)).toHaveCount(0);
  const today = await page.getByTestId('director-day').innerText();
  await page.getByTestId('director-prev').click();
  await expect(page.getByTestId('director-day')).not.toHaveText(today);
  await expect(page.getByTestId('director-next')).toBeVisible();
  // yesterday's summary from the seed, opening the dashboard
  await page.goto('/notifications');
  const item = page.getByText(/Biyem-Assi.*FCFA/).first();
  await expect(item).toBeVisible();
  await item.click();
  await expect(page.getByTestId('director-dashboard')).toBeVisible();
  await page.goto('/home');
  await logout(page);
});

test('A: the owner opens the director view and can invite a read-only director', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.getByTestId('owner-director-view').click();
  await expect(page.getByTestId('director-dashboard')).toBeVisible();
  await expect(page.getByTestId('director-summary-state')).toContainText(/19/);
  await page.goto('/staff');
  await expect(page.getByText('Codirectrice Démo (Allemagne)')).toBeVisible();
  await page.getByTestId('staff-add').click();
  await page.getByTestId('invite-role-director_viewer').click();
  await expect(page.getByText(/lecture seule|read only|nur lesen/i).first()).toBeVisible();
  await page.goto('/home');
  await logout(page);
});

test('B: no director abroad and no viewer, so no daily summary', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto('/director');
  await expect(page.getByTestId('director-dashboard')).toBeVisible();
  await expect(page.getByTestId('director-summary-state')).not.toContainText(/19/);
  await page.goto('/home');
  await logout(page);
});
