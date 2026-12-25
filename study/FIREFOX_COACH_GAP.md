# Firefox Thinking Coach — Gap Summary

- **Date:** `2026-12-25`
- **Discovery reference:** `study/FIREFOX_COACH_DISCOVERY.md`

## What This Slice Closes

1. **Firefox unavailable dead end:** `localUnavailableMessage()` detects Firefox via `VorrowBrowser.detectBrowser()` and explains why on-device mode is unavailable (requires Chrome's built-in AI) and points to clicking **"Set up coach"**.
2. **Guided inline setup wizard (no new permissions / storage keys / fields):** 4-step wizard in `pause-ext/popup.html` + `pause-ext/popup.js` saves directly to existing `pause_coach_v1: { endpoint, key, model, preset }`, starts with an empty URL input, reuses `coachEndpointAllowed()` verbatim, supports Cancel and Escape from every step, and leaves the raw-fields form available for editing.
3. **Read-only payload example & sample endpoints:** Shows the exact `buildCoachRequest()` OpenAI-compatible `/v1/chat/completions` payload shape and static read-only examples (OpenAI, OpenRouter, Ollama, LM Studio) — never pre-filled, never fetched.
4. **Accurate privacy disclosure:** States clearly that **Ask coach** sends up to the last 30 log entries (prompt truncated to 200 chars, thought, mode, confidence before/after, view-changed flag, after-check note; max 12,000 chars) and never sends `tried`, `hypothesis`, `reflectConfirmed`, follow-up notes, weekly commitments, or settings.
5. **README documentation:** Explains the Firefox Coach setup, OpenAI-compatible format, and exact localhost HTTP allowance.

## What Remains Open (Honest Gaps)

1. **Native Anthropic `/v1/messages` format:** Not supported without changing request/response parsing (`buildCoachRequest()` / `postToEndpoint()`). Users must point at an OpenAI-compatible proxy endpoint.
2. **Live Firefox runtime verification:** No Firefox instance available here to test wizard UI, CORS behavior on custom endpoints, or `LanguageModel === undefined` live.
3. **Real Chrome `action.openPopup()` note:** Not used because the LLM Coach runs inside the popup itself, not the content-script gate, and content scripts cannot call `chrome.action.openPopup()` directly without messaging/background script.
4. **Optional `localhost` note:** Contrary to the prompt's assumption, `coachEndpointAllowed()` already **allows** `http://localhost`, `http://127.0.0.1`, and `http://[::1]` (exact hostnames, no credentials) for local Ollama/LM Studio servers; remote endpoints strictly require `https://`.
