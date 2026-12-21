# Vorrow — Pause

## Status
- **Version:** 2.4.0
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

- When you send a prompt (Enter or the site Send button), Pause opens a two-step gate before the prompt is sent:
  1. **What's your first thought?** (required)
  2. **What would change your mind?** — Back, Unlock send, or Skip for now.
- **Cancel** or **Escape** closes the gate without sending and keeps your prompt text.
- **Unlock send** puts `My initial thought: <your thought>` at the top of your prompt and sends it once.
- Pause saves each intercepted prompt to local extension storage.
- 15 seconds after the send, a small box asks **Did your view change?** Pick Changed, Not changed or Unsure, add reason tags and an optional note, then click **Save reflection**. Click **Dismiss** to skip.
- Click the Pause icon in the Chrome toolbar to see **Thinking Insights**: total reflections, change rate, current and longest streak, platform breakdown, reason tags, a 14-day activity strip, gate completion, and the last 5 reflections. The popup is read-only. It never writes to the log.

## Features

- Works on ChatGPT, Claude, Gemini, Perplexity, DeepSeek and Grok.
- No account and no server. Pause makes no network calls by default. The optional Thinking Coach sends data only when you click its button, to an endpoint you configure, or runs fully offline with Chrome's built-in AI. Otherwise all data stays in your browser.
- Plain JavaScript and CSS. No build tools and no dependencies.
- Log entries can show the host, time, prompt, first thought, what would change your mind, whether your view changed, reason tags, and your note. New entries use schema version 2; old entries keep working.
- The popup computes all insights from the local log on open. No charts library, no canvas, no remote fonts.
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
4. Type your prompt and press **Enter** (or click the site Send button). The gate opens: check your first thought, click **Next**, add what would change your mind (or click **Skip for now**), then click **Unlock send**. Your prompt is sent once with the thought at the top.
5. After 15 seconds, the **Did your view change?** box appears in the bottom-right corner.
   - Pick **Changed**, **Not changed** or **Unsure**.
   - For **Changed** or **Unsure**, pick one or more reason chips.
   - Add an optional note and click **Save reflection**. Click **Dismiss** to skip the review.
6. Click the **Pause** icon in the Chrome toolbar to open **Thinking Insights**. The popup shows your stats, the last 14 days and the last 5 reflections. It is read-only.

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
- **Thinking Insights** — four stat tiles (Total reflections, Change rate, Current streak, Longest streak), a platform breakdown with bars, reason tag counts, a 14-day activity strip, and the gate line `Gate completed: N / M · Skipped: K`.
- **Recent reflections** — the last 5 entries with platform, one-line first thought, view status pill and reason tags.
- The popup has no export, clear, restore or filter controls. It only reads `pause_log_v1`.

## Log flags in the popup

- **not reviewed** — no check-in saved yet (also used for v1 entries, which also get a `v1` marker).
- **view changed** — you picked Changed.
- **not changed** — you picked Not changed.
- **unsure** — you picked Unsure.
- **dismissed** — you clicked Dismiss.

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
    ├── schema.js
    ├── popup-stats.js
    ├── content.js
    ├── styles.css
    ├── popup.html
    └── popup.js
```

## License

MIT. See [LICENSE](LICENSE).
