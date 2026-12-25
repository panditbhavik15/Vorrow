'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadFunctionsFromFile, createFixedDate } = require('./helpers/load-inline.js');

const CONTENT_PATH = path.resolve(__dirname, '../pause-ext/content.js');
const FIXED_NOW = new Date(2026, 11, 25, 11, 0, 0, 0);
const FixedDate = createFixedDate(FIXED_NOW.getTime());

function loadContentPure() {
  return loadFunctionsFromFile(
    CONTENT_PATH,
    [
      'esc',
      'isFirstRunForGate',
      'scorePrompt',
      'isLowEffortThought',
      'coachTip',
      'localDayKeyFromTs',
      'localDayStreak',
      'momentumTier'
    ],
    {
      Date: FixedDate,
      LOW_EFFORT_WORDS: [
        'idk', 'i dont know', 'i don\u2019t know', 'i do not know', 'dunno',
        'test', 'testing', 'asdf', 'n a', 'none', 'no idea'
      ]
    }
  );
}

test('scorePrompt distinguishes trivial prompts from reflective prompts', () => {
  const { scorePrompt } = loadContentPure();
  assert.ok(scorePrompt('translate hello') < 0);
  assert.ok(scorePrompt('capital of France') < 0);
  assert.ok(scorePrompt('Analyze the trade-offs and design a caching layer?') > 0);
  assert.equal(scorePrompt(''), 0);
});

test('isLowEffortThought and coachTip nudge placeholders in deep/reflect modes', () => {
  const { isLowEffortThought, coachTip } = loadContentPure();
  assert.equal(isLowEffortThought('idk'), true);
  assert.equal(isLowEffortThought('two words'), true);
  assert.equal(isLowEffortThought('I think caching helps latency'), false);

  assert.match(coachTip('deep', 'idk', '', false), /placeholder/);
  assert.match(coachTip('reflect', 'test', '', false), /placeholder/);
  assert.doesNotMatch(coachTip('quick', 'idk', '', false), /placeholder/);
  assert.match(coachTip('deep', 'I suspect the loop is quadratic.', '', false), /already tried/);
  assert.match(coachTip('reflect', 'I suspect the loop is quadratic.', '', false), /Tick the box/);
  assert.equal(coachTip('reflect', 'I suspect the loop is quadratic.', '', true), '');
});

test('momentumTier reports gap nudge, low review nudge, and streak praise', () => {
  const { momentumTier } = loadContentPure();
  const day = 86400000;
  const now = FIXED_NOW.getTime();

  const off = momentumTier([], false);
  assert.equal(off.tier, 'steady');
  assert.equal(off.message, '');
  const short = momentumTier([{ ts: now }], true);
  assert.equal(short.tier, 'steady');
  assert.equal(short.message, '');

  const gapped = [
    { ts: now - 10 * day, changed: true },
    { ts: now - 9 * day, changed: true },
    { ts: now - 8 * day, changed: true }
  ];
  assert.equal(momentumTier(gapped, true).tier, 'nudge');

  const unreviewed = [
    { ts: now, changed: null },
    { ts: now - day, changed: null },
    { ts: now - 2 * day, changed: null },
    { ts: now - 3 * day, changed: null }
  ];
  assert.equal(momentumTier(unreviewed, true).tier, 'nudge');

  const streaking = Array.from({ length: 5 }, (_, i) => ({
    ts: now - i * day,
    changed: i % 2 === 0
  }));
  const res = momentumTier(streaking, true);
  assert.equal(res.tier, 'light');
  assert.match(res.message, /5-day streak/);
});

test('isFirstRunForGate and esc behave safely', () => {
  const { isFirstRunForGate, esc } = loadContentPure();
  assert.equal(isFirstRunForGate([], null), true);
  assert.equal(isFirstRunForGate([], { seen: true }), false);
  assert.equal(isFirstRunForGate([{ ts: 1 }], null), false);
  assert.equal(esc('<img src=x onerror=1>'), '&lt;img src=x onerror=1&gt;');
});
