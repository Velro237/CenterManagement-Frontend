import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

// P2-8: teacher creates the course reports and comments; owner signs and sends; the stack prints as one PDF;
// the student opens the signed report; centres without the module show nothing

test('A: create reports for a course, comment, sign and send, print the stack', async ({ page }) => {
  await adminRest(`reports?class_id=eq.${seedId('class:A:A1')}&trigger=eq.manual`, { method: 'DELETE' });
  await loginEmail(page, 'teacher.a@demo.cm');
  await page.goto(`/class/${seedId('class:A:A1')}`);
  await page.getByTestId('open-reports').click();
  await page.getByTestId('reports-label').fill('Bilan E2E');
  await page.getByTestId('reports-generate').click();
  await expect(page.getByTestId('reports-msg')).toContainText('20');
  const [r] = (await adminRest(
    `reports?class_id=eq.${seedId('class:A:A1')}&trigger=eq.manual&student_id=eq.${seedId('profile:studentA:A1:1')}&select=id,period_key`,
  )) as { id: string; period_key: string }[];
  await page.getByTestId(`report-comment-${r.id}`).click();
  await page.getByTestId('report-comment-input').fill('Très bonne progression à l’oral.');
  await page.getByTestId('report-comment-save').click();
  await expect(page.getByTestId(`report-${r.id}`)).toContainText('Très bonne progression');
  await expect(page.getByTestId(`period-sign-${r.period_key}`)).toHaveCount(0);
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto(`/reports/${seedId('class:A:A1')}`);
  await page.getByTestId(`period-sign-${r.period_key}`).click();
  await expect(page.getByTestId('reports-msg')).toContainText('20');
  const printed = page.waitForResponse((x) => x.url().includes('/generate-report'));
  await page.getByTestId(`period-print-${r.period_key}`).click();
  const body = await (await printed).json();
  expect(body.count).toBe(20);
  expect(body.url).toContain('/storage/v1/object/sign/reports/'); // opened in a new tab for printing
  await expect
    .poll(async () => ((await adminRest(`notifications?type=eq.report_available&payload->>report_id=eq.${r.id}&select=id`)) as unknown[]).length)
    .toBeGreaterThan(0);
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'student.a@demo.cm');
  await expect(page.getByTestId(`my-report-${r.id}`)).toBeVisible();
});

test('B: no reports module – no reports button on the class page', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto(`/class/${seedId('class:B:A1')}`);
  await expect(page.getByTestId('open-gradebook')).toBeVisible();
  await expect(page.getByTestId('open-reports')).toHaveCount(0);
});
