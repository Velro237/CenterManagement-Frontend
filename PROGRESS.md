# PROGRESS (frontend)

Master copy with NEXT STEP: backend repo `PROGRESS.md`.

## Done
- M1: Expo SDK 58 app (web/Android/iOS), React Native Paper theme, Supabase client, Edge Function client, i18n (fr/en/de), auth (email + phone OTP), memberships context + role switcher, role-based tabs (sidebar on web), placeholder screens, public `/verify/[token]` route, Jest + RNTL + Playwright set up.

- M2: owner dashboard (income, unpaid, overdue, attendance, pass rate, income by month/level), front-desk dashboard (no income), students list with search + pagination, new student form, student profile (enrolments, fees with status, payments, receipt PDF, documents upload with on-device image compression), payment screen (cash / MTN MoMo / Orange Money, validation), finance tab (overdue list with WhatsApp reminders, recent payments, owner summary), classes list + new class with schedule, levels & prices editor (owner).
- M3: teacher home (today's lessons, to-grade, unmarked sessions, week), my classes, class detail (sessions / students / assignments), one-tap attendance sheet, new assignment, submissions list, grading screen (AI pre-grade card, score + feedback), grading tab, grade book with struggling filter + bulk grade entry, centre exams list + scheduling, module results editor with live <60 % flags.

## Partial / known issues
- Student/admin tabs are placeholders until M4–M5. Teacher voice-note feedback comes with audio recording (M4/M6).

## Latest `pnpm test:all`
2026-12-17 01:16 UTC (M3): tsc ok · eslint ok · jest 31 passed · web export ok · e2e 15 passed
