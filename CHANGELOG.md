# Changelog

## [Unreleased] — Hindi localization
### Added
- English/Hindi language selector in the popup. The choice is stored in `pause_settings_v1.language`; old settings default to English.
- Central localization module `pause-ext/i18n.js` (`VorrowI18n`): `MESSAGES.en`, `MESSAGES.hi`, `normalizeLanguage()`, `t()`, `has()`, `keys()`, and `applyToDocument()`.
- Hindi coverage for popup controls, settings, onboarding, reflection panel, focus curtain, after-check, weekly cards, Insights, Trends, follow-up, encrypted export/import messages, errors, confirmations, tooltips, and accessibility labels.
- Hindi date and follow-up answer formatting in `weekly.js`; localized passphrase/envelope reasons in `export.js` without changing the export shape.
- Hindi wrapping, Devanagari font fallback, and flexible button/row rules in `popup.html` and `styles.css`.
- `tests/i18n.test.js` covering English and Hindi dictionaries, fallback behavior, settings persistence, dynamic DOM updates, long-text layout rules, Unicode export/import round-trip, and unchanged privacy/manifest boundaries.
### Changed
- Content scripts (`manifest.json`, `manifest.firefox.json`) load `i18n.js` before `settings.js` and `content.js`.
- Popup loads `i18n.js` before `popup.js`.
### Unchanged
- Permissions stay `["storage"]` only. No external dependencies, no translation service, no new storage keys, and no export envelope changes.
- Coach system prompt and payload fields stay unchanged. Local Coach status text is localized; remote model replies depend on the model.

## [2.2.1] — Stabilization Pass (2026-12-30)
### Fixed
- `VOR-DOC-002`: updated `study/QA.md` from `2.2.0` / plaintext JSON+CSV steps to `2.2.1` / encrypted export & import steps.
- `VOR-PKG-001`: added `pause-ext/manifest.firefox.json` (MV3, `permissions: ["storage"]` only, `gecko.id: pause@vorrow.local`) and `scripts/package-firefox.sh`.
- `VOR-DOC-001`: aligned `README.md` to reflect that `VOR-SEC-001` was resolved in `2.2.1`.

## [2.2.1] — 2026-12-25
### Changed
- Launch readiness prep (SCALE Stage L): bumped extension version to `2.2.1`
  (patch bump, no user-facing features).
- Updated `pause-ext/package.json` and `.github/workflows/release-zip.yml` so
  packaged zip filenames read the version dynamically from
  `pause-ext/manifest.json`.
- Aligned `PRIVACY.md`, `SECURITY.md`, and `README.md` with actual storage
  keys (7), supported host patterns (11 across 6 sites), and opt-in Thinking
  Coach behavior.
### Added
- `study/LAUNCH_READINESS.md` checklist with audit dispositions, WCAG/a11y
  checks, Node.js performance benchmarks, and per-browser store status.
### Fixed
- `VOR-SEC-001`: `coachEndpointAllowed()` in `pause-ext/popup.js` now validates
  endpoints with `new URL()`, rejects URL credentials, and restricts HTTP to
  exact hostnames `localhost`, `127.0.0.1`, and `[::1]`. `postToEndpoint()`
  sets `redirect: 'error'`.
- Accessibility contrast: darkened primary/active button fills from `#4f7cff`
  (`3.71:1`) to `#2b5cd9` (`5.78:1`, WCAG AA pass) in `pause-ext/styles.css`
  and `pause-ext/popup.html` (hover `#3669e8`).
- `pause-ext/popup.html`: added `<html lang="en">`, `<title>Vorrow — Pause</title>`,
  and aligned footer copy with optional external Thinking Coach behavior.
### Unchanged
- Permissions stay `["storage"]` only. No runtime dependencies, no schema
  changes, no export envelope changes, and no crypto parameter changes.

## [2.2.0] — 2026-12-18
### Added
- Offline coach: a "Chrome built-in AI" coach preset. It uses the Prompt API
  (`LanguageModel`) and sends nothing off the device. A status line shows when
  the model is unavailable, downloading or ready.
- Low-effort thought nudge in Deep and Reflect modes: placeholder thoughts
  ("idk", "test", fewer than 3 words) get a short prompt to write a real
  guess.
### Unchanged
- Permissions stay ["storage"] only. No network call is added.

## [2.1.0] — 2026-12-18
### Added
- Perplexity, DeepSeek and Grok support (content script matches only, no
  host permissions).
- Modular site adapters in `content.js`: each site has its own editor and
  send-button selectors, with a generic fallback.
### Changed
- Textarea injection uses the native value setter so React-based sites see
  the change.

## [1.0.5] — 2026-12-19
### Added
- study/FINAL_RUN.md rewritten as the single complete runbook (QA → smoke →
  study → verdict → close-out).
### Changed
- Final build; program ended.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.4] — 2026-12-19
### Added
- study/FINAL_RUN.md: single-page runbook to execute QA, smoke, study,
  verdict, and close-out in order.
### Changed
- Final build; program frozen.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.3] — 2026-12-19
### Added
- study/QA.md: 25-step manual QA + accessibility checklist.
### Changed
- Final close-out; program closed.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.2] — 2026-12-19
### Changed
- Final close-out: study verdict recorded, store pack refreshed, smoke.sh.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.1] — 2026-12-19
### Hardened
- Coach: endpoint must be https or localhost; 30s request timeout; outgoing
  message truncated to 12,000 chars; static privacy note in the popup.
- Release: icons, PRIVACY.md, RELEASE.md, zip workflow, study pack.
### Unchanged
- Local-only logging, `storage`-only permission, no telemetry, no default
  network calls, opt-in manual coach.

## [1.0.0] — 2026-12-17
### Added
- First-thought panel on ChatGPT, Claude, Gemini; Enter + mouse-click
  interception; local log (`pause_log_v1`, max 500); after-check with
  confidence before/after; frequency modes (every/day/session); triage;
  thinking modes (quick/deep/reflect); focus mode; search + host/flag/mode
  filters; JSON + CSV export; Insights dashboard (streak, stats, mode table);
  backup/restore; opt-in Thinking Coach with provider presets.
### Privacy
- `storage` permission only; no account, server, analytics, or telemetry.
