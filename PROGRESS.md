# PROGRESS (frontend)

Master copy with NEXT STEP: backend repo `PROGRESS.md`.

## Done
- M1: Expo SDK 58 app (web/Android/iOS), React Native Paper theme, Supabase client, Edge Function client, i18n (fr/en/de), auth (email + phone OTP), memberships context + role switcher, role-based tabs (sidebar on web), placeholder screens, public `/verify/[token]` route, Jest + RNTL + Playwright set up.

- M2: owner dashboard (income, unpaid, overdue, attendance, pass rate, income by month/level), front-desk dashboard (no income), students list with search + pagination, new student form, student profile (enrolments, fees with status, payments, receipt PDF, documents upload with on-device image compression), payment screen (cash / MTN MoMo / Orange Money, validation), finance tab (overdue list with WhatsApp reminders, recent payments, owner summary), classes list + new class with schedule, levels & prices editor (owner).

## Partial / known issues
- Teacher/student/admin tabs are placeholders until M3–M5.

## Latest `pnpm test:all`
2026-12-17 01:05 UTC (M2): tsc ok · eslint ok · jest 24 passed · web export ok · e2e 11 passed
