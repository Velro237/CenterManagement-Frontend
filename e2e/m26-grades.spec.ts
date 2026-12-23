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

// Owner sets the pass rule; teacher and front desk enter the four module scores of an exam on one sheet.
test('pass rule by the owner, grade sheet for teacher and front desk', async ({ page }) => {
  const [cls] = await adminRest(`classes?select=id&name=eq.${encodeURIComponent('A2 Batch 2 (11h)')}&centre_id=eq.${seedId('centre:A')}`);
  await adminRest(`grades?class_id=eq.${cls.id}&assessment=like.E2E*`, { method: 'DELETE' });

  // owner: pass rule
  await loginEmail(page, 'owner.a@demo.cm');
  await page.getByTestId('tab-more').click();
  await page.getByTestId('more-pass-rule').click();
  await expect(page.getByTestId('pass-rule-screen')).toBeVisible();
  await page.getByTestId('passrule-mark').fill('65');
  await page.getByTestId('passrule-min').fill('60');
  await expect(page.getByTestId('passrule-summary')).toContainText('65 %');
  await shot(page, '01-bestehensregel-leitung');
  await page.getByTestId('passrule-save').click();
  await expect(page.getByTestId('passrule-saved')).toBeVisible();
  await logout(page);

  // teacher: new exam with four modules
  await loginEmail(page, 'teacher.a2@demo.cm');
  await page.goto(`/class/${cls.id}`);
  await page.getByTestId('open-grade-sheet').click();
  await expect(page.getByTestId('grades-rule')).toContainText('65 %');
  await page.getByTestId('grades-name').fill('E2E Examen final');
  await page.getByTestId('grades-max').fill('25');
  const ids = [
    ...new Set(
      (await page.locator('[data-testid^="grades-row-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid') ?? ''))).map(
        (x) => x.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0] ?? '',
      ),
    ),
  ].filter(Boolean);
  const [first, second] = ids;
  for (const [m, v] of Object.entries({ lesen: '20', horen: '20', schreiben: '20', sprechen: '20' })) await page.getByTestId(`grades-${first}-${m}`).fill(v);
  for (const [m, v] of Object.entries({ lesen: '22,5', horen: '22', schreiben: '23', sprechen: '12' })) await page.getByTestId(`grades-${second}-${m}`).fill(v);
  await expect(page.getByTestId(`grades-preview-${first}`)).toContainText('80 %');
  await expect(page.getByTestId(`grades-preview-${second}`)).toContainText('non réussi');
  await shot(page, '02-notenblatt-lehrkraft');
  await page.getByTestId('grades-save').click();
  await expect(page.getByTestId('grades-saved')).toBeVisible();
  await expect(page.getByTestId(`grades-course-${first}`)).toBeVisible();
  await logout(page);

  // front desk: may enter grades once the owner has granted the right
  const desk = `memberships?centre_id=eq.${seedId('centre:A')}&profile_id=eq.${seedId('profile:frontdeskA')}&role=eq.front_desk`;
  const [{ permissions }] = (await adminRest(`${desk}&select=permissions`)) as { permissions: Record<string, boolean> }[];
  await adminRest(desk, { method: 'PATCH', body: { permissions: { ...permissions, grades: true } } });
  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/grades/${cls.id}`);
  await page.getByTestId('grades-exam-E2E Examen final').click();
  await expect(page.getByTestId(`grades-${second}-sprechen`)).toHaveValue('12');
  await page.getByTestId(`grades-${second}-sprechen`).fill('18');
  await expect(page.getByTestId(`grades-preview-${second}`)).toContainText('réussi');
  await page.getByTestId('grades-save').click();
  await expect(page.getByTestId('grades-saved')).toBeVisible();
  await shot(page, '03-notenblatt-sekretariat');
  await adminRest(desk, { method: 'PATCH', body: { permissions } });
  await logout(page);

  // back to the default rule
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/pass-rule');
  await page.getByTestId('passrule-mark').fill('60');
  await page.getByTestId('passrule-save').click();
  await expect(page.getByTestId('passrule-saved')).toBeVisible();
});
