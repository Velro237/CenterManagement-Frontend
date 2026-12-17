import { expect, type Page, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const CENTRE = seedId('centre:1');

async function upload(page: Page, name: string, content: string) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('import-pick').click();
  await (await chooser).setFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content, 'utf-8') });
  await expect(page.getByTestId('import-file-info')).toBeVisible();
}

test('owner exports everything as Excel', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-data').click();
  await expect(page.getByTestId('data-screen')).toBeVisible();
  const exported = page.waitForResponse((r) => r.url().includes('/export-centre'));
  await page.getByTestId('export-xlsx').click();
  const body = await (await exported).json();
  expect(body.format).toBe('xlsx');
  expect(body.counts.staff).toBeGreaterThan(0);
  expect(body.counts.classes).toBeGreaterThan(0);
  const file = new Uint8Array(await (await fetch(body.url)).arrayBuffer());
  expect([file[0], file[1]]).toEqual([0x50, 0x4b]);
  await expect(page.getByTestId('export-msg')).toContainText('Export prêt');
});

test('owner imports a student list: check first, then import; re-import finds the existing students', async ({ page }) => {
  const stamp = String(Date.now()).slice(-6);
  const csv = `NOM ET PRÉNOM;Téléphone;Né le;Classe;Reste à payer\nImport E2E ${stamp} A;67${stamp}1;03/04/2001;A1 Matin;12 500\nImport E2E ${stamp} B;67${stamp}2;;;\n;67${stamp}3;;;\nImport E2E ${stamp} C;67${stamp}4;;Classe Inconnue;\n`;
  await loginEmail(page, 'owner1@demo.cm');
  await page.goto('/data');
  await page.getByTestId('import-kind-students').click();
  await upload(page, 'eleves.csv', csv);
  await expect(page.getByTestId('import-file-info')).toContainText('4');
  await expect(page.getByTestId('import-local')).toContainText('3');
  await page.getByTestId('import-check').click();
  await expect(page.getByTestId('import-checked')).toContainText('2');
  await expect(page.getByTestId('import-checked')).toContainText('Classe introuvable : Classe Inconnue');
  const before = await adminRest(`profiles?full_name=like.Import E2E ${stamp}*&select=id`);
  expect(before).toHaveLength(0);
  await page.getByTestId('import-run').click();
  await expect(page.getByTestId('import-done')).toBeVisible();
  const after = await adminRest(`profiles?full_name=like.Import E2E ${stamp}*&select=id,phone`);
  expect(after).toHaveLength(2);
  const fees = await adminRest(`fees?centre_id=eq.${CENTRE}&label=eq.Solde repris (import)&student_id=in.(${after.map((p: { id: string }) => p.id).join(',')})&select=amount`);
  expect(fees).toEqual([{ amount: 12500 }]);

  // the same file again: nothing new
  await page.reload();
  await page.getByTestId('import-kind-students').click();
  await upload(page, 'eleves.csv', csv);
  await page.getByTestId('import-check').click();
  await expect(page.getByTestId('import-checked')).toContainText('0 nouveaux');
});

test('front desk can import students but not export', async ({ page }) => {
  await loginEmail(page, 'frontdesk1@demo.cm');
  await page.goto('/data');
  await expect(page.getByTestId('data-screen')).toBeVisible();
  await expect(page.getByTestId('export-xlsx')).toHaveCount(0);
  await expect(page.getByTestId('import-kind-staff')).toHaveCount(0);
  await expect(page.getByTestId('import-pick')).toBeVisible();
});
