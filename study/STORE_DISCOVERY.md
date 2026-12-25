# Store Submission Package — Discovery Report

- **Date:** `2026-12-25`
- **Repository:** `C:\Users\Bhavik\.gemini\antigravity\scratch\Vorrow-stage-a` (`v2.2.1`)
- **Method:** Full inventory of `PRIVACY.md`, `SECURITY.md`, `RELEASE.md`, `README.md`, `pause-ext/manifest.json`, `docs/screenshots/`, `scripts/`, and `study/`.

## Existing Artifacts & Gaps

| Artifact | Exists? | Status | Gap |
|---|---|---|---|
| `PRIVACY.md` | Yes | **Needs update** | Mentions all 7 storage keys, but should be polished into a complete 1–2 page store-ready privacy policy with explicit `what Vorrow does NOT collect`, `third parties`, `children's privacy`, exact deletion steps, `changes`, `contact`, and `Last updated` date; must also be hosted at a public URL before submission. |
| `study/STORE_LISTING.md` | No | **Missing** | Needed separate per-store listing copy (Chrome Web Store, Edge Add-ons, Firefox AMO). |
| `study/PERMISSIONS.md` | No | **Missing** | Needed full per-permission justification table + `content_scripts.matches` breakdown + single-purpose answers. |
| `study/STORE_REQUIREMENTS.md` | No | **Missing** | Needed cited per-store requirements matrix. |
| `study/SUBMISSION_CHECKLIST.md` | No | **Missing** | Needed step-by-step maintainer checklist per store. |
| `study/SCREENSHOT_PLAN.md` | No | **Missing** | Needed inventory + capture plan (`BLOCKED` — no live browser capture in this environment). |
| `scripts/seed-demo-data.js` | No | **Missing** | Dev-only DevTools console fixture needed for realistic redacted screenshots (must live outside `pause-ext/`). |
| `pause-ext/manifest.json` | Yes | **Valid** | MV3, `v2.2.1`, `permissions: ["storage"]`, 11 HTTPS `content_scripts.matches` across 6 sites. |
| `pause-ext/manifest.firefox.json` | No | **Missing** | Blocked: requires permanent `browser_specific_settings.gecko.id` and Firefox testing. |
| `scripts/package-chromium.sh` / `package-firefox.sh` | No | **Missing** | Packaging uses `pause-ext/package.json` (`npm run zip`) and `.github/workflows/release-zip.yml` (dynamic version from `manifest.json`). |
| `RELEASE.md` | Yes | **Stale** | References `v1.0.0`–`v1.0.5`, old JSON/CSV exports, and 3 sites only. |

## Existing Screenshots Inventory (`docs/screenshots/`)

| File | Dimensions | Bytes | Matches Current UI (v2.2.1)? | Disposition |
|---|---:|---:|---|---|
| `after.png` | `1000x520` | 12,645 | Unverified / non-store aspect ratio | **Refresh** (re-capture at `1280x800`) |
| `before.png` | `1000x520` | 7,148 | Unverified / non-store aspect ratio | **Refresh** (or keep for README only) |
| `claude.png` | `1000x720` | 16,569 | Non-store dimensions (`1000x720`) | **Refresh** (`1280x800`) |
| `focus-curtain.png` | `1000x720` | 11,057 | Non-store dimensions (`1000x720`) | **Refresh** (`1280x800`) |
| `gemini.png` | `1000x720` | 16,374 | Non-store dimensions (`1000x720`) | **Refresh** (`1280x800`) |
| `insights.png` | `380x1080` | 22,219 | **Stale** (no Controls, Weekly, Follow-through, Trends, or Encrypted Export) | **Refresh** (`1280x800`) |
| `panel.png` | `1000x720` | 15,649 | Non-store dimensions (`1000x720`) | **Refresh** (`1280x800`) |
| `popup.png` | `380x820` | 18,596 | **Stale** (no Controls, Weekly, Follow-through, or Encrypted Export) | **Refresh** (`1280x800`) |

**Key observation:** **0 of 8** existing screenshots match the standard `1280x800` or `640x400` store upload dimensions. Fresh captures are required from the real extension.

## Note on Storage Keys & Data Flows (Honest Accuracy Check)

`PRIVACY.md` must cover **all 7 actual keys** (not just 3):
- `pause_log_v1` (`chrome.storage.local`)
- `pause_settings_v1` (`chrome.storage.local`)
- `pause_weekly_v1` (`chrome.storage.local`)
- `pause_day_gate_v1` (`chrome.storage.local`)
- `pause_session_gate_v1` (`chrome.storage.session`)
- `pause_onboarding_v1` (`chrome.storage.local`)
- `pause_coach_v1` (`chrome.storage.local`)

And the **actual** Thinking Coach payload (`buildCoachRequest()` in `pause-ext/popup.js`): up to the last **30 log entries** (`prompt` truncated to 200 chars, `thought`, `mode`, `confBefore`, `confAfter`, `view`, `note`), capped at **12,000 chars**, sent only when the user clicks **Ask coach** (or a fixed probe on **Test connection**).
