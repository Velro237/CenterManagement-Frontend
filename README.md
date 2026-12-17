# CenterManagement – app (web, Android, iOS)

Expo (React Native + TypeScript + Expo Router) app for the CenterManagement platform for German-language centres in Cameroon. One app for every role: the login and the active role decide what you see. Backend: **CenterManagement-Backend** repo (Supabase).

- Choices: [DECISIONS.md](DECISIONS.md) · Status: [PROGRESS.md](PROGRESS.md)

## Setup
```bash
pnpm install
cp .env.example .env.local     # adjust URLs (defaults target the local backend)
```
Start the backend first (in the backend repo): `supabase start`, `pnpm db:reset`, `pnpm functions:dev`.

## Run
```bash
pnpm web          # http://localhost:8081
pnpm android      # Expo Go / dev build (set EXPO_PUBLIC_SUPABASE_URL to your computer's LAN IP)
pnpm ios
```
Native modules used (image picker, audio, speech) are part of Expo Go; speech recognition on native needs a dev build (see DECISIONS).

## Environment variables
See [.env.example](.env.example). All `EXPO_PUBLIC_*` values end up in the client bundle: never put secrets there.

## Tests
```bash
pnpm test:all     # tsc + eslint + jest + web export + Playwright E2E (needs local backend)
pnpm typecheck
pnpm lint
pnpm test         # jest
pnpm build:web && pnpm test:e2e
pnpm sync-types   # after backend schema changes
```

## Demo logins
Password for all: `Demo1234!` · Phone OTP code: `123456`

| role | login |
|---|---|
| Super admin | admin@demo.cm |
| Owner (Deutschzentrum Bastos, Yaoundé) | owner1@demo.cm · phone 6 90 00 00 01 |
| Front desk | frontdesk1@demo.cm |
| Teacher (A1 + B1) | teacher1a@demo.cm · phone 6 90 00 00 02 |
| Teacher (A2) | teacher1b@demo.cm |
| Student (A1) | student1@demo.cm · phone 6 90 00 00 03 |
| Centre 2 (Douala) / centre 3 (Yaoundé) | owner2@demo.cm, frontdesk2@…, teacher2a@…, student2@… (and …3@) |
