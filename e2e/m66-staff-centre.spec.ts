import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId, TINY_PNG } from './helpers';

// QA 2026-12-24: identities, staff data, contract type and hours, class teacher with availability, centre profile and branding, finances.

const A = seedId('centre:A');

test('a known contact with another name is not linked; the contact is corrected instead', async ({ page }) => {
  const digits = String(Date.now()).slice(-8);
  const [known] = await adminRest('profiles?email=eq.teacher.a3@demo.cm&select=id,full_name');
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/staff-new');
  await page.getByTestId('invite-role-front_desk').click();
  await page.getByTestId('invite-name').fill('Personne Differente');
  await page.getByTestId('invite-email').fill('teacher.a3@demo.cm');
  await page.getByTestId('emp-contract-fixed_term').click();
  await page.getByTestId('invite-save').click();
  await expect(page.getByTestId('emp-error')).toBeVisible(); // fixed term needs an end
  await page.getByTestId('emp-end').fill('30-06-2027');
  await page.getByTestId('emp-concrete').click();
  await page.getByTestId('win-start-0').fill('09:00');
  await page.getByTestId('invite-save').click();
  await expect(page.getByTestId('staff-match-text')).toContainText('Personne Differente');
  await expect(page.getByTestId('staff-match-text')).toContainText(known.full_name);
  await page.getByTestId('staff-change-contact').click();
  expect(await adminRest(`memberships?profile_id=eq.${known.id}&role=eq.front_desk&deleted_at=is.null&select=id`)).toHaveLength(0);

  await page.getByTestId('invite-email').fill(`p${digits}@demo.cm`);
  await page.getByTestId('invite-save').click();
  await expect(page.getByTestId('staff-new-done')).toBeVisible();
  const access = page.getByTestId('access-close');
  if (await access.isVisible()) await access.click();
  await page.getByTestId('staff-new-open').click();
  await expect(page.getByTestId('staff-contract-type')).toHaveText('Durée déterminée');
  await expect(page.getByTestId('staff-contract-end')).toHaveText('30-06-2027');
  await expect(page.getByTestId('staff-work-hours')).toContainText('09:00–12:00');

  // correct the personal data
  await page.getByTestId('personal-edit').click();
  await page.getByTestId('personal-full_name').fill('Personne Corrigee');
  await page.getByTestId('personal-phone').fill(`6${digits}`);
  await page.getByTestId('personal-date_of_birth').fill('04-05-1990');
  await page.getByTestId('personal-address').fill('Rue 12');
  await page.getByTestId('personal-save').click();
  await expect(page.getByTestId('staff-name')).toHaveText('Personne Corrigee');
  await expect(page.getByTestId('personal-value-date_of_birth')).toHaveText('04-05-1990');
  await expect(page.getByTestId('personal-value-address')).toHaveText('Rue 12');
});

