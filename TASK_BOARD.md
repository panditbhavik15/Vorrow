# Task Board — Vorrow (SCALE Stage A: Automation)

Execution mode: Native multi-agent (`VOR-A-003` executed by `research` subagent `0fea9923-3968-4374-b676-509f65f98605`; remaining tasks executed by HERO in bounded role passes).

## Active Slice — Stage A Baseline

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-A-001 | HERO pre-flight, repo inspection, and project memory setup | Automation | HERO Orchestrator | None | DONE | Read `SCALE-HERO-v1` docs and Vorrow repo (`bd8b873`); created `PROJECT_STATE.md`, `TASK_BOARD.md`, `DECISIONS.md`, `RESEARCH_LOG.md` |
| VOR-A-002 | Automated test suite for pure helpers outside `pause-ext/` | Automation | Software Engineering | VOR-A-001 | DONE | `npm test`: 40/40 passed twice (`TEST_RUN1_EXIT=0`, `TEST_RUN2_EXIT=0`, 509ms / 525ms); non-zero exit verified (`FAIL_CHECK_EXIT=1`); zero diff in `pause-ext/` |
| VOR-A-003 | Scoped security & privacy audit | Automation | Quality + Security (`0fea9923-3968-4374-b676-509f65f98605`) | VOR-A-001 | DONE | `study/AUTOMATION_AUDIT.md` with exact `file:line` citations, 0 critical/high, 1 medium, 4 low, 5 info, clean areas, doc drift, and limitations |
| VOR-A-004 | GitHub Actions CI workflow & local parity commands | Automation | Automation + DevOps | VOR-A-002 | DONE | `.github/workflows/ci.yml` + `package.json` scripts (`test`, `check:syntax`, `check:manifest`); structural check OK (59 lines); live GH run deferred to `VOR-A-CI-01` |
| VOR-A-005 | Targeted `README.md` sync with live features and Stage A checks | Automation | HERO Orchestrator | VOR-A-002, VOR-A-003, VOR-A-004 | DONE | Updated `README.md` (4 targeted edits); removed stale "read-only log" claim; documented site controls, weekly ritual, follow-up, Coach, 7 storage keys, and `npm test` |
| VOR-A-006 | Stage A verification checklist & stage-gate verdict | Automation | HERO Orchestrator | VOR-A-002, VOR-A-003, VOR-A-004, VOR-A-005 | DONE | Verdict: `CONDITIONAL PASS` — all local checks pass; open items: live CI run (`VOR-A-CI-01`), `VOR-SEC-001` (medium), `VOR-SEC-002`–`005` (low), and doc drift outside `README.md` (`VOR-A-SEC-06`) |

## Stage L Slice — Launch Readiness (Simulated Specialist Passes)

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-L-001 | Stage L pre-flight, memory update, and research log | Launch | HERO Orchestrator | VOR-A-006 | DONE | Updated `PROJECT_STATE.md`, `TASK_BOARD.md`, `DECISIONS.md` (`DEC-005`, `DEC-006`), `RESEARCH_LOG.md` |
| VOR-L-002 | Audit follow-up dispositions & policy doc sync (`VOR-SEC-008`) | Launch | Quality + Security | VOR-L-001 | DONE | All 10 findings from `study/AUTOMATION_AUDIT.md` dispositioned in `study/LAUNCH_READINESS.md`; `PRIVACY.md` & `SECURITY.md` aligned to 7 storage keys & 11 host patterns |
| VOR-L-003 | Version bump (`2.2.1`) & dynamic release zip packaging | Launch | Automation + DevOps | VOR-L-001 | DONE | `pause-ext/manifest.json`, `pause-ext/package.json`, `.github/workflows/release-zip.yml`, `CHANGELOG.md` updated to `2.2.1`; `manifest.firefox.json` missing → logged `BLOCKED` |
| VOR-L-004 | Accessibility (WCAG contrast + static ARIA) & Node perf benchmarks | Launch | UI/UX Specialist | VOR-L-001 | DONE | Contrast computed (`#fff/#4f7cff` = `3.71:1` FAIL); 5,000+52 pure compute `16.74 ms`; 100-entry export/import `85.36 ms`/`78.27 ms`; live browser/SR checks `BLOCKED` |
| VOR-L-005 | Launch-readiness checklist & Vorrow README launch sync | Launch | Launch + Growth | VOR-L-002, VOR-L-003, VOR-L-004 | DONE | `study/LAUNCH_READINESS.md` created (all 7 workstreams, blockers, risks, limitations); Vorrow `README.md` updated with `2.2.1`, browsers, install pointers, limitations |
| VOR-L-006 | Add verbatim Mermaid diagrams to SCALE + HERO kit `README.md` | Launch | HERO Orchestrator | VOR-L-001 | DONE | Added `"Architecture and lifecycle"` section between `"Quick start"` and `"Compatibility"` in extracted kit `README.md` with exact captions & closing paragraph |
| VOR-L-007 | Stage L gate verification & final report | Launch | HERO Orchestrator | VOR-L-002..006 | DONE | Verification complete: manifests `2.2.1`, tests `40/40` pass, verbatim Mermaid match OK; verdict = `BLOCKED` pending store blockers |

