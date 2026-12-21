import { expect, test } from '@playwright/test';

import { loginEmail, logout, seedId } from './helpers';

/**
 * Planning on the seeded profile centre A: the student sees the next session with room and teacher, the teacher sees
 * the courses with student count and plan status and the forecast of the course plan, the owner the team's availability.
 */
test('student: next session with time, room and teacher; full timetable', async ({ page }) => {
  await loginEmail(page, 'student.a@demo.cm');
  const card = page.getByTestId('my-schedule-card');
  await expect(card).toBeVisible();
  // the next session depends on the time of day (student.a is in two courses); room and teacher must be named
  await expect(page.getByTestId('my-schedule-line')).toContainText(/Salle \d.*Prof./);
  await page.screenshot({ path: 'test-results/planning-student-home.png', fullPage: false });
  await page.getByTestId('my-schedule-open').click();
  await expect(page.getByTestId('my-schedule-screen')).toBeVisible();
  await page.getByTestId('view-list').click();
  // planned lessons start with the next lesson; look in this week and the next one
  const screen = page.getByTestId('my-schedule-screen');
  // earlier specs may already have promoted student.a from A1 to A2 (m23), so look for any planned topic
  await expect(screen.getByTestId('week-label')).toBeVisible();
  if (!(await screen.getByText(/Prévu :/).count())) await screen.getByTestId('week-next').click();
  await expect(screen.getByText(/Prévu :/).first()).toBeVisible();
  await page.screenshot({ path: 'test-results/planning-student-week.png', fullPage: true });
  await page.goBack();
  await logout(page);
});

test('teacher: courses with students and plan status, course plan forecast, own availability', async ({ page }) => {
  await loginEmail(page, 'teacher.a@demo.cm');
  await expect(page.getByTestId('teaching-plan-card')).toBeVisible();
  const b13 = page.getByTestId(`tp-class-${seedId('class:A:B1-3')}`);
  await expect(b13).toContainText('12/15');
  await page.screenshot({ path: 'test-results/planning-teacher-home.png', fullPage: true });
  await b13.click(); // round 4: the course page; its plan is one tap further
  await page.getByTestId('open-plan').click();
  await expect(page.getByTestId('plan-forecast')).toBeVisible();
  await expect(page.getByTestId('plan-per-session')).toBeVisible();
  await page.screenshot({ path: 'test-results/planning-course-plan.png', fullPage: true });
  await page.goto('/availability');
  await expect(page.getByTestId('weekly-hours')).toBeVisible();
  await expect(page.getByTestId('win-start-0')).toHaveValue('07:30');
  await page.screenshot({ path: 'test-results/planning-availability.png', fullPage: true });
});

test('owner: team availability shows the sessions that need cover', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/availability');
  await expect(page.getByTestId(`team-${seedId('profile:teacherA2')}`)).toContainText('3');
  await page.screenshot({ path: 'test-results/planning-team.png', fullPage: true });
  await page.getByTestId('open-free').click();
  await page.getByTestId('fr-search').click();
  await expect(page.getByTestId(`fr-teacher-${seedId('profile:teacherA2')}`)).toBeVisible();
  await page.screenshot({ path: 'test-results/planning-free.png', fullPage: true });
});
