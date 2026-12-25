# Research Log — Vorrow (SCALE Stage A)

| Date | Topic / Question | Source | Publisher | Decision Supported |
|---|---|---|---|---|
| 2026-12-25 | Zero-dependency JavaScript unit test runner for Node.js | [Node.js Test Runner (`node:test`)](https://nodejs.org/api/test.html) | OpenJS Foundation / Node.js | `DEC-002`: use built-in `node:test` + `node:assert/strict` with `node --test` instead of adding Jest/Vitest/Mocha. |
| 2026-12-25 | PBKDF2-SHA256 iteration baseline for encrypted local export | [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) | OWASP Foundation | Verified `pause-ext/export.js:13` (`PBKDF2_ITERATIONS = 600000` with `PBKDF2-HMAC-SHA256` and random 16-byte salt) matches the OWASP 600,000+ baseline. |
| 2026-12-25 | Chrome MV3 `storage` permission and storage areas | [Chrome Extensions `chrome.storage` API](https://developer.chrome.com/docs/extensions/reference/api/storage) | Google Chrome Developers | Verified `pause-ext/manifest.json:6` minimal `"storage"` permission covers `chrome.storage.local` and `chrome.storage.session` without install-time permission warnings. |
| 2026-12-25 | Existing repo CI conventions | `.github/workflows/release-zip.yml` (local repo, commit `bd8b873`) | Vorrow repository | Matched `actions/checkout@v4` and `node --check pause-ext/*.js` conventions in `.github/workflows/ci.yml`. |
| 2026-12-25 | Local runtime versions verified | `node -v` (`v24.14.1`), `npm -v` (`11.11.0`) | Local environment | Confirmed built-in `node:test`, `node:vm`, `Object.hasOwn`, and Web Crypto (`globalThis.crypto.subtle`) are available without external packages. |

## Notes

- Web search results for Node.js, OWASP, and Chrome documentation were accessed on `2026-12-25`. No page-level publication/last-modified dates were returned in the search snippets, so only access date is recorded.

## Stage L — Launch Readiness Sources

| Date | Topic / Question | Source | Publisher | Decision Supported |
|---|---|---|---|---|
| 2026-12-25 | Chrome Web Store single-purpose & privacy summary requirements | Search summary for CWS listing privacy practices (≤132 chars) | Google / Chrome Web Store | Verified `RELEASE.md` summary/single-purpose/`storage` justification alignment; flagged stale `popup.html` footer & `PRIVACY.md` update. |
| 2026-12-25 | Microsoft Edge Add-ons MV3 publish requirements | [Microsoft Edge Add-ons MV3 documentation](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/) (via search redirects) | Microsoft | Confirmed Chromium MV3 zip compatibility, Partner Center account, no remote code, single-purpose & privacy URL requirements in `study/LAUNCH_READINESS.md`. |
| 2026-12-25 | Firefox AMO MV3 `browser_specific_settings.gecko.id` & `storage.session` | [Firefox Extension Workshop — MV3 & manifest](https://extensionworkshop.com/) (via search redirects) | Mozilla | Confirmed MV3 on AMO requires a permanent `gecko.id` in `browser_specific_settings`; prevented fabricating a fake `manifest.firefox.json`. |
| 2026-12-25 | Local WCAG 2.1 contrast, static ARIA, and Node perf measurements | Inline Node `v24.14.1` script against `pause-ext/` | Local environment | Recorded actual contrast ratios (`#fff/#4f7cff` = `3.71:1` FAIL), static ARIA gaps, and Node timings (`16.74 ms` / `85.36 ms` / `78.27 ms`) in `study/LAUNCH_READINESS.md`. |
| 2026-12-25 | Visual inspection of store screenshots | `docs/screenshots/popup.png`, `docs/screenshots/insights.png` | Vorrow repository | Confirmed screenshots show pre-Controls/pre-Weekly/pre-Encrypted-Export UI and are stale launch blockers. |

## Firefox Thinking Coach Sources

| Date | Topic / Question | Source | Publisher | Status | Decision Supported |
|---|---|---|---|---|---|
| 2026-12-25 | Does Firefox support `window.LanguageModel` (Prompt API)? | Web search (`dev.to`, `logrocket.com`, Mozilla standards position) | Community / Mozilla | Verified by search (no native implementation as of 2026) | `localUnavailableMessage()` explains Firefox lacks Chrome's built-in AI; no fake fallback added. |
| 2026-12-25 | Can content scripts call `chrome.action.openPopup()` / `browser.action.openPopup()`? | [Chrome `chrome.action`](https://developer.chrome.com/docs/extensions/reference/api/action) & [MDN `action.openPopup()`](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/action/openPopup) (via search) | Google / Mozilla | Verified by docs (content scripts lack `action` API; requires user action in trusted extension context) | Did not add message-passing/background script; Coach remains popup-only. |
| 2026-12-25 | Firefox custom-endpoint CORS behavior from popup `fetch()` | Not live-tested in Firefox | Local environment | **Unverified live** | Noted as unverified in `study/FIREFOX_COACH_DISCOVERY.md` and `study/FIREFOX_COACH_GAP.md`. |

## Store Submission Package Sources

| Date | Topic / Question | Source | Publisher | Status | Decision Supported |
|---|---|---|---|---|---|
| 2026-12-25 | Chrome Web Store image specs (`1280x800` / `640x400`, `128x128` icon, `440x280` tile) & `$5` registration fee | [Chrome Web Store images](https://developer.chrome.com/docs/webstore/images/), [registration](https://developer.chrome.com/docs/webstore/register/) (via search) | Google | Verified by search (exact current title/long-desc caps marked unverified) | `study/STORE_REQUIREMENTS.md`, `study/SCREENSHOT_PLAN.md`, `study/SUBMISSION_CHECKLIST.md`. |
| 2026-12-25 | Microsoft Edge Add-ons description (`250–10,000` chars), keywords (up to 7), `300x300` icon, up to 6 screenshots, no competing browser names | Microsoft Edge docs / `turbostarter.dev` / `playmockup.com` (via search) | Microsoft / Community | Verified by search | `study/STORE_LISTING.md`, `study/STORE_REQUIREMENTS.md`, `study/SUBMISSION_CHECKLIST.md`. |
| 2026-12-25 | Firefox AMO summary (`<= 250` chars), Markdown description (no HTML), `128x128` icon, `1280x800` screenshots | [Extension Workshop](https://extensionworkshop.com/) / `playmockup.com` / `dev.to` (via search) | Mozilla / Community | Verified by search (screenshot count cap & exact fee/review time marked unverified) | `study/STORE_LISTING.md`, `study/STORE_REQUIREMENTS.md`, `study/SUBMISSION_CHECKLIST.md`. |
