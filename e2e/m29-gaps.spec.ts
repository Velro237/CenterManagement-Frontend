import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

// P2-13: restore with a reason, branch transfer in the E network, network sharing with preview, owner pays the plan in the app.

const NOTE_CASE = seedId('case:A:contract1');
const E2 = seedId('centre:E2');
const E3 = seedId('centre:E3');
const MOVER = seedId('profile:studentE2:A1:3');

test('A: owner restores a deleted note with a reason', async ({ page }) => {
  const [note] = (await adminRest(`case_notes?case_id=eq.${NOTE_CASE}&kind=eq.note&select=id`)) as { id: string }[];
  await adminRest(`case_notes?id=eq.${note.id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  await loginEmail(page, 'owner.a@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-restore').click();
  await page.getByTestId('restore-table-case_notes').click();
  await expect(page.getByTestId(`restore-row-${note.id}`)).toContainText('soins');
  await page.getByTestId(`restore-open-${note.id}`).click();
  await page.getByTestId('restore-reason').fill('Supprimée par erreur');
  await page.getByTestId('restore-confirm').click();
  await expect(page.getByTestId(`restore-row-${note.id}`)).toHaveCount(0);
  const [back] = (await adminRest(`case_notes?id=eq.${note.id}&select=deleted_at`)) as { deleted_at: string | null }[];
  expect(back.deleted_at).toBeNull();
  await page.goto('/home');
  await logout(page);
});

async function undoTransfer() {
  const moved = (await adminRest(`student_transfers?student_id=eq.${MOVER}&select=id`)) as { id: string }[];
  for (const m of moved) await adminRest(`student_transfers?id=eq.${m.id}`, { method: 'DELETE' });
  const enr = (await adminRest(`enrolments?student_id=eq.${MOVER}&centre_id=eq.${E3}&select=id`)) as { id: string }[];
  for (const e of enr) {
    await adminRest(`fees?enrolment_id=eq.${e.id}`, { method: 'DELETE' });
    await adminRest(`enrolments?id=eq.${e.id}`, { method: 'DELETE' });
  }
  await adminRest(`memberships?profile_id=eq.${MOVER}&centre_id=eq.${E3}`, { method: 'DELETE' });
  await adminRest(`enrolments?student_id=eq.${MOVER}&centre_id=eq.${E2}&status=eq.transferred`, { method: 'PATCH', body: { status: 'active' } });
  await adminRest(`memberships?profile_id=eq.${MOVER}&centre_id=eq.${E2}&role=eq.student`, { method: 'PATCH', body: { status: 'active' } });
}

test('E: network head moves a student to another site and previews a shared price list', async ({ page }) => {
  await undoTransfer();
  await loginEmail(page, 'head.e@demo.cm');
  await page.goto(`/student/${MOVER}`);
  await page.getByTestId('transfer-open').click();
  await page.getByTestId('transfer-to').click();
  await page.getByTestId(`transfer-to-opt-${E3}`).click();
  await page.getByTestId('transfer-class').click();
  await page.getByTestId(`transfer-class-opt-${seedId('class:E3:A1')}`).click();
  await page.getByTestId('transfer-reason').fill('Déménagement à Limbé');
  await page.getByTestId('transfer-save').click();
  await expect(page.getByTestId('transfer-done')).toBeVisible();
  const enr = (await adminRest(`enrolments?student_id=eq.${MOVER}&select=centre_id,status`)) as { centre_id: string; status: string }[];
  expect(enr).toEqual(
    expect.arrayContaining([
      { centre_id: E2, status: 'transferred' },
      { centre_id: E3, status: 'active' },
    ]),
  );
  // sharing: preview first, apply message templates with a reason
  await page.goto(`/org/${seedId('org:E')}`);
  await expect(page.getByTestId('network-share')).toBeVisible();
  await page.getByTestId('share-source').click();
  await page.getByTestId(`share-source-opt-${seedId('centre:E1')}`).click();
  await page.getByTestId(`share-target-${E3}`).click();
  await page.getByTestId('share-preview').click();
  await expect(page.getByTestId(`share-result-${E3}`)).toContainText(/2/);
  await page.getByTestId('share-what-templates').click();
  await page.getByTestId('share-preview').click();
  await page.getByTestId('share-reason').fill('Ton du réseau');
  await page.getByTestId('share-apply').click();
  await expect(page.getByTestId(`share-result-${E3}`)).toBeVisible();
  await page.goto('/home');
  await logout(page);
  await undoTransfer();
});

test('B: owner pays the plan by mobile money in the app (mock provider)', async ({ page }) => {
  const [before] = (await adminRest(`centres?id=eq.${seedId('centre:B')}&select=plan_id,plan_until`)) as { plan_id: string; plan_until: string | null }[];
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto('/plan');
  await page.getByTestId('plan-pay-months-3').click();
  await page.getByTestId('plan-pay-start').click();
  await expect(page.getByTestId('plan-pay-ok')).toBeVisible({ timeout: 30000 });
  const subs = (await adminRest(`plan_checkouts?centre_id=eq.${seedId('centre:B')}&select=status,months`)) as { status: string; months: number }[];
  expect(subs).toEqual([{ status: 'paid', months: 3 }]);
  await page.goto('/home');
  await logout(page);
  // back to the seed state
  const ks = (await adminRest(`plan_checkouts?centre_id=eq.${seedId('centre:B')}&select=id,provider_ref`)) as { id: string; provider_ref: string }[];
  for (const k of ks) {
    await adminRest(`plan_checkouts?id=eq.${k.id}`, { method: 'DELETE' });
    await adminRest(`subscription_payments?reference=eq.${k.provider_ref}`, { method: 'DELETE' });
  }
  await adminRest(`centres?id=eq.${seedId('centre:B')}`, { method: 'PATCH', body: before });
});
