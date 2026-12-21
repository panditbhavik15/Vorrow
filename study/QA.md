# Pause — manual QA and accessibility checklist (v2.3)

Run every step on ChatGPT, Claude and Gemini unless a step names one site.
Mark each box when it passes. Write the site and date next to any failure.

## Load

1. [ ] Open `chrome://extensions`. Turn on **Developer mode**. Click **Load unpacked** and select `pause-ext`. The Pause card shows version **2.3.0**. Zero errors and zero warnings. Pin the icon in the toolbar.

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
12. [ ] Type a thought and a prompt. Press **Enter**. The two-step gate opens with the thought from the panel filled in. Click **Next**, then **Unlock send**. The sent message starts with `My initial thought: ...`.
13. [ ] Type a prompt. Press **Shift+Enter**. A new line is added and the message is not sent.
14. [ ] Type a thought and a prompt. Click the site **Send** button. The gate opens before the prompt is sent. Click **Next**, then **Unlock send**. The sent message starts with `My initial thought: ...`.
15. [ ] Type a thought and click **Skip** in the panel. The panel clears and hides. Type a prompt and press **Enter**: the gate opens at Step 1 with an empty thought box, because the panel thought was cleared.

## After-check and modes

16. [ ] Send a prompt. About 15 seconds later the after-check box appears with your first thought and the choices Changed, Not changed, Unsure. Pick **Changed**, pick a reason chip, type a note and click **Save reflection**: the entry shows `view changed` and the reason tag.
17. [ ] Send a prompt. In the after-check, pick **Not changed** and click **Save reflection**: the entry shows `not changed` (`changed: false`). In a third send, click **Dismiss**: the entry shows `dismissed` (`changed: null`) with no reasons and no note.
18. [ ] Click the confidence buttons (1–5) in the panel. The active button toggles and the saved entry shows the chosen value. The after-check has no confidence row.
19. [ ] Set Mode to **deep**. In the panel, fill **what you tried** and **your hypothesis**. The saved entry stores both fields. Set Mode to **reflect**: the confirm checkbox shows and its state is saved in the entry.
20. [ ] Tick **Focus mode** and send a prompt. The dark curtain covers the answer. Click **Show answer**: it closes. Send again and press **Escape**: it closes.

## Coach

21. [ ] With no endpoint saved, click **Ask coach**. The status says `set an endpoint first`. With `ftp://x` or `example.com`, click **Ask coach** and **Test connection**: the status says `endpoint must be https or localhost` and no request is sent.
22. [ ] Set a valid endpoint and key, click **Save**, then **Test connection**. The test sends the short fixed probe and no log entries. Set a custom model, click **Ask coach**: the request uses the saved model. Click **Forget key**: the key clears and the endpoint, model and preset stay.

## Accessibility and privacy

23. [ ] Keyboard only: press **Tab** until focus reaches the panel, type a thought and prompt, press **Enter**, fill the gate with **Tab**, **Enter** and **Space**, then **Tab** to the after-check and activate **Save reflection** with **Enter** or **Space**. The full flow works without a mouse.
24. [ ] The confidence buttons (1–5) have `aria-label` values `Confidence 1 of 5` to `Confidence 5 of 5`. The gate has `role="dialog"`, `aria-modal="true"` and a labelled title. The check-in choices and reason chips use `aria-pressed`. Every button shows a visible focus outline. Text contrast on the panel, gate, after-check and popup is easy to read.
25. [ ] Open DevTools (F12) → **Console** on the site and on the popup. Run a send, an after-check, an export, Insights and a coach error. No prompt, thought, note or API key text appears in the console. Only status lines such as `[Pause] adapter: ...`, `[Pause] ready ...` and `[Pause] route changed (...)` show.

## New sites (v2.1) — one step per site

Run steps 11–15, 19 and 20 on each new site.

