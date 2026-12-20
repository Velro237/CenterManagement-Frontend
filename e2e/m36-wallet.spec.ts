import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

// Moala round: student pays fees online (mock provider), owner sees the balance, withdraws to a checked number,
// pays a teacher's final payroll entry by mobile money.
const CENTRE = seedId('centre:1');
const TEACHER = seedId('profile:teacher1a');
const SHOTS = process.env.E2E_SHOTS;

// this month: m9 calculates and finalises last month, a paid entry there would block it
function thisMonth(): [string, string] {
  const now = new Date();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return [iso(new Date(now.getFullYear(), now.getMonth(), 1)), iso(new Date(now.getFullYear(), now.getMonth() + 1, 0))];
}

test.beforeAll(async () => {
  const [c] = await adminRest(`centres?id=eq.${CENTRE}&select=config`);
  await adminRest(`centres?id=eq.${CENTRE}`, { method: 'PATCH', body: { config: { ...c.config, online_payments: true } } });
  // re-runnable: no payout numbers or payroll entries from an earlier run
  await adminRest(`payout_accounts?centre_id=eq.${CENTRE}&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  const [from, to] = thisMonth();
  await adminRest(`payroll_entries?centre_id=eq.${CENTRE}&period_start=eq.${from}&paid_at=is.null&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  await adminRest('payroll_entries', {
    method: 'POST',
    body: { centre_id: CENTRE, teacher_id: TEACHER, period_start: from, period_end: to, hours: 1, rate: 1000, gross: 1000, net: 1000, status: 'final' },
  });
});

test('student pays fees online, owner withdraws and pays a salary by mobile money', async ({ page }) => {
  test.setTimeout(120_000);
  await loginEmail(page, 'student1@demo.cm');
  await page.getByTestId('home-pay-fees').click();
  await expect(page.getByTestId('pay-fees-screen')).toBeVisible();
  await page.getByTestId('pay-fees-phone').fill('677 11 22 33');
  await page.getByTestId('pay-fees-amount').fill('2000');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/01-schueler-online-zahlung.png` });
  await page.getByTestId('pay-fees-pay').click();
  await expect(page.getByTestId('pay-fees-success')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('pay-fees-success')).toContainText('Reçu');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/02-schueler-quittung.png` });
  await page.goto('/');
  await logout(page);

  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-wallet').click();
  await expect(page.getByTestId('wallet-balance')).toContainText('FCFA');
  // new payout number: name check, then saved with the 24 h hold
  await page.getByTestId('wallet-account-phone').fill('677554433');
  await page.getByTestId('wallet-account-holder').fill('Directeur Centre 1');
  await page.getByTestId('wallet-account-check').click();
  await expect(page.getByTestId('wallet-account-name')).toContainText('Compte test 4433');
  await page.getByTestId('wallet-account-save').click();
  await expect(page.getByTestId('wallet-account')).toContainText('utilisable dès le');
  await expect(page.getByTestId('wallet-no-account')).toBeVisible();
  // the hold is over (arranged), withdraw 500
  await adminRest(`payout_accounts?centre_id=eq.${CENTRE}&deleted_at=is.null`, { method: 'PATCH', body: { active_from: new Date(Date.now() - 60_000).toISOString() } });
  await page.reload();
  await page.getByTestId('wallet-withdraw-amount').fill('500');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/03-leitung-guthaben-auszahlung.png` });
  await page.getByTestId('wallet-withdraw-go').click();
  await page.getByTestId('wallet-withdraw-send').click();
  await expect(page.getByTestId('wallet-withdraw-msg')).toContainText('envoyé');
  await page.getByTestId('wallet-tab-history').click();
  await expect(page.getByTestId('wallet-payout').first()).toContainText('Payé');
  await expect(page.getByText(/Paiement en ligne · /).first()).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/04-leitung-verlauf.png`, fullPage: true });

  // salary of the final payroll entry
  await page.goto('/payroll');
  await page.getByTestId('payroll-this-month').click();
  const entry = page.getByTestId('payroll-entry').filter({ hasText: 'Kamga' }).filter({ has: page.getByTestId('payroll-pay-momo') }).first();
  await entry.getByTestId('payroll-pay-momo').click();
  await page.getByTestId('payout-phone').fill('677123456');
  await page.getByTestId('payout-check').click();
  await expect(page.getByTestId('payout-name')).toContainText('Compte test 3456');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/05-gehalt-bestaetigen.png` });
  await page.getByTestId('payout-confirm').click();
  await expect(page.getByTestId('payroll-entry').filter({ hasText: 'Payé le' }).first()).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/06-gehalt-bezahlt.png` });
});
