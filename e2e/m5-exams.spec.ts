import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const DEMO_SOURCE = seedId('src:demo');

test('super admin fetches exam dates, reviews the diff and approves', async ({ page }) => {
  // re-runnable: reject leftovers and remove sessions published by earlier runs from the demo source
  await adminRest(`official_exam_changes?source_id=eq.${DEMO_SOURCE}&status=eq.pending`, { method: 'PATCH', body: { status: 'rejected' } });
  await adminRest(`official_exam_sessions?source_id=eq.${DEMO_SOURCE}&is_sample=eq.false`, { method: 'PATCH', body: { status: 'removed' } });

  await loginEmail(page, 'admin@demo.cm');
  await page.getByTestId('tab-admin').click();
  await page.getByTestId('platform-exams').click();
  await expect(page.getByTestId('admin-screen')).toBeVisible();
  await page.getByTestId(`fetch-${DEMO_SOURCE}`).click();
  await expect(page.getByTestId('fetch-results')).toContainText('+4');
  const changes = await adminRest(`official_exam_changes?source_id=eq.${DEMO_SOURCE}&status=eq.pending&select=id,payload`);
  expect(changes).toHaveLength(4);
  const b1 = changes.find((c: { payload: { level: string } }) => c.payload.level === 'B1');
  await expect(page.getByTestId(`change-${b1.id}`)).toContainText('160 000 FCFA');
  await page.getByTestId(`change-approve-${b1.id}`).click();
  await expect(page.getByTestId(`change-${b1.id}`)).toHaveCount(0);
  await page.getByTestId('reject-all').click();
  await expect(page.getByText('Aucune modification en attente')).toBeVisible();
  const published = await adminRest(`official_exam_sessions?source_id=eq.${DEMO_SOURCE}&status=eq.published&select=level,city,fee`);
  expect(published).toEqual([{ level: 'B1', city: 'Douala', fee: 160000 }]);
});

test('super admin enters a session manually', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.getByTestId('tab-admin').click();
  await page.getByTestId('platform-exams').click();
  await page.getByTestId('manual-entry').click();
  await page.getByTestId('es-provider').click();
  await page.getByTestId('es-provider-opt-osd').click();
  await page.getByTestId('es-city').fill('Bafoussam');
  await page.getByTestId('es-exam-date').fill('2027-01-10');
  await page.getByTestId('es-reg-end').fill('2027-02-01');
  await page.getByTestId('es-save').click();
  await expect(page.getByTestId('es-error')).toContainText("après l'examen");
  await page.getByTestId('es-exam-date').fill('2027-04-10');
  await page.getByTestId('es-fee').fill('150000');
  await page.getByTestId('es-save').click();
  await expect(page.getByTestId('admin-screen')).toBeVisible();
  const rows = await adminRest(`official_exam_sessions?city=eq.Bafoussam&manual=eq.true&select=provider,exam_date`);
  expect(rows.length).toBeGreaterThan(0);
});

test('student sees only exams of their language and level, sets a target exam and sees the countdown', async ({ page }) => {
  // re-runnable: clear a target left by an earlier run
  await adminRest(`target_exams?profile_id=eq.${seedId('profile:student1:1:1')}`, { method: 'DELETE' });
  await loginEmail(page, 'student1@demo.cm');
  await page.getByTestId('tab-exams').click();
  await expect(page.getByTestId('exams-screen')).toBeVisible();
  // student1 learns German A1: no language or level choice, only German A1 sessions
  await page.getByTestId('official-exam-filters-toggle').click();
  await expect(page.getByTestId('flt-provider-goethe')).toBeVisible();
  await expect(page.getByTestId('flt-level-B1')).toHaveCount(0);
  await expect(page.getByTestId('flt-lang-en')).toHaveCount(0);
  await expect(page.getByTestId('flt-provider-ielts')).toHaveCount(0);
  await page.getByTestId('flt-provider-goethe').click();
  const cards = page.getByTestId(/^exam-session-[0-9a-f-]{36}$/);
  await expect(cards.first()).toContainText('Goethe A1');
  const count = await cards.count();
  for (let i = 0; i < count; i++) await expect(cards.nth(i)).toContainText(' A1 ·');
  await page.getByTestId(/^exam-target-[0-9a-f-]{36}$/).first().click();
  await expect(page.getByTestId('target-countdown')).toContainText('J-');
  await page.getByTestId('tab-home').click();
  await expect(page.getByTestId('student-home').getByTestId('target-countdown')).toContainText('J-');
});
