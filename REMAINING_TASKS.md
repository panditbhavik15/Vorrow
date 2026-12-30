# Vorrow — Remaining Tasks (Prioritized)

| Priority | Task | File(s) | Acceptance Criteria |
|---|---|---|---|
| **P0** | Run live browser QA across all 6 AI sites (Chromium) | `study/QA.md` | Every step recorded with date, browser version, and pass/fail result |
| **P1** | Update `study/QA.md` to `2.2.1` and replace plaintext JSON/CSV steps with encrypted export/import steps | `study/QA.md` | Zero references to removed plaintext export buttons; version matches `manifest.json` |
| **P1** | Add Firefox MV3 manifest and packaging script | `pause-ext/manifest.firefox.json`, `scripts/package-firefox.sh` | Loads cleanly in `about:debugging` and passes AMO lint |
| **P2** | Refresh outdated v1.0.x popup and insights screenshots | `docs/screenshots/popup.png`, `docs/screenshots/insights.png` | Screenshots match current `2.2.1` UI |
| **P2** | Run Chrome built-in AI (`LanguageModel`) offline coach test on supported Chrome | `pause-ext/popup.js` | Confirmed zero network requests in DevTools Network tab |
| **P3** | Add Playwright/Puppeteer smoke harness outside `pause-ext/` | `tests/` (devDependency only) | Automated DOM checks without adding runtime deps to `pause-ext/` |
