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

## Corrective Follow-Up Backlog (from `study/AUTOMATION_AUDIT.md`)

Not implemented in this slice per Stage A scope boundary (no extension runtime changes).

| ID | Task | SCALE | Owner | Depends on | Status | Definition of done / evidence |
|---|---|---|---|---|---|---|
| VOR-A-SEC-01 | Fix `VOR-SEC-001`: parse URL with `new URL()` in `coachEndpointAllowed()` and set `redirect: 'error'` | Automation | Software Engineering | VOR-A-006 | TODO | Rejects `http://localhost.example.com`, `http://127.0.0.1.example.com`, `http://localhost@example.com`, and credentials in URL; unit tests added |
| VOR-A-SEC-02 | Fix `VOR-SEC-002`: clear API key when switching Coach preset to local endpoints | Automation | Software Engineering | VOR-A-006 | TODO | Switching to `ollama`/`lmstudio`/`local` clears `#pp-coach-key` and avoids sending cloud key to localhost |
| VOR-A-SEC-03 | Fix `VOR-SEC-003`: tighten `validateExportEnvelope()` `iterations` min/max bounds | Automation | Software Engineering | VOR-A-006 | TODO | Rejects trivially low (e.g., `< 100000`) and excessive (`> 2000000`) iteration counts; verify compatibility with existing exports |
| VOR-A-SEC-04 | Fix `VOR-SEC-004`: use `Object.create(null)` or `Map` in `computeWeekStats()` accumulators | Automation | Software Engineering | VOR-A-006 | TODO | Keys like `toString` / `__proto__` do not collide with `Object.prototype` in `reasonCounts`/`platformCounts` |
| VOR-A-SEC-05 | Fix `VOR-SEC-005`: add import file-size check and handle `MAX_LOG = 500` cap | Automation | Software Engineering | VOR-A-006 | TODO | Large file rejected before `file.text()`; import respects or warns cleanly above 500 entries |
| VOR-A-SEC-06 | Fix `VOR-SEC-008` / `VOR-SEC-010`: align `PRIVACY.md`, `SECURITY.md`, `popup.html` footer/replace copy, and version numbers | Launch | HERO Orchestrator | VOR-A-006 | TODO | All docs and UI copy accurately describe opt-in Coach, all 7 storage keys, all 11 host patterns, and matching version (`2.2.0`) |
| VOR-A-CI-01 | Push Stage A branch/PR to GitHub and verify live Actions CI run | Automation | Automation + DevOps | VOR-A-006 | IN PROGRESS | User authorized commit & push to `origin/main`; awaiting GitHub Actions CI run after push |

## Handoff Record — `VOR-A-003` (Completed)

- **Task ID:** `VOR-A-003`
- **Assigned specialist:** Quality + Security (`research` subagent `0fea9923-3968-4374-b676-509f65f98605`)
- **Objective:** Scoped static security and privacy audit of `pause-ext/` and policy docs.
- **Constraints / non-goals:** Read-only; no runtime edits; no certification claims.
- **Deliverable:** `study/AUTOMATION_AUDIT.md` (integrated by HERO from subagent report).
- **Acceptance criteria:** All 6 required audit areas covered with exact `file:line` citations, clean areas explicit, limitations explicit.
- **Status:** `DONE` (returned to `HERO Orchestrator`).
