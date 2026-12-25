# Cross-Browser Extension-Page Routing — Discovery Report

- **Date:** `2026-12-25`
- **Repository:** `C:\Users\Bhavik\.gemini\antigravity\scratch\Vorrow-stage-a`
- **Method:** `git grep` across all tracked and workspace files (excluding `.git/` and this report) for `chrome://`, `edge://`, `brave://`, `about:`, `chrome.tabs`, `browser.tabs`, `chrome.runtime.id`, `browser.runtime.id`, `Developer Mode`, `Load unpacked`, `Load Temporary Add-on`, `Manage extension`, `Extension settings`, `Reload extension`, `Open extensions page`, `<a `, `href=`, `target=`, `detectBrowser`, `getExtensionsPageUrl`, and `VorrowBrowser`.

## Summary Counts

| Metric | Count | Notes |
|---|---:|---|
| Total `chrome://` references found | **16** | Across 11 files |
| Shipped extension code (`pause-ext/`) | **0** | Zero `chrome://`, `edge://`, `brave://`, `about:`, `chrome.tabs`, `browser.tabs`, `runtime.id`, or `<a href=...>` found |
| Docs / templates / study scripts only | **16** | In `README.md`, `CONTRIBUTING.md`, `PRIVACY.md`, `RELEASE.md`, `.github/`, and `study/` |
| Existing `edge://` / `brave://` references | **2** | `README.md:96` (Edge), `README.md:97` (Brave) |
| Existing `about:` extension-page references | **0** | Only YAML frontmatter `about:` in `.github/ISSUE_TEMPLATE/bug_report.md:3` |
| References broken/misleading on Edge, Brave, or Firefox | **16** | All 16 instruct non-Chrome users to visit `chrome://extensions` (or `Load unpacked`, which does not exist on Firefox) |

## Missing Referenced Files (Honest State Check)

- `pause-ext/browser-api.js` — created in this slice with `VorrowBrowser`.
- `pause-ext/manifest.firefox.json` — **does not exist** yet (Firefox AMO packaging remains a Stage L blocker; not fabricated here).
- `scripts/package-firefox.sh` — **does not exist** yet (documented honestly in `README.md` rather than claiming it exists).

## Complete Reference Table

| # | File:Line | Scope | Text / Purpose | Issue on Edge / Brave / Firefox | Disposition |
|---:|---|---|---|---|---|
| 1 | `README.md:85` | Doc | `2. Open a new tab and go to chrome://extensions.` (install steps) | Wrong scheme on Edge (`edge://`), Brave (`brave://`), Firefox (`about:debugging#/runtime/this-firefox`) | **Make browser-aware** (`### Install — Chrome/Edge/Brave/Firefox`) |
| 2 | `README.md:91` | Doc | `To update after a code change, open chrome://extensions and click the reload icon...` | Wrong scheme on Edge, Brave, Firefox | **Make browser-aware** |
| 3 | `README.md:95` | Doc | `- **Google Chrome** — Load unpacked via chrome://extensions...` | Chrome-only bullet | **Keep / merge** into `### Install — Chrome` |
| 4 | `CONTRIBUTING.md:22` | Doc | `2. Open chrome://extensions in Chrome.` | Chrome-only dev setup | **Make browser-aware** |
| 5 | `CONTRIBUTING.md:29` | Doc | `8. After each edit, click the reload icon on the Pause card in chrome://extensions...` | Chrome-only reload note | **Make browser-aware** |
| 6 | `PRIVACY.md:43` | Doc | `- Removing the extension from chrome://extensions removes all stored data.` | Wrong scheme on Edge/Brave/Firefox | **Make browser-aware** |
| 7 | `.github/ISSUE_TEMPLATE/bug_report.md:29` | Template | `Paste any errors from chrome://extensions or DevTools here` | Chrome-only bug template | **Make browser-aware** |
| 8 | `.github/PULL_REQUEST_TEMPLATE.md:8` | Template | `Tested locally by loading pause-ext/ unpacked in chrome://extensions` | Chrome-only PR checklist | **Make browser-aware** |
| 9 | `RELEASE.md:7` | Doc | `Load unpacked in chrome://extensions with zero errors/warnings.` | Chrome Web Store pre-flight | **Keep as-is** (Chrome-specific checklist) |
| 10 | `RELEASE.md:53` | Doc | `Load unpacked in chrome://extensions with zero errors/warnings.` | Historical v1.0.1 CWS section | **Keep as-is** |
| 11 | `study/CHECKLIST.md:28` | Study doc | `1. Open chrome://extensions in Chrome.` | Historical study doc | **Keep as-is** |
| 12 | `study/CHECKLIST.md:117` | Study doc | `1. a. Load unpacked in chrome://extensions...` | Historical study doc | **Keep as-is** |
| 13 | `study/FINAL_RUN.md:6` | Study doc | `Open chrome://extensions. Turn on Developer mode.` | Historical runbook | **Keep as-is** |
| 14 | `study/QA.md:8` | Study doc | `Open chrome://extensions. Turn on Developer mode...` | Manual Chrome QA script | **Keep as-is** |
| 15 | `study/onboarding-email.txt:8` | Study doc | `1. Open chrome://extensions in Chrome.` | Historical study email | **Keep as-is** |
| 16 | `study/smoke.sh:14` | Study script | `Open chrome://extensions, turn on Developer mode, click Load unpacked...` | Historical smoke script | **Keep as-is** |

## Extension-Page Open Strategy (Per Browser)

No in-extension "Manage extension" button or About/Support link exists yet (deferred as `VOR-E-OPT-01`), so there are no popup anchor call sites to migrate today. For future call sites using `VorrowBrowser.getExtensionsPageUrl()`:

| Browser | URL | Approach | Verification Status |
|---|---|---|---|
| Chrome | `chrome://extensions/?id=<id>` | **A** (`<a target="_blank" rel="noopener">`), fallback **B** (`tabs.create`) | **Unverified live** (documented Chromium behavior) |
| Edge | `edge://extensions/?id=<id>` | **A** (`<a target="_blank" rel="noopener">`), fallback **B** (`tabs.create`) | **Unverified live** (Chromium-based) |
| Brave | `brave://extensions/?id=<id>` | **A** (`<a target="_blank" rel="noopener">`), fallback **B** (`tabs.create`) | **Unverified live** (`?id=` documented via search) |
| Firefox | `about:addons` | **C** (plain-text instruction: open `about:addons` in a new tab) | **Documented blocked** by Mozilla |

### `tabs` Permission Verification
- `git grep -nE 'chrome\.tabs|browser\.tabs'` returned **0 matches**.
- Per Chrome Developers & MDN docs, `tabs.create()` does **not** require the `"tabs"` permission.
- `pause-ext/manifest.json` remains `permissions: ["storage"]` only.
