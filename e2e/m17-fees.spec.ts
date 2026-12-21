import { expect, test } from '@playwright/test';

import { loginEmail, seedId } from './helpers';

// P2-1 on profile centres: A (large, instalments, secretariat) and B (small, owner does everything, monthly fee)

test('A: secretariat takes one payment over several instalments, shares the receipt on WhatsApp', async ({ page }) => {
  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/student/${seedId('profile:studentA:B1-1:4')}?tab=payments`); // pays nothing so far
  await expect(page.getByTestId('fees-next')).toBeVisible();
  await page.getByTestId('fees-collect').click();
  await expect(page.getByTestId('collect-screen')).toBeVisible();
  await page.getByTestId('payment-amount').fill('50000');
  await page.getByTestId('payment-submit').click();
  await expect(page.getByTestId('collect-success')).toBeVisible();
  await expect(page.getByTestId('collect-success')).toContainText('15 000'); // registration paid first
  const receipt = page.waitForResponse((r) => r.url().includes('/functions/v1/generate-receipt'));
  const popup = page.context().waitForEvent('page');
  await page.getByTestId('collect-whatsapp').click();
  const body = await (await receipt).json();
  expect(body.whatsapp_url).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
  expect(body.number).toMatch(/^RA-\d{4}-\d{5}$/);
  await popup;
});

test('A: a payment taken offline waits on the device and is booked once when back online', async ({ page, context }) => {
  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/student/${seedId('profile:studentA:B1-2:8')}?tab=payments`);
  await page.getByTestId('fees-collect').click();
  await page.getByTestId('payment-amount').fill('10000');
  await context.setOffline(true);
  await page.getByTestId('payment-submit').click();
  await expect(page.getByTestId('collect-queued')).toBeVisible();
  await context.setOffline(false);
  await page.goto('/finance');
  // replayed by the sync (or the retry button); the pending card disappears once booked
  const pending = page.getByTestId('pending-payments');
  if (await pending.isVisible()) await pending.getByRole('button').last().click();
  await expect(pending).toBeHidden({ timeout: 20_000 });
  await page.goto(`/student/${seedId('profile:studentA:B1-2:8')}?tab=payments`);
  await expect(page.getByText(/10 000 FCFA · Espèces/)).toHaveCount(1);
});

test('A: owner abroad sees expected vs collected, overdue by course, the till and the plans', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.getByTestId('tab-finance').click();
  await page.getByTestId('finance-summary').click();
  await expect(page.getByTestId('month-expected')).toBeVisible();
  await expect(page.getByTestId('month-collected')).toBeVisible();
  await expect(page.getByText(/B1 Classe 1/).first()).toBeVisible();
  await page.getByTestId('open-fee-plans').click();
  await expect(page.getByTestId('plan-card')).toHaveCount(3);
  await page.goto('/till');
  await expect(page.getByTestId('till-screen')).toBeVisible();
});

test('B: the owner alone takes a monthly fee and closes the till', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto(`/student/${seedId('profile:studentB:A1:4')}?tab=payments`);
  await page.getByTestId('fees-collect').click();
  await page.getByTestId('payment-amount').fill('15000');
  await page.getByTestId('payment-submit').click();
  await expect(page.getByTestId('collect-success')).toBeVisible();
  await page.goto('/till');
  await page.getByTestId('till-counted').fill('15000');
  await page.getByTestId('till-close').click();
  await expect(page.getByTestId('till-staff').first()).toContainText(/Caisse fermée/);
});
