import { expect, test, type Page } from '@playwright/test';

import { adminRest, loginEmail, logout as signOut, seedId } from './helpers';

const SHOTS = process.env.E2E_SHOTS_DIR;
test.use({ deviceScaleFactor: SHOTS ? 2 : 1 });
test.describe.configure({ mode: 'serial' });

const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};
const logout = async (page: Page) => {
  await page.goto('/');
  await signOut(page);
};
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
};
const typed = (offset: number) => day(offset).toLocaleDateString('fr-FR').replaceAll('/', '-');
const fillRow = async (page: Page, student: string, scores: Record<string, string>) => {
  for (const [m, v] of Object.entries(scores)) await page.getByTestId(`exam-${student}-${m}`).fill(v);
};

const centre = seedId('centre:1');
const cls = seedId('class:1:A1');
const desk = `memberships?centre_id=eq.${centre}&profile_id=eq.${seedId('profile:frontdesk1')}&role=eq.front_desk`;
let examId = '';

// Plan an exam, enter results from the exam day on, repeat only the failed module, pass at the second attempt.
test('owner: exam from planning to the passed retake', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.getByTestId('tab-exams').click();
  await page.getByTestId('exam-new').click();
  await page.getByTestId('exam-class').click();
  await page.getByTestId(`exam-class-opt-${cls}`).click();
  await page.getByTestId('exam-type-partial').click();
  await page.getByTestId('exam-title').fill('E2E Partiel');
  await page.getByTestId('exam-start').fill('20:30');
  await page.getByTestId('exam-end').fill('20:00');
  await expect(page.getByTestId('exam-create')).toBeDisabled();
  await page.getByTestId('exam-end').fill('21:30');
  await page.getByTestId('exam-max').fill('100');
  await shot(page, '01-pruefung-planen');
  await page.getByTestId('exam-create').click();

  // planned for a later day: participants, no entry
  await expect(page.getByTestId('exam-rule')).toContainText('60 %');
  await expect(page.getByTestId('exam-results-editor')).toHaveCount(0);
  await shot(page, '02-pruefung-geplant');
  await page.getByTestId('exam-edit').click();
  await page.getByTestId('exam-date').fill(typed(-1));
  await page.getByTestId('exam-create').click();
  await expect(page.getByTestId('exam-results-editor')).toBeVisible();
  examId = page.url().split('/').pop()!;

  const [a, b] = await page.locator('[data-testid^="exam-row-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice('exam-row-'.length)));
  await fillRow(page, a, { lesen: '80', horen: '75', schreiben: '70', sprechen: '90' });
  await fillRow(page, b, { lesen: '95', horen: '90', schreiben: '55', sprechen: '90' });
  await page.getByTestId('exam-save').click();
  await expect(page.getByTestId('exam-saved')).toBeVisible();
  await expect(page.getByTestId(`exam-result-${a}`)).toHaveText('Réussi');
  await expect(page.getByTestId(`exam-result-${b}`)).toHaveText('Non réussi');
  await expect(page.getByTestId(`exam-next-${b}`)).toContainText('Schreiben');
  await page.getByTestId(`exam-row-${a}`).scrollIntoViewIfNeeded();
  await shot(page, '03-ergebnisse');

  // retake: students without a pass are proposed, the failed one is preselected
  await page.getByTestId('exam-retake').click();
  await expect(page.getByTestId(`retake-student-${b}`)).toBeVisible();
  const proposed = await page.locator('[role="checkbox"][data-testid^="retake-student-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice('retake-student-'.length)));
  expect(proposed).toContain(b);
  expect(proposed).not.toContain(a);
  await shot(page, '04-nachpruefung-planen');
  await page.getByTestId('exam-date').fill(typed(0));
  await page.getByTestId('retake-save').click();
  await expect(page).not.toHaveURL(new RegExp(examId));
  await page.reload(); // the first exam stays mounted below; look at the retake alone
  await expect(page.getByTestId(`exam-carried-${b}-lesen`)).toContainText('95');
  await expect(page.getByTestId(`exam-attempt-${b}`)).toContainText('2');
  await expect(page.locator('[data-testid^="exam-row-"]')).toHaveCount(1);
  await page.getByTestId(`exam-${b}-schreiben`).fill('72');
  await page.getByTestId('exam-save').click();
  await expect(page.getByTestId(`exam-result-${b}`)).toHaveText('Réussi');
  await shot(page, '05-nachpruefung-bestanden');
});

test('owner: average rule and repeating the whole exam', async ({ page }) => {
  await loginEmail(page, 'owner1@demo.cm');
  await page.goto('/pass-rule');
  await shot(page, '06-regeln-standard');
  await page.getByTestId('passrule-mode-average').click();
  await expect(page.getByTestId('passrule-min')).toHaveCount(0);
  await page.getByTestId('passrule-scope-whole_exam').click();
  await page.getByTestId('passrule-max-retakes').fill('1');
  await page.getByTestId('passrule-save').click();
  await expect(page.getByTestId('passrule-saved')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('passrule-max-retakes')).toHaveValue('1');
  await expect(page.getByTestId('passrule-min')).toHaveCount(0);
  await shot(page, '07-regeln-durchschnitt');
  await page.getByTestId('passrule-mode-modules').click();
  await page.getByTestId('passrule-scope-failed_modules').click();
  await page.getByTestId('passrule-max-retakes').fill('2');
  await page.getByTestId('passrule-save').click();
  await expect(page.getByTestId('passrule-saved')).toBeVisible();
});

test('front desk: no course planning, no teachers, results only with the right', async ({ page }) => {
  const [{ permissions }] = (await adminRest(`${desk}&select=permissions`)) as { permissions: Record<string, boolean> }[];
  try {
    await adminRest(desk, { method: 'PATCH', body: { permissions: { ...permissions, schedule: false, grades: false } } });
    await loginEmail(page, 'frontdesk1@demo.cm');
    await page.goto('/class/new');
    await expect(page.getByTestId('class-new-denied')).toBeVisible();
    await shot(page, '08-frontdesk-klasse-gesperrt');
    await page.goto('/exams');
    await expect(page.getByTestId(`centre-exam-${examId}`)).toBeVisible();
    await expect(page.getByTestId('exam-new')).toHaveCount(0);
    await page.goto(`/centre-exam/${examId}`);
    await expect(page.getByTestId('exam-readonly')).toBeVisible();
    await expect(page.getByTestId('exam-save')).toHaveCount(0);
    await expect(page.getByTestId('exam-edit')).toHaveCount(0);
    await shot(page, '09-frontdesk-nur-ansicht');
    await page.goto(`/class/${cls}`);
    await expect(page.getByTestId('class-status')).toBeVisible();
    for (const id of ['open-grade-sheet', 'change-schedule', 'open-substitute']) await expect(page.getByTestId(id)).toHaveCount(0);

    // with both rights: exam dates and results, still no courses and no teachers
    await adminRest(desk, { method: 'PATCH', body: { permissions: { ...permissions, schedule: true, grades: true } } });
    await page.goto(`/class/${cls}`);
    await expect(page.getByTestId('open-grade-sheet')).toBeVisible();
    await expect(page.getByTestId('change-schedule')).toBeVisible();
    await expect(page.getByTestId('open-substitute')).toHaveCount(0);
    await page.goto('/class/new');
    await expect(page.getByTestId('class-new-denied')).toBeVisible();
    await page.goto(`/centre-exam/${examId}`);
    await expect(page.getByTestId('exam-save')).toBeVisible();
    await expect(page.getByTestId('exam-edit')).toBeVisible();
  } finally {
    await adminRest(desk, { method: 'PATCH', body: { permissions } });
  }
  await logout(page);
});

// A course that starts in some weeks is "À venir" in the course list, on its page and in the student file.
test('course status follows the dates', async ({ page }) => {
  const [before] = (await adminRest(`classes?id=eq.${cls}&select=start_date,end_date`)) as { start_date: string; end_date: string }[];
  const [e] = (await adminRest(`enrolments?class_id=eq.${cls}&status=eq.active&deleted_at=is.null&select=student_id&limit=1`)) as { student_id: string }[];
  const iso = (n: number) => day(n).toISOString().slice(0, 10);
  try {
    const [c] = (await adminRest(`classes?id=eq.${cls}`, { method: 'PATCH', body: { start_date: iso(50), end_date: iso(120) }, prefer: 'return=representation' })) as { status: string }[];
    expect(c.status).toBe('planned');
    await loginEmail(page, 'owner1@demo.cm');
    await page.goto(`/class/${cls}`);
    await expect(page.getByTestId('class-status')).toHaveText('À venir');
    await page.goto(`/student/${e.student_id}`);
    const course = page.locator('[data-testid^="course-"]').filter({ hasText: 'À venir' }).first();
    await expect(course).toBeVisible();
    await course.scrollIntoViewIfNeeded();
    await shot(page, '10-status-beginnt-noch');
  } finally {
    const [c] = (await adminRest(`classes?id=eq.${cls}`, { method: 'PATCH', body: before, prefer: 'return=representation' })) as { status: string }[];
    expect(c.status).toBe('active');
  }
});
