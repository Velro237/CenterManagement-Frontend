import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId, fillPersonal } from './helpers';

/** Languages a centre teaches: set by the platform; registration and the student app follow them. */
const NEW_CENTRE = 'Centre Anglais E2E';
const CENTRE2 = seedId('centre:2');

test.beforeAll(async () => {
  const old = await adminRest(`centres?name=eq.${encodeURIComponent(NEW_CENTRE)}&deleted_at=is.null&select=id`);
  for (const c of old) await adminRest(`centres?id=eq.${c.id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
});

test('super admin creates an English-only centre and adds German later', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.getByTestId('tab-admin').click();
  await page.getByTestId('platform-new-centre').click();
  await page.getByTestId('centre-name').fill(NEW_CENTRE);
  await page.getByTestId('centre-city').fill('Buea');
  await page.getByTestId('owner-name').fill('Owner Buea');
  await page.getByTestId('owner-phone').fill(`6${String(Date.now()).slice(-8)}`);
  // German is proposed; switch to English only
  await page.getByTestId('new-centre-lang-en').click();
  await page.getByTestId('new-centre-lang-de').click();
  await page.getByTestId('centre-save').click();
  await expect(page.getByTestId('centre-admin-screen')).toBeVisible();
  const [c] = await adminRest(`centres?name=eq.${encodeURIComponent(NEW_CENTRE)}&deleted_at=is.null&select=id,languages`);
  expect(c.languages).toEqual(['en']);

  await page.getByTestId('centre-tab-data').click();
  await expect(page.getByTestId('centre-languages')).toBeVisible();
  await page.getByTestId('centre-lang-de').click();
  await page.getByTestId('centre-lang-save').click();
  await expect.poll(async () => (await adminRest(`centres?id=eq.${c.id}&select=languages`))[0].languages).toEqual(['en', 'de']);
  await page.goto('/');
  await logout(page);
});

test('front desk of a German + English centre picks the language, then only levels of that language', async ({ page }) => {
  const enA1 = seedId('level:2:en:A1');
  await loginEmail(page, 'frontdesk2@demo.cm');
  await page.goto('/student/new');
  await expect(page.getByTestId('student-level-hint')).toBeVisible();
  await page.getByTestId('student-name').fill(`Student English ${Date.now()}`);
  await page.getByTestId('student-phone').fill(`6${String(Date.now()).slice(-8)}`);
  await fillPersonal(page);
  await expect(page.getByTestId('student-save')).toBeDisabled();
  await page.getByTestId('student-language').click();
  await page.getByTestId('student-language-opt-en').click();
  await page.getByTestId('student-level').click();
  await expect(page.getByTestId(`student-level-opt-${seedId('level:2:A1')}`)).toHaveCount(0);
  await page.getByTestId(`student-level-opt-${enA1}`).click();
  // no English course yet: the waiting list is proposed
  await expect(page.getByTestId('student-no-course')).toBeVisible();
  await page.getByTestId('student-save').click();
  await expect(page.getByTestId('student-registered')).toBeVisible();
  const rows = await adminRest(`intake_requests?level_id=eq.${enA1}&status=eq.waiting&centre_id=eq.${CENTRE2}&select=id`);
  expect(rows.length).toBeGreaterThan(0);
  await page.goto('/');
  await logout(page);
});

test('a German A1 student sees only A1 in the learning area', async ({ page }) => {
  await loginEmail(page, 'student1@demo.cm');
  await page.getByTestId('tab-learn').click();
  await expect(page.getByTestId('learn-level-A1')).toBeVisible();
  await expect(page.getByTestId('learn-level-B1')).toHaveCount(0);
  await expect(page.getByTestId('learn-lang-en')).toHaveCount(0);
});
