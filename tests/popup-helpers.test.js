'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const weekly = require('../pause-ext/weekly.js');
const { loadFunctionsFromFile, createFixedDate } = require('./helpers/load-inline.js');

const POPUP_PATH = path.resolve(__dirname, '../pause-ext/popup.js');
const FIXED_NOW = new Date(2026, 11, 25, 11, 0, 0, 0); // local Fri 2026-12-25
const FixedDate = createFixedDate(FIXED_NOW.getTime());

function loadPopupPure(overrides = {}) {
  return loadFunctionsFromFile(
    POPUP_PATH,
    [
      'esc',
      'truncate',
      'localDayKey',
      'roundOne',
      'formatShift',
      'emptyModeBucket',
      'summarizeBucket',
      'computeInsightsRaw',
      'insightsFingerprint',
      'computeTrends',
      'normalizeOnboardingState',
      'isFirstRun',
      'matchesFilters',
      'coachEndpointAllowed',
      'localUnavailableMessage'
    ],
    Object.assign(
      {
        Date: FixedDate,
        URL: URL,
        filters: { search: '', host: '', flag: '', mode: '' }
      },
      overrides
    )
  );
}

test('esc escapes HTML special characters and handles null/undefined', () => {
  const { esc } = loadPopupPure();
  assert.equal(esc('<script>"x" & \'y\'</script>'), '&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;');
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
});

test('truncate trims cleanly and appends ellipsis only when exceeding max', () => {
  const { truncate } = loadPopupPure();
  assert.equal(truncate('hello', 10), 'hello');
  assert.equal(truncate('hello world', 6), 'hello\u2026');
});

test('formatShift formats positive, negative, zero, and non-finite values', () => {
  const { formatShift } = loadPopupPure();
  assert.equal(formatShift(1.24), '+1.2');
  assert.equal(formatShift(-0.56), '-0.6');
  assert.equal(formatShift(0), '0.0');
  assert.equal(formatShift(-0.01), '0.0');
  assert.equal(formatShift(NaN), '\u2014');
});

test('computeInsightsRaw computes streak, reviewRate, changedRate, confShift, and mode buckets', () => {
  const { computeInsightsRaw } = loadPopupPure();
  const tsToday = new Date(2026, 11, 25, 9, 0).getTime();
  const tsYesterday = new Date(2026, 11, 24, 9, 0).getTime();
  const ts3DaysAgo = new Date(2026, 11, 22, 9, 0).getTime();
  const log = [
    { ts: tsToday, mode: 'quick', changed: true, confBefore: 2, confAfter: 4 },
    { ts: tsYesterday, mode: 'deep', changed: false, confBefore: 3, confAfter: 3 },
    { ts: ts3DaysAgo, mode: 'reflect', changed: null },
    { ts: ts3DaysAgo, changed: true } // legacy
  ];

  const ins = computeInsightsRaw(log);
  assert.equal(ins.total, 4);
  assert.equal(ins.activeDays, 3);
  assert.equal(ins.streak, 2); // Dec 24 & Dec 25 (gap on Dec 23)
  assert.equal(ins.reviewRate, 75);
  assert.equal(ins.changedRate, 67);
  assert.equal(ins.confShift, 1);
  assert.equal(ins.confPairs, 2);
  assert.equal(ins.byMode.quick.entries, 1);
  assert.equal(ins.byMode.deep.entries, 1);
  assert.equal(ins.byMode.reflect.entries, 1);
  assert.equal(ins.byMode.legacy.entries, 1);
});

test('insightsFingerprint invalidates on count, max id, max timestamp, and day change', () => {
  const { insightsFingerprint } = loadPopupPure();
  const base = [{ id: 'a1', ts: 1000 }];
  const fp1 = insightsFingerprint(base);
  assert.equal(fp1, '2026-12-25:1:a1::1000');

  // Same log, memoizeBy returns cached value
  let calls = 0;
  const memoFn = weekly.memoizeBy(() => ++calls, insightsFingerprint);
  assert.equal(memoFn(base), 1);
  assert.equal(memoFn([{ id: 'a1', ts: 1000 }]), 1);

  // Changed count
  assert.notEqual(insightsFingerprint([...base, { id: 'a0', ts: 500 }]), fp1);
  // Changed max id
  assert.notEqual(insightsFingerprint([{ id: 'a2', ts: 1000 }]), fp1);
  // Changed max ts
  assert.notEqual(insightsFingerprint([{ id: 'a1', ts: 2000 }]), fp1);
  // Changed day
  const nextDay = loadFunctionsFromFile(POPUP_PATH, ['localDayKey', 'insightsFingerprint'], {
    Date: createFixedDate(new Date(2026, 11, 26, 1, 0).getTime())
  });
  assert.notEqual(nextDay.insightsFingerprint(base), fp1);
});

