(function (root) {
  'use strict';

  var EXPORT_API = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./export.js')
    : root.VorrowExport;

  var GENERIC_DECRYPT_ERROR = 'Wrong passphrase or damaged file.';

  function getSubtleCrypto() {
    if (typeof crypto !== 'undefined' && crypto && crypto.subtle) return crypto;
    if (root && root.crypto && root.crypto.subtle) return root.crypto;
    throw new Error('Web Crypto unavailable');
  }

  var TEXT_ENCODER = new TextEncoder();
  var TEXT_DECODER = new TextDecoder();

  function bytesToBase64(bytes) {
    var chunks = [];
    var chunkSize = 8192;
    for (var i = 0; i < bytes.length; i += chunkSize) {
      chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(chunks.join(''));
  }

  function base64ToBytes(b64) {
    return Uint8Array.from(atob(b64), function (ch) { return ch.charCodeAt(0); });
  }

  async function deriveKey(passphrase, salt, iterations) {
    var webCrypto = getSubtleCrypto();
    var iter = typeof iterations === 'number' ? iterations : EXPORT_API.PBKDF2_ITERATIONS;
    var keyMaterial = await webCrypto.subtle.importKey(
      'raw',
      TEXT_ENCODER.encode(String(passphrase)),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return webCrypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: iter,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptJson(obj, passphrase) {
    var webCrypto = getSubtleCrypto();
    if (typeof passphrase !== 'string' || !passphrase.length) {
      throw new Error('Passphrase required');
    }
    var salt = webCrypto.getRandomValues(new Uint8Array(EXPORT_API.SALT_BYTES));
    var iv = webCrypto.getRandomValues(new Uint8Array(EXPORT_API.IV_BYTES));
    var iterations = EXPORT_API.PBKDF2_ITERATIONS;
    var exportedAt = (obj && typeof obj.exportedAt === 'string')
      ? obj.exportedAt
      : new Date().toISOString();
    // Preserve `weekly` alongside `entries` for v2 exports while stripping
    // envelope metadata fields from the encrypted plaintext.
    var plaintextObj;
    if (obj && Array.isArray(obj.entries)) {
      plaintextObj = { entries: obj.entries };
      if (obj.weekly !== undefined) plaintextObj.weekly = obj.weekly;
    } else {
      plaintextObj = obj;
    }

    var key = await deriveKey(passphrase, salt, iterations);
    var ciphertextBuf = await webCrypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      TEXT_ENCODER.encode(JSON.stringify(plaintextObj))
    );

    // Envelope omits `entries`, `weekly`, and counts so no plaintext metadata leaks.
    return {
      vorrowExport: EXPORT_API.EXPORT_VERSION,
      exportedAt: exportedAt,
      kdf: EXPORT_API.EXPORT_KDF,
      cipher: EXPORT_API.EXPORT_CIPHER,
      iterations: iterations,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(ciphertextBuf))
    };
  }

  async function decryptEnvelope(envelope, passphrase) {
    try {
      var validation = EXPORT_API.validateExportEnvelope(envelope);
      if (!validation.valid || typeof passphrase !== 'string' || !passphrase.length) {
        return { ok: false, reason: GENERIC_DECRYPT_ERROR };
      }
      var webCrypto = getSubtleCrypto();
      var salt = base64ToBytes(envelope.salt);
      var iv = base64ToBytes(envelope.iv);
      var ct = base64ToBytes(envelope.ct);
      var key = await deriveKey(passphrase, salt, envelope.iterations);
      var plainBuf = await webCrypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        ct
      );
      var data = JSON.parse(TEXT_DECODER.decode(new Uint8Array(plainBuf)));
      return { ok: true, data: data };
    } catch (_err) {
      // Never distinguish wrong passphrase from damaged ciphertext/JSON.
      return { ok: false, reason: GENERIC_DECRYPT_ERROR };
    }
  }

  var api = {
    deriveKey: deriveKey,
    encryptJson: encryptJson,
    decryptEnvelope: decryptEnvelope
  };

  Object.freeze(api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.VorrowCrypto = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
