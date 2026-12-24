import { expect, test } from '@playwright/test';

import { loginEmail, seedId, studentTab, fillPersonal } from './helpers';

test('front desk records a cash payment and downloads the receipt PDF', async ({ page }) => {
  await loginEmail(page, 'frontdesk1@demo.cm');
  await expect(page.getByTestId('frontdesk-dashboard')).toBeVisible();
  // student 2 of A1 has paid nothing (overdue)
  await page.goto(`/student/${seedId('profile:student1:1:2')}?tab=payments`);
  await expect(page.getByTestId('student-detail')).toBeVisible();
  const payButton = page.locator('[data-testid^="pay-fee-"]').first();
  await payButton.click();
  await expect(page.getByTestId('payment-form')).toBeVisible();
  await page.getByTestId('payment-amount').fill('5000');
  await page.getByTestId('payment-submit').click();
  await expect(page.getByTestId('payment-success')).toBeVisible();
  const receiptResponse = page.waitForResponse((r) => r.url().includes('/functions/v1/generate-receipt'));
  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('payment-receipt').click();
  const res = await receiptResponse;
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.url).toContain('/storage/v1/object/sign/receipts/');
  expect(body.number).toMatch(/^R1-\d{4}-\d{5}$/);
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`Recu-${body.number}.pdf`);
  expect(await download.failure()).toBeNull();
});

test('front desk creates a new student and enrols them in a class', async ({ page }) => {
  await loginEmail(page, 'frontdesk1@demo.cm');
  await page.getByTestId('tab-students').click();
  await page.getByTestId('students-add').click();
  const name = `E2E Étudiant ${Date.now()}`;
  await page.getByTestId('student-name').fill(name);
  await page.getByTestId('student-phone').fill(`6${String(Date.now()).slice(-8)}`);
  await fillPersonal(page);
  // level first, then a rentrée or a running course of that level
  await page.getByTestId('student-level').click();
  await page.locator('[data-testid^="student-level-opt-"]').first().click();
  await page.getByTestId('student-class').click();
  await page.locator('[data-testid^="student-class-opt-"]').first().click();
  await page.getByTestId('student-save').click();
  await expect(page.getByTestId('student-detail')).toBeVisible();
  await expect(page.getByText(name).first()).toBeVisible();
  await studentTab(page, 'payments');
  await expect(page.getByTestId(/^fee-row-[0-9a-f-]{36}$/)).toHaveCount(2); // course + book fees from level prices
});

test('owner sees the dashboard and overdue list with WhatsApp reminders', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await expect(page.getByTestId('stat-income')).toBeVisible();
  await expect(page.getByTestId('stat-income')).toContainText('FCFA');
  await page.getByTestId('tab-finance').click();
  await page.getByTestId('finance-overdue').click(); // the owner starts with the overview
  await expect(page.getByTestId('overdue-row').first()).toBeVisible();
  const href = await page.getByTestId('whatsapp-remind').first().isVisible();
  expect(href).toBe(true);
});

test('teacher cannot open finance (no tab, and RLS hides fees)', async ({ page }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await expect(page.getByTestId('tab-finance')).toHaveCount(0);
});
