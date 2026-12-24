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

/** Settle the open fees of a student's course (service role), e.g. before a certificate or the next level. */
export async function payCourse(studentId: string, classId: string) {
  const [e] = (await adminRest(`enrolments?student_id=eq.${studentId}&class_id=eq.${classId}&deleted_at=is.null&select=id,centre_id`)) as { id: string; centre_id: string }[];
  const open = (await adminRest(`fee_balances?enrolment_id=eq.${e.id}&balance=gt.0&select=fee_id,balance`)) as { fee_id: string; balance: number }[];
  for (const f of open)
    await adminRest('payments', { method: 'POST', body: { centre_id: e.centre_id, student_id: studentId, fee_id: f.fee_id, amount: f.balance, method: 'cash', paid_at: new Date().toISOString() } });
}

/** New student form: the required personal data besides name and phone (date of birth, gender). */
export async function fillPersonal(page: Page) {
  await page.getByTestId('student-dob').fill('12-03-2002');
  await page.getByTestId('student-gender-f').click();
}

/** Student file: open one of its tabs (overview, school, attendance, exams, payments, family, history, documents). */
export async function studentTab(page: Page, tab: string) {
  await page.getByTestId(`student-tab-${tab}`).click();
}

/** Re-runs: a contact from an earlier run belongs to a person already; confirm that it is the same one. */
export async function confirmKnown(page: Page) {
  await page.getByTestId('known-person-yes').click({ timeout: 2500 }).catch(() => undefined);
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

// Local Supabase (public demo keys of the local stack only; override via env for other stacks)
export const SUPABASE_URL = process.env.E2E_SUPABASE_URL || 'http://127.0.0.1:54321';
const SERVICE_KEY =
  process.env.E2E_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

/** Service-role REST call used only to arrange test data (e.g. reset a pass between runs). */
export async function adminRest(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: init.method ?? 'GET',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: init.prefer ?? 'return=representation',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path}: ${res.status} ${await res.text()}`);
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}

export const FUNCTIONS_URL = process.env.E2E_FUNCTIONS_URL || 'http://127.0.0.1:54331/functions/v1';

/** Runs the notification dispatcher once (what pg_cron does every minute in production). */
export async function runNotifyDispatch(): Promise<{ claimed: number; sent: number; retry: number; failed: number }> {
  const res = await fetch(`${FUNCTIONS_URL}/notify-dispatch`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ limit: 200 }),
  });
  if (!res.ok) throw new Error(`notify-dispatch: ${res.status} ${await res.text()}`);
  return res.json();
}

/** 1×1 PNG for upload tests. */
export const TINY_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
