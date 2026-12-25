# Permission Justifications — Vorrow / Pause (v2.2.1)

## Manifest Permissions (`pause-ext/manifest.json`)

| Permission | Required? | Why Vorrow Needs It | What Vorrow Does NOT Do | Pasteable One-Line Justification (CWS / Edge / AMO) |
|---|---|---|---|---|
| `storage` | Required | Stores the user's reflection log (`pause_log_v1`), settings (`pause_settings_v1`), weekly ritual records (`pause_weekly_v1`), gate state (`pause_day_gate_v1`, `pause_session_gate_v1`), onboarding state (`pause_onboarding_v1`), and optional Thinking Coach config (`pause_coach_v1`) locally on the device. | Does not sync data to any developer server, does not use `chrome.storage.sync`, and does not collect telemetry or analytics. | `Stores the user's reflection log, settings, weekly commitments, gate state, onboarding state, and optional Thinking Coach config locally on the device.` |

## Confirmed Absent Permissions

- `host_permissions`: **none**
- `optional_permissions`: **none**
- `tabs`: **none**
- `activeTab`: **none**
- `scripting`: **none**
- `webRequest`: **none**
- `cookies`: **none**
- `downloads`: **none**
- `clipboardRead` / `clipboardWrite`: **none**
- `background` service worker: **none**

## `content_scripts[0].matches` (11 HTTPS Patterns Across 6 Sites)

Content-script injection runs only on these exact AI chat domains so Pause can show the first-thought panel before send. Users can disable any site individually or toggle the master switch off in the popup (`pause_settings_v1.sites` / `masterEnabled`).

| Site | Match Pattern(s) | Purpose |
|---|---|---|
| ChatGPT | `https://chatgpt.com/*`, `https://chat.openai.com/*` | Inject Pause panel, after-check, and optional Focus curtain on ChatGPT. |
| Claude | `https://claude.ai/*` | Inject Pause panel, after-check, and optional Focus curtain on Claude. |
| Gemini | `https://gemini.google.com/*` | Inject Pause panel, after-check, and optional Focus curtain on Gemini. |
| Perplexity | `https://www.perplexity.ai/*`, `https://perplexity.ai/*` | Inject Pause panel, after-check, and optional Focus curtain on Perplexity. |
| DeepSeek | `https://chat.deepseek.com/*`, `https://deepseek.com/*`, `https://www.deepseek.com/*` | Inject Pause panel, after-check, and optional Focus curtain on DeepSeek. |
| Grok | `https://grok.com/*`, `https://www.grok.com/*` | Inject Pause panel, after-check, and optional Focus curtain on Grok. |

## Single-Purpose Answers (Per Store)

- **Chrome Web Store:** `Ask users for their own first thought before sending a prompt to supported AI chat sites, and keep a private local reflection log.`
- **Microsoft Edge Add-ons:** `Ask users for their own first thought before sending a prompt to supported AI chat sites, and keep a private local reflection log.`
- **Firefox AMO:** `Ask users for their own first thought before sending a prompt to supported AI chat sites, and keep a private local reflection log.`
