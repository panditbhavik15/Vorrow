(function (root) {
  'use strict';

  var WEEKLY_API = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./weekly.js')
    : (root && root.VorrowWeekly);
  var I18N = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./i18n.js')
    : (root && root.VorrowI18n);

  function localized(key, vars, language, fallback) {
    if (I18N && typeof I18N.t === 'function') return I18N.t(key, vars, language);
    return fallback;
  }

  var EXPORT_VERSION = 2;
  var SUPPORTED_EXPORT_VERSIONS = [1, 2];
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
  var YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function isValidYmd(str) {
    if (typeof str !== 'string') return false;
    var m = YMD_RE.exec(str.trim());
    if (!m) return false;
    var y = parseInt(m[1], 10);
    var mo = parseInt(m[2], 10);
    var d = parseInt(m[3], 10);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
    var dt = new Date(y, mo - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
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

  function validatePassphrase(pw, confirm, language) {
    if (typeof pw !== 'string' || pw.length < MIN_PASSPHRASE_LENGTH) {
      return {
        valid: false,
        reasonKey: 'export.tooShort',
        reason: localized('export.tooShort', { min: MIN_PASSPHRASE_LENGTH }, language,
          'Passphrase must be at least ' + MIN_PASSPHRASE_LENGTH + ' characters.')
      };
    }
    if (typeof confirm !== 'string' || pw !== confirm) {
      return {
        valid: false,
        reasonKey: 'export.mismatch',
        reason: localized('export.mismatch', null, language, 'Passphrases do not match.')
      };
    }
    return { valid: true };
  }

  function formatExportFilename(date) {
    var d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
    return 'vorrow-export-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
  }

  // Ensures a stable `{ schemaVersion: 1, weeks: [...] }` shape without
  // filtering or transforming individual week fields.
  function coerceWeeklyContainer(weekly) {
    var schemaVersion = (WEEKLY_API && typeof WEEKLY_API.SCHEMA_VERSION === 'number')
      ? WEEKLY_API.SCHEMA_VERSION
      : 1;
    if (!isPlainObject(weekly) || !Array.isArray(weekly.weeks)) {
      return { schemaVersion: schemaVersion, weeks: [] };
    }
    return { schemaVersion: schemaVersion, weeks: weekly.weeks.slice() };
  }

  // Returns an envelope-shaped object with null crypto fields plus shallow
  // copies of `entries` and `weekly`. crypto.js encrypts only
  // `{ entries, weekly }` and omits both from the serialized envelope.
  function buildExportPayload(entries, weekly, now) {
    var list = Array.isArray(entries) ? entries.slice() : [];
    var weeklyArg = weekly;
    var dateArg = now;
    if (weekly instanceof Date && now === undefined) {
      weeklyArg = null;
      dateArg = weekly;
    }
    var d = dateArg instanceof Date && !isNaN(dateArg.getTime()) ? dateArg : new Date();
    return {
      vorrowExport: EXPORT_VERSION,
      exportedAt: d.toISOString(),
      kdf: EXPORT_KDF,
      cipher: EXPORT_CIPHER,
      iterations: PBKDF2_ITERATIONS,
      salt: null,
      iv: null,
      ct: null,
      entries: list,
      weekly: coerceWeeklyContainer(weeklyArg)
    };
  }

  // Accepts both v1 (reflections only) and v2 (reflections + weekly) envelopes.
  // Returns `{ valid, reason?, version? }` so callers can branch cleanly.
  function validateExportEnvelope(obj, language) {
    var missing = function () {
      return {
        valid: false,
        reasonKey: 'export.missingFields',
        reason: localized('export.missingFields', null, language, 'This file is missing required fields.')
      };
    };
    if (!isPlainObject(obj)) {
      return missing();
    }
    if (
      !Object.hasOwn(obj, 'vorrowExport') ||
      !Object.hasOwn(obj, 'kdf') ||
      !Object.hasOwn(obj, 'cipher') ||
      !Object.hasOwn(obj, 'iterations') ||
      !Object.hasOwn(obj, 'salt') ||
      !Object.hasOwn(obj, 'iv') ||
      !Object.hasOwn(obj, 'ct')
    ) {
      return { valid: false, reason: 'This file is missing required fields.' };
    }
    if (!SUPPORTED_EXPORT_VERSIONS.includes(obj.vorrowExport)) {
      return missing();
    }
    if (obj.kdf !== EXPORT_KDF || obj.cipher !== EXPORT_CIPHER) {
      return missing();
    }
    if (
      !Number.isInteger(obj.iterations) ||
      obj.iterations < 1 ||
      obj.iterations > MAX_ITERATIONS
    ) {
      return missing();
    }
    if (base64ByteLength(obj.salt) !== SALT_BYTES) {
      return missing();
    }
    if (base64ByteLength(obj.iv) !== IV_BYTES) {
      return missing();
    }
    if (base64ByteLength(obj.ct) < MIN_CT_BYTES) {
      return missing();
    }
    if (Object.hasOwn(obj, 'exportedAt') && typeof obj.exportedAt !== 'string') {
      return missing();
    }
    return { valid: true, version: obj.vorrowExport };
  }

  // Validates existing pause_log_v1 entry shape without adding or modifying
  // fields. Real Vorrow entries use finite numeric `ts` (no id/createdAt).
  function validateImportedEntry(raw) {
    if (!isPlainObject(raw)) {
      return { valid: false };
    }
    if (!Number.isFinite(raw.ts)) {
      return { valid: false };
    }
    return { valid: true, entry: raw };
  }

  // Accepts any plain object with a valid YYYY-MM-DD `weekStart`.
  // Preserves all other fields verbatim; weeks without `commitment` are valid.
  function validateImportedWeek(rawWeek) {
    if (!isPlainObject(rawWeek)) {
      return { valid: false };
    }
    if (typeof rawWeek.weekStart !== 'string' || !isValidYmd(rawWeek.weekStart)) {
      return { valid: false };
    }
    return { valid: true, week: rawWeek };
  }

  function compareWeekStartDesc(a, b) {
    if (a.weekStart > b.weekStart) return -1;
    if (a.weekStart < b.weekStart) return 1;
    return 0;
  }

  function capAndSortWeeks(weeks) {
    var sorted = weeks.slice().sort(compareWeekStartDesc);
    var maxWeeks = (WEEKLY_API && typeof WEEKLY_API.MAX_WEEKS === 'number') ? WEEKLY_API.MAX_WEEKS : 52;
    return WEEKLY_API && typeof WEEKLY_API.truncateWeeks === 'function'
      ? WEEKLY_API.truncateWeeks(sorted, maxWeeks)
      : sorted.slice(0, maxWeeks);
  }

  // Normalizes a weekly object for Replace mode: ensures schemaVersion: 1,
  // drops malformed week entries, sorts newest first, and caps at 52.
  function normalizeWeeklyForReplace(weekly) {
    var schemaVersion = (WEEKLY_API && typeof WEEKLY_API.SCHEMA_VERSION === 'number')
      ? WEEKLY_API.SCHEMA_VERSION
      : 1;
    var container = coerceWeeklyContainer(weekly);
    var seen = new Set();
    var valid = [];
    for (var i = 0; i < container.weeks.length; i++) {
      var res = validateImportedWeek(container.weeks[i]);
      if (!res.valid || seen.has(res.week.weekStart)) continue;
      seen.add(res.week.weekStart);
      valid.push(res.week);
    }
    return {
      schemaVersion: schemaVersion,
      weeks: capAndSortWeeks(valid)
    };
  }

  // Merges `incomingWeekly.weeks` into `existingWeekly.weeks` by `weekStart`.
  // Existing `weekStart` wins on conflict; result is sorted newest first and
  // capped at 52 via `VorrowWeekly.truncateWeeks`. Never mutates inputs.
  function mergeWeekly(existingWeekly, incomingWeekly) {
    var schemaVersion = (WEEKLY_API && typeof WEEKLY_API.SCHEMA_VERSION === 'number')
      ? WEEKLY_API.SCHEMA_VERSION
      : 1;
    var base = coerceWeeklyContainer(existingWeekly);
    var inc = coerceWeeklyContainer(incomingWeekly);
    var combined = [];
    var seen = new Set();

    for (var i = 0; i < base.weeks.length; i++) {
      var baseCheck = validateImportedWeek(base.weeks[i]);
      if (!baseCheck.valid) continue;
      if (seen.has(baseCheck.week.weekStart)) continue;
      seen.add(baseCheck.week.weekStart);
      combined.push(baseCheck.week);
    }

    var added = 0;
    var skipped = 0;
    for (var j = 0; j < inc.weeks.length; j++) {
      var incCheck = validateImportedWeek(inc.weeks[j]);
      if (!incCheck.valid) continue;
      if (seen.has(incCheck.week.weekStart)) {
        skipped++;
      } else {
        seen.add(incCheck.week.weekStart);
        combined.push(incCheck.week);
        added++;
      }
    }

    return {
      merged: {
        schemaVersion: schemaVersion,
        weeks: capAndSortWeeks(combined)
      },
      added: added,
      skipped: skipped
    };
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
    SUPPORTED_EXPORT_VERSIONS: SUPPORTED_EXPORT_VERSIONS,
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
    validateImportedWeek: validateImportedWeek,
    normalizeWeeklyForReplace: normalizeWeeklyForReplace,
    mergeWeekly: mergeWeekly,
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
