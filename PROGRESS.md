# PROGRESS (frontend)

Master copy with NEXT STEP: backend repo `PROGRESS.md`.

## Done
- M1: Expo SDK 58 app (web/Android/iOS), React Native Paper theme, Supabase client, Edge Function client, i18n (fr/en/de), auth (email + phone OTP), memberships context + role switcher, role-based tabs (sidebar on web), placeholder screens, public `/verify/[token]` route, Jest + RNTL + Playwright set up.

- M2: owner dashboard (income, unpaid, overdue, attendance, pass rate, income by month/level), front-desk dashboard (no income), students list with search + pagination, new student form, student profile (enrolments, fees with status, payments, receipt PDF, documents upload with on-device image compression), payment screen (cash / MTN MoMo / Orange Money, validation), finance tab (overdue list with WhatsApp reminders, recent payments, owner summary), classes list + new class with schedule, levels & prices editor (owner).
- M3: teacher home (today's lessons, to-grade, unmarked sessions, week), my classes, class detail (sessions / students / assignments), one-tap attendance sheet, new assignment, submissions list, grading screen (AI pre-grade card, score + feedback), grading tab, grade book with struggling filter + bulk grade entry, centre exams list + scheduling, module results editor with live <60 % flags.
- M4: student home (class card, level pass card, balance / attendance / to-do stats, next 7 days timetable, assignments with status, grades, announcements; reloads on focus), assignment submission (text, up to 5 photos from camera/library compressed on device, voice recording via expo-audio or audio file, edit before grading, teacher feedback + audio), level pass purchase (MTN MoMo / Orange Money UI, Cameroon phone validation, mock provider, status polling, success/failure/retry), learn tab locked until the pass is active.
- M5: super admin tab (exam sources with status, fetch one/all, pending changes with old → new diff, approve/reject one or all, manual session entry with validation), exam calendar with provider/level/city filters and registration state, target exam with countdown (exams tab + student home), certificate validity warnings (student and centre staff), notifications screen (reminders, mark read) linked from home and "Plus".
- M6: Learn tab (level chips, lessons + skills groups from global and centre layers, lock → level pass, best score), lesson viewer with TTS, exercise player (Hören via expo-speech TTS, Lesen text, MCQ + gap questions, server-scored results with explanations and transcript), Schreiben with AI correction (criteria bars, corrected text, errors, tips, daily remaining), Sprechen practice (chat, AI voice via TTS, web Speech API STT with typed fallback, live corrections, summary, free quota message), mistake notebook, centre content editor (lesson / reading MCQ, book chapter reference) for owners and teachers.
- M7: mock exam runner (`/mock/[id]`: intro, one countdown, module tabs, Lesen/Hören via the exercise player, Schreiben + Sprechen (STT or typing) AI-scored, finish with per-module % and < 60 % flags), "Examens blancs" group in the Learn tab, readiness card on student home (per skill, ready verdict, last mock), readiness column in the teacher grade book, games hub (`/games`: der/die/das from 207 nouns, sentence building, conjugation, dictation with TTS) with server-stored scores and missed items → review cards, review session (`/review`: flashcards from mistakes + cards, Again/Hard/Good/Easy).

## Partial / known issues
- Super admin system-health view (failed fetches, payments, AI cost) comes with M9. Learn tab content arrives in M6. Teacher voice-note feedback recording comes with M6 (playback already works).
- The payment method picker on the pass screen is display-only while the mock provider is active.

## Latest `pnpm test:all`
2026-12-17 02:18 UTC (M7): tsc ok · eslint ok · jest 76 passed · web export ok · e2e 27 passed
