import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const now = () => new Date().toISOString();
const stamp = String(Date.now()).slice(-7);
const CENTRE = 'E2E Akademie Nord';
const ORG = 'E2E Gruppe Nord';

test.describe.configure({ mode: 'serial' });

test.afterAll(async () => {
  // re-runnable: everything of this run is archived
  await adminRest('centres?name=like.E2E*&deleted_at=is.null', { method: 'PATCH', body: { organisation_id: null, deleted_at: now() } });
  await adminRest(`organisations?name=eq.${encodeURIComponent(ORG)}&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: now() } });
  const team = await adminRest('memberships?role=eq.platform_staff&deleted_at=is.null&select=id');
  for (const m of team) await adminRest(`memberships?id=eq.${m.id}`, { method: 'PATCH', body: { deleted_at: now() } });
});

test('onboarding with head office and a branch in another city; the centre list shows both at once', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.getByTestId('tab-admin').click();
  await expect(page.getByTestId('centres-filter-count')).toBeVisible();
  await page.getByTestId('platform-new-centre').click();
  await page.getByTestId('centre-name').fill(CENTRE);
  await page.getByTestId('centre-city').fill('Douala');
  await page.getByTestId('centre-tax_no').fill('M012345');
  await page.getByTestId('owner-name').fill('Chefin Nord');
  await page.getByTestId('owner-phone').fill(`+49170${stamp}`);
  await page.getByTestId('network-new').click();
  await page.getByTestId('network-name').fill(ORG);
  await page.getByTestId('branch-add').click();
  await page.getByTestId('branch-name-0').fill('E2E Akademie Nord Limbe');
  await page.getByTestId('branch-city-0').fill('Limbe');
  await page.getByTestId('branch-manager-0-name').fill('Filialleiter Limbe');
  await page.getByTestId('branch-manager-0-phone').fill(`67${stamp}`);
  await page.getByTestId('centre-save').click();
  await expect(page.getByTestId('responsibles')).toContainText('Chefin Nord');
  await expect(page.getByTestId('responsibles')).toContainText(`+49170${stamp}`);
  // the list in the tab underneath is up to date when the screen comes back
  await page.getByTestId('side-admin').click();
  await page.getByTestId('centre-search').fill('E2E Akademie');
  await expect(page.getByTestId('platform-screen')).toContainText('E2E Akademie Nord Limbe');
});

test('a responsible person is corrected and exactly this one is replaced; the admin stays signed in', async ({ page }) => {
  const [c] = await adminRest(`centres?name=eq.${encodeURIComponent(CENTRE)}&deleted_at=is.null&select=id`);
  const [m] = await adminRest(`memberships?centre_id=eq.${c.id}&role=eq.owner&deleted_at=is.null&select=id`);
  await loginEmail(page, 'admin@demo.cm');
  await page.goto(`/platform/centre/${c.id}?tab=people`);
  await page.getByTestId(`resp-edit-${m.id}`).click();
  await page.getByTestId('edit-person-name').fill('Chefin Nord Neu');
  await page.getByTestId('edit-person-save').click();
  await expect(page.getByTestId(`resp-${m.id}`)).toContainText('Chefin Nord Neu');

  await page.getByTestId(`resp-replace-${m.id}`).click();
  await page.getByTestId('new-owner-name').fill('Owner Drei');
  await page.getByTestId('new-owner-email').fill('owner3@demo.cm');
  await page.getByTestId('add-owner').click();
  // a known contact is shown first; nothing is saved without a yes
  await expect(page.getByTestId('known-person')).toBeVisible();
  await page.getByTestId('known-person-no').click();
  expect((await adminRest(`memberships?id=eq.${m.id}&deleted_at=is.null&select=id`)).length).toBe(1);
  await page.getByTestId('add-owner').click();
  await page.getByTestId('known-person-yes').click();
  await expect(page.getByTestId(`resp-${m.id}`)).toHaveCount(0);
  await expect(page.getByTestId('owner-link-info')).toContainText('Owner Drei');
  await page.reload();
  await expect(page.getByTestId('centre-admin-screen')).toBeVisible();
});

test('a support colleague signs in with a start password and sees only the support areas', async ({ page, browser }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.getByTestId('tab-team').click();
  await page.getByTestId('team-add').click();
  await page.getByTestId('team-new-name').fill('Support Eins');
  await page.getByTestId('team-new-email').fill(`support.${stamp}@test.cm`);
  await page.getByTestId('team-save').click();
  await expect(page.getByTestId('platform-team')).toContainText('Support Eins');
  const [m] = await adminRest('memberships?role=eq.platform_staff&deleted_at=is.null&select=id');
  await page.getByTestId(`team-access-${m.id}`).click();
  const password = (await page.getByTestId('access-password').textContent())!;

  const staff = await (await browser.newContext({ locale: 'fr-FR' })).newPage();
  await staff.goto('/login');
  await staff.getByTestId('login-email').fill(`support.${stamp}@test.cm`);
  await staff.getByTestId('login-password').fill(password);
  await staff.getByTestId('login-submit').click();
  await staff.getByTestId('new-password').fill('Demo1234!');
  await staff.getByTestId('new-password-2').fill('Demo1234!');
  await staff.getByTestId('set-password-save').click();
  await staff.getByTestId('set-password-continue').click();
  await expect(staff.getByTestId('tab-support')).toBeVisible();
  for (const area of ['users', 'plans', 'team', 'books', 'orgs']) await expect(staff.getByTestId(`tab-${area}`)).toHaveCount(0);
  await staff.getByTestId('tab-admin').click();
  await expect(staff.getByTestId(`centre-${seedId('centre:1')}`)).toBeVisible();
  await expect(staff.getByTestId('platform-new-centre')).toHaveCount(0);
  await staff.context().close();
});

test('the desk asks the support, the platform answers, the note stays internal', async ({ page, browser }) => {
  const subject = `E2E Drucker ${stamp}`;
  await loginEmail(page, 'frontdesk1@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-support').click();
  await page.getByTestId('support-new').click();
  await page.getByTestId('support-subject').fill(subject);
  await page.getByTestId('support-body').fill('Die Quittung druckt nicht.');
  await page.getByTestId('support-send').click();
  await expect(page.getByTestId('ticket-message')).toHaveCount(1);

  const admin = await (await browser.newContext({ locale: 'fr-FR' })).newPage();
  await loginEmail(admin, 'admin@demo.cm');
  await admin.getByTestId('tab-support').click();
  await admin.getByText(subject, { exact: false }).click();
  await admin.getByTestId('ticket-reply').fill('nur intern');
  await admin.getByTestId('ticket-internal-toggle').click();
  await admin.getByTestId('ticket-send').click();
  await expect(admin.getByTestId('ticket-internal')).toBeVisible();
  await admin.getByTestId('ticket-reply').fill('Bitte den Browser neu starten.');
  await admin.getByTestId('ticket-send').click();
  await expect(admin.getByTestId('ticket-message')).toHaveCount(2);
  await admin.context().close();

  await page.reload();
  await expect(page.getByTestId('ticket-screen')).toContainText('Bitte den Browser neu starten.');
  await expect(page.getByTestId('ticket-screen')).not.toContainText('nur intern');
});

test('the student form says at once that the plan is full', async ({ page }) => {
  const C2 = seedId('centre:2');
  const [before] = await adminRest(`centres?id=eq.${C2}&select=limits`);
  await adminRest(`centres?id=eq.${C2}`, { method: 'PATCH', body: { limits: { ...before.limits, max_students: 1 } } });
  try {
    await loginEmail(page, 'frontdesk2@demo.cm');
    await page.goto('/student/new');
    await expect(page.getByTestId('limit-notice-max_students-full')).toBeVisible();
  } finally {
    await adminRest(`centres?id=eq.${C2}`, { method: 'PATCH', body: { limits: before.limits } });
  }
});
