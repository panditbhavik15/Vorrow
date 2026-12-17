# Vorrow — Pause

Vorrow contains **Pause**, a small Chrome extension (Manifest V3) that asks for your own first thought before you send a prompt to an AI chat.

Pause works on:

- ChatGPT (`https://chatgpt.com`, `https://chat.openai.com`)
- Claude (`https://claude.ai`)
- Gemini (`https://gemini.google.com`)

## What it does

When you click the prompt box, Pause opens a small panel and asks: **Before you ask — what's your first thought?**

- If you type a thought and press Enter, Pause puts `My initial thought: <your thought>` at the top of your prompt and sends it.
- If the panel is empty, Enter sends your prompt as usual.
- Pause saves each intercepted prompt to local extension storage.
- 15 seconds after the send, a small box asks **Did your view change?** You can save a short note or dismiss it.
- Click the Pause icon in the Chrome toolbar to see your saved log, newest first. The log is read-only.

## Features

- Works on ChatGPT, Claude and Gemini.
- No account, no server and no network calls. All data stays in your browser.
- Plain JavaScript and CSS. No build tools and no dependencies.
- Log entries can show the host, time, prompt, first thought, whether your view changed, and your note.
- Log is kept under the storage key `pause_log_v1` and holds up to 500 entries.
- All text from storage is escaped before it is shown in the popup.

## Screenshots

![Pause popup](docs/screenshots/popup.png)

![Pause panel on a chat page](docs/screenshots/panel.png)

![Focus mode curtain](docs/screenshots/focus-curtain.png)

![Insights section](docs/screenshots/insights.png)

## Install locally

1. Download or clone this repository.
2. Open a new tab and go to `chrome://extensions`.
3. Turn on **Developer mode** at the top right.
4. Click **Load unpacked**.
5. Select the `pause-ext` folder inside this repository.
6. Optional: click the puzzle-piece icon in the toolbar, then pin **Pause — think first**.

To update after a code change, open `chrome://extensions` and click the reload icon on the Pause card. Then hard-refresh the site tab with **Ctrl+Shift+R**.

## How to use

1. Open ChatGPT, Claude or Gemini and click the prompt box.
2. The Pause panel appears. Type your first thought in one sentence.
3. Type your prompt and press **Enter**. Your prompt is sent with the thought at the top.
4. After 15 seconds, the **Did your view change?** box appears in the bottom-right corner.
   - Type a note and click **Save** if your view changed.
   - Leave the note empty and click **Save** if you reviewed it and your view stayed the same.
   - Click **Dismiss** to skip the review.
5. Click the **Pause** icon in the Chrome toolbar to open the log.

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
    ├── content.js
    ├── styles.css
    ├── popup.html
    └── popup.js
```

## License

MIT. See [LICENSE](LICENSE).
