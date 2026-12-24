import { expect, test } from '@playwright/test';

import { adminRest, confirmKnown, loginEmail, logout, seedId } from './helpers';

const CENTRE1 = seedId('centre:1');
const CENTRE3 = seedId('centre:3');
const NEW_CENTRE = 'Centre E2E Bafoussam';

test.beforeAll(async () => {
  // re-runnable: archive centres and staff created by earlier runs, reactivate centre 3
  const old = await adminRest(`centres?name=eq.${encodeURIComponent(NEW_CENTRE)}&deleted_at=is.null&select=id`);
  for (const c of old) await adminRest(`centres?id=eq.${c.id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  await adminRest(`centres?id=eq.${CENTRE3}`, { method: 'PATCH', body: { status: 'active', status_reason: null } });
  const invited = await adminRest(`profiles?phone=eq.%2B237690777888&select=id`);
  for (const p of invited) await adminRest(`memberships?profile_id=eq.${p.id}&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
});

test('super admin sees platform KPIs, creates a centre and sets commission', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await expect(page.getByTestId('platform-commission')).toBeVisible();
  await page.getByTestId('tab-admin').click();
  await expect(page.getByTestId(`centre-${CENTRE1}`)).toBeVisible();
  await page.getByTestId('platform-new-centre').click();
  await page.getByTestId('centre-name').fill(NEW_CENTRE);
  await page.getByTestId('centre-city').fill('Bafoussam');
  await page.getByTestId('owner-name').fill('Owner E2E');
  await page.getByTestId('owner-email').fill('owner.e2e@demo.cm');
  await page.getByTestId('centre-save').click();
  await confirmKnown(page);
  await expect(page.getByTestId('centre-admin-screen')).toBeVisible();
  await expect(page.getByText('Owner E2E')).toBeVisible();

  await page.getByTestId('centre-tab-plan').click();
  await page.getByTestId('centre-share').fill('700');
  await page.getByTestId('max-students').fill('150');
  await page.getByTestId('save-commission').click();
  await expect
    .poll(async () => (await adminRest(`centres?name=eq.${encodeURIComponent(NEW_CENTRE)}&deleted_at=is.null&select=commission_settings,limits`))[0])
    .toMatchObject({ commission_settings: { centre_share: 700 }, limits: { max_students: 150 } });

  await page.getByTestId('centre-tab-support').click();
  await page.getByTestId('support-reason').fill('Test E2E support');
  await page.getByTestId('open-support').click();
  await expect(page.getByTestId('detail-students')).toBeVisible();
});

test('a suspended centre locks its owner out until reactivated', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.goto(`/platform/centre/${CENTRE3}`);
  await page.getByTestId('suspend-reason').fill('Abonnement impayé');
  await page.getByTestId('suspend-centre').click();
  await expect(page.getByTestId('reactivate-centre')).toBeVisible();
  await page.goto('/more');
  await logout(page);

  await page.goto('/login');
  await page.getByTestId('login-email').fill('owner3@demo.cm');
  await page.getByTestId('login-password').fill('Demo1234!');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('centre-locked')).toContainText('Abonnement impayé');

  await adminRest(`centres?id=eq.${CENTRE3}`, { method: 'PATCH', body: { status: 'active', status_reason: null } });
});

test('owner invites a teacher, suspends and removes them', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-staff').click();
  await page.getByTestId('staff-add').click();
  await page.getByTestId('invite-name').fill('Prof. E2E');
  await page.getByTestId('invite-phone').fill('690777888');
  await page.getByTestId('invite-save').click();
  await expect(page.getByTestId('staff-new-done')).toBeVisible();
  const [m] = await adminRest(`memberships?select=id,status,profile:profiles!inner(phone)&profile.phone=eq.%2B237690777888&centre_id=eq.${CENTRE1}&deleted_at=is.null`);
  await page.goto('/staff');
  await page.getByTestId(`staff-${m.id}`).click();
  await expect(page.getByTestId('staff-name')).toHaveText('Prof. E2E');
  await page.getByTestId(`staff-toggle-${m.id}`).click();
  await page.getByTestId(`staff-toggle-confirm-${m.id}`).click();
  await expect.poll(async () => (await adminRest(`memberships?id=eq.${m.id}&select=status`))[0].status).toBe('suspended');
  await page.getByTestId(`staff-remove-${m.id}`).click();
  await page.getByTestId(`staff-remove-confirm-${m.id}`).click();
  await expect(page.getByTestId('staff-screen')).toBeVisible();
  await expect(page.getByTestId(`staff-${m.id}`)).toHaveCount(0);
});
