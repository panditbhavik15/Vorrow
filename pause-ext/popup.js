(function () {
  var VS = window.VorrowSchema;
  const STORE_KEY = 'pause_log_v1';
  const SETTINGS_KEY = 'pause_settings_v1';
  const DAY_GATE_KEY = 'pause_day_gate_v1';
  const SESSION_GATE_KEY = 'pause_session_gate_v1';
  const PROMPT_MAX = 140;
  const EMPTY_HTML = 'No entries yet.<br>Send a prompt with a thought to see it here.';
  const NO_MATCH_HTML = 'No entries match these filters.';

  let allLog = [];
  let filters = { search: '', host: '', flag: '', mode: '' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function truncate(s, n) {
    var str = String(s == null ? '' : s);
    if (str.length <= n) return str;
    return str.slice(0, n - 1).trimEnd() + '\u2026';
  }

  function relativeTime(ts) {
    var diff = Date.now() - ts;
    var s = Math.floor(diff / 1000);
    if (s < 60) return s + 's ago';
    var m = Math.floor(s / 60);
    if (m < 60) return m + 'm ago';
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago';
    var d = Math.floor(h / 24);
    if (d < 14) return d + 'd ago';
    return new Date(ts).toLocaleDateString();
  }

  function changedFlag(changed) {
    if (changed === true) return '<span class="pp-flag changed">view changed</span>';
    if (changed === false) return '<span class="pp-flag same">reviewed \u2014 same</span>';
    return '<span class="pp-flag unreviewed">not reviewed</span>';
  }

  function modeBadge(mode) {
    if (!mode) return '';
    return '<span class="pp-flag mode">' + esc(mode) + '</span>';
  }

  function renderConfidence(e) {
    var b = (typeof e.confBefore === 'number') ? e.confBefore : null;
    var a = (typeof e.confAfter === 'number') ? e.confAfter : null;
    if (b === null && a === null) return '';
    if (b !== null && a !== null) {
      return '<div class="pp-conf-inline"><b>Confidence:</b> ' + b + '/5 \u2192 ' + a + '/5</div>';
    }
    if (b !== null) {
      return '<div class="pp-conf-inline"><b>Confidence:</b> ' + b + '/5</div>';
    }
    return '<div class="pp-conf-inline"><b>Confidence after:</b> ' + a + '/5</div>';
  }

  function renderModeExtra(e) {
    var out = [];
    if (e.mode === 'deep') {
      if (e.tried) out.push('<div class="pp-thought"><b>Tried:</b> ' + esc(e.tried) + '</div>');
      if (e.hypothesis) out.push('<div class="pp-thought"><b>Hypothesis:</b> ' + esc(e.hypothesis) + '</div>');
    }
    if (e.mode === 'reflect' && e.reflectConfirmed === true) {
      out.push('<div class="pp-thought"><b>Confirmed:</b> tried thinking first</div>');
    }
    return out.join('');
  }

  function viewChangedLabel(v) {
    if (v === 'changed') return 'view changed';
    if (v === 'not_changed') return 'not changed';
    if (v === 'unsure') return 'unsure';
    if (v === 'dismissed') return 'dismissed';
    return 'not reviewed';
  }

  function viewChangedClass(v) {
    if (v === 'changed') return 'changed';
    if (v === 'not_changed') return 'same';
    return 'unreviewed';
  }

  function renderReasonTags(reasons) {
    if (!reasons || !reasons.length) return '';
    var tags = reasons.map(function (id) {
      return '<span class="pp-tag">' + esc(VS.reasonLabel(id)) + '</span>';
    });
    return '<div class="pp-tags">' + tags.join('') + '</div>';
  }

  function renderEntryV2(e) {
    var out = [];
    out.push('<div class="pp-entry">');
    out.push('  <div class="pp-meta">');
    out.push('    <span>' + esc(e.platform || e.host || '') + modeBadge(e.mode) + '</span>');
    out.push('    <span>' + (e.ts ? esc(relativeTime(e.ts)) : '') +
      '<span class="pp-flag ' + viewChangedClass(e.viewChanged) + '">' + viewChangedLabel(e.viewChanged) + '</span></span>');
    out.push('  </div>');
    out.push('  <div class="pp-thought"><b>First thought:</b> ' + esc(e.firstThought || '(empty)') + '</div>');
    if (e.changeMind) {
      out.push('  <div class="pp-thought"><b>Would change mind:</b> ' + esc(e.changeMind) + '</div>');
    } else if (e.gateSkipped) {
      out.push('  <div class="pp-thought"><b>Would change mind:</b> skipped</div>');
    }
    out.push(renderReasonTags(e.changeReasons));
    if (e.changeNote) {
      out.push('  <div class="pp-after"><b>Note:</b> ' + esc(e.changeNote) + '</div>');
    }
    out.push('</div>');
    return out.join('');
  }

  function renderEntry(e) {
    if (e.schemaVersion === 2) return renderEntryV2(e);
    var thoughtHtml = '<div class="pp-thought"><b>First thought:</b> ' + esc(e.thought) + '</div>';
    var modeExtraHtml = renderModeExtra(e);
    var confHtml = renderConfidence(e);
    var afterHtml = '';
    if (e.changed === false) {
      afterHtml = '<div class="pp-after"><b>After:</b> reviewed, view unchanged</div>';
    } else if (e.changed === true) {
      afterHtml = '<div class="pp-after"><b>After:</b> ' + (e.note ? esc(e.note) : '(view changed, no note)') + '</div>';
    }
    return [
      '<div class="pp-entry">',
      '  <div class="pp-meta">',
      '    <span>' + esc(e.host || '') + modeBadge(e.mode) + '</span>',
      '    <span>' + esc(relativeTime(e.ts)) + changedFlag(e.changed) + '</span>',
      '  </div>',
      '  <div class="pp-prompt">' + esc(truncate(e.prompt, PROMPT_MAX)) + '</div>',
      '  ' + thoughtHtml,
      '  ' + modeExtraHtml,
      '  ' + confHtml,
      '  ' + afterHtml,
      '</div>'
    ].join('');
  }

  function setButtonsEnabled(enabled) {
    var clear = document.getElementById('pp-clear');
    var exp = document.getElementById('pp-export');
    var csv = document.getElementById('pp-export-csv');
    if (clear) clear.disabled = !enabled;
    if (exp) exp.disabled = !enabled;
    if (csv) csv.disabled = !enabled;
  }

  function matchesFilters(e) {
    if (filters.host && (e.host || '') !== filters.host) return false;
    if (filters.mode && (e.mode || '') !== filters.mode) return false;
    if (filters.flag === 'changed' && e.changed !== true) return false;
    if (filters.flag === 'same' && e.changed !== false) return false;
    if (filters.flag === 'unreviewed' && e.changed !== null && e.changed !== undefined) return false;
    if (filters.search) {
      var hay = [e.prompt, e.thought, e.note, e.tried, e.hypothesis, e.changeMind].join(' ').toLowerCase();
      if (hay.indexOf(filters.search.toLowerCase()) === -1) return false;
    }
    return true;
  }

  function rebuildHostOptions() {
    var sel = document.getElementById('pp-host-filter');
    if (!sel) return;
    var current = sel.value;
    var hosts = [];
    for (var i = 0; i < allLog.length; i++) {
      var h = allLog[i].host || '';
      if (h && hosts.indexOf(h) === -1) hosts.push(h);
    }
    hosts.sort();
    var html = '<option value="">All hosts</option>';
    for (var j = 0; j < hosts.length; j++) {
      html += '<option value="' + esc(hosts[j]) + '">' + esc(hosts[j]) + '</option>';
    }
    sel.innerHTML = html;
    if (hosts.indexOf(current) !== -1) sel.value = current;
    else sel.value = '';
    filters.host = sel.value;
  }

  function renderList() {
    var list = document.getElementById('pp-list');
    var count = document.getElementById('pp-count');
    var total = allLog.length;
    if (!total) {
      count.textContent = '';
      list.innerHTML = '<div class="pp-empty">' + EMPTY_HTML + '</div>';
      setButtonsEnabled(false);
      return;
    }
    var filtered = allLog.filter(matchesFilters);
    var reversed = filtered.slice().reverse();
    if (!filtered.length) {
      count.textContent = '0 of ' + total + (total === 1 ? ' entry' : ' entries');
      list.innerHTML = '<div class="pp-empty">' + NO_MATCH_HTML + '</div>';
      setButtonsEnabled(true);
      return;
    }
    count.textContent = (filtered.length === total)
      ? total + (total === 1 ? ' entry' : ' entries')
      : filtered.length + ' of ' + total + (total === 1 ? ' entry' : ' entries');
    list.innerHTML = reversed.map(renderEntry).join('');
    setButtonsEnabled(true);
  }

  function readLog() {
    return chrome.storage.local.get(STORE_KEY).then(function (data) {
      return data[STORE_KEY] || [];
    });
  }

  function buildFilename(ext) {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return 'pause-log-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.' + (ext || 'json');
  }

  function csvEscape(v) {
    var s = (v == null) ? '' : String(v);
    if (/[",\n\r]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function entryToCsvRow(e) {
    var changed = '';
    if (e.changed === true) changed = 'true';
    else if (e.changed === false) changed = 'false';
    var confB = (typeof e.confBefore === 'number') ? e.confBefore : '';
    var confA = (typeof e.confAfter === 'number') ? e.confAfter : '';
    var reflect = '';
    if (e.reflectConfirmed === true) reflect = 'true';
    else if (e.reflectConfirmed === false) reflect = 'false';
    return [
      (e.ts == null ? '' : e.ts),
      (e.host == null ? '' : e.host),
      (e.prompt == null ? '' : e.prompt),
      (e.thought == null ? '' : e.thought),
      changed,
      (e.note == null ? '' : e.note),
      confB,
      confA,
      (e.mode == null ? '' : e.mode),
      (e.tried == null ? '' : e.tried),
      (e.hypothesis == null ? '' : e.hypothesis),
      reflect
    ].map(csvEscape).join(',');
  }

  function handleExport() {
    readLog().then(function (log) {
      if (!log.length) return;
      var payload = { exportedAt: new Date().toISOString(), version: 1, count: log.length, entries: log };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = buildFilename('json');
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      console.log('[Pause] exported ' + log.length + ' entries');
    }).catch(function (err) { console.warn('[Pause] export failed', err); });
  }

  function handleExportCsv() {
    readLog().then(function (log) {
      if (!log.length) return;
      var header = ['ts', 'host', 'prompt', 'thought', 'changed', 'note', 'confBefore', 'confAfter', 'mode', 'tried', 'hypothesis', 'reflectConfirmed'].join(',');
      var rows = log.map(function (e) { return entryToCsvRow(e); });
      var csv = header + '\n' + rows.join('\n') + '\n';
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = buildFilename('csv');
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      console.log('[Pause] exported ' + log.length + ' entries (csv)');
    }).catch(function (err) { console.warn('[Pause] export csv failed', err); });
  }

  function localDayKey(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return null;
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return y + '-' + (m < 10 ? '0' + m : '' + m) + '-' + (day < 10 ? '0' + day : '' + day);
  }

  function roundOne(n) {
    return Math.round(n * 10) / 10;
  }

  function formatShift(v) {
    if (v === null || typeof v !== 'number' || !isFinite(v)) return '\u2014';
    var r = roundOne(v);
    if (r === 0) return '0.0';
    return (r > 0 ? '+' : '-') + Math.abs(r).toFixed(1);
  }

  function emptyModeBucket() {
    return { entries: 0, reviewed: 0, changed: 0, confSum: 0, confPairs: 0 };
  }

  function summarizeBucket(b) {
    return {
      entries: b.entries,
      changedRate: b.reviewed ? Math.round(b.changed / b.reviewed * 100) : null,
      confShift: b.confPairs ? roundOne(b.confSum / b.confPairs) : null,
      confPairs: b.confPairs
    };
  }

  function computeInsights(log) {
    var list = Array.isArray(log) ? log : [];
    var total = list.length;
    var days = {};
    var reviewed = 0;
    var changedTrue = 0;
    var confSum = 0;
    var confPairs = 0;
    var buckets = { quick: emptyModeBucket(), deep: emptyModeBucket(), reflect: emptyModeBucket(), legacy: emptyModeBucket() };
    for (var i = 0; i < total; i++) {
      var e = list[i] || {};
      var key = localDayKey(e.ts);
      if (key) days[key] = true;
      var wasReviewed = (e.changed === true || e.changed === false);
      if (wasReviewed) reviewed++;
      if (e.changed === true) changedTrue++;
      var b = buckets[(e.mode === 'quick' || e.mode === 'deep' || e.mode === 'reflect') ? e.mode : 'legacy'];
      b.entries++;
      if (wasReviewed) b.reviewed++;
      if (e.changed === true) b.changed++;
      if (typeof e.confBefore === 'number' && isFinite(e.confBefore) && typeof e.confAfter === 'number' && isFinite(e.confAfter)) {
        var diff = e.confAfter - e.confBefore;
        confSum += diff;
        confPairs++;
        b.confSum += diff;
        b.confPairs++;
      }
    }
    var activeDays = Object.keys(days).length;
    var streak = 0;
    var now = new Date();
    var end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!days[localDayKey(end.getTime())]) {
      end.setDate(end.getDate() - 1);
      if (!days[localDayKey(end.getTime())]) end = null;
    }
    if (end) {
      while (days[localDayKey(end.getTime())]) {
        streak++;
        end.setDate(end.getDate() - 1);
      }
    }
    var byMode = {
      quick: summarizeBucket(buckets.quick),
      deep: summarizeBucket(buckets.deep),
      reflect: summarizeBucket(buckets.reflect),
      legacy: summarizeBucket(buckets.legacy)
    };
    return {
      streak: streak,
      total: total,
      activeDays: activeDays,
      reviewRate: total ? Math.round(reviewed / total * 100) : 0,
      changedRate: reviewed ? Math.round(changedTrue / reviewed * 100) : null,
      confShift: confPairs ? roundOne(confSum / confPairs) : null,
      confPairs: confPairs,
      byMode: byMode
    };
  }

  function setInsightText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderInsights() {
    var ins = computeInsights(allLog);
    setInsightText('pp-streak', ins.streak > 0 ? ins.streak + '-day streak' : 'No streak yet');
    setInsightText('pp-stat-total', String(ins.total));
    setInsightText('pp-stat-days', String(ins.activeDays));
    setInsightText('pp-stat-reviewrate', ins.reviewRate + '%');
    setInsightText('pp-stat-changedrate', ins.changedRate === null ? '\u2014' : ins.changedRate + '%');
    setInsightText('pp-stat-confshift', ins.confShift === null ? '\u2014' : formatShift(ins.confShift) + ' (' + ins.confPairs + (ins.confPairs === 1 ? ' pair' : ' pairs') + ')');
    var tbody = document.getElementById('pp-mode-tbody');
    if (tbody) {
      var order = ['quick', 'deep', 'reflect', 'legacy'];
      var rows = [];
      for (var i = 0; i < order.length; i++) {
        var name = order[i];
        var r = ins.byMode[name];
        rows.push(
          '<tr><td>' + name + '</td><td>' + r.entries + '</td><td>' +
          (r.changedRate === null ? '\u2014' : r.changedRate + '%') + '</td><td>' +
          (r.confShift === null ? '\u2014' : formatShift(r.confShift)) + '</td></tr>'
        );
      }
      tbody.innerHTML = rows.join('');
    }
  }

  function computeTrends(log, now) {
    var ref = now instanceof Date ? now : new Date();
    var list = Array.isArray(log) ? log : [];
    var y = ref.getFullYear();
    var mo = ref.getMonth();
    var da = ref.getDate();
    var thisWeekStart = new Date(y, mo, da - 6).getTime();
    var prevWeekStart = new Date(y, mo, da - 13).getTime();
    var volThis = 0;
    var volPrev = 0;
    var reviewed = 0;
    var changedTrue = 0;
    var recentConfSum = 0;
    var recentConfCount = 0;
    var allConfSum = 0;
    var allConfCount = 0;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || typeof e.ts !== 'number' || !isFinite(e.ts)) continue;
      var d = new Date(e.ts);
      if (isNaN(d.getTime())) continue;
      var ts = e.ts;
      if (ts >= thisWeekStart) volThis++;
      else if (ts >= prevWeekStart) volPrev++;
      var inRecent = ts >= prevWeekStart;
      if (inRecent) {
        if (e.changed === true || e.changed === false) {
          reviewed++;
          if (e.changed === true) changedTrue++;
        }
      }
      if (typeof e.confBefore === 'number' && isFinite(e.confBefore)) {
        allConfSum += e.confBefore;
        allConfCount++;
        if (inRecent) {
          recentConfSum += e.confBefore;
          recentConfCount++;
        }
      }
    }
    return {
      volThis: volThis,
      volPrev: volPrev,
      delta: volThis - volPrev,
      viewChangedPct: reviewed ? Math.round(changedTrue / reviewed * 100) : null,
      hasReviews: reviewed > 0,
      confRecent: recentConfCount ? roundOne(recentConfSum / recentConfCount) : null,
      confAll: allConfCount ? roundOne(allConfSum / allConfCount) : null,
      hasConfRecent: recentConfCount > 0,
      hasConfAll: allConfCount > 0
    };
  }

  function formatConfAvg(v) {
    var r = roundOne(v);
    if (r === 0) r = 0;
    return r.toFixed(1);
  }

  function renderTrends() {
    var tr = computeTrends(allLog, new Date());
    var volumeText = 'Prompts: ' + tr.volThis + ' this week vs ' + tr.volPrev + ' last week';
    if (tr.volPrev >= 1) {
      if (tr.delta > 0) volumeText += '\nChange: +' + tr.delta + ' vs last week';
      else if (tr.delta < 0) volumeText += '\nChange: ' + tr.delta + ' vs last week';
      else volumeText += '\nSame as last week';
    }
    setInsightText('pp-trend-volume', volumeText);
    setInsightText('pp-trend-viewchanged', tr.hasReviews
      ? 'AI changed your view in ' + tr.viewChangedPct + '% of reviewed prompts (14d)'
      : 'AI changed your view in \u2014 (no reviews yet)');
    var confText;
    if (!tr.hasConfRecent && !tr.hasConfAll) {
      confText = 'Starting confidence: \u2014';
    } else if (tr.hasConfRecent && tr.hasConfAll) {
      confText = 'Starting confidence: ' + formatConfAvg(tr.confRecent) + ' (14d avg) vs ' + formatConfAvg(tr.confAll) + ' (all-time avg)';
    } else if (tr.hasConfRecent) {
      confText = 'Starting confidence: ' + formatConfAvg(tr.confRecent) + ' (14d avg)';
    } else {
      confText = 'Starting confidence: ' + formatConfAvg(tr.confAll) + ' (all-time avg)';
    }
    setInsightText('pp-trend-conf', confText);
  }

  function handleClear() {
    readLog().then(function (log) {
      if (!log.length) return;
      var n = log.length;
      var msg = 'Clear all ' + n + (n === 1 ? ' entry' : ' entries') + '?\n\nThis cannot be undone.';
      if (!window.confirm(msg)) return;
      return chrome.storage.local.remove(STORE_KEY).then(function () {
        console.log('[Pause] cleared ' + n + ' entries');
        allLog = [];
        var insSec = document.getElementById('pp-insights');
        if (insSec && !insSec.classList.contains('pp-insights-hidden')) renderInsights();
        var trSec = document.getElementById('pp-trends');
        if (trSec && !trSec.classList.contains('pp-trends-hidden')) renderTrends();
        resetFilterControls();
        rebuildHostOptions();
        renderList();
      });
    }).catch(function (err) { console.warn('[Pause] clear failed', err); });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function backupFilename() {
    var d = new Date();
    return 'pause-backup-' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
  }

  function backupAll() {
    readSettings().then(function (settings) {
      var payload = {
        exportedAt: new Date().toISOString(),
        kind: 'pause-backup',
        version: 1,
        settings: settings,
        entries: allLog
      };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = backupFilename();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      console.log('[Pause] backup written (' + allLog.length + ' entries)');
    }).catch(function (err) { console.warn('[Pause] backup failed', err); });
  }

  function restoreFromFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onerror = function () {
      window.alert('Could not read the backup file.');
    };
    reader.onload = function () {
      var data;
      try {
        data = JSON.parse(reader.result);
      } catch (err) {
        window.alert('This file is not a valid Pause backup.');
        return;
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        window.alert('This file is not a valid Pause backup.');
        return;
      }
      if (data.kind !== 'pause-backup') {
        window.alert('This file is not a Pause backup.');
        return;
      }
      if (data.version !== 1) {
        window.alert('This backup version is not supported.');
        return;
      }
      var rawSettings = data.settings;
      if (!rawSettings || typeof rawSettings !== 'object' || Array.isArray(rawSettings)) {
        window.alert('This backup has no valid settings.');
        return;
      }
      if (!Array.isArray(data.entries)) {
        window.alert('This backup has no valid entries.');
        return;
      }
      var clean = [];
      var skipped = 0;
      for (var i = 0; i < data.entries.length; i++) {
        var e = data.entries[i];
        if (!e || typeof e !== 'object' || Array.isArray(e) || typeof e.ts !== 'number' || !isFinite(e.ts)) {
          skipped++;
          continue;
        }
        clean.push(e);
      }
      var msg = 'Restore ' + clean.length + ' entries and overwrite settings? This replaces your current log.';
      if (!window.confirm(msg)) return;
      var has = Object.prototype.hasOwnProperty;
      var next = {
        frequency: (rawSettings.frequency === 'every' || rawSettings.frequency === 'day' || rawSettings.frequency === 'session') ? rawSettings.frequency : 'every',
        triage: has.call(rawSettings, 'triage') ? !!rawSettings.triage : false,
        mode: (rawSettings.mode === 'quick' || rawSettings.mode === 'deep' || rawSettings.mode === 'reflect') ? rawSettings.mode : 'quick',
        focusMode: has.call(rawSettings, 'focusMode') ? !!rawSettings.focusMode : false,
        coach: has.call(rawSettings, 'coach') ? !!rawSettings.coach : true,
        adaptive: has.call(rawSettings, 'adaptive') ? !!rawSettings.adaptive : true
      };
      chrome.storage.local.set({ [STORE_KEY]: clean, [SETTINGS_KEY]: next }).then(function () {
        allLog = clean.map(VS.normalizeEntry);
        console.log('[Pause] restored ' + clean.length + ' entries (' + skipped + ' skipped)');
        document.getElementById('pp-frequency').value = next.frequency;
        document.getElementById('pp-mode').value = next.mode;
        document.getElementById('pp-focus').checked = next.focusMode;
        document.getElementById('pp-triage').checked = next.triage;
        document.getElementById('pp-coach').checked = next.coach;
        document.getElementById('pp-adaptive').checked = next.adaptive;
        resetFilterControls();
        rebuildHostOptions();
        renderList();
        var insSec = document.getElementById('pp-insights');
        if (insSec && !insSec.classList.contains('pp-insights-hidden')) renderInsights();
        var trSec = document.getElementById('pp-trends');
        if (trSec && !trSec.classList.contains('pp-trends-hidden')) renderTrends();
      }).catch(function (err) {
        window.alert('Restore failed.');
        console.warn('[Pause] restore failed', err);
      });
    };
    reader.readAsText(file);
  }

  function readSettings() {
    return chrome.storage.local.get(SETTINGS_KEY).then(function (data) {
      var s = data[SETTINGS_KEY] || {};
      return {
        frequency: s.frequency || 'every',
        triage: !!s.triage,
        mode: s.mode || 'quick',
        focusMode: !!s.focusMode,
        coach: s.coach !== false,
        adaptive: s.adaptive !== false
      };
    });
  }

  function writeSettings(patch) {
    return readSettings().then(function (current) {
      var next = {
        frequency: current.frequency,
        triage: current.triage,
        mode: current.mode,
        focusMode: current.focusMode,
        coach: current.coach,
        adaptive: current.adaptive
      };
      if ('frequency' in patch) next.frequency = patch.frequency;
      if ('triage' in patch) next.triage = patch.triage;
      if ('mode' in patch) next.mode = patch.mode;
      if ('focusMode' in patch) next.focusMode = patch.focusMode;
      if ('coach' in patch) next.coach = patch.coach;
      if ('adaptive' in patch) next.adaptive = patch.adaptive;
      return chrome.storage.local.set({ [SETTINGS_KEY]: next });
    });
  }

  function resetGate() {
    return Promise.all([
      chrome.storage.local.remove(DAY_GATE_KEY),
      chrome.storage.session.remove(SESSION_GATE_KEY).catch(function () {})
    ]);
  }

  function resetFilterControls() {
    filters = { search: '', host: '', flag: '', mode: '' };
    var s = document.getElementById('pp-search');
    var h = document.getElementById('pp-host-filter');
    var f = document.getElementById('pp-flag-filter');
    var m = document.getElementById('pp-mode-filter');
    if (s) s.value = '';
    if (h) h.value = '';
    if (f) f.value = '';
    if (m) m.value = '';
  }

  var trendsToggle = document.getElementById('pp-trends-toggle');
  var trendsSection = document.getElementById('pp-trends');
  var trendsOpened = false;
  if (trendsToggle && trendsSection) {
    trendsToggle.addEventListener('click', function () {
      var tHidden = trendsSection.classList.toggle('pp-trends-hidden');
      trendsToggle.setAttribute('aria-expanded', tHidden ? 'false' : 'true');
      if (!tHidden) {
        renderTrends();
        if (!trendsOpened) {
          trendsOpened = true;
          console.log('[Pause] trends rendered');
        }
      }
    });
  }

  var insightsToggle = document.getElementById('pp-insights-toggle');
  var insightsSection = document.getElementById('pp-insights');
  var insightsOpened = false;
  if (insightsToggle && insightsSection) {
    insightsToggle.addEventListener('click', function () {
      var hidden = insightsSection.classList.toggle('pp-insights-hidden');
      insightsToggle.setAttribute('aria-expanded', hidden ? 'false' : 'true');
      if (!hidden) {
        renderInsights();
        if (trendsSection && !trendsSection.classList.contains('pp-trends-hidden')) renderTrends();
        if (!insightsOpened) {
          insightsOpened = true;
          console.log('[Pause] insights rendered');
        }
      }
    });
  }

  document.getElementById('pp-export').addEventListener('click', handleExport);
  document.getElementById('pp-export-csv').addEventListener('click', handleExportCsv);
  document.getElementById('pp-clear').addEventListener('click', handleClear);
  document.getElementById('pp-backup').addEventListener('click', backupAll);
  document.getElementById('pp-restore').addEventListener('click', function () {
    var input = document.getElementById('pp-restore-file');
    if (input) {
      input.value = '';
      input.click();
    }
  });
  var restoreInput = document.getElementById('pp-restore-file');
  if (restoreInput) {
    restoreInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) restoreFromFile(file);
      restoreInput.value = '';
    });
  }

  document.getElementById('pp-search').addEventListener('input', function (e) {
    filters.search = e.target.value.trim();
    renderList();
  });

  document.getElementById('pp-host-filter').addEventListener('change', function (e) {
    filters.host = e.target.value;
    renderList();
  });

  document.getElementById('pp-flag-filter').addEventListener('change', function (e) {
    filters.flag = e.target.value;
    renderList();
  });

  document.getElementById('pp-mode-filter').addEventListener('change', function (e) {
    filters.mode = e.target.value;
    renderList();
  });

  document.getElementById('pp-frequency').addEventListener('change', function (e) {
    var freq = e.target.value;
    writeSettings({ frequency: freq }).then(function () {
      if (freq === 'day') return chrome.storage.local.remove(DAY_GATE_KEY);
      if (freq === 'session') return chrome.storage.session.remove(SESSION_GATE_KEY).catch(function () {});
    }).then(function () {
      console.log('[Pause] frequency set to ' + freq);
    });
  });

  document.getElementById('pp-mode').addEventListener('change', function (e) {
    var mode = e.target.value;
    writeSettings({ mode: mode }).then(function () {
      console.log('[Pause] mode set to ' + mode);
    });
  });

  document.getElementById('pp-focus').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    writeSettings({ focusMode: enabled }).then(function () {
      console.log('[Pause] focus mode ' + (enabled ? 'on' : 'off'));
    });
  });

  document.getElementById('pp-triage').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    writeSettings({ triage: enabled }).then(function () {
      console.log('[Pause] triage ' + (enabled ? 'on' : 'off'));
    });
  });

  document.getElementById('pp-coach').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    writeSettings({ coach: enabled }).then(function () {
      console.log('[Pause] coach ' + (enabled ? 'on' : 'off'));
    });
  });

  document.getElementById('pp-adaptive').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    writeSettings({ adaptive: enabled }).then(function () {
      console.log('[Pause] adaptive panel ' + (enabled ? 'on' : 'off'));
    });
  });

  document.getElementById('pp-reset-gate').addEventListener('click', function () {
    resetGate().then(function () {
      console.log('[Pause] gate reset');
    });
  });

  readSettings().then(function (s) {
    document.getElementById('pp-frequency').value = s.frequency;
    document.getElementById('pp-mode').value = s.mode;
    document.getElementById('pp-focus').checked = s.focusMode;
    document.getElementById('pp-triage').checked = s.triage;
    document.getElementById('pp-coach').checked = s.coach;
    document.getElementById('pp-adaptive').checked = s.adaptive;
  });

  chrome.storage.local.get(STORE_KEY).then(function (data) {
    allLog = (data[STORE_KEY] || []).map(VS.normalizeEntry);
    rebuildHostOptions();
    renderList();
  }).catch(function (err) {
    console.warn('[Pause] popup read failed', err);
  });
})();

