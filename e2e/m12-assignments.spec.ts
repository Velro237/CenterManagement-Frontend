import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const CLASS = seedId('class:1:A1');
const STUDENT = seedId('profile:student1:1:1');

test.beforeAll(async () => {
  // re-runnable: archive assignments created by earlier runs
  await adminRest(`assignments?class_id=eq.${CLASS}&title=like.E2E*&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
});

test('teacher writes an auto-graded exercise, the student solves it, the teacher sees the score', async ({ page, browser }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto(`/assignment/new?classId=${CLASS}`);
  await page.getByTestId('mode-exercise').click();
  // AI draft fills the question editor (offline mock)
  await page.getByTestId('ai-toggle').click();
  await page.getByTestId('ai-source').fill('Paul wohnt in Yaoundé. Er arbeitet im Krankenhaus.');
  await page.getByTestId('ai-generate').click();
  await expect(page.getByTestId('qe-1')).toBeVisible();
  // replace the draft with our own two questions: keep q1 (edit), delete the rest
  while (await page.getByTestId('qe-2').isVisible().catch(() => false)) await page.getByTestId('qe-2-delete').click();
  await page.getByTestId('qe-1-delete').click();
  await page.getByTestId('qe-0-type-mcq').click();
  await page.getByTestId('qe-0-prompt').fill('___ Haus');
  await page.getByTestId('qe-0-opt-0').fill('der');
  await page.getByTestId('qe-0-opt-1').fill('das');
  await page.getByTestId('qe-0-correct-1').click();
  await page.getByTestId('qe-add').click();
  await page.getByTestId('qe-1-type-gap').click();
  await page.getByTestId('qe-1-prompt').fill('Ich ___ Paul.');
  await page.getByTestId('qe-1-accepted').fill('heiße, heisse');
  await page.getByTestId('assignment-title').fill('E2E Artikel');
  await page.getByTestId('assignment-save').click();
  await expect(page.getByTestId('assignment-detail')).toBeVisible();
  await expect(page.getByTestId('ov-handed-in')).toContainText('0/');
  const url = page.url();
  const id = url.split('/assignment/')[1];

  const s = await browser.newPage();
  await loginEmail(s, 'student1@demo.cm');
  await expect(s.getByTestId(`student-assignment-row-${id}`)).toBeVisible();
  await s.goto(`/assignment/${id}`);
  await expect(s.getByTestId('deadline-banner')).toBeVisible();
  await s.getByTestId('opt-q1-1').click();
  await s.getByTestId('gap-q2').fill('heisse');
  await s.getByTestId('exercise-submit').click();
  await expect(s.getByTestId('exercise-result')).toContainText('2/2');
  await expect(s.getByTestId('exercise-auto-score')).toContainText('20');
  await expect(s.getByTestId('exercise-retry')).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId('ov-handed-in')).toContainText('1/');
  await expect(page.getByTestId(`ov-row-${STUDENT}`)).toContainText('20');
  await page.getByTestId('confirm-auto').click();
  await expect(page.getByTestId('ov-msg')).toBeVisible();
  const [sub] = await adminRest(`submissions?assignment_id=eq.${id}&student_id=eq.${STUDENT}&select=status,teacher_score`);
  expect(sub).toEqual({ status: 'graded', teacher_score: 20 });
});

test('teacher grades paper work in class; late hand-ins are flagged', async ({ page }) => {
  const [a] = await adminRest('assignments', {
    method: 'POST',
    body: { class_id: CLASS, title: 'E2E Heft', type: 'text', max_score: 20, due_at: new Date(Date.now() - 3600_000).toISOString() },
  });
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto(`/assignment/${a.id}`);
  await expect(page.getByTestId('ov-missing')).not.toContainText(/^0$/);
  await page.getByTestId('quick-grade-toggle').click();
  await page.getByTestId(`quick-score-${STUDENT}`).fill('14,5');
  await page.getByTestId('quick-grade-save').click();
  await expect(page.getByTestId('ov-msg')).toBeVisible();
  await expect(page.getByTestId(`ov-row-${STUDENT}`)).toContainText('14.5');
  const [sub] = await adminRest(`submissions?assignment_id=eq.${a.id}&student_id=eq.${STUDENT}&select=status,teacher_score,graded_in_class`);
  expect(sub).toEqual({ status: 'graded', teacher_score: 14.5, graded_in_class: true });
});
