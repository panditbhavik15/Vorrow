# Launch Readiness Checklist — Vorrow (SCALE Stage L)

- **Scope:** Public release readiness evaluation across Chrome, Edge, Brave, and Firefox (no new features).
- **Date:** `2026-12-25`
- **Version evaluated:** `2.2.1` (`pause-ext/manifest.json`, patch bump from `2.2.0` per `DEC-006`).
- **Base commit:** `a2148db` (post-Stage A baseline) + Stage L launch-prep edits.
- **Top-level verdict:** **BLOCKED** (for immediate public store submission) — Chromium code/packaging is nearly ready, but **mandatory release artifacts and live checks remain incomplete**: stale screenshots, missing `manifest.firefox.json` (no Gecko ID), placeholder `[STORE_ID]`, unfilled `study/VERDICT.md`, unobserved live browser/screen-reader/performance checks, and open `VOR-SEC-001` (medium).

> **Limitations:** This checklist is NOT a store approval, NOT a legal/privacy compliance review, NOT a security certification, and NOT a full WCAG conformance audit. Checks that require a live browser, screen reader, store developer account, or external audit are marked `BLOCKED` honestly.

---

## 1. Environment and Configuration

| Item | Status | Evidence | Owner |
|---|---|---|---|
| MV3 manifest valid JSON & version `2.2.1` | PASS | `npm run check:manifest` → `manifest.json valid JSON, MV3, v2.2.1` | Automation + DevOps |
| Zero runtime dependencies & zero build step in `pause-ext/` | PASS | `pause-ext/package.json` has no `dependencies`/`devDependencies`; no bundler | Automation + DevOps |
| Minimal permissions (`["storage"]` only) | PASS | `pause-ext/manifest.json:6` | Quality + Security |
| Automated unit test suite passing (deterministic) | PASS | `npm test`: `40/40` pass across repeated runs (zero edits to extension logic in Stage L) | Software Engineering |
| Live GitHub Actions CI run observed green | BLOCKED | Pushed `a2148db` to `origin/main`, but Actions run result has not been queried/verified in this session | Automation + DevOps |
| `manifest.firefox.json` present & matching `2.2.1` | BLOCKED | File does not exist in repository; AMO MV3 requires a permanent `browser_specific_settings.gecko.id` (cannot invent) | Automation + DevOps |

## 2. Security and Privacy

### Audit Dispositions (all 10 findings from `study/AUTOMATION_AUDIT.md`)

No `critical` or `high` findings were reported in `study/AUTOMATION_AUDIT.md`. Every finding is dispositioned below:

| Audit ID | Severity | Location | Launch Status | Rationale / Evidence |
|---|---|---|---|---|
| VOR-SEC-001 | medium | `pause-ext/popup.js:1895-1900,1950` | **Deferred to post-launch** (flagged risk; recommend fixing before public store push) | `coachEndpointAllowed()` uses `startsWith()` instead of `new URL()`, permitting `http://localhost.example.com` or `http://localhost@example.com` only if a user manually types such a URL. Does not trigger by default. Tracked as `VOR-A-SEC-01`. |
| VOR-SEC-002 | low | `pause-ext/popup.js:1810,2076-2090,1937` | Deferred to post-launch | Optional Coach API key stored in local extension storage (now explicitly disclosed in `PRIVACY.md`); preset switch to localhost leaves input populated. Tracked as `VOR-A-SEC-02`. |
| VOR-SEC-003 | low | `pause-ext/export.js:18,126-130` | Deferred to post-launch | `validateExportEnvelope()` accepts `iterations` in `1..10000000` on user-imported files; exports always emit `600000`. Tracked as `VOR-A-SEC-03`. |
| VOR-SEC-004 | low | `pause-ext/weekly.js:319,323`, `export.js:150-170` | Deferred to post-launch | Plain `{}` accumulators indexed by imported strings can collide with `Object.prototype` keys (e.g., `toString`); not XSS (escaped on render). Tracked as `VOR-A-SEC-04`. |
| VOR-SEC-005 | low | `pause-ext/popup.js:372,417,428,442,456` | Deferred to post-launch | Import lacks file-size cap and `MAX_LOG = 500` cap; affects only user-chosen local files. Tracked as `VOR-A-SEC-05`. |
| VOR-SEC-006 | info | `pause-ext/popup.js:1825-1828` | Accepted risk | `setCoachAnswer(html)` accepts raw HTML; all 12 non-empty call sites escape with `coachEsc()`. Refactor tracked in backlog. |
| VOR-SEC-007 | info | `pause-ext/popup.js:1683-1704`, `content.js:965-969` | Accepted risk | Debug hooks gated behind `window.__vorrowDebug` expose only counts/byte sizes. |
| VOR-SEC-008 | info | `PRIVACY.md`, `SECURITY.md`, `README.md`, `pause-ext/package.json`, `.github/workflows/release-zip.yml`, `pause-ext/popup.html:1184,1187` | **Partially closed (doc-only)** | `PRIVACY.md`, `SECURITY.md`, `README.md`, `pause-ext/package.json`, and `release-zip.yml` updated in Stage L to match all 7 storage keys, 11 host patterns, and version `2.2.1`. `popup.html` footer copy (`"No data leaves your browser."`) remains to align in `VOR-A-SEC-06` (deferred to avoid touching extension HTML in this slice). |
| VOR-SEC-009 | info | `pause-ext/manifest.json:1-44` | Accepted risk | Relies on Chrome MV3 default CSP (`script-src 'self'; object-src 'self';`). Shadow DOM isolation optional future hardening. |
| VOR-SEC-010 | info | `pause-ext/popup.html:1168`, `popup.js:428,456` | Accepted risk | Replace-mode checkbox wording mentions weekly commitments even for v1 imports (which preserve `pause_weekly_v1`); `Clear` removes `pause_log_v1` only (documented in `README.md`). |

