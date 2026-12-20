import { expect, test, type Page } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

/**
 * Pilot without e-mail: the front desk / owner creates the login with a start password, the person signs in with
 * phone number + start password and must choose their own password first.
 */
const CENTRE_A = seedId('centre:A');

async function signIn(page: Page, login: string, password: string) {
  await page.goto('/login');
  await page.getByTestId('login-email').fill(login);
  await page.getByTestId('login-password').fill(password);
  await page.getByTestId('login-submit').click();
}

async function chooseOwnPassword(page: Page, pw: string) {
  await expect(page.getByTestId('set-password-first')).toBeVisible();
  await page.getByTestId('new-password').fill(pw);
  await page.getByTestId('new-password-2').fill(pw);
  await page.getByTestId('set-password-save').click();
  await page.getByTestId('set-password-continue').click();
  await expect(page.getByTestId('tab-home')).toBeVisible();
}

test('front desk gives a student a start password; the student signs in by phone and must choose a password', async ({ page }) => {
  const phone = `+2376${String(Date.now()).slice(-8)}`;
  const [p] = await adminRest('profiles', { method: 'POST', body: { full_name: 'Élève Startpasswort', phone }, prefer: 'return=representation' });
  await adminRest('memberships', { method: 'POST', body: { profile_id: p.id, centre_id: CENTRE_A, role: 'student' } });

  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/student/${p.id}`);
  await page.getByTestId('student-access').click();
  await expect(page.getByTestId('access-dialog')).toBeVisible();
  await expect(page.getByTestId('access-login')).toHaveText(phone);
  const pw = (await page.getByTestId('access-password').textContent())!.trim();
  expect(pw).toMatch(/^[A-Za-z]{4}-\d{4}$/);
  await page.getByTestId('access-close').click();
  // the button now offers a reset
  await expect(page.getByTestId('student-access')).toContainText(/Nouveau|New|Neues/);
  await page.goto('/home');
  await logout(page);

  // sign-in with the local number (without +237) and the start password: the own password comes first
  await signIn(page, phone.slice(4), pw);
  await chooseOwnPassword(page, 'MeinPasswort1');
  await logout(page);
  // the start password no longer works, the own one does
  await signIn(page, phone, pw);
  await expect(page.getByText(/Ungültig|invalid|Identifiants/i).first()).toBeVisible();
  await signIn(page, phone, 'MeinPasswort1');
  await expect(page.getByTestId('tab-home')).toBeVisible();
  await expect(page.getByTestId('set-password-first')).toHaveCount(0);
});

test('owner invites a teacher without e-mail and resets the login later', async ({ page }) => {
  const phone = `+2376${String(Date.now() + 7).slice(-8)}`;
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/staff-new');
  await page.getByTestId('invite-name').fill('Prof. Startpasswort');
  await page.getByTestId('invite-phone').fill(phone.slice(4));
  await page.getByTestId('invite-role-teacher').click();
  await page.getByTestId('invite-save').click();
  await expect(page.getByTestId('staff-new-done')).toBeVisible();
  const [prof] = await adminRest(`profiles?phone=eq.${encodeURIComponent(phone)}&select=id`);
  const [m] = await adminRest(`memberships?profile_id=eq.${prof.id}&role=eq.teacher&select=id`);
  await page.goto(`/staff-member/${m.id}`);
  const access = page.getByTestId(`staff-access-${m.id}`);
  await access.click();
  await expect(page.getByTestId('access-login')).toHaveText(phone);
  const pw1 = (await page.getByTestId('access-password').textContent())!.trim();
  await page.getByTestId('access-close').click();
  // reset asks first, then gives a different password
  await access.click();
  await page.getByTestId('access-reset-confirm').click();
  const pw2 = (await page.getByTestId('access-password').textContent())!.trim();
  expect(pw2).not.toBe(pw1);
  await page.getByTestId('access-close').click();
  await page.goto('/home');
  await logout(page);

  await signIn(page, phone, pw2);
  await chooseOwnPassword(page, 'LehrerPasswort1');
  await expect(page.getByTestId('teacher-home')).toBeVisible();
});
