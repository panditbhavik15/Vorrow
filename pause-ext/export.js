(function (root) {
  'use strict';

  var EXPORT_VERSION = 1;
  var EXPORT_KDF = 'PBKDF2-SHA256';
  var EXPORT_CIPHER = 'AES-GCM-256';
  // OWASP recommended baseline for PBKDF2-SHA256 (benchmarked ~101ms in Node).
  var PBKDF2_ITERATIONS = 600000;
  var SALT_BYTES = 16;
  var IV_BYTES = 12;
  var MIN_PASSPHRASE_LENGTH = 8;
  var MIN_CT_BYTES = 16; // AES-GCM 128-bit authentication tag minimum.
  var MAX_ITERATIONS = 10000000;

  var BASE64_RE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function base64ByteLength(str) {
    if (typeof str !== 'string' || !str.length) return -1;
    if (str.length % 4 !== 0) return -1;
    if (!BASE64_RE.test(str)) return -1;
    var padding = 0;
    if (str.endsWith('==')) padding = 2;
    else if (str.endsWith('=')) padding = 1;
    return (str.length / 4) * 3 - padding;
  }

  function validatePassphrase(pw, confirm) {
    if (typeof pw !== 'string' || pw.length < MIN_PASSPHRASE_LENGTH) {
      return { valid: false, reason: 'Passphrase must be at least ' + MIN_PASSPHRASE_LENGTH + ' characters.' };
    }
    if (typeof confirm !== 'string' || pw !== confirm) {
      return { valid: false, reason: 'Passphrases do not match.' };
    }
    return { valid: true };
  }

  function formatExportFilename(date) {
    var d = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
    return 'vorrow-export-' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '.json';
  }

  // Returns an envelope-shaped object with null crypto fields plus a shallow
  // copy of entries. crypto.js encrypts only { entries } and omits `entries`
  // from the final serialized envelope written to disk.
  function buildExportPayload(entries, now) {
    var list = Array.isArray(entries) ? entries.slice() : [];
    var d = now instanceof Date && !isNaN(now.getTime()) ? now : new Date();
    return {
      vorrowExport: EXPORT_VERSION,
      exportedAt: d.toISOString(),
      kdf: EXPORT_KDF,
      cipher: EXPORT_CIPHER,
      iterations: PBKDF2_ITERATIONS,
      salt: null,
      iv: null,
      ct: null,
      entries: list
    };
  }

  function validateExportEnvelope(obj) {
    if (!isPlainObject(obj)) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (
      !hasOwn(obj, 'vorrowExport') ||
      !hasOwn(obj, 'kdf') ||
      !hasOwn(obj, 'cipher') ||
      !hasOwn(obj, 'iterations') ||
      !hasOwn(obj, 'salt') ||
      !hasOwn(obj, 'iv') ||
      !hasOwn(obj, 'ct')
    ) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (obj.vorrowExport !== EXPORT_VERSION) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (obj.kdf !== EXPORT_KDF || obj.cipher !== EXPORT_CIPHER) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (
      typeof obj.iterations !== 'number' ||
      !isFinite(obj.iterations) ||
      Math.floor(obj.iterations) !== obj.iterations ||
      obj.iterations < 1 ||
      obj.iterations > MAX_ITERATIONS
    ) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (base64ByteLength(obj.salt) !== SALT_BYTES) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (base64ByteLength(obj.iv) !== IV_BYTES) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (base64ByteLength(obj.ct) < MIN_CT_BYTES) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (hasOwn(obj, 'exportedAt') && typeof obj.exportedAt !== 'string') {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    return { valid: true };
  }

  // Validates existing pause_log_v1 entry shape without adding or modifying
  // fields. Real Vorrow entries use finite numeric `ts` (no id/createdAt).
  function validateImportedEntry(raw) {
    if (!isPlainObject(raw)) {
      return { valid: false };
    }
    if (typeof raw.ts !== 'number' || !isFinite(raw.ts)) {
      return { valid: false };
    }
    return { valid: true, entry: raw };
  }

  // Deterministic deduplication key without adding an `id` field to stored
  // pause_log_v1 entries. If an entry carries an `id`, prefer it.
  function entryDedupKey(entry) {
    if (isPlainObject(entry) && (typeof entry.id === 'string' || typeof entry.id === 'number') && String(entry.id).length > 0) {
      return 'id:' + String(entry.id);
    }
    var ts = isPlainObject(entry) && typeof entry.ts === 'number' ? entry.ts : '';
    var host = isPlainObject(entry) && typeof entry.host === 'string' ? entry.host : '';
    var prompt = isPlainObject(entry) && typeof entry.prompt === 'string' ? entry.prompt : '';
    var thought = isPlainObject(entry) && typeof entry.thought === 'string' ? entry.thought : '';
    return 'ts:' + ts + '|' + host + '|' + prompt + '|' + thought;
  }

  function mergeEntries(existing, incoming) {
    var base = Array.isArray(existing) ? existing : [];
    var inc = Array.isArray(incoming) ? incoming : [];
    var merged = base.slice();
    var seen = new Set();
    for (var i = 0; i < base.length; i++) {
      seen.add(entryDedupKey(base[i]));
    }
    var added = 0;
    var skipped = 0;
    for (var j = 0; j < inc.length; j++) {
      var item = inc[j];
      var key = entryDedupKey(item);
      if (seen.has(key)) {
        skipped++;
      } else {
        seen.add(key);
        merged.push(item);
        added++;
      }
    }
    return { merged: merged, added: added, skipped: skipped };
  }

  var api = {
    EXPORT_VERSION: EXPORT_VERSION,
    EXPORT_KDF: EXPORT_KDF,
    EXPORT_CIPHER: EXPORT_CIPHER,
    PBKDF2_ITERATIONS: PBKDF2_ITERATIONS,
    SALT_BYTES: SALT_BYTES,
    IV_BYTES: IV_BYTES,
    MIN_PASSPHRASE_LENGTH: MIN_PASSPHRASE_LENGTH,
    validatePassphrase: validatePassphrase,
    formatExportFilename: formatExportFilename,
    buildExportPayload: buildExportPayload,
    validateExportEnvelope: validateExportEnvelope,
    validateImportedEntry: validateImportedEntry,
    entryDedupKey: entryDedupKey,
    mergeEntries: mergeEntries
  };

  Object.freeze(api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.VorrowExport = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
