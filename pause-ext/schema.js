// Pure helpers shared by the content script and the popup.
// No DOM access and no storage access here.
(function (root) {
  'use strict';

  var SCHEMA_VERSION = 2;

  var REASON_TAGS = [
    { id: 'new_evidence', label: 'New evidence' },
    { id: 'better_framing', label: 'Better framing' },
    { id: 'ai_error', label: 'AI error / hallucination' },
    { id: 'clarified_question', label: 'Clarified my question' },
    { id: 'other', label: 'Other' }
  ];

  var VIEW_CHANGED_VALUES = ['changed', 'not_changed', 'unsure', 'dismissed'];

  function isValidReasonTag(tag) {
    for (var i = 0; i < REASON_TAGS.length; i++) {
      if (REASON_TAGS[i].id === tag) return true;
    }
    return false;
  }

  function normalizeReasonTags(list) {
    var out = [];
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (isValidReasonTag(t) && out.indexOf(t) === -1) out.push(t);
    }
    return out;
  }

  function reasonLabel(tag) {
    for (var i = 0; i < REASON_TAGS.length; i++) {
      if (REASON_TAGS[i].id === tag) return REASON_TAGS[i].label;
    }
    return String(tag == null ? '' : tag);
  }

  function isValidViewChanged(v) {
    return VIEW_CHANGED_VALUES.indexOf(v) !== -1;
  }

  function changedAlias(viewChanged) {
    if (viewChanged === 'changed') return true;
    if (viewChanged === 'not_changed') return false;
    return null;
  }

  function isoFromTs(ts) {
    if (typeof ts !== 'number' || !isFinite(ts)) return null;
    var d = new Date(ts);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }

  function newId(now) {
    var ms = now instanceof Date ? now.getTime() : Date.now();
    return 'e_' + ms.toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  // Build a new v2 entry. The v1 fields (ts, prompt, thought, changed, note,
  // mode, confBefore, ...) are kept as compatibility aliases so the existing
  // popup features and exports keep working.
  function buildEntryV2(input) {
    var src = input || {};
    var now = src.now instanceof Date ? src.now : new Date();
    var firstThought = String(src.firstThought == null ? '' : src.firstThought).trim();
    var gateSkipped = !!src.gateSkipped;
    var changeMind = gateSkipped
      ? null
      : (String(src.changeMind == null ? '' : src.changeMind).trim() || null);
    var pauseMs = (typeof src.pauseMs === 'number' && isFinite(src.pauseMs) && src.pauseMs >= 0)
      ? Math.round(src.pauseMs)
      : null;
    return {
      schemaVersion: SCHEMA_VERSION,
      id: String(src.id || newId(now)),
      platform: String(src.platform || ''),
      host: String(src.host || ''),
      createdAt: now.toISOString(),
      firstThought: firstThought,
      changeMind: changeMind,
      gateSkipped: gateSkipped,
      viewChanged: null,
      changeReasons: [],
      changeNote: null,
      checkedAt: null,
      pauseMs: pauseMs,
      ts: now.getTime(),
      prompt: String(src.prompt || ''),
      thought: firstThought,
      changed: null,
      note: '',
      mode: String(src.mode || 'quick'),
      confBefore: (typeof src.confBefore === 'number') ? src.confBefore : null,
      confAfter: null,
      tried: src.tried == null ? null : String(src.tried),
      hypothesis: src.hypothesis == null ? null : String(src.hypothesis),
      reflectConfirmed: (typeof src.reflectConfirmed === 'boolean') ? src.reflectConfirmed : null
    };
  }

  // Patch for the post-send check-in. Reasons only count for "changed" and
  // "unsure". "dismissed" keeps no reasons and no note.
  function buildReflectionPatch(rawViewChanged, rawReasons, rawNote, now) {
    if (!isValidViewChanged(rawViewChanged)) return null;
    var when = now instanceof Date ? now : new Date();
    var vc = rawViewChanged;
    var reasons = (vc === 'changed' || vc === 'unsure') ? normalizeReasonTags(rawReasons) : [];
    var note = vc === 'dismissed'
      ? null
      : (String(rawNote == null ? '' : rawNote).trim() || null);
    return {
      viewChanged: vc,
      changeReasons: reasons,
      changeNote: note,
      checkedAt: when.toISOString(),
      changed: changedAlias(vc),
      note: note || ''
    };
  }

  // Read-side normalization for the popup. It returns a new object and never
  // changes the stored entry. Entries without schemaVersion are v1.
  function normalizeEntry(raw) {
    var e = (raw && typeof raw === 'object') ? raw : {};
    var ts = (typeof e.ts === 'number' && isFinite(e.ts)) ? e.ts : null;

    if (e.schemaVersion !== 2) {
      var v1View = (e.changed === true) ? 'changed' : (e.changed === false ? 'not_changed' : null);
      var v1Created = isoFromTs(ts);
      return {
        schemaVersion: 1,
        id: String(e.id || (ts !== null ? 'legacy-' + ts : 'legacy')),
        platform: String(e.platform || e.host || ''),
        host: String(e.host || ''),
        createdAt: v1Created || '',
        firstThought: String(e.thought == null ? '' : e.thought),
        changeMind: null,
        gateSkipped: false,
        viewChanged: v1View,
        changeReasons: [],
        changeNote: (e.note == null || e.note === '') ? null : String(e.note),
        checkedAt: null,
        pauseMs: null,
        ts: ts,
        prompt: String(e.prompt == null ? '' : e.prompt),
        thought: String(e.thought == null ? '' : e.thought),
        changed: (e.changed === true) ? true : (e.changed === false ? false : null),
        note: String(e.note == null ? '' : e.note),
        mode: String(e.mode || ''),
        tried: e.tried == null ? null : String(e.tried),
        hypothesis: e.hypothesis == null ? null : String(e.hypothesis),
        confBefore: typeof e.confBefore === 'number' ? e.confBefore : null,
        confAfter: typeof e.confAfter === 'number' ? e.confAfter : null,
        reflectConfirmed: typeof e.reflectConfirmed === 'boolean' ? e.reflectConfirmed : null
      };
    }

    var vc = isValidViewChanged(e.viewChanged) ? e.viewChanged : null;
    var createdAt = (typeof e.createdAt === 'string' && e.createdAt) ? e.createdAt : (isoFromTs(ts) || '');
    var createdAtTs = ts !== null ? ts : (createdAt ? new Date(createdAt).getTime() : null);
    if (typeof createdAtTs !== 'number' || !isFinite(createdAtTs)) createdAtTs = null;
    var firstThought = String(e.firstThought != null ? e.firstThought : (e.thought != null ? e.thought : ''));
    var note = (e.changeNote == null || e.changeNote === '') ? null : String(e.changeNote);
    return {
      schemaVersion: 2,
      id: String(e.id || (createdAtTs !== null ? 'e-' + createdAtTs : 'e')),
      platform: String(e.platform || e.host || ''),
      host: String(e.host || ''),
      createdAt: createdAt,
      firstThought: firstThought,
      changeMind: (e.changeMind == null || e.changeMind === '') ? null : String(e.changeMind),
      gateSkipped: !!e.gateSkipped,
      viewChanged: vc,
      changeReasons: normalizeReasonTags(e.changeReasons),
      changeNote: note,
      checkedAt: (typeof e.checkedAt === 'string' && e.checkedAt) ? e.checkedAt : null,
      pauseMs: (typeof e.pauseMs === 'number' && isFinite(e.pauseMs)) ? e.pauseMs : null,
      ts: createdAtTs,
      prompt: String(e.prompt == null ? '' : e.prompt),
      thought: firstThought,
      changed: changedAlias(vc),
      note: note || '',
      mode: String(e.mode || ''),
      tried: e.tried == null ? null : String(e.tried),
      hypothesis: e.hypothesis == null ? null : String(e.hypothesis),
      confBefore: typeof e.confBefore === 'number' ? e.confBefore : null,
      confAfter: typeof e.confAfter === 'number' ? e.confAfter : null,
      reflectConfirmed: typeof e.reflectConfirmed === 'boolean' ? e.reflectConfirmed : null
    };
  }

  root.VorrowSchema = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    REASON_TAGS: REASON_TAGS,
    VIEW_CHANGED_VALUES: VIEW_CHANGED_VALUES,
    isValidReasonTag: isValidReasonTag,
    normalizeReasonTags: normalizeReasonTags,
    reasonLabel: reasonLabel,
    isValidViewChanged: isValidViewChanged,
    buildEntryV2: buildEntryV2,
    buildReflectionPatch: buildReflectionPatch,
    normalizeEntry: normalizeEntry
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
