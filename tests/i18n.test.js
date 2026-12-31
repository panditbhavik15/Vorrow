'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const i18n = require('../pause-ext/i18n.js');
const settings = require('../pause-ext/settings.js');
const weekly = require('../pause-ext/weekly.js');
const exp = require('../pause-ext/export.js');
const crypto = require('../pause-ext/crypto.js');
const { loadFunctionsFromFile, createFixedDate } = require('./helpers/load-inline.js');

const POPUP_PATH = path.resolve(__dirname, '../pause-ext/popup.js');
const CONTENT_PATH = path.resolve(__dirname, '../pause-ext/content.js');
const HTML_PATH = path.resolve(__dirname, '../pause-ext/popup.html');
const CSS_PATH = path.resolve(__dirname, '../pause-ext/styles.css');
const I18N_PATH = path.resolve(__dirname, '../pause-ext/i18n.js');

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

test('English dictionary covers all keys and keeps original wording', () => {
  const enKeys = i18n.keys('en');
  const hiKeys = i18n.keys('hi');
  assert.ok(enKeys.length > 200);
  assert.deepEqual(enKeys, hiKeys);
  for (const key of enKeys) {
    assert.equal(typeof i18n.t(key, null, 'en'), 'string');
    assert.ok(i18n.t(key, null, 'en').trim().length > 0, `empty English translation for ${key}`);
  }
  assert.equal(i18n.t('header.recentThoughts', null, 'en'), 'Pause — recent thoughts');
  assert.equal(i18n.t('weekly.followupPrompt', null, 'en'), 'Did you follow through?');
  assert.equal(i18n.t('content.panelTitle', null, 'en'), 'Before you ask — what’s your first thought?');
  assert.equal(i18n.t('settings.language', null, 'en'), 'Language');
});

test('Hindi dictionary is complete, uses Devanagari for UI copy, and preserves product names', () => {
  const enKeys = i18n.keys('en');
  const groups = ['settings.', 'filters.', 'list.', 'weekly.', 'insights.', 'trends.', 'coach.', 'export.', 'import.', 'onboarding.', 'content.'];
  const retained = new Set([
    'lang.en', 'lang.hi', 'coach.title', 'coach.presetOpenai', 'coach.presetOpenrouter',
    'coach.sampleOpenrouter', 'coach.modelPlaceholder', 'coach.endpointPlaceholder', 'coach.endpointPlaceholder2'
  ]);
  for (const key of enKeys) {
    const hi = i18n.t(key, null, 'hi');
    const en = i18n.t(key, null, 'en');
    assert.equal(typeof hi, 'string');
    assert.ok(hi.trim().length > 0, `empty Hindi translation for ${key}`);
    if (groups.some((prefix) => key.startsWith(prefix)) && !retained.has(key)) {
      assert.match(hi, /[\u0900-\u097F]/, `expected Devanagari for ${key}`);
    }
    if (key === 'header.recentThoughts') assert.ok(hi.includes('Pause'));
    if (key === 'coach.title') assert.ok(hi.includes('Thinking Coach'));
    if (!retained.has(key)) assert.notEqual(hi, en, `Hindi should differ from English for ${key}`);
  }
  assert.equal(i18n.t('settings.pauseOn', { site: 'ChatGPT' }, 'hi'), 'ChatGPT पर रोकें');
  assert.equal(i18n.t('weekly.yes', null, 'hi'), 'हाँ');
  assert.match(i18n.t('content.panelTitle', null, 'hi'), /पहला विचार/);
  assert.match(i18n.t('export.tooShort', { min: 8 }, 'hi'), /8/);
});

test('missing Hindi key falls back to English and unknown keys return the key', () => {
  // Use a targeted removal of a Hindi key while keeping valid syntax.
  const modified = read(I18N_PATH).replace(
    "'header.recentThoughts': 'Pause — हाल के विचार',",
    ''
  );
  const ctx = vm.createContext({ module: { exports: {} }, exports: {} });
  vm.runInContext(modified, ctx, { filename: I18N_PATH });
  const patched = ctx.module.exports;
  assert.equal(patched.t('header.recentThoughts', null, 'hi'), 'Pause — recent thoughts');
  assert.equal(patched.t('does.not.exist', null, 'hi'), 'does.not.exist');
  assert.equal(i18n.normalizeLanguage('unknown'), 'en');
  assert.equal(i18n.normalizeLanguage('HI-in'), 'hi');
  assert.equal(patched.t('settings.language', null, 'xx'), 'Language');
});

test('language persists through existing settings schema with safe English fallback', () => {
  const saved = settings.mergeSettings({ language: 'hi', frequency: 'day', futureFlag: 'keep' });
  assert.equal(saved.language, 'hi');
  assert.equal(saved.frequency, 'day');
  assert.equal(saved.futureFlag, 'keep');
  assert.equal(settings.DEFAULT_SETTINGS.language, 'en');
  assert.equal(settings.mergeSettings({}).language, 'en');
  assert.equal(settings.mergeSettings({ language: 'unsupported' }).language, 'en');
  assert.equal(settings.mergeSettings({ language: null }).language, 'en');
  assert.equal(settings.SETTINGS_KEY, 'pause_settings_v1');
});

