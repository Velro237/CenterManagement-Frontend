import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const CLASS = seedId('class:1:A1');
const STUDENT = seedId('profile:student1:1:1');
const BOOK = seedId('book:demo-a1');
const EX = seedId('bookex:10:1');

test.beforeAll(async () => {
  // re-runnable: archive books / assignments from earlier runs
  await adminRest('books?title=like.E2E*', { method: 'PATCH', body: { status: 'archived' } });
  await adminRest(`assignments?class_id=eq.${CLASS}&title=like.E2E*&deleted_at=is.null`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  const active = await adminRest(`app_passes?student_id=eq.${STUDENT}&status=eq.active&select=id`);
  if (active.length === 0) {
    await adminRest('app_passes', {
      method: 'POST',
      body: { centre_id: seedId('centre:1'), student_id: STUDENT, level_id: seedId('level:1:A1'), status: 'active', price: 2500, activated_at: new Date().toISOString(), expires_at: new Date(Date.now() + 30 * 86400000).toISOString() },
    });
  }
});

test('super admin creates a book, imports pages with answer keys, publishes and assigns it', async ({ page }) => {
  await loginEmail(page, 'admin@demo.cm');
  await page.goto('/admin');
  await page.getByTestId('platform-books-open').click();
  await expect(page.getByTestId('platform-books')).toBeVisible();
  await page.getByTestId('book-title').fill('E2E Buch');
  await page.getByTestId('book-level').click();
  await page.getByTestId('book-level-opt-A1').click();
  await page.getByTestId('book-create').click();
  await expect(page.getByTestId('platform-book')).toBeVisible();

  const data = {
    pages: [
      {
        page_no: 5,
        label: 'Lektion 1',
        title: 'Start',
        body: { blocks: [{ type: 'text', text: 'Das ist ein Test.' }] },
        exercises: [{ exercise_no: '1', title: 'Artikel', skill: 'grammar', body: { questions: [{ id: 'q1', type: 'mcq', prompt: '___ Haus', options: ['der', 'das'] }] }, answers: { q1: 1 } }],
      },
    ],
  };
  await page.getByTestId('book-import-json').fill(JSON.stringify(data));
  await page.getByTestId('book-import').click();
  await expect(page.getByTestId('book-import-result')).toBeVisible();
  await expect(page.getByTestId('admin-page-5')).toBeVisible();

  await page.getByTestId('book-status-published').click();
  await page.getByTestId('book-meta-save').click();
  await page.getByTestId('book-assign-level').click();
  await page.getByTestId(`book-assign-level-opt-${seedId('level:1:A1')}`).click();
  await page.getByTestId('book-assign').click();
  await expect(page.getByTestId(`book-assign-${seedId('level:1:A1')}`)).toBeVisible();

  // page editor shows the imported exercise with a complete key
  await page.getByTestId('admin-page-5').click();
  await expect(page.getByTestId('book-page-editor')).toBeVisible();
  await expect(page.getByTestId('page-text')).toHaveValue('Das ist ein Test.');
  await expect(page.getByTestId('admin-ex-1').getByTestId('ex-key-state')).toBeVisible();

  const [b] = await adminRest(`books?title=eq.E2E Buch&status=eq.published&select=id`);
  expect(b).toBeTruthy();
  const keys = await adminRest(`content_items?book_id=eq.${b.id}&select=id,content_answers(answers)`);
  expect(keys).toHaveLength(1);
});

test('teacher assigns a book exercise, the student reads the book and solves it', async ({ page, browser }) => {
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto(`/assignment/new?classId=${CLASS}`);
  await page.getByTestId('mode-exercise').click();
  await page.getByTestId('source-book').click();
  await page.getByTestId(`pick-book-${BOOK}`).click();
  await page.getByTestId('pick-page').fill('10');
  await page.getByTestId('pick-page-load').click();
  // the whole page is preselected; untick exercise 2
  await page.getByTestId(`pick-ex-${seedId('bookex:10:2')}`).click();
  await expect(page.getByTestId('assignment-title')).toHaveValue(/Willkommen A1/);
  await page.getByTestId('assignment-title').fill('E2E Buchaufgabe');
  await page.getByTestId('assignment-save').click();
  await expect(page.getByTestId('assignment-detail')).toBeVisible();
  const id = page.url().split('/assignment/')[1];

  const s = await browser.newPage();
  await loginEmail(s, 'student1@demo.cm');
  await s.getByTestId('tab-learn').click();
  await s.getByTestId(`my-book-${BOOK}`).click();
  await s.getByTestId('toc-10').click();
  await expect(s.getByTestId('book-page-10')).toBeVisible();
  await expect(s.getByTestId(`book-ex-${EX}`)).toBeVisible();

  await s.goto(`/assignment/${id}`);
  await s.getByTestId('gap-q1').fill('heiße');
  await s.getByTestId('opt-q2-0').click();
  await s.getByTestId('exercise-submit').click();
  await expect(s.getByTestId('exercise-result')).toContainText('2/2');

  await page.reload();
  await expect(page.getByTestId('ov-handed-in')).toContainText('1/');
});
