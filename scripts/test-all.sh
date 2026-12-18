#!/usr/bin/env bash
# Runs every frontend check: types, lint, unit/component tests, web export, Playwright E2E.
# E2E requires the backend running locally (supabase start + pnpm functions:dev in the backend repo).
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
summary=()
strip() { sed 's/\x1b\[[0-9;]*m//g'; }

echo "=== tsc --noEmit"
if npx tsc --noEmit; then summary+=("tsc: ok"); else summary+=("tsc: FAIL"); fail=1; fi

echo "=== eslint"
if npx eslint . --max-warnings=0; then summary+=("eslint: ok"); else summary+=("eslint: FAIL"); fail=1; fi

echo "=== jest"
npx jest --ci 2>&1 | strip | tee /tmp/cm-jest.log | grep -E "Tests:|Suites:|✕" || true
if grep -qE "Tests:.*failed" /tmp/cm-jest.log || ! grep -qE "Tests:" /tmp/cm-jest.log; then summary+=("jest: FAIL ($(grep -E 'Tests:' /tmp/cm-jest.log))"); fail=1; else summary+=("jest: $(grep -E 'Tests:' /tmp/cm-jest.log | sed 's/Tests: *//')"); fi

echo "=== expo export (web)"
if EXPO_OFFLINE=1 CI=1 npx expo export -p web >/tmp/cm-export.log 2>&1; then summary+=("web export: ok"); else tail -20 /tmp/cm-export.log; summary+=("web export: FAIL"); fail=1; fi

echo "=== bundle budget (low-end Android)"
if node scripts/bundle-budget.js | tee /tmp/cm-budget.log; then summary+=("bundle: $(grep -oE 'initial JS: [0-9]+ KB' /tmp/cm-budget.log | sed 's/initial JS: //') gz initial"); else summary+=("bundle: FAIL"); fail=1; fi

echo "=== playwright e2e"
if curl -sf -o /dev/null "${EXPO_PUBLIC_SUPABASE_URL:-http://127.0.0.1:54321}/auth/v1/health"; then
  npx playwright test --trace off 2>&1 | strip | tee /tmp/cm-e2e.log | grep -E "✘|passed|failed|flaky" || true
  if grep -qE "[0-9]+ failed" /tmp/cm-e2e.log || ! grep -qE "[0-9]+ passed" /tmp/cm-e2e.log; then summary+=("e2e: FAIL ($(grep -oE '[0-9]+ (passed|failed)' /tmp/cm-e2e.log | tr '\n' ' '))"); fail=1; else summary+=("e2e: $(grep -oE '[0-9]+ passed' /tmp/cm-e2e.log | tail -1)"); fi
else
  summary+=("e2e: SKIPPED (backend not running)"); fail=1
fi

echo; echo "=== SUMMARY ($(date -u +%Y-%m-%dT%H:%MZ))"
printf '%s\n' "${summary[@]}"
exit $fail
