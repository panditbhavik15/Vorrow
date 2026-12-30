# Vorrow — Feature Status

Based on code inspection of `pause-ext/` at commit `4e54d71` and automated Node.js test execution (`44/44` passing). Live browser DOM interaction was **not** executed in this headless Windows shell.

| Feature | Status | Evidence |
|---|---|---|
| First-thought capture panel & Enter/Click interception | **IMPLEMENTED** (live DOM: **UNVERIFIED**) | `pause-ext/content.js`, `tests/content-helpers.test.js` |
| AI website compatibility (ChatGPT, Claude, Gemini, Perplexity, DeepSeek, Grok) | **IMPLEMENTED** (live DOM: **UNVERIFIED**) | 11 match patterns across 6 hosts in `pause-ext/manifest.json`, site adapters in `content.js` |
| Quick, Deep, and Reflect modes | **IMPLEMENTED** | Mode UI & helpers in `content.js` / `popup.js`, `tests/content-helpers.test.js` |
| Focus Mode curtain | **IMPLEMENTED** (live DOM: **UNVERIFIED**) | `content.js` + `styles.css` |
| Thinking Coach (manual, opt-in) | **IMPLEMENTED** | `popup.js` (`coachEndpointAllowed`, `buildCoachRequest`, `postToEndpoint`, 4-step wizard) |
| Offline AI support (`LanguageModel`) | **IMPLEMENTED** (browser-gated: **UNVERIFIED**) | Chrome built-in AI detection in `popup.js`; unavailable on Firefox |
| Adaptive panel (momentum line) | **IMPLEMENTED** | `momentumTier` in `content.js`, `tests/content-helpers.test.js` |
| After-response reflection & confidence | **IMPLEMENTED** (live DOM: **UNVERIFIED**) | 15s delayed review box in `content.js` |
| Search and filters (host, mode, flag) | **IMPLEMENTED** | `matchesFilters` in `popup.js`, `tests/popup-helpers.test.js` |
| Insights, statistics, trends & follow-through | **IMPLEMENTED** | `computeInsightsRaw`, `computeTrends`, `computeFollowThrough` (`tests/popup-helpers.test.js`, `tests/weekly.test.js`) |
| Encrypted JSON export & import (AES-GCM-256) | **IMPLEMENTED** | `pause-ext/crypto.js`, `pause-ext/export.js`, `tests/crypto.test.js`, `tests/export.test.js` |
| Plaintext JSON and CSV exports | **NOT IMPLEMENTED** (intentionally removed in v2.3) | Replaced by encrypted v2 export/import; `study/QA.md` still references old buttons |
| Local storage and privacy (`["storage"]` only) | **IMPLEMENTED** | `pause-ext/manifest.json` requests only `["storage"]` |
| Firefox packaging (`manifest.firefox.json`) | **NOT IMPLEMENTED** | Referenced in `README.md` as pending |
