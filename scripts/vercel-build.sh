#!/usr/bin/env bash
# Web build on Vercel (see vercel.json and DEPLOY.md).
# Expo inlines only EXPO_PUBLIC_* at build time. The Supabase integration on Vercel sets
# NEXT_PUBLIC_SUPABASE_* / SUPABASE_*, so those are used when the EXPO_PUBLIC_* values are not set.
set -euo pipefail

export EXPO_PUBLIC_SUPABASE_URL="${EXPO_PUBLIC_SUPABASE_URL:-${NEXT_PUBLIC_SUPABASE_URL:-${SUPABASE_URL:-}}}"
export EXPO_PUBLIC_SUPABASE_ANON_KEY="${EXPO_PUBLIC_SUPABASE_ANON_KEY:-${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-${NEXT_PUBLIC_SUPABASE_ANON_KEY:-${SUPABASE_PUBLISHABLE_KEY:-${SUPABASE_ANON_KEY:-}}}}}"
# Values pasted into the dashboard or piped into `vercel env add` can carry a line break.
EXPO_PUBLIC_SUPABASE_URL="$(printf '%s' "$EXPO_PUBLIC_SUPABASE_URL" | tr -d '\r\n ')"
EXPO_PUBLIC_SUPABASE_ANON_KEY="$(printf '%s' "$EXPO_PUBLIC_SUPABASE_ANON_KEY" | tr -d '\r\n ')"

if [ -z "$EXPO_PUBLIC_SUPABASE_URL" ] || [ -z "$EXPO_PUBLIC_SUPABASE_ANON_KEY" ]; then
  echo "Missing Supabase URL or publishable key: set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in Vercel." >&2
  exit 1
fi

export EXPO_PUBLIC_FUNCTIONS_URL="${EXPO_PUBLIC_FUNCTIONS_URL:-${EXPO_PUBLIC_SUPABASE_URL%/}/functions/v1}"
if [ -z "${EXPO_PUBLIC_APP_URL:-}" ]; then
  if [ "${VERCEL_ENV:-}" = "production" ] && [ -n "${VERCEL_PROJECT_PRODUCTION_URL:-}" ]; then
    export EXPO_PUBLIC_APP_URL="https://${VERCEL_PROJECT_PRODUCTION_URL}"
  elif [ -n "${VERCEL_URL:-}" ]; then
    export EXPO_PUBLIC_APP_URL="https://${VERCEL_URL}"
  fi
fi

echo "Building web app for ${EXPO_PUBLIC_SUPABASE_URL} (app URL: ${EXPO_PUBLIC_APP_URL:-default})"
EXPO_OFFLINE=1 npx expo export -p web