(function () {
  const STORE_KEY = 'pause_log_v1';
  const COACH_KEY = 'pause_coach_v1';
  const COACH_MAX_ENTRIES = 30;
  const COACH_MAX_CHARS = 12000;
  const COACH_TIMEOUT_MS = 30000;
  const COACH_PROMPT =
    'You are a concise thinking coach. You read a user\'s log of AI prompts, ' +
    'their first thoughts, confidence before/after, whether their view changed, ' +
    'and any notes. Return 3–5 short bullets: one pattern you notice, one ' +
    'suggestion for the next experiment, and one encouraging line. Do not ' +
    'flatter. Do not repeat the log. Address the user as "you". Max 120 words.';
  const COACH_PRESETS = {
    custom: {
      endpoint: '',
      model: 'gpt-4o-mini',
      hint: 'Any OpenAI-compatible /v1/chat/completions endpoint.'
    },
    openai: {
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      hint: 'OpenAI. Requires an API key. Data leaves your browser.'
    },
    openrouter: {
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      model: 'openai/gpt-4o-mini',
      hint: 'OpenRouter. Requires an API key. Data leaves your browser.'
    },
    ollama: {
      endpoint: 'http://localhost:11434/v1/chat/completions',
      model: 'llama3.1',
      hint: 'Ollama running locally. No key needed. Data stays on this machine.'
    },
    lmstudio: {
      endpoint: 'http://localhost:1234/v1/chat/completions',
      model: 'local-model',
      hint: 'LM Studio running locally. No key needed. Data stays on this machine.'
    },
    local: {
      endpoint: '',
      model: 'gemini-nano',
      hint: 'Chrome built-in AI (Gemini Nano). Runs on this device. Nothing leaves your browser.'
    }
  };
  const LOCAL_TIMEOUT_MS = 60000;
  const LOCAL_MAX_CHARS = 4000;

  function coachEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function readCoach() {
    return chrome.storage.local.get(COACH_KEY).then(function (d) {
      var c = d[COACH_KEY] || {};
      return {
        endpoint: c.endpoint || '',
        key: c.key || '',
        model: c.model || 'gpt-4o-mini',
        preset: c.preset || 'custom'
      };
    });
  }

  function writeCoach(patch) {
    return readCoach().then(function (c) {
      var next = {
        endpoint: c.endpoint,
        key: c.key,
        model: c.model,
        preset: c.preset
      };
      if ('endpoint' in patch) next.endpoint = patch.endpoint;
      if ('key' in patch) next.key = patch.key;
      if ('model' in patch) next.model = patch.model;
      if ('preset' in patch) next.preset = patch.preset;
      return chrome.storage.local.set({ [COACH_KEY]: next });
    });
  }

  function applyPresetUI(name) {
    var p = COACH_PRESETS[name] || COACH_PRESETS.custom;
    var hint = document.getElementById('pp-coach-hint');
    if (hint) hint.textContent = p.hint;
  }

  function setCoachStatus(text) {
    var el = document.getElementById('pp-coach-status');
    if (el) el.textContent = text || '';
  }

  function setCoachAnswer(html) {
    var el = document.getElementById('pp-coach-answer');
    if (el) el.innerHTML = html || '';
  }

  function localModelApi() {
    if (typeof LanguageModel !== 'undefined') return LanguageModel;
    if (typeof self !== 'undefined' && typeof self.LanguageModel !== 'undefined') return self.LanguageModel;
    if (typeof window !== 'undefined' && typeof window.LanguageModel !== 'undefined') return window.LanguageModel;
    return null;
  }

  function localModelAvailability() {
    var api = localModelApi();
    if (!api || typeof api.availability !== 'function') return Promise.resolve('unavailable');
    return Promise.resolve()
      .then(function () { return api.availability(); })
      .then(function (v) { return String(v || 'unavailable'); })
      .catch(function () { return 'unavailable'; });
  }

  async function runLocalCoach(log) {
    var api = localModelApi();
    var avail = await localModelAvailability();
    if (!api || avail === 'unavailable') {
      setCoachStatus('local model not available');
      setCoachAnswer('<div>' + coachEsc('Chrome built-in AI is not available on this device. Use another preset, or update Chrome and check the hardware requirements.') + '</div>');
      return;
    }
    setCoachStatus(avail === 'available' ? 'asking local model…' : 'preparing local model… first run can take a while');
    setCoachAnswer('');
    var content = buildCoachRequest({ model: 'local' }, log).messages[1].content;
    if (content.length > LOCAL_MAX_CHARS) content = content.slice(content.length - LOCAL_MAX_CHARS);
    var session = null;
    var timer = null;
    var stage = 'create';
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    try {
      if (controller) timer = setTimeout(function () { controller.abort(); }, LOCAL_TIMEOUT_MS);
      session = await api.create({
        initialPrompts: [{ role: 'system', content: COACH_PROMPT }]
      });
      stage = 'prompt';
      var text = await session.prompt(content, controller ? { signal: controller.signal } : undefined);
      text = String(text == null ? '' : text).trim();
      setCoachAnswer('<div>' + coachEsc(text || '(empty response)').replace(/\n/g, '<br>') + '</div>');
      setCoachStatus('done (local, nothing sent)');
    } catch (err) {
      var name = err && err.name ? String(err.name) : '';
      if (isAbortError(err)) {
        setCoachStatus('timed out');
        setCoachAnswer('<div>' + coachEsc('The local model did not answer in time.') + '</div>');
      } else if (name === 'NotAllowedError') {
        setCoachStatus('local model needs a click');
        setCoachAnswer('<div>' + coachEsc('Chrome blocked the model download. It needs a direct user click. Click "Ask coach" again, and keep this popup open.') + '</div>');
      } else if (stage === 'create') {
        setCoachStatus('local model download failed');
        setCoachAnswer('<div>' + coachEsc('Chrome could not prepare the local model (' + (err && err.message ? err.message : 'unknown error') + '). Check free disk space (about 22 GB) and your connection for the first download. Then click "Ask coach" again.') + '</div>');
      } else {
        setCoachStatus('local model error');
        setCoachAnswer('<div>' + coachEsc('Local model failed: ' + (err && err.message ? err.message : 'unknown error')) + '</div>');
      }
    } finally {
      if (timer) clearTimeout(timer);
      if (session && typeof session.destroy === 'function') {
        try { session.destroy(); } catch (destroyErr) { /* session already closed */ }
      }
    }
  }

  function coachEndpointAllowed(endpoint) {
    var s = String(endpoint || '').trim().toLowerCase();
    return s.indexOf('https://') === 0 ||
      s.indexOf('http://localhost') === 0 ||
      s.indexOf('http://127.0.0.1') === 0;
  }

  function buildCoachRequest(cfg, log) {
    var recent = log.slice(-COACH_MAX_ENTRIES);
    var lines = recent.map(function (e) {
      var parts = [];
      parts.push('prompt: ' + (e.prompt || '').slice(0, 200));
      parts.push('thought: ' + (e.thought || ''));
      if (e.mode) parts.push('mode: ' + e.mode);
      if (typeof e.confBefore === 'number') parts.push('confBefore: ' + e.confBefore);
      if (typeof e.confAfter === 'number') parts.push('confAfter: ' + e.confAfter);
      if (e.changed === true) parts.push('view: changed');
      if (e.changed === false) parts.push('view: same');
      if (e.note) parts.push('note: ' + e.note);
      return '- ' + parts.join(' | ');
    }).join('\n');
    var content = 'Here is my log (oldest to newest):\n' + lines;
    if (content.length > COACH_MAX_CHARS) {
      content = content.slice(content.length - COACH_MAX_CHARS);
    }
    return {
      model: cfg.model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: COACH_PROMPT },
        { role: 'user', content: content }
      ],
      temperature: 0.4,
      max_tokens: 300
    };
  }

  function isAbortError(err) {
    return !!err && (err.name === 'AbortError' || err.code === 20);
  }

  async function postToEndpoint(cfg, body) {
    var headers = { 'Content-Type': 'application/json' };
    if (cfg.key) headers['Authorization'] = 'Bearer ' + cfg.key;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = null;
    if (controller) {
      timer = setTimeout(function () { controller.abort(); }, COACH_TIMEOUT_MS);
    }
    try {
      var opts = {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
      };
      if (controller) opts.signal = controller.signal;
      var res = await fetch(cfg.endpoint, opts);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function runCoach() {
    var cfg = await readCoach();
    var data = await chrome.storage.local.get(STORE_KEY);
    var log = data[STORE_KEY] || [];
    if (log.length < 3) {
      setCoachStatus('need at least 3 entries');
      return;
    }
    if (cfg.preset === 'local') {
      await runLocalCoach(log);
      return;
    }
    if (!cfg.endpoint) {
      setCoachStatus('set an endpoint first');
      return;
    }
    if (!coachEndpointAllowed(cfg.endpoint)) {
      setCoachStatus('endpoint must be https or localhost');
      setCoachAnswer('');
      return;
    }
    setCoachStatus('asking…');
    setCoachAnswer('');
    try {
      var json = await postToEndpoint(cfg, buildCoachRequest(cfg, log));
      var text = (json.choices && json.choices[0] && json.choices[0].message &&
                  json.choices[0].message.content) || '(empty response)';
      setCoachAnswer('<div>' + coachEsc(text).replace(/\n/g, '<br>') + '</div>');
      setCoachStatus('done');
    } catch (err) {
      if (isAbortError(err)) {
        setCoachStatus('timed out');
        setCoachAnswer('<div>' + coachEsc('The request timed out after 30 seconds.') + '</div>');
      } else {
        setCoachStatus('error');
        setCoachAnswer('<div>' + coachEsc('Could not reach endpoint: ' + err.message) + '</div>');
      }
    }
  }

  async function testCoachConnection() {
    var cfg = await readCoach();
    if (cfg.preset === 'local') {
      setCoachStatus('checking local model…');
      var avail = await localModelAvailability();
      if (avail === 'available') {
        setCoachStatus('local model: available');
        setCoachAnswer('<div>' + coachEsc('Chrome built-in AI is ready. Nothing leaves your browser.') + '</div>');
      } else if (avail === 'downloadable' || avail === 'downloading') {
        setCoachStatus('local model: download needed');
        setCoachAnswer('<div>' + coachEsc('The model is not fully downloaded. Click Ask coach to start the download. It needs a user click.') + '</div>');
      } else {
        setCoachStatus('local model: not available');
        setCoachAnswer('<div>' + coachEsc('Chrome built-in AI is not available on this device.') + '</div>');
      }
      return;
    }
    if (!cfg.endpoint) {
      setCoachStatus('set an endpoint first');
      return;
    }
    if (!coachEndpointAllowed(cfg.endpoint)) {
      setCoachStatus('endpoint must be https or localhost');
      setCoachAnswer('');
      return;
    }
    setCoachStatus('testing…');
    setCoachAnswer('');
    try {
      var json = await postToEndpoint(cfg, {
        model: cfg.model || 'gpt-4o-mini',
        messages: [
          { role: 'user', content: 'Reply with the single word: ok' }
        ],
        max_tokens: 5
      });
      var text = (json.choices && json.choices[0] && json.choices[0].message &&
                  json.choices[0].message.content) || '';
      setCoachStatus(text ? 'connection ok' : 'connection ok (empty)');
    } catch (err) {
      if (isAbortError(err)) {
        setCoachStatus('timed out');
        setCoachAnswer('<div>' + coachEsc('The test timed out after 30 seconds.') + '</div>');
      } else {
        setCoachStatus('connection failed');
        setCoachAnswer('<div>' + coachEsc('Test failed: ' + err.message) + '</div>');
      }
    }
  }

  function initCoach() {
    var presetEl = document.getElementById('pp-coach-preset');
    var ep = document.getElementById('pp-coach-endpoint');
    var modelEl = document.getElementById('pp-coach-model');
    var ky = document.getElementById('pp-coach-key');
    if (!ep || !ky) return;
    readCoach().then(function (c) {
      if (presetEl) presetEl.value = c.preset || 'custom';
      ep.value = c.endpoint || '';
      if (modelEl) modelEl.value = c.model || 'gpt-4o-mini';
      ky.value = c.key || '';
      applyPresetUI(presetEl ? presetEl.value : 'custom');
      if ((c.preset || 'custom') === 'local') {
        localModelAvailability().then(function (avail) {
          setCoachStatus('local model: ' + avail);
        });
      } else if (c.endpoint) {
        setCoachStatus('ready');
      }
    });
    if (presetEl) {
      presetEl.addEventListener('change', function () {
        var name = presetEl.value;
        var p = COACH_PRESETS[name] || COACH_PRESETS.custom;
        if (p.endpoint) ep.value = p.endpoint;
        if (modelEl) modelEl.value = p.model;
        applyPresetUI(name);
      });
    }
    document.getElementById('pp-coach-save').addEventListener('click', function () {
      var presetName = presetEl ? presetEl.value : 'custom';
      writeCoach({
        endpoint: presetName === 'local' ? '' : ep.value.trim(),
        key: presetName === 'local' ? '' : ky.value.trim(),
        model: modelEl ? modelEl.value.trim() : '',
        preset: presetName
      }).then(function () {
        setCoachStatus('saved');
      });
    });
    document.getElementById('pp-coach-test').addEventListener('click', function () {
      testCoachConnection();
    });
    document.getElementById('pp-coach-clear').addEventListener('click', function () {
      writeCoach({ key: '' }).then(function () {
        ky.value = '';
        setCoachStatus('key forgotten');
      });
    });
    document.getElementById('pp-coach-run').addEventListener('click', function () {
      runCoach();
    });
  }

  // call initCoach when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCoach);
  } else {
    initCoach();
  }
})();
