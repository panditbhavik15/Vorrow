# Privacy Policy — Vorrow / Pause

**Last updated:** 2026-12-25

**One-sentence summary:** Vorrow (Pause) is a local-first browser extension that asks for your own first thought before you send a prompt to supported AI chat sites and saves your reflection log strictly in your browser's local extension storage.

## What Vorrow stores

All data stays on your device in your browser's extension storage (`chrome.storage` / `browser.storage`). Nothing is synced to a Vorrow server or third-party cloud.

- **`pause_log_v1` (`local`):** Your intercepted prompt text, your first thought, optional deep-mode fields (`tried`, `hypothesis`), optional reflect confirmation, confidence before/after ratings, host name, mode, timestamp, whether your view changed, and your after-check note. Capped at 500 entries during capture.
- **`pause_settings_v1` (`local`):** Your preferences (`frequency`, `mode`, `focusMode`, `triage`, `coach`, `adaptive`, `masterEnabled`, `defaultForOthers`, and per-site `sites` toggles).
- **`pause_weekly_v1` (`local`):** Weekly reflection ritual records (week start date, stats snapshot, optional one-sentence commitment, skip/view timestamps, and optional follow-up answer and note). Capped at 52 weeks.
- **`pause_day_gate_v1` (`local`):** Date string for the "once per day" gate setting.
- **`pause_session_gate_v1` (`session`):** In-memory flag for the "once per session" gate setting (cleared when the browser closes).
- **`pause_onboarding_v1` (`local`):** Boolean indicating whether the first-run onboarding overlay has been dismissed.
- **`pause_coach_v1` (`local`):** Optional Thinking Coach configuration (`endpoint`, `model`, `preset`, and optional `key`). **If you enter an API key, it is stored unencrypted in local extension storage** so the popup can reuse it until you click **Forget key**.

## What Vorrow sends

Vorrow has **no server, no account, no analytics, no telemetry, no crash reporting, and no remote logging.** No data leaves your browser by default.

There are only two user-initiated data flows:

1. **Optional Thinking Coach custom endpoint (user-configured, opt-in):**
   - Nothing is sent until you configure an endpoint AND click **Ask coach** or **Test connection** in the popup.
   - **On Ask coach:** Vorrow sends up to the **last 30 entries** from `pause_log_v1` — specifically `prompt` (truncated to 200 characters), `thought`, `mode`, `confBefore`, `confAfter`, `view` (`changed`/`same`), and `note`, capped at **12,000 characters combined** — directly to the endpoint you typed. Your `tried` text, `hypothesis`, `reflectConfirmed`, follow-up notes, weekly commitments, and settings are **never sent**.
   - **On Test connection:** Vorrow sends the fixed probe message `"Reply with the single word: ok"` and no log entries.
   - Remote endpoints must use `https://`. Local loopback servers (`http://localhost`, `http://127.0.0.1`, `http://[::1]`) keep requests on your machine.
   - On Chrome devices supporting built-in AI (`LanguageModel`), the offline preset runs locally on-device.
2. **Encrypted export and import (fully local):**
   - Exporting encrypts `pause_log_v1` and `pause_weekly_v1` locally in your browser using Web Crypto (`PBKDF2-SHA256`, 600,000 iterations, `AES-GCM-256`) with a passphrase you choose, and downloads a JSON file (`vorrow-export-YYYY-MM-DD.json`) to your device. Vorrow never sees your file or passphrase.
   - `pause_settings_v1` and `pause_coach_v1` are **not** included in exports.

## What Vorrow does NOT collect

- Browsing history outside the matched AI chat sites when a prompt is intercepted.
- AI assistant answers or full conversation threads.
- Platform login credentials, cookies, or payment details.
- Personal identifiers, IP logging, advertising IDs, or usage analytics.

## Third parties

The only third party that can ever receive data from Vorrow is **a Thinking Coach endpoint you explicitly configure and invoke** (for example, OpenAI, OpenRouter, or a hosted proxy). Vorrow itself has no intermediary server and shares data with no other third party.

## Children's privacy

Vorrow does not knowingly collect personal data from anyone, including children. All reflection data stays locally on the user's device.

## Data deletion

You can delete your Vorrow data at any time:

- **Clear reflection log only:** Open the Vorrow popup and click **Clear** (removes `pause_log_v1`; keeps settings, weekly commitments, and Coach configuration).
- **Forget Coach API key:** Open the Vorrow popup → **Insights** → **Forget key** (clears `key` in `pause_coach_v1`).
- **Delete all stored data:** Remove the extension from your browser's extensions page (`chrome://extensions`, `edge://extensions`, `brave://extensions`, or `about:addons` on Firefox), which deletes all local and session extension storage keys.
- **DevTools selective deletion:** On the extensions page, inspect the popup view → DevTools Console → run `chrome.storage.local.clear()` (and `chrome.storage.session.clear()`).

## Changes to this policy

If Vorrow's data handling changes in a future release, this file will be updated in the repository and the **Last updated** date at the top will change. Significant changes will also be noted in `CHANGELOG.md`.

## Contact

For privacy questions or issues, open an issue at:
https://github.com/panditbhavik15/Vorrow/issues

*(Note: This policy describes Vorrow's actual data handling; it is not a legal compliance certification.)*
