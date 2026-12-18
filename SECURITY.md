# Security Policy

## Supported versions

Only the latest version of Pause on the `main` branch gets security fixes.

| Version | Supported |
| ------- | --------- |
| Latest on `main` | Yes |
| Older commits | No |

## How Pause handles data

- Pause runs only on `chatgpt.com`, `chat.openai.com`, `claude.ai` and `gemini.google.com`.
- Pause asks for one permission: `storage`.
- Pause saves log entries in local browser storage under the key `pause_log_v1`.
- Pause makes no network calls by default. The optional Thinking Coach is off by default. It sends data only when you click "Ask coach" or "Test connection" with an endpoint you configured (https or localhost), directly to that endpoint. There is no analytics and no intermediary server.
- The popup escapes all text from storage before it shows it on the page.

## Report a vulnerability

Please do not open a public issue for a security problem.

1. Open the repository on GitHub.
2. Go to the **Security** tab.
3. Click **Report a vulnerability**.
4. Describe the problem, how to reproduce it, and what an attacker could do.
5. Do not share private data in the report.

If private reporting is not enabled, contact the maintainer through a private method on their GitHub profile.

Please give the maintainer time to fix the problem before you share it in public.

## What to include

- The affected file or feature.
- Steps to reproduce the problem.
- The possible impact.
- Any idea for a fix, if you have one.
