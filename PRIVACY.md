# Privacy — Vorrow / Pause

Pause is a browser extension that helps you form your own first thought before
you prompt an AI chat. This document states exactly what data Pause handles.

## Data Pause stores on your device
- Your prompt text, your first thought, your after-check note, your confidence
  ratings, your selected mode, and whether your view changed. Stored in
  chrome.storage.local under the key `pause_log_v1`, capped at 500 entries.
- Your settings (frequency, mode, focus mode, triage, coach tips, adaptive
  panel) under `pause_settings_v1`.
- Your day/session gate state under `pause_day_gate_v1` and
  `pause_session_gate_v1`.
- If you configure the optional Thinking Coach: the endpoint URL, model name,
  preset, and API key you typed, under `pause_coach_v1`.

## Data Pause does NOT collect
- No account, no sign-in, no server, no analytics, no telemetry, no crash
  reporting, no advertising identifiers.
- No data leaves your browser unless YOU click "Ask coach" or "Test
  connection" with an endpoint you configured. In that case the last 30
  entries (or a fixed probe string for Test connection) are sent directly to
  the endpoint you typed. Vorrow has no intermediary server.

## Network
- Pause makes zero network requests by default.
- The only network requests are the ones you explicitly trigger in the
  Thinking Coach, to the endpoint you typed, with the key you typed.
- The coach validates the endpoint (https or localhost) and times out after 30s.

## Permissions
- `storage`: required to keep your local log and settings.
- No host permissions, no tabs, no webRequest, no remote code.

## Deleting your data
- Clear in the popup removes all log entries.
- Removing the extension from chrome://extensions removes all stored data.

## Contact
- Open an issue at https://github.com/panditbhavik15/Vorrow/issues
