# Changelog

## [2.4.0] — 2026-12-21
### Added
- Thinking Insights popup view: four stat tiles (Total reflections, Change
  rate, Current streak, Longest streak), platform breakdown bars, reason tag
  counts, a 14-day activity strip and a gate completion line. All values come
  from `pause_log_v1` on open.
- Recent reflections: the last 5 entries in read-only form, with platform,
  one-line first thought, view status and reason tags. Old v1 entries get a
  small `v1` marker.
- `pause-ext/popup-stats.js`: pure helpers (`normalizeEntry`, `computeStats`,
  `groupRecent`). No DOM and no `chrome.*` calls.
### Changed
- The popup is read-only for the log. The old entry list, search, filters,
  export, backup, restore and clear are removed. Settings and the Thinking
  Coach panel stay.
- Empty log shows one short message and hides the tiles and strips.
### Unchanged
- Permissions stay ["storage"] only. No new network call, dependency or build
  step. Stored v1 and v2 entries are not rewritten.

## [2.3.0] — 2026-12-21
### Added
- Hypothesis gate: a two-step dialog before a prompt is sent. Step 1 asks
  "What's your first thought?" (required). Step 2 asks "What would change your
  mind?" with Back, Unlock send and Skip for now. Cancel and Escape close the
  gate without sending and keep the prompt text.
- Structured post-send check-in: shows the first thought, Changed / Not
  changed / Unsure, multi-select reason chips, an optional note, Save
  reflection and Dismiss.
- Shared pure helpers in `pause-ext/schema.js` (entry builder, reason tag
  validation, read-side normalization).
- Log entries now carry `schemaVersion: 2` with `id`, `platform`, `createdAt`,
  `firstThought`, `changeMind`, `gateSkipped`, `viewChanged`, `changeReasons`,
  `changeNote`, `checkedAt` and `pauseMs`. Old v1 entries stay as they are and
  still show in the popup.
### Changed
- Popup shows v2 entries with platform, first thought, view status and reason
  tags. The popup stays read-only.
- The post-send check-in no longer asks for confidence after the answer.
### Unchanged
- Permissions stay ["storage"] only. No network call is added. No new
  dependencies or build tools.

## [2.2.0] — 2026-12-18
### Added
- Offline coach: a "Chrome built-in AI" coach preset. It uses the Prompt API
  (`LanguageModel`) and sends nothing off the device. A status line shows when
  the model is unavailable, downloading or ready.
- Low-effort thought nudge in Deep and Reflect modes: placeholder thoughts
  ("idk", "test", fewer than 3 words) get a short prompt to write a real
  guess.
### Unchanged
- Permissions stay ["storage"] only. No network call is added.

## [2.1.0] — 2026-12-18
### Added
- Perplexity, DeepSeek and Grok support (content script matches only, no
  host permissions).
- Modular site adapters in `content.js`: each site has its own editor and
  send-button selectors, with a generic fallback.
### Changed
- Textarea injection uses the native value setter so React-based sites see
  the change.

## [1.0.5] — 2026-12-19
### Added
- study/FINAL_RUN.md rewritten as the single complete runbook (QA → smoke →
  study → verdict → close-out).
### Changed
- Final build; program ended.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.4] — 2026-12-19
### Added
- study/FINAL_RUN.md: single-page runbook to execute QA, smoke, study,
  verdict, and close-out in order.
### Changed
- Final build; program frozen.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.3] — 2026-12-19
### Added
- study/QA.md: 25-step manual QA + accessibility checklist.
### Changed
- Final close-out; program closed.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.2] — 2026-12-19
### Changed
- Final close-out: study verdict recorded, store pack refreshed, smoke.sh.
### Unchanged
- Local-only logging, ["storage"]-only permission, opt-in manual coach.

## [1.0.1] — 2026-12-19
### Hardened
- Coach: endpoint must be https or localhost; 30s request timeout; outgoing
  message truncated to 12,000 chars; static privacy note in the popup.
- Release: icons, PRIVACY.md, RELEASE.md, zip workflow, study pack.
### Unchanged
- Local-only logging, `storage`-only permission, no telemetry, no default
  network calls, opt-in manual coach.

## [1.0.0] — 2026-12-17
### Added
- First-thought panel on ChatGPT, Claude, Gemini; Enter + mouse-click
  interception; local log (`pause_log_v1`, max 500); after-check with
  confidence before/after; frequency modes (every/day/session); triage;
  thinking modes (quick/deep/reflect); focus mode; search + host/flag/mode
  filters; JSON + CSV export; Insights dashboard (streak, stats, mode table);
  backup/restore; opt-in Thinking Coach with provider presets.
### Privacy
- `storage` permission only; no account, server, analytics, or telemetry.
