# Pause — 25-step manual QA and accessibility checklist

Run every step on ChatGPT, Claude and Gemini unless a step names one site.
Mark each box when it passes. Write the site and date next to any failure.

## Load

1. [ ] Open `chrome://extensions`. Turn on **Developer mode**. Click **Load unpacked** and select `pause-ext`. The Pause card shows version **1.0.3**. Zero errors and zero warnings. Pin the icon in the toolbar.

## Popup controls

2. [ ] Open the popup. Change **Ask me** (frequency) to every prompt, once per day, once per session. Reopen the popup: the choice is kept.
3. [ ] Change **Mode** to quick, deep, reflect. Reopen the popup: the choice is kept.
4. [ ] Tick and untick **Focus mode**, **Skip panel for trivial prompts**, **Thinking coach tips**, **Adaptive panel**. Reopen the popup: each choice is kept.
5. [ ] Type text in **Search**. The log list filters to matching prompt or thought text. Clear the search: all entries return.
6. [ ] Use the host, flag and mode filters alone and together. The list matches each filter.
7. [ ] Click **Export JSON**. The file opens and has `exportedAt`, `version: 1`, `count` and `entries`.
8. [ ] Click **Export CSV**. The file has a 12-column header, entries in time order, and no BOM.
9. [ ] Click **Insights**. The streak, stats and mode table show. Click again: it closes.
10. [ ] Open the Coach section. Presets, endpoint, model, key, Save, Test connection, Ask coach, Forget key and the static privacy note all show. Click **Clear** and then **Cancel** in the confirm box: entries stay.

## Panel on the site

11. [ ] Click the prompt box. The Pause panel appears. Click outside the box: the panel hides.
12. [ ] Type a thought and a prompt. Press **Enter**. The sent message starts with `My initial thought: ...`.
13. [ ] Type a prompt. Press **Shift+Enter**. A new line is added and the message is not sent.
14. [ ] Type a thought and a prompt. Click the site **Send** button. The sent message starts with `My initial thought: ...`.
15. [ ] Leave the thought empty, type a prompt, press **Enter**. The prompt is sent plain, with no prefix. Type a thought and click **Skip**: the panel clears and the prompt sends plain.

## After-check and modes

16. [ ] Send a prompt. About 15 seconds later the after-check box appears. Type a note and click **Save**: the entry shows `view changed` (`changed: true`).
17. [ ] Send a prompt. In the after-check, leave the note empty and click **Save**: the entry shows `reviewed — same` (`changed: false`). In a third send, click **Dismiss**: the entry shows `not reviewed` (`changed: null`).
18. [ ] Click the confidence buttons (1–5) in the panel and in the after-check. The active button toggles and the saved entry shows the chosen values.
19. [ ] Set Mode to **deep**. In the panel, fill **what you tried** and **your hypothesis**. The saved entry stores both fields. Set Mode to **reflect**: the confirm checkbox shows and its state is saved in the entry.
20. [ ] Tick **Focus mode** and send a prompt. The dark curtain covers the answer. Click **Show answer**: it closes. Send again and press **Escape**: it closes.

## Coach

21. [ ] With no endpoint saved, click **Ask coach**. The status says `set an endpoint first`. With `ftp://x` or `example.com`, click **Ask coach** and **Test connection**: the status says `endpoint must be https or localhost` and no request is sent.
22. [ ] Set a valid endpoint and key, click **Save**, then **Test connection**. The test sends the short fixed probe and no log entries. Set a custom model, click **Ask coach**: the request uses the saved model. Click **Forget key**: the key clears and the endpoint, model and preset stay.

## Accessibility and privacy

23. [ ] Keyboard only: press **Tab** until focus reaches the panel, type a thought and prompt, press **Enter**, then **Tab** to the after-check and activate **Save** with **Enter** or **Space**. The full flow works without a mouse.
24. [ ] The confidence buttons (1–5) have `aria-label` values `Confidence 1 of 5` to `Confidence 5 of 5`. Every button shows a visible focus outline. Text contrast on the panel, after-check and popup is easy to read.
25. [ ] Open DevTools (F12) → **Console** on the site and on the popup. Run a send, an after-check, an export, Insights and a coach error. No prompt, thought, note or API key text appears in the console. Only status lines such as `[Pause] ready ...` show.
