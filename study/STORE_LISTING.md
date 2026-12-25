# Store Listing Copy — Vorrow / Pause (v2.2.1)

> All copy describes implemented v2.2.1 behavior only. No user counts, testimonials, future-feature promises, or overclaiming language. Limits cited in `study/STORE_REQUIREMENTS.md`.

---

## 1. Google Chrome Web Store

- **Title** *(limit: unverified — check dashboard; matches `manifest.json` `name`)*:
  `Vorrow — Pause: think first`
- **Short description / summary** *(limit: 132 characters — per `RELEASE.md` & CWS practice; re-verify in dashboard)*:
  `Asks for your own first thought before you prompt an AI, and keeps a private local log of your thinking.` *(104 chars)*
- **Long description** *(limit: 16,000 characters — unverified exact current cap; check dashboard)*:
  ```text
  Pause asks for your own first thought before you send a prompt to an AI chat.

  When you click the prompt box on ChatGPT, Claude, Gemini, Perplexity, DeepSeek, or Grok, Pause shows a small panel asking: "Before you ask — what's your first thought?" Write one sentence, press Enter, and Pause places your thought at the top of your prompt. Leave it blank to send normally.

  What Pause includes:
  - Three modes: quick (one sentence), deep (thought + what you tried + hypothesis), and reflect (confirm you tried first).
  - Frequency controls: ask every prompt, once per day, or once per session — plus a master switch and per-site toggles.
  - Optional post-send check-in (15 seconds later): note whether your view changed and update your confidence rating (1–5).
  - Optional Focus mode: covers the AI reply with a dark curtain showing your own first thought until you click Show answer or press Escape.
  - Popup reflection log: search and filter by host, review flag, or mode, with Insights (streak, review rate, view-changed rate, confidence shift, mode comparison) and Trends.
  - Weekly reflection ritual and commitment follow-through check-ins.
  - Encrypted local export and import (PBKDF2-SHA256, 600,000 iterations, AES-GCM-256) for reflections and weekly commitments.
  - Optional Thinking Coach (off by default): runs only when you click Ask coach, using either Chrome's built-in AI (where supported) or an OpenAI-compatible endpoint you configure (HTTPS for remote hosts, or localhost for Ollama, LM Studio, or llama.cpp).

  Privacy and permissions:
  - One permission only: storage.
  - No account, no server, no analytics, no telemetry.
  - All data stays in local browser storage unless you click Ask coach with an external endpoint you configure, or export an encrypted file to your device.
  ```
- **Category:** `Productivity` *(check current CWS category dropdown at submission)*
- **Language:** `English`
- **Permission justification (`storage`):** `Stores the user's reflection log, settings, weekly commitments, gate state, onboarding state, and optional Thinking Coach config locally on the device.`
- **Screenshot captions** *(see `study/SCREENSHOT_PLAN.md`; capture required before upload)*:
  1. `Pause panel asks for your first thought before you send a prompt.`
  2. `Post-send check-in captures whether your view changed and confidence shift.`
  3. `Popup Insights shows streak, review rate, mode table, and follow-through stats.`
  4. `Weekly reflection summarizes your week and stores one commitment.`
  5. `Search and filter your local reflection log by host, mode, or review state.`
- **Privacy policy URL:** `<HOSTED_PRIVACY_POLICY_URL>` *(maintainer must host `PRIVACY.md` at a public URL)*
- **Homepage URL:** `https://github.com/panditbhavik15/Vorrow`
- **Support URL:** `https://github.com/panditbhavik15/Vorrow/issues`

---

## 2. Microsoft Edge Add-ons

