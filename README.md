# Vorrow — Pause

## Status
- **Version:** 1.0.5
- **Chrome Web Store:** [STORE_ID]
- **Privacy:** PRIVACY.md
- **Study verdict:** study/VERDICT.md
- **QA:** study/QA.md
- **Runbook:** study/FINAL_RUN.md
- **Program state:** ACTIVE — v2.0 Development.

Vorrow contains **Pause**, a small Chrome extension (Manifest V3) that asks for your own first thought before you send a prompt to an AI chat.

Pause works on:

- ChatGPT (`https://chatgpt.com`, `https://chat.openai.com`)
- Claude (`https://claude.ai`)
- Gemini (`https://gemini.google.com`)
- Perplexity (`https://www.perplexity.ai`)
- DeepSeek (`https://chat.deepseek.com`)
- Grok (`https://grok.com`)

## What it does

When you click the prompt box, Pause opens a small panel and asks: **Before you ask — what's your first thought?**

- If you type a thought and press Enter, Pause puts `My initial thought: <your thought>` at the top of your prompt and sends it.
- If the panel is empty, Enter sends your prompt as usual.
- Pause saves each intercepted prompt to local extension storage.
- 15 seconds after the send, a small box asks **Did your view change?** You can save a short note or dismiss it.
- Click the Pause icon in the Chrome toolbar to see your saved log, newest first. The log is read-only.

## Features

- Works on ChatGPT, Claude, Gemini, Perplexity, DeepSeek and Grok.
- No account and no server. Pause makes no network calls by default. The optional Thinking Coach sends data only when you click its button, to an endpoint you configure, or runs fully offline with Chrome's built-in AI. Otherwise all data stays in your browser.
- Plain JavaScript and CSS. No build tools and no dependencies.
- Log entries can show the host, time, prompt, first thought, whether your view changed, and your note.
- Log is kept under the storage key `pause_log_v1` and holds up to 500 entries.
- All text from storage is escaped before it is shown in the popup.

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
2. Open a new tab and go to `chrome://extensions`.
3. Turn on **Developer mode** at the top right.
4. Click **Load unpacked**.
5. Select the `pause-ext` folder inside this repository.
6. Optional: click the puzzle-piece icon in the toolbar, then pin **Pause — think first**.

To update after a code change, open `chrome://extensions` and click the reload icon on the Pause card. Then hard-refresh the site tab with **Ctrl+Shift+R**.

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

- **Ask me** — pick **every prompt**, **once per day**, or **once per session**. Click **reset gate** to ask again in the same day or session.
- **Mode** — pick **quick**, **deep**, or **reflect**:
  - **quick** asks for one sentence.
  - **deep** also asks what you already tried and your hypothesis.
  - **reflect** adds a checkbox to confirm that you tried to think first.
- **Focus mode** — tick it to cover the answer with a dark curtain after you send. Click **Show answer** or press **Escape** to close the curtain.
- **Skip panel for trivial prompts** — tick it to hide the panel for short, simple prompts.
- **Thinking coach tips** — tick it to show short tips in the panel while you type.
- **Adaptive panel** — tick it to show a momentum line from your own log, such as a gap or streak reminder.
- **Search and filters** — search your prompt or thought, and filter by host, review flag, or mode.
- **Insights** — click the **Insights** button to open or close the weekly summary. It shows your streak, total entries, active days, review rate, view-changed rate, confidence shift, and a table that compares quick, deep, reflect, and legacy entries. Click it again to close it.
- **Export (encrypted)** — save both your reflections log (`pause_log_v1`) and your weekly commitments and follow-ups (`pause_weekly_v1`) in a single AES-GCM-256 encrypted JSON file (`vorrow-export-YYYY-MM-DD.json`) derived with PBKDF2-SHA256. Exports are encrypted locally with a passphrase you choose. Vorrow has no server and cannot recover your passphrase.
- **Import** — decrypt and import a Vorrow encrypted export in **Merge into current** mode (skips duplicate reflections and keeps existing weeks on `weekStart` conflicts) or **Replace current** mode (requires confirmation). Older export files (from before weekly commitments were added) still import; they carry reflections only. Plaintext JSON/CSV exports are no longer exposed in the popup.
- **Clear** — delete all saved entries. Click **OK** to confirm. Your settings stay.

## Log flags in the popup

- **not reviewed** — you dismissed the after-check.
- **view changed** — you saved a note.
- **reviewed — same** — you clicked Save with an empty note.

## Project layout

```
Vorrow/
├── LICENSE
├── README.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
└── pause-ext/
    ├── manifest.json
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
