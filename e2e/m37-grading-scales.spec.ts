import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout as signOut, seedId } from './helpers';

const logout = async (page: import('@playwright/test').Page) => {
  await page.goto('/');
  await signOut(page);
};
const SHOTS = process.env.E2E_SHOTS_DIR;
const shot = async (page: import('@playwright/test').Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
};

// Owner sets the grading scale (60 per module) and the format; the teacher plans a partial exam of their course
// and enters the results: a lone score or a value above the maximum is explained and not saved.
test('grading scale by the owner, partial exam results by the teacher', async ({ page }) => {
  const centre = seedId('centre:A');
  const [cls] = await adminRest(`classes?select=id&name=eq.${encodeURIComponent('A2 Batch 2 (11h)')}&centre_id=eq.${centre}`);

  await loginEmail(page, 'owner.a@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-pass-rule').click();
  await expect(page.getByTestId('scale-card')).toBeVisible();
  await page.getByTestId('scale-format-telc').click();
  await expect(page.getByTestId('scale-telc')).toContainText('105');
  await page.getByTestId('scale-format-goethe').click();
  await page.getByTestId('scale-points').fill('60');
  // 60 may already be stored: save only when something changed
  if (await page.getByTestId('scale-save').isEnabled()) {
    await page.getByTestId('scale-save').click();
    await expect(page.getByTestId('scale-saved')).toBeVisible();
  }
  await shot(page, '01-baremes-leitung');
  await logout(page);

  await loginEmail(page, 'teacher.a2@demo.cm');
  await page.getByTestId('tab-exams').click();
  await page.getByTestId('exam-new').click();
  await page.getByTestId('exam-class').click();
  await page.getByTestId(`exam-class-opt-${cls.id}`).click();
  await page.getByTestId('exam-type-partial').click();
  await expect(page.getByTestId('exam-max')).toHaveValue('60');
  // results can only be entered from the exam day on
  await page.getByTestId('exam-date').fill(new Date().toLocaleDateString('fr-FR').replaceAll('/', '-'));
  await page.getByTestId('exam-create').click();
  await expect(page.getByTestId('exam-results-editor')).toBeVisible();
  await expect(page.getByTestId('exam-head-lesen')).toContainText('/60');

  const rows = await page.locator('[data-testid^="exam-row-"]').evaluateAll((els) => els.map((e) => (e.getAttribute('data-testid') ?? '').slice('exam-row-'.length)));
  const [a, b] = rows;
  await page.getByTestId(`exam-${a}-lesen`).fill('20');
  await expect(page.getByTestId('exam-incomplete')).toBeVisible();
  await expect(page.getByTestId('exam-save')).toBeDisabled();
  for (const [m, v] of Object.entries({ horen: '30', schreiben: '54', sprechen: '40' })) await page.getByTestId(`exam-${a}-${m}`).fill(v);
  await page.getByTestId(`exam-${b}-lesen`).fill('61');
  for (const [m, v] of Object.entries({ horen: '45', schreiben: '50', sprechen: '48' })) await page.getByTestId(`exam-${b}-${m}`).fill(v);
  await expect(page.getByTestId('exam-invalid')).toContainText('0 – 60');
  await shot(page, '02-saisie-explique');
  await page.getByTestId(`exam-${b}-lesen`).fill('51');
  await page.getByTestId('exam-save').click();
  await expect(page.getByTestId('exam-saved')).toBeVisible();
  await expect(page.getByTestId(`exam-result-${a}`)).toContainText('Non réussi');
  await expect(page.getByTestId(`exam-result-${b}`)).toContainText('Réussi');
  await shot(page, '03-resultats-enregistres');
  const saved = (await adminRest(`exam_results?student_id=in.(${a},${b})&select=passed,module_max,centre_exam:centre_exams!inner(type,title)&centre_exam.type=eq.partial`)) as {
    passed: boolean;
    module_max: Record<string, number>;
  }[];
  expect(saved.length).toBeGreaterThanOrEqual(2);
  expect(saved.every((r) => r.module_max.lesen === 60)).toBe(true);
});