test('changing the class teacher: busy people cannot be chosen, the team shows one class teacher', async ({ page }) => {
  const name = 'E2E Equipe';
  const clean = async () => {
    for (const r of await adminRest(`classes?name=eq.${encodeURIComponent(name)}&select=id`)) {
      for (const x of ['schedule_overrides', 'sessions', 'class_tutors']) await adminRest(`${x}?class_id=eq.${r.id}`, { method: 'DELETE' });
      await adminRest(`classes?id=eq.${r.id}`, { method: 'DELETE' });
    }
  };
  await clean();
  const [free] = await adminRest('profiles', { method: 'POST', prefer: 'return=representation', body: { full_name: 'Prof. E2E Libre', phone: `+2376${String(Date.now()).slice(-8)}` } });
  await adminRest('memberships', { method: 'POST', body: { profile_id: free.id, centre_id: A, role: 'teacher', status: 'active' } });
  const [a1] = await adminRest(`classes?id=eq.${seedId('class:A:A1')}&select=teacher_id,schedule`);
  const [cls] = await adminRest('classes', {
    method: 'POST', prefer: 'return=representation',
    body: { centre_id: A, level_id: seedId('level:A:A1'), name, schedule: a1.schedule, start_date: '2027-01-04', end_date: '2027-02-28', status: 'planned' },
  });
  try {
    await loginEmail(page, 'owner.a@demo.cm');
    await page.goto(`/class/${cls.id}`);
    await expect(page.getByTestId('team-no-teacher')).toBeVisible();
    await page.getByTestId('change-teacher').click();
    await page.getByTestId('new-teacher').click();
    const busy = page.getByTestId(`new-teacher-opt-${a1.teacher_id}`);
    await expect(busy).toContainText('Occupé : A1 Batch 1');
    await expect(busy).toContainText('Horaires de travail');
    await expect(busy).toHaveAttribute('aria-disabled', 'true');
    await page.getByTestId(`new-teacher-opt-${free.id}`).click();
    await page.getByTestId('change-teacher-save').click();
    await expect(page.getByTestId('class-team').locator('[data-testid^="team-main-"]')).toHaveCount(1);
  } finally {
    await clean();
    await adminRest(`memberships?profile_id=eq.${free.id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() }, prefer: 'return=minimal' });
  }
});

test('the owner edits master data and branding; the front desk only reads them', async ({ page, browser }) => {
  const [before] = await adminRest(`centres?id=eq.${A}&select=contact,details,branding,logo_path`);
  try {
    await loginEmail(page, 'owner.a@demo.cm');
    await page.goto('/more');
    await page.getByTestId('more-centre-profile').click();
    await page.getByTestId('centre-edit').click();
    await page.getByTestId('centre-address').fill('Carrefour Bastos');
    await page.getByTestId('centre-tax_no').fill('M0123');
    await page.getByTestId('centre-save').click();
    await expect(page.getByTestId('centre-value-address')).toContainText('Carrefour Bastos');
    await page.getByTestId('brand-color-B91C1C').click();
    await page.getByTestId('brand-footer').fill('Merci de votre confiance');
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-msg')).toBeVisible();
    const chooser = page.waitForEvent('filechooser');
    await page.getByTestId('centre-logo-upload').click();
    await (await chooser).setFiles({ name: 'logo.png', mimeType: 'image/png', buffer: TINY_PNG });
    await expect(page.getByTestId('centre-logo')).toBeVisible();
    const [after] = await adminRest(`centres?id=eq.${A}&select=contact,details,branding,logo_path`);
    expect(after.branding).toMatchObject({ primary_color: '#B91C1C', footer: 'Merci de votre confiance' });
    expect(after.logo_path).toMatch(/\.png$/);

    const desk = await (await browser.newContext()).newPage();
    await loginEmail(desk, 'frontdesk.a@demo.cm');
    await desk.goto('/centre-profile');
    await expect(desk.getByTestId('centre-value-address')).toContainText('Carrefour Bastos');
    await expect(desk.getByTestId('centre-edit')).toHaveCount(0);
    await expect(desk.getByTestId('branding-save')).toHaveCount(0);
    await desk.context().close();
  } finally {
    await adminRest(`centres?id=eq.${A}`, { method: 'PATCH', body: before, prefer: 'return=minimal' });
  }
});

test('finances: figures and grouped pages first, then tables', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/finance');
  await expect(page.getByTestId('month-collected')).toContainText('FCFA');
  await expect(page.getByTestId('finance-nav')).toContainText('Tarifs et règles');
  await page.getByTestId('finance-overdue').click();
  await expect(page.getByRole('columnheader', { name: 'Téléphone' })).toBeVisible();
  await expect(page.getByTestId('overdue-row').first()).toContainText('FCFA');
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.getByRole('columnheader', { name: 'Téléphone' })).toHaveCount(0);
  await expect(page.getByTestId('overdue-row').first()).toContainText('FCFA');
});