test('computeTrends compares this 7-day window vs previous 7-day window', () => {
  const { computeTrends } = loadPopupPure();
  const log = [
    { ts: new Date(2026, 11, 25, 8, 0).getTime(), changed: true, confBefore: 2 },
    { ts: new Date(2026, 11, 20, 8, 0).getTime(), changed: false, confBefore: 4 },
    { ts: new Date(2026, 11, 15, 8, 0).getTime(), changed: false, confBefore: 4 },
    { ts: new Date(2026, 11, 1, 8, 0).getTime(), changed: true, confBefore: 1 } // older than 14d
  ];
  const tr = computeTrends(log, FIXED_NOW);
  assert.equal(tr.volThis, 2);
  assert.equal(tr.volPrev, 1);
  assert.equal(tr.delta, 1);
  assert.equal(tr.viewChangedPct, 33);
  assert.equal(tr.confRecent, 3.3);
  assert.equal(tr.confAll, 2.8);
});

test('matchesFilters filters by host, mode, flag, and case-insensitive search', () => {
  const entry = {
    host: 'chatgpt.com',
    mode: 'deep',
    changed: true,
    prompt: 'Explain recursion',
    thought: 'Calls itself',
    note: 'Base case clicked',
    tried: 'Wrote stack trace',
    hypothesis: 'O(n) depth'
  };

  assert.equal(loadPopupPure({ filters: { search: 'RECURSION', host: 'chatgpt.com', flag: 'changed', mode: 'deep' } }).matchesFilters(entry), true);
  assert.equal(loadPopupPure({ filters: { search: 'stack trace', host: '', flag: '', mode: '' } }).matchesFilters(entry), true);
  assert.equal(loadPopupPure({ filters: { search: '', host: 'claude.ai', flag: '', mode: '' } }).matchesFilters(entry), false);
  assert.equal(loadPopupPure({ filters: { search: '', host: '', flag: 'same', mode: '' } }).matchesFilters(entry), false);
  assert.equal(loadPopupPure({ filters: { search: '', host: '', flag: 'unreviewed', mode: '' } }).matchesFilters(entry), false);
  assert.equal(loadPopupPure({ filters: { search: '', host: '', flag: '', mode: 'quick' } }).matchesFilters(entry), false);
});

test('isFirstRun shows onboarding only when unseen and log is empty', () => {
  const { isFirstRun } = loadPopupPure();
  assert.equal(isFirstRun([], null), true);
  assert.equal(isFirstRun([], { seen: false }), true);
  assert.equal(isFirstRun([], { seen: true }), false);
  assert.equal(isFirstRun([{ ts: 1 }], null), false);
});

test('coachEndpointAllowed parses URLs strictly and rejects bypasses/credentials', () => {
  const { coachEndpointAllowed } = loadPopupPure();
  assert.equal(coachEndpointAllowed('https://api.openai.com/v1/chat/completions'), true);
  assert.equal(coachEndpointAllowed('http://localhost:11434/v1/chat/completions'), true);
  assert.equal(coachEndpointAllowed('http://127.0.0.1:1234/v1/chat/completions'), true);
  assert.equal(coachEndpointAllowed('http://[::1]:11434/v1/chat/completions'), true);
  assert.equal(coachEndpointAllowed('http://localhost.example.com/v1/chat/completions'), false);
  assert.equal(coachEndpointAllowed('http://127.0.0.1.example.com/v1/chat/completions'), false);
  assert.equal(coachEndpointAllowed('http://localhost@example.com/v1/chat/completions'), false);
  assert.equal(coachEndpointAllowed('https://user:pass@api.openai.com/v1/chat/completions'), false);
  assert.equal(coachEndpointAllowed('http://example.com/v1/chat/completions'), false);
  assert.equal(coachEndpointAllowed('ftp://example.com'), false);
  assert.equal(coachEndpointAllowed('javascript:alert(1)'), false);
  assert.equal(coachEndpointAllowed('not a url'), false);
  assert.equal(coachEndpointAllowed(''), false);
});

test('localUnavailableMessage gives Firefox-specific guidance', () => {
  const { localUnavailableMessage } = loadPopupPure();
  assert.match(localUnavailableMessage('firefox'), /Firefox/);
  assert.match(localUnavailableMessage('firefox'), /Set up coach/);
  assert.match(localUnavailableMessage('chrome'), /not available on this device/);
  assert.match(localUnavailableMessage('chrome'), /Set up coach/);
});
