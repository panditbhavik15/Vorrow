'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const settings = require('../pause-ext/settings.js');

test('SETTINGS_KEY and defaults are frozen and match schema', () => {
  assert.equal(settings.SETTINGS_KEY, 'pause_settings_v1');
  assert.equal(Object.isFrozen(settings), true);
  assert.equal(Object.isFrozen(settings.DEFAULT_SETTINGS), true);
  assert.equal(Object.isFrozen(settings.SUPPORTED_HOSTS), true);
  assert.equal(settings.DEFAULT_SETTINGS.masterEnabled, true);
  assert.equal(settings.DEFAULT_SETTINGS.defaultForOthers, true);
  assert.deepEqual(settings.SUPPORTED_HOSTS, [
    'chatgpt.com',
    'chat.openai.com',
    'claude.ai',
    'gemini.google.com',
    'perplexity.ai',
    'deepseek.com',
    'chat.deepseek.com',
    'grok.com'
  ]);
});

test('mergeSettings fills defaults without mutating input', () => {
  const stored = Object.freeze({ frequency: 'day', sites: Object.freeze({ 'claude.ai': false }) });
  const merged = settings.mergeSettings(stored);
  assert.equal(merged.frequency, 'day');
  assert.equal(merged.mode, 'quick');
  assert.equal(merged.triage, false);
  assert.equal(merged.focusMode, false);
  assert.equal(merged.coach, true);
  assert.equal(merged.adaptive, true);
  assert.equal(merged.masterEnabled, true);
  assert.equal(merged.defaultForOthers, true);
  assert.equal(merged.sites['claude.ai'], false);
  assert.equal(merged.sites['chatgpt.com'], true);
  assert.notEqual(merged.sites, stored.sites);
});

test('mergeSettings preserves unknown future fields and respects defaultForOthers', () => {
  const stored = {
    futureFlag: 'keep-me',
    defaultForOthers: false,
    coach: false,
    adaptive: false,
    sites: { 'ChatGPT.COM': true, 'bad': 'not-a-bool' }
  };
  const merged = settings.mergeSettings(stored);
  assert.equal(merged.futureFlag, 'keep-me');
  assert.equal(merged.coach, false);
  assert.equal(merged.adaptive, false);
  assert.equal(merged.defaultForOthers, false);
  assert.equal(merged.sites['chatgpt.com'], true);
  assert.equal(merged.sites['claude.ai'], false);
  assert.equal(Object.hasOwn(merged.sites, 'bad'), false);
});

test('resolveEnabled enforces masterEnabled=false over per-site true', () => {
  const s = {
    masterEnabled: false,
    defaultForOthers: true,
    sites: { 'chatgpt.com': true }
  };
  assert.equal(settings.resolveEnabled(s, 'chatgpt.com'), false);
  assert.equal(settings.resolveEnabled(s, 'example.com'), false);
});

test('resolveEnabled honors per-site toggle and falls back to defaultForOthers', () => {
  const s = {
    masterEnabled: true,
    defaultForOthers: false,
    sites: { 'claude.ai': true, 'chatgpt.com': false }
  };
  assert.equal(settings.resolveEnabled(s, ' CLAUDE.AI '), true);
  assert.equal(settings.resolveEnabled(s, 'chatgpt.com'), false);
  assert.equal(settings.resolveEnabled(s, 'grok.com'), false);
});

test('resolveHostKey maps www aliases to canonical supported host', () => {
  assert.equal(settings.resolveHostKey('www.perplexity.ai'), 'perplexity.ai');
  assert.equal(settings.resolveHostKey('WWW.GROK.COM'), 'grok.com');
  assert.equal(settings.resolveHostKey('chatgpt.com'), 'chatgpt.com');
  assert.equal(settings.resolveHostKey('www.example.com'), 'www.example.com');
  assert.equal(settings.resolveHostKey(''), '');
});
