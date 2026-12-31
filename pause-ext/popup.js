(function () {
  const STORE_KEY = 'pause_log_v1';
  const I18N = globalThis.VorrowI18n;
  const SETTINGS_API = globalThis.VorrowSettings;
  const EXPORT_API = globalThis.VorrowExport;
  const CRYPTO_API = globalThis.VorrowCrypto;
  const SETTINGS_KEY = SETTINGS_API.SETTINGS_KEY;
  const SUPPORTED_HOSTS = SETTINGS_API.SUPPORTED_HOSTS;
  const SUPPORTED_HOST_ENTRIES = SETTINGS_API.SUPPORTED_HOST_ENTRIES;
  const mergeSettings = SETTINGS_API.mergeSettings;
  const SETTINGS_COALESCE_MS = 300;
  const COACH_KEY = 'pause_coach_v1';
  const ONBOARDING_KEY = 'pause_onboarding_v1';
  const WEEKLY_API = globalThis.VorrowWeekly;
  const WEEKLY_KEY = WEEKLY_API.WEEKLY_KEY;
  const DAY_GATE_KEY = 'pause_day_gate_v1';
  const SESSION_GATE_KEY = 'pause_session_gate_v1';
  const PROMPT_MAX = 140;

  function translate(key, vars, language) {
    const code = I18N
      ? I18N.normalizeLanguage(language || (latestSettings && latestSettings.language))
      : 'en';
    if (I18N) return I18N.t(key, vars, code);
    return key;
  }

  function t(key, vars) {
    return translate(key, vars);
  }

  let allLog = [];
  let weeklyState = WEEKLY_API.normalizeWeeklyState(null);
  let weeklyReopened = false;
  let weeklyWriteQueue = Promise.resolve();
  let followUpTargetWeekStart = null;
  let selectedFollowUpAnswer = null;
  let filters = { search: '', host: '', flag: '', mode: '' };
  let settingsWriteTimer = null;
  let pendingSettingsPatch = null;
  let latestSettings = mergeSettings(null, SUPPORTED_HOSTS);
  let settingsLoaded = false;
  let settingsWriteQueue = Promise.resolve();
  let controlInputs = {};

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
    if (s < 60) return t('time.secondsAgo', { n: s });
    var m = Math.floor(s / 60);
    if (m < 60) return t('time.minutesAgo', { n: m });
    var h = Math.floor(m / 60);
    if (h < 24) return t('time.hoursAgo', { n: h });
    var d = Math.floor(h / 24);
    if (d < 14) return t('time.daysAgo', { n: d });
    return new Date(ts).toLocaleDateString(I18N && I18N.normalizeLanguage(latestSettings.language) === 'hi' ? 'hi-IN' : undefined);
  }

  function changedFlag(changed) {
    if (changed === true) return '<span class="pp-flag changed">' + esc(t('flags.changed')) + '</span>';
    if (changed === false) return '<span class="pp-flag same">' + esc(t('flags.same')) + '</span>';
    return '<span class="pp-flag unreviewed">' + esc(t('flags.unreviewed')) + '</span>';
  }

  function modeBadge(mode) {
    if (!mode) return '';
    var key = mode === 'quick' || mode === 'deep' || mode === 'reflect' ? 'mode.' + mode : 'mode.legacy';
    return '<span class="pp-flag mode">' + esc(t(key)) + '</span>';
  }

  function renderConfidence(e) {
    var b = (typeof e.confBefore === 'number') ? e.confBefore : null;
    var a = (typeof e.confAfter === 'number') ? e.confAfter : null;
    if (b === null && a === null) return '';
    if (b !== null && a !== null) {
      return '<div class="pp-conf-inline"><b>' + esc(t('entry.confidence')) + '</b> ' + b + '/5 \u2192 ' + a + '/5</div>';
    }
    if (b !== null) {
      return '<div class="pp-conf-inline"><b>' + esc(t('entry.confidence')) + '</b> ' + b + '/5</div>';
    }
    return '<div class="pp-conf-inline"><b>' + esc(t('entry.confidenceAfter')) + '</b> ' + a + '/5</div>';
  }

  function renderModeExtra(e) {
    var out = [];
    if (e.mode === 'deep') {
      if (e.tried) out.push('<div class="pp-thought"><b>' + esc(t('entry.tried')) + '</b> ' + esc(e.tried) + '</div>');
      if (e.hypothesis) out.push('<div class="pp-thought"><b>' + esc(t('entry.hypothesis')) + '</b> ' + esc(e.hypothesis) + '</div>');
    }
    if (e.mode === 'reflect' && e.reflectConfirmed === true) {
      out.push('<div class="pp-thought"><b>' + esc(t('entry.confirmed')) + '</b> ' + esc(t('entry.confirmedValue')) + '</div>');
    }
    return out.join('');
  }

  function renderEntry(e) {
    var thoughtHtml = '<div class="pp-thought"><b>' + esc(t('entry.firstThought')) + '</b> ' + esc(e.thought) + '</div>';
    var modeExtraHtml = renderModeExtra(e);
    var confHtml = renderConfidence(e);
    var afterHtml = '';
    if (e.changed === false) {
      afterHtml = '<div class="pp-after"><b>' + esc(t('entry.after')) + '</b> ' + esc(t('entry.afterSame')) + '</div>';
    } else if (e.changed === true) {
      afterHtml = '<div class="pp-after"><b>' + esc(t('entry.after')) + '</b> ' + (e.note ? esc(e.note) : esc(t('entry.afterChangedNoNote'))) + '</div>';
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
    if (clear) clear.disabled = !enabled;
  }

  function matchesFilters(e) {
    if (filters.host && (e.host || '') !== filters.host) return false;
    if (filters.mode && (e.mode || '') !== filters.mode) return false;
    if (filters.flag === 'changed' && e.changed !== true) return false;
    if (filters.flag === 'same' && e.changed !== false) return false;
    if (filters.flag === 'unreviewed' && e.changed !== null && e.changed !== undefined) return false;
    if (filters.search) {
      var hay = [e.prompt, e.thought, e.note, e.tried, e.hypothesis].join(' ').toLowerCase();
      if (!hay.includes(filters.search.toLowerCase())) return false;
    }
    return true;
  }

  function rebuildHostOptions() {
    var sel = document.getElementById('pp-host-filter');
    if (!sel) return;
    var current = sel.value;
    var hosts = Array.from(new Set(allLog.map(function (e) { return e.host || ''; }).filter(Boolean))).sort();
    var html = '<option value="">' + esc(t('filters.allHosts')) + '</option>';
    for (var j = 0; j < hosts.length; j++) {
      html += '<option value="' + esc(hosts[j]) + '">' + esc(hosts[j]) + '</option>';
    }
    sel.innerHTML = html;
    sel.value = hosts.includes(current) ? current : '';
    filters.host = sel.value;
  }

  function updateExportEmptyNote() {
    var note = document.getElementById('pp-export-empty-note');
    if (!note) return;
    var hasLog = Array.isArray(allLog) && allLog.length > 0;
    var hasWeeks = !!(weeklyState && Array.isArray(weeklyState.weeks) && weeklyState.weeks.length > 0);
    note.classList.toggle('pp-hidden', hasLog || hasWeeks);
  }

  function renderList() {
    var list = document.getElementById('pp-list');
    var count = document.getElementById('pp-count');
    var total = allLog.length;
    updateExportEmptyNote();
    function entryUnit(n) {
      return t(n === 1 ? 'list.entryOne' : 'list.entryMany', { count: n });
    }
    if (!total) {
      count.textContent = '';
      list.innerHTML = '<div class="pp-empty">' + esc(t('list.empty')) + '</div>';
      setButtonsEnabled(false);
      return;
    }
    var filtered = allLog.filter(matchesFilters);
    var reversed = filtered.slice().reverse();
    if (!filtered.length) {
      count.textContent = t('list.ofTotal', { shown: 0, total: total, unit: entryUnit(total) });
      list.innerHTML = '<div class="pp-empty">' + esc(t('list.noMatch')) + '</div>';
      setButtonsEnabled(true);
      return;
    }
    count.textContent = (filtered.length === total)
      ? entryUnit(total)
      : t('list.ofTotal', { shown: filtered.length, total: total, unit: entryUnit(total) });
    list.innerHTML = reversed.map(renderEntry).join('');
    setButtonsEnabled(true);
  }

  function readLog() {
    return chrome.storage.local.get(STORE_KEY).then(function (data) {
      return data[STORE_KEY] || [];
    });
  }

  function setEncStatus(msg, isError) {
    var panel = document.getElementById('pp-enc-panel');
    var status = document.getElementById('pp-enc-status');
    if (!status) return;
    status.textContent = msg || '';
    status.classList.toggle('is-error', !!isError);
    if (panel && msg) panel.classList.remove('pp-enc-hidden');
  }

  function clearExportInputs() {
    var pw = document.getElementById('pp-export-pw');
    var pw2 = document.getElementById('pp-export-pw-confirm');
    if (pw) pw.value = '';
    if (pw2) pw2.value = '';
  }

  function clearImportInputs() {
    var pw = document.getElementById('pp-import-pw');
    var fileInput = document.getElementById('pp-import-file');
    var fileName = document.getElementById('pp-import-file-name');
    var modeSel = document.getElementById('pp-import-mode');
    var confirmBox = document.getElementById('pp-import-confirm');
    if (pw) pw.value = '';
    if (fileInput) fileInput.value = '';
    if (fileName) fileName.textContent = t('common.noFileSelected');
    if (modeSel) modeSel.value = 'merge';
    if (confirmBox) confirmBox.checked = false;
    syncImportReplaceUI();
  }

  function syncImportReplaceUI() {
    var modeSel = document.getElementById('pp-import-mode');
    var confirmRow = document.getElementById('pp-import-confirm-row');
    var confirmBox = document.getElementById('pp-import-confirm');
    var submitBtn = document.getElementById('pp-import-submit');
    var isReplace = !!(modeSel && modeSel.value === 'replace');
    if (confirmRow) confirmRow.classList.toggle('pp-enc-hidden', !isReplace);
    if (!isReplace && confirmBox) confirmBox.checked = false;
    if (submitBtn) submitBtn.disabled = isReplace && !(confirmBox && confirmBox.checked);
  }

  function closeEncForms(clearStatus) {
    var panel = document.getElementById('pp-enc-panel');
    var exportForm = document.getElementById('pp-export-form');
    var importForm = document.getElementById('pp-import-form');
    clearExportInputs();
    clearImportInputs();
    if (exportForm) exportForm.classList.add('pp-enc-hidden');
    if (importForm) importForm.classList.add('pp-enc-hidden');
    if (clearStatus) setEncStatus('', false);
    if (panel && (clearStatus || !((document.getElementById('pp-enc-status') || {}).textContent))) {
      panel.classList.add('pp-enc-hidden');
    }
  }

  function openExportForm() {
    var panel = document.getElementById('pp-enc-panel');
    var exportForm = document.getElementById('pp-export-form');
    var importForm = document.getElementById('pp-import-form');
    clearImportInputs();
    setEncStatus('', false);
    if (importForm) importForm.classList.add('pp-enc-hidden');
    if (exportForm) exportForm.classList.remove('pp-enc-hidden');
    if (panel) panel.classList.remove('pp-enc-hidden');
    var pw = document.getElementById('pp-export-pw');
    if (pw) pw.focus();
  }

  function openImportForm() {
    var panel = document.getElementById('pp-enc-panel');
    var exportForm = document.getElementById('pp-export-form');
    var importForm = document.getElementById('pp-import-form');
    clearExportInputs();
    setEncStatus('', false);
    syncImportReplaceUI();
    if (exportForm) exportForm.classList.add('pp-enc-hidden');
    if (importForm) importForm.classList.remove('pp-enc-hidden');
    if (panel) panel.classList.remove('pp-enc-hidden');
    var pick = document.getElementById('pp-import-pick');
    if (pick) pick.focus();
  }

  function triggerDownload(text, filename) {
    var blob = new Blob([text], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  async function handleEncryptedExportSubmit(e) {
    e.preventDefault();
    var pwEl = document.getElementById('pp-export-pw');
    var pw2El = document.getElementById('pp-export-pw-confirm');
    var submitBtn = document.getElementById('pp-export-submit');
    var pw = pwEl ? pwEl.value : '';
    var pw2 = pw2El ? pw2El.value : '';

    var check = EXPORT_API.validatePassphrase(pw, pw2, latestSettings.language);
    if (!check.valid) {
      setEncStatus(check.reasonKey ? t(check.reasonKey, { min: EXPORT_API.MIN_PASSPHRASE_LENGTH }) : check.reason, true);
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      var data = await chrome.storage.local.get([STORE_KEY, WEEKLY_KEY]);
      var log = Array.isArray(data[STORE_KEY]) ? data[STORE_KEY] : [];
      var storedWeekly = data[WEEKLY_KEY];
      var weeklyCount = (storedWeekly && Array.isArray(storedWeekly.weeks)) ? storedWeekly.weeks.length : 0;
      if (!log.length && !weeklyCount) {
        clearExportInputs();
        setEncStatus(t('export.emptyNote'), false);
        return;
      }
      setEncStatus(t('export.encrypting'), false);
      var payload = EXPORT_API.buildExportPayload(log, storedWeekly, new Date());
      var envelope = await CRYPTO_API.encryptJson(payload, pw);
      var filename = EXPORT_API.formatExportFilename(new Date(payload.exportedAt));
      triggerDownload(JSON.stringify(envelope, null, 2), filename);
      clearExportInputs();
      var exportForm = document.getElementById('pp-export-form');
      if (exportForm) exportForm.classList.add('pp-enc-hidden');
      if (weeklyCount > 0) {
        setEncStatus(t('export.doneBoth', { log: log.length, weekly: weeklyCount }), false);
      } else {
        setEncStatus(t('export.doneLog', { log: log.length }), false);
      }
    } catch (_err) {
      clearExportInputs();
      setEncStatus(t('export.failed'), true);
    } finally {
      clearExportInputs();
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function refreshLogViews() {
    resetFilterControls();
    rebuildHostOptions();
    renderList();
    var insSec = document.getElementById('pp-insights');
    if (insSec && !insSec.classList.contains('pp-insights-hidden')) renderInsights();
    var trSec = document.getElementById('pp-trends');
    if (trSec && !trSec.classList.contains('pp-trends-hidden')) renderTrends();
  }

  async function handleEncryptedImportSubmit(e) {
    e.preventDefault();
    var fileInput = document.getElementById('pp-import-file');
    var pwEl = document.getElementById('pp-import-pw');
    var modeSel = document.getElementById('pp-import-mode');
    var confirmBox = document.getElementById('pp-import-confirm');
    var submitBtn = document.getElementById('pp-import-submit');

    var file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) {
      setEncStatus(t('import.chooseFirst'), true);
      return;
    }
    var mode = modeSel && modeSel.value === 'replace' ? 'replace' : 'merge';
    if (mode === 'replace' && !(confirmBox && confirmBox.checked)) {
      syncImportReplaceUI();
      setEncStatus(t('import.confirmBeforeReplace'), true);
      return;
    }
    var pw = pwEl ? pwEl.value : '';
    if (!pw) {
      setEncStatus(t('import.enterPassphrase'), true);
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      var text = await file.text();
      var envelope;
      try {
        envelope = JSON.parse(text);
      } catch (_parseErr) {
        setEncStatus(t('import.invalidExport'), true);
        return;
      }

      var envCheck = EXPORT_API.validateExportEnvelope(envelope, latestSettings.language);
      if (!envCheck.valid) {
        setEncStatus(envCheck.reasonKey ? t(envCheck.reasonKey) : (envCheck.reason || t('export.missingFields')), true);
        return;
      }

      setEncStatus(t('import.decrypting'), false);
      var decrypted = await CRYPTO_API.decryptEnvelope(envelope, pw);
      if (!decrypted || !decrypted.ok) {
        setEncStatus(t('import.wrongPassphrase'), true);
        return;
      }

      if (!decrypted.data || typeof decrypted.data !== 'object' || Array.isArray(decrypted.data) || !Array.isArray(decrypted.data.entries)) {
        setEncStatus(t('import.invalidExport'), true);
        return;
      }

      var validIncoming = [];
      var invalidCount = 0;
      for (var i = 0; i < decrypted.data.entries.length; i++) {
        var res = EXPORT_API.validateImportedEntry(decrypted.data.entries[i]);
        if (res.valid) validIncoming.push(res.entry);
        else invalidCount++;
      }

      // v1 files carry reflections only: leave pause_weekly_v1 untouched.
      // v2 files carry both reflections and weekly data: commit both keys together.
      var isV2 = envCheck.version === 2;
      var invalidSuffix = invalidCount > 0 ? t('import.invalidSuffix', { n: invalidCount }) : '';

      if (mode === 'replace') {
        if (isV2) {
          var nextWeekly = EXPORT_API.normalizeWeeklyForReplace(decrypted.data.weekly);
          var replacePayload = {};
          replacePayload[STORE_KEY] = validIncoming;
          replacePayload[WEEKLY_KEY] = nextWeekly;
          await chrome.storage.local.set(replacePayload);
          allLog = validIncoming;
          weeklyState = WEEKLY_API.normalizeWeeklyState(nextWeekly);
          refreshLogViews();
          renderWeeklySection(new Date());
          setEncStatus(
            t('import.replacedBoth', { log: validIncoming.length, weekly: nextWeekly.weeks.length, suffix: invalidSuffix }),
            false
          );
        } else {
          await chrome.storage.local.set({ [STORE_KEY]: validIncoming });
          allLog = validIncoming;
          refreshLogViews();
          setEncStatus(t('import.replacedEntries', { log: validIncoming.length, suffix: invalidSuffix }), false);
        }
      } else {
        if (isV2) {
          var current = await chrome.storage.local.get([STORE_KEY, WEEKLY_KEY]);
          var existingLog = Array.isArray(current[STORE_KEY]) ? current[STORE_KEY] : [];
          var mergedEntries = EXPORT_API.mergeEntries(existingLog, validIncoming);
          var mergedWeekly = EXPORT_API.mergeWeekly(current[WEEKLY_KEY], decrypted.data.weekly);
          var mergePayload = {};
          mergePayload[STORE_KEY] = mergedEntries.merged;
          mergePayload[WEEKLY_KEY] = mergedWeekly.merged;
          await chrome.storage.local.set(mergePayload);
          allLog = mergedEntries.merged;
          weeklyState = WEEKLY_API.normalizeWeeklyState(mergedWeekly.merged);
          refreshLogViews();
          renderWeeklySection(new Date());
          setEncStatus(
            t('import.addedBoth', {
              log: mergedEntries.added,
              weekly: mergedWeekly.added,
              logSkipped: mergedEntries.skipped,
              weeklySkipped: mergedWeekly.skipped,
              suffix: invalidSuffix
            }),
            false
          );
        } else {
          var existing = await readLog();
          var mergedResult = EXPORT_API.mergeEntries(existing, validIncoming);
          await chrome.storage.local.set({ [STORE_KEY]: mergedResult.merged });
          allLog = mergedResult.merged;
          refreshLogViews();
          setEncStatus(
            t('import.addedEntries', { log: mergedResult.added, skipped: mergedResult.skipped, suffix: invalidSuffix }),
            false
          );
        }
      }

      var importForm = document.getElementById('pp-import-form');
      if (importForm) importForm.classList.add('pp-enc-hidden');
    } catch (_err) {
      setEncStatus(t('import.failed'), true);
    } finally {
      clearImportInputs();
      if (submitBtn) syncImportReplaceUI();
    }
  }

  function localDayKey(ts) {
    var d = new Date(ts);
    if (Number.isNaN(d.getTime())) return null;
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function roundOne(n) {
    return Math.round(n * 10) / 10;
  }

  function formatShift(v) {
    if (!Number.isFinite(v)) return '\u2014';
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

  function computeInsightsRaw(log) {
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

  // Fingerprint covers entry count, largest id, and largest timestamp
  // (comparing numeric `ts` numerically and ISO strings lexicographically)
  // plus today's local day key for streak accuracy.
  function insightsFingerprint(log) {
    var todayKey = localDayKey(Date.now()) || '';
    var list = Array.isArray(log) ? log : [];
    if (!list.length) return todayKey + ':0:::';
    var maxId = '';
    var maxTimeStr = '';
    var maxTsNum = -Infinity;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || typeof e !== 'object') continue;
      if (e.id != null) {
        var idStr = String(e.id);
        if (idStr > maxId) maxId = idStr;
      }
      if (e.updatedAt != null) {
        var uStr = String(e.updatedAt);
        if (uStr > maxTimeStr) maxTimeStr = uStr;
      } else if (e.createdAt != null) {
        var cStr = String(e.createdAt);
        if (cStr > maxTimeStr) maxTimeStr = cStr;
      }
      if (typeof e.ts === 'number' && isFinite(e.ts) && e.ts > maxTsNum) {
        maxTsNum = e.ts;
      }
    }
    var tsPart = maxTsNum === -Infinity ? '' : String(maxTsNum);
    return todayKey + ':' + list.length + ':' + maxId + ':' + maxTimeStr + ':' + tsPart;
  }

  var computeInsights = WEEKLY_API.memoizeBy(computeInsightsRaw, insightsFingerprint);

  function setInsightText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function renderFollowThroughSection(container, ft) {
    if (!container) return;
    var hasAnyCommitted = (ft.answered + ft.skipped + ft.pending) > 0;
    if (!hasAnyCommitted) {
      container.classList.add('pp-hidden');
      return;
    }

    var tileEl = document.getElementById('pp-ft-tile');
    var valueEl = document.getElementById('pp-ft-value');
    var breakdownEl = document.getElementById('pp-ft-breakdown');
    var pendingEl = document.getElementById('pp-ft-pending');
    var recentWrap = document.getElementById('pp-ft-recent-wrap');
    var recentList = document.getElementById('pp-ft-recent');

    if (valueEl) {
      if (ft.rate !== null) {
        var pct = Math.round(ft.rate * 100);
        var suffix = ' (' + ft.yes + ' of ' + ft.answered + ')';
        valueEl.innerHTML = esc(pct + '%') + '<span class="pp-followthrough-suffix pp-empty-note">' + esc(suffix) + '</span>';
        if (tileEl) tileEl.setAttribute('aria-label', t('insights.followedThroughAria', { value: pct + '%' + suffix }));
      } else {
        valueEl.textContent = '\u2014';
        if (tileEl) tileEl.setAttribute('aria-label', t('insights.followedThroughAriaEmpty'));
      }
    }

    if (breakdownEl) {
      breakdownEl.textContent = t('insights.breakdown', {
        yes: ft.yes,
        partially: ft.partially,
        no: ft.no,
        skipped: ft.skipped
      });
    }

    if (pendingEl) {
      if (ft.answered + ft.skipped === 0 && ft.pending > 0) {
        pendingEl.textContent = t(ft.pending === 1 ? 'insights.pendingOne' : 'insights.pendingMany', { n: ft.pending });
        pendingEl.classList.remove('pp-hidden');
      } else {
        pendingEl.textContent = '';
        pendingEl.classList.add('pp-hidden');
      }
    }

    if (recentWrap && recentList) {
      if (ft.recentAnswers.length > 0) {
        var items = [];
        for (var i = 0; i < ft.recentAnswers.length; i++) {
          var item = ft.recentAnswers[i];
          var label = WEEKLY_API.formatWeekOf(item.weekStart, latestSettings.language);
          var ans = WEEKLY_API.formatFollowUpAnswer({ answer: item.answer }, latestSettings.language);
          var line = label + ' \u2014 ' + ans + (item.note ? (' \u2014 ' + item.note) : '');
          items.push('<li title="' + esc(line) + '">' + esc(line) + '</li>');
        }
        recentList.innerHTML = items.join('');
        recentWrap.classList.remove('pp-hidden');
      } else {
        recentList.innerHTML = '';
        recentWrap.classList.add('pp-hidden');
      }
    }

    container.classList.remove('pp-hidden');
  }

  function renderInsights() {
    var emptyEl = document.getElementById('pp-insights-empty');
    var dataEl = document.getElementById('pp-insights-data');
    if (!allLog.length) {
      if (emptyEl) emptyEl.classList.remove('pp-hidden');
      if (dataEl) dataEl.classList.add('pp-hidden');
      return;
    }
    if (emptyEl) emptyEl.classList.add('pp-hidden');
    if (dataEl) dataEl.classList.remove('pp-hidden');
    var ins = computeInsights(allLog);
    setInsightText('pp-streak', ins.streak > 0 ? t('insights.streak', { n: ins.streak }) : t('insights.noStreak'));
    setInsightText('pp-stat-total', String(ins.total));
    setInsightText('pp-stat-days', String(ins.activeDays));
    setInsightText('pp-stat-reviewrate', ins.reviewRate + '%');
    setInsightText('pp-stat-changedrate', ins.changedRate === null ? '\u2014' : ins.changedRate + '%');
    setInsightText('pp-stat-confshift', ins.confShift === null ? '\u2014' : formatShift(ins.confShift) + ' (' + t(ins.confPairs === 1 ? 'insights.pairOne' : 'insights.pairMany', { n: ins.confPairs }) + ')');
    var tbody = document.getElementById('pp-mode-tbody');
    if (tbody) {
      var order = ['quick', 'deep', 'reflect', 'legacy'];
      var rows = [];
      for (var i = 0; i < order.length; i++) {
        var name = order[i];
        var r = ins.byMode[name];
        rows.push(
          '<tr><td>' + esc(t(name === 'legacy' ? 'mode.legacy' : 'mode.' + name)) + '</td><td>' + r.entries + '</td><td>' +
          (r.changedRate === null ? '\u2014' : r.changedRate + '%') + '</td><td>' +
          (r.confShift === null ? '\u2014' : formatShift(r.confShift)) + '</td></tr>'
        );
      }
      tbody.innerHTML = rows.join('');
    }
    var ftContainer = document.getElementById('pp-follow-through');
    // Not memoized: runs only on <= 52 weekly entries (negligible cost).
    renderFollowThroughSection(ftContainer, WEEKLY_API.computeFollowThrough(weeklyState.weeks, new Date()));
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
    var volumeText = t('trends.volume', { thisWeek: tr.volThis, prevWeek: tr.volPrev });
    if (tr.volPrev >= 1) {
      if (tr.delta > 0) volumeText += '\n' + t('trends.changePlus', { delta: tr.delta });
      else if (tr.delta < 0) volumeText += '\n' + t('trends.changeMinus', { delta: tr.delta });
      else volumeText += '\n' + t('trends.sameAsLast');
    }
    setInsightText('pp-trend-volume', volumeText);
    setInsightText('pp-trend-viewchanged', tr.hasReviews
      ? t('trends.changedViewPct', { pct: tr.viewChangedPct })
      : t('trends.changedViewNone'));
    var confText;
    if (!tr.hasConfRecent && !tr.hasConfAll) {
      confText = t('trends.startingNone');
    } else if (tr.hasConfRecent && tr.hasConfAll) {
      confText = t('trends.startingBoth', { recent: formatConfAvg(tr.confRecent), all: formatConfAvg(tr.confAll) });
    } else if (tr.hasConfRecent) {
      confText = t('trends.startingRecent', { recent: formatConfAvg(tr.confRecent) });
    } else {
      confText = t('trends.startingAll', { all: formatConfAvg(tr.confAll) });
    }
    setInsightText('pp-trend-conf', confText);
  }

  function handleClear() {
    readLog().then(function (log) {
      if (!log.length) return;
      var n = log.length;
      var msg = t(n === 1 ? 'clear.confirmOne' : 'clear.confirmMany', { n: n });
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
        renderWeeklySection(new Date());
      });
    }).catch(function (err) { console.warn('[Pause] clear failed', err); });
  }

  function applyPatchToSettings(base, patch) {
    var next = mergeSettings(base, SUPPORTED_HOSTS);
    if (!patch) return next;
    var keys = Object.keys(patch);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'sites' && patch.sites && typeof patch.sites === 'object') {
        var nextSites = Object.assign({}, next.sites);
        var siteKeys = Object.keys(patch.sites);
        for (var j = 0; j < siteKeys.length; j++) {
          var sk = siteKeys[j];
          if (typeof patch.sites[sk] === 'boolean') nextSites[sk] = patch.sites[sk];
        }
        next.sites = nextSites;
      } else {
        next[k] = patch[k];
      }
    }
    return next;
  }

  // Serialized read -> merge -> write so concurrent updates never clobber
  // unrelated settings fields or other per-site toggles.
  function writeSettings(patch) {
    settingsWriteQueue = settingsWriteQueue.then(function () {
      return chrome.storage.local.get(SETTINGS_KEY).then(function (data) {
        var next = applyPatchToSettings(data[SETTINGS_KEY], patch);
        return chrome.storage.local.set({ [SETTINGS_KEY]: next });
      });
    });
    return settingsWriteQueue;
  }

  function mergePendingPatch(patch) {
    if (!pendingSettingsPatch) pendingSettingsPatch = {};
    var keys = Object.keys(patch);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === 'sites' && patch.sites && typeof patch.sites === 'object') {
        if (!pendingSettingsPatch.sites) pendingSettingsPatch.sites = {};
        Object.assign(pendingSettingsPatch.sites, patch.sites);
      } else {
        pendingSettingsPatch[k] = patch[k];
      }
    }
  }

  // Synchronous flush helper so `pagehide` / `visibilitychange(hidden)` writes
  // the coalesced settings object immediately before the popup unloads.
  // If settings have not finished loading from storage yet, fall back to the
  // serialized read -> merge -> write path so stored values are never clobbered.
  function flushPendingSettingsWrite() {
    if (settingsWriteTimer) {
      clearTimeout(settingsWriteTimer);
      settingsWriteTimer = null;
    }
    if (!pendingSettingsPatch) return settingsWriteQueue;
    var patch = pendingSettingsPatch;
    pendingSettingsPatch = null;
    if (!settingsLoaded) {
      return writeSettings(patch);
    }
    latestSettings = applyPatchToSettings(latestSettings, patch);
    var snapshot = applyPatchToSettings(latestSettings, null);
    var p = chrome.storage.local.set({ [SETTINGS_KEY]: snapshot });
    settingsWriteQueue = settingsWriteQueue.then(function () { return p; });
    return p;
  }

  // Fixed 300ms coalescing window from the first toggle in a burst.
  // Subsequent toggles merge into `pendingSettingsPatch` without resetting the
  // timer, so rapid multi-toggle bursts produce a single storage.local.set.
  function scheduleSettingsWrite(patch) {
    latestSettings = applyPatchToSettings(latestSettings, patch);
    mergePendingPatch(patch);
    if (settingsWriteTimer) return;
    settingsWriteTimer = setTimeout(function () {
      settingsWriteTimer = null;
      flushPendingSettingsWrite().catch(function (err) {
        console.warn('[Pause] settings write failed', err);
      });
    }, SETTINGS_COALESCE_MS);
  }

  function setSwitchStateLabel(el, enabled) {
    if (el) el.textContent = enabled ? t('common.on') : t('common.off');
  }

  function setSecondaryControlsDisabled(disabled) {
    var defaultInput = document.getElementById('pp-default-others');
    var defaultRow = document.getElementById('pp-default-others-row');
    if (defaultInput) defaultInput.disabled = disabled;
    if (defaultRow) defaultRow.classList.toggle('is-disabled', disabled);
    var hosts = Object.keys(controlInputs);
    for (var i = 0; i < hosts.length; i++) {
      var entry = controlInputs[hosts[i]];
      if (entry.input) entry.input.disabled = disabled;
      if (entry.row) entry.row.classList.toggle('is-disabled', disabled);
    }
  }

  function buildSiteControls() {
    var container = document.getElementById('pp-site-list');
    if (!container) return;
    container.replaceChildren();
    controlInputs = {};
    for (var i = 0; i < SUPPORTED_HOST_ENTRIES.length; i++) {
      (function (item) {
        var inputId = 'pp-site-' + item.host.replace(/[^a-z0-9]+/gi, '-');
        var labelText = item.multiHost
          ? t('settings.pauseOnHost', { site: item.displayName, host: item.host })
          : t('settings.pauseOn', { site: item.displayName });

        var row = document.createElement('label');
        row.className = 'pp-control-row';
        row.setAttribute('for', inputId);

        var labelWrap = document.createElement('span');
        labelWrap.className = 'pp-control-label';
        var nameSpan = document.createElement('span');
        nameSpan.className = 'pp-control-name';
        nameSpan.textContent = item.displayName;
        var hostSpan = document.createElement('span');
        hostSpan.className = 'pp-control-host';
        hostSpan.textContent = item.host;
        labelWrap.appendChild(nameSpan);
        labelWrap.appendChild(hostSpan);

        var switchWrap = document.createElement('span');
        switchWrap.className = 'pp-switch-wrap';
        var stateSpan = document.createElement('span');
        stateSpan.className = 'pp-switch-state';
        stateSpan.setAttribute('aria-hidden', 'true');
        stateSpan.textContent = t('common.on');

        var input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('role', 'switch');
        input.id = inputId;
        input.className = 'pp-switch-input';
        input.setAttribute('aria-label', labelText);
        input.checked = true;
        input.addEventListener('change', function () {
          var enabled = input.checked;
          setSwitchStateLabel(stateSpan, enabled);
          var sitePatch = {};
          sitePatch[item.host] = enabled;
          scheduleSettingsWrite({ sites: sitePatch });
        });

        switchWrap.appendChild(stateSpan);
        switchWrap.appendChild(input);
        row.appendChild(labelWrap);
        row.appendChild(switchWrap);
        container.appendChild(row);
        controlInputs[item.host] = { input: input, row: row, state: stateSpan };
      })(SUPPORTED_HOST_ENTRIES[i]);
    }
  }

  function renderControls(s) {
    var masterInput = document.getElementById('pp-master-enabled');
    var masterState = document.getElementById('pp-master-state');
    var defaultInput = document.getElementById('pp-default-others');
    var defaultState = document.getElementById('pp-default-others-state');
    var masterOn = s.masterEnabled !== false;
    var defaultOn = s.defaultForOthers !== false;

    if (masterInput) masterInput.checked = masterOn;
    setSwitchStateLabel(masterState, masterOn);

    if (defaultInput) defaultInput.checked = defaultOn;
    setSwitchStateLabel(defaultState, defaultOn);

    var sites = s.sites || {};
    var hosts = Object.keys(controlInputs);
    for (var i = 0; i < hosts.length; i++) {
      var host = hosts[i];
      var enabled = Object.hasOwn(sites, host) ? !!sites[host] : defaultOn;
      var ctrl = controlInputs[host];
      if (ctrl.input) ctrl.input.checked = enabled;
      setSwitchStateLabel(ctrl.state, enabled);
    }

    setSecondaryControlsDisabled(!masterOn);
  }

  function applySettingsToUI(s) {
    document.getElementById('pp-frequency').value = s.frequency;
    document.getElementById('pp-mode').value = s.mode;
    document.getElementById('pp-focus').checked = s.focusMode;
    document.getElementById('pp-triage').checked = s.triage;
    document.getElementById('pp-coach').checked = s.coach;
    document.getElementById('pp-adaptive').checked = s.adaptive;
    var langSelect = document.getElementById('pp-language');
    if (langSelect) langSelect.value = SETTINGS_API.normalizeLanguage(s.language);
    renderControls(s);
  }

  function applyLanguage(language) {
    var code = SETTINGS_API.normalizeLanguage(language);
    globalThis.__vorrowLanguage = code;
    if (I18N && typeof I18N.applyToDocument === 'function') {
      I18N.applyToDocument(document, code);
    } else if (document.documentElement) {
      document.documentElement.lang = code;
    }
    document.title = t('app.title');
    var langSelect = document.getElementById('pp-language');
    if (langSelect) langSelect.value = code;
    buildSiteControls();
    renderControls(latestSettings);
    rebuildHostOptions();
    renderList();
    renderWeeklySection(new Date());
    var insSec = document.getElementById('pp-insights');
    if (insSec && !insSec.classList.contains('pp-insights-hidden')) renderInsights();
    var trSec = document.getElementById('pp-trends');
    if (trSec && !trSec.classList.contains('pp-trends-hidden')) renderTrends();
    if (typeof window.__vorrowApplyCoachLanguage === 'function') window.__vorrowApplyCoachLanguage();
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

  document.getElementById('pp-export-enc').addEventListener('click', openExportForm);
  document.getElementById('pp-import-enc').addEventListener('click', openImportForm);
  document.getElementById('pp-clear').addEventListener('click', handleClear);
  document.getElementById('pp-export-cancel').addEventListener('click', function () {
    closeEncForms(true);
  });
  document.getElementById('pp-import-cancel').addEventListener('click', function () {
    closeEncForms(true);
  });
  document.getElementById('pp-export-form').addEventListener('submit', handleEncryptedExportSubmit);
  document.getElementById('pp-import-form').addEventListener('submit', handleEncryptedImportSubmit);
  document.getElementById('pp-import-pick').addEventListener('click', function () {
    var input = document.getElementById('pp-import-file');
    if (input) {
      input.value = '';
      input.click();
    }
  });
  var importFileInput = document.getElementById('pp-import-file');
  if (importFileInput) {
    importFileInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      var nameEl = document.getElementById('pp-import-file-name');
      if (nameEl) nameEl.textContent = file ? file.name : t('common.noFileSelected');
    });
  }
  var importModeSel = document.getElementById('pp-import-mode');
  if (importModeSel) importModeSel.addEventListener('change', syncImportReplaceUI);
  var importConfirmBox = document.getElementById('pp-import-confirm');
  if (importConfirmBox) importConfirmBox.addEventListener('change', syncImportReplaceUI);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var onboardingOverlay = document.getElementById('pp-onboarding');
    if (onboardingOverlay && !onboardingOverlay.classList.contains('pp-hidden')) return;
    var exportForm = document.getElementById('pp-export-form');
    var importForm = document.getElementById('pp-import-form');
    var exportOpen = !!(exportForm && !exportForm.classList.contains('pp-enc-hidden'));
    var importOpen = !!(importForm && !importForm.classList.contains('pp-enc-hidden'));
    if (exportOpen || importOpen) {
      closeEncForms(true);
    }
  });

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

  var languageSelect = document.getElementById('pp-language');
  if (languageSelect) {
    languageSelect.addEventListener('change', function (e) {
      var code = SETTINGS_API.normalizeLanguage(e.target.value);
      scheduleSettingsWrite({ language: code });
      applyLanguage(code);
      console.log('[Pause] language set to ' + code);
    });
  }

  document.getElementById('pp-frequency').addEventListener('change', function (e) {
    var freq = e.target.value;
    scheduleSettingsWrite({ frequency: freq });
    if (freq === 'day') chrome.storage.local.remove(DAY_GATE_KEY);
    if (freq === 'session') chrome.storage.session.remove(SESSION_GATE_KEY).catch(function () {});
    console.log('[Pause] frequency set to ' + freq);
  });

  document.getElementById('pp-mode').addEventListener('change', function (e) {
    var mode = e.target.value;
    scheduleSettingsWrite({ mode: mode });
    console.log('[Pause] mode set to ' + mode);
  });

  document.getElementById('pp-focus').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    scheduleSettingsWrite({ focusMode: enabled });
    console.log('[Pause] focus mode ' + (enabled ? 'on' : 'off'));
  });

  document.getElementById('pp-triage').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    scheduleSettingsWrite({ triage: enabled });
    console.log('[Pause] triage ' + (enabled ? 'on' : 'off'));
  });

  document.getElementById('pp-coach').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    scheduleSettingsWrite({ coach: enabled });
    console.log('[Pause] coach ' + (enabled ? 'on' : 'off'));
  });

  document.getElementById('pp-adaptive').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    scheduleSettingsWrite({ adaptive: enabled });
    console.log('[Pause] adaptive panel ' + (enabled ? 'on' : 'off'));
  });

  buildSiteControls();

  var masterToggle = document.getElementById('pp-master-enabled');
  if (masterToggle) {
    masterToggle.addEventListener('change', function (e) {
      var enabled = e.target.checked;
      setSwitchStateLabel(document.getElementById('pp-master-state'), enabled);
      // Disabling secondary controls must not alter their stored/checked values.
      setSecondaryControlsDisabled(!enabled);
      scheduleSettingsWrite({ masterEnabled: enabled });
    });
  }

  var defaultOthersToggle = document.getElementById('pp-default-others');
  if (defaultOthersToggle) {
    defaultOthersToggle.addEventListener('change', function (e) {
      var enabled = e.target.checked;
      setSwitchStateLabel(document.getElementById('pp-default-others-state'), enabled);
      scheduleSettingsWrite({ defaultForOthers: enabled });
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushPendingSettingsWrite();
  });
  window.addEventListener('pagehide', function () {
    flushPendingSettingsWrite();
  });

  document.getElementById('pp-reset-gate').addEventListener('click', function () {
    resetGate().then(function () {
      console.log('[Pause] gate reset');
    });
  });

  // Single serialized read -> merge -> write path for pause_weekly_v1.
  // Called only from Weekly Reflection UI event handlers (save/skip).
  // Never writes on popup open and never touches pause_log_v1 or pause_settings_v1.
  function saveWeeklyState(mutator) {
    weeklyWriteQueue = weeklyWriteQueue.then(function () {
      return chrome.storage.local.get(WEEKLY_KEY).then(function (data) {
        var current = WEEKLY_API.normalizeWeeklyState(data[WEEKLY_KEY]);
        var next = mutator(current);
        var capped = {
          schemaVersion: WEEKLY_API.SCHEMA_VERSION,
          weeks: WEEKLY_API.truncateWeeks(next.weeks, WEEKLY_API.MAX_WEEKS)
        };
        return chrome.storage.local.set({ [WEEKLY_KEY]: capped }).then(function () {
          weeklyState = capped;
          return capped;
        });
      });
    });
    return weeklyWriteQueue;
  }

  function announceWeeklyStatus(msg) {
    var el = document.getElementById('pp-weekly-status');
    if (!el) return;
    el.textContent = '';
    setTimeout(function () { el.textContent = msg; }, 10);
  }

  function weeklyStatusPill(vc) {
    if (vc === 'changed') return '<span class="pp-flag changed">' + esc(t('flags.weeklyChanged')) + '</span>';
    if (vc === 'not_changed') return '<span class="pp-flag same">' + esc(t('flags.weeklySame')) + '</span>';
    return '<span class="pp-flag unreviewed">' + esc(t('flags.weeklyUnreviewed')) + '</span>';
  }

  function updateWeeklySaveState() {
    var ta = document.getElementById('pp-weekly-commitment');
    var saveBtn = document.getElementById('pp-weekly-save');
    var countEl = document.getElementById('pp-weekly-charcount');
    if (!ta) return;
    var val = ta.value || '';
    if (saveBtn) saveBtn.disabled = val.trim().length === 0;
    if (countEl) countEl.textContent = val.length + '/' + WEEKLY_API.COMMITMENT_MAX_CHARS;
  }

  function renderPastCommitments() {
    var sec = document.getElementById('pp-past-commitments');
    var list = document.getElementById('pp-past-commitments-list');
    if (!sec || !list) return;
    var items = WEEKLY_API.getPastCommittedWeeks(weeklyState, WEEKLY_API.PAST_COMMITMENTS_LIMIT);
    if (!items.length) {
      sec.classList.add('pp-hidden');
      list.innerHTML = '';
      return;
    }
    var html = [];
    for (var i = 0; i < items.length; i++) {
      var w = items[i];
      var weekLabel = WEEKLY_API.formatWeekOf(w.weekStart, latestSettings.language);
      var text = String(w.commitment || '').replace(/\s+/g, ' ').trim();
      var answerLabel = WEEKLY_API.formatFollowUpAnswer(w.followUp, latestSettings.language);
      var line = t('weekly.weekOf', { week: weekLabel }) + ' \u2014 ' + text + ' \u2014 ' + answerLabel;
      var noteHtml = '';
      if (w.followUp && w.followUp.note) {
        var noteText = String(w.followUp.note).replace(/\s+/g, ' ').trim();
        if (noteText) {
          noteHtml = '<div class="pp-past-note" title="' + esc(noteText) + '">' + esc(noteText) + '</div>';
        }
      }
      html.push(
        '<li><div class="pp-past-line" title="' + esc(line) + '"><span class="pp-past-week">' +
        esc(t('weekly.weekOf', { week: weekLabel })) + '</span> \u2014 ' + esc(text) + ' \u2014 <span class="pp-past-answer">' +
        esc(answerLabel) + '</span></div>' + noteHtml + '</li>'
      );
    }
    list.innerHTML = html.join('');
    sec.classList.remove('pp-hidden');
  }

  function findAnsweredFollowUpThisWeek(state, currentWeekStart) {
    if (!state || !Array.isArray(state.weeks) || !currentWeekStart) return null;
    var best = null;
    for (var i = 0; i < state.weeks.length; i++) {
      var w = state.weeks[i];
      if (!w || w.weekStart >= currentWeekStart) continue;
      if (!w.followUp || !w.followUp.answeredAt) continue;
      if (WEEKLY_API.getWeekStart(w.followUp.answeredAt) === currentWeekStart) {
        if (!best || w.followUp.answeredAt > best.followUp.answeredAt) {
          best = w;
        }
      }
    }
    return best;
  }

  function resetFollowUpSelectionUI() {
    selectedFollowUpAnswer = null;
    var card = document.getElementById('pp-followup');
    if (card) {
      var btns = card.querySelectorAll('.pp-followup-btn[data-answer]');
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].getAttribute('data-answer') !== 'skipped') {
          btns[i].setAttribute('aria-pressed', 'false');
        }
      }
    }
    var noteWrap = document.getElementById('pp-followup-note-wrap');
    var noteInput = document.getElementById('pp-followup-note');
    var actionsWrap = document.getElementById('pp-followup-actions');
    var saveBtn = document.getElementById('pp-followup-save');
    if (noteWrap) noteWrap.classList.add('pp-hidden');
    if (noteInput) noteInput.value = '';
    if (actionsWrap) actionsWrap.classList.add('pp-hidden');
    if (saveBtn) saveBtn.disabled = true;
  }

  function selectFollowUpAnswer(answer) {
    if (answer !== 'yes' && answer !== 'partially' && answer !== 'no') return;
    selectedFollowUpAnswer = answer;
    var card = document.getElementById('pp-followup');
    if (card) {
      var btns = card.querySelectorAll('.pp-followup-btn[data-answer]');
      for (var i = 0; i < btns.length; i++) {
        var btnAns = btns[i].getAttribute('data-answer');
        if (btnAns !== 'skipped') {
          btns[i].setAttribute('aria-pressed', btnAns === answer ? 'true' : 'false');
        }
      }
    }
    var noteWrap = document.getElementById('pp-followup-note-wrap');
    var actionsWrap = document.getElementById('pp-followup-actions');
    var saveBtn = document.getElementById('pp-followup-save');
    if (noteWrap) noteWrap.classList.remove('pp-hidden');
    if (actionsWrap) actionsWrap.classList.remove('pp-hidden');
    if (saveBtn) saveBtn.disabled = false;
  }

  function renderFollowUpSection(nowInput) {
    var card = document.getElementById('pp-followup');
    var summary = document.getElementById('pp-followup-summary');
    if (!card) return;
    var now = nowInput instanceof Date ? nowInput : new Date();
    var currentWeekStart = WEEKLY_API.getWeekStart(now);
    var target = WEEKLY_API.findFollowUpTarget(weeklyState.weeks, currentWeekStart);

    if (target) {
      if (followUpTargetWeekStart !== target.weekStart) {
        followUpTargetWeekStart = target.weekStart;
        resetFollowUpSelectionUI();
      }
      var textEl = document.getElementById('pp-followup-text');
      var dateEl = document.getElementById('pp-followup-date');
      if (textEl) textEl.textContent = target.commitment;
      if (dateEl) {
        var dateLabel = WEEKLY_API.formatShortDate(target.committedAt || target.weekStart, latestSettings.language);
        dateEl.textContent = dateLabel ? t('weekly.setOn', { date: dateLabel }) : '';
      }
      if (summary) {
        summary.textContent = '';
        summary.classList.add('pp-hidden');
      }
      card.classList.remove('pp-hidden');
      return;
    }

    followUpTargetWeekStart = null;
    resetFollowUpSelectionUI();
    card.classList.add('pp-hidden');

    if (summary) {
      var answered = findAnsweredFollowUpThisWeek(weeklyState, currentWeekStart);
      if (answered && answered.followUp) {
        summary.textContent = t('weekly.youAnswered', { answer: WEEKLY_API.formatFollowUpAnswer(answered.followUp, latestSettings.language) });
        summary.classList.remove('pp-hidden');
      } else {
        summary.textContent = '';
        summary.classList.add('pp-hidden');
      }
    }
  }

  function persistFollowUpAnswer(answer, note) {
    if (!followUpTargetWeekStart || !WEEKLY_API.validateFollowUpAnswer(answer)) return;
    var targetWeek = followUpTargetWeekStart;
    var now = new Date();
    var cleanNote = (answer === 'skipped') ? null : note;
    saveWeeklyState(function (current) {
      return {
        schemaVersion: WEEKLY_API.SCHEMA_VERSION,
        weeks: WEEKLY_API.recordFollowUp(current.weeks, targetWeek, answer, cleanNote, now)
      };
    }).then(function () {
      followUpTargetWeekStart = null;
      resetFollowUpSelectionUI();
      renderWeeklySection(now);
      var insSec = document.getElementById('pp-insights');
      if (insSec && !insSec.classList.contains('pp-insights-hidden')) renderInsights();
      announceWeeklyStatus(t('weekly.followupSaved', { answer: WEEKLY_API.formatFollowUpAnswer({ answer: answer }, latestSettings.language) }));
    }).catch(function (err) {
      console.warn('[Pause] follow-up save failed', err);
      announceWeeklyStatus(t('weekly.couldNotFollowup'));
    });
  }

  function renderWeeklySection(nowInput) {
    var reflSec = document.getElementById('pp-weekly-reflection');
    var commSec = document.getElementById('pp-weekly-committed');
    var insFooter = document.getElementById('pp-insights-footer');
    if (!reflSec || !commSec) return;

    var now = nowInput instanceof Date ? nowInput : new Date();
    var weekStart = WEEKLY_API.getWeekStart(now);
    var existing = WEEKLY_API.findWeekEntry(weeklyState, weekStart);
    var isCommitted = !!(existing && existing.committedAt && existing.commitment);
    var isSkipped = !!(existing && existing.skippedAt && !isCommitted);
    var eligible = WEEKLY_API.isRitualEligible(weeklyState, allLog, now);
    var showReflection = eligible || (weeklyReopened && isSkipped);

    renderFollowUpSection(now);
    renderPastCommitments();
    updateExportEmptyNote();

    if (insFooter) {
      if (isSkipped && !weeklyReopened) insFooter.classList.remove('pp-hidden');
      else insFooter.classList.add('pp-hidden');
    }

    if (isCommitted) {
      reflSec.classList.add('pp-hidden');
      var textEl = document.getElementById('pp-weekly-committed-text');
      var dateEl = document.getElementById('pp-weekly-committed-date');
      if (textEl) textEl.textContent = existing.commitment;
      if (dateEl) dateEl.textContent = t('weekly.setOn', { date: WEEKLY_API.formatShortDate(existing.committedAt, latestSettings.language) });
      commSec.classList.remove('pp-hidden');
      return;
    }

    commSec.classList.add('pp-hidden');
    if (!showReflection) {
      reflSec.classList.add('pp-hidden');
      return;
    }

    var ins = computeInsights(allLog);
    var stats = WEEKLY_API.computeWeekStats(allLog, weekStart, now, ins.streak);
    var topReason = WEEKLY_API.getTopReason(stats.reasonCounts);
    var highlight = WEEKLY_API.pickHighlight(allLog, weekStart);

    var rangeEl = document.getElementById('pp-weekly-range');
    if (rangeEl) rangeEl.textContent = WEEKLY_API.formatWeekRange(weekStart, latestSettings.language);

    var statsEl = document.getElementById('pp-weekly-stats');
    if (statsEl) {
      var reasonLabel = topReason ? esc(topReason.tag) : esc(t('weekly.noReasons'));
      statsEl.innerHTML = [
        '<span><strong>' + esc(t('weekly.statsReflections')) + '</strong> ' + stats.total + '</span>',
        '<span><strong>' + esc(t('weekly.statsChangeRate')) + '</strong> ' + stats.changeRate + '%</span>',
        '<span><strong>' + esc(t('weekly.statsTopReason')) + '</strong> ' + reasonLabel + '</span>'
      ].join('');
    }

    var hlEl = document.getElementById('pp-weekly-highlight');
    if (hlEl) {
      if (highlight) {
        var plat = WEEKLY_API.getEntryPlatform(highlight) || t('weekly.unknownSite');
        var thought = WEEKLY_API.getEntryThought(highlight);
        var vc = WEEKLY_API.getEntryViewChanged(highlight);
        hlEl.innerHTML = [
          '<div class="pp-weekly-highlight-meta">',
          '  <span class="pp-weekly-highlight-platform">' + esc(plat) + '</span>',
          '  ' + weeklyStatusPill(vc),
          '</div>',
          '<p class="pp-weekly-highlight-text">' + esc(thought) + '</p>'
        ].join('');
        hlEl.classList.remove('pp-hidden');
      } else {
        hlEl.innerHTML = '';
        hlEl.classList.add('pp-hidden');
      }
    }

    var skipBtn = document.getElementById('pp-weekly-skip');
    if (skipBtn) {
      if (isSkipped) {
        skipBtn.disabled = true;
        skipBtn.textContent = t('weekly.skipped');
      } else {
        skipBtn.disabled = false;
        skipBtn.textContent = t('weekly.skipWeek');
      }
    }

    updateWeeklySaveState();
    reflSec.classList.remove('pp-hidden');
  }

  function handleWeeklySave() {
    var ta = document.getElementById('pp-weekly-commitment');
    if (!ta) return;
    var text = ta.value.trim().slice(0, WEEKLY_API.COMMITMENT_MAX_CHARS);
    if (!text) return;
    var now = new Date();
    var nowIso = now.toISOString();
    var weekStart = WEEKLY_API.getWeekStart(now);
    var ins = computeInsights(allLog);
    saveWeeklyState(function (current) {
      var existing = WEEKLY_API.findWeekEntry(current, weekStart);
      var entry = WEEKLY_API.buildWeekEntry(existing, weekStart, allLog, now, ins.streak);
      entry.commitment = text;
      entry.committedAt = nowIso;
      entry.viewedAt = entry.viewedAt || nowIso;
      return {
        schemaVersion: WEEKLY_API.SCHEMA_VERSION,
        weeks: WEEKLY_API.appendOrUpdateWeek(current.weeks, entry)
      };
    }).then(function () {
      ta.value = '';
      weeklyReopened = false;
      renderWeeklySection(now);
      var insSec = document.getElementById('pp-insights');
      if (insSec && !insSec.classList.contains('pp-insights-hidden')) renderInsights();
      announceWeeklyStatus(t('weekly.saved'));
    }).catch(function (err) {
      console.warn('[Pause] weekly save failed', err);
      announceWeeklyStatus(t('weekly.couldNotSave'));
    });
  }

  function handleWeeklySkip() {
    var now = new Date();
    var nowIso = now.toISOString();
    var weekStart = WEEKLY_API.getWeekStart(now);
    var ins = computeInsights(allLog);
    saveWeeklyState(function (current) {
      var existing = WEEKLY_API.findWeekEntry(current, weekStart);
      var entry = WEEKLY_API.buildWeekEntry(existing, weekStart, allLog, now, ins.streak);
      entry.skippedAt = nowIso;
      entry.viewedAt = entry.viewedAt || nowIso;
      return {
        schemaVersion: WEEKLY_API.SCHEMA_VERSION,
        weeks: WEEKLY_API.appendOrUpdateWeek(current.weeks, entry)
      };
    }).then(function () {
      weeklyReopened = false;
      renderWeeklySection(now);
      var insSec = document.getElementById('pp-insights');
      if (insSec && !insSec.classList.contains('pp-insights-hidden')) renderInsights();
      announceWeeklyStatus(t('weekly.skippedAnnounce'));
    }).catch(function (err) {
      console.warn('[Pause] weekly skip failed', err);
      announceWeeklyStatus(t('weekly.couldNotSkip'));
    });
  }

  function initFollowUpEvents() {
    var card = document.getElementById('pp-followup');
    if (!card) return;
    var btns = card.querySelectorAll('.pp-followup-btn[data-answer]');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var answer = btn.getAttribute('data-answer');
          if (answer === 'skipped') {
            persistFollowUpAnswer('skipped', null);
          } else {
            selectFollowUpAnswer(answer);
          }
        });
      })(btns[i]);
    }
    var saveBtn = document.getElementById('pp-followup-save');
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        if (!selectedFollowUpAnswer) return;
        var noteInput = document.getElementById('pp-followup-note');
        var rawNote = noteInput ? noteInput.value.slice(0, WEEKLY_API.FOLLOW_UP_NOTE_MAX_CHARS) : '';
        persistFollowUpAnswer(selectedFollowUpAnswer, rawNote);
      });
    }
    var changeBtn = document.getElementById('pp-followup-change');
    if (changeBtn) {
      changeBtn.addEventListener('click', function () {
        resetFollowUpSelectionUI();
      });
    }
  }

  function initWeeklyEvents() {
    var ta = document.getElementById('pp-weekly-commitment');
    var saveBtn = document.getElementById('pp-weekly-save');
    var skipBtn = document.getElementById('pp-weekly-skip');
    var reopenBtn = document.getElementById('pp-weekly-reopen');
    if (ta) {
      ta.addEventListener('input', updateWeeklySaveState);
      ta.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          e.stopPropagation();
        }
      });
    }
    if (saveBtn) saveBtn.addEventListener('click', handleWeeklySave);
    if (skipBtn) skipBtn.addEventListener('click', handleWeeklySkip);
    if (reopenBtn) {
      reopenBtn.addEventListener('click', function () {
        weeklyReopened = true;
        renderWeeklySection(new Date());
        var taEl = document.getElementById('pp-weekly-commitment');
        if (taEl) taEl.focus();
      });
    }
  }

  function normalizeOnboardingState(raw) {
    return {
      seen: !!(raw && typeof raw === 'object' && !Array.isArray(raw) && raw.seen === true)
    };
  }

  // First-run rule: show onboarding only when `seen` is false AND the log is
  // empty. Existing users upgrading with entries get `seen: true` silently.
  function isFirstRun(logEntries, onboardingState) {
    var list = Array.isArray(logEntries) ? logEntries : [];
    return !normalizeOnboardingState(onboardingState).seen && list.length === 0;
  }

  function setOnboardingSeen() {
    return chrome.storage.local.set({ [ONBOARDING_KEY]: { seen: true } }).catch(function (err) {
      console.warn('[Pause] onboarding save failed', err);
    });
  }

  function focusFirstPopupControl() {
    var focusable = document.querySelector(
      'body button:not([disabled]):not(.pp-onboarding-dismiss), body select:not([disabled]), body input:not([disabled]):not([type="file"])'
    );
    if (focusable && focusable.offsetParent !== null && typeof focusable.focus === 'function') {
      focusable.focus();
    } else if (document.body && typeof document.body.focus === 'function') {
      document.body.focus();
    }
  }

  function dismissOnboarding() {
    var overlay = document.getElementById('pp-onboarding');
    if (!overlay || overlay.classList.contains('pp-hidden')) return;
    overlay.classList.add('pp-hidden');
    setOnboardingSeen();
    focusFirstPopupControl();
  }

  function renderOnboarding(logEntries, onboardingRaw) {
    var overlay = document.getElementById('pp-onboarding');
    if (!overlay) return;
    var state = normalizeOnboardingState(onboardingRaw);
    if (!state.seen && Array.isArray(logEntries) && logEntries.length > 0) {
      // Upgrade path: existing user already has reflections; mark seen silently.
      overlay.classList.add('pp-hidden');
      setOnboardingSeen();
      return;
    }
    if (isFirstRun(logEntries, state)) {
      overlay.classList.remove('pp-hidden');
      var btn = document.getElementById('pp-onboarding-dismiss');
      if (btn) btn.focus();
    } else {
      overlay.classList.add('pp-hidden');
    }
  }

  function initOnboardingEvents() {
    var btn = document.getElementById('pp-onboarding-dismiss');
    if (btn) btn.addEventListener('click', dismissOnboarding);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var overlay = document.getElementById('pp-onboarding');
      if (overlay && !overlay.classList.contains('pp-hidden')) {
        dismissOnboarding();
      }
    });
  }

  initOnboardingEvents();
  initFollowUpEvents();
  initWeeklyEvents();

  if (window.__vorrowDebug) {
    window.__vorrowStorageAudit = async function () {
      var getBytes = (chrome.storage.local && typeof chrome.storage.local.getBytesInUse === 'function')
        ? function (key) { return chrome.storage.local.getBytesInUse(key); }
        : function () { return Promise.resolve(0); };
      var res = await Promise.all([
        getBytes(STORE_KEY),
        getBytes(WEEKLY_KEY),
        getBytes(SETTINGS_KEY),
        chrome.storage.local.get([STORE_KEY, WEEKLY_KEY])
      ]);
      var raw = res[3] || {};
      var logArr = Array.isArray(raw[STORE_KEY]) ? raw[STORE_KEY] : [];
      var wkObj = raw[WEEKLY_KEY];
      var wkArr = (wkObj && Array.isArray(wkObj.weeks)) ? wkObj.weeks : [];
      return {
        logBytes: res[0] || 0,
        weeklyBytes: res[1] || 0,
        settingsBytes: res[2] || 0,
        logCount: logArr.length,
        weeklyCount: wkArr.length
      };
    };
  }

  // Batched popup init read: fetch every key needed on popup open in one call
  // and distribute slices via function parameters (no shared global cache).
  // To reset onboarding for testing: delete `pause_onboarding_v1` in DevTools
  // Extension Storage (with an empty log) and reload the popup.
  chrome.storage.local.get([STORE_KEY, SETTINGS_KEY, WEEKLY_KEY, COACH_KEY, ONBOARDING_KEY]).then(function (data) {
    var d = data || {};
    latestSettings = mergeSettings(d[SETTINGS_KEY], SUPPORTED_HOSTS);
    settingsLoaded = true;
    applySettingsToUI(latestSettings);
    allLog = Array.isArray(d[STORE_KEY]) ? d[STORE_KEY] : [];
    weeklyState = WEEKLY_API.normalizeWeeklyState(d[WEEKLY_KEY]);
    rebuildHostOptions();
    applyLanguage(latestSettings.language);
    renderOnboarding(allLog, d[ONBOARDING_KEY]);
    if (typeof window.__vorrowInitCoach === 'function') {
      var initCoachFn = window.__vorrowInitCoach;
      delete window.__vorrowInitCoach;
      initCoachFn(d[COACH_KEY]);
    }
  }).catch(function (err) {
    console.warn('[Pause] popup read failed', err);
  });
})();

