import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

// P2-9: rooms and batches. A conflicting new course is blocked and needs a reason; the timetable shows the whole centre
// to staff and only their own sessions to a teacher; a session moves forward; B (small school) sees no planning at all.

const NAME = 'E2E Batch conflit';

async function cleanup() {
  const rows = (await adminRest(`classes?name=eq.${encodeURIComponent(NAME)}&select=id`)) as { id: string }[];
  for (const r of rows) {
    await adminRest(`schedule_overrides?class_id=eq.${r.id}`, { method: 'DELETE' });
    await adminRest(`sessions?class_id=eq.${r.id}`, { method: 'DELETE' });
    await adminRest(`classes?id=eq.${r.id}`, { method: 'DELETE' });
  }
}

test('A: a double-booked course is blocked; saving anyway needs a reason and is logged', async ({ page }) => {
  await cleanup();
  const [salle1] = (await adminRest(`rooms?centre_id=eq.${seedId('centre:A')}&name=eq.Salle%201&select=id`)) as { id: string }[];
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/class/new');
  await page.getByTestId('class-level').click();
  await page.getByTestId(`class-level-opt-${seedId('level:A:A1')}`).click();
  await page.getByTestId('class-name').fill(NAME);
  await page.getByTestId('class-room').click();
  await page.getByTestId(`class-room-opt-${salle1.id}`).click();
  await page.getByTestId('class-teacher').click();
  await page.getByTestId(`class-teacher-opt-${seedId('profile:teacherA')}`).click();
  await page.getByTestId('class-slot').click();
  await page.getByTestId(`class-slot-opt-${seedId('slot:A:08h')}`).click();
  await page.getByTestId('class-save').click();
  await expect(page.getByTestId('conflict-room')).toContainText('Salle 1');
  await expect(page.getByTestId('conflict-teacher')).toContainText('A1 Batch 1');
  await expect(page.getByTestId('conflict-override')).toBeDisabled();
  await page.getByTestId('conflict-reason').fill('Cours intensif partagé');
  await page.getByTestId('conflict-override').click();
  await expect(page.getByTestId('class-detail')).toBeVisible();
  const [c] = (await adminRest(`classes?name=eq.${encodeURIComponent(NAME)}&select=id,room,time_slot_id`)) as {
    id: string;
    room: string;
    time_slot_id: string;
  }[];
  expect(c.room).toBe('Salle 1');
  expect(c.time_slot_id).toBe(seedId('slot:A:08h'));
  const logged = (await adminRest(`schedule_overrides?class_id=eq.${c.id}&select=reason`)) as { reason: string }[];
  expect(logged[0].reason).toBe('Cours intensif partagé');
  await cleanup();
});

test('A: timetable for staff and teacher; the teacher moves a session', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/more');
  await page.getByTestId('more-timetable').click();
  await expect(page.getByTestId('timetable-screen')).toContainText('A1 Batch 1');
  await expect(page.getByTestId('timetable-screen')).toContainText('B1 Classe 6');
  await page.getByTestId('week-next').click();
  await expect(page.getByTestId('timetable-screen')).toContainText('A1 Batch 1');
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'teacher.a3@demo.cm');
  await page.goto('/timetable');
  await expect(page.getByTestId('timetable-screen')).toContainText('B1 Classe 1');
  await expect(page.getByTestId('timetable-screen')).not.toContainText('A1 Batch 1');
  await expect(page.getByTestId('filter-teacher')).toHaveCount(0);
  const [s] = (await adminRest(
    `sessions?class_id=eq.${seedId('class:A:B1-1')}&kind=eq.lesson&status=eq.scheduled&date=gt.${new Date(Date.now() + 86400000).toISOString().slice(0, 10)}&order=date&limit=1&select=id,date`,
  )) as { id: string; date: string }[];
  await page.goto(`/class/${seedId('class:A:B1-1')}`);
  await page.getByTestId(`move-session-${s.id}`).click();
  await page.getByTestId('move-start').fill('18:00');
  await page.getByTestId('move-end').fill('19:30');
  await page.getByTestId('move-save').click();
  await expect(page.getByTestId('move-dialog')).toHaveCount(0);
  await expect.poll(async () => ((await adminRest(`sessions?id=eq.${s.id}&select=start_time`)) as { start_time: string }[])[0].start_time).toBe('18:00:00');
  await adminRest(`sessions?id=eq.${s.id}`, { method: 'PATCH', body: { start_time: '08:00', end_time: '10:30' } });
});

test('B: small school – rooms are managed too; levels A1 to C2 are always offered', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto('/more');
  await expect(page.getByTestId('more-screen')).toBeVisible();
  await expect(page.getByTestId('more-rooms')).toBeVisible();
  await page.goto('/class/new');
  await expect(page.getByTestId('class-name')).toBeVisible();
  await expect(page.getByTestId('class-room')).toBeVisible();
  // no fixed time slots in this centre: the course times are entered by hand
  await page.getByTestId('class-slot').click();
  await expect(page.getByTestId('class-slot-opt-')).toBeVisible();
  await expect(page.locator('[data-testid^="class-slot-opt-"]').filter({ hasText: /\d\d:\d\d/ })).toHaveCount(0);
  await page.getByTestId('class-slot-opt-').click();
  await page.getByTestId('class-level').click();
  for (const k of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) await expect(page.getByText(new RegExp(`^${k} ·`)).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto(`/class/${seedId('class:B:A1')}`);
  await expect(page.getByTestId('open-gradebook')).toBeVisible();
  await page.getByTestId('change-schedule').click();
  await expect(page.getByTestId('schedule-teacher')).toBeVisible();
  await expect(page.getByTestId('schedule-room')).toBeVisible();
  await expect(page.getByTestId('schedule-slot')).toHaveCount(0);
});

test('A: the room picker shows busy and too small rooms; the overview lists the courses per room', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  const [salle1] = (await adminRest(`rooms?centre_id=eq.${seedId('centre:A')}&name=eq.Salle%201&select=id`)) as { id: string }[];
  await page.goto('/class/new');
  await page.getByTestId('class-slot').click();
  await page.getByTestId(`class-slot-opt-${seedId('slot:A:08h')}`).click();
  await page.getByTestId('class-room').click();
  await expect(page.getByTestId(`class-room-opt-${salle1.id}`)).toContainText('A1 Batch 1');
  await page.getByTestId(`class-room-opt-${salle1.id}`).click();
  await expect(page.getByTestId('class-room-warning')).toContainText('A1 Batch 1');
  await page.goto('/rooms');
  await expect(page.getByTestId('occupancy-Salle 1')).toContainText('A1 Batch 1');
});

test('D: batches – time slots and rooms managed', async ({ page }) => {
  await loginEmail(page, 'owner.d@demo.cm');
  await page.goto('/rooms');
  await expect(page.getByTestId('slot-Matin')).toBeVisible();
  await expect(page.getByTestId('room-new-name')).toBeVisible();
});
