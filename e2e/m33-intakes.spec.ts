import { expect, test } from '@playwright/test';

import { adminRest, fillPersonal, loginEmail, logout, payCourse, seedId } from './helpers';

/**
 * Rentrées on profile centre A: the owner / branch manager plans batches per level, the front desk registers
 * students and gives seats from the waiting list, students (and guardians) see the next start of their next level.
 */
const a1Next = seedId('class:A:A1-next');

test('owner: board with next start per level, plans a B1 rentrée, closes and reopens registration', async ({ page }) => {
  await loginEmail(page, 'manager.a@demo.cm');
  await page.getByTestId('owner-intakes').click();
  const board = page.getByTestId('intake-board');
  await expect(board.getByTestId('intake-next-A1')).toContainText(/\d{2}[-/]\d{2}[-/]\d{4}/);
  await expect(board.getByTestId(`intake-batch-${a1Next}`)).toBeVisible();
  await page.screenshot({ path: 'test-results/intakes-owner-board.png', fullPage: true });

  await board.getByTestId('intake-plan-B1').click();
  await expect(page.getByTestId('intake-plan-hint')).toBeVisible();
  await page.getByTestId('intake-capacity').fill('2');
  await page.getByTestId('class-save').click();
  await expect(page.getByTestId('intake-board')).toBeVisible();
  await expect(page.getByTestId('intake-next-B1')).toContainText(/\d{2}[-/]\d{2}[-/]\d{4}/);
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

test('front desk: new student → level A1 → next rentrée proposed; late entry into a running A1 course', async ({ page }) => {
  await loginEmail(page, 'frontdesk.a@demo.cm');
  const a1 = ((await adminRest(`classes?id=eq.${seedId('class:A:A1')}&select=level_id`)) as { level_id: string }[])[0].level_id;
  for (const late of [false, true]) {
    await page.goto('/student/new');
    const name = `Inscription ${late ? 'Quereinstieg' : 'Rentrée'} ${Date.now()}`;
    await page.getByTestId('student-name').fill(name);
    await page.getByTestId('student-phone').fill(`6${String(Date.now()).slice(-8)}`);
    await fillPersonal(page);
    await page.getByTestId('student-level').click();
    await page.getByTestId(`student-level-opt-${a1}`).click();
    // the first open A1 rentrée is proposed; a running course is a late entry
    await expect(page.getByTestId('student-class')).toContainText('Rentrée');
    if (late) {
      await page.getByTestId('student-class').click();
      await page.getByTestId(`student-class-opt-${seedId('class:A:A1')}`).click();
      await expect(page.getByText(/Entrée en cours de route/)).toBeVisible();
    }
    if (!late) await page.screenshot({ path: 'test-results/register-level-rentree.png', fullPage: true });
    await page.getByTestId('student-save').click();
    await expect(page.getByTestId('student-detail')).toBeVisible();
    const studentId = page.url().match(/\/student\/([0-9a-f-]{36})/)![1];
    const rows = (await adminRest(`enrolments?student_id=eq.${studentId}&select=class_id,status`)) as { class_id: string; status: string }[];
    expect(rows).toEqual([{ class_id: late ? seedId('class:A:A1') : a1Next, status: 'active' }]);
  }
  await page.goto('/');
  await logout(page);
});

test('owner: a student passes A1 → listed for the move up, confirmed into the next A2 course', async ({ page }) => {
  const [enr] = (await adminRest(
    `enrolments?class_id=eq.${seedId('class:A:A1')}&status=eq.active&student_id=neq.${seedId('profile:studentA:A1:1')}&select=id,student_id&order=id&limit=1`,
  )) as { id: string; student_id: string }[];
  await adminRest(`enrolments?id=eq.${enr.id}`, { method: 'PATCH', body: { status: 'passed' } });
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/intakes');
  const row = page.getByTestId(`promo-${enr.id}`);
  await expect(row).toContainText('A2');
  await page.screenshot({ path: 'test-results/promotion-panel.png', fullPage: true });
  await page.getByTestId(`promo-go-${enr.id}`).click();
  // the A1 course is not paid yet: the move up waits for the payment
  await expect(page.getByText(/pas encore payé/)).toBeVisible();
  await payCourse(enr.student_id, seedId('class:A:A1'));
  await page.getByTestId(`promo-go-${enr.id}`).click();
  await expect(page.getByTestId('promo-msg')).toBeVisible();
  await expect(row).toHaveCount(0);
  // enrolled in the suggested A2 course (the next A2 rentrée has free seats)
  const next = (await adminRest(`enrolments?student_id=eq.${enr.student_id}&class_id=eq.${seedId('class:A:A2-next')}&select=status`)) as { status: string }[];
  expect(next).toEqual([{ status: 'active' }]);
  await page.goto('/');
  await logout(page);
});
