# Screenshot Plan & Capture Script — Vorrow / Pause (v2.2.1)

- **Date:** `2026-12-25`
- **Capture status in this environment:** **BLOCKED** (no interactive Chrome/Edge/Firefox browser available to capture genuine screenshots at `1280x800` without alpha). Per policy, no screenshots are fabricated in an image editor.

## 1. Existing Screenshots Inventory (`docs/screenshots/`)

| File | Measured Size | Bytes | Status vs Current UI (v2.2.1) | Action |
|---|---:|---:|---|---|
| `after.png` | `1000x520` | 12,645 | Non-store aspect ratio | **Refresh** (optional README) |
| `before.png` | `1000x520` | 7,148 | Non-store aspect ratio | **Refresh** (optional README) |
| `claude.png` | `1000x720` | 16,569 | Non-store dimensions | **Refresh** (`1280x800`) |
| `focus-curtain.png` | `1000x720` | 11,057 | Non-store dimensions | **Refresh** (`1280x800`) |
| `gemini.png` | `1000x720` | 16,374 | Non-store dimensions | **Refresh** (`1280x800`) |
| `insights.png` | `380x1080` | 22,219 | **Stale** (old v1.0.x UI: missing Controls, Weekly, Follow-through, Trends, Encrypted Export) | **Refresh** (`1280x800`) |
| `panel.png` | `1000x720` | 15,649 | Non-store dimensions | **Refresh** (`1280x800`) |
| `popup.png` | `380x820` | 18,596 | **Stale** (old v1.0.x UI) | **Refresh** (`1280x800`) |

## 2. Target Store Submission Set (5 Screenshots, `1280x800` PNG, No Alpha)

| # | Target File | UI State to Capture | Fixture / Setup | Status |
|---:|---|---|---|---|
| 1 | `store-assets/screenshots/01-gate-first-thought.png` | Pause panel open on a supported AI chat site ("Before you ask — what's your first thought?") with a fake sample thought typed | Clean logged-out or redacted chat page, window `1280x800` | **BLOCKED** (needs real browser capture) |
| 2 | `store-assets/screenshots/02-after-check.png` | Post-send check-in box ("Did your view change?") with a short redacted note and confidence selected | Trigger after-check after fake prompt send | **BLOCKED** |
| 3 | `store-assets/screenshots/03-popup-insights.png` | Popup open with **Insights** expanded: streak, stat tiles, mode table, Follow-through tile, and recent answers | Run `scripts/seed-demo-data.js` in popup DevTools console | **BLOCKED** |
| 4 | `store-assets/screenshots/04-weekly-reflection.png` | Popup showing **This week's reflection** card with weekly summary, highlighted reflection, and a sample one-sentence commitment | Same demo fixture (`seed-demo-data.js`) | **BLOCKED** |
| 5 | `store-assets/screenshots/05-log-filters.png` | Popup log view with search/host/flag/mode filters active and Controls card visible above | Same demo fixture (`seed-demo-data.js`) | **BLOCKED** |

*(Export/import form is intentionally omitted from store screenshots; it is documented in `PRIVACY.md`.)*

## 3. Capture Instructions for Maintainer

1. Open Chrome (or Edge / Firefox once `manifest.firefox.json` exists) and resize the viewport to **`1280x800`** (24-bit PNG, no transparency).
2. Load `pause-ext/` unpacked (`chrome://extensions` → **Developer mode** → **Load unpacked**).
3. Open the popup, right-click → **Inspect** → **Console**, and paste `scripts/seed-demo-data.js` to populate redacted demo entries, weekly commitments, and follow-through answers.
4. Capture screenshots 3–5 framed cleanly (no real names, emails, API keys, or personal prompts). No marketing overlays or fake badges.
5. Capture screenshots 1–2 on a clean/redacted AI chat page with a synthetic prompt.
6. Run `await window.__vorrowDemoCleanup()` in the popup DevTools console afterward to delete the demo fixture.
7. Verify each PNG is `1280x800` with no alpha channel before uploading.
