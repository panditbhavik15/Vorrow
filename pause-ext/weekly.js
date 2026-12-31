(function (root) {
  'use strict';

  var I18N = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./i18n.js')
    : (root && root.VorrowI18n);

  function tr(key, vars, language) {
    if (I18N && typeof I18N.t === 'function') return I18N.t(key, vars, language);
    return key;
  }

  function langCode(language) {
    if (I18N && typeof I18N.normalizeLanguage === 'function') return I18N.normalizeLanguage(language);
    return 'en';
  }

  var WEEKLY_KEY = 'pause_weekly_v1';
  var SCHEMA_VERSION = 1;
  var MAX_WEEKS = 52;
  var COMMITMENT_MAX_CHARS = 280;
  var FOLLOW_UP_NOTE_MAX_CHARS = 140;
  var PAST_COMMITMENTS_LIMIT = 5;
  var FOLLOW_UP_LABELS = {
    yes: 'Yes',
    partially: 'Partially',
    no: 'No',
    skipped: 'Skipped'
  };

  // Week start is fixed to Monday (local time) in this slice.
  // Making the week start day configurable is a future setting.
  var WEEKDAY_DAY_MONTH_FMT = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
  var SHORT_DATE_FMT = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  function formatWeekdayDayMonth(date, language) {
    if (langCode(language) === 'hi') {
      return tr('weekday.' + date.getDay(), null, 'hi') + ' ' +
        date.getDate() + ' ' + tr('month.' + date.getMonth(), null, 'hi');
    }
    var parts = WEEKDAY_DAY_MONTH_FMT.formatToParts(date);
    var map = {};
    for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
    return map.weekday + ' ' + map.day + ' ' + map.month;
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function toLocalDate(input) {
    if (input instanceof Date) {
      return isNaN(input.getTime()) ? null : new Date(input.getFullYear(), input.getMonth(), input.getDate());
    }
    if (typeof input === 'number' && isFinite(input)) {
      var fromNum = new Date(input);
      return isNaN(fromNum.getTime()) ? null : new Date(fromNum.getFullYear(), fromNum.getMonth(), fromNum.getDate());
    }
    if (typeof input === 'string' && input.length > 0) {
      var parsed = parseYmdLocal(input);
      if (parsed) return parsed;
      var ms = Date.parse(input);
      if (!isNaN(ms)) {
        var fromStr = new Date(ms);
        return new Date(fromStr.getFullYear(), fromStr.getMonth(), fromStr.getDate());
      }
    }
    return null;
  }

  function parseYmdLocal(str) {
    if (typeof str !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!m) return null;
    var y = parseInt(m[1], 10);
    var mo = parseInt(m[2], 10);
    var d = parseInt(m[3], 10);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function formatYmdLocal(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  // Returns the local Monday ("YYYY-MM-DD") of the week containing `date`.
  // Uses local year/month/day arithmetic (never UTC) so DST spring-forward,
  // DST fall-back, and Dec 31 / Jan 1 year boundaries stay exact.
  function getWeekStart(date) {
    var d = toLocalDate(date);
    if (!d) return null;
    var day = d.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
    var diffFromMonday = (day + 6) % 7;
    var monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - diffFromMonday);
    return formatYmdLocal(monday);
  }

  function getWeekBoundsMs(weekStart) {
    var start = parseYmdLocal(weekStart);
    if (!start) return null;
    var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    return { startMs: start.getTime(), endMs: end.getTime(), startDate: start };
  }

  function formatWeekRange(weekStart, language) {
    var start = parseYmdLocal(weekStart);
    if (!start) return '';
    var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return formatWeekdayDayMonth(start, language) + ' \u2013 ' + formatWeekdayDayMonth(end, language);
  }

  function formatWeekOf(weekStart, language) {
    var start = parseYmdLocal(weekStart);
    if (!start) return '';
    return formatWeekdayDayMonth(start, language);
  }

  function formatShortDate(dateOrIso, language) {
    var d = toLocalDate(dateOrIso);
    if (!d) return '';
    if (langCode(language) === 'hi') {
      return d.getDate() + ' ' + tr('month.' + d.getMonth(), null, 'hi') + ' ' + d.getFullYear();
    }
    return SHORT_DATE_FMT.format(d);
  }

  // Read-only adapters for pause_log_v1 entries.
  // Supports the repo's actual schema (ts, host, thought, changed, note)
  // while tolerating optional spec field names (createdAt, platform,
  // firstThought, viewChanged, changeNote, reasons/tags, id).
  function getEntryTimestamp(entry) {
    if (!isPlainObject(entry)) return null;
    if (typeof entry.ts === 'number' && isFinite(entry.ts)) return entry.ts;
    if (typeof entry.createdAt === 'number' && isFinite(entry.createdAt)) return entry.createdAt;
    if (typeof entry.createdAt === 'string' && entry.createdAt.length > 0) {
      var ms = Date.parse(entry.createdAt);
      if (!isNaN(ms)) return ms;
    }
    return null;
  }

  function getEntryReasons(entry) {
    if (!isPlainObject(entry)) return [];
    var raw = Array.isArray(entry.reasons) ? entry.reasons : (Array.isArray(entry.reasonTags) ? entry.reasonTags : (Array.isArray(entry.tags) ? entry.tags : null));
    if (!raw) return [];
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      if (typeof raw[i] === 'string') {
        var t = raw[i].trim();
        if (t) out.push(t);
      }
    }
    return out;
  }

  function getEntryViewChanged(entry) {
    if (!isPlainObject(entry)) return 'unreviewed';
    if (entry.viewChanged === 'changed' || entry.changed === true) return 'changed';
    if (entry.viewChanged === 'not_changed' || entry.changed === false) return 'not_changed';
    return 'unreviewed';
  }

  function getEntryPlatform(entry) {
    if (!isPlainObject(entry)) return '';
    if (typeof entry.platform === 'string' && entry.platform.trim()) return entry.platform.trim();
    if (typeof entry.host === 'string' && entry.host.trim()) return entry.host.trim();
    return '';
  }

  function getEntryThought(entry) {
    if (!isPlainObject(entry)) return '';
    if (entry.thought != null) return String(entry.thought);
    if (entry.firstThought != null) return String(entry.firstThought);
    return '';
  }

  function getEntryChangeNote(entry) {
    if (!isPlainObject(entry)) return '';
    if (entry.note != null) return String(entry.note);
    if (entry.changeNote != null) return String(entry.changeNote);
    return '';
  }

  function getEntryId(entry) {
    if (!isPlainObject(entry)) return null;
    if (entry.id != null && String(entry.id).trim() !== '') return String(entry.id);
    var ts = getEntryTimestamp(entry);
    return ts !== null ? String(ts) : null;
  }

  function filterEntriesInWeek(entries, weekStart) {
    if (!Array.isArray(entries) || !entries.length) return [];
    var bounds = getWeekBoundsMs(weekStart);
    if (!bounds) return [];
    var startMs = bounds.startMs;
    var endMs = bounds.endMs;
    var out = [];
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var ts = getEntryTimestamp(e);
      if (ts !== null && ts >= startMs && ts < endMs) {
        out.push(e);
      }
    }
    return out;
  }

  function pickBetterEntry(current, candidate) {
    if (!current) return candidate;
    var cTs = candidate.ts;
    var bTs = current.ts;
    if (cTs > bTs) return candidate;
    if (cTs < bTs) return current;
    if (candidate.noteLen > current.noteLen) return candidate;
    return current;
  }

  // Deterministic highlighted-entry heuristic for a week's entries:
  //   1. viewChanged === "changed" with >= 1 reason tag (most recent, tie: longest changeNote)
  //   2. >= 2 reason tags (most recent, tie: longest changeNote)
  //   3. === 1 reason tag (most recent, tie: longest changeNote)
  //   4. Most recent entry overall (tie: longest changeNote)
  //   5. Null when there are no candidate entries.
  // Malformed entries (missing timestamp) are treated as oldest (-Infinity).
  // Does not mutate the input array or any entry object.
  function pickHighlight(entries, weekStart) {
    if (!Array.isArray(entries) || !entries.length) return null;
    var pool;
    if (weekStart != null) {
      var bounds = getWeekBoundsMs(weekStart);
      if (!bounds) return null;
      pool = [];
      for (var i = 0; i < entries.length; i++) {
        var item = entries[i];
        if (!isPlainObject(item)) continue;
        var t = getEntryTimestamp(item);
        if (t === null || (t >= bounds.startMs && t < bounds.endMs)) {
          pool.push(item);
        }
      }
    } else {
      pool = entries;
    }

    var bestTier1 = null;
    var bestTier2 = null;
    var bestTier3 = null;
    var bestTier4 = null;

    for (var j = 0; j < pool.length; j++) {
      var e = pool[j];
      if (!isPlainObject(e)) continue;
      var tsRaw = getEntryTimestamp(e);
      var ts = tsRaw === null ? -Infinity : tsRaw;
      var noteLen = getEntryChangeNote(e).length;
      var vc = getEntryViewChanged(e);
      var reasons = getEntryReasons(e);
      var candidate = { entry: e, ts: ts, noteLen: noteLen };

      if (vc === 'changed' && reasons.length >= 1) {
        bestTier1 = pickBetterEntry(bestTier1, candidate);
      } else if (reasons.length >= 2) {
        bestTier2 = pickBetterEntry(bestTier2, candidate);
      } else if (reasons.length === 1) {
        bestTier3 = pickBetterEntry(bestTier3, candidate);
      }
      bestTier4 = pickBetterEntry(bestTier4, candidate);
    }

    var winner = bestTier1 || bestTier2 || bestTier3 || bestTier4;
    return winner ? winner.entry : null;
  }

  function computeLocalStreak(entries, now) {
    var list = Array.isArray(entries) ? entries : [];
    var days = {};
    for (var i = 0; i < list.length; i++) {
      var ts = getEntryTimestamp(list[i]);
      if (ts === null) continue;
      var d = new Date(ts);
      if (!isNaN(d.getTime())) days[formatYmdLocal(d)] = true;
    }
    var ref = toLocalDate(now);
    if (!ref) return 0;
    var end = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
    if (!days[formatYmdLocal(end)]) {
      end.setDate(end.getDate() - 1);
      if (!days[formatYmdLocal(end)]) return 0;
    }
    var streak = 0;
    while (days[formatYmdLocal(end)]) {
      streak++;
      end.setDate(end.getDate() - 1);
    }
    return streak;
  }

  // Single-pass stats scoped strictly to `weekStart`.
  // Pass `streakOverride` (e.g. from popup.js's computeInsights) to reuse the
  // existing streak computation without duplicating work.
  function computeWeekStats(entries, weekStart, now, streakOverride) {
    var total = 0;
    var reflected = 0;
    var dismissed = 0;
    var changed = 0;
    var reasonCounts = {};
    var platformCounts = {};
    var bounds = getWeekBoundsMs(weekStart);

    if (bounds && Array.isArray(entries) && entries.length > 0) {
      var startMs = bounds.startMs;
      var endMs = bounds.endMs;
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var ts = getEntryTimestamp(e);
        if (ts === null || ts < startMs || ts >= endMs) continue;
        total++;
        var vc = getEntryViewChanged(e);
        if (vc === 'changed') {
          reflected++;
          changed++;
        } else if (vc === 'not_changed') {
          reflected++;
        } else {
          dismissed++;
        }
        var reasons = getEntryReasons(e);
        for (var r = 0; r < reasons.length; r++) {
          var tag = reasons[r];
          reasonCounts[tag] = (reasonCounts[tag] || 0) + 1;
        }
        var plat = getEntryPlatform(e);
        if (plat) {
          platformCounts[plat] = (platformCounts[plat] || 0) + 1;
        }
      }
    }

    var changeRate = reflected > 0 ? Math.round((changed / reflected) * 100) : 0;
    var currentStreak = (typeof streakOverride === 'number' && isFinite(streakOverride))
      ? streakOverride
      : computeLocalStreak(entries, now);

    return {
      total: total,
      reflected: reflected,
      dismissed: dismissed,
      changeRate: changeRate,
      reasonCounts: reasonCounts,
      platformCounts: platformCounts,
      currentStreak: currentStreak
    };
  }

  function getTopReason(reasonCounts) {
    if (!isPlainObject(reasonCounts)) return null;
    var keys = Object.keys(reasonCounts);
    if (!keys.length) return null;
    var bestTag = null;
    var bestCount = -1;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var c = reasonCounts[k];
      if (typeof c !== 'number' || !isFinite(c) || c <= 0) continue;
      if (c > bestCount || (c === bestCount && (bestTag === null || k < bestTag))) {
        bestTag = k;
        bestCount = c;
      }
    }
    return bestTag === null ? null : { tag: bestTag, count: bestCount };
  }

  function validateFollowUpAnswer(answer) {
    return typeof answer === 'string' &&
      (answer === 'yes' || answer === 'partially' || answer === 'no' || answer === 'skipped');
  }

  function normalizeFollowUpNote(note) {
    if (typeof note !== 'string') return null;
    var trimmed = note.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  function normalizeFollowUp(raw) {
    if (!isPlainObject(raw)) return null;
    if (!validateFollowUpAnswer(raw.answer)) return null;
    return {
      answer: raw.answer,
      answeredAt: typeof raw.answeredAt === 'string' ? raw.answeredAt : null,
      note: normalizeFollowUpNote(raw.note)
    };
  }

  function formatFollowUpAnswer(followUp, language) {
    if (!isPlainObject(followUp) || !validateFollowUpAnswer(followUp.answer)) return '\u2014';
    if (langCode(language) === 'hi' && I18N) return tr('weekly.' + followUp.answer, null, 'hi');
    return FOLLOW_UP_LABELS[followUp.answer];
  }

  // Follow-up eligibility decision tree:
  //   1. `weeks` not an array or `currentWeekStart` not valid YYYY-MM-DD -> null.
  //   2. Filter candidates: plain object, valid `weekStart` strictly before
  //      `currentWeekStart`, non-empty trimmed `commitment`, and `followUp`
  //      missing or null (entries with a valid `followUp` object are excluded).
  //   3. Return the single most recent candidate (largest `weekStart`) without
  //      mutating input; older unanswered weeks are never retroactively asked.
  function findFollowUpTarget(weeks, currentWeekStart) {
    if (!Array.isArray(weeks) || !weeks.length) return null;
    if (typeof currentWeekStart !== 'string' || !parseYmdLocal(currentWeekStart)) return null;
    var best = null;
    for (var i = 0; i < weeks.length; i++) {
      var w = weeks[i];
      if (!isPlainObject(w)) continue;
      if (typeof w.weekStart !== 'string' || !parseYmdLocal(w.weekStart)) continue;
      if (w.weekStart >= currentWeekStart) continue;
      if (typeof w.commitment !== 'string' || w.commitment.trim().length === 0) continue;
      if (w.followUp !== null && w.followUp !== undefined) continue;
      if (!best || w.weekStart > best.weekStart) {
        best = w;
      }
    }
    return best;
  }

  function isFollowUpEligible(weeklyState, currentWeekStart) {
    if (!isPlainObject(weeklyState) || !Array.isArray(weeklyState.weeks)) return false;
    return findFollowUpTarget(weeklyState.weeks, currentWeekStart) !== null;
  }

  // Pure: returns a new array with `followUp` set on the entry matching
  // `weekStart`. Returns `weeks` unchanged if `answer` is invalid or `weekStart`
  // is not found. Does not mutate input arrays or entries.
  function recordFollowUp(weeks, weekStart, answer, note, now) {
    if (!Array.isArray(weeks)) return weeks;
    if (!validateFollowUpAnswer(answer)) return weeks;
    if (typeof weekStart !== 'string' || !weekStart) return weeks;
    var foundIndex = weeks.findIndex(function (w) {
      return isPlainObject(w) && w.weekStart === weekStart;
    });
    if (foundIndex === -1) return weeks;
    var followUp = {
      answer: answer,
      answeredAt: toIso(now),
      note: normalizeFollowUpNote(note)
    };
    var out = weeks.slice();
    out[foundIndex] = Object.assign({}, weeks[foundIndex], { followUp: followUp });
    return out;
  }

  function normalizeWeekRecord(rec) {
    if (!isPlainObject(rec) || typeof rec.weekStart !== 'string' || !parseYmdLocal(rec.weekStart)) {
      return null;
    }
    var snap = isPlainObject(rec.weekStatsSnapshot) ? rec.weekStatsSnapshot : {};
    return {
      weekStart: rec.weekStart,
      generatedAt: typeof rec.generatedAt === 'string' ? rec.generatedAt : null,
      viewedAt: typeof rec.viewedAt === 'string' ? rec.viewedAt : null,
      skippedAt: typeof rec.skippedAt === 'string' ? rec.skippedAt : null,
      commitment: typeof rec.commitment === 'string' ? rec.commitment : null,
      committedAt: typeof rec.committedAt === 'string' ? rec.committedAt : null,
      followUp: normalizeFollowUp(rec.followUp),
      weekStatsSnapshot: {
        total: typeof snap.total === 'number' && isFinite(snap.total) ? snap.total : 0,
        reflected: typeof snap.reflected === 'number' && isFinite(snap.reflected) ? snap.reflected : 0,
        dismissed: typeof snap.dismissed === 'number' && isFinite(snap.dismissed) ? snap.dismissed : 0,
        changeRate: typeof snap.changeRate === 'number' && isFinite(snap.changeRate) ? snap.changeRate : 0,
        reasonCounts: isPlainObject(snap.reasonCounts) ? Object.assign({}, snap.reasonCounts) : {},
        platformCounts: isPlainObject(snap.platformCounts) ? Object.assign({}, snap.platformCounts) : {},
        currentStreak: typeof snap.currentStreak === 'number' && isFinite(snap.currentStreak) ? snap.currentStreak : 0
      },
      highlightedEntryId: typeof rec.highlightedEntryId === 'string' ? rec.highlightedEntryId : null
    };
  }

  function normalizeWeeklyState(raw) {
    var out = { schemaVersion: SCHEMA_VERSION, weeks: [] };
    if (!isPlainObject(raw) || !Array.isArray(raw.weeks)) return out;
    var seen = {};
    var normalized = [];
    for (var i = 0; i < raw.weeks.length; i++) {
      var rec = normalizeWeekRecord(raw.weeks[i]);
      if (!rec || seen[rec.weekStart]) continue;
      seen[rec.weekStart] = true;
      normalized.push(rec);
    }
    normalized.sort(compareWeeksDesc);
    out.weeks = normalized;
    return out;
  }

  function compareWeeksDesc(a, b) {
    if (a.weekStart > b.weekStart) return -1;
    if (a.weekStart < b.weekStart) return 1;
    return 0;
  }

  function findWeekEntry(weeklyState, weekStart) {
    if (!isPlainObject(weeklyState) || !Array.isArray(weeklyState.weeks) || !weekStart) return null;
    return weeklyState.weeks.find(function (w) {
      return w && w.weekStart === weekStart;
    }) || null;
  }

  function hasEntryInWeek(entries, weekStart) {
    var bounds = getWeekBoundsMs(weekStart);
    if (!bounds || !Array.isArray(entries) || !entries.length) return false;
    var startMs = bounds.startMs;
    var endMs = bounds.endMs;
    for (var i = 0; i < entries.length; i++) {
      var ts = getEntryTimestamp(entries[i]);
      if (ts !== null && ts >= startMs && ts < endMs) return true;
    }
    return false;
  }

  // Eligibility decision tree:
  //   1. Invalid `now` -> false.
  //   2. No entry in `entries` within the current local week -> false
  //      (empty week never triggers a ritual).
  //   3. Existing week record for today's weekStart with `skippedAt` OR
  //      `committedAt` set -> false.
  //   4. Otherwise (new week, empty weeks, or viewed-only record) -> true.
  function isRitualEligible(weeklyState, entries, now) {
    var weekStart = getWeekStart(now);
    if (!weekStart) return false;
    if (!hasEntryInWeek(entries, weekStart)) return false;
    var existing = findWeekEntry(weeklyState, weekStart);
    if (existing && (existing.skippedAt || existing.committedAt)) return false;
    return true;
  }

  function toIso(now) {
    if (now instanceof Date && !isNaN(now.getTime())) return now.toISOString();
    if (typeof now === 'number' && isFinite(now)) return new Date(now).toISOString();
    if (typeof now === 'string' && !isNaN(Date.parse(now))) return new Date(Date.parse(now)).toISOString();
    return null;
  }

  function buildWeekEntry(existing, weekStart, entries, now, streakOverride) {
    var base = normalizeWeekRecord(existing);
    var nowIso = toIso(now);
    var highlight = pickHighlight(filterEntriesInWeek(entries, weekStart), weekStart);
    var stats = computeWeekStats(entries, weekStart, now, streakOverride);
    return {
      weekStart: weekStart,
      generatedAt: (base && base.generatedAt) ? base.generatedAt : nowIso,
      viewedAt: base ? base.viewedAt : null,
      skippedAt: base ? base.skippedAt : null,
      commitment: base ? base.commitment : null,
      committedAt: base ? base.committedAt : null,
      followUp: base ? base.followUp : null,
      weekStatsSnapshot: stats,
      highlightedEntryId: highlight ? getEntryId(highlight) : null
    };
  }

  // Pure: returns a new weeks array sorted newest-first without mutating inputs.
  // Updating an existing weekStart preserves an already-saved commitment unless
  // `newWeek.commitment` explicitly provides a non-empty string.
  function appendOrUpdateWeek(weeks, newWeek) {
    var incoming = normalizeWeekRecord(newWeek);
    var list = Array.isArray(weeks) ? weeks : [];
    var out = [];
    var found = false;

    for (var i = 0; i < list.length; i++) {
      var cur = normalizeWeekRecord(list[i]);
      if (!cur) continue;
      if (incoming && cur.weekStart === incoming.weekStart) {
        var keepCommitment = (cur.commitment != null && cur.commitment !== '') &&
          !(incoming.commitment != null && incoming.commitment !== '');
        out.push({
          weekStart: incoming.weekStart,
          generatedAt: cur.generatedAt || incoming.generatedAt,
          viewedAt: incoming.viewedAt || cur.viewedAt,
          skippedAt: incoming.skippedAt || cur.skippedAt,
          commitment: keepCommitment ? cur.commitment : incoming.commitment,
          committedAt: keepCommitment ? cur.committedAt : (incoming.committedAt || cur.committedAt),
          followUp: incoming.followUp !== null ? incoming.followUp : cur.followUp,
          weekStatsSnapshot: incoming.weekStatsSnapshot,
          highlightedEntryId: incoming.highlightedEntryId !== null ? incoming.highlightedEntryId : cur.highlightedEntryId
        });
        found = true;
      } else {
        out.push(cur);
      }
    }

    if (incoming && !found) {
      out.unshift(incoming);
    }

    out.sort(compareWeeksDesc);
    return out;
  }

  // Pure: caps `weeks` at `max` entries (default MAX_WEEKS = 52), dropping oldest.
  function truncateWeeks(weeks, max) {
    var cap = (typeof max === 'number' && isFinite(max) && max >= 0) ? Math.floor(max) : MAX_WEEKS;
    if (!Array.isArray(weeks) || !weeks.length || cap === 0) return [];
    var copy = weeks.slice();
    copy.sort(function (a, b) {
      var wsA = (a && typeof a.weekStart === 'string') ? a.weekStart : '';
      var wsB = (b && typeof b.weekStart === 'string') ? b.weekStart : '';
      if (wsA > wsB) return -1;
      if (wsA < wsB) return 1;
      return 0;
    });
    return copy.slice(0, cap);
  }

  function getPastCommittedWeeks(weeklyState, limit) {
    var cap = (typeof limit === 'number' && isFinite(limit) && limit >= 0) ? Math.floor(limit) : PAST_COMMITMENTS_LIMIT;
    var state = normalizeWeeklyState(weeklyState);
    var out = [];
    for (var i = 0; i < state.weeks.length && out.length < cap; i++) {
      var w = state.weeks[i];
      if (w.committedAt && w.commitment && w.commitment.trim().length > 0) {
        out.push(w);
      }
    }
    return out;
  }

  // Pure single-entry memoization helper: replaces the cached entry whenever
  // `keyFn` returns a different key (cap = 1, never grows unbounded).
  function memoizeBy(fn, keyFn) {
    var hasCache = false;
    var lastKey = null;
    var lastValue = undefined;
    return function () {
      var key = keyFn.apply(null, arguments);
      if (hasCache && key === lastKey) {
        return lastValue;
      }
      var nextValue = fn.apply(null, arguments);
      lastKey = key;
      lastValue = nextValue;
      hasCache = true;
      return nextValue;
    };
  }

  // Pure aggregate of follow-up answers across committed weeks.
  // - Weeks without a non-empty `commitment` are ignored completely.
  // - `rate` is the raw ratio `yes / answered` in [0, 1], or null if
  //   `answered === 0`. `partially` is excluded from numerator (reported
  //   separately) and `skipped` is excluded from both numerator and denominator.
  // - Malformed/unknown `followUp.answer` values are ignored without throwing.
  // - `recentAnswers` is newest-first by `weekStart`, capped at 5, and
  //   includes skipped answers.
  // Not memoized because `weeks` is capped at 52 entries (negligible cost).
  function computeFollowThrough(weeks) {
    var result = {
      answered: 0,
      skipped: 0,
      pending: 0,
      yes: 0,
      partially: 0,
      no: 0,
      rate: null,
      lastAnswered: null,
      recentAnswers: []
    };
    if (!Array.isArray(weeks) || !weeks.length) return result;
    var answeredList = [];
    for (var i = 0; i < weeks.length; i++) {
      var w = weeks[i];
      if (!isPlainObject(w)) continue;
      if (typeof w.weekStart !== 'string' || !parseYmdLocal(w.weekStart)) continue;
      if (typeof w.commitment !== 'string' || w.commitment.trim().length === 0) continue;

      if (w.followUp === null || w.followUp === undefined) {
        result.pending++;
        continue;
      }
      if (!isPlainObject(w.followUp) || !validateFollowUpAnswer(w.followUp.answer)) {
        continue;
      }
      var ans = w.followUp.answer;
      var note = normalizeFollowUpNote(w.followUp.note);
      if (ans === 'yes') {
        result.yes++;
        result.answered++;
      } else if (ans === 'partially') {
        result.partially++;
        result.answered++;
      } else if (ans === 'no') {
        result.no++;
        result.answered++;
      } else if (ans === 'skipped') {
        result.skipped++;
      }
      answeredList.push({
        weekStart: w.weekStart,
        answer: ans,
        note: note
      });
    }
    answeredList.sort(compareWeeksDesc);
    result.rate = result.answered > 0 ? (result.yes / result.answered) : null;
    result.lastAnswered = answeredList.length > 0 ? answeredList[0] : null;
    result.recentAnswers = answeredList.slice(0, PAST_COMMITMENTS_LIMIT);
    return result;
  }

  var api = {
    WEEKLY_KEY: WEEKLY_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    MAX_WEEKS: MAX_WEEKS,
    COMMITMENT_MAX_CHARS: COMMITMENT_MAX_CHARS,
    FOLLOW_UP_NOTE_MAX_CHARS: FOLLOW_UP_NOTE_MAX_CHARS,
    PAST_COMMITMENTS_LIMIT: PAST_COMMITMENTS_LIMIT,
    memoizeBy: memoizeBy,
    computeFollowThrough: computeFollowThrough,
    getWeekStart: getWeekStart,
    formatWeekRange: formatWeekRange,
    formatWeekOf: formatWeekOf,
    formatShortDate: formatShortDate,
    validateFollowUpAnswer: validateFollowUpAnswer,
    formatFollowUpAnswer: formatFollowUpAnswer,
    findFollowUpTarget: findFollowUpTarget,
    isFollowUpEligible: isFollowUpEligible,
    recordFollowUp: recordFollowUp,
    getEntryTimestamp: getEntryTimestamp,
    getEntryReasons: getEntryReasons,
    getEntryViewChanged: getEntryViewChanged,
    getEntryPlatform: getEntryPlatform,
    getEntryThought: getEntryThought,
    getEntryChangeNote: getEntryChangeNote,
    getEntryId: getEntryId,
    filterEntriesInWeek: filterEntriesInWeek,
    pickHighlight: pickHighlight,
    computeWeekStats: computeWeekStats,
    getTopReason: getTopReason,
    normalizeWeeklyState: normalizeWeeklyState,
    findWeekEntry: findWeekEntry,
    isRitualEligible: isRitualEligible,
    buildWeekEntry: buildWeekEntry,
    appendOrUpdateWeek: appendOrUpdateWeek,
    truncateWeeks: truncateWeeks,
    getPastCommittedWeeks: getPastCommittedWeeks
  };

  Object.freeze(api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.VorrowWeekly = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
