import { defineConfig, devices } from '@playwright/test';

/**
 * E2E smoke tests against the exported web app + local Supabase (seeded).
 * Prereqs: backend `supabase start` + `pnpm functions:dev` (see README).
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:8081',
    trace: 'off',
    viewport: { width: 1280, height: 800 },
    locale: 'fr-FR',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node scripts/serve-dist.js',
    url: 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
