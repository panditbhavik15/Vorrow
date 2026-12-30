# Pause — manual QA and accessibility checklist (v2.2.1)

Run every step on ChatGPT, Claude and Gemini unless a step names one site.
Mark each box when it passes. Write the site and date next to any failure.

## Load

1. [ ] Open `chrome://extensions`. Turn on **Developer mode**. Click **Load unpacked** and select `pause-ext`. The Pause card shows version **2.2.1**. Zero errors and zero warnings. Pin the icon in the toolbar.

## Popup controls

2. [ ] Open the popup. Change **Ask me** (frequency) to every prompt, once per day, once per session. Reopen the popup: the choice is kept.
3. [ ] Change **Mode** to quick, deep, reflect. Reopen the popup: the choice is kept.
4. [ ] Tick and untick **Focus mode**, **Skip panel for trivial prompts**, **Thinking coach tips**, **Adaptive panel**. Reopen the popup: each choice is kept.
5. [ ] Type text in **Search**. The log list filters to matching prompt or thought text. Clear the search: all entries return.
6. [ ] Use the host, flag and mode filters alone and together. The list matches each filter.
7. [ ] Click **Export** (encrypted). Enter a valid passphrase and confirm. The downloaded `vorrow-export-YYYY-MM-DD.json` file is encrypted JSON (contains envelope metadata and ciphertext, no plaintext prompts/thoughts).
8. [ ] Click **Import** and select the exported file. Wrong passphrase fails with a generic error; correct passphrase merges or replaces cleanly without duplicating existing reflections.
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
25. [ ] Open DevTools (F12) → **Console** on the site and on the popup. Run a send, an after-check, an export, Insights and a coach error. No prompt, thought, note or API key text appears in the console. Only status lines such as `[Pause] adapter: ...` and `[Pause] ready ...` show.

## New sites (v2.1) — one step per site

Run steps 11–15, 19 and 20 on each new site.

26. [ ] **Perplexity** (`https://www.perplexity.ai`): click the prompt box. The panel appears. Type a thought and a prompt, press **Enter**: the sent message starts with `My initial thought: ...` and the entry appears in the popup with host `www.perplexity.ai`. Send again with the site **Submit** button. Console shows `[Pause] adapter: perplexity`.
27. [ ] **DeepSeek** (`https://chat.deepseek.com`): same check with **Enter** and with the site **Send** button. The entry shows host `chat.deepseek.com`. Console shows `[Pause] adapter: deepseek`.
28. [ ] **Grok** (`https://grok.com`): same check with **Enter** and with the site **Submit** button. The entry shows host `grok.com`. Console shows `[Pause] adapter: grok`.
29. [ ] On each new site, the sent text stays in the box after the prefix is added, and the message sends exactly once (no double send). Reload the page: the panel still works.

## Offline coach (v2.2)

30. [ ] Popup → Coach → preset **Chrome built-in AI (offline)** → **Test connection**. The status shows one of `local model: available`, `local model: download needed` or `local model: not available`. The answer explains the state. No network request appears in DevTools → **Network**.
31. [ ] With the model available, click **Ask coach**. A short answer appears and the status says `done (local, nothing sent)`. DevTools → **Network** shows no request from the coach.
32. [ ] With the model not yet downloaded, click **Ask coach** and keep the popup open. The status shows `preparing local model… first run can take a while`, then the answer. If Chrome blocks the download, the status says `local model needs a click` and the message asks you to click again.
33. [ ] Set Mode to **deep**. Type `idk` as the thought, then `test`, then a two-word thought. Each time the coach line says it looks like a placeholder. Type a full sentence: the nudge goes away. Repeat in **reflect** mode. In **quick** mode the placeholder nudge does not show.
