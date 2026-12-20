import { expect, test } from '@playwright/test';

import { DEMO_PASSWORD, loginEmail } from './helpers';

// Navigation for everyone: Staff in the side bar (owner), avatar menu (profile, language, sign out), own profile.

test('owner: Staff in the side bar, avatar menu and sign out at the bottom of the side bar', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-staff').click();
  await expect(page.getByTestId('staff-screen')).toBeVisible();

  // fresh page: screens of earlier tabs stay mounted with their own header
  await page.goto('/home');
  await expect(page.getByTestId('owner-staff')).toBeVisible();
  await page.getByTestId('account-menu').click();
  await page.getByTestId('account-profile').click();
  await expect(page.getByTestId('profile-screen')).toBeVisible();
  await expect(page.getByText('owner1@demo.cm')).toBeVisible();

  await page.goto('/home');
  await page.getByTestId('sidebar-sign-out').click();
  await expect(page.getByTestId('login-submit')).toBeVisible();
});

test('profile: own name saved and kept after reload', async ({ page }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.getByTestId('sidebar-profile').click();
  const name = page.getByTestId('profile-name');
  const original = await name.inputValue();
  await name.fill(`${original} E2E`);
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-saved')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('profile-name')).toHaveValue(`${original} E2E`);
  await page.getByTestId('profile-name').fill(original);
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-saved')).toBeVisible();
});

test('profile: password change needs the current password', async ({ page }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto('/profile');
  await page.getByTestId('profile-current-password').fill('falsch-falsch');
  await page.getByTestId('profile-new-password').fill('NeuesPass123!');
  await page.getByTestId('profile-new-password-2').fill('NeuesPass123!');
  await page.getByTestId('profile-password-save').click();
  await expect(page.getByTestId('profile-password-error')).toBeVisible();
  // change and change back
  await page.getByTestId('profile-current-password').fill(DEMO_PASSWORD);
  await page.getByTestId('profile-password-save').click();
  await expect(page.getByTestId('profile-password-done')).toBeVisible();
  await page.getByTestId('profile-current-password').fill('NeuesPass123!');
  await page.getByTestId('profile-new-password').fill(DEMO_PASSWORD);
  await page.getByTestId('profile-new-password-2').fill(DEMO_PASSWORD);
  await page.getByTestId('profile-password-save').click();
  await expect(page.getByTestId('profile-password-done')).toBeVisible();
});

test('PC: sub-pages keep the side bar and the avatar menu', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-settings').click();
  await expect(page.getByTestId('side-nav')).toBeVisible();
  // the tab screens stay mounted underneath: look inside the side bar and the top screen's header
  await expect(page.getByTestId('side-nav').getByTestId('sidebar-sign-out')).toBeVisible();
  await expect(page.getByTestId('account-menu').last()).toBeVisible();
  // a side-bar entry goes back to the tabs, without a second copy of them
  await page.getByTestId('side-students').click();
  await expect(page.getByTestId('side-nav')).toHaveCount(0);
  await expect(page.getByTestId('tab-home')).toHaveCount(1);
  // opened directly (reload): side bar too, and its entries work
  await page.goto('/settings');
  await expect(page.getByTestId('side-nav')).toBeVisible();
  await page.getByTestId('side-staff').click();
  await expect(page.getByTestId('staff-screen')).toBeVisible();
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('student: avatar menu signs out; owner: Staff under More with a back arrow', async ({ page }) => {
    await loginEmail(page, 'owner1@demo.cm');
    await expect(page.getByTestId('tab-staff')).toHaveCount(0);
    await page.goto('/settings');
    await expect(page.getByTestId('settings-preview')).toBeVisible();
    await expect(page.getByTestId('side-nav')).toHaveCount(0);
    await page.goto('/home');
    await page.getByTestId('tab-more').click();
    await page.getByTestId('more-staff').click();
    await expect(page.getByTestId('staff-screen')).toBeVisible();
    await page.getByTestId('tab-back').click();
    await expect(page.getByTestId('more-screen')).toBeVisible();
    await page.goto('/home');
    await page.getByTestId('account-menu').click();
    await page.getByTestId('account-sign-out').click();
    await expect(page.getByTestId('login-submit')).toBeVisible();
  });
});
