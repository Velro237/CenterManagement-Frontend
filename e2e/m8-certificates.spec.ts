import { createHash } from 'node:crypto';

import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, payCourse, seedId } from './helpers';

const STUDENT = seedId('profile:student1:1:1');
const CLASS_A1 = seedId('class:1:A1');

test.beforeAll(async () => {
  // re-runnable: drop earlier certificates of the demo student and reset the enrolment
  await adminRest(`certificates?student_id=eq.${STUDENT}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  await adminRest(`enrolments?student_id=eq.${STUDENT}&class_id=eq.${CLASS_A1}`, { method: 'PATCH', body: { status: 'active' } });
});

test('public QR page verifies the seeded certificate without login', async ({ page }) => {
  const token = createHash('md5').update('seed:cert-token:demo').digest('hex');
  await page.goto(`/verify/${token}`);
  await expect(page.getByTestId('verify-status')).toHaveText('Certificat valide');
  await expect(page.getByTestId('verify-result')).toContainText('Deutschzentrum Bastos');
  await page.goto('/verify/0000000000000000000000000000dead');
  await expect(page.getByTestId('verify-status')).toHaveText('Certificat introuvable');
});

test('owner marks a student passed → owner approves → PDF; verify shows valid, then revoked', async ({ page }) => {
  const [student] = await adminRest(`profiles?id=eq.${STUDENT}&select=full_name`);
  await loginEmail(page, 'owner1@demo.cm');
  await page.goto(`/class/${CLASS_A1}`);
  await page.getByTestId('class-tab-students').click();
  await page.getByTestId(`mark-passed-${STUDENT}`).click();
  // pass rule (average + 60 % per module): below it the owner passes as an exception, with a reason
  const rule = page.getByTestId('pass-rule-dialog');
  const undo = page.getByTestId(`mark-passed-${STUDENT}`).filter({ hasText: 'Annuler' });
  await expect(rule.or(undo).first()).toBeVisible();
  if (await rule.isVisible()) {
    await page.getByTestId('pass-reason').fill('Validation du jury de fin de niveau');
    await page.getByTestId('pass-override').click();
  }
  await expect(undo).toBeVisible();
  await expect(rule).toHaveCount(0);
  await page.getByTestId('class-certificates').click();
  await expect(page.getByTestId('certificates-screen')).toBeVisible();
  const card = page.getByTestId(/^cert-[0-9a-f-]{36}$/).filter({ hasText: student.full_name });
  await expect(card).toContainText('Brouillon');
  // a certificate is issued only once the course is paid (rule: level_paid_required)
  await payCourse(STUDENT, CLASS_A1);
  const generated = page.waitForResponse((r) => r.url().includes('/generate-certificate'));
  await card.getByTestId('cert-approve').click();
  // results below 60 % ask for a second, explicit confirmation
  if (await card.getByTestId('cert-weak').isVisible()) await card.getByTestId('cert-approve-confirm').click();
  const body = await (await generated).json();
  expect(body.status).toBe('issued');
  expect(body.url).toContain('/storage/v1/object/sign/certificates/'); // opened in a new tab for download
  await expect(card).toHaveCount(0); // left the drafts list

  const [cert] = await adminRest(`certificates?student_id=eq.${STUDENT}&status=eq.issued&deleted_at=is.null&select=id,number,verification_token,pdf_path`);
  expect(cert.number).toMatch(/^CERT-[0-9A-F]{6}-\d{4}-\d{4}$/);
  expect(cert.pdf_path).toContain(cert.number);

  await page.goto(`/verify/${cert.verification_token}`);
  await expect(page.getByTestId('verify-status')).toHaveText('Certificat valide');
  await expect(page.getByTestId('verify-name')).toHaveText(student.full_name);

  await page.goto(`/certificates?classId=${CLASS_A1}`);
  await page.getByTestId('certs-filters-toggle').click();
  await page.getByTestId('certs-filter-issued').click();
  const issued = page.getByTestId(`cert-${cert.id}`);
  await issued.getByTestId('cert-revoke').click();
  await page.getByTestId('cert-reason').fill('Erreur de saisie du niveau');
  await page.getByTestId('cert-dialog-confirm').click();
  await expect(page.getByTestId('certs-filter-issued')).toBeVisible();
  await page.goto(`/verify/${cert.verification_token}`);
  await expect(page.getByTestId('verify-status')).toHaveText('Certificat révoqué');
  await expect(page.getByTestId('verify-revoked')).toContainText('Erreur de saisie du niveau');
});
