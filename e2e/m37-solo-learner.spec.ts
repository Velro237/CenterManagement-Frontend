import { expect, test } from '@playwright/test';

import { loginEmail, logout } from './helpers';

/** Learning without a language centre: sign-up with language, level, goal, certificates; only that level is shown. */
test.describe('learner without a centre', () => {
  test('signs up, sees only the own language and level, can change it', async ({ page }) => {
    const mail = `solo.${Date.now()}@example.com`;
    await page.goto('/login');
    await page.getByTestId('login-register').click();
    await expect(page.getByTestId('register-screen')).toBeVisible();
    await page.getByTestId('register-email').fill(mail);
    await page.getByTestId('register-password').fill('Lernen2026!');
    await page.getByTestId('register-password2').fill('Lernen2026!');
    await page.getByTestId('learner-name').fill('Solo Testlernende');
    await page.getByTestId('learner-phone').fill(`69${String(Date.now()).slice(-7)}`);
    await page.getByTestId('learner-lang-de').click();
    await page.getByTestId('learner-level-B2').click();
    await page.getByTestId('learner-goal-studies').click();
    await page.getByTestId('learner-goal-note').fill('Master in Leipzig');
    await page.getByTestId('learner-certs-yes').click();
    await page.getByTestId('learner-cert-0-level-B1').click();
    await page.getByTestId('learner-cert-0-provider-goethe').click();
    await page.getByTestId('learner-cert-0-year').fill('2025');
    await page.getByTestId('learner-submit').click();

    await expect(page.getByTestId('learner-home')).toBeVisible();
    await expect(page.getByTestId('home-name')).toContainText('Solo Testlernende');
    await expect(page.getByTestId('learner-profile-level')).toContainText('B2');
    await expect(page.getByTestId('learner-profile-certs')).toContainText('Goethe-Institut B1 2025');
    await expect(page.getByTestId('learner-pass-card')).toBeVisible();
    // no centre things: no finance, no class, no documents
    await expect(page.getByTestId('stat-balance')).toHaveCount(0);
    await expect(page.getByTestId('tab-finance')).toHaveCount(0);

    // learning area: only B2, no other level chips
    await page.getByTestId('tab-learn').click();
    await expect(page.getByTestId('learn-level-B2')).toBeVisible();
    await expect(page.getByTestId('learn-level-A1')).toHaveCount(0);
    await expect(page.getByTestId('learn-level-C1')).toHaveCount(0);
    await expect(page.getByTestId('learn-screen').getByTestId('pass-buy')).toBeVisible();

    // change level later from "more"
    await page.getByTestId('tab-more').click();
    await expect(page.getByTestId('more-documents')).toHaveCount(0);
    await page.getByTestId('more-learner-profile').click();
    await expect(page.getByTestId('onboarding-screen')).toBeVisible();
    await page.getByTestId('learner-level-C1').click();
    await page.getByTestId('learner-submit').click();
    await expect(page.getByTestId('more-screen')).toBeVisible();
    await page.getByTestId('tab-home').click();
    await expect(page.getByTestId('learner-profile-level')).toContainText('C1');
    await page.getByTestId('tab-learn').click();
    await expect(page.getByTestId('learn-level-C1')).toBeVisible();
    await expect(page.getByTestId('learn-level-B2')).toHaveCount(0);
    await logout(page);
  });

  test('seeded online learner sees the own profile', async ({ page }) => {
    await loginEmail(page, 'learner@demo.cm');
    await expect(page.getByTestId('learner-home')).toBeVisible();
    await expect(page.getByTestId('learner-profile-goal')).toContainText('Études');
    await expect(page.getByTestId('learner-profile-level')).toContainText('B2');
    await logout(page);
  });
});