26. [ ] **Perplexity** (`https://www.perplexity.ai`): click the prompt box. The panel appears. Type a thought and a prompt, press **Enter**, then click **Next** and **Unlock send**: the sent message starts with `My initial thought: ...` and the entry appears in the popup with platform `perplexity`. Send again with the site **Submit** button. Console shows `[Pause] adapter: perplexity`.
27. [ ] **DeepSeek** (`https://chat.deepseek.com`): same check with **Enter** and with the site **Send** button. The entry shows host `chat.deepseek.com`. Console shows `[Pause] adapter: deepseek`.
28. [ ] **Grok** (`https://grok.com`): same check with **Enter** and with the site **Submit** button. The entry shows host `grok.com`. Console shows `[Pause] adapter: grok`.
29. [ ] On each new site, the sent text stays in the box after the prefix is added, and the message sends exactly once (no double send). Reload the page: the panel still works.

## Offline coach (v2.2)

30. [ ] Popup → Coach → preset **Chrome built-in AI (offline)** → **Test connection**. The status shows one of `local model: available`, `local model: download needed` or `local model: not available`. The answer explains the state. No network request appears in DevTools → **Network**.
31. [ ] With the model available, click **Ask coach**. A short answer appears and the status says `done (local, nothing sent)`. DevTools → **Network** shows no request from the coach.
32. [ ] With the model not yet downloaded, click **Ask coach** and keep the popup open. The status shows `preparing local model… first run can take a while`, then the answer. If Chrome blocks the download, the status says `local model needs a click` and the message asks you to click again.
33. [ ] Set Mode to **deep**. Type `idk` as the thought, then `test`, then a two-word thought. Each time the coach line says it looks like a placeholder. Type a full sentence: the nudge goes away. Repeat in **reflect** mode. In **quick** mode the placeholder nudge does not show.

## Hypothesis gate + structured check-in (v2.3)

Run steps 34–47 on at least two platforms (for example ChatGPT and Claude).

34. [ ] Type a prompt and press **Enter**. The gate opens at Step 1 and the prompt is not sent yet. **Next** stays disabled until the thought box has text. Type a thought, click **Next**: Step 2 opens with “What would change your mind?”.
35. [ ] In Step 2, type a counterexample and click **Back**. Step 1 still shows the same thought. Click **Next**: Step 2 still shows the counterexample text. Click **Unlock send**: the prompt is sent exactly once with `My initial thought: ...` at the top.
36. [ ] Repeat with the site **Send** button instead of **Enter**: the gate opens, and **Unlock send** sends exactly once.
37. [ ] Open the gate and press **Escape**. The gate closes and the prompt is not sent. Open the gate again and click **Cancel**: the gate closes and the prompt text is still in the site input box.
38. [ ] Open the gate, click **Next**, then **Skip for now**. The prompt is sent exactly once. In the popup, the entry shows `Would change mind: skipped`; in storage `gateSkipped` is `true` and `changeMind` is `null`.
39. [ ] Open the gate, type a thought, click **Next**, leave Step 2 empty and click **Unlock send**. The prompt sends once. The entry shows no “Would change mind” line; `changeMind` is `null` and `gateSkipped` is `false`.
40. [ ] Wait about 15 seconds after a send. The check-in shows “Your first thought” with your text, the choices Changed / Not changed / Unsure, the reason chips hidden and **Save reflection** disabled.
41. [ ] Pick **Changed**: the reason chips show. Pick **New evidence** and **Better framing**, type a note and click **Save reflection**. The popup entry shows `view changed`, both reason tags and the note.
42. [ ] Pick **Not changed**: the reason chips hide. Click **Save reflection**. The popup entry shows `not changed` and no tags.
43. [ ] Pick **Unsure**: the chips show. Pick **Other** and click **Save reflection**. The popup entry shows `unsure` and the `Other` tag.
44. [ ] In a later check-in, click **Dismiss**. The popup entry shows `dismissed` with no tags and no note. No AI answer text is stored.
45. [ ] v1 compatibility: an entry saved before v2.3 still shows in the popup with its host, prompt, first thought, view flag and note. Its stored object has no new fields.
46. [ ] DevTools → **Network** shows no new request during the gate and the check-in save. In DevTools → **Application** → **Extension Storage** → **Local**, new entries under `pause_log_v1` have `schemaVersion: 2` and the v2 fields.
47. [ ] Move to another chat route on the same site (for example start a new chat): an open gate closes and does not send; the panel still works after the route change.
