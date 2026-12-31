# Decision Log — Vorrow

Record one decision per section. Do not overwrite previous decisions; supersede them with a new entry.

## DEC-001 — Enter SCALE Stage A (Automation baseline)
- Date: 2026-12-25
- Status: Accepted
- Decision: Transition Vorrow from Creation prototype (`bd8b873`) to SCALE Stage A — Automation baseline before Launch readiness.
- Context: Vorrow has working MV3 extension features (multi-site gate, insights, weekly ritual, follow-through, encrypted v2 export/import, Thinking Coach), zero automated tests, no push/PR CI workflow, stale docs, and no scoped security audit.
- Alternatives: Jump straight to Chrome Web Store launch; add more features before adding tests/CI.
- Rationale: Stage A creates repeatable evidence (tests, CI, audit, synced docs) without altering extension behavior or shipping dependencies.
- Consequences: All new user-facing features and audit remediations wait until the Stage A baseline gate is recorded.

## DEC-002 — Use Node.js built-in `node:test` runner outside `pause-ext/`
- Date: 2026-12-25
- Status: Accepted
- Decision: Use Node's built-in `node:test` and `node:assert/strict` with a root-level `package.json` (`tests/*.test.js`), keeping `pause-ext/` completely free of test files and runtime/dev dependencies.
- Context: The extension has zero runtime dependencies and requires no build step for users. Node `v24.14.1` is installed locally and GitHub Actions provides Node 22 LTS.
- Alternatives: Install Jest, Vitest, or Mocha as `devDependencies`.
- Rationale: Zero external packages means zero supply-chain surface, instant startup, and no lockfile churn, while still supporting deterministic unit tests and built-in Web Crypto.
- Consequences: CI pins Node 22 LTS (`engines: >=20`); browser DOM rendering remains covered by manual Chrome QA checklists (`study/QA.md`).

## DEC-003 — Test non-exported pure functions via `node:vm` extraction
- Date: 2026-12-25
- Status: Accepted
- Decision: Load pure helper functions inside `pause-ext/popup.js` and `pause-ext/content.js` into isolated `node:vm` sandboxes via `tests/helpers/load-inline.js` instead of refactoring those files to add `module.exports`.
- Context: Stage A forbids changing shipped extension files or observable runtime behavior unnecessarily.
- Alternatives: Export internal helpers from `popup.js` / `content.js` onto `globalThis` or `module.exports`.
- Rationale: Keeps the `pause-ext/` diff at zero bytes while genuinely executing the real source code with pinned `Date` clocks and zero browser dependencies.
- Consequences: Renaming an extracted function in `popup.js` or `content.js` will cause `load-inline.js` to fail loudly until updated.

## DEC-004 — Defer security audit remediations to tracked backlog tasks
- Date: 2026-12-25
- Status: Accepted
- Decision: Record all findings from `study/AUTOMATION_AUDIT.md` (`VOR-SEC-001` through `VOR-SEC-010`) as corrective tasks on `TASK_BOARD.md` rather than modifying `pause-ext/` runtime code in this slice.
- Context: Stage A baseline explicitly restricts edits to test/CI/audit/docs and instructs not to change runtime behavior or fix non-trivial audit findings during the audit slice.
- Alternatives: Patch `coachEndpointAllowed()`, `validateExportEnvelope()`, and `computeWeekStats()` inline.
- Rationale: Keeps the slice small, reviewable, and faithful to the build-verify-fix boundary; `VOR-SEC-001` (medium) is prioritized first after gate exit.
- Consequences: `VOR-SEC-001` remains an open medium risk documented in the Stage A gate report.

## DEC-005 — Enter SCALE Stage L (Launch readiness)
- Date: 2026-12-25
- Status: Accepted
- Decision: Advance Vorrow from Stage A (`a2148db`) to Stage L — Launch readiness evaluation without adding user-facing features.
- Context: Stage A baseline delivered 40/40 deterministic tests, `.github/workflows/ci.yml`, `study/AUTOMATION_AUDIT.md` (0 critical, 0 high findings), and synced `README.md`.
- Alternatives: Fix medium/low findings before evaluating launch readiness; submit to stores immediately without a launch checklist.
- Rationale: Evaluating launch readiness explicitly surfaces all store blockers (stale screenshots, missing Firefox manifest, button contrast, live QA) alongside audit dispositions so nothing is silently skipped.
- Consequences: Stage L exit verdict is honestly `BLOCKED` until mandatory store artifacts and live browser checks are completed.

## DEC-006 — Patch version bump to `2.2.1` and dynamic zip naming
- Date: 2026-12-25
- Status: Accepted
- Decision: Bump `pause-ext/manifest.json` and `pause-ext/package.json` from `2.2.0` (and stale `1.0.0`) to `2.2.1`, and derive zip filenames dynamically from `pause-ext/manifest.json` in `package.json` and `.github/workflows/release-zip.yml`.
- Context: `CHANGELOG.md` uses minor bumps (`2.1.0`, `2.2.0`) for new features and patch bumps (`1.0.x`) for hardening/release prep. Stage L adds zero user-facing features.
- Alternatives: Bump to `2.3.0`; keep hardcoded `1.0.0` in packaging scripts.
- Rationale: Patch bump matches repo convention and eliminates version drift across manifest, package metadata, and release zip artifacts.
- Consequences: Release workflow produces `vorrow-pause-2.2.1.zip`. `manifest.firefox.json` is not fabricated because it does not exist and requires a real permanent `gecko.id`.

