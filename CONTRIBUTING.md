# Contributing to Vorrow

Thanks for your interest in Pause. This guide explains how to report issues, test changes and send pull requests.

## Report an issue

1. Check the existing issues first to avoid duplicates.
2. Open a new issue and describe the problem.
3. Include:
   - The site you used (ChatGPT, Claude, Perplexity , DeepSeek ,Grok or Gemini).
   - The Chrome version.
   - What you did.
   - What you expected to see.
   - What you saw instead.
   - Any red errors from the DevTools **Console** tab.

## Test changes locally

Pause uses plain JavaScript and CSS. There are no build tools and no npm packages.

1. Fork the repository and clone your fork.
2. Open your browser's extensions page (`chrome://extensions`, `edge://extensions`, or `brave://extensions`). For Firefox dev testing, see `README.md` (`about:debugging#/runtime/this-firefox` once `manifest.firefox.json` is added).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select `pause-ext`.
5. Open ChatGPT, Claude or Gemini and hard-refresh the tab with **Ctrl+Shift+R**.
6. Open DevTools (F12) and check the **Console**. You should see:
   `[Pause] ready (interception + logging + after-check)`
7. Test the panel, the Enter interception, the after-check and the popup.
8. After each edit, click the reload icon on the Pause card on your browser's extensions page (or **Reload** in `about:debugging#/runtime/this-firefox` on Firefox), then hard-refresh the site tab.

To check stored entries: DevTools → **Application** → **Storage** → **Extension storage** → click the `chrome-extension://` item → click `pause_log_v1`.

Before you finish, check that there are no red errors in the Console and that the extension reloads with no errors.

## Send a pull request

1. Create a branch for your change:
   `git checkout -b fix/short-description`
2. Keep the change small and focused on one thing.
3. Follow the existing code style: plain JavaScript, no build tools, no frameworks.
4. Do not add new Chrome permissions unless the change needs them.
5. Keep text from storage escaped before it is put in the page.
6. Describe what you changed and how you tested it in the pull request.

## Code style

- Plain JavaScript only. No TypeScript, bundlers or npm.
- Keep the existing element IDs, class names and storage key `pause_log_v1`.
- Do not log stored entry contents to the console.
- Keep each file short and easy to read.

## Code of conduct

By taking part, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
