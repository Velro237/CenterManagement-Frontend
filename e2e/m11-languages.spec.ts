import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const CENTRE1 = seedId('centre:1');

test.beforeAll(async () => {
  // re-runnable: archive levels and sessions created by earlier runs
  const now = new Date().toISOString();
  await adminRest(`levels?centre_id=eq.${CENTRE1}&language=in.(en,zh)&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: now } });
  await adminRest(`official_exam_sessions?provider=eq.hsk&manual=eq.true`, { method: 'PATCH', body: { status: 'removed' } });
  // the platform set centre 1 up for German, English and Chinese
  await adminRest(`centres?id=eq.${CENTRE1}`, { method: 'PATCH', body: { languages: ['de', 'en', 'zh'] } });
});

test.afterAll(async () => {
  const now = new Date().toISOString();
  await adminRest(`levels?centre_id=eq.${CENTRE1}&language=in.(en,zh)&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: now } });
  await adminRest(`centres?id=eq.${CENTRE1}`, { method: 'PATCH', body: { languages: ['de'] } });
});

test('owner adds an English CEFR level and a Chinese HSK level', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-classes').click();
  await page.getByTestId('classes-levels').click();
  await expect(page.getByTestId('new-level')).toBeVisible();

  await page.getByTestId('level-language').click();
  await page.getByTestId('level-language-opt-en').click();
  await page.getByTestId('level-key').click();
  await page.getByTestId('level-key-opt-B1').click();
  await page.getByTestId('level-price').fill('45000');
  await page.getByTestId('level-save').click();
  await expect(page.getByText('Anglais B1 · B1')).toBeVisible();

  await page.getByTestId('level-language').click();
  await page.getByTestId('level-language-opt-zh').click();
  await page.getByTestId('level-key').click();
  await page.getByTestId('level-key-opt-HSK3').click();
  await page.getByTestId('level-save').click();
  await expect(page.getByText('Chinois HSK3 · HSK 3')).toBeVisible();

  const rows = await adminRest(`levels?centre_id=eq.${CENTRE1}&language=in.(en,zh)&deleted_at=is.null&select=language,level_key,code,price_course&order=language`);
  expect(rows).toEqual([
    { language: 'en', level_key: 'B1', code: 'B1', price_course: 45000 },
    { language: 'zh', level_key: 'HSK3', code: null, price_course: 0 },
  ]);
});

test('super admin enters an HSK session; the calendar filters by language', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.getByTestId('tab-admin').click();
  await page.getByTestId('platform-exams').click();
  await page.getByTestId('manual-entry').click();
  await page.getByTestId('es-provider').click();
  await page.getByTestId('es-provider-opt-hsk').click();
  await page.getByTestId('es-level').click();
  await page.getByTestId('es-level-opt-HSK4').click();
  await page.getByTestId('es-city').fill('Yaoundé');
  await page.getByTestId('es-exam-date').fill('2027-06-12');
  await page.getByTestId('es-save').click();
  await expect(page.getByTestId('admin-screen')).toBeVisible();
  const [s] = await adminRest(`official_exam_sessions?provider=eq.hsk&manual=eq.true&status=eq.published&select=language,level,level_key`);
  expect(s).toEqual({ language: 'zh', level: null, level_key: 'HSK4' });

  await page.goto('/exams');
  await page.getByTestId('official-exam-filters-toggle').click();
  await page.getByTestId('flt-lang-zh').click();
  await expect(page.getByText('HSK HSK4 · Yaoundé')).toBeVisible();
});
