# DEPLOY (app)

The backend (Supabase, Edge Functions, cron, payment providers) is described in the backend repo `DEPLOY.md`. This file covers the Android app (EAS) and the web app.

## Environment

Only public values go into the app (`EXPO_PUBLIC_*` is bundled into the client). RLS protects the data.

| Variable | Value |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | project anon / publishable key |
| `EXPO_PUBLIC_FUNCTIONS_URL` | `https://<ref>.supabase.co/functions/v1` |
| `EXPO_PUBLIC_APP_URL` | web app URL (certificate links) |

For EAS builds set them per environment (`preview`, `production`) on expo.dev or with
`npx eas-cli@latest env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value https://<ref>.supabase.co --visibility plaintext`.

## Android (EAS)

```bash
npx eas-cli@latest login
npx eas-cli@latest init                                       # once: links the project, writes extra.eas.projectId into app.json
npx eas-cli@latest build -p android --profile preview     # APK for testers (install directly)
npx eas-cli@latest build -p android --profile production     # AAB for Google Play, version code increased automatically
npx eas-cli@latest submit -p android --profile production     # to the internal track as a draft
```

Profiles are in `eas.json`. Package id `cm.centermanagement.app`. The Play Store splits the AAB per CPU type, so low-end phones download only their part.

## Web

```bash
EXPO_OFFLINE=1 npx expo export -p web            # writes dist/
node scripts/bundle-budget.js                    # first-visit JS must stay under 700 KB gzipped
```
**Vercel** (project `centermanagement-frontend`): `vercel.json` sets install, build (`scripts/vercel-build.sh`), output `dist` and the single-page fallback. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` for Production and Preview (the Supabase integration's `NEXT_PUBLIC_SUPABASE_*` also work). `EXPO_PUBLIC_APP_URL` defaults to the production domain. Every push builds a preview; the production branch builds the live site.

Serve `dist/` from any static host (Netlify, Cloudflare Pages, S3 + CloudFront) with a fallback of every unknown path to `index.html` (single-page app). Use HTTPS. Long cache headers for `/_expo/static/*`, no cache for `index.html`.

## CI

`.github/workflows/ci.yml`:
- `checks` on every push / PR: tsc, eslint, Jest, web export, bundle budget.
- `e2e`: Playwright against a local backend checked out from the backend repo. Needs the repository secret `BACKEND_REPO_TOKEN` (a fine-grained token with read access to `centermanagement-backend`); without it the job is skipped with a notice. Also runs nightly.

## Low-end Android

- First-visit JS 646 KB gzipped (was 800 KB): English and German translations load only when chosen, and only the icon family the app uses is bundled. CI fails when the budget is exceeded.
- Long lists are paginated on the server (`PAGE_SIZE`) and recycle rows (`FlatList` with a small render window).
- Photos are compressed on the phone before upload (`uploadFile`).
