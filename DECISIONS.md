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
