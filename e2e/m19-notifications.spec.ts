import { expect, type Page, test } from '@playwright/test';

import { adminRest, loginEmail, logout as logoutFromTab, runNotifyDispatch, seedId } from './helpers';

// P2-3: message to a class → delivery over the centre's channels → delivery log; personal opt-out; centre templates

async function logout(page: Page) {
  await page.goto('/more');
  await logoutFromTab(page);
}

test('C: teacher messages the class, the dispatcher sends it, the owner sees it in the delivery log', async ({ page }) => {
  await loginEmail(page, 'teacher.c@demo.cm');
  await page.goto(`/class/${seedId('class:C:A1')}`);
  await page.getByTestId('message-class').click();
  await page.getByTestId('class-message-title').fill('Cours déplacé');
  await page.getByTestId('class-message-body').fill('Le cours de demain commence à 10h.');
  await page.getByTestId('class-message-send').click();
  await expect(page.getByTestId('class-message-sent')).toBeVisible();
  await expect(page.getByTestId('class-message-text')).toContainText('Le cours de demain commence à 10h.');
  await logout(page);

  // outside quiet hours for the test run, then one dispatcher run (pg_cron does this every minute)
  await adminRest(`notification_deliveries?kind=eq.class_message&status=eq.queued`, { method: 'PATCH', body: { next_attempt_at: new Date(Date.now() - 60_000).toISOString() } });
  const run = await runNotifyDispatch();
  expect(run.sent).toBeGreaterThan(0);

  await loginEmail(page, 'owner.c@demo.cm');
  await page.goto('/notification-log');
  await expect(page.getByTestId('notification-log')).toBeVisible();
  await page.getByTestId('log-filter-sent').click();
  await expect(page.getByText('Le cours de demain commence à 10h.').first()).toBeVisible();
});

test('B: a student turns WhatsApp off for themselves', async ({ page }) => {
  const [p] = (await adminRest(`profiles?email=eq.student.b@demo.cm&select=id`)) as { id: string }[];
  await adminRest(`notification_prefs?profile_id=eq.${p.id}`, { method: 'DELETE' });
  await loginEmail(page, 'student.b@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-notify-settings').click();
  await expect(page.getByTestId('pref-whatsapp')).toBeVisible();
  await page.getByTestId('pref-whatsapp-all').click();
  await expect
    .poll(async () => ((await adminRest(`notification_prefs?profile_id=eq.${p.id}&channel=eq.whatsapp&select=enabled`)) as { enabled: boolean }[])[0]?.enabled)
    .toBe(false);
});

test('A: owner writes an own overdue text and goes back to the standard', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/notification-templates');
  await page.getByTestId('template-lang-fr').click();
  await page.getByTestId('template-edit-overdue').click();
  await page.getByTestId('template-body').fill('{{centre}} : {{name}}, merci de régler {{amount}} avant vendredi.');
  await page.getByTestId('template-preview-btn').click();
  await expect(page.getByTestId('template-preview')).toContainText('merci de régler 50 000 FCFA avant vendredi');
  await page.getByTestId('template-save').click();
  await expect(page.getByTestId('template-overdue')).toContainText('avant vendredi');
  await page.getByTestId('template-edit-overdue').click();
  await page.getByTestId('template-reset').click();
  await expect(page.getByTestId('template-overdue')).not.toContainText('avant vendredi');
});
