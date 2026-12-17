import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId, TINY_PNG } from './helpers';

const STUDENT = seedId('profile:student1:1:1');

test('student sees class, timetable, balance and assignments on home', async ({ page }) => {
  await loginEmail(page, 'student1@demo.cm');
  await expect(page.getByTestId('student-home')).toBeVisible();
  await expect(page.getByTestId('student-class-card').first()).toContainText('A1');
  await expect(page.getByTestId('stat-balance')).toContainText('FCFA');
  await expect(page.getByTestId('next-session').first()).toBeVisible();
});

test('student submits an assignment with text and a photo', async ({ page }) => {
  const [a] = await adminRest('assignments', {
    method: 'POST',
    body: { class_id: seedId('class:1:A1'), title: `Mein Wochenende (E2E ${Date.now()})`, instructions: 'Schreiben Sie 5 Sätze.', type: 'photo', max_score: 20 },
  });
  await loginEmail(page, 'student1@demo.cm');
  await page.goto(`/assignment/${a.id}`);
  await expect(page.getByTestId(`student-assignment-${a.id}`)).toBeVisible();
  await page.getByTestId('submission-text').fill('Am Samstag spiele ich Fußball. Am Sonntag koche ich Ndolé.');
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('submission-add-photo').click();
  await (await chooser).setFiles({ name: 'cahier.png', mimeType: 'image/png', buffer: TINY_PNG });
  await expect(page.getByLabel('Photo 1')).toBeVisible();
  await page.getByTestId('submission-submit').click();
  await expect(page.getByTestId('submission-success')).toBeVisible();
  await expect(page.getByTestId('my-submission-text')).toContainText('Ndolé');
  const [sub] = await adminRest(`submissions?assignment_id=eq.${a.id}&student_id=eq.${STUDENT}&select=status,files`);
  expect(sub.status).toBe('submitted');
  expect(sub.files).toHaveLength(1);
});

test('student activates the level pass with the mock provider', async ({ page }) => {
  // re-runnable: cancel any pass from an earlier run
  await adminRest(`app_passes?student_id=eq.${STUDENT}&status=in.(active,pending)`, { method: 'PATCH', body: { status: 'cancelled' } });
  await loginEmail(page, 'student1@demo.cm');
  await page.getByTestId('tab-learn').click();
  await expect(page.getByTestId('learn-screen')).toContainText('Contenu verrouillé');
  await page.getByTestId('learn-screen').getByTestId('pass-buy').click();
  await expect(page.getByTestId('pass-pay')).toContainText('2 500 FCFA');
  await page.getByTestId('pass-phone').fill('690000003');
  await page.getByTestId('pass-pay').click();
  await expect(page.getByTestId('pass-success')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('pass-go-learn').click();
  await expect(page.getByTestId('learn-screen')).toContainText('Pass A1 actif');
  const [com] = await adminRest(`commissions?centre_id=eq.${seedId('centre:1')}&order=created_at.desc&limit=1&select=gross,centre_share,platform_share`);
  expect(com).toEqual({ gross: 2500, centre_share: 500, platform_share: 2000 });
});
