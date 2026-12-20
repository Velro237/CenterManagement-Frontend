import { expect, test, type Page } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId, TINY_PNG } from './helpers';

/** Pilot go-live: the platform creates a centre, the owner gets a login e-mail and uploads the centre logo. */
const CENTRE_B = seedId('centre:B');
const NEW_CENTRE = 'Centre Pilote E2E';
const MAIL = process.env.E2E_MAIL_URL || 'http://127.0.0.1:54324';

async function mailLink(page: Page, email: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    if (list.messages?.length) {
      const m = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json();
      return (String(m.HTML).match(/href="([^"]+)"/)?.[1] ?? '').replace(/&amp;/g, '&');
    }
    await page.waitForTimeout(500);
  }
  return '';
}

test.beforeAll(async () => {
  const old = await adminRest(`centres?name=eq.${encodeURIComponent(NEW_CENTRE)}&deleted_at=is.null&select=id`);
  for (const c of old) await adminRest(`centres?id=eq.${c.id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
});

test.afterAll(async () => {
  await adminRest(`centres?id=eq.${CENTRE_B}`, { method: 'PATCH', body: { logo_path: null } });
});

test('super admin creates a pilot centre; the new owner gets the login e-mail, sets a password and lands on the dashboard', async ({ page }) => {
  const email = `e2e.pilote.${Date.now()}@test.cm`;
  await loginEmail(page, 'admin@demo.cm');
  await page.getByTestId('tab-admin').click();
  await page.getByTestId('platform-new-centre').click();
  await page.getByTestId('centre-name').fill(NEW_CENTRE);
  await page.getByTestId('centre-city').fill('Yaoundé');
  await page.getByTestId('owner-name').fill('Propriétaire Pilote');
  await page.getByTestId('owner-email').fill(email);
  await page.getByTestId('centre-save').click();
  await expect(page.getByTestId('centre-admin-screen')).toBeVisible();
  await expect(page.getByTestId('owner-link-info')).toContainText(email);
  await page.goto('/home');
  await logout(page);

  const link = await mailLink(page, email);
  expect(link).toContain('redirect_to=');
  await page.goto(link);
  await page.getByTestId('new-password').fill('Demo1234!');
  await page.getByTestId('new-password-2').fill('Demo1234!');
  await page.getByTestId('set-password-save').click();
  await expect(page.getByTestId('set-password-done')).toBeVisible();
  await page.getByTestId('set-password-continue').click();
  await expect(page.getByTestId('owner-dashboard')).toBeVisible();
});

test('owner uploads the centre logo for certificates', async ({ page }) => {
  await adminRest(`centres?id=eq.${CENTRE_B}`, { method: 'PATCH', body: { logo_path: null } });
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto('/certificates/template');
  await expect(page.getByTestId('tpl-logo-state')).toContainText('–');
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('tpl-upload-logo').click();
  await (await chooser).setFiles({ name: 'logo.png', mimeType: 'image/png', buffer: TINY_PNG });
  await expect(page.getByTestId('tpl-logo-state')).toContainText('✓');
  const [c] = await adminRest(`centres?id=eq.${CENTRE_B}&select=logo_path`);
  expect(c.logo_path).toMatch(new RegExp(`^${CENTRE_B}/logo/`));
});
