import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

// P2-5: tutor opens a practice session (brief, attendance, note); front desk plans practice; centres without tutors show nothing

test('A: tutor reads the brief, takes practice attendance and writes a note', async ({ page }) => {
  const [s] = (await adminRest(
    `sessions?class_id=eq.${seedId('class:A:A1')}&kind=eq.practice&date=gte.${new Date().toISOString().slice(0, 10)}&order=date.asc&limit=1&select=id,date`,
  )) as { id: string; date: string }[];
  await adminRest(`attendance?session_id=eq.${s.id}`, { method: 'DELETE' });
  await adminRest(`sessions?id=eq.${s.id}`, { method: 'PATCH', body: { status: 'scheduled', note: null } });

  await loginEmail(page, 'tutor.a@demo.cm');
  await expect(page.getByTestId('tutor-home')).toBeVisible();
  await expect(page.getByTestId('tab-finance')).toHaveCount(0);
  await page.getByTestId(`practice-${s.id}`).click();
  await expect(page.getByTestId('practice-brief')).toContainText('Test hebdo leçon 3');
  await expect(page.getByTestId('brief-done')).toContainText('20');
  // attendance can only be taken from the day of the session on
  await adminRest(`sessions?id=eq.${s.id}`, { method: 'PATCH', body: { date: new Date().toISOString().slice(0, 10) } });
  await page.getByTestId('attendance-all-present').click();
  await page.getByTestId('attendance-save').click();
  await expect(page.getByTestId('attendance-saved')).toBeVisible();
  await page.getByTestId('practice-note').fill('Jeux de rôle au marché.');
  await page.getByTestId('practice-note-save').click();
  await expect(page.getByTestId('practice-note-saved')).toBeVisible();
  await expect
    .poll(async () => ((await adminRest(`sessions?id=eq.${s.id}&select=status,note`)) as { status: string; note: string }[])[0])
    .toEqual({ status: 'held', note: 'Jeux de rôle au marché.' });
  await adminRest(`attendance?session_id=eq.${s.id}`, { method: 'DELETE' });
  await adminRest(`sessions?id=eq.${s.id}`, { method: 'PATCH', body: { status: 'scheduled', note: null, date: s.date } });
});

test('A: front desk plans a practice session with the tutor', async ({ page }) => {
  await adminRest(`sessions?class_id=eq.${seedId('class:A:A1')}&topic=eq.E2E%20pratique`, { method: 'DELETE' });
  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/class/${seedId('class:A:A1')}`);
  await expect(page.getByTestId(`tutor-chip-${seedId('profile:tutorA')}`)).toBeVisible();
  await page.getByTestId('practice-plan').click();
  const d = new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10);
  await page.getByTestId('practice-date').fill(d);
  await page.getByTestId('practice-tutor').click();
  await page.getByTestId(`practice-tutor-opt-${seedId('profile:tutorA')}`).click();
  await page.getByTestId('practice-topic').fill('E2E pratique');
  await page.getByTestId('practice-plan-save').click();
  await expect(page.getByTestId('practice-planned')).toBeVisible();
  await expect
    .poll(async () => ((await adminRest(`sessions?class_id=eq.${seedId('class:A:A1')}&topic=eq.E2E%20pratique&select=kind,tutor_id`)) as { kind: string; tutor_id: string }[])[0])
    .toEqual({ kind: 'practice', tutor_id: seedId('profile:tutorA') });
});

test('B: no tutors – no tutor role in the invitation, no practice planning', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto('/staff-new');
  await expect(page.getByTestId('invite-role-teacher')).toBeVisible();
  await expect(page.getByTestId('invite-role-tutor')).toHaveCount(0);
  await page.goto(`/class/${seedId('class:B:A1')}`);
  await expect(page.getByTestId('class-detail')).toBeVisible();
  await expect(page.getByTestId('practice-plan')).toHaveCount(0);
});
