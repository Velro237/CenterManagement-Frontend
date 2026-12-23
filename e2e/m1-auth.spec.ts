import { expect, test } from '@playwright/test';

import { loginEmail } from './helpers';

const roles: [string, string[], string[]][] = [
  ['owner1@demo.cm', ['students', 'finance', 'classes', 'exams'], ['grading', 'learn', 'admin']],
  ['frontdesk1@demo.cm', ['students', 'finance', 'classes'], ['grading', 'learn', 'admin']],
  ['teacher1a@demo.cm', ['classes', 'grading', 'exams'], ['students', 'finance', 'learn']],
  ['student1@demo.cm', ['learn', 'exams'], ['students', 'finance', 'grading']],
  ['admin@demo.cm', ['admin', 'exams', 'team', 'plans', 'support'], ['students', 'finance', 'learn']],
];

for (const [email, visible, hidden] of roles) {
  test(`login as ${email} shows only role tabs`, async ({ page }) => {
    await loginEmail(page, email);
    for (const tab of visible) await expect(page.getByTestId(`tab-${tab}`)).toBeVisible();
    for (const tab of hidden) await expect(page.getByTestId(`tab-${tab}`)).toHaveCount(0);
  });
}

test('wrong password shows an error', async ({ page }) => {
  await page.goto('/login');
  await page.getByTestId('login-email').fill('owner1@demo.cm');
  await page.getByTestId('login-password').fill('wrong');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('login-error')).toBeVisible();
});

test('phone OTP login (test number) works', async ({ page }) => {
  await page.goto('/login');
  await page.getByText('Téléphone', { exact: true }).click();
  await page.getByTestId('login-phone').fill('690000003');
  await page.getByTestId('login-send-code').click();
  await page.getByTestId('login-code').fill('123456');
  await page.getByTestId('login-verify').click();
  await expect(page.getByTestId('tab-learn')).toBeVisible();
});