## Launch Blocker Follow-Ups

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-L-BLK-01 | Refresh stale screenshots (`docs/screenshots/popup.png`, `insights.png`) | Launch | Launch + Growth | VOR-L-007 | TODO | Captures show v2.2.1 Controls, Weekly, Follow-through, Trends, Encrypted Export/Import |
| VOR-L-BLK-02 | Add `pause-ext/manifest.firefox.json` with permanent `gecko.id` & test in Firefox | Launch | Automation + DevOps | VOR-L-007 | TODO | Valid AMO MV3 manifest, `storage.session` verified in Firefox, AMO listing drafted |
| VOR-L-BLK-03 | Fix content primary button contrast (`#fff` on `#4f7cff` → `#2b5cd9`) & `<html lang="en">` / `<title>` | Launch | Software Engineering | VOR-L-007 | DONE | Updated `pause-ext/styles.css` & `pause-ext/popup.html` (`5.78:1` AA pass), added `<html lang="en">` & `<title>Vorrow — Pause</title>` |
| VOR-L-BLK-04 | Complete `study/VERDICT.md`, replace `[STORE_ID]`, run live `study/QA.md` + SR/perf checks | Launch | Launch + Growth / UI/UX | VOR-L-007 | TODO | Observed Chrome timings, keyboard + screen-reader pass notes, filled verdict |
| VOR-E-OPT-01 | Optional "About / Support" section below Export/Import in `pause-ext/popup.html` | Earning | Software Engineering | VOR-L-BLK-04 | TODO | Deferred by user decision (2026-12-25); plain anchor links only, manifest version, no telemetry |

## Cross-Browser & Firefox Thinking Coach Slices (Simulated Specialist Passes)

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-XB-001 | Cross-browser discovery & `study/CROSS_BROWSER_DISCOVERY.md` | Launch | HERO Orchestrator | None | DONE | 16 `chrome://` refs (0 shipped code, 16 docs/templates) documented with dispositions |
| VOR-XB-002 | Create `pause-ext/browser-api.js` (`VorrowBrowser`) & wire into manifest/popup | Launch | Software Engineering | VOR-XB-001 | DONE | `detectBrowser()`, `getExtensionId()`, `getExtensionsPageUrl()`, `getOpenStrategy()`; zero new permissions |
| VOR-XB-003 | Unit tests for `VorrowBrowser` (`tests/browser-api.test.js`) | Launch | Quality + Security | VOR-XB-002 | DONE | Pure mocked tests for Chrome, Edge, Brave, Firefox, unknown fallback, empty/undefined ID, purity |
| VOR-XB-004 | Browser-aware install docs in `README.md`, `CONTRIBUTING.md`, `PRIVACY.md`, `.github/` | Launch | Launch + Growth | VOR-XB-001 | DONE | Chrome/Edge/Brave/Firefox install sections; no fabricated Firefox `Load unpacked` |
| VOR-FXC-001 | Discovery first & `study/FIREFOX_COACH_DISCOVERY.md` | Launch | HERO Orchestrator | VOR-XB-004 | DONE | Documented popup-only Coach, `pause_coach_v1`, OpenAI-compatible payload, localhost HTTP allowance |
| VOR-FXC-002 | Firefox unavailable copy via `VorrowBrowser.detectBrowser()` | Launch | UI/UX + SWE | VOR-FXC-001 | DONE | `localUnavailableMessage()` in `pause-ext/popup.js`; unit tested |
| VOR-FXC-003 | Guided 4-step inline setup wizard + read-only samples + privacy disclosure | Launch | Software Engineering | VOR-FXC-001 | DONE | `pause-ext/popup.html` + `pause-ext/popup.js`; zero new storage keys/fields/permissions/`fetch()` |
| VOR-FXC-004 | `study/FIREFOX_COACH_GAP.md`, README update, memory sync | Launch | Launch + Growth | VOR-FXC-002, VOR-FXC-003 | DONE | Gap summary, README Firefox Coach notes, `DEC-008`, `DEC-009`, `RESEARCH_LOG.md` updated |

