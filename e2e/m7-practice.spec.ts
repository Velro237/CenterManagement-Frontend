import { expect, type Page, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

const STUDENT = seedId('profile:student1:1:1');
const MOCK_A1 = seedId('content:mock-a1-1');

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

test.beforeAll(async () => {
  await ensurePass();
  // re-runnable: close earlier attempts and clear game cards of the demo student
  await adminRest(`mock_attempts?profile_id=eq.${STUDENT}`, { method: 'PATCH', body: { deleted_at: new Date().toISOString() } });
  await adminRest(`review_cards?profile_id=eq.${STUDENT}`, { method: 'DELETE' });
  // home readiness follows the target exam level (M5); without a target it uses the class level (A1)
  await adminRest(`target_exams?profile_id=eq.${STUDENT}`, { method: 'DELETE' });
});

test('student takes an A1 mock exam: Lesen auto-scored, Schreiben AI-scored, result flags modules < 60 %', async ({ page }) => {
  await openLearn(page);
  await page.getByTestId(`learn-item-${MOCK_A1}`).click();
  await expect(page.getByTestId('mock-intro')).toContainText('80 min');
  await page.getByTestId('mock-start').click();
  await expect(page.getByText(/Temps restant \d+:\d\d/)).toBeVisible();
  await page.getByTestId('mock-tab-lesen').click();
  for (const [q, o] of [['q1', 1], ['q2', 1], ['q3', 1], ['q4', 1], ['q5', 0]] as const) await page.getByTestId(`opt-${q}-${o}`).click();
  await page.getByTestId('exercise-submit').click();
  await expect(page.getByTestId('mock-done-lesen')).toContainText('100 %');
  await page.getByTestId('mock-tab-schreiben').click();
  await page.getByTestId('mock-writing-input').fill('Liebe Ines, am Samstag habe ich Geburtstag. Die Party ist bei mir zu Hause in Bonamoussadi, um 18 Uhr. Kannst du bitte Musik und Getränke mitbringen? Ich freue mich! Viele Grüße, Clarisse');
  await page.getByTestId('mock-writing-submit').click();
  await expect(page.getByTestId('mock-done-schreiben')).toContainText('%');
  await page.getByTestId('mock-finish').click();
  await expect(page.getByTestId('mock-finished')).toContainText('Résultat');
  await expect(page.getByTestId('mock-score-horen')).toContainText('< 60 %');
  await expect(page.getByTestId('mock-score-lesen')).toContainText('OK');
  await expect(page.getByTestId('mock-low')).toBeVisible();
  // readiness now reflects the mock on the home screen
  await page.goto('/home');
  // Lesen = 0.6 × mock (100 %) + 0.4 × recent practice, so ≥ 60 % whatever earlier specs practised
  await expect(page.getByTestId('readiness-lesen')).toContainText(/([6-9]\d|100) %/);
  await expect(page.getByTestId('readiness-card')).toContainText('Dernier examen blanc');
});

test('student plays der/die/das (one deliberate mistake) and reviews the new card', async ({ page }) => {
  await openLearn(page);
  await page.getByTestId('open-games').click();
  await page.getByTestId('game-der_die_das').click();
  const nouns = (await import('../src/content/nouns')).NOUNS;
  for (let k = 0; k < 10; k++) {
    const noun = (await page.getByTestId('ddd-noun').innerText()).trim();
    const n = nouns.find((x) => x.noun === noun)!;
    const pick = k === 0 ? (['der', 'die', 'das'] as const).find((a) => a !== n.article)! : n.article;
    await page.waitForTimeout(450); // the server rejects implausibly fast rounds
    await page.getByTestId(`ddd-${pick}`).click();
  }
  await expect(page.getByTestId('game-result')).toContainText('9/10');
  await expect(page.getByTestId('game-cards')).toContainText('1 carte');
  await page.goto('/review');
  await expect(page.getByTestId('review-card')).toBeVisible();
  const before = await page.getByTestId('review-progress').innerText();
  const total = Number(before.split('/')[1]);
  for (let k = 0; k < total; k++) {
    await page.getByTestId('review-show').click();
    await page.getByTestId('review-good').click();
  }
  await expect(page.getByText(/Session terminée/)).toBeVisible();
});
