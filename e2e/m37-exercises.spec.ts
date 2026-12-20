import { expect, test } from '@playwright/test';

import { adminRest, loginEmail, seedId } from './helpers';

/** Übungen tab: platform grammar / vocab / Gesamttest per level, separate from the centre's course. */
test('student practises a free A1 grammar topic in Übungen', async ({ page }) => {
  // clean slate for the demo student's Übungen attempts
  await adminRest(`content_attempts?profile_id=eq.${seedId('profile:student1:1:1')}&item_id=eq.${seedId('content:u-a1-praesens')}`, { method: 'DELETE' });
  await loginEmail(page, 'student1@demo.cm');
  await page.getByTestId('tab-exercises').click();
  await expect(page.getByTestId('exercises-intro')).toBeVisible();
  await expect(page.getByTestId('exercises-level-A1')).toBeVisible();
  await expect(page.getByText('Gesamttest A1')).toBeVisible();
  // the Learn tab no longer lists the platform's grammar drills
  const topic = page.getByTestId(`exercise-${seedId('content:u-a1-praesens')}`);
  await topic.click();
  await expect(page.getByTestId('exercise-rule')).toBeVisible();
  const gaps: Record<string, string> = { q1: 'wohne', q2: 'lernst', q3: 'arbeitet', q4: 'hören', q5: 'kommt', q6: 'spielen' };
  for (const [q, v] of Object.entries(gaps)) await page.getByTestId(`gap-${q}`).fill(v);
  await page.getByTestId('opt-q7-1').click();
  await page.getByTestId('opt-q8-0').click();
  await page.getByTestId('exercise-submit').click();
  await expect(page.getByTestId('exercise-result')).toContainText('8/8');
  await page.goBack();
  await expect(page.getByTestId('exercises-progress')).toContainText(/A1/);
  await expect(topic).toContainText('100 %');
});
