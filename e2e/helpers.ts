import { createHash } from 'crypto';

import { expect, type Page } from '@playwright/test';

export const DEMO_PASSWORD = 'Demo1234!';

export async function loginEmail(page: Page, email: string) {
  await page.goto('/login');
  await page.getByTestId('login-email').fill(email);
  await page.getByTestId('login-password').fill(DEMO_PASSWORD);
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('tab-home')).toBeVisible();
}

export async function logout(page: Page) {
  await page.getByTestId('tab-more').click();
  await page.getByTestId('sign-out').click();
  await expect(page.getByTestId('login-submit')).toBeVisible();
}

/** Deterministic seed ids (same as backend supabase/seed.sql: md5('seed:' || label)::uuid). */
export function seedId(label: string): string {
  const h = createHash('md5').update(`seed:${label}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
