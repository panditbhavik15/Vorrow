# Firefox Thinking Coach — Discovery Report

- **Date:** `2026-12-25`
- **Repository:** `C:\Users\Bhavik\.gemini\antigravity\scratch\Vorrow-stage-a`
- **Method:** Full search of `pause-ext/popup.js`, `pause-ext/popup.html`, `pause-ext/content.js`, `pause-ext/browser-api.js`, and `README.md`.

## Key Architectural Findings (Actual Repo vs. Prompt Assumptions)

| Area | Prompt Assumption | Actual Code in Repo |
|---|---|---|
| Coach execution context | Gate UI inside `content.js` | **Popup only** (`pause-ext/popup.js:1733-2123`, `pause-ext/popup.html:1086-1122`). `content.js` only renders offline rule-based `coachTip()` placeholder nudges (`content.js:500-515`). |
| Storage schema | `coachEnabled`, `coachMode`, `coachEndpoint`, `coachEndpointModel`, `coachConsentAt` | `pause_coach_v1`: `{ endpoint, key, model, preset }` (`popup.js:1786-1812`). Presets: `custom`, `openai`, `openrouter`, `ollama`, `lmstudio`, `local`. |
| Unavailable state copy | `"Coach unavailable on this browser."` in gate | Popup status `'local model not available'` & answer `'Chrome built-in AI is not available on this device. Use another preset, or update Chrome and check the hardware requirements.'` (`popup.js:1850-1851`; also test mode at `popup.js:2012-2013`). |
| Endpoint validation | HTTPS-only (localhost HTTP rejected) | `coachEndpointAllowed()` (`popup.js:1895-1911`, hardened in `VOR-SEC-001`) allows **`https:`** AND **`http:` on exact hostnames `localhost`, `127.0.0.1`, `[::1]`** (no URL credentials). `ollama` and `lmstudio` presets already exist at `popup.js:1761-1770`. |
| Request / response format | `{ firstThought, changeMind }` (1,200 chars, `max_tokens: 60`); OpenAI or Anthropic | OpenAI-compatible `/v1/chat/completions` (`buildCoachRequest()`, `popup.js:1913-1938`): last **30 log entries** (`prompt` truncated to 200 chars, `thought`, `mode`, `confBefore`, `confAfter`, `view`, `note`), capped at **12,000 chars**, `temperature: 0.4`, `max_tokens: 300`, reads `json.choices[0].message.content`. Direct Anthropic `/v1/messages` is **not** parsed. |
| Browser detection | `VorrowBrowser.detectBrowser()` | Exposed by `pause-ext/browser-api.js` (previous slice), **not yet called** by `popup.js` or `content.js` for coach copy. |
| Existing wizard / setup link | None | None. Raw fields (`#pp-coach-preset`, `#pp-coach-endpoint`, `#pp-coach-model`, `#pp-coach-key`) are always visible inside Insights. |
| Existing privacy copy | Terse note | `popup.html:1092-1095` (`"Off by default. When you click Ask coach, the last 30 entries of your local log are sent..."`) and `popup.html:1121` (`"With an https endpoint, only the last 30 entries leave your browser, and only when you click Ask coach. Local endpoints and Chrome built-in AI send nothing."`). |

## Reachable States on Firefox Today

1. **Default (`preset: 'custom'`, empty `endpoint`):** Clicking "Ask coach" shows `'set an endpoint first'` (`popup.js:1977`). No network call fires.
2. **Local built-in AI (`preset: 'local'`):** Firefox does not expose `window.LanguageModel` (verified by search docs — Mozilla has not implemented the Prompt API). `localModelAvailability()` returns `'unavailable'`, showing `'local model not available'` and `'Chrome built-in AI is not available on this device...'` (**dead end for Firefox users** because it does not explain Firefox lacks the API or guide them through configuring a custom endpoint).
3. **Custom OpenAI-compatible endpoint (`endpoint` set):** Runs from the popup extension page via `fetch(cfg.endpoint, opts)` (`popup.js:1962`, `redirect: 'error'`). **Unverified live on Firefox** — remote endpoints generally require CORS headers allowing extension origins or host permissions if strict CORS applies.

## Gap List (Closed vs. Deferred)

1. **Dead-end copy on `preset: 'local'` on Firefox** — *Closing in this slice*: use `VorrowBrowser.detectBrowser()` to explain that Chrome's built-in AI is not available in Firefox and direct users to click **"Set up coach"**.
2. **No guided setup flow** — *Closing in this slice*: inline 4-step guided wizard inside Insights Coach settings (reuses existing `pause_coach_v1` fields `{ endpoint, key, model, preset }` and existing `coachEndpointAllowed()` validator; no pre-filled URL, Escape/Cancel safe).
3. **No read-only example request shape or sample configs** — *Closing in this slice*: static read-only example matching actual `buildCoachRequest()` payload + read-only provider examples (honestly noting OpenAI-compatible `/v1/chat/completions` format and that Anthropic `/v1/messages` requires an OpenAI-compatible proxy).
4. **No explicit note about what is NOT sent** — *Closing in this slice*: expand privacy copy to match `buildCoachRequest()` exactly (last 30 entries sent; `tried`, `hypothesis`, `reflectConfirmed`, follow-up notes, weekly commitments, and settings are never sent).
5. **No Firefox Coach documentation in `README.md`** — *Closing in this slice*.
6. **Anthropic `/v1/messages` native format** — *Deferred*: would require changing Coach request/response parsing (out of scope).
7. **Live Firefox CORS & wizard QA** — *Unverified live*: no Firefox instance available in this environment.