test('applyToDocument updates dynamic text, placeholders, titles, and aria labels safely', () => {
  const nodes = {
    '[data-i18n]': [{ textContent: '', getAttribute: () => 'content.panelTitle' }],
    '[data-i18n-placeholder]': [{ value: '', getAttribute: () => 'filters.searchPlaceholder', setAttribute(k, v) { this[k] = v; } }],
    '[data-i18n-aria-label]': [{ getAttribute: () => 'settings.pauseBeforeSending', setAttribute(k, v) { this[k] = v; } }],
    '[data-i18n-title]': [{ getAttribute: () => 'settings.language', setAttribute(k, v) { this[k] = v; } }]
  };
  const doc = {
    documentElement: { lang: 'en' },
    querySelectorAll(selector) { return nodes[selector] || []; }
  };
  i18n.applyToDocument(doc, 'hi');
  assert.equal(doc.documentElement.lang, 'hi');
  assert.equal(nodes['[data-i18n]'][0].textContent, i18n.t('content.panelTitle', null, 'hi'));
  assert.equal(nodes['[data-i18n-placeholder]'][0].placeholder, i18n.t('filters.searchPlaceholder', null, 'hi'));
  assert.equal(nodes['[data-i18n-aria-label]'][0]['aria-label'], 'भेजने से पहले रुकें');
  assert.equal(nodes['[data-i18n-title]'][0].title, i18n.t('settings.language', null, 'hi'));
  i18n.applyToDocument(doc, 'en');
  assert.equal(doc.documentElement.lang, 'en');
  assert.equal(nodes['[data-i18n]'][0].textContent, 'Before you ask — what’s your first thought?');
});

test('weekly and export helpers produce localized output and keep English defaults', () => {
  assert.equal(weekly.formatFollowUpAnswer({ answer: 'partially' }), 'Partially');
  assert.equal(weekly.formatFollowUpAnswer({ answer: 'partially' }, 'hi'), 'आंशिक रूप से');
  assert.equal(weekly.formatWeekRange('2026-12-21'), 'Mon 21 Dec – Sun 27 Dec');
  assert.equal(weekly.formatWeekRange('2026-12-21', 'hi'), 'सोम 21 दिस – रवि 27 दिस');
  assert.equal(weekly.formatWeekOf('2026-12-21', 'hi'), 'सोम 21 दिस');
  assert.equal(weekly.formatShortDate('2026-12-25', 'hi'), '25 दिस 2026');
  assert.equal(exp.validatePassphrase('short', 'short').reason, 'Passphrase must be at least 8 characters.');
  assert.equal(exp.validatePassphrase('short', 'short', 'hi').reason, 'पासफ़्रेज़ कम से कम 8 अक्षरों का होना चाहिए।');
  assert.equal(exp.validateExportEnvelope(null, 'hi').reason, 'इस फ़ाइल में आवश्यक फ़ील्ड नहीं हैं।');
  assert.equal(exp.validateExportEnvelope(null).reason, 'This file is missing required fields.');
});

test('content tips and popup coach guidance update when language changes', () => {
  const FixedDate = createFixedDate(new Date(2026, 11, 25, 11, 0, 0, 0).getTime());
  const content = loadFunctionsFromFile(
    CONTENT_PATH,
    ['esc', 'isLowEffortThought', 'coachTip', 'momentumTier', 'localDayStreak', 'localDayKeyFromTs'],
    {
      Date: FixedDate,
      LOW_EFFORT_WORDS: ['idk'],
      t: (key, vars) => i18n.t(key, vars, 'hi')
    }
  );
  assert.match(content.coachTip('deep', 'idk', '', false), /खाली-सा/);
  const streak = Array.from({ length: 5 }, (_, i) => ({ ts: FixedDate.now() - i * 86400000, changed: i % 2 === 0 }));
  assert.match(content.momentumTier(streak, true).message, /5 दिन की श्रृंखला/);

  const popup = loadFunctionsFromFile(
    POPUP_PATH,
    ['esc', 'localUnavailableMessage'],
    { Date: FixedDate, ct: (key, vars) => i18n.t(key, vars, 'hi') }
  );
  assert.match(popup.localUnavailableMessage('firefox'), /Firefox/);
  assert.match(popup.localUnavailableMessage('firefox'), /कोच सेट करें/);
  assert.match(popup.localUnavailableMessage('chrome'), /उपलब्ध नहीं/);
});

