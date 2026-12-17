# Decisions (frontend)

- **Expo SDK 58 + Expo Router**, one codebase for web, Android, iOS. Routes in `src/app/`; tab routes in `src/app/(app)/`, detail screens pushed on the root stack (`src/app/student/[id].tsx` etc.) so tabs stay flat.
- **UI library: React Native Paper (MD3).** Picked over Tamagui/NativeWind because it needs no Babel/Metro plugins, works on web and in Jest out of the box, has accessible, large-tap-target components and is very widely used. Theme in `src/theme.ts`.
- **Navigation per role:** `src/navigation/roles.ts` (`TABS_BY_ROLE`) decides visible tabs; hidden tabs get `href: null`. This is UX only — the database enforces permissions with RLS. Wide screens (≥ 900 px, i.e. web/tablet) render the tab bar as a left sidebar (`tabBarPosition: 'left'`), phones get bottom tabs.
- **Role switcher:** a user may have several memberships (centre × role). The active one is stored in AsyncStorage (`cm.activeMembership`) and can be changed under "Plus".
- **Data access:** Supabase JS client directly against tables/RPCs (RLS), plus `callFunction()` for Edge Functions with a configurable base URL (`EXPO_PUBLIC_FUNCTIONS_URL`), so local dev can use the host-Deno functions server. No server state library: a small `useAsync` hook keeps the dependency list short.
- **i18n:** i18next + react-i18next, French default, English and German. Strings in `src/i18n/locales/*.json`. The profile language (if set) is applied on login.
- **Money/dates:** `formatXAF` → `2 500 FCFA`; dates `dd/mm/yyyy` (French) via `src/lib/format.ts` (no Intl dependency, consistent on old Android WebViews/Hermes).
- **Testing:** Jest (`jest-expo`) + React Native Testing Library for units/components; `expo-router/testing-library` for navigation tests. Playwright runs against the static web export (`expo export -p web`, served by `scripts/serve-dist.js`) and the local seeded backend.
- **Types:** `src/types/database.ts` is copied from the backend by `scripts/sync-types.sh`; the source commit is recorded in `src/types/SYNCED_FROM.json`.
- **Level pass flow:** the app never confirms a payment itself. It calls `level-pass` (start), then polls `level-pass` (status) every 1.5 s for up to 60 s; activation happens only through the provider webhook on the backend.
- **Audio:** `expo-audio` (`useAudioRecorder`, HIGH_QUALITY preset, m4a on native, webm/blob on web) for voice answers; audio files can also be picked. Files go to the private `submissions` bucket under `<centre>/<profile>/`.
- **E2E data setup** uses the local stack's public service-role demo key (`e2e/helpers.ts adminRest`, override with `E2E_SERVICE_ROLE_KEY`) only to arrange data (e.g. reset a pass between runs); assertions go through the UI.
- **Exam calendar** reads `official_exam_sessions` directly (RLS shows only published rows to non-admins). Registration state (`not_open`/`open`/`closing` ≤ 3 days/`closed`) is computed client-side by `registrationStatus()` (unit tested); the target card uses the server value.
- **Notification texts** are built client-side from `type` + `payload` (`notificationText`), so the server stores no language-specific strings and the user's UI language applies.
- **Speech:** `src/lib/speech.ts` wraps expo-speech (TTS, de-DE) and the Web Speech API (STT). Components take `tts`/`client` props so they are unit-testable without audio.
- **E2E re-runnability:** specs reset the data they depend on through `adminRest` (pass, target exam, speaking sessions) so the suite passes on repeated runs without a DB reset.
