'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vorCrypto = require('../pause-ext/crypto.js');
const exp = require('../pause-ext/export.js');

test('encryptJson and decryptEnvelope round-trip v2 payload without leaking metadata', async () => {
  const payload = exp.buildExportPayload(
    [{ ts: 1700000000000, host: 'chatgpt.com', prompt: 'secret prompt', thought: 'secret thought' }],
    { schemaVersion: 1, weeks: [{ weekStart: '2026-12-21', commitment: 'secret commitment' }] },
    new Date('2026-12-25T05:00:00.000Z')
  );
  const envelope = await vorCrypto.encryptJson(payload, 'correct-horse-battery-staple');

  assert.equal(envelope.vorrowExport, 2);
  assert.equal(envelope.kdf, 'PBKDF2-SHA256');
  assert.equal(envelope.cipher, 'AES-GCM-256');
  assert.equal(envelope.iterations, 600000);
  assert.equal(Object.hasOwn(envelope, 'entries'), false);
  assert.equal(Object.hasOwn(envelope, 'weekly'), false);
  assert.equal(JSON.stringify(envelope).includes('secret prompt'), false);
  assert.equal(JSON.stringify(envelope).includes('secret commitment'), false);

  const decrypted = await vorCrypto.decryptEnvelope(envelope, 'correct-horse-battery-staple');
  assert.equal(decrypted.ok, true);
  assert.deepEqual(decrypted.data.entries, payload.entries);
  assert.deepEqual(decrypted.data.weekly, payload.weekly);
});

test('wrong passphrase and tampered ciphertext return identical generic error', async () => {
  const payload = exp.buildExportPayload([{ ts: 1, thought: 'hello' }], null, new Date('2026-12-25T05:00:00.000Z'));
  const envelope = await vorCrypto.encryptJson(payload, 'valid-passphrase-1');

  const wrongPw = await vorCrypto.decryptEnvelope(envelope, 'wrong-passphrase-2');
  assert.deepEqual(wrongPw, { ok: false, reason: 'Wrong passphrase or damaged file.' });

  const ctBuf = Buffer.from(envelope.ct, 'base64');
  ctBuf[0] ^= 0xff;
  const tampered = Object.assign({}, envelope, { ct: ctBuf.toString('base64') });
  const tamperedRes = await vorCrypto.decryptEnvelope(tampered, 'valid-passphrase-1');
  assert.deepEqual(tamperedRes, { ok: false, reason: 'Wrong passphrase or damaged file.' });
});

test('encryptJson requires non-empty string passphrase', async () => {
  await assert.rejects(() => vorCrypto.encryptJson({ entries: [] }, ''), /Passphrase required/);
  await assert.rejects(() => vorCrypto.encryptJson({ entries: [] }, null), /Passphrase required/);
});

test('decryptEnvelope rejects invalid envelope with generic error', async () => {
  const res = await vorCrypto.decryptEnvelope({ bad: true }, 'valid-passphrase-1');
  assert.deepEqual(res, { ok: false, reason: 'Wrong passphrase or damaged file.' });
});
