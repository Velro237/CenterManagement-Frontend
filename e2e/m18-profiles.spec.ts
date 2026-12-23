import { expect, test } from '@playwright/test';

import type { Page } from '@playwright/test';

import { adminRest, loginEmail, logout as logoutFromTab, seedId } from './helpers';

async function logout(page: Page) {
  await page.goto('/more');
  await logoutFromTab(page);
}

// P2-2: settings with preview, setup wizard, platform module switches, wholesale materials pack

test('B: owner changes a setting with a preview and runs the setup wizard (modules only proposed)', async ({ page }) => {
  // repeatable: start from the preset value
  const [cfg] = (await adminRest(`centres?id=eq.${seedId('centre:B')}&select=config`)) as { config: Record<string, unknown> }[];
  await adminRest(`centres?id=eq.${seedId('centre:B')}`, { method: 'PATCH', body: { config: { ...cfg.config, units_per_level: 12 } } });
  await loginEmail(page, 'owner.b@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-settings').click();
  await expect(page.getByTestId('settings-screen')).toBeVisible();
  await expect(page.getByTestId('module-parents')).toContainText(/Aus|Off|Inactif/);
  await page.getByTestId('setting-units_per_level-input').fill('16');
  await page.getByTestId('settings-preview').click();
  await expect(page.getByTestId('preview-units_per_level')).toContainText('12 → 16');
  await page.getByTestId('settings-apply').click();
  await expect(page.getByTestId('settings-saved')).toBeVisible();

  await page.getByTestId('open-setup').click();
  await page.getByTestId('setup-students').fill('30');
  await page.getByTestId('setup-staff-owner_only').click();
  await page.getByTestId('setup-payment-monthly').click();
  await page.getByTestId('setup-tests-none').click();
  await page.getByTestId('setup-suggest').click();
  await expect(page.getByTestId('setup-result')).toBeVisible();
  await expect(page.getByTestId('setup-cfg-fee_scheme')).toContainText(/Monatlich|Monthly|Mensuel/);
  await page.getByTestId('setup-apply').click();
  await expect(page.getByTestId('setup-done')).toBeVisible();
  const [c] = (await adminRest(`centres?id=eq.${seedId('centre:B')}&select=modules,config`)) as { modules: Record<string, boolean>; config: Record<string, unknown> }[];
  expect(c.modules.parents ?? false).toBe(false); // owner cannot switch modules
  expect(c.config.preset).toBe('B');
});

test('platform switches homework and desk payments off for C: the UI shows no trace, then back on', async ({ page }) => {
  const centre = seedId('centre:C');
  const [before] = (await adminRest(`centres?id=eq.${centre}&select=modules`)) as { modules: Record<string, boolean> }[];
  try {
    await loginEmail(page, 'admin@demo.cm');
    await page.goto(`/platform/centre/${centre}?tab=plan`);
    await expect(page.getByTestId('platform-modules')).toBeVisible();
    // every switch saves at once
    await page.getByTestId('platform-module-homework').click();
    await expect(page.getByTestId('module-saved-homework')).toBeVisible();
    await page.getByTestId('platform-module-front_desk_payments').click();
    await expect(page.getByTestId('module-saved-front_desk_payments')).toBeVisible();
    await expect.poll(async () => ((await adminRest(`centres?id=eq.${centre}&select=modules`)) as { modules: Record<string, boolean> }[])[0].modules.homework).toBe(false);
    await logout(page);

    await loginEmail(page, 'teacher.c@demo.cm');
    await page.goto(`/class/${seedId('class:C:A1')}`);
    await expect(page.getByTestId('class-detail')).toBeVisible();
    await expect(page.getByTestId('class-tab-sessions')).toBeVisible();
    await expect(page.getByTestId('class-tab-assignments')).toHaveCount(0);
    await logout(page);

    await loginEmail(page, 'frontdesk.c@demo.cm');
    await page.getByTestId('tab-finance').click();
    await expect(page.getByTestId('finance-screen')).toBeVisible();
    await expect(page.getByTestId('open-till')).toHaveCount(0);
    await page.goto(`/student/${seedId('profile:studentC:A1:4')}`);
    await expect(page.getByTestId('no-smartphone')).toBeVisible();
    await expect(page.getByTestId('fees-collect')).toHaveCount(0);
    await expect(page.getByTestId('student-collect')).toHaveCount(0);
  } finally {
    await adminRest(`centres?id=eq.${centre}`, { method: 'PATCH', body: { modules: before.modules } });
  }
});

test('D (centre buys the materials pack): front desk allocates passes to a course, the student does not pay', async ({ page }) => {
  await adminRest(`pass_allocations?class_id=eq.${seedId('class:D:B1')}`, { method: 'DELETE' });
  await adminRest(`app_passes?centre_id=eq.${seedId('centre:D')}`, { method: 'DELETE' });
  await loginEmail(page, 'frontdesk.d@demo.cm');
  await page.goto(`/class/${seedId('class:D:B1')}`);
  await page.getByTestId('allocate-passes').click();
  await expect(page.getByTestId('allocate-result')).toContainText('15');
  await expect(page.getByTestId('allocate-result')).toContainText('30 000');
  await logout(page);

  await loginEmail(page, 'student.d@demo.cm');
  await expect(page.getByTestId('student-home')).toBeVisible();
  await expect(page.getByTestId('pass-buy')).toHaveCount(0);
  await logout(page);

  await loginEmail(page, 'admin@demo.cm');
  await page.goto(`/platform/centre/${seedId('centre:D')}?tab=plan`);
  await expect(page.getByTestId('materials-due')).toContainText('15');
});
