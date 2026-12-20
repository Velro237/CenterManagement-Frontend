import { expect, test } from '@playwright/test';

import { loginEmail, seedId } from './helpers';

test('teacher marks attendance for a session of their class', async ({ page }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await expect(page.getByTestId('teacher-home')).toBeVisible();
  await page.goto(`/class/${seedId('class:1:A1')}`);
  await expect(page.getByTestId('class-detail')).toBeVisible();
  await page.getByRole('button', { name: 'Appel' }).first().click();
  await expect(page.getByTestId('attendance-sheet')).toBeVisible();
  await page.getByTestId('attendance-all-present').click();
  const firstStudent = seedId('profile:student1:1:1');
  await page.getByTestId(`att-${firstStudent}-late`).click();
  await page.getByTestId('attendance-save').click();
  await expect(page.getByTestId('attendance-saved')).toContainText(/Appel enregistré \(2[5-9]\)/);
});

test('teacher grades a submitted assignment', async ({ page }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.getByTestId('tab-grading').click();
  await page.getByTestId('to-grade-row').first().click();
  await expect(page.getByTestId('grading-panel')).toBeVisible();
  await page.getByTestId('grade-score').fill('16');
  await page.getByTestId('grade-feedback').fill('Très bien, attention à la position du verbe.');
  await page.getByTestId('grade-save').click();
  await expect(page.getByTestId('grade-saved')).toBeVisible();
});

test('teacher creates an assignment and enters mock exam results with <60% flag', async ({ page }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto(`/class/${seedId('class:1:A1')}`);
  await page.getByTestId('class-tab-assignments').click();
  await page.getByTestId('assignment-new').click();
  await page.getByTestId('assignment-title').fill('Ma famille (E2E)');
  await page.getByTestId('assignment-instructions').fill('Écrivez 5 phrases sur votre famille.');
  await page.getByTestId('assignment-save').click();
  await expect(page.getByTestId('assignment-detail')).toBeVisible();

  await page.goto(`/centre-exam/${seedId(`cexam:${seedId('class:1:A1')}`)}`);
  await expect(page.getByTestId('exam-results-editor')).toBeVisible();
  const s = seedId('profile:student1:1:4');
  await page.getByTestId(`exam-${s}-schreiben`).fill('10');
  await expect(page.getByTestId(`exam-flag-${s}`)).toBeVisible();
  // a row with a missing module cannot be saved: all four modules or none
  await page.getByTestId(`exam-${s}-lesen`).fill('');
  await expect(page.getByTestId('exam-incomplete')).toBeVisible();
  await expect(page.getByTestId('exam-save')).toBeDisabled();
  await page.getByTestId(`exam-${s}-lesen`).fill('20');
  await page.getByTestId(`exam-${s}-horen`).fill('18');
  // always a change, also when the test runs again on the same data
  const sp = await page.getByTestId(`exam-${s}-sprechen`).inputValue();
  await page.getByTestId(`exam-${s}-sprechen`).fill(sp === '19' ? '20' : '19');
  await page.getByTestId('exam-save').click();
  await expect(page.getByTestId('exam-saved')).toBeVisible();
});

test('grade book highlights struggling students', async ({ page }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto(`/gradebook/${seedId('class:1:A1')}`);
  await page.getByTestId('gradebook-struggling').click();
  await expect(page.getByTestId('gb-struggling-row').first()).toBeVisible();
});
