import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, logout, seedId } from './helpers';

// P2-10: the teacher gives book homework for the next lesson; the student answers in the app, gets the score at once and
// the key only after the deadline; the owner imports keys from a CSV file; the front desk sees books but never keys;
// B (module off) sees nothing.

test('A: homework from the book, auto-graded, key after the deadline', async ({ page }) => {
  // the student's current course (A1 Batch 1, or A2 Batch 2 once the assessment e2e promoted them) and its teacher
  const [enr] = (await adminRest(
    `enrolments?student_id=eq.${seedId('profile:studentA:A1:1')}&status=eq.active&deleted_at=is.null&select=class_id&order=created_at.desc&limit=1`,
  )) as {
    class_id: string;
  }[];
  const classId = enr.class_id;
  const inA1 = classId === seedId('class:A:A1');
  await loginEmail(page, inA1 ? 'teacher.a@demo.cm' : 'teacher.a2@demo.cm');
  await page.goto(`/class/${classId}`);
  await page.getByTestId('class-tab-assignments').click();
  await page.getByTestId('book-homework-new').click();
  if (inA1)
    await expect(page.getByTestId('hw-book')).toContainText('Menschen A1'); // the book of the course level is preselected
  else {
    await page.getByTestId('hw-book').click();
    await page.getByTestId(`hw-book-opt-${seedId('tb:A:A1')}`).click();
  }
  await page.getByTestId('hw-lesson').click();
  await page.getByTestId(`hw-lesson-opt-${seedId('tbl:A:A1:2')}`).click();
  await page.getByTestId('hw-ex-1').click();
  await page.getByTestId('hw-ex-2b').click();
  await page.getByTestId('hw-create').click();
  await expect(page.getByTestId('assignment-detail')).toBeVisible();
  await expect(page.getByTestId('book-key-1-1')).toContainText('heiße'); // teachers see the key
  const [hw] = (await adminRest(`assignments?class_id=eq.${classId}&type=eq.book&order=created_at.desc&limit=1&select=id,due_at`)) as {
    id: string;
    due_at: string;
  }[];
  expect(new Date(hw.due_at).getTime()).toBeGreaterThan(Date.now()); // next lesson
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'student.a@demo.cm');
  await page.goto(`/assignment/${hw.id}`);
  await page.getByTestId('book-input-1-1').fill('heisse');
  await page.getByTestId('book-input-1-2').fill('kommst');
  await page.getByTestId('book-input-1-3').fill('wohnt');
  await page.getByTestId('book-input-1-4').fill('arbeitet');
  await page.getByTestId('book-opt-2b-1-richtig').click();
  await page.getByTestId('book-opt-2b-2-richtig').click();
  await page.getByTestId('book-opt-2b-3-falsch').click();
  await expect(page.getByTestId('book-key-1-1')).toHaveCount(0);
  await page.getByTestId('book-submit').click();
  await expect(page.getByTestId('book-score')).toContainText('5/7');
  await expect(page.getByTestId('book-key-1-4')).toHaveCount(0); // key hidden before the deadline

  await adminRest(`assignments?id=eq.${hw.id}`, { method: 'PATCH', body: { due_at: new Date(Date.now() - 60_000).toISOString() } });
  await page.reload();
  await expect(page.getByTestId('book-key-1-4')).toContainText('arbeite');
  await expect(page.getByTestId('book-key-2b-2')).toContainText('falsch');
  await expect(page.getByTestId('book-key-1-1')).toHaveCount(0); // right answers need no key
});

test('A: owner imports keys from a CSV file; the front desk never sees keys', async ({ page }) => {
  await loginEmail(page, 'owner.a@demo.cm');
  await page.goto('/more');
  await page.getByTestId('more-textbooks').click();
  await page.getByTestId('textbook-Menschen B1').click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('textbook-import').click();
  await (
    await chooser
  ).setFiles({
    name: 'menschen-b1-l5.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Lektion;Übung;Seite;Nr;Lösung\n5;1;40;1;weil\n5;1;40;2;obwohl | obgleich\n5;2;41;1;hätte\n'),
  });
  await expect(page.getByTestId('textbook-import-msg')).toContainText('3');
  await page.getByTestId('lesson-toggle-5').click();
  await expect(page.getByTestId('ex-1')).toContainText('2');
  await page.goto('/home');
  await logout(page);

  await loginEmail(page, 'frontdesk.a@demo.cm');
  await page.goto(`/textbook/${seedId('tb:A:B1')}`);
  await page.getByTestId('lesson-toggle-1').click();
  await expect(page.getByTestId('ex-1')).toBeVisible();
  await expect(page.getByTestId('ex-1-edit')).toHaveCount(0);
  await expect(page.getByTestId('textbook-import')).toHaveCount(0);
  await adminRest(`textbook_lessons?textbook_id=eq.${seedId('tb:A:B1')}&no=eq.5&select=id`).then(async (rows) => {
    for (const l of rows as { id: string }[]) {
      const ex = (await adminRest(`textbook_exercises?lesson_id=eq.${l.id}&select=id`)) as { id: string }[];
      for (const x of ex) await adminRest(`textbook_keys?exercise_id=eq.${x.id}`, { method: 'DELETE' });
      await adminRest(`textbook_exercises?lesson_id=eq.${l.id}`, { method: 'DELETE' });
      await adminRest(`textbook_lessons?id=eq.${l.id}`, { method: 'DELETE' });
    }
  });
});

test('B: module off – no textbooks, no book homework', async ({ page }) => {
  await loginEmail(page, 'owner.b@demo.cm');
  await page.goto('/more');
  await expect(page.getByTestId('more-screen')).toBeVisible();
  await expect(page.getByTestId('more-textbooks')).toHaveCount(0);
  await page.goto(`/class/${seedId('class:B:A1')}`);
  await page.getByTestId('class-tab-assignments').click();
  await expect(page.getByTestId('assignment-new')).toBeVisible();
  await expect(page.getByTestId('book-homework-new')).toHaveCount(0);
});
