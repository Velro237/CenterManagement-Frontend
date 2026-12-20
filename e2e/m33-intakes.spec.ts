import { expect, test } from '@playwright/test';

import { loginEmail, logout, seedId } from './helpers';

/**
 * Rentrées on profile centre A: the owner / branch manager plans batches per level, the front desk registers
 * students and gives seats from the waiting list, students (and guardians) see the next start of their next level.
 */
const a1Next = seedId('class:A:A1-next');

test('owner: board with next start per level, plans a B1 rentrée, closes and reopens registration', async ({ page }) => {
  await loginEmail(page, 'manager.a@demo.cm');
  await page.getByTestId('owner-intakes').click();
  const board = page.getByTestId('intake-board');
  await expect(board.getByTestId('intake-next-A1')).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  await expect(board.getByTestId(`intake-batch-${a1Next}`)).toBeVisible();
  await page.screenshot({ path: 'test-results/intakes-owner-board.png', fullPage: true });

  await board.getByTestId('intake-plan-B1').click();
  await expect(page.getByTestId('intake-plan-hint')).toBeVisible();
  await page.getByTestId('intake-capacity').fill('2');
  await page.getByTestId('class-save').click();
  await expect(page.getByTestId('intake-board')).toBeVisible();
  await expect(page.getByTestId('intake-next-B1')).toContainText(/\d{2}\/\d{2}\/\d{4}/);
  await expect(page.getByTestId('intake-level-B1')).toContainText('0 / 2');

  await page.getByTestId(`intake-toggle-${a1Next}`).click();
  await expect(page.getByTestId(`intake-batch-${a1Next}`)).toContainText(/Fermé/);
  await page.getByTestId(`intake-toggle-${a1Next}`).click();
  await expect(page.getByTestId(`intake-batch-${a1Next}`)).not.toContainText(/Fermé/);
  await page.goto('/');
  await logout(page);
});

test('front desk: registers a student, gives a seat to a prospect from the waiting list, cannot plan', async ({ page }) => {
  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.getByTestId('desk-intakes').click();
  const board = page.getByTestId('intake-board');
  await expect(board.getByTestId('intake-owner-hint')).toBeVisible();
  await expect(board.getByTestId('intake-plan-A1')).toHaveCount(0);

  await board.getByTestId(`intake-register-${a1Next}`).click();
  await page.getByTestId('intake-student-search').fill('Blaise Abega');
  await page.locator('[data-testid^="intake-student-"]').filter({ hasText: 'Blaise Abega' }).first().click();
  await page.getByTestId('intake-register-confirm').click();
  await expect(page.getByTestId('intake-toast')).toBeVisible();
  await expect(board.getByTestId(`intake-seats-${a1Next}`)).toContainText('1 / 20');

  const prospect = board.getByTestId(`intake-wait-${seedId('intake:A:p1')}`);
  await expect(prospect).toContainText('Brice Atangana');
  await page.getByTestId(`intake-seat-${seedId('intake:A:p1')}`).click();
  await page.getByTestId('intake-seat-confirm').click();
  await expect(prospect).toHaveCount(0);
  await expect(board.getByTestId(`intake-seats-${a1Next}`)).toContainText('2 / 20');
  await page.screenshot({ path: 'test-results/intakes-desk-board.png', fullPage: true });
  await page.goto('/');
  await logout(page);
});

test('student: next level with its next rentrée, asks for a seat and withdraws', async ({ page }) => {
  await loginEmail(page, 'student.a@demo.cm');
  const card = page.getByTestId('next-intake-card');
  await expect(card).toBeVisible();
  const btn = card.locator('[data-testid^="next-intake-request-"]').first();
  await expect(btn).toBeVisible();
  const before = (await btn.textContent()) ?? '';
  await btn.click();
  await expect(btn).not.toHaveText(before);
  await page.screenshot({ path: 'test-results/intakes-student.png', fullPage: false });
  await btn.click();
  await expect(btn).toHaveText(before);
  await logout(page);
});
