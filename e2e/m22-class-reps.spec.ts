import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

// P2-6: class representative sends a draft, the teacher corrects and confirms, only confirmed attendance counts; B shows nothing

const SESSION = '00000000-0000-0000-0000-0000000e2e06';
const doualaToday = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10);

test('A: representative sends a draft, teacher corrects one student and confirms', async ({ page }) => {
  await adminRest(`attendance_drafts?session_id=eq.${SESSION}`, { method: 'DELETE' });
  await adminRest(`attendance?session_id=eq.${SESSION}`, { method: 'DELETE' });
  await adminRest(`sessions?id=eq.${SESSION}`, { method: 'DELETE' });
  await adminRest('sessions', {
    method: 'POST',
    body: { id: SESSION, class_id: seedId('class:A:A1'), date: doualaToday(), start_time: '05:00', end_time: '05:45', topic: 'E2E délégué', status: 'scheduled' },
  });

  await loginEmail(page, 'student.a@demo.cm');
  await page.getByTestId(`rep-session-${SESSION}`).click();
  await expect(page.getByTestId('rep-screen')).toBeVisible();
  await page.getByTestId('attendance-all-present').click();
  await page.getByTestId('attendance-save').click();
  await expect(page.getByTestId('attendance-saved')).toBeVisible();
  expect(await adminRest(`attendance?session_id=eq.${SESSION}&select=id`)).toHaveLength(0);
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'teacher.a@demo.cm');
  await page.goto(`/attendance/${SESSION}`);
  await expect(page.getByTestId('draft-banner')).toBeVisible();
  const absent = seedId('profile:studentA:A1:5');
  await page.getByTestId(`att-${absent}-absent`).click();
  await page.getByTestId('attendance-save').click();
  await expect(page.getByTestId('draft-result')).toBeVisible();
  await expect
    .poll(async () => ((await adminRest(`attendance_drafts?session_id=eq.${SESSION}&select=status,changes`)) as { status: string; changes: number }[])[0])
    .toEqual({ status: 'edited', changes: 1 });
  const rows = (await adminRest(`attendance?session_id=eq.${SESSION}&select=student_id,status`)) as { student_id: string; status: string }[];
  expect(rows).toHaveLength(20);
  expect(rows.find((r) => r.student_id === absent)?.status).toBe('absent');
});

test('A: owner sees the representatives on the class page', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto(`/class/${seedId('class:A:A1')}`);
  await expect(page.getByTestId(`rep-chip-${seedId('profile:studentA:A1:1')}`)).toBeVisible();
});

test('B: no class representatives – nothing on the class page or the attendance sheet', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto(`/class/${seedId('class:B:A1')}`);
  await expect(page.getByTestId('class-detail')).toBeVisible();
  await expect(page.getByTestId('rep-pick')).toHaveCount(0);
  await expect(page.getByTestId('draft-banner')).toHaveCount(0);
});
