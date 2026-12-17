import { expect, type Page, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const STUDENT = seedId('profile:student1:1:1');
const cid = (slug: string) => seedId(`content:${slug}`);

async function ensurePass() {
  const active = await adminRest(`app_passes?student_id=eq.${STUDENT}&status=eq.active&select=id`);
  if (active.length === 0) {
    await adminRest('app_passes', {
      method: 'POST',
      body: { centre_id: seedId('centre:1'), student_id: STUDENT, level_id: seedId('level:1:A1'), status: 'active', price: 2500, activated_at: new Date().toISOString(), expires_at: new Date(Date.now() + 30 * 86400000).toISOString() },
    });
  }
}
async function openLearn(page: Page) {
  await loginEmail(page, 'student1@demo.cm');
  await page.getByTestId('tab-learn').click();
  await expect(page.getByTestId('learn-screen')).toBeVisible();
}

test('student does a free Lesen exercise and gets a server-side score', async ({ page }) => {
  await openLearn(page);
  await page.getByTestId(`learn-item-${cid('l-a1-anzeige')}`).click();
  await expect(page.getByTestId('lesen-text')).toContainText('Junior');
  await page.getByTestId('opt-q1-1').click();
  await page.getByTestId('opt-q2-0').click();
  await page.getByTestId('opt-q3-2').click();
  await page.getByTestId('exercise-submit').click();
  await expect(page.getByTestId('exercise-result')).toContainText('Score : 2/3');
});

test('student gets an AI correction for a Schreiben task and finds the mistakes in the notebook', async ({ page }) => {
  await openLearn(page);
  await page.getByTestId(`learn-item-${cid('s-a1-vorstellen')}`).click();
  await page.getByTestId('writing-input').fill('ich heiße Clarisse. Ich habe 22 Jahre. Ich wohne in Douala und ich spreche Französisch und Englisch. Am Wochenende habe ich nach Kribi gefahren');
  await page.getByTestId('writing-correct').click();
  await expect(page.getByTestId('writing-feedback')).toContainText('/20');
  await expect(page.getByTestId('writing-corrected')).toContainText('Ich bin 22 Jahre alt');
  await expect(page.getByTestId('writing-error').first()).toBeVisible();
  await page.goto('/mistakes');
  await expect(page.getByTestId('mistakes-screen')).toBeVisible();
  await expect(page.getByText('Ich bin 22 Jahre alt').first()).toBeVisible();
});

test('student practises speaking (typed answers), sees corrections and the summary', async ({ page }) => {
  await adminRest(`speaking_sessions?profile_id=eq.${STUDENT}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  await openLearn(page);
  await page.getByTestId(`learn-item-${cid('t-a1-vorstellen')}`).click();
  await page.getByTestId('speaking-start').click();
  await expect(page.getByTestId('bubble-ai').first()).toContainText('?');
  await page.getByTestId('speaking-input').fill('Ich heiße Clarisse und ich komme aus Bamenda.');
  await page.getByTestId('speaking-input').press('Enter');
  await expect(page.getByTestId('bubble-ai')).toHaveCount(2);
  await page.getByTestId('speaking-input').fill('Ich habe 22 Jahre.');
  await page.getByTestId('speaking-input').press('Enter');
  await expect(page.getByTestId('bubble-correction')).toContainText('alt');
  await page.getByTestId('speaking-finish').click();
  await expect(page.getByTestId('speaking-summary')).toContainText('/100');
});

test('teacher adds centre content; a student with a pass sees it in the centre layer', async ({ page }) => {
  const title = `Quiz du centre ${Date.now()}`;
  await loginEmail(page, 'teacher1a@demo.cm');
  await page.goto('/content');
  await page.getByTestId('content-new').click();
  await page.getByTestId('ce-title').fill(title);
  await page.getByTestId('ce-bookref').fill('Leçon 4');
  await page.getByTestId('ce-text').fill('Paul wohnt in Buea. Er arbeitet in einer Bank.');
  await page.getByTestId('ce-q0').fill('Wo arbeitet Paul?');
  await page.getByTestId('ce-q0-o0').fill('In einer Schule');
  await page.getByTestId('ce-q0-o1').fill('In einer Bank');
  await page.getByTestId('ce-q0-correct-1').click();
  await page.getByTestId('ce-save').click();
  await expect(page.getByTestId('centre-content')).toContainText(title);

  await ensurePass();
  await page.goto('/more');
  await page.getByTestId('sign-out').click();
  await expect(page.getByTestId('login-submit')).toBeVisible();
  await openLearn(page);
  await expect(page.getByText(title)).toBeVisible();
  await page.getByText(title).click();
  await page.getByTestId('opt-q1-1').click();
  await page.getByTestId('exercise-submit').click();
  await expect(page.getByTestId('exercise-result')).toContainText('Score : 1/1');
});
