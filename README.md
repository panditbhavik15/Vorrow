# Vorrow — Pause

## Status
- **Version:** 2.2.1 (`pause-ext/manifest.json`, `pause-ext/package.json`, and `.github/workflows/release-zip.yml`)
- **Chrome Web Store:** [STORE_ID]
- **Privacy:** PRIVACY.md
- **Security:** SECURITY.md
- **Languages:** English (default) and Hindi (`हिन्दी`)
- **Security & privacy audit (Stage A):** study/AUTOMATION_AUDIT.md
- **Launch readiness checklist (Stage L):** study/LAUNCH_READINESS.md
- **Study verdict:** study/VERDICT.md
- **QA:** study/QA.md
- **Runbook:** study/FINAL_RUN.md
- **SCALE stage:** L — Launch readiness (`BLOCKED` pending fresh screenshots, Firefox manifest, live browser/a11y checks; see `PROJECT_STATE.md`, `TASK_BOARD.md`, `DECISIONS.md`).

Vorrow contains **Pause**, a small Chrome extension (Manifest V3) that asks for your own first thought before you send a prompt to an AI chat.

Pause works on:

- ChatGPT (`https://chatgpt.com`, `https://chat.openai.com`)
- Claude (`https://claude.ai`)
- Gemini (`https://gemini.google.com`)
- Perplexity (`https://www.perplexity.ai`, `https://perplexity.ai`)
- DeepSeek (`https://chat.deepseek.com`, `https://deepseek.com`, `https://www.deepseek.com`)
- Grok (`https://grok.com`, `https://www.grok.com`)

## What it does

When you click the prompt box, Pause opens a small panel and asks: **Before you ask — what's your first thought?**

- If you type a thought and press Enter, Pause puts `My initial thought: <your thought>` at the top of your prompt and sends it.
- If the panel is empty, Enter sends your prompt as usual.
- Pause saves each intercepted prompt to local extension storage.
- 15 seconds after the send, a small box asks **Did your view change?** You can save a short note or dismiss it.
- Click the Pause icon in the Chrome toolbar to see your saved log, newest first. Individual entries are not edited inline; you can search/filter them, wipe all log entries with **Clear**, or merge/replace via encrypted **Import**.

## Features

- Works on ChatGPT, Claude, Gemini, Perplexity, DeepSeek and Grok, with a master switch, per-site toggles, and a default fallback for other sites.
- No account and no server. Pause makes no network calls by default. The optional Thinking Coach sends data only when you click its button, to an endpoint you configure (OpenAI, OpenRouter, Ollama, LM Studio, or custom), or runs offline with Chrome's built-in AI (`LanguageModel`). Otherwise all data stays in your browser.
- Plain JavaScript and CSS in `pause-ext/`. No build tools and no runtime dependencies.
- Language selector in the popup: **English** (default) or **Hindi**. The choice is stored in `pause_settings_v1.language`, survives reopening the popup, and applies to the popup, reflection panel, focus curtain, after-check, weekly cards, Insights, Trends, coach status, export/import messages, and onboarding. Old settings without `language` load as English. The extension never sends text to a translation service.
- Log entries can show the host, time, prompt, first thought, mode extras (tried / hypothesis / reflect confirm), confidence before/after, whether your view changed, and your note.
- Local storage keys: `pause_log_v1` (capped at 500 entries on capture), `pause_settings_v1`, `pause_weekly_v1` (capped at 52 weeks), `pause_day_gate_v1`, `pause_session_gate_v1` (session-scoped), `pause_onboarding_v1`, and `pause_coach_v1` (optional Coach config/API key).
- Weekly reflection ritual with a Monday-start local week summary, highlighted reflection, one-sentence commitment, skip/re-open flow, and past commitments list.
- Commitment follow-through check-in (`Yes`, `Partially`, `No`, or `Skip this check-in` with an optional note) plus follow-through metrics inside Insights.
- First-run onboarding overlay in the popup and gate tooltip on supported sites.
- All dynamic text from storage is escaped before it is rendered in the popup and focus curtain.

## Screenshots

**Before — send a prompt straight away**

![Before using Pause](docs/screenshots/before.png)

**After — Pause adds your first thought and asks if your view changed**

![After using Pause](docs/screenshots/after.png)

**Popup — your saved thought log**

![Pause popup](docs/screenshots/popup.png)

**Pause panel on ChatGPT — first thought before you send**

![Pause panel on ChatGPT](docs/screenshots/panel.png)

**Pause panel on Claude — first thought before you send**

![Pause panel on Claude](docs/screenshots/claude.png)

**Pause panel on Gemini — first thought before you send**

![Pause panel on Gemini](docs/screenshots/gemini.png)

**Focus mode — answer covered until you are ready**

![Focus mode curtain](docs/screenshots/focus-curtain.png)

