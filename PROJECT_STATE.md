# Project State — SCALE + HERO (Vorrow)

- Project name: `Vorrow — Pause: think first` (Chrome Extension MV3)
- Repository: `https://github.com/panditbhavik15/Vorrow` (local working clone: `C:\Users\Bhavik\.gemini\antigravity\scratch\Vorrow-stage-a`, base commit `bd8b873`)
- Project category: Browser extension (privacy-first local reflection tool with optional user-configured Thinking Coach)
- Complexity: `Medium` (client-side encryption via Web Crypto, content scripts across 6 AI chat sites, multi-key Chrome storage, optional outbound API integration)
- Current SCALE stage: `L — Launch`
- Execution mode: `Tools-assisted single agent (Stage L simulated specialist passes by HERO: Quality + Security, Automation + DevOps, Launch + Growth, UI/UX Specialist, Software Engineering — reusing Stage A native subagent audit 0fea9923-3968-4374-b676-509f65f98605)`
- Overall status: `BLOCKED — Launch readiness checklist complete; store submission blockers remain`
- Last updated: `2026-12-31`

## Outcome

Establish a repeatable, evidenced automation baseline for Vorrow (zero-dependency Node test suite, GitHub Actions CI workflow, scoped security/privacy audit, and synced repository docs) without changing observable extension behavior or shipping dependencies inside `pause-ext/`.

## Success measures

- Automated tests run offline via `npm test` (`node --test tests/*.test.js`), deterministic across repeated runs, covering pure helpers in `settings.js`, `weekly.js`, `export.js`, `crypto.js`, `popup.js`, and `content.js`.
- CI workflow `.github/workflows/ci.yml` runs on push and pull request to `main`, checks syntax, validates `pause-ext/manifest.json`, confirms no tests inside `pause-ext/`, runs `npm test`, and scans for committed secrets.
- Scoped security and privacy audit published at `study/AUTOMATION_AUDIT.md` with exact `file:line` citations and no unverified compliance claims.
- `README.md`, `TASK_BOARD.md`, `DECISIONS.md`, `RESEARCH_LOG.md`, and `PROJECT_STATE.md` match current repo state.

## Assumptions

- Working clone `C:\Users\Bhavik\.gemini\antigravity\scratch\Vorrow-stage-a` represents the canonical `origin/main` repository state at `bd8b873`. (Validated: cloned directly from `vorrow-remote` synced to `origin/main`; stale partial `scratch\Vorrow` directory left untouched.)
- Target developer and CI runtime is Node.js >= 20 (tested locally on Node `v24.14.1`; CI configured for Node `22` LTS).
- Several helper names mentioned in the Stage A brief (`computeStats`, `mergeSettingsForImport`, `applyMasterEnabledGuard`, `filterEntries`, `searchMatch`, `paginateEntries`, `removeEntryById`, `restoreEntryById`) do not exist in commit `bd8b873`. Rather than inventing runtime features, tests cover the actual implemented pure helpers (`computeInsightsRaw`, `insightsFingerprint`, `memoizeBy`, `computeTrends`, `matchesFilters`, `mergeSettings`, `resolveEnabled`, `resolveHostKey`, `weekly.js`, `export.js`, `crypto.js`, and `content.js` pure functions).

## Completed work

- Pre-flight inspection of HERO docs (`SCALE-HERO-v1.zip`) and Vorrow repository (`bd8b873`).
- Scoped security and privacy audit (`VOR-A-003`) completed by Quality + Security subagent and written to `study/AUTOMATION_AUDIT.md`.
- Root `package.json` added with `test`, `check:syntax`, and `check:manifest` scripts (zero dependencies).
- Stage A baseline pushed to GitHub (`a2148db`): 40/40 unit tests passing, `.github/workflows/ci.yml`, `study/AUTOMATION_AUDIT.md`, synced `README.md`.
- Stage L launch-readiness review completed: `study/LAUNCH_READINESS.md` with all 7 workstreams and all 10 audit findings dispositioned.
- Cross-browser extension-page routing slice completed: `study/CROSS_BROWSER_DISCOVERY.md`, `pause-ext/browser-api.js` (`VorrowBrowser`), `tests/browser-api.test.js`, and browser-aware docs (`README.md`, `CONTRIBUTING.md`, `PRIVACY.md`, `.github/`).
- Firefox Thinking Coach slice completed: `study/FIREFOX_COACH_DISCOVERY.md`, `study/FIREFOX_COACH_GAP.md`, `localUnavailableMessage()`, inline 4-step setup wizard (reusing `pause_coach_v1` & `coachEndpointAllowed()`), read-only OpenAI-compatible payload & sample endpoints, expanded privacy disclosure, and `README.md` update.
- Store submission package slice completed: `study/STORE_DISCOVERY.md`, polished `PRIVACY.md`, `study/STORE_LISTING.md`, `study/PERMISSIONS.md`, `study/STORE_REQUIREMENTS.md`, `study/SUBMISSION_CHECKLIST.md`, `study/SCREENSHOT_PLAN.md`, and dev-only `scripts/seed-demo-data.js` (outside `pause-ext/`). All 5 target `1280x800` screenshots remain `BLOCKED` pending real browser capture.
- Extension version bumped `2.2.0` → `2.2.1` in `pause-ext/manifest.json` and `pause-ext/package.json`; `.github/workflows/release-zip.yml` updated to read version dynamically from `manifest.json`; `CHANGELOG.md` updated.
- Policy docs (`PRIVACY.md`, `SECURITY.md`) and Vorrow `README.md` aligned with live host list (11 patterns), 7 storage keys, supported browsers, and launch-relevant limitations.
- Computed WCAG 2.1 contrast ratios, static ARIA checks, and Node.js performance benchmarks (5,000 log + 52 weekly entries pure compute: `16.74 ms`; 100-entry + 12-week encrypt/decrypt round-trip: `85.36 ms` / `78.27 ms`).
- SCALE + HERO kit `README.md` updated with `"Architecture and lifecycle"` section containing verbatim Mermaid flowcharts from `SCALE-PLAYBOOK.md` and `ARCHITECTURE.md`.
- Hindi localization slice completed: added `pause-ext/i18n.js` (331 keys, English/Hindi parity), `pause_settings_v1.language` default/merge (`en`/`hi`), localized popup, content panel/focus curtain/after-check/onboarding/tips, weekly dates and answers, export/import validation reasons, Hindi layout CSS, and `tests/i18n.test.js`. Local `npm test`: 55/55 pass; `npm run check:syntax` pass; `npm run check:manifest` pass.