(function () {
  const STORE_KEY = 'pause_log_v1';
  const COACH_KEY = 'pause_coach_v1';
  const I18N = globalThis.VorrowI18n;

  function ct(key, vars, language) {
    if (!I18N) return key;
    var code = I18N.normalizeLanguage(language || globalThis.__vorrowLanguage || 'en');
    return I18N.t(key, vars, code);
  }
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
      hintKey: 'coach.hint.custom'
    },
    openai: {
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
      hintKey: 'coach.hint.openai'
    },
    openrouter: {
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      model: 'openai/gpt-4o-mini',
      hintKey: 'coach.hint.openrouter'
    },
    ollama: {
      endpoint: 'http://localhost:11434/v1/chat/completions',
      model: 'llama3.1',
      hintKey: 'coach.hint.ollama'
    },
    lmstudio: {
      endpoint: 'http://localhost:1234/v1/chat/completions',
      model: 'local-model',
      hintKey: 'coach.hint.lmstudio'
    },
    local: {
      endpoint: '',
      model: 'gemini-nano',
      hintKey: 'coach.hint.local'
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
    if (hint) hint.textContent = ct(p.hintKey);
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

  function localUnavailableMessage(browserOverride, language) {
    var b = typeof browserOverride === 'string' && browserOverride
      ? browserOverride
      : ((globalThis.VorrowBrowser && typeof globalThis.VorrowBrowser.detectBrowser === 'function')
        ? globalThis.VorrowBrowser.detectBrowser()
        : 'chrome');
    if (typeof ct === 'function') {
      return ct(b === 'firefox' ? 'coach.localUnavailableFirefox' : 'coach.localUnavailableChrome', null, language);
    }
    if (b === 'firefox') {
      return 'Coach unavailable in local mode on Firefox. On-device mode requires Chrome\u2019s built-in AI. Click "Set up coach" above to configure an OpenAI-compatible endpoint.';
    }
    return 'Chrome built-in AI is not available on this device. Click "Set up coach" above or choose another preset.';
  }

  async function runLocalCoach(log) {
    var api = localModelApi();
    var avail = await localModelAvailability();
    if (!api || avail === 'unavailable') {
      setCoachStatus(ct('coach.statusLocalUnavailable'));
      setCoachAnswer('<div>' + coachEsc(localUnavailableMessage()) + '</div>');
      return;
    }
    setCoachStatus(avail === 'available' ? ct('coach.statusLocalAsking') : ct('coach.statusLocalPreparing'));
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
      setCoachAnswer('<div>' + coachEsc(text || ct('coach.emptyResponse')).replace(/\n/g, '<br>') + '</div>');
      setCoachStatus(ct('coach.statusLocalDone'));
    } catch (err) {
      var name = err && err.name ? String(err.name) : '';
      if (isAbortError(err)) {
        setCoachStatus(ct('coach.statusTimedOut'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.localTimeout')) + '</div>');
      } else if (name === 'NotAllowedError') {
        setCoachStatus(ct('coach.statusLocalNeedsClick'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.localNeedsClick')) + '</div>');
      } else if (stage === 'create') {
        setCoachStatus(ct('coach.statusLocalDownloadFailed'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.localPrepareFailed', { error: err && err.message ? err.message : ct('coach.unknownError') })) + '</div>');
      } else {
        setCoachStatus(ct('coach.statusLocalError'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.localFailed', { error: err && err.message ? err.message : ct('coach.unknownError') })) + '</div>');
      }
    } finally {
      if (timer) clearTimeout(timer);
      if (session && typeof session.destroy === 'function') {
        try { session.destroy(); } catch (destroyErr) { /* session already closed */ }
      }
    }
  }

  function coachEndpointAllowed(endpoint) {
    var raw = String(endpoint || '').trim();
    if (!raw) return false;
    var parsed;
    try {
      parsed = new URL(raw);
    } catch (_err) {
      return false;
    }
    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:') {
      var host = parsed.hostname.toLowerCase();
      return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    }
    return false;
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
        body: JSON.stringify(body),
        redirect: 'error'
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
      setCoachStatus(ct('coach.needThree'));
      return;
    }
    if (cfg.preset === 'local') {
      await runLocalCoach(log);
      return;
    }
    if (!cfg.endpoint) {
      setCoachStatus(ct('coach.setEndpoint'));
      return;
    }
    if (!coachEndpointAllowed(cfg.endpoint)) {
      setCoachStatus(ct('coach.endpointInvalid'));
      setCoachAnswer('');
      return;
    }
    setCoachStatus(ct('coach.asking'));
    setCoachAnswer('');
    try {
      var json = await postToEndpoint(cfg, buildCoachRequest(cfg, log));
      var text = (json.choices && json.choices[0] && json.choices[0].message &&
                  json.choices[0].message.content) || ct('coach.emptyResponse');
      setCoachAnswer('<div>' + coachEsc(text).replace(/\n/g, '<br>') + '</div>');
      setCoachStatus(ct('coach.done'));
    } catch (err) {
      if (isAbortError(err)) {
        setCoachStatus(ct('coach.statusTimedOut'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.requestTimedOut')) + '</div>');
      } else {
        setCoachStatus(ct('coach.error'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.couldNotReach', { message: err.message })) + '</div>');
      }
    }
  }

  async function testCoachConnection() {
    var cfg = await readCoach();
    if (cfg.preset === 'local') {
      setCoachStatus(ct('coach.checkingLocal'));
      var avail = await localModelAvailability();
      if (avail === 'available') {
        setCoachStatus(ct('coach.localAvailable'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.localReady')) + '</div>');
      } else if (avail === 'downloadable' || avail === 'downloading') {
        setCoachStatus(ct('coach.localDownloadNeeded'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.localDownloadNeededBody')) + '</div>');
      } else {
        setCoachStatus(ct('coach.localUnavailable'));
        setCoachAnswer('<div>' + coachEsc(localUnavailableMessage()) + '</div>');
      }
      return;
    }
    if (!cfg.endpoint) {
      setCoachStatus(ct('coach.setEndpoint'));
      return;
    }
    if (!coachEndpointAllowed(cfg.endpoint)) {
      setCoachStatus(ct('coach.endpointInvalid'));
      setCoachAnswer('');
      return;
    }
    setCoachStatus(ct('coach.testing'));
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
      setCoachStatus(text ? ct('coach.connectionOk') : ct('coach.connectionOkEmpty'));
    } catch (err) {
      if (isAbortError(err)) {
        setCoachStatus(ct('coach.statusTimedOut'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.testTimedOut')) + '</div>');
      } else {
        setCoachStatus(ct('coach.connectionFailed'));
        setCoachAnswer('<div>' + coachEsc(ct('coach.testFailed', { message: err.message })) + '</div>');
      }
    }
  }

  function initCoach(initialCoachSlice) {
    var presetEl = document.getElementById('pp-coach-preset');
    var ep = document.getElementById('pp-coach-endpoint');
    var modelEl = document.getElementById('pp-coach-model');
    var ky = document.getElementById('pp-coach-key');
    if (!ep || !ky) return;
    function localAvailabilityLabel(avail) {
      if (avail === 'available') return ct('coach.localAvailable');
      if (avail === 'downloadable' || avail === 'downloading') return ct('coach.localDownloadNeeded');
      return ct('coach.localUnavailable');
    }
    function applyCoachConfig(c) {
      if (presetEl) presetEl.value = c.preset || 'custom';
      ep.value = c.endpoint || '';
      if (modelEl) modelEl.value = c.model || 'gpt-4o-mini';
      ky.value = c.key || '';
      applyPresetUI(presetEl ? presetEl.value : 'custom');
      if ((c.preset || 'custom') === 'local') {
        localModelAvailability().then(function (avail) {
          setCoachStatus(localAvailabilityLabel(avail));
        });
      } else if (c.endpoint) {
        setCoachStatus(ct('coach.statusReady'));
      }
    }
    var raw = initialCoachSlice || {};
    applyCoachConfig({
      endpoint: raw.endpoint || '',
      key: raw.key || '',
      model: raw.model || 'gpt-4o-mini',
      preset: raw.preset || 'custom'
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
        setCoachStatus(ct('coach.statusSaved'));
      });
    });
    document.getElementById('pp-coach-test').addEventListener('click', function () {
      testCoachConnection();
    });
    document.getElementById('pp-coach-clear').addEventListener('click', function () {
      writeCoach({ key: '' }).then(function () {
        ky.value = '';
        setCoachStatus(ct('coach.statusKeyForgotten'));
      });
    });
    document.getElementById('pp-coach-run').addEventListener('click', function () {
      runCoach();
    });

    // Inline 4-step guided setup wizard (reuses pause_coach_v1 and coachEndpointAllowed).
    var wizardEl = document.getElementById('pp-coach-wizard');
    var controlsEl = document.getElementById('pp-coach-controls');
    var openBtn = document.getElementById('pp-coach-wizard-open');
    var cwEp = document.getElementById('pp-cw-endpoint');
    var cwModel = document.getElementById('pp-cw-model');
    var cwKey = document.getElementById('pp-cw-key');
    var cwErr = document.getElementById('pp-cw-error');
    var cwNext2 = document.getElementById('pp-cw-next-2');
    var cwSave = document.getElementById('pp-cw-save');
    var cwDoneMsg = document.getElementById('pp-cw-done-msg');
    var cwStepEls = [1, 2, 3, 4].map(function (n) { return document.getElementById('pp-cw-step-' + n); });
    var cwRadios = wizardEl ? wizardEl.querySelectorAll('input[name="pp-cw-provider"]') : [];
    var cwProvider = '';

    function showCwStep(stepNum) {
      for (var i = 0; i < cwStepEls.length; i++) {
        if (cwStepEls[i]) cwStepEls[i].classList.toggle('pp-hidden', i !== stepNum - 1);
      }
      if (cwErr) cwErr.textContent = '';
    }

    function syncCwSaveState() {
      var val = cwEp ? cwEp.value.trim() : '';
      if (!val) {
        if (cwSave) cwSave.disabled = true;
        if (cwErr) cwErr.textContent = '';
        return;
      }
      if (!coachEndpointAllowed(val)) {
        if (cwSave) cwSave.disabled = true;
        if (cwErr) cwErr.textContent = ct('coach.wizardUrlError');
        return;
      }
      if (cwSave) cwSave.disabled = false;
      if (cwErr) cwErr.textContent = '';
    }

    function closeWizard() {
      if (!wizardEl) return;
      wizardEl.classList.add('pp-hidden');
      if (controlsEl) controlsEl.classList.remove('pp-hidden');
      if (cwKey) cwKey.value = '';
      if (cwErr) cwErr.textContent = '';
      cwProvider = '';
      for (var i = 0; i < cwRadios.length; i++) cwRadios[i].checked = false;
      if (cwNext2) cwNext2.disabled = true;
      if (cwSave) cwSave.disabled = true;
    }

    function openWizard() {
      if (!wizardEl) return;
      cwProvider = '';
      for (var i = 0; i < cwRadios.length; i++) cwRadios[i].checked = false;
      if (cwEp) cwEp.value = '';
      if (cwModel) cwModel.value = '';
      if (cwKey) cwKey.value = '';
      if (cwNext2) cwNext2.disabled = true;
      if (cwSave) cwSave.disabled = true;
      if (controlsEl) controlsEl.classList.add('pp-hidden');
      wizardEl.classList.remove('pp-hidden');
      showCwStep(1);
    }

    if (openBtn && wizardEl) {
      openBtn.addEventListener('click', openWizard);
      document.getElementById('pp-cw-next-1').addEventListener('click', function () { showCwStep(2); });
      document.getElementById('pp-cw-back-2').addEventListener('click', function () { showCwStep(1); });
      document.getElementById('pp-cw-back-3').addEventListener('click', function () { showCwStep(2); });
      document.getElementById('pp-cw-next-2').addEventListener('click', function () {
        if (!cwProvider) return;
        if (cwModel) {
          cwModel.placeholder = cwProvider === 'ollama' ? 'llama3.1' : (cwProvider === 'openai' ? 'gpt-4o-mini' : ct('coach.modelPlaceholderWizard'));
        }
        showCwStep(3);
        syncCwSaveState();
      });
      ['pp-cw-cancel-1', 'pp-cw-cancel-2', 'pp-cw-cancel-3', 'pp-cw-done'].forEach(function (id) {
        var btn = document.getElementById(id);
        if (btn) btn.addEventListener('click', closeWizard);
      });
      for (var r = 0; r < cwRadios.length; r++) {
        cwRadios[r].addEventListener('change', function (ev) {
          cwProvider = ev.target.value;
          if (cwNext2) cwNext2.disabled = !cwProvider;
        });
      }
      if (cwEp) cwEp.addEventListener('input', syncCwSaveState);
      if (cwSave) {
        cwSave.addEventListener('click', function () {
          var endpointVal = cwEp ? cwEp.value.trim() : '';
          if (!endpointVal || !coachEndpointAllowed(endpointVal)) {
            syncCwSaveState();
            return;
          }
          var modelVal = cwModel ? cwModel.value.trim() : '';
          var keyVal = cwKey ? cwKey.value.trim() : '';
          var presetVal = (cwProvider === 'openai' || cwProvider === 'ollama' || cwProvider === 'custom') ? cwProvider : 'custom';
          writeCoach({
            endpoint: endpointVal,
            model: modelVal || (presetVal === 'ollama' ? 'llama3.1' : 'gpt-4o-mini'),
            key: keyVal,
            preset: presetVal
          }).then(function () {
            applyCoachConfig({
              endpoint: endpointVal,
              model: modelVal || (presetVal === 'ollama' ? 'llama3.1' : 'gpt-4o-mini'),
              key: keyVal,
              preset: presetVal
            });
            setCoachStatus(ct('coach.statusSaved'));
            if (cwDoneMsg) {
              cwDoneMsg.textContent = ct('coach.wizardDone', { endpoint: endpointVal });
            }
            showCwStep(4);
          });
        });
      }
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && wizardEl && !wizardEl.classList.contains('pp-hidden')) {
          ev.stopPropagation();
          closeWizard();
        }
      });
    }
    window.__vorrowApplyCoachLanguage = function () {
      var current = presetEl ? presetEl.value : 'custom';
      applyPresetUI(current);
    };
  }

  // Invoked by the batched popup init read so Coach avoids a separate storage.get.
  window.__vorrowInitCoach = initCoach;
})();
