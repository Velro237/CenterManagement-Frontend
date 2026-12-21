import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, payCourse, seedId } from './helpers';

// P2-7: owner previews and saves the plan; teacher enters the final; front desk confirms the promotion with the next level's first instalment;
// the student sees the calendar; centres without the module show nothing

test('A: plan preview and save, final scores, promotion to A2 with first instalment', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-assessment-plan').click();
  await expect(page.getByTestId('tpl-weekly_mid_final')).toBeVisible();
  await page.getByTestId('plan-preview').click();
  await expect(page.getByTestId('plan-preview-card')).toContainText('Examen final');
  await page.getByTestId('plan-save').click();
  await expect(page.getByTestId('plan-saved')).toBeVisible();
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'teacher.a@demo.cm');
  await page.goto(`/class/${seedId('class:A:A1')}`);
  await page.getByTestId('assess-final-1').click();
  await expect(page.getByTestId('assessment-screen')).toBeVisible();
  const st = seedId('profile:studentA:A1:1');
  for (const m of ['lesen', 'horen', 'schreiben', 'sprechen']) await page.getByTestId(`score-${st}-${m}`).fill('24');
  await page.getByTestId('assess-save').click();
  await expect(page.getByTestId('assess-saved')).toBeVisible();
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/class-results/${seedId('class:A:A1')}`);
  await expect(page.getByTestId(`result-${st}`)).toContainText(/Réussi/);
  await page.getByTestId(`result-promote-${st}`).click();
  await page.getByTestId('next-class').click();
  await page.getByTestId(`next-class-opt-${seedId('class:A:A2')}`).click();
  await page.getByTestId('decision-save').click();
  // the A1 course is not paid yet: no promotion before the level is settled
  await expect(page.getByText(/pas encore payé/)).toBeVisible();
  await payCourse(st, seedId('class:A:A1'));
  await page.getByTestId('decision-save').click();
  await expect(page.getByTestId('results-msg')).toContainText(/Première échéance/);
  const enr = (await adminRest(`enrolments?student_id=eq.${st}&class_id=eq.${seedId('class:A:A2')}&select=id`)) as { id: string }[];
  expect(enr).toHaveLength(1);
  expect(((await adminRest(`fees?enrolment_id=eq.${enr[0].id}&select=id`)) as unknown[]).length).toBeGreaterThan(0);
  expect(await adminRest(`certificates?student_id=eq.${st}&status=eq.draft&select=id`)).toHaveLength(1);
});

test('A: student sees the next assessments on the home screen', async ({ page }) => {
  await loginEmail(page, 'student.a@demo.cm');
  await expect(page.getByTestId(`my-assess-${seedId('class:A:A1')}`)).toBeVisible();
});

test('B: no assessment plan module – no menu entry, nothing on the class page', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.getByTestId('tab-more').click();
  await expect(page.getByTestId('more-certificates')).toBeVisible();
  await expect(page.getByTestId('more-assessment-plan')).toHaveCount(0);
  await page.goto(`/class/${seedId('class:B:A1')}`);
  await expect(page.getByTestId('class-detail')).toBeVisible();
  await expect(page.getByTestId('open-results')).toHaveCount(0);
});
