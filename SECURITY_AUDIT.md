# Vorrow — Security & Privacy Audit

**Audited commit:** `4e54d71` (`pause-ext/` v`2.2.1`)

## 1. Chrome Permissions
- `pause-ext/manifest.json` requests **only** `["storage"]`.
- Content scripts match 11 explicit HTTPS patterns across 6 AI chat hosts (no `<all_urls>`, no `tabs`, no `cookies`, no `webRequest`, no broad `host_permissions`).

## 2. Dynamic Code & Dangerous Sink Review
- No `eval()`, `new Function()`, or `document.write()` calls found in `pause-ext/*.js`.
- No `localStorage` usage found in `pause-ext/*.js` (uses extension storage via `browser-api.js`).
- `innerHTML` is used in `content.js` and `popup.js` for template rendering; dynamic fields from storage pass through `esc()` (covered by `tests/popup-helpers.test.js` and `tests/content-helpers.test.js`).

## 3. External Network Requests & API Key Handling
- **Default behavior:** zero external network requests.
- **Opt-in Thinking Coach:** `fetch()` is invoked only inside `postToEndpoint()` (`pause-ext/popup.js:1974`) on explicit user button click.
- **`VOR-SEC-001` (RESOLVED in `2.2.1`):** `coachEndpointAllowed()` (`pause-ext/popup.js:1907-1923`) strictly parses with `new URL()`, rejects embedded URL credentials (`username`/`password`), requires `https:` for remote endpoints, and restricts `http:` strictly to `localhost`, `127.0.0.1`, and `[::1]`. Tested by `coachEndpointAllowed parses URLs strictly and rejects bypasses/credentials`.
- API key is stored locally inside `pause_coach_v1` (not included in encrypted exports) and cleared by **Forget key**.

## 4. Export Encryption
- `pause-ext/crypto.js` + `export.js` use AES-GCM-256 with PBKDF2-SHA256 (600,000 iterations, 16-byte salt, 12-byte IV).
- Wrong passphrase and tampered ciphertext return identical generic errors (verified in `tests/crypto.test.js`).

## 5. Remaining Recommendations
- Never add `<all_urls>` or remote analytics.
- Keep `esc()` applied to every future dynamic template string.
- Continue running `npm test` and regex secret scanning in `.github/workflows/ci.yml`.
