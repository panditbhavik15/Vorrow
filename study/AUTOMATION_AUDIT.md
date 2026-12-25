# Scoped Security and Privacy Audit — Vorrow (SCALE Stage A)

- **Task ID:** `VOR-A-003`
- **SCALE Stage:** `A — Automation`
- **Auditor Role:** `Quality + Security` (executed via native subagent `0fea9923-3968-4374-b676-509f65f98605`)
- **Commit audited:** `bd8b873` (`refactor: replace hand-rolled helpers with JS/Web standard library APIs`)
- **Date:** `2026-12-25`
- **Verdict:** No `critical` or `high` findings; **1 medium**, **4 low**, **5 info** findings recorded.

> **Not a certification:** This is a scoped static review of the extension source code and repo configuration. It is not a security certification, compliance attestation, or formal penetration test.

## 1. Scope and Method

**Files inspected in full:**
- `pause-ext/manifest.json` (44 lines)
- `pause-ext/package.json` (9 lines)
- `pause-ext/settings.js` (162 lines)
- `pause-ext/crypto.js` (135 lines)
- `pause-ext/export.js` (316 lines)
- `pause-ext/weekly.js` (743 lines)
- `pause-ext/content.js` (1,026 lines)
- `pause-ext/popup.html` (1,210 lines)
- `pause-ext/popup.js` (2,111 lines)
- `pause-ext/styles.css` (422 lines)
- `PRIVACY.md` (40 lines), `SECURITY.md` (39 lines), `README.md` (154 lines)
- `.github/workflows/release-zip.yml` (23 lines)

**Checks performed:**
- Manual line-by-line review of manifest permissions, host match patterns, storage API usage, encryption/decryption flow, passphrase handling, DOM sinks, network calls, and dependency manifests.
- Pattern scans across `pause-ext/` for `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource`, `importScripts`, `chrome.storage`, `localStorage`, `sessionStorage`, `indexedDB`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, inline handlers, `console.*`, messaging, clipboard, and object URLs.
- Repository-wide regex scan (excluding `.git/` and binary assets) for committed secrets/credentials/private keys.

## 2. Factual Clarifications vs. Initial Assumptions

1. **Thinking Coach outbound code IS live:** `pause-ext/popup.js:1733-2111` implements opt-in `fetch()` (`popup.js:1950`) and Chrome built-in `LanguageModel` (`popup.js:1830-1892`). Zero network calls run by default or in `content.js`.
2. **Storage uses 7 Chrome storage keys, not 3:** `pause_log_v1`, `pause_settings_v1`, `pause_weekly_v1`, `pause_day_gate_v1`, `pause_session_gate_v1` (`chrome.storage.session`), `pause_onboarding_v1`, and `pause_coach_v1`.
3. **Export passphrases are never stored**, but an optional user-entered Thinking Coach API key IS stored unencrypted in `chrome.storage.local` under `pause_coach_v1` (`popup.js:1810`, `popup.js:2084-2090`).

## 3. Findings Table

