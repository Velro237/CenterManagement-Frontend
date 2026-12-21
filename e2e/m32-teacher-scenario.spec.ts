import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

// Round 4: part-time teacher — pass rule (60 % in each module), learner view, substitutes, teacher week, login links
const B12 = seedId('class:A:B1-2');
const CENTRE_A = seedId('centre:A');

test('teacher: "passed" is refused below 60 % in a module; the learner page shows the four modules', async ({ page }) => {
  const [enr] = await adminRest(`enrolments?class_id=eq.${B12}&status=eq.active&deleted_at=is.null&select=id,student_id&order=id&limit=1&offset=3`);
  const grades = await adminRest(
    'grades',
    {
      method: 'POST',
      body: ['lesen', 'horen', 'schreiben', 'sprechen'].map((m) => ({
        centre_id: CENTRE_A,
        student_id: enr.student_id,
        class_id: B12,
        assessment: 'E2E final',
        module: m,
        score: m === 'sprechen' ? 50 : 90,
        max_score: 100,
        date: new Date().toISOString().slice(0, 10),
      })),
    },
  );
  try {
    await loginEmail(page, 'teacher.a2@demo.cm');
    await page.goto(`/class/${B12}`);
    await page.getByTestId('class-tab-students').click();
    await expect(page.getByTestId('pass-rule-hint')).toContainText('60 %');
    await expect(page.getByTestId(`enrolment-${enr.student_id}`)).toContainText('Sp 50');
    await page.getByTestId(`mark-passed-${enr.student_id}`).click();
    await expect(page.getByTestId('pass-rule-dialog')).toBeVisible();
    await expect(page.getByTestId('pass-module-sprechen')).toContainText('50 %');
    await expect(page.getByTestId('pass-owner-only')).toBeVisible();
    await expect(page.getByTestId('pass-override')).toHaveCount(0);
    await page.getByTestId('pass-cancel').click();
    const [row] = await adminRest(`enrolments?id=eq.${enr.id}&select=status`);
    expect(row.status).toBe('active');

    await page.getByTestId(`enrolment-${enr.student_id}`).click();
    await expect(page.getByTestId('learner-screen')).toBeVisible();
    await expect(page.getByTestId('learner-module-sprechen')).toContainText('50 %');
    await expect(page.getByTestId('learner-pass')).toContainText(/Pas \(encore\) admis/);
    await expect(page.getByTestId('learner-profile')).toHaveCount(0); // payments stay with the staff
  } finally {
    for (const g of grades) await adminRest(`grades?id=eq.${g.id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() }, prefer: 'return=minimal' });
  }
});

test('owner: a substitute takes Tue/Thu; the substitute sees them in their week', async ({ page }) => {
  const [sub] = await adminRest('profiles?email=eq.teacher.a3@demo.cm&select=id');
  try {
    await loginEmail(page, 'owner.a@demo.cm');
    await expect(page.getByTestId('owner-new-class')).toBeVisible();
    await page.goto(`/class/${B12}`);
    await page.getByTestId('open-substitute').click();
    await page.getByTestId('sub-teacher').click();
    await page.getByTestId(`sub-teacher-opt-${sub.id}`).click();
    await page.getByTestId('sub-day-2').click();
    await page.getByTestId('sub-day-4').click();
    await page.getByTestId('sub-save').click();
    // the substitute teaches another course at the same time: the conflict names the days, saving needs a reason
    const conflict = page.getByTestId('conflict-dialog');
    await expect(conflict.or(page.getByTestId('substitute-result')).first()).toBeVisible();
    if (await conflict.isVisible()) {
      await expect(conflict).toContainText(/\d{2}[-/]\d{2}[-/]\d{4} 08:00–10:30/);
      await page.getByTestId('conflict-reason').fill('E2E remplacement');
      await page.getByTestId('conflict-override').click();
    }
    await expect(page.getByTestId('substitute-result')).toContainText(/séances? mises? à jour/);
    const rows = await adminRest(`sessions?class_id=eq.${B12}&substitute_id=eq.${sub.id}&select=date`);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect([2, 4]).toContain(new Date(`${r.date}T00:00:00Z`).getUTCDay());

    await page.goto('/home');
    await logout(page);
    await loginEmail(page, 'teacher.a3@demo.cm');
    await page.getByTestId('tp-week').click();
    await page.getByTestId('view-list').click();
    // the first substituted lesson may be next week
    for (let i = 0; i < 3 && !(await page.locator('[data-testid^="tw-sub-"]').count()); i++) {
      await page.getByTestId('week-next').click();
      await page.waitForTimeout(800);
    }
    await expect(page.locator('[data-testid^="tw-sub-"]').first()).toContainText('Remplacement de');
  } finally {
    await adminRest(`sessions?class_id=eq.${B12}&substitute_id=not.is.null`, { method: 'PATCH', body: { substitute_id: null }, prefer: 'return=minimal' });
  }
});

test('login: forgotten password asks for the address; an expired link says so', async ({ page }) => {
  await page.goto('/login');
  await page.getByTestId('login-forgot').click();
  await expect(page.getByText("Saisissez d'abord votre adresse e-mail.")).toBeVisible();
  await page.goto('/set-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
  await expect(page.getByTestId('set-password-link-error')).toBeVisible();
});

test('owner invites a teacher by e-mail; the link lets them choose a password and sign in', async ({ page }) => {
  const email = `e2e.prof.${Date.now()}@test.cm`;
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/staff-new');
  await page.getByTestId('invite-name').fill('Prof. E2E Temps partiel');
  await page.getByTestId('invite-email').fill(email);
  await page.getByTestId('invite-role-teacher').click();
  await page.getByTestId('invite-save').click();
  await expect(page.getByTestId('invite-info')).toContainText(email);
  await page.goto('/home');
  await logout(page);

  // the e-mail lands in the local mail catcher (Mailpit)
  const MAIL = process.env.E2E_MAIL_URL || 'http://127.0.0.1:54324';
  let link = '';
  for (let i = 0; i < 20 && !link; i++) {
    const list = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json();
    if (list.messages?.length) {
      const m = await (await fetch(`${MAIL}/api/v1/message/${list.messages[0].ID}`)).json();
      link = (String(m.HTML).match(/href="([^"]+)"/)?.[1] ?? '').replace(/&amp;/g, '&');
    } else await page.waitForTimeout(500);
  }
  expect(link).toContain('redirect_to=');
  await page.goto(link);
  await page.getByTestId('new-password').fill('Demo1234!');
  await page.getByTestId('new-password-2').fill('Demo1234!');
  await page.getByTestId('set-password-save').click();
  await expect(page.getByTestId('set-password-done')).toBeVisible();
  await page.getByTestId('set-password-continue').click();
  await expect(page.getByTestId('teacher-home')).toBeVisible();
});