- **Display name** *(pulled from `manifest.json`)*: `Vorrow — Pause: think first`
- **Detailed description** *(limit: 250–10,000 characters — verified via search summary)*:
  ```text
  Pause helps you form your own first thought before sending a prompt to an AI chat on Edge.

  Supported sites (via content-script match patterns only): ChatGPT, Claude, Gemini, Perplexity, DeepSeek, and Grok.

  Key features:
  - First-thought panel before send (quick, deep, and reflect modes).
  - Master switch, per-site toggles, and frequency controls (every prompt, once per day, once per session).
  - Optional 15-second post-send check-in to record whether your view changed and confidence ratings (1–5).
  - Optional Focus mode curtain displaying your first thought until you reveal the answer.
  - Local popup log with search, filters, Insights, Trends, weekly reflection ritual, and commitment follow-through check-ins.
  - Encrypted local export and import (PBKDF2-SHA256 + AES-GCM-256).
  - Optional Thinking Coach (off by default) using an OpenAI-compatible HTTPS endpoint or local loopback server (Ollama, LM Studio, llama.cpp).

  Privacy notes:
  - Requests only the "storage" permission.
  - No account, no Vorrow server, no analytics, and no telemetry.
  - Data leaves the browser only when you explicitly click Ask coach with an external endpoint you configure, or export an encrypted backup file locally.
  ```
  *(Note: Avoids mentioning competing browsers per Edge listing policy.)*
- **Search terms / keywords** *(up to 7 — verified via search summary)*: `reflection`, `thinking`, `AI prompts`, `privacy`, `local log`, `mindfulness`, `productivity`
- **Category:** `Productivity` *(confirm exact Partner Center label)*
- **Language:** `English`
- **Permission justification (`storage`):** Same as `study/PERMISSIONS.md`.
- **Screenshot captions:** Same 5 captions as Chrome Web Store (must be captured from Edge or compatible Chromium UI per Edge policy).
- **Privacy policy URL:** `<HOSTED_PRIVACY_POLICY_URL>` *(maintainer must host `PRIVACY.md`)*
- **Homepage / Support URL:** `https://github.com/panditbhavik15/Vorrow` / `https://github.com/panditbhavik15/Vorrow/issues`

---

## 3. Firefox Add-ons (AMO)

> **Blocker:** `pause-ext/manifest.firefox.json` does not exist yet in this repo. Do not submit until a permanent `browser_specific_settings.gecko.id` is added and Firefox runtime testing passes.

- **Name:** `Vorrow — Pause: think first`
- **Summary** *(limit: 250 characters — verified via search summary)*:
  `Pauses before you send a prompt to ChatGPT, Claude, Gemini, Perplexity, DeepSeek, or Grok to ask for your own first thought. Local-only storage, encrypted backup, weekly reflection, and zero telemetry.` *(198 chars)*
- **Description (Markdown supported; HTML not supported — verified via search):**
  ```markdown
  **Pause** asks for your own first thought before you prompt an AI chat, then helps you reflect on whether your view changed.

  ### Features
  - **Pause panel** on ChatGPT, Claude, Gemini, Perplexity, DeepSeek, and Grok (quick, deep, and reflect modes).
  - **Controls:** master switch, per-site toggles, and frequency gate (every prompt, once per day, once per session).
  - **Check-in & Focus mode:** optional 15-second review prompt, confidence ratings (1–5), and optional answer curtain.
  - **Insights & Weekly Ritual:** local log search/filters, streak and mode stats, Trends, weekly commitment prompt, and follow-through check-ins.
  - **Encrypted export/import:** PBKDF2-SHA256 (600,000 iterations) + AES-GCM-256 JSON backup.
  - **Optional Thinking Coach (off by default):** on Firefox, uses an OpenAI-compatible `/v1/chat/completions` endpoint (HTTPS for remote hosts, or exact loopback `localhost` / `127.0.0.1` / `[::1]` for Ollama, LM Studio, or llama.cpp). Built-in browser AI is not available in Firefox.

  ### Privacy
  - Requests only the `storage` permission.
  - No account, no server, no telemetry, no analytics.
  ```
- **Categories:** `Productivity` *(check exact AMO category name; avoid generic "Other")*
- **Tags:** *(unverified current AMO tag rules — check submission form)*
- **Screenshot captions:** Same 5 captions as Chrome Web Store (capture from Firefox once `manifest.firefox.json` exists).
- **Privacy policy URL:** `<HOSTED_PRIVACY_POLICY_URL>` *(maintainer must host `PRIVACY.md`)*
- **Homepage / Support URL:** `https://github.com/panditbhavik15/Vorrow` / `https://github.com/panditbhavik15/Vorrow/issues`