| ID | Severity | Location | Description | Evidence | Recommended Action |
|---|---|---|---|---|---|
| VOR-SEC-001 | medium | `pause-ext/popup.js:1895-1900`, `pause-ext/popup.js:1950` | **URL prefix check bypass in `coachEndpointAllowed()`**: uses `startsWith()` instead of `new URL()`, allowing non-localhost plaintext HTTP URLs (e.g., `http://localhost.example.com/...`, `http://127.0.0.1.example.com/...`, `http://localhost@example.com/...`) to pass validation and send `Authorization: Bearer <key>` plus up to 30 log entries over unencrypted HTTP. `postToEndpoint()` also does not set `redirect: 'error'`. | `return s.startsWith('https://') \|\| s.startsWith('http://localhost') \|\| s.startsWith('http://127.0.0.1');` | Parse with `new URL(endpoint)`; require `url.protocol === 'https:'` or `(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))`; reject credentials (`url.username`/`url.password`); consider `redirect: 'error'`. (`TASK_BOARD.md`: `VOR-A-SEC-01`) |
| VOR-SEC-002 | low | `pause-ext/popup.js:1810`, `pause-ext/popup.js:2076-2090`, `pause-ext/popup.js:1937` | **Optional Coach API key persisted in plaintext & retained across preset switches**: `pause_coach_v1` stores `key` in unencrypted `chrome.storage.local` (disclosed in `PRIVACY.md:14-15` and `popup.html:1111`). Switching from `openai`/`openrouter` to `ollama`/`lmstudio` does not clear `#pp-coach-key`, so saving can send the old cloud API key in `Authorization: Bearer <key>` to a local endpoint. | `if (cfg.key) headers['Authorization'] = 'Bearer ' + cfg.key;` (`popup.js:1937`); `presetEl` change listener (`popup.js:2076-2083`) never clears `ky.value`. | Clear `ky.value` when switching to `ollama`/`lmstudio`/`local`, omit `Authorization` for localhost presets unless opted in, and consider a session-only key option. (`VOR-A-SEC-02`) |
| VOR-SEC-003 | low | `pause-ext/export.js:18`, `pause-ext/export.js:126-130` | **Permissive `iterations` range on import**: `validateExportEnvelope()` accepts any integer `1 <= iterations <= 10000000`. Crafted/downgraded envelopes can specify `iterations: 1` (weak KDF) or `10000000` (CPU stall in popup). | `if (!Number.isInteger(obj.iterations) \|\| obj.iterations < 1 \|\| obj.iterations > MAX_ITERATIONS)` (`MAX_ITERATIONS = 10000000`) | Tighten lower bound (e.g., `>= 100000` or `>= 600000` if no legacy lower-iteration files exist) and upper bound (e.g., `2000000`). (`VOR-A-SEC-03`) |
| VOR-SEC-004 | low | `pause-ext/weekly.js:319,323`, `pause-ext/export.js:150-170` | **Plain `{}` accumulator indexed by untrusted imported strings**: `validateImportedEntry()` preserves extra fields verbatim; `computeWeekStats()` indexes plain `{}` objects (`reasonCounts[tag]`, `platformCounts[plat]`), allowing prototype key collisions (e.g., `toString`) that corrupt stats counts. Not XSS (escaped on render). | `reasonCounts[tag] = (reasonCounts[tag] \|\| 0) + 1;` (`weekly.js:319`); `platformCounts[plat] = (platformCounts[plat] \|\| 0) + 1;` (`weekly.js:323`) | Use `Object.create(null)` or `Map` for string-keyed accumulators; consider stripping `__proto__`/`constructor`/`prototype` on import. (`VOR-A-SEC-04`) |
| VOR-SEC-005 | low | `pause-ext/popup.js:372,417,428,442,456` | **Encrypted import lacks file-size cap and `MAX_LOG = 500` cap**: `content.js:368` caps `pause_log_v1` at 500 entries, but `handleEncryptedImportSubmit()` reads `await file.text()` with no size limit and writes `validIncoming` / `mergedEntries.merged` without capping at 500. | `var text = await file.text();` (`popup.js:372`); `await chrome.storage.local.set({ [STORE_KEY]: validIncoming });` (`popup.js:428`) | Enforce a reasonable max file size before `file.text()` and enforce or warn above `MAX_LOG = 500` on import. (`VOR-A-SEC-05`) |
| VOR-SEC-006 | info | `pause-ext/popup.js:1825-1828` | **`setCoachAnswer(html)` accepts raw HTML**: currently safe because all 12 non-empty call sites wrap dynamic text in `coachEsc()`, but accepting HTML is a future maintenance footgun. | `if (el) el.innerHTML = html \|\| '';` | Refactor to accept plain text and render with text nodes / `<br>` elements. |
| VOR-SEC-007 | info | `pause-ext/popup.js:1683-1704`, `pause-ext/content.js:965-969` | **Debug hooks present in production files**: gated behind `window.__vorrowDebug` (isolated world in `content.js`), exposing only listener count / storage byte counts & array lengths. `window.__vorrowInitCoach` (`popup.js:2110`) is deleted after init (`popup.js:1725`). | `if (window.__vorrowDebug) { window.__vorrowStorageAudit = ... }` | Document as test hooks or strip in release packaging. |
| VOR-SEC-008 | info | `pause-ext/popup.html:1184,1187`, `PRIVACY.md`, `SECURITY.md`, `README.md`, `pause-ext/manifest.json:4-5`, `pause-ext/package.json:3` | **Documentation and UI copy drift**: footer says `"No data leaves your browser."` despite opt-in Thinking Coach; `SECURITY.md` lists only 4 hosts and 1 storage key; `PRIVACY.md` omits `pause_weekly_v1` and `pause_onboarding_v1`; versions mismatch (`1.0.5` vs `1.0.0` vs `2.2.0`). | `popup.html:1187`; `SECURITY.md:14,16`; `PRIVACY.md:6-15`; `README.md:4` | README updated in this slice; align `popup.html` footer, `PRIVACY.md`, `SECURITY.md`, and version numbers in follow-up task `VOR-A-SEC-06`. |
| VOR-SEC-009 | info | `pause-ext/manifest.json:1-44` | **Relies on MV3 default CSP; no Shadow DOM on injected panel**: Chrome MV3 default CSP enforces `script-src 'self'; object-src 'self';`. `content.js` appends panel DOM to host-page `document.body`. | No explicit `content_security_policy` key in `manifest.json`; `document.body.appendChild(panel)` | Optional explicit MV3 CSP (`script-src 'self'; object-src 'none'; base-uri 'none';`); consider Shadow DOM for host-page isolation. |
| VOR-SEC-010 | info | `pause-ext/popup.html:1168`, `pause-ext/popup.js:428,456` | **Minor v1 Replace-mode copy mismatch & `Clear` scope**: Replace confirmation mentions weekly commitments even for v1 imports (which leave `pause_weekly_v1` untouched). `Clear` deletes only `pause_log_v1` (`popup.js:797`). | `popup.html:1168`: `"I understand this will replace my current reflections and weekly commitments."` | Clarify in UI/docs that v1 imports keep weekly commitments and `Clear` removes reflections only. |

