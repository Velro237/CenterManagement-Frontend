import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId, studentTab } from './helpers';

const C1 = seedId('centre:1');
const STUDENT = seedId('profile:student1:1:3');

// Owner cancels a payment entered by mistake: the amount is open again and the QR page shows the receipt as cancelled.
test('payment cancelled with a reason; the receipt QR page follows', async ({ page }) => {
  const [fee] = (await adminRest('fees', {
    method: 'POST',
    body: { centre_id: C1, student_id: STUDENT, type: 'other', label: 'E2E Storno', amount: 4000, due_date: new Date().toISOString().slice(0, 10) },
  })) as { id: string }[];
  await loginEmail(page, 'owner1@demo.cm');
  await page.goto(`/payment/new?feeId=${fee.id}`);
  await page.getByTestId('payment-amount').fill('4000');
  await page.getByTestId('payment-submit').click();
  await expect(page.getByTestId('payment-success')).toBeVisible();
  const [pay] = (await adminRest(`payments?fee_id=eq.${fee.id}&select=id,receipt:receipts(verification_token)`)) as { id: string; receipt: { verification_token: string } | { verification_token: string }[] }[];
  const receipt = Array.isArray(pay.receipt) ? pay.receipt[0] : pay.receipt;

  await page.goto(`/verify/${receipt.verification_token}`);
  await expect(page.getByTestId('verify-status')).toHaveText('Reçu valable');
  await expect(page.getByTestId('verify-amount')).toContainText('4 000');

  await page.goto(`/student/${STUDENT}`);
  await studentTab(page, 'payments');
  await page.getByTestId(`payment-${pay.id}-void`).click();
  await expect(page.getByTestId('void-confirm')).toBeDisabled();
  await page.getByTestId('void-reason').fill('Saisi deux fois');
  await page.getByTestId('void-confirm').click();
  await expect(page.getByTestId(`payment-${pay.id}`)).toHaveCount(0);

  await page.goto(`/verify/${receipt.verification_token}`);
  await expect(page.getByTestId('verify-status')).toHaveText('Reçu annulé');
  await adminRest(`fees?id=eq.${fee.id}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
});

// Front desk takes a student out of a course; a full batch puts the student on the waiting list instead of overbooking.
test('front desk: leave a course, full batch goes to the waiting list', async ({ page }) => {
  const [enr] = (await adminRest(`enrolments?student_id=eq.${STUDENT}&status=eq.active&deleted_at=is.null&select=id,class_id&limit=1`)) as { id: string; class_id: string }[];
  const [cls] = (await adminRest(`classes?id=eq.${enr.class_id}&select=capacity,level_id`)) as { capacity: number | null; level_id: string }[];
  await loginEmail(page, 'frontdesk1@demo.cm');
  await page.goto(`/student/${STUDENT}`);
  await studentTab(page, 'school');
  await page.getByTestId(`course-${enr.id}-leave`).click();
  await page.getByTestId('leave-reason').fill('Déménagement');
  await page.getByTestId('leave-confirm').click();
  await expect(page.getByTestId(`course-${enr.id}-leave`)).toHaveCount(0);
  await expect.poll(async () => ((await adminRest(`enrolments?id=eq.${enr.id}&select=status`)) as { status: string }[])[0].status).toBe('dropped');

  await adminRest(`classes?id=eq.${enr.class_id}`, { method: 'PATCH', body: { capacity: 1 } });
  try {
    await page.goto(`/student/${STUDENT}`);
    await page.getByTestId('student-enrol').click();
    await page.getByTestId('enrol-class').click();
    await page.getByTestId(`enrol-class-opt-${enr.class_id}`).click();
    await page.getByTestId('enrol-confirm').click();
    await expect(page.getByTestId('enrol-error')).toContainText("liste d'attente");
  } finally {
    await adminRest(`classes?id=eq.${enr.class_id}`, { method: 'PATCH', body: { capacity: cls.capacity } });
    await adminRest(`intake_requests?student_id=eq.${STUDENT}&status=eq.waiting`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
    await adminRest(`enrolments?id=eq.${enr.id}`, { method: 'PATCH', body: { status: 'active' } });
  }
});