## Active tasks

- Hindi localization implementation and automated checks are complete. Remaining localization follow-up is manual live-browser visual, keyboard, and screen-reader QA for Hindi; see `TASK_BOARD.md` (`VOR-I18N-001`..`VOR-I18N-005`).

## Blockers

- Stale screenshots (`docs/screenshots/popup.png`, `insights.png`) confirmed visually.
- `pause-ext/manifest.firefox.json` missing (needs permanent `gecko.id` + Firefox testing).
- Live interactive browser checks (keyboard nav, screen reader pass, popup DOM paint @ 5,000 entries, gate open time on 2+ live AI sites) cannot execute in this environment.
- `study/VERDICT.md` unfilled and `[STORE_ID]` placeholder remains.
- Live GitHub Actions CI run status not yet observed in this session.
*(Resolved code-level blockers in Stage L fix pass per `DEC-007`: `VOR-SEC-001`, `#fff/#2b5cd9` button contrast `5.78:1`, and `popup.html` `<html lang="en">` / `<title>` / footer copy. Stage E paused; optional About section deferred as `VOR-E-OPT-01`.)*

## Decisions

- `DEC-001` — Enter SCALE Stage A — Automation baseline.
- `DEC-002` — Use Node's built-in `node:test` runner and keep all test/CI config outside `pause-ext/`.
- `DEC-003` — Test non-exported pure functions in `popup.js` and `content.js` via `node:vm` extraction (`tests/helpers/load-inline.js`) to keep `pause-ext/` diff at zero bytes.
- `DEC-004` — Do not mutate runtime code to fix audit findings during Stage A; log corrective tasks on `TASK_BOARD.md`.
- `DEC-012` — Hindi localization through central `VorrowI18n` module and existing `pause_settings_v1.language` field.

## Risks

- `VOR-SEC-001` (medium): `coachEndpointAllowed()` uses `startsWith()` prefix matching and can be bypassed with `http://localhost.example.com` or `http://localhost@example.com`.
- `VOR-SEC-002`–`VOR-SEC-005` (low): API key retained across preset switch to local endpoints, permissive import `iterations` bounds, plain `{}` accumulators in `computeWeekStats()`, and missing import file-size / `MAX_LOG` caps.
- `VOR-SEC-008` (info): `popup.html` footer, `PRIVACY.md`, `SECURITY.md`, and package/manifest/release-zip versions still have doc drift outside `README.md`.
- `tests/helpers/load-inline.js` depends on function declaration names in `popup.js` / `content.js`; renaming a pure helper will loudly fail tests (by design) until updated.
- Hindi localization limitations: no live browser visual, keyboard, or screen-reader QA was run in this environment; remote Thinking Coach replies may be English because the system prompt stays English; numbers use Latin digits; language is stored in settings and not included in encrypted exports; existing open AI chat tabs need reload after extension reload to pick up the localized content script.

## Next action

Resolve the launch blockers in `study/LAUNCH_READINESS.md` (fix `VOR-SEC-001` and `#4f7cff` button contrast, refresh `docs/screenshots/`, complete `study/VERDICT.md`, run `study/QA.md` + screen-reader/perf checks in Chrome, add `pause-ext/manifest.firefox.json` if targeting AMO), then submit `vorrow-pause-2.2.1.zip` to Chrome Web Store and Edge Add-ons.
