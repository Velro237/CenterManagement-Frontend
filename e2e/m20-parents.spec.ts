import { expect, type Page, test } from '@playwright/test';

import { adminRest, loginEmail, logout as logoutFromTab, seedId } from './helpers';

// P2-4: parent sees the child, asks for a meeting after an absence alert, front desk answers; linking by phone; module off leaves no trace

async function logout(page: Page) {
  await page.goto('/more');
  await logoutFromTab(page);
}

const childA = seedId('profile:studentA:A1:2');

test('A: parent opens the child, requests a meeting, front desk answers', async ({ page }) => {
  // repeatable: the seed alert is open and has no task
  const [alert] = (await adminRest(`absence_alerts?student_id=eq.${childA}&select=id`)) as { id: string }[];
  await adminRest(`desk_tasks?alert_id=eq.${alert.id}`, { method: 'DELETE' });
  await adminRest(`absence_alerts?id=eq.${alert.id}`, { method: 'PATCH', body: { status: 'open', closed_at: null, note: null } });

  await loginEmail(page, 'parent.a@demo.cm');
  await expect(page.getByTestId('parent-home')).toBeVisible();
  await expect(page.getByTestId(`child-card-${seedId('profile:studentA:A1:1')}`)).toBeVisible();
  await expect(page.getByTestId(`child-alerts-${childA}`)).toBeVisible();
  await page.getByTestId(`child-card-${childA}`).click();
  await expect(page.getByTestId('child-attendance')).toBeVisible();
  await expect(page.getByTestId('child-balance')).toBeVisible();
  await page.getByTestId(`request-meeting-${alert.id}`).click();
  await page.getByTestId('meeting-note').fill('Je peux passer mardi matin.');
  await page.getByTestId('meeting-submit').click();
  await expect(page.getByTestId('meeting-sent')).toBeVisible();
  await logout(page);

  await loginEmail(page, 'frontdesk.a@demo.cm');
  await expect(page.getByTestId('desk-tasks-card')).toBeVisible();
  await page.getByTestId('desk-tasks-open').click();
  const [task] = (await adminRest(`desk_tasks?alert_id=eq.${alert.id}&status=eq.open&select=id`)) as { id: string }[];
  await expect(page.getByTestId(`task-${task.id}`)).toContainText('Je peux passer mardi matin.');
  await page.getByTestId(`task-done-${task.id}`).click();
  await page.getByTestId('task-note').fill('RDV mardi 9h');
  await page.getByTestId('task-confirm').click();
  await expect(page.getByTestId(`task-${task.id}`)).toHaveCount(0);
  await expect
    .poll(async () => ((await adminRest(`absence_alerts?id=eq.${alert.id}&select=status`)) as { status: string }[])[0].status)
    .toBe('closed');
});

test('C: front desk links a parent by phone; an adult student must agree first', async ({ page }) => {
  const student = seedId('profile:studentC:A1:3');
  const phone = '+237690000777';
  const guardians = (await adminRest(`profiles?phone=eq.${encodeURIComponent(phone)}&select=id`)) as { id: string }[];
  for (const g of guardians) await adminRest(`guardianships?guardian_id=eq.${g.id}`, { method: 'DELETE' });

  await loginEmail(page, 'frontdesk.c@demo.cm');
  await page.goto(`/student/${student}?tab=family`);
  await expect(page.getByTestId('guardian-add')).toBeVisible();
  await page.getByTestId('guardian-add').click();
  await page.getByTestId('guardian-name').fill('Tante Démo Test');
  await page.getByTestId('guardian-phone').fill('690 000 777');
  await page.getByTestId('guardian-save').click();
  await expect(page.getByTestId('guardian-info')).toBeVisible();
  await expect(page.getByText('Tante Démo Test · Mère')).toBeVisible();
  await expect(page.getByText('Accord en attente')).toBeVisible();
});

test('B: parents switched off – no parent section, no desk tasks', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await expect(page.getByTestId('owner-dashboard')).toBeVisible();
  await expect(page.getByTestId('desk-tasks-card')).toHaveCount(0);
  await page.goto('/more');
  await expect(page.getByTestId('more-screen')).toBeVisible();
  await expect(page.getByTestId('more-desk-tasks')).toHaveCount(0);
  await page.goto(`/student/${seedId('profile:studentB:A1:2')}?tab=family`);
  await expect(page.getByTestId('student-detail')).toBeVisible();
  await expect(page.getByTestId('guardian-add')).toHaveCount(0);
});
