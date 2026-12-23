import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const C3 = seedId('centre:3');

test.afterAll(async () => {
  // re-runnable: centre 3 independent again, right off, E2E branches and network removed
  const [c] = await adminRest(`centres?id=eq.${C3}&select=organisation_id`);
  await adminRest(`branch_rights?centre_id=eq.${C3}`, { method: 'DELETE' });
  await adminRest(`centres?name=like.E2E*&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  await adminRest(`centres?id=eq.${C3}`, { method: 'PATCH', body: { organisation_id: null } });
  if (c?.organisation_id) await adminRest(`organisations?id=eq.${c.organisation_id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
});

test('platform switches branch opening on, the owner opens a branch and sees both', async ({ page, browser }) => {
  await loginEmail(page, 'owner3@demo.cm');
  await expect(page.getByTestId('owner-dashboard')).toBeVisible();
  await expect(page.getByTestId('new-branch')).toHaveCount(0);

  // the super admin works in an own browser session
  const admin = await (await browser.newContext()).newPage();
  await loginEmail(admin, 'admin@demo.cm');
  await admin.goto(`/platform/centre/${C3}?tab=plan`);
  await admin.getByTestId('platform-branch-right-switch').click();
  await expect.poll(async () => (await adminRest(`branch_rights?centre_id=eq.${C3}&select=enabled`))[0]?.enabled).toBe(true);
  await admin.context().close();

  await page.reload();
  await expect(page.getByTestId('owner-dashboard')).toBeVisible();
  await page.getByTestId('new-branch-open').click();
  await page.getByTestId('new-branch-name').fill('E2E Filiale Garoua');
  await page.getByTestId('new-branch-city').fill('Garoua');
  await page.getByTestId('new-branch-save').click();
  await expect(page.getByTestId('org-overview')).toBeVisible();
  await expect(page.getByTestId('org-compare')).toContainText('E2E Filiale Garoua');
  await expect(page.getByTestId(`branch-${C3}`)).toBeVisible();
});
