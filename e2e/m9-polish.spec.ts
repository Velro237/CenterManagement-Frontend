import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const CENTRE = seedId('centre:1');
const CLASS_A1 = seedId('class:1:A1');
const STUDENT1 = seedId('profile:student1:1:1');

test.beforeAll(async () => {
  // re-runnable: remove payroll entries created by earlier runs (paid ones are locked; m36 pays only this month)
  await adminRest(`payroll_entries?centre_id=eq.${CENTRE}&deleted_at=is.null&paid_at=is.null`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  // the M8 spec marks student1 as passed; the leaderboard needs a current class
  await adminRest(`enrolments?student_id=eq.${STUDENT1}&class_id=eq.${CLASS_A1}`, { method: 'PATCH', body: { status: 'active' } });
});

test('owner filters the audit log, sees trends and exports data', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-audit').click();
  await expect(page.getByTestId('audit-total')).toContainText('entrées');
  await page.getByTestId('audit-table').click();
  await page.getByTestId('audit-table-opt-payments').click();
  await expect(page.getByTestId('audit-row').first()).toContainText('Paiements');
  await page.getByTestId('audit-from').fill('2099-01-01');
  await page.getByTestId('audit-apply-dates').click();
  await expect(page.getByText('Aucune entrée pour ces filtres')).toBeVisible();

  await page.goto('/stats');
  await expect(page.getByTestId('chart-income')).toBeVisible();
  await expect(page.getByTestId('stats-teachers')).toContainText('Prof. Kamga');
  await page.getByTestId('stats-open-data').click();
  await expect(page.getByTestId('data-screen')).toBeVisible();
  const exported = page.waitForResponse((r) => r.url().includes('/export-centre'));
  await page.getByTestId('export-json').click();
  const body = await (await exported).json();
  // earlier specs may add students: compare with the database, not a fixed number
  const students = await adminRest(`centre_students?centre_id=eq.${CENTRE}&select=student_id`);
  expect(body.counts.students).toBe(students.length);
  expect(body.counts.students).toBeGreaterThanOrEqual(75);
  await expect(page.getByTestId('export-msg')).toContainText('Export prêt');
});

test('owner calculates and finalises last month payroll; the teacher sees the payslip', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.goto('/payroll');
  const line = page.getByTestId(`payroll-line-${seedId('profile:teacher1a')}`);
  await expect(line).toContainText('séance(s)');
  await expect(line).toContainText('FCFA');
  await line.getByTestId('payroll-deduction').fill('5000');
  await page.getByTestId('payroll-create').click();
  await expect(page.getByTestId('payroll-msg')).toContainText('brouillon');
  await expect(page.getByTestId('payroll-entry').first()).toContainText('Brouillon');
  await page.getByTestId('payroll-finalize').click();
  await expect(page.getByTestId('payroll-msg')).toContainText('validée');
  await expect(page.getByTestId('payroll-entry').first()).toContainText('Validée');

  await page.goto('/more');
  await page.getByTestId('sign-out').click();
  await expect(page.getByTestId('login-submit')).toBeVisible();
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-payslips').click();
  // one row per finalised month: another spec may already have paid the current month
  await expect(page.getByTestId('payslip-row').first()).toBeVisible();
  const pdf = page.waitForResponse((r) => r.url().includes('/generate-payslip'));
  await page.getByText('Fiche de paie PDF').first().click();
  expect((await pdf).status()).toBe(200);
});

test('teacher saves attendance offline; it syncs when the connection returns', async ({ page, context }) => {
  const [session] = await adminRest(`sessions?class_id=eq.${CLASS_A1}&status=eq.held&order=date.desc&limit=1&select=id`);
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto(`/attendance/${session.id}`);
  await expect(page.getByTestId('attendance-sheet')).toBeVisible();
  await page.getByTestId('attendance-all-present').click();
  await context.setOffline(true);
  await page.getByTestId('attendance-save').click();
  await expect(page.getByTestId('attendance-saved')).toContainText("sur l'appareil");
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByTestId('offline-banner')).toBeHidden({ timeout: 20_000 });
  const rows = await adminRest(`attendance?session_id=eq.${session.id}&status=eq.present&select=id`);
  expect(rows.length).toBeGreaterThan(10);
});

test('student sees streak, points, daily challenge and the class leaderboard', async ({ page }) => {
  await loginEmail(page, 'student1@demo.cm');
  await expect(page.getByTestId('gamification-card')).toBeVisible();
  await expect(page.getByTestId('streak')).toContainText(/\d+jours? de suite/);
  await expect(page.getByTestId('daily-challenge')).toContainText('Défi du jour');
  await page.getByTestId('open-leaderboard').click();
  await expect(page.getByTestId('leader-me')).toContainText('(vous)');
});

test('super admin home shows system health', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await expect(page.getByTestId('health-screen')).toBeVisible();
  await expect(page.getByTestId('health-ai-30d')).toBeVisible();
  await expect(page.getByText('Sources des dates d\'examen')).toBeVisible();
});
