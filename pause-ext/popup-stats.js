// Pure stats helpers for the Pause popup.
// No DOM access, no chrome.* calls, no Date.now() inside.
// Works in the popup and outside it: require('./popup-stats.js') in Node, or
// paste this file in a console and use VorrowStats with a fixture array.
//
// Example fixture:
//   const now = new Date('2026-12-21T12:00:00');
//   const entries = [
//     { schemaVersion: 2, platform: 'chatgpt', createdAt: '2026-12-21T09:00:00',
//       firstThought: 'My guess', gateSkipped: false, viewChanged: 'changed',
//       changeReasons: ['new_evidence', 'bogus'] },
//     { ts: 1797000000000, host: 'claude.ai', prompt: 'p', thought: 'v1 thought' }
//   ];
//   VorrowStats.computeStats(entries, now);
//   VorrowStats.groupRecent(entries, 5);
(function (root) {
  'use strict';

  var REASON_TAGS = [
    { id: 'new_evidence', label: 'New evidence' },
    { id: 'better_framing', label: 'Better framing' },
    { id: 'ai_error', label: 'AI error / hallucination' },
    { id: 'clarified_question', label: 'Clarified my question' },
    { id: 'other', label: 'Other' }
  ];
  var REASON_IDS = ['new_evidence', 'better_framing', 'ai_error', 'clarified_question', 'other'];
  var VIEW_VALUES = ['changed', 'not_changed', 'unsure', 'dismissed'];
  var ACTIVITY_DAYS = 14;
  var DAY_MS = 86400000;

  function isObj(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function isValidReason(id) {
    return typeof id === 'string' && REASON_IDS.indexOf(id) !== -1;
  }

  function isValidView(v) {
    return typeof v === 'string' && VIEW_VALUES.indexOf(v) !== -1;
  }

  function normalizeReasons(list) {
    var out = [];
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length; i++) {
      var id = list[i];
      if (isValidReason(id) && out.indexOf(id) === -1) out.push(id);
    }
    return out;
  }

  function reasonLabel(id) {
    for (var i = 0; i < REASON_TAGS.length; i++) {
      if (REASON_TAGS[i].id === id) return REASON_TAGS[i].label;
    }
    return String(id == null ? '' : id);
  }

  function parseTime(value) {
    if (typeof value === 'string' && value) {
      var t = Date.parse(value);
      if (isFinite(t)) return t;
    }
    if (typeof value === 'number' && isFinite(value)) return value;
    return null;
  }

  // Canonical v2 shape. v1 entries get safe defaults. The input is never changed.
  function normalizeEntry(raw) {
    var e = isObj(raw) ? raw : {};
    var createdMs = parseTime(e.createdAt);
    if (createdMs === null) createdMs = parseTime(e.ts);
    var createdAt = (typeof e.createdAt === 'string' && e.createdAt && isFinite(Date.parse(e.createdAt)))
      ? e.createdAt
      : (createdMs !== null ? new Date(createdMs).toISOString() : null);

    var firstThought = (typeof e.firstThought === 'string')
      ? e.firstThought
      : ((typeof e.thought === 'string') ? e.thought : '');
    var platform = (typeof e.platform === 'string' && e.platform)
      ? e.platform
      : ((typeof e.host === 'string') ? e.host : '');

    return {
      schemaVersion: e.schemaVersion === 2 ? 2 : 1,
      id: String(e.id || (createdMs !== null ? 'legacy-' + createdMs : '')),
      platform: platform,
      host: String(e.host == null ? '' : e.host),
      createdAt: createdAt,
      firstThought: firstThought,
      changeMind: (typeof e.changeMind === 'string' && e.changeMind.trim() !== '') ? e.changeMind : null,
      gateSkipped: e.gateSkipped === true,
      viewChanged: isValidView(e.viewChanged) ? e.viewChanged : null,
      changeReasons: normalizeReasons(e.changeReasons),
      changeNote: (typeof e.changeNote === 'string' && e.changeNote !== '') ? e.changeNote : null,
      checkedAt: (typeof e.checkedAt === 'string' && e.checkedAt) ? e.checkedAt : null,
      pauseMs: (typeof e.pauseMs === 'number' && isFinite(e.pauseMs)) ? e.pauseMs : null
    };
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  // Local calendar day of a timestamp, YYYY-MM-DD.
  function dayKeyFromTime(ms) {
    var d = new Date(ms);
    if (isNaN(d.getTime())) return null;
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function dayKeyFromDate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  // Compare local calendar days as integer ordinals. Uses UTC math on the
  // calendar parts, so daylight saving changes cannot add or drop a day.
  function dayOrdinal(key) {
    var parts = String(key).split('-');
    return Math.round(Date.UTC(
      parseInt(parts[0], 10),
      parseInt(parts[1], 10) - 1,
      parseInt(parts[2], 10)
    ) / DAY_MS);
  }

  function keyFromOrdinal(ord) {
    var d = new Date(ord * DAY_MS);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  // The last N local day keys, oldest first, ending on the local date of now.
  function lastNDayKeys(now, n) {
    var keys = [];
    var y = now.getFullYear();
    var m = now.getMonth();
    var d = now.getDate();
    for (var i = n - 1; i >= 0; i--) {
      keys.push(dayKeyFromDate(new Date(y, m, d - i)));
    }
    return keys;
  }

  function computeStats(entries, now) {
    var list = Array.isArray(entries) ? entries : [];
    var ref = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    if (typeof now === 'number' && isFinite(now)) ref = new Date(now);

    var windowKeys = lastNDayKeys(ref, ACTIVITY_DAYS);
    var dailyActivity = {};
    for (var w = 0; w < windowKeys.length; w++) {
      dailyActivity[windowKeys[w]] = 0;
    }

    var changed = 0;
    var daySet = {};
    var stats = {
      empty: list.length === 0,
      total: 0,
      reflected: 0,
      dismissed: 0,
      changeRate: 0,
      gateCompleted: 0,
      gateSkippedCount: 0,
      reasonCounts: {},
      platformCounts: {},
      dailyActivity: dailyActivity,
      currentStreak: 0,
      longestStreak: 0
    };

    for (var i = 0; i < list.length; i++) {
      var e = normalizeEntry(list[i]);
      stats.total++;

      if (e.viewChanged === 'changed') {
        changed++;
        stats.reflected++;
      } else if (e.viewChanged === 'not_changed' || e.viewChanged === 'unsure') {
        stats.reflected++;
      } else if (e.viewChanged === 'dismissed') {
        stats.dismissed++;
      }

      if (e.gateSkipped) stats.gateSkippedCount++;
      else if (e.firstThought.trim() !== '') stats.gateCompleted++;

      for (var r = 0; r < e.changeReasons.length; r++) {
        var tag = e.changeReasons[r];
        stats.reasonCounts[tag] = (stats.reasonCounts[tag] || 0) + 1;
      }

      var platform = e.platform || 'unknown';
      stats.platformCounts[platform] = (stats.platformCounts[platform] || 0) + 1;

      if (e.createdAt) {
        var t = Date.parse(e.createdAt);
        if (isFinite(t)) {
          var key = dayKeyFromTime(t);
          if (key) {
            daySet[key] = true;
            if (Object.prototype.hasOwnProperty.call(dailyActivity, key)) dailyActivity[key]++;
          }
        }
      }
    }

    stats.changeRate = stats.reflected > 0 ? changed / stats.reflected : 0;

    // Current streak: count back from today, or from yesterday when today has
    // no entry yet. A missing yesterday always stops the streak at 1.
    var todayKey = dayKeyFromDate(ref);
    var todayOrd = dayOrdinal(todayKey);
    var startOrd = null;
    if (daySet[todayKey]) startOrd = todayOrd;
    else if (daySet[keyFromOrdinal(todayOrd - 1)]) startOrd = todayOrd - 1;
    if (startOrd !== null) {
      var cur = 0;
      var o = startOrd;
      while (daySet[keyFromOrdinal(o)]) {
        cur++;
        o--;
      }
      stats.currentStreak = cur;
    }

    var ords = [];
    for (var k in daySet) {
      if (Object.prototype.hasOwnProperty.call(daySet, k)) ords.push(dayOrdinal(k));
    }
    ords.sort(function (a, b) { return a - b; });
    var best = 0;
    var run = 0;
    var prev = null;
    for (var j = 0; j < ords.length; j++) {
      if (prev !== null && ords[j] === prev + 1) run++;
      else run = 1;
      if (run > best) best = run;
      prev = ords[j];
    }
    stats.longestStreak = best;

    return stats;
  }

  // Most recent N entries by createdAt, newest first, in canonical shape.
  function groupRecent(entries, limit) {
    var list = Array.isArray(entries) ? entries : [];
    var n = (typeof limit === 'number' && isFinite(limit) && limit > 0) ? Math.floor(limit) : 5;
    if (!list.length) return [];
    var rows = [];
    for (var i = 0; i < list.length; i++) {
      var e = normalizeEntry(list[i]);
      var t = e.createdAt ? Date.parse(e.createdAt) : NaN;
      rows.push({ e: e, t: isFinite(t) ? t : -Infinity, i: i });
    }
    rows.sort(function (a, b) {
      if (a.t < b.t) return 1;
      if (a.t > b.t) return -1;
      return b.i - a.i;
    });
    return rows.slice(0, n).map(function (row) { return row.e; });
  }

  var api = {
    REASON_TAGS: REASON_TAGS,
    isValidReason: isValidReason,
    isValidView: isValidView,
    reasonLabel: reasonLabel,
    normalizeEntry: normalizeEntry,
    computeStats: computeStats,
    groupRecent: groupRecent
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.VorrowStats = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
