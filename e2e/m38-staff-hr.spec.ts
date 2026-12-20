import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, TINY_PNG } from './helpers';

// Staff area: add staff with role, working time and salary; staff file; contract from the standard template; profile pictures.

test('owner adds a part-time secretary with a salary, opens the file and generates a signed contract', async ({ page }) => {
  const phone = `+2376${String(Date.now()).slice(-8)}`;
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/staff');
  await page.getByTestId('staff-add').click();
  await page.getByTestId('invite-role-front_desk').click();
  await page.getByTestId('invite-name').fill('Secrétaire E2E');
  await page.getByTestId('invite-phone').fill(phone.slice(4));
  await page.getByTestId('emp-job-title').fill('Secrétaire');
  await page.getByTestId('emp-start').fill('01-12-2026');
  await page.getByTestId('emp-work-part_time').click();
  await page.getByTestId('emp-hours').fill('20');
  await page.getByTestId('emp-salary').fill('60000');
  await page.getByTestId('invite-save').click();
  await expect(page.getByTestId('staff-new-done')).toBeVisible();
  const access = page.getByTestId('access-close');
  if (await access.isVisible()) await access.click();

  const [prof] = await adminRest(`profiles?phone=eq.${encodeURIComponent(phone)}&select=id`);
  const [emp] = await adminRest(`staff_employment?profile_id=eq.${prof.id}&select=monthly_salary,work_time,weekly_hours,start_date,membership_id`);
  expect(emp).toMatchObject({ monthly_salary: 60000, work_time: 'part_time', start_date: '2026-12-01' });

  // the list shows the salary, the file shows employment and the empty contract list
  await page.goto('/staff');
  await expect(page.getByTestId(`staff-${emp.membership_id}`)).toContainText('60 000 FCFA');
  await page.getByTestId(`staff-${emp.membership_id}`).click();
  await expect(page.getByTestId('staff-salary')).toContainText('60 000 FCFA');
  await expect(page.getByTestId('staff-work-time')).toContainText('Temps partiel');
  await expect(page.getByTestId('staff-start-date')).toHaveText('01-12-2026');

  // raise the salary
  await page.getByTestId('emp-edit').click();
  await page.getByTestId('emp-salary').fill('65000');
  await page.getByTestId('emp-save').click();
  await expect(page.getByTestId('staff-salary')).toContainText('65 000 FCFA');

  // contract from the standard template, edited, saved, signed
  await page.getByTestId('staff-contract-new').click();
  await expect(page.getByTestId('contract-body')).toHaveValue(/Secrétaire E2E/);
  await expect(page.getByTestId('contract-body')).toHaveValue(/65 000 FCFA brut par mois/);
  await page.getByTestId('contract-body').fill('CONTRAT DE TRAVAIL\n\nTexte adapté pour Secrétaire E2E, 65 000 FCFA par mois.');
  await page.getByTestId('contract-save').click();
  await expect(page.getByTestId('contract-msg')).toBeVisible();
  await expect(page.getByTestId('contract-pdf')).toBeVisible();
  await page.getByTestId('contract-sign').click();
  await page.getByTestId('contract-sign-confirm').click();
  await expect(page.getByTestId('contract-body')).not.toBeEditable();
  const [k] = await adminRest(`staff_contracts?membership_id=eq.${emp.membership_id}&select=status,body`);
  expect(k.status).toBe('signed');
  expect(k.body).toContain('Texte adapté');
  await page.goto('/home');
  await logout(page);
});

test('owner edits the contract template; everyone can set a profile picture', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/staff-contract-template');
  await expect(page.getByTestId('tpl-body')).toHaveValue(/CONTRAT DE TRAVAIL/);
  await page.getByTestId('tpl-title').fill('Contrat maison E2E');
  await page.getByTestId('tpl-save').click();
  await expect(page.getByTestId('tpl-msg')).toBeVisible();
  await page.getByTestId('tpl-reset').click();
  await page.getByTestId('tpl-reset-confirm').click();
  await expect(page.getByTestId('tpl-title')).toHaveValue('Contrat de travail');
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'student.a@demo.cm');
  await page.goto('/profile');
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('profile-avatar-change').click();
  await (await chooser).setFiles({ name: 'me.png', mimeType: 'image/png', buffer: TINY_PNG });
  await expect(page.getByTestId('profile-avatar-image')).toBeVisible();
  await expect(page.getByTestId('profile-avatar-remove')).toBeVisible();
  await page.getByTestId('profile-avatar-remove').click();
  await expect(page.getByTestId('profile-avatar-remove')).toHaveCount(0);
});
