import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId, TINY_PNG } from './helpers';

// P2-12: front desk opens a contract file (instalments become fees), moves the stage, rejects a document and books an
// appointment; the student sees their own file, hands in a document and never sees the notes; B shows no trace.

const STUDENT2 = seedId('profile:studentA:A1:2');
const SEED_FILE = seedId('case:A:contract1');

async function cleanup() {
  const files = (await adminRest(`case_files?student_id=eq.${STUDENT2}&select=id`)) as { id: string }[];
  for (const f of files) {
    for (const tbl of ['case_documents', 'case_appointments', 'case_notes']) await adminRest(`${tbl}?case_id=eq.${f.id}`, { method: 'DELETE' });
    await adminRest(`fees?case_file_id=eq.${f.id}`, { method: 'DELETE' });
    await adminRest(`case_files?id=eq.${f.id}`, { method: 'DELETE' });
  }
  // the seeded certificate item goes back to "missing"
  await adminRest(`case_documents?case_id=eq.${SEED_FILE}&label=eq.${encodeURIComponent('Certificat B1')}`, {
    method: 'PATCH',
    body: { status: 'missing', document_id: null, note: null },
  });
}

test('A: front desk opens a contract file and works it', async ({ page }) => {
  await cleanup();
  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/student/${STUDENT2}?tab=payments`);
  await page.getByTestId('student-case-new').click();
  await page.getByTestId('case-open-product').click();
  await page.getByTestId(`case-open-product-opt-${seedId('cprod:A:contract')}`).click();
  await page.getByTestId('case-open-save').click();
  await expect(page.getByTestId('case-screen')).toBeVisible();
  await expect(page.getByTestId('case-progress')).toContainText('0 / 4');
  const [f] = (await adminRest(`case_files?student_id=eq.${STUDENT2}&select=id`)) as { id: string }[];
  const fees = (await adminRest(`fees?case_file_id=eq.${f.id}&select=amount,type`)) as { amount: number; type: string }[];
  expect(fees.map((x) => x.amount).reduce((a, b) => a + b, 0)).toBe(450000);
  expect(fees.every((x) => x.type === 'contract')).toBe(true);
  // stage, rejection with reason, appointment, note
  await page.getByTestId('case-stage-review').click();
  await page.getByTestId('case-stage-note').fill('Pièces principales reçues');
  await page.getByTestId('case-stage-confirm').click();
  await expect(page.getByTestId('case-stage')).toContainText(/Vérification|Review|Prüfung/);
  await page.getByTestId('case-doc-reject-Passeport').click();
  await page.getByTestId('case-doc-reason-Passeport').fill('Copie illisible');
  await page.getByTestId('case-doc-reject-confirm-Passeport').click();
  await expect(page.getByTestId('case-doc-Passeport')).toContainText('Copie illisible');
  await page.getByTestId('case-appt-title').fill('Signature du contrat');
  await page.getByTestId('case-appt-date').fill('2027-01-15');
  await page.getByTestId('case-appt-place').fill('Bureau 2');
  await page.getByTestId('case-appt-save').click();
  await expect(page.getByText('Signature du contrat')).toBeVisible();
  await page.getByTestId('case-note').fill('Employeur fictif contacté');
  await page.getByTestId('case-note-save').click();
  await expect(page.getByText('Employeur fictif contacté')).toBeVisible();
  // the list shows the file
  await page.goto('/cases');
  await expect(page.getByTestId(`case-row-${f.id}`)).toBeVisible();
  await page.goto('/home');
  await logout(page);
});

test('A: the student sees their own file, hands in a document, never the notes', async ({ page }) => {
  await loginEmail(page, 'student.a@demo.cm');
  await page.getByTestId(`my-case-${SEED_FILE}`).click();
  await expect(page.getByTestId('case-screen')).toBeVisible();
  await expect(page.getByTestId('case-doc-Lettre de motivation')).toContainText('entreprise');
  await expect(page.getByTestId('case-note')).toHaveCount(0);
  await expect(page.getByText(/soins/)).toHaveCount(0);
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('case-doc-send-Certificat B1').click();
  await (await chooser).setFiles({ name: 'certificat.png', mimeType: 'image/png', buffer: TINY_PNG });
  await expect(page.getByTestId('case-doc-Certificat B1')).toContainText(/Reçu|Received|Eingegangen/);
  await expect(page.getByTestId('case-doc-send-Certificat B1')).toHaveCount(0);
  await page.goto('/home');
  await logout(page);
  await cleanup();
});

test('A: owner manages offers and stages; B shows no trace of files', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/case-products');
  await expect(page.getByTestId('case-product-Accompagnement Ausbildung')).toBeVisible();
  await page.getByTestId('case-product-Accompagnement Ausbildung').click();
  await page.getByTestId('case-product-price').fill('500000');
  await expect(page.getByTestId('case-product-save')).toBeDisabled();
  await expect(page.getByTestId('pipeline-editor')).toBeVisible();
  await page.goto('/home');
  await logout(page);
  await loginEmail(page, 'owner.b@demo.cm');
  await page.getByTestId('tab-more').click();
  await expect(page.getByTestId('more-screen')).toBeVisible();
  await expect(page.getByTestId('more-cases')).toHaveCount(0);
  await logout(page);
});
