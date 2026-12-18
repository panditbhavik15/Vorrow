# Release checklist — Vorrow / Pause

## Pre-flight
- [ ] manifest.json version is 1.0.0.
- [ ] Icons exist at pause-ext/icons/icon16.png, icon32.png, icon48.png,
      icon128.png (PNG, correct dimensions).
- [ ] Load unpacked in chrome://extensions with zero errors/warnings.
- [ ] Smoke test on ChatGPT, Claude, Gemini (see below).
- [ ] PRIVACY.md is current.
- [ ] No `console.log` of prompt/thought/key content in content.js or
      popup.js. (Startup `[Pause] ready …` line is allowed.)

## Build the zip
- Zip the CONTENTS of pause-ext/ (not the folder itself):
    cd pause-ext && zip -r ../vorrow-pause-1.0.0.zip . -x '*.DS_Store'
- Verify the zip root contains manifest.json.

## Chrome Web Store upload
- Developer Dashboard → New item → upload zip.
- Store listing:
  - Name: Vorrow — Pause: think first
  - Summary (≤132 chars): Asks for your own first thought before you prompt
    an AI, and keeps a private local log of your thinking.
  - Category: Productivity
  - Language: English
- Privacy practices:
  - Single purpose: help the user form a first thought before prompting an AI.
  - Permission justification for `storage`: store the local thought log and
    settings on the user's device.
  - Remote code: No.
  - Data collection: No (the extension does not collect or transmit data to
    the developer; the optional coach sends to a user-configured endpoint).
- Screenshots: include the images in docs/screenshots/ (panel on ChatGPT,
  Claude, Gemini; popup log; focus mode; insights).
- Privacy policy URL: link to PRIVACY.md on GitHub.

## Post-approval
- Tag the release: git tag v1.0.0 && git push --tags.
- Update README install section to link the store listing.

## Smoke test (after load unpacked or after store update)
1. Open ChatGPT, focus prompt box → panel appears.
2. Type thought + question, press Enter → message starts with
   "My initial thought: …".
3. Wait 15s → after-check appears; Save with note → popup shows entry.
4. Popup: search, filters, Export JSON, Export CSV, Insights, Coach section
   all render.
5. Coach: with no endpoint, "Ask coach" says "set an endpoint first".
6. Repeat steps 1–3 on Claude and Gemini.

## v1.0.1
- [ ] manifest.json version is 1.0.1.
- [ ] Load unpacked in chrome://extensions with zero errors/warnings.
- [ ] Coach validation smoke: set endpoint to `ftp://x` or `example.com`, click
      "Ask coach" and "Test connection" → status "endpoint must be https or
      localhost", no network request. Set `https://api.openai.com/v1/chat/completions`
      and `http://localhost:11434/v1/chat/completions` → allowed.
- [ ] Coach timeout smoke: point at an unreachable https endpoint, click
      "Test connection" → after ~30s status "timed out", no console error.
- [ ] Smoke test (see above) still passes on ChatGPT, Claude and Gemini.
- [ ] Rebuild the zip: `cd pause-ext && zip -r ../vorrow-pause-1.0.1.zip . -x '*.DS_Store'`.
- [ ] Upload `vorrow-pause-1.0.1.zip` in the Chrome Web Store dashboard as an
      update to the existing item.

## v1.0.1 tag + archive
- [ ] study/VERDICT.md is filled (KEEP / ITERATE / KILL).
- [ ] If KEEP: `git tag v1.0.1 && git push --tags`; upload update to store.
- [ ] If ITERATE: one issue opened naming the failing criterion; no tag.
- [ ] If KILL: archive the repository; note in README Status.
- [ ] CHANGELOG.md has a 1.0.1 section.

## v1.0.2 final
- [ ] manifest version 1.0.2
- [ ] study/VERDICT.md filled (KEEP/ITERATE/KILL)
- [ ] study/smoke.sh run on all 3 sites
- [ ] KEEP: git tag v1.0.2; upload update; else ITERATE issue / KILL archive

## v1.0.3 final
- [ ] manifest version 1.0.3
- [ ] study/QA.md run end-to-end (25 steps) on all 3 sites
- [ ] study/VERDICT.md filled
- [ ] KEEP: git tag v1.0.3; upload store update
- [ ] ITERATE: one issue naming failing criterion + single change
- [ ] KILL: archive repo + README note

## v1.0.4 final build
- [ ] manifest version 1.0.4
- [ ] study/FINAL_RUN.md executed in order
- [ ] study/VERDICT.md filled
- [ ] KEEP: git tag v1.0.4; upload update
- [ ] ITERATE: one issue naming failing criterion + single change
- [ ] KILL: archive repo + README note

## v1.0.5 — program end
- [ ] manifest version 1.0.5
- [ ] study/FINAL_RUN.md executed start-to-finish (steps a–m)
- [ ] study/VERDICT.md filled (KEEP / ITERATE / KILL)
- [ ] KEEP: git tag v1.0.5; upload zip update to store
- [ ] ITERATE: one issue naming failing criterion + single change
- [ ] KILL: archive repo; README Status updated