## DEC-007 — Pause Stage E entry to fix code-level Stage L blockers first
- Date: 2026-12-25
- Status: Accepted
- Decision: Keep Vorrow in SCALE Stage L — Launch (do NOT enter Stage E yet) to fix the three code-level launch blockers (`VOR-SEC-001`, `#fff/#4f7cff` WCAG button contrast, and `popup.html` `<html lang="en">`/`<title>`/footer copy), and defer the optional "About / Support" popup section (`VOR-E-OPT-01`) to `TASK_BOARD.md`.
- Context: `study/LAUNCH_READINESS.md` verdict is `BLOCKED`; HERO gate policy forbids skipping a blocked gate without explicit approval. User chose to pause Stage E and fix code-level Stage L blockers first while deferring the optional About section.
- Consequences: All code-level security/a11y/copy blockers are now resolved in `pause-ext/`. Remaining Stage L blockers are external/manual (stale screenshots, missing `manifest.firefox.json`, unfilled `study/VERDICT.md`, `[STORE_ID]`, and live Chrome/SR/perf checks).

## DEC-009 — Guided Thinking Coach setup wizard on existing `pause_coach_v1` schema
- Date: 2026-12-25
- Status: Accepted
- Decision: Keep the LLM Thinking Coach inside the popup (`pause-ext/popup.html`, `pause-ext/popup.js`), add `localUnavailableMessage()` using `VorrowBrowser.detectBrowser()`, and add an inline 4-step setup wizard reusing `pause_coach_v1: { endpoint, key, model, preset }` and `coachEndpointAllowed()`. Do NOT add new storage keys, settings fields, permissions, background scripts, or Anthropic request parsing.
- Context: Discovery (`study/FIREFOX_COACH_DISCOVERY.md`) confirmed that unlike the prompt's assumptions, the Coach runs in the popup (not `content.js`), uses OpenAI-compatible `/v1/chat/completions` (`buildCoachRequest()`), and already permits exact `http://localhost`, `http://127.0.0.1`, and `http://[::1]` for local Ollama/LM Studio servers.
- Alternatives: Refactor Coach into `content.js` with new schema fields; fake a local AI fallback on Firefox; add native Anthropic `/v1/messages` parsing.
- Rationale: Closes the Firefox unavailable-state dead end cleanly with zero new permissions, zero schema churn, zero unrequested behavior changes, and honest privacy/endpoint disclosures.
- Consequences: Native Anthropic `/v1/messages` requires an OpenAI-compatible proxy unless added in a future slice. Live Firefox wizard & CORS tests remain unverified.

## DEC-011 — Store submission package scope, factual tone, and dev-only fixture
- Date: 2026-12-25
- Status: Accepted
- Decision: Publish accurate, compliance-neutral `PRIVACY.md` (all 7 storage keys + exact Thinking Coach payload + local encrypted export/import), per-store listing copy (`study/STORE_LISTING.md`), permission justifications (`study/PERMISSIONS.md`), cited requirements matrix (`study/STORE_REQUIREMENTS.md`), maintainer submission checklist (`study/SUBMISSION_CHECKLIST.md`), screenshot plan (`study/SCREENSHOT_PLAN.md`), and dev-only `scripts/seed-demo-data.js` outside `pause-ext/`. Do NOT fabricate screenshots, store limits, metrics, or legal compliance claims.
- Context: All 8 existing screenshots in `docs/screenshots/` are non-store dimensions (`1000x520`, `1000x720`, `380x1080`, `380x820`) and `popup.png`/`insights.png` show stale v1.0.x UI. `pause-ext/manifest.firefox.json` does not exist yet.
- Alternatives: Capture synthetic mockups; reuse one generic listing block across all 3 stores; embed demo seed code in `pause-ext/`.
- Rationale: Honest, verified copy prevents store rejections (especially CWS privacy mismatches and Edge competitor-name policies). Keeping `seed-demo-data.js` outside `pause-ext/` guarantees it never ships.
- Consequences: All 5 store screenshots (`1280x800`), hosted `PRIVACY.md` URL, `300x300` Edge logo, and `manifest.firefox.json` remain explicit maintainer actions before submitting.

## DEC-012 — Hindi localization through a central `VorrowI18n` module
- Date: 2026-12-31
- Status: Accepted
- Decision: Add English/Hindi selection in the existing `pause_settings_v1.language` field and keep all strings in `pause-ext/i18n.js` (`MESSAGES.en`, `MESSAGES.hi`). Use `data-i18n*` attributes for static popup text and `t()`/`ct()` helpers for dynamic content. Keep export envelope and crypto formats unchanged.
- Context: The audit found user-facing English text in `popup.html`, `popup.js`, `content.js`, `weekly.js`, and `export.js`, including placeholders, ARIA labels, status messages, and confirmation dialogs. Old settings have no `language` field and must keep working.
- Alternatives: Add a new `pause_language_v1` key; add a translation library or runtime service; duplicate localized strings inline with conditionals.
- Rationale: Reusing `pause_settings_v1.language` avoids a migration and a new key. One dictionary keeps key parity testable, English is the fallback for missing Hindi keys, and no network or dependency is added. Localizing `export.js` reasons while keeping the envelope format preserves import/export compatibility.
- Consequences: `i18n.js` loads before `settings.js` and `content.js` in both manifests, and before `popup.js` in `popup.html`. Existing open tabs need a reload after an extension reload to pick up the new content script. Remote Coach answers are not forced into Hindi because the system prompt stays English. Live browser visual, keyboard, and screen-reader checks for Hindi remain manual follow-up.