**Insights — streak, stats, and mode comparison**

![Insights section](docs/screenshots/insights.png)

## Install locally

1. Download or clone this repository.

### Install — Chrome
1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `pause-ext/`.
4. Optional: pin **Pause — think first** from the toolbar puzzle-piece menu.

### Install — Edge
1. Open `edge://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `pause-ext/`.

### Install — Brave
1. Open `brave://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `pause-ext/`.

### Install — Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on**.
3. Select `pause-ext/manifest.firefox.json`.
- For permanent installation, submit a signed AMO zip built with `bash scripts/package-firefox.sh`.

To update after a code change on Chromium browsers, open your browser's extensions page and click the reload icon on the Pause card, then hard-refresh the site tab with **Ctrl+Shift+R**. On Firefox, click **Reload** in `about:debugging#/runtime/this-firefox`.

### Language notes and limitations

- Supported languages: **English** and **Hindi**. Any other stored language value falls back to English.
- The language is stored locally in the existing `pause_settings_v1` key. No new storage key, permission, or network call is added.
- Product names such as Vorrow, Pause, ChatGPT, Claude, Gemini, and Thinking Coach stay in English inside Hindi copy.
- The optional Thinking Coach system prompt stays in English, so a remote model may reply in English even when the interface is in Hindi. Local coach status and error text are localized.
- Dates in Hindi use short Devanagari weekday/month names; numbers are not converted to Devanagari digits.
- Export files do not include settings, so the selected language is not exported or imported. Existing v1 and v2 exports stay compatible.
- Live browser visual, screen-reader, and keyboard checks for the Hindi layout have not been run in this environment. Automated tests check key parity, missing-key fallback, settings persistence, dynamic DOM updates, long-text CSS rules, Unicode export/import round-trip, and manifest/privacy boundaries.

### Launch-relevant known limitations

- **On-device Thinking Coach (`LanguageModel`)** is a Chrome built-in AI feature; it is unavailable on Firefox and requires hardware/model download on supported Chrome versions.
- **Settings and Coach configuration** (`pause_settings_v1`, `pause_coach_v1`) are not included in encrypted exports — exports contain reflections (`pause_log_v1`) and weekly data (`pause_weekly_v1`) only.
- **Screenshots in `docs/screenshots/`** (`popup.png`, `insights.png`) reflect an older v1.0.x popup layout and must be refreshed before store submission.
- **Open audit finding:** `VOR-SEC-001` (medium — `startsWith()` endpoint validation in `coachEndpointAllowed()`) is deferred in `study/LAUNCH_READINESS.md` / `TASK_BOARD.md` (`VOR-A-SEC-01`).

### Chrome Web Store

The Chrome Web Store listing is at https://chromewebstore.google.com/detail/[STORE_ID].

- See [PRIVACY.md](PRIVACY.md) for what data Pause handles.
- See [RELEASE.md](RELEASE.md) for the release checklist.

## How to use

1. Open ChatGPT, Claude or Gemini and click the prompt box.
2. The Pause panel appears. Type your first thought in one sentence.
3. Optional: if a tip shows in the panel, read it and change your thought if you want to.
   - A blue bar line shows your recent momentum, such as a streak reminder.
   - The italic tip line under the boxes gives a short hint about your thought.
4. Type your prompt and press **Enter**. Your prompt is sent with the thought at the top.
5. After 15 seconds, the **Did your view change?** box appears in the bottom-right corner.
   - Type a note and click **Save** if your view changed.
   - Leave the note empty and click **Save** if you reviewed it and your view stayed the same.
   - Click **Dismiss** to skip the review.
6. Click the **Pause** icon in the Chrome toolbar to open the log. The popup shows all saved entries, newest first.

### Popup controls