### Additional Security & Privacy Checks

| Item | Status | Evidence | Owner |
|---|---|---|---|
| `PRIVACY.md` matches all 7 storage keys & opt-in Coach | PASS | Updated `PRIVACY.md` in Stage L | Quality + Security |
| `SECURITY.md` matches all 6 sites / 11 match patterns & 7 keys | PASS | Updated `SECURITY.md` in Stage L | Quality + Security |
| Zero committed secrets in repo | PASS | `git grep` secret scan in Stage A returned 0 matches | Quality + Security |
| `pause-ext/popup.html` footer copy aligned with opt-in Coach | CONDITIONAL PASS | Still says `"No data leaves your browser."` (`popup.html:1187`); tracked in `VOR-A-SEC-06` | Launch + Growth |

## 3. Accessibility

| Item | Status | Evidence | Owner |
|---|---|---|---|
| WCAG 2.1 contrast — popup/panel primary, secondary, muted, links, onboarding btn | PASS | Computed ratios: `#e8e8ea/#16181d` `14.51:1`, `#c9ccd2/#16181d` `11.04:1`, `#8a8f98/#16181d` `5.47:1`, `#8a8f98/#0f1115` `5.82:1`, `#9ec1ff/#16181d` `9.75:1`, `#fff/#2b5cd9` `5.78:1` | UI/UX Specialist |
| WCAG 2.1 contrast — content panel/after-check primary button (`#fff` on `#4f7cff`) | **FAIL** | Computed ratio: **`3.71:1`** (passes AA Large only; below `4.5:1` for normal text). Fix hypothesis: darken `#4f7cff` to `#2b5cd9` (`5.78:1`, matching onboarding button). Deferred from Stage L to avoid modifying `styles.css`. | UI/UX Specialist |
| Static ARIA & motion markers (`popup.html`, `styles.css`) | CONDITIONAL PASS | Present: `role="switch"` (2), `role="dialog" + aria-modal`, `aria-live` (2), `aria-expanded` (2), `aria-pressed` (4), `:focus-visible` (popup + content), `prefers-reduced-motion` (popup), `pp-sr-only`. **Missing:** `<html lang="en">` and `<title>` on `popup.html`, and `prefers-reduced-motion` in `styles.css`. | UI/UX Specialist |
| Live keyboard navigation through popup and gate | BLOCKED | Requires interactive Chrome browser session (not available in this environment). Manual checklist exists in `study/QA.md` step 23. | UI/UX Specialist |
| Screen reader pass (popup open, gate open, check-in, weekly ritual) | BLOCKED | Requires NVDA/VoiceOver/ChromeVox in a live browser (not available in this environment). | UI/UX Specialist |

## 4. Performance

| Item | Status | Evidence | Owner |
|---|---|---|---|
| Pure compute @ 5,000 log entries + 52 weekly entries (Node `v24.14.1`) | PASS | `computeInsightsRaw` + `insightsFingerprint` + `computeTrends` + `matchesFilters` + `computeFollowThrough` + `computeWeekStats` + `pickHighlight`: **`16.74 ms`** total | UI/UX Specialist |
| Export round-trip (100 entries + 12 weeks, PBKDF2 600k + AES-GCM-256) | PASS | Encrypt + serialize: **`85.36 ms`** (`41,005` bytes). Parse + validate + decrypt + merge: **`78.27 ms`**. | UI/UX Specialist |
| Live popup DOM open/paint time @ 5,000 entries | BLOCKED | Requires interactive Chrome DevTools profiling (not available in this environment). | UI/UX Specialist |
| Live gate open time on 2+ supported platforms | BLOCKED | Requires authenticated live browser sessions on ChatGPT/Claude/Gemini/etc. (not available in this environment). | UI/UX Specialist |

## 5. Release and Rollback

