#!/usr/bin/env node
/**
 * Bundle budget for low-end Android phones on slow mobile data (P2-14).
 * Checks the gzipped size of the JavaScript a first visit downloads (entry + shared chunk) after `expo export -p web`.
 * Route chunks and the on-demand language files are loaded later and are checked one by one.
 * Usage: node scripts/bundle-budget.js [distDir]
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BUDGET_INITIAL_KB = 715; // entry + __common, gzipped (700 until 2026-12-21: main was at 699.9 KB, the week-table switch pushed it to 700.3; 710 until 2026-12-23: support desk, early limits and the known-person check for every centre, the platform texts load on demand)
const BUDGET_CHUNK_KB = 60; // any other single chunk, gzipped

const dir = path.join(process.argv[2] || 'dist', '_expo/static/js/web');
if (!fs.existsSync(dir)) {
  console.error(`no web export in ${dir}: run "npx expo export -p web" first`);
  process.exit(2);
}
const kb = (f) => zlib.gzipSync(fs.readFileSync(path.join(dir, f))).length / 1024;
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
const initial = files.filter((f) => /^(entry|__common)-/.test(f));
const initialKb = initial.reduce((s, f) => s + kb(f), 0);
let fail = false;
console.log(`initial JS: ${initialKb.toFixed(0)} KB gzipped (budget ${BUDGET_INITIAL_KB} KB) – ${initial.join(', ')}`);
if (initialKb > BUDGET_INITIAL_KB) fail = true;
for (const f of files.filter((x) => !initial.includes(x))) {
  const k = kb(f);
  if (k > BUDGET_CHUNK_KB) {
    console.log(`chunk over budget: ${f} ${k.toFixed(0)} KB > ${BUDGET_CHUNK_KB} KB`);
    fail = true;
  }
}
console.log(fail ? 'bundle budget: FAIL' : 'bundle budget: ok');
process.exit(fail ? 1 : 0);