test('popup HTML wires localization keys for static and accessibility text', () => {
  const html = read(HTML_PATH);
  assert.match(html, /<script src="i18n\.js"><\/script>/);
  assert.match(html, /id="pp-language"/);
  assert.match(html, /data-i18n="settings\.language"/);
  assert.match(html, /data-i18n-placeholder="filters\.searchPlaceholder"/);
  assert.match(html, /data-i18n-aria-label="settings\.pauseBeforeSending"/);
  assert.match(html, /data-i18n="onboarding\.title"/);
  assert.match(html, /data-i18n="coach\.payloadWhat"/);
  assert.match(html, /data-i18n="import\.confirmReplace"/);
  const usedKeys = [...html.matchAll(/data-i18n(?:-placeholder|-aria-label|-title)?="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(usedKeys.length > 60);
  for (const key of usedKeys) assert.equal(i18n.has(key, 'en'), true, `HTML uses unknown key ${key}`);
});

test('Hindi layout rules prevent long-text overflow without changing popup width', () => {
  const html = read(HTML_PATH);
  const css = read(CSS_PATH);
  assert.match(html, /body \{ width: 380px;/);
  assert.match(html, /html\[lang="hi"\] \.pp-followup-buttons[\s\S]*flex-wrap: wrap/);
  assert.match(html, /overflow-wrap: anywhere/);
  assert.match(html, /white-space: normal/);
  assert.match(css, /#pause-panel\[lang="hi"\]/);
  assert.match(css, /#pause-panel\[lang="hi"\] \.pp-row/);
  assert.match(css, /overflow-wrap: anywhere/);
  for (const key of ['weekly.promptLabel', 'coach.help', 'footer.howBody', 'import.addedBoth']) {
    const msg = i18n.t(key, { log: 10, weekly: 5, logSkipped: 1, weeklySkipped: 1, suffix: '' }, 'hi');
    assert.ok(msg.length > 0);
    assert.equal(Buffer.from(msg, 'utf8').toString('utf8'), msg);
  }
});

test('Hindi export/import round-trip keeps Unicode data and existing envelope compatibility', async () => {
  const entries = [
    { ts: 1700000000000, host: 'chatgpt.com', prompt: 'क्या यह सही है?', thought: 'मुझे लगता है हाँ', changed: true, note: 'नया तर्क मिला' }
  ];
  const weeklyData = { schemaVersion: 1, weeks: [{ weekStart: '2026-12-21', commitment: 'रोज़ एक सवाल लिखूँगा' }] };
  const payload = exp.buildExportPayload(entries, weeklyData, new Date('2026-12-25T05:00:00.000Z'));
  const envelope = await crypto.encryptJson(payload, 'सही-पासफ़्रेज़-123');
  assert.equal(exp.validateExportEnvelope(envelope).valid, true);
  assert.equal(exp.validateExportEnvelope(envelope, 'hi').valid, true);
  const decrypted = await crypto.decryptEnvelope(envelope, 'सही-पासफ़्रेज़-123');
  assert.equal(decrypted.ok, true);
  assert.deepEqual(decrypted.data.entries, entries);
  assert.deepEqual(decrypted.data.weekly, weeklyData);
  const merged = exp.mergeEntries([], entries);
  assert.equal(merged.added, 1);
  assert.equal(merged.merged[0].thought, 'मुझे लगता है हाँ');
});

test('every literal translation key used by runtime scripts exists in both languages', () => {
  const files = ['popup.js', 'content.js', 'weekly.js', 'export.js'];
  const re = /\b(?:t|ct|tr|localized|translate)\(\s*'([^']+)'/g;
  for (const file of files) {
    const source = read(path.resolve(__dirname, '../pause-ext', file));
    let match;
    const keys = new Set();
    while ((match = re.exec(source))) {
      if (!match[1].startsWith('weekday.') && !match[1].startsWith('month.') && match[1] !== 'weekly.') keys.add(match[1]);
    }
    for (const key of keys) {
      assert.equal(i18n.has(key, 'en'), true, `${file} uses unknown English key ${key}`);
      assert.equal(i18n.has(key, 'hi'), true, `${file} uses unknown Hindi key ${key}`);
    }
  }
});

test('privacy and security boundaries stay intact for localization', () => {
  const manifest = JSON.parse(read(path.resolve(__dirname, '../pause-ext/manifest.json')));
  const firefox = JSON.parse(read(path.resolve(__dirname, '../pause-ext/manifest.firefox.json')));
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.deepEqual(firefox.permissions, ['storage']);
  assert.deepEqual(manifest.content_scripts[0].js, ['browser-api.js', 'i18n.js', 'settings.js', 'content.js']);
  assert.deepEqual(firefox.content_scripts[0].js, ['browser-api.js', 'i18n.js', 'settings.js', 'content.js']);
  assert.equal(manifest.host_permissions, undefined);
  const source = read(I18N_PATH);
  assert.equal(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(source), false);
  assert.equal(/innerHTML/.test(source), false);
  assert.match(source, /textContent = text/);
  assert.match(source, /setAttribute\('aria-label'/);
  const html = read(HTML_PATH);
  assert.equal(/<script[^>]+src="https?:/.test(html), false);
  const popup = read(POPUP_PATH);
  const content = read(CONTENT_PATH);
  assert.equal(/i18n\.js/.test(popup), false);
  assert.match(content, /globalThis\.VorrowI18n/);
});