- **Language** — choose **English** or **हिन्दी**. The popup and supported-site prompts update after the change; reload open AI chat tabs if the extension itself was reloaded.
- **Controls (master + per-site switches)** — turn **Pause before sending** on/off globally, toggle each supported site individually, or set **Default for other sites**.
- **Weekly reflection & follow-through** — once you have entries in the current week, the popup shows a weekly summary, highlighted reflection, and a one-sentence commitment prompt (up to 280 chars) with **Save commitment** / **Skip this week** (and **Re-open this week's reflection** in Insights). The following week, a follow-through card asks **Did you follow through?** (`Yes`, `Partially`, `No`, or `Skip this check-in`, plus an optional note). Past commitments are listed below the log.
- **Ask me** — pick **every prompt**, **once per day**, or **once per session**. Click **reset gate** to ask again in the same day or session.
- **Mode** — pick **quick**, **deep**, or **reflect**:
  - **quick** asks for one sentence.
  - **deep** also asks what you already tried and your hypothesis.
  - **reflect** adds a checkbox to confirm that you tried to think first.
- **Focus mode** — tick it to cover the answer with a dark curtain after you send. Click **Show answer** or press **Escape** to close the curtain.
- **Skip panel for trivial prompts** — tick it to hide the panel for short, simple prompts.
- **Thinking coach tips** — tick it to show short tips in the panel while you type.
- **Adaptive panel** — tick it to show a momentum line from your own log, such as a gap or streak reminder.
- **Search and filters** — search your prompt, thought, note, tried, or hypothesis text, and filter by host, review flag, or mode.
- **Insights, Follow-through & Trends** — click **Insights** to open or close the summary: streak, total entries, active days, review rate, view-changed rate, confidence shift, mode comparison table, **Follow-through** stats (when committed weeks exist), and a collapsible **Trends** section (weekly volume delta, 14d view-changed rate, starting confidence).
- **Thinking coach (optional)** — inside Insights, configure a preset (Custom, OpenAI, OpenRouter, Ollama, LM Studio, or Chrome built-in AI offline), endpoint, model, and optional API key, with **Save**, **Test connection**, **Ask coach**, **Forget key**, or the guided **Set up coach** wizard.
  - **On Firefox:** the Thinking Coach only works with an OpenAI-compatible `/v1/chat/completions` endpoint. Chrome's built-in AI (`LanguageModel`) is not available in Firefox. Open Vorrow's popup, expand **Insights**, and click **Set up coach** to run the guided wizard.
  - **Endpoint rules:** remote endpoints must use `https://`. Local HTTP is allowed only for exact hostnames `localhost`, `127.0.0.1`, and `[::1]` (no credentials), supporting local Ollama / LM Studio servers. Native Anthropic `/v1/messages` is not parsed directly yet — use an OpenAI-compatible proxy.
- **Export (encrypted)** — save both your reflections log (`pause_log_v1`) and your weekly commitments and follow-ups (`pause_weekly_v1`) in a single AES-GCM-256 encrypted JSON file (`vorrow-export-YYYY-MM-DD.json`) derived with PBKDF2-SHA256 (600,000 iterations, 16-byte salt, 12-byte IV). Exports are encrypted locally with a passphrase you choose. Vorrow has no server and cannot recover your passphrase.
- **Import** — decrypt and import a Vorrow encrypted export in **Merge into current** mode (skips duplicate reflections and keeps existing weeks on `weekStart` conflicts) or **Replace current** mode (requires confirmation). Older v1 export files (reflections only) still import and leave `pause_weekly_v1` untouched. Plaintext JSON/CSV exports are no longer exposed in the popup.
- **Clear** — delete all saved reflection entries (`pause_log_v1`). Click **OK** to confirm. Your settings, weekly commitments, and Coach config stay.

## Log flags in the popup

- **not reviewed** — you dismissed the after-check.
- **view changed** — you saved a note.
- **reviewed — same** — you clicked Save with an empty note.

## Automated tests and CI

Tests and tooling live outside `pause-ext/` and add no runtime dependencies to the extension. Requires Node.js 20+.

```bash
npm test              # run node --test tests/*.test.js
npm run check:syntax  # syntax-check pause-ext/*.js
npm run check:manifest # validate pause-ext/manifest.json
```

GitHub Actions workflow `.github/workflows/ci.yml` runs on push and pull request to `main` (syntax check, manifest JSON check, no-tests-in-`pause-ext/` check, `npm test`, and regex secret scan). See `study/AUTOMATION_AUDIT.md` for the scoped security and privacy audit.

## Project layout

```
Vorrow/
├── .github/workflows/
│   ├── ci.yml
│   └── release-zip.yml
├── package.json
├── tests/
│   ├── helpers/load-inline.js
│   ├── settings.test.js
│   ├── weekly.test.js
│   ├── export.test.js
│   ├── crypto.test.js
│   ├── popup-helpers.test.js
│   ├── content-helpers.test.js
│   ├── browser-api.test.js
│   └── i18n.test.js
├── study/
│   ├── AUTOMATION_AUDIT.md
│   ├── CROSS_BROWSER_DISCOVERY.md
│   ├── FIREFOX_COACH_DISCOVERY.md
│   ├── FIREFOX_COACH_GAP.md
│   └── LAUNCH_READINESS.md
├── PROJECT_STATE.md
├── TASK_BOARD.md
├── DECISIONS.md
├── RESEARCH_LOG.md
├── LICENSE
├── README.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
├── PRIVACY.md
└── pause-ext/
    ├── package.json
    ├── manifest.json
    ├── browser-api.js
    ├── i18n.js
    ├── settings.js
    ├── weekly.js
    ├── export.js
    ├── crypto.js
    ├── content.js
    ├── styles.css
    ├── popup.html
    └── popup.js
```

## License

MIT. See [LICENSE](LICENSE).
