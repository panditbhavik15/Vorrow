'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const weekly = require('../pause-ext/weekly.js');

function localMs(y, m, d, hh = 12, mm = 0) {
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

test('getWeekStart returns local Monday across midweek, Sunday, and year boundaries', () => {
  assert.equal(weekly.getWeekStart(new Date(2026, 11, 21, 9, 0)), '2026-12-21'); // Mon
  assert.equal(weekly.getWeekStart(new Date(2026, 11, 25, 11, 0)), '2026-12-21'); // Fri
  assert.equal(weekly.getWeekStart(new Date(2026, 11, 27, 23, 59)), '2026-12-21'); // Sun
  assert.equal(weekly.getWeekStart(new Date(2026, 0, 1, 0, 5)), '2025-12-29'); // Thu Jan 1 -> Mon Dec 29
  assert.equal(weekly.getWeekStart(new Date(2025, 11, 31, 23, 55)), '2025-12-29');
  assert.equal(weekly.getWeekStart('2026-12-24'), '2026-12-21');
  assert.equal(weekly.getWeekStart('not-a-date'), null);
  assert.equal(weekly.getWeekStart(new Date('invalid')), null);
});

test('isRitualEligible checks entries in week and skipped/committed flags', () => {
  const now = new Date(2026, 11, 25, 10, 0); // week 2026-12-21
  const emptyEntries = [];
  const inWeekEntries = [{ ts: localMs(2026, 12, 22), thought: 'guess' }];
  const prevWeekEntries = [{ ts: localMs(2026, 12, 15), thought: 'old' }];

  assert.equal(weekly.isRitualEligible({ schemaVersion: 1, weeks: [] }, emptyEntries, now), false);
  assert.equal(weekly.isRitualEligible({ schemaVersion: 1, weeks: [] }, prevWeekEntries, now), false);
  assert.equal(weekly.isRitualEligible({ schemaVersion: 1, weeks: [] }, inWeekEntries, now), true);

  // Viewed-only record stays eligible
  assert.equal(
    weekly.isRitualEligible(
      { schemaVersion: 1, weeks: [{ weekStart: '2026-12-21', viewedAt: '2026-12-25T08:00:00Z' }] },
      inWeekEntries,
      now
    ),
    true
  );
  // Skipped record is ineligible
  assert.equal(
    weekly.isRitualEligible(
      { schemaVersion: 1, weeks: [{ weekStart: '2026-12-21', skippedAt: '2026-12-25T08:00:00Z' }] },
      inWeekEntries,
      now
    ),
    false
  );
  // Committed record is ineligible
  assert.equal(
    weekly.isRitualEligible(
      { schemaVersion: 1, weeks: [{ weekStart: '2026-12-21', committedAt: '2026-12-25T08:00:00Z', commitment: 'Pause longer' }] },
      inWeekEntries,
      now
    ),
    false
  );
  // Invalid now returns false
  assert.equal(weekly.isRitualEligible({ schemaVersion: 1, weeks: [] }, inWeekEntries, 'bad'), false);
});

test('findFollowUpTarget picks most recent prior unanswered committed week without mutating', () => {
  const weeks = Object.freeze([
    Object.freeze({ weekStart: '2026-12-21', commitment: 'Current week', followUp: null }),
    Object.freeze({ weekStart: '2026-12-14', commitment: '   ', followUp: null }),
    Object.freeze({ weekStart: '2026-12-07', commitment: 'Answered', followUp: { answer: 'yes' } }),
    Object.freeze({ weekStart: '2026-11-30', commitment: 'Most recent pending', followUp: null }),
    Object.freeze({ weekStart: '2026-11-23', commitment: 'Older pending', followUp: null })
  ]);

  const target = weekly.findFollowUpTarget(weeks, '2026-12-21');
  assert.equal(target.weekStart, '2026-11-30');
  assert.equal(weekly.isFollowUpEligible({ weeks }, '2026-12-21'), true);
  assert.equal(weekly.findFollowUpTarget(weeks, 'bad-date'), null);
  assert.equal(weekly.findFollowUpTarget([], '2026-12-21'), null);
});

test('recordFollowUp returns a new array and does not mutate input', () => {
  const originalWeek = Object.freeze({ weekStart: '2026-12-14', commitment: 'Try deep mode', followUp: null });
  const weeks = Object.freeze([originalWeek]);
  const now = new Date('2026-12-25T06:00:00.000Z');

  const updated = weekly.recordFollowUp(weeks, '2026-12-14', 'partially', '  did twice  ', now);
  assert.notEqual(updated, weeks);
  assert.equal(originalWeek.followUp, null);
  assert.deepEqual(updated[0].followUp, {
    answer: 'partially',
    answeredAt: '2026-12-25T06:00:00.000Z',
    note: 'did twice'
  });

  // Invalid answer or missing week returns input reference unchanged
  assert.equal(weekly.recordFollowUp(weeks, '2026-12-14', 'maybe', 'x', now), weeks);
  assert.equal(weekly.recordFollowUp(weeks, '2026-01-01', 'yes', 'x', now), weeks);
  // Blank note normalizes to null
  const blank = weekly.recordFollowUp(weeks, '2026-12-14', 'skipped', '   ', now);
  assert.equal(blank[0].followUp.note, null);
});

test('computeFollowThrough calculates rates, excludes skipped from denominator, and ignores bad data', () => {
  const weeks = [
    { weekStart: '2026-12-21', commitment: 'pending week', followUp: null },
    { weekStart: '2026-12-14', commitment: 'yes week', followUp: { answer: 'yes', note: 'good' } },
    { weekStart: '2026-12-07', commitment: 'partial week', followUp: { answer: 'partially', note: 'half' } },
    { weekStart: '2026-11-30', commitment: 'no week', followUp: { answer: 'no', note: null } },
    { weekStart: '2026-11-23', commitment: 'skipped week', followUp: { answer: 'skipped' } },
    { weekStart: '2026-11-16', commitment: 'yes 2', followUp: { answer: 'yes' } },
    { weekStart: '2026-11-09', commitment: 'yes 3', followUp: { answer: 'yes' } },
    { weekStart: '2026-11-02', commitment: '', followUp: { answer: 'yes' } }, // ignored (empty commitment)
    { weekStart: '2026-10-26', commitment: 'bad ans', followUp: { answer: 'bogus' } } // ignored (invalid answer)
  ];

  const ft = weekly.computeFollowThrough(weeks);
  assert.equal(ft.yes, 3);
  assert.equal(ft.partially, 1);
  assert.equal(ft.no, 1);
  assert.equal(ft.answered, 5);
  assert.equal(ft.skipped, 1);
  assert.equal(ft.pending, 1);
  assert.equal(ft.rate, 3 / 5);
  assert.equal(ft.lastAnswered.weekStart, '2026-12-14');
  assert.equal(ft.recentAnswers.length, 5);
  assert.deepEqual(
    ft.recentAnswers.map((r) => r.weekStart),
    ['2026-12-14', '2026-12-07', '2026-11-30', '2026-11-23', '2026-11-16']
  );

  // Empty array returns null rate
  const emptyFt = weekly.computeFollowThrough([]);
  assert.equal(emptyFt.rate, null);
  assert.equal(emptyFt.answered, 0);
  assert.equal(emptyFt.lastAnswered, null);
});

test('pickHighlight respects deterministic tier ordering without mutating input', () => {
  const entries = Object.freeze([
    Object.freeze({ ts: localMs(2026, 12, 22, 10), thought: 'plain newest', changed: null }),
    Object.freeze({ ts: localMs(2026, 12, 22, 9), thought: 'one tag', reasons: ['speed'] }),
    Object.freeze({ ts: localMs(2026, 12, 22, 8), thought: 'two tags', reasons: ['a', 'b'] }),
    Object.freeze({ ts: localMs(2026, 12, 22, 7), thought: 'changed with tag', changed: true, reasons: ['depth'] })
  ]);
  assert.equal(weekly.pickHighlight(entries, '2026-12-21').thought, 'changed with tag');
  assert.equal(weekly.pickHighlight(entries.slice(0, 3), '2026-12-21').thought, 'two tags');
  assert.equal(weekly.pickHighlight(entries.slice(0, 2), '2026-12-21').thought, 'one tag');
  assert.equal(weekly.pickHighlight(entries.slice(0, 1), '2026-12-21').thought, 'plain newest');
  assert.equal(weekly.pickHighlight([], '2026-12-21'), null);
});

test('computeWeekStats scopes strictly to weekStart and computes changeRate and topReason', () => {
  const entries = [
    { ts: localMs(2026, 12, 21, 10), host: 'chatgpt.com', changed: true, reasons: ['clarity'] },
    { ts: localMs(2026, 12, 22, 10), host: 'claude.ai', changed: false, reasons: ['clarity', 'alpha'] },
    { ts: localMs(2026, 12, 23, 10), host: 'chatgpt.com', changed: null },
    { ts: localMs(2026, 12, 14, 10), host: 'grok.com', changed: true, reasons: ['outside'] }
  ];
  const stats = weekly.computeWeekStats(entries, '2026-12-21', new Date(2026, 11, 23, 15, 0));
  assert.equal(stats.total, 3);
  assert.equal(stats.reflected, 2);
  assert.equal(stats.dismissed, 1);
  assert.equal(stats.changeRate, 50);
  assert.deepEqual(stats.reasonCounts, { clarity: 2, alpha: 1 });
  assert.deepEqual(stats.platformCounts, { 'chatgpt.com': 2, 'claude.ai': 1 });
  assert.equal(stats.currentStreak, 3);
  assert.deepEqual(weekly.getTopReason(stats.reasonCounts), { tag: 'clarity', count: 2 });
  assert.deepEqual(weekly.getTopReason({ b: 2, a: 2 }), { tag: 'a', count: 2 });
});

test('appendOrUpdateWeek preserves existing commitment and truncateWeeks caps at max', () => {
  const existing = [
    { weekStart: '2026-12-14', commitment: 'Keep me', committedAt: '2026-12-14T10:00:00.000Z', viewedAt: '2026-12-14T09:00:00.000Z' }
  ];
  const updated = weekly.appendOrUpdateWeek(existing, {
    weekStart: '2026-12-14',
    skippedAt: '2026-12-15T10:00:00.000Z',
    commitment: null,
    weekStatsSnapshot: { total: 5 }
  });
  assert.equal(updated.length, 1);
  assert.equal(updated[0].commitment, 'Keep me');
  assert.equal(updated[0].skippedAt, '2026-12-15T10:00:00.000Z');
  assert.equal(updated[0].weekStatsSnapshot.total, 5);

  const many = Array.from({ length: 60 }, (_, idx) => ({
    weekStart: `2025-${String(Math.floor(idx / 4) + 1).padStart(2, '0')}-${String((idx % 28) + 1).padStart(2, '0')}`
  }));
  const capped = weekly.truncateWeeks(many);
  assert.equal(capped.length, 52);
  assert.equal(weekly.truncateWeeks(many, 0).length, 0);
});

test('memoizeBy caches single entry and recomputes when key changes', () => {
  let calls = 0;
  const fn = weekly.memoizeBy(
    (obj) => { calls++; return { doubled: obj.n * 2 }; },
    (obj) => String(obj.key)
  );
  const a1 = fn({ key: 'a', n: 2 });
  const a2 = fn({ key: 'a', n: 99 }); // same key -> cached
  assert.equal(calls, 1);
  assert.equal(a1, a2);
  assert.equal(a2.doubled, 4);

  const b1 = fn({ key: 'b', n: 5 });
  assert.equal(calls, 2);
  assert.equal(b1.doubled, 10);

  // Back to 'a': cap=1 so it recomputes
  const a3 = fn({ key: 'a', n: 3 });
  assert.equal(calls, 3);
  assert.equal(a3.doubled, 6);
});