**Finding counts by severity:** `critical: 0`, `high: 0`, `medium: 1`, `low: 4`, `info: 5`.

## 4. Areas Checked With No Findings

- **Permissions minimization (`pause-ext/manifest.json:6`):** Single permission `"storage"`. No `host_permissions`, `optional_permissions`, `tabs`, `webRequest`, `scripting`, `cookies`, `downloads`, `clipboardRead`/`clipboardWrite`, `background`, `web_accessible_resources`, or `externally_connectable`.
- **Host matching (`manifest.json:26-38`, `settings.js:8-15,58-68`):** 11 HTTPS content-script patterns map cleanly to 6 sites / 8 canonical hosts via `resolveHostKey()`.
- **Default network behavior:** Zero network calls run by default or inside `content.js`, `settings.js`, `weekly.js`, `export.js`, `crypto.js`, or the primary IIFE of `popup.js`. No `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource`, or `importScripts`.
- **Web Crypto parameters (`export.js:10-17`, `crypto.js:35-94`):** `PBKDF2-SHA256`, `600000` iterations, `16`-byte random salt, `12`-byte random IV, `AES-GCM-256` with non-extractable keys and 128-bit auth tag minimum (`MIN_CT_BYTES = 16`). Plaintext metadata (`entries`, `weekly`, counts) omitted from envelope.
- **Passphrase handling & logging:** `clearExportInputs()` (`popup.js:202`) and `clearImportInputs()` (`popup.js:209`) clear DOM inputs on submit, error, `finally`, cancel, and form switch. No `console.*` call logs passphrases, API keys, prompts, thoughts, notes, or decrypted payloads.
- **Wrong-passphrase error leakage (`crypto.js:8,97-118`, `popup.js:389`):** Single generic error `'Wrong passphrase or damaged file.'` returned for validation failure, wrong passphrase, tampered ciphertext, and JSON parse error.
- **Browser storage APIs:** Zero `localStorage`, `sessionStorage`, or `indexedDB` usage in `pause-ext/`.
- **DOM injection / dynamic execution:** Zero `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, string `setTimeout`/`setInterval`, `javascript:` URLs, inline `<script>`, or inline event handlers. Every verified `innerHTML` site escapes dynamic data with `esc()` / `coachEsc()` or uses static literals.
- **Dependency surface (`pause-ext/package.json`):** Zero third-party runtime or dev dependencies, zero CDN scripts/fonts/CSS, no build step required.
- **Messaging, clipboard, object URLs:** Zero messaging or clipboard API usage; `triggerDownload()` (`popup.js:275-285`) uses a generated filename and calls `URL.revokeObjectURL(url)` after 1,000 ms.
- **Committed secrets scan:** Regex scan across all non-binary tracked files (excluding `.git/`) returned zero matches.

## 5. Audit Limitations

- Static source review and pattern scanning only; no dynamic execution in Chrome, fuzzing, or live penetration testing against target AI chat sites.
- Not a security certification, SOC 2 / ISO 27001 / GDPR compliance attestation, or formal cryptographic audit.
- Git commit history (`.git/`) and binary image assets were excluded from the secret scan.
- Real-world DOM interactions (Lexical/ProseMirror injection, Chrome built-in `LanguageModel` download flow) were not exercised dynamically.