## Store Submission Package Slice (Simulated Specialist Passes)

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-ST-001 | Discovery first & `study/STORE_DISCOVERY.md` | Launch | HERO Orchestrator | None | DONE | Inventoried all existing docs, `8/8` screenshots (none at `1280x800`), missing manifests/scripts |
| VOR-ST-002 | Store-ready `PRIVACY.md` (all 7 keys, exact Coach payload, local export) | Launch | Quality + Security | VOR-ST-001 | DONE | 1–2 pages, no compliance claims, exact deletion steps, last updated `2026-12-25` |
| VOR-ST-003 | `study/STORE_LISTING.md`, `study/PERMISSIONS.md`, `study/STORE_REQUIREMENTS.md`, `study/SUBMISSION_CHECKLIST.md` | Launch | Launch + Growth / Research | VOR-ST-001 | DONE | Separate CWS/Edge/AMO copy, cited limits + `unverified` labels, pasteable justifications, zero steps marked done |
| VOR-ST-004 | `study/SCREENSHOT_PLAN.md` + dev-only `scripts/seed-demo-data.js` | Launch | UI/UX + SWE | VOR-ST-001 | DONE | All 5 target `1280x800` screenshots marked `BLOCKED` (no live browser); cleanup function included outside `pause-ext/` |
| VOR-ST-005 | Memory sync (`DEC-011`, `RESEARCH_LOG.md`), verify zero `pause-ext/` runtime changes, commit & push | Launch | HERO Orchestrator | VOR-ST-002..004 | DONE | Verified `scripts/seed-demo-data.js` not referenced in `pause-ext/` or packaged zips |

## Hindi Localization Slice

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-I18N-001 | Audit `pause-ext/` user-facing strings and document localization plan | Launch | HERO Orchestrator | None | DONE | Audited `popup.html`, `popup.js`, `content.js`, `weekly.js`, `export.js`, `settings.js`, manifests, CSS, and existing tests; identified static, dynamic, placeholder, ARIA, status, and validation strings |
| VOR-I18N-002 | Add central `VorrowI18n` module, English/Hindi dictionaries, and `pause_settings_v1.language` persistence | Launch | Software Engineering | VOR-I18N-001 | DONE | `pause-ext/i18n.js` created; `settings.js` default/merge preserves and normalizes `language` (`en` default, `hi` supported); key parity checked by tests |
| VOR-I18N-003 | Localize popup, content scripts, weekly formatting, and export/import messages | Launch | Software Engineering | VOR-I18N-002 | DONE | `popup.html`/`popup.js` use `data-i18n*` and `t()`; `content.js` localizes panel, focus curtain, after-check, onboarding tip, tips, momentum, confidence ARIA; `weekly.js` localizes dates/answers; `export.js` localizes validation reasons with unchanged envelope shape; manifests load `i18n.js` |
| VOR-I18N-004 | Add Hindi layout CSS and localization tests | Launch | Software Engineering / QA | VOR-I18N-003 | DONE | Devanagari font fallback, wrapping, flexible rows in `popup.html` and `styles.css`; `tests/i18n.test.js` covers EN/HI keys, fallback, persistence, dynamic DOM, long-text CSS, Unicode export/import, privacy/manifest boundaries; `npm test` 55/55 pass, syntax and manifest checks pass |
| VOR-I18N-005 | Live browser visual, keyboard, and screen-reader QA for Hindi | Launch | QA / UI/UX | VOR-I18N-004 | TODO | Manual Chrome/Edge/Firefox popup and supported-site checks for long Hindi prompts, wrapping, focus order, screen-reader labels, and export/import dialogs; not run in this environment |
| VOR-I18N-006 | Sync localization docs and decision log | Launch | HERO Orchestrator | VOR-I18N-004 | DONE | Updated `README.md`, `CHANGELOG.md`, `PROJECT_STATE.md`, `TASK_BOARD.md`, `DECISIONS.md` (`DEC-012`); limitations recorded honestly |