| Item | Status | Evidence | Owner |
|---|---|---|---|
| Version bump `2.2.0` → `2.2.1` in `pause-ext/manifest.json` | PASS | Updated `pause-ext/manifest.json:5`; recorded in `DECISIONS.md` (`DEC-006`) | Automation + DevOps |
| `pause-ext/package.json` & `.github/workflows/release-zip.yml` match `manifest.json` version | PASS | Both now read version dynamically from `manifest.json` → `vorrow-pause-2.2.1.zip` | Automation + DevOps |
| `CHANGELOG.md` updated for `2.2.1` | PASS | Added `[2.2.1] — 2026-12-25` section | Automation + DevOps |
| Local zip artifact built (`vorrow-pause-2.2.1.zip`) | BLOCKED | `zip` CLI not installed in Windows PowerShell environment; `Compress-Archive` can build locally or trigger `.github/workflows/release-zip.yml` on GitHub | Automation + DevOps |
| Rollback plan documented | CONDITIONAL PASS | Standard Git revert (`git revert`) + re-upload previous store zip. No explicit rollback drill run yet. | Automation + DevOps |
| No release tag / no publication performed | PASS | Neither `git tag` nor store upload executed | Automation + DevOps |

## 6. Documentation and Onboarding

| Item | Status | Evidence | Owner |
|---|---|---|---|
| Vorrow `README.md` reflects `2.2.1`, browsers, install pointers, limitations | PASS | Updated in Stage L | Launch + Growth |
| `study/VERDICT.md` completed with study outcome | **BLOCKED** | File still contains `[FILL IN]` template placeholders | Launch + Growth |
| `docs/screenshots/popup.png` & `insights.png` match current UI | **BLOCKED (stale)** | Visual inspection confirms both show pre-Controls / pre-Weekly / pre-Encrypted-Export v1.0.x UI; no screenshot generator script exists in repo | Launch + Growth |
| SCALE + HERO kit `README.md` includes verbatim lifecycle & architecture Mermaid diagrams | PASS | Added `"Architecture and lifecycle"` section between `"Quick start"` and `"Compatibility"` in extracted kit `README.md` | HERO Orchestrator |

## 7. Store Listing Readiness (per browser)

| Browser / Store | Status | Present | Missing / Blocker | Owner |
|---|---|---|---|---|
| **Chrome Web Store** | BLOCKED | Name (`Vorrow — Pause: think first`), summary (≤132 chars in `RELEASE.md`), category (`Productivity`), language (`English`), icons (`16/32/48/128`), `PRIVACY.md` URL path, single-purpose & `storage` justification (`RELEASE.md`) | Real `[STORE_ID]`, fresh screenshots (current ones are stale v1.0.x UI), live `v2.2.1` zip upload & QA sign-off (`study/QA.md`), live Actions CI check | Launch + Growth |
| **Microsoft Edge Add-ons** | BLOCKED | MV3 package compatible with Chromium; no remote code; zero deps | Partner Center developer account submission, Edge local smoke test, store promotional tiles, fresh screenshots, privacy URL | Launch + Growth |
| **Brave (Chrome Web Store / unpacked)** | CONDITIONAL PASS | Installs the Chrome Web Store MV3 package or unpacked `pause-ext/` | Dependent on Chrome Web Store publication; no Brave-specific live smoke test run | Launch + Growth |
| **Firefox AMO** | **BLOCKED** | Core JS uses Web standard APIs + `chrome.storage` (aliased in Firefox) | **`pause-ext/manifest.firefox.json` does not exist**; needs permanent `browser_specific_settings.gecko.id`, `strict_min_version`, Firefox `storage.session` & `LanguageModel` compatibility check (on-device Chrome AI unavailable on Firefox), AMO listing metadata & fresh screenshots | Automation + DevOps |

---

## Launch Blockers Summary

1. **Stale store screenshots (`docs/screenshots/popup.png`, `insights.png`)** — Launch + Growth (need fresh captures of v2.2.1 UI showing Controls, Weekly Reflection, Follow-through, Trends, and Encrypted Export/Import).
2. **Missing `pause-ext/manifest.firefox.json`** — Automation + DevOps (cannot target Firefox AMO without permanent `gecko.id` and Firefox runtime testing).
3. **Unfilled `study/VERDICT.md` & placeholder `[STORE_ID]`** — Launch + Growth.
4. **Live manual checks unobserved** — UI/UX Specialist (keyboard nav, screen reader pass, popup open time @ 5,000 entries, gate open time on 2+ live AI sites, `study/QA.md` full run).
5. **Contrast failure on content panel/after-check primary button (`3.71:1`, `#fff` on `#4f7cff`)** — UI/UX Specialist (`styles.css`).
6. **Live GitHub Actions CI run unobserved** — Automation + DevOps.

## Accepted / Deferred Risks Summary

- **Deferred (recommended pre-store):** `VOR-SEC-001` (medium — `coachEndpointAllowed()` `startsWith()` check).
- **Deferred (post-launch):** `VOR-SEC-002`, `VOR-SEC-003`, `VOR-SEC-004`, `VOR-SEC-005` (low), plus `VOR-SEC-008` remaining `popup.html:1187` footer text.
- **Accepted risk:** `VOR-SEC-006`, `VOR-SEC-007`, `VOR-SEC-009`, `VOR-SEC-010` (info).
- **Missing minor a11y markers:** `<html lang="en">` and `<title>` in `popup.html`, `prefers-reduced-motion` in `styles.css`.
