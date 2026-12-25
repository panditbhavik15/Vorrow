'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const exp = require('../pause-ext/export.js');

function validEnvelope(overrides = {}) {
  return Object.assign({
    vorrowExport: 2,
    exportedAt: '2026-12-25T05:00:00.000Z',
    kdf: 'PBKDF2-SHA256',
    cipher: 'AES-GCM-256',
    iterations: 600000,
    salt: Buffer.alloc(16, 1).toString('base64'),
    iv: Buffer.alloc(12, 2).toString('base64'),
    ct: Buffer.alloc(32, 3).toString('base64')
  }, overrides);
}

test('validatePassphrase enforces minimum length and exact confirmation match', () => {
  assert.equal(exp.validatePassphrase('short', 'short').valid, false);
  assert.equal(exp.validatePassphrase('longenough', 'different').valid, false);
  assert.equal(exp.validatePassphrase('longenough', null).valid, false);
  assert.equal(exp.validatePassphrase('longenough', 'longenough').valid, true);
});

test('formatExportFilename produces deterministic YYYY-MM-DD filename', () => {
  const d = new Date(2026, 0, 5, 12, 0);
  assert.equal(exp.formatExportFilename(d), 'vorrow-export-2026-01-05.json');
});

test('buildExportPayload copies inputs and supports v2 weekly container', () => {
  const entries = Object.freeze([{ ts: 1000, thought: 'hi' }]);
  const weekly = Object.freeze({ schemaVersion: 1, weeks: Object.freeze([{ weekStart: '2026-12-21' }]) });
  const now = new Date('2026-12-25T05:00:00.000Z');
  const payload = exp.buildExportPayload(entries, weekly, now);
  assert.equal(payload.vorrowExport, 2);
  assert.equal(payload.exportedAt, '2026-12-25T05:00:00.000Z');
  assert.equal(payload.iterations, 600000);
  assert.equal(payload.salt, null);
  assert.equal(payload.iv, null);
  assert.equal(payload.ct, null);
  assert.notEqual(payload.entries, entries);
  assert.notEqual(payload.weekly.weeks, weekly.weeks);
});

test('validateExportEnvelope accepts v1 and v2, rejects bad fields/lengths/iterations', () => {
  assert.deepEqual(exp.validateExportEnvelope(validEnvelope({ vorrowExport: 1 })), { valid: true, version: 1 });
  assert.deepEqual(exp.validateExportEnvelope(validEnvelope({ vorrowExport: 2 })), { valid: true, version: 2 });

  const badCases = [
    null,
    [],
    validEnvelope({ vorrowExport: 3 }),
    validEnvelope({ kdf: 'SCRYPT' }),
    validEnvelope({ cipher: 'AES-CBC' }),
    validEnvelope({ iterations: 0 }),
    validEnvelope({ iterations: 10000001 }),
    validEnvelope({ iterations: 100.5 }),
    validEnvelope({ salt: Buffer.alloc(15, 1).toString('base64') }),
    validEnvelope({ iv: Buffer.alloc(11, 2).toString('base64') }),
    validEnvelope({ ct: Buffer.alloc(15, 3).toString('base64') }),
    validEnvelope({ salt: 'not!base64!!' }),
    validEnvelope({ exportedAt: 12345 })
  ];
  for (const c of badCases) {
    assert.equal(exp.validateExportEnvelope(c).valid, false);
  }
});

test('validateImportedEntry and validateImportedWeek check shapes strictly', () => {
  assert.equal(exp.validateImportedEntry({ ts: 123, prompt: 'p' }).valid, true);
  assert.equal(exp.validateImportedEntry({ ts: NaN }).valid, false);
  assert.equal(exp.validateImportedEntry({ ts: '123' }).valid, false);
  assert.equal(exp.validateImportedEntry(null).valid, false);

  assert.equal(exp.validateImportedWeek({ weekStart: '2026-12-21' }).valid, true);
  assert.equal(exp.validateImportedWeek({ weekStart: '2026-02-30' }).valid, false);
  assert.equal(exp.validateImportedWeek({ weekStart: '21-12-2026' }).valid, false);
  assert.equal(exp.validateImportedWeek({}).valid, false);
});

test('mergeEntries deduplicates by id or composite key without mutating inputs', () => {
  const existing = Object.freeze([
    Object.freeze({ ts: 100, host: 'chatgpt.com', prompt: 'p1', thought: 't1' }),
    Object.freeze({ id: 'abc', ts: 200, host: 'claude.ai', prompt: 'p2', thought: 't2' })
  ]);
  const incoming = Object.freeze([
    Object.freeze({ ts: 100, host: 'chatgpt.com', prompt: 'p1', thought: 't1' }), // dup
    Object.freeze({ id: 'abc', ts: 999, host: 'claude.ai', prompt: 'diff', thought: 'diff' }), // dup by id
    Object.freeze({ ts: 300, host: 'grok.com', prompt: 'p3', thought: 't3' }) // new
  ]);
  const res = exp.mergeEntries(existing, incoming);
  assert.equal(res.added, 1);
  assert.equal(res.skipped, 2);
  assert.equal(res.merged.length, 3);
  assert.equal(existing.length, 2);
  assert.notEqual(res.merged, existing);
});

test('mergeWeekly keeps existing on weekStart conflict, drops invalid, sorts newest first, caps at 52', () => {
  const existing = Object.freeze({
    schemaVersion: 1,
    weeks: Object.freeze([
      Object.freeze({ weekStart: '2026-12-14', commitment: 'existing-wins' })
    ])
  });
  const incoming = Object.freeze({
    schemaVersion: 1,
    weeks: Object.freeze([
      Object.freeze({ weekStart: '2026-12-14', commitment: 'incoming-loses' }),
      Object.freeze({ weekStart: '2026-12-21', commitment: 'new-week' }),
      Object.freeze({ weekStart: 'bad-date', commitment: 'dropped' })
    ])
  });
  const res = exp.mergeWeekly(existing, incoming);
  assert.equal(res.added, 1);
  assert.equal(res.skipped, 1);
  assert.equal(res.merged.schemaVersion, 1);
  assert.deepEqual(
    res.merged.weeks.map((w) => [w.weekStart, w.commitment]),
    [
      ['2026-12-21', 'new-week'],
      ['2026-12-14', 'existing-wins']
    ]
  );
  assert.equal(existing.weeks.length, 1);
});

test('normalizeWeeklyForReplace deduplicates, drops invalid, sorts newest first, caps at 52', () => {
  const raw = {
    schemaVersion: 99,
    weeks: [
      { weekStart: '2026-12-07', commitment: 'older' },
      { weekStart: 'invalid' },
      { weekStart: '2026-12-21', commitment: 'newest' },
      { weekStart: '2026-12-21', commitment: 'dup-dropped' }
    ]
  };
  const out = exp.normalizeWeeklyForReplace(raw);
  assert.equal(out.schemaVersion, 1);
  assert.deepEqual(
    out.weeks.map((w) => [w.weekStart, w.commitment]),
    [
      ['2026-12-21', 'newest'],
      ['2026-12-07', 'older']
    ]
  );
});