## Corrective Follow-Up Backlog (from `study/AUTOMATION_AUDIT.md`)

Not implemented in this slice per Stage A scope boundary (no extension runtime changes).

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-A-SEC-01 | Fix `VOR-SEC-001`: parse URL with `new URL()` in `coachEndpointAllowed()` and set `redirect: 'error'` | Launch | Software Engineering | VOR-A-006 | DONE | Rejects `localhost.example.com`, `127.0.0.1.example.com`, `localhost@example.com`, URL credentials; `redirect: 'error'` set; unit tests pass |
| VOR-A-SEC-02 | Fix `VOR-SEC-002`: clear API key when switching Coach preset to local endpoints | Automation | Software Engineering | VOR-A-006 | TODO | Switching to `ollama`/`lmstudio`/`local` clears `#pp-coach-key` and avoids sending cloud key to localhost |
| VOR-A-SEC-03 | Fix `VOR-SEC-003`: tighten `validateExportEnvelope()` `iterations` min/max bounds | Automation | Software Engineering | VOR-A-006 | TODO | Rejects trivially low (e.g., `< 100000`) and excessive (`> 2000000`) iteration counts; verify compatibility with existing exports |
| VOR-A-SEC-04 | Fix `VOR-SEC-004`: use `Object.create(null)` or `Map` in `computeWeekStats()` accumulators | Automation | Software Engineering | VOR-A-006 | TODO | Keys like `toString` / `__proto__` do not collide with `Object.prototype` in `reasonCounts`/`platformCounts` |
| VOR-A-SEC-05 | Fix `VOR-SEC-005`: add import file-size check and handle `MAX_LOG = 500` cap | Automation | Software Engineering | VOR-A-006 | TODO | Large file rejected before `file.text()`; import respects or warns cleanly above 500 entries |
| VOR-A-SEC-06 | Fix `VOR-SEC-008` / `VOR-SEC-010`: align `PRIVACY.md`, `SECURITY.md`, `popup.html` footer/replace copy, and version numbers | Launch | HERO Orchestrator | VOR-A-006 | DONE | `PRIVACY.md`, `SECURITY.md`, `README.md`, `popup.html` footer copy, `package.json`, `release-zip.yml` aligned (`2.2.1`, 7 keys, 11 host patterns) |
| VOR-A-CI-01 | Push Stage A branch/PR to GitHub and verify live Actions CI run | Automation | Automation + DevOps | VOR-A-006 | IN PROGRESS | User authorized commit & push to `origin/main`; awaiting GitHub Actions CI run after push |

## Handoff Record — `VOR-A-003` (Completed)

- **Task ID:** `VOR-A-003`
- **Assigned specialist:** Quality + Security (`research` subagent `0fea9923-3968-4374-b676-509f65f98605`)
- **Objective:** Scoped static security and privacy audit of `pause-ext/` and policy docs.
- **Constraints / non-goals:** Read-only; no runtime edits; no certification claims.
- **Deliverable:** `study/AUTOMATION_AUDIT.md` (integrated by HERO from subagent report).
- **Acceptance criteria:** All 6 required audit areas covered with exact `file:line` citations, clean areas explicit, limitations explicit.
- **Status:** `DONE` (returned to `HERO Orchestrator`).
