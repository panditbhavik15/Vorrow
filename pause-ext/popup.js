(function () {
  const STORE_KEY = 'pause_log_v1';
  const SETTINGS_KEY = 'pause_settings_v1';
  const DAY_GATE_KEY = 'pause_day_gate_v1';
  const SESSION_GATE_KEY = 'pause_session_gate_v1';
  const PROMPT_MAX = 140;
  const EMPTY_HTML = 'No entries yet.<br>Send a prompt with a thought to see it here.';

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

  function renderEntry(e) {
    var thoughtHtml = '<div class="pp-thought"><b>First thought:</b> ' + esc(e.thought) + '</div>';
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
      '    <span>' + esc(e.host || '') + '</span>',
      '    <span>' + esc(relativeTime(e.ts)) + changedFlag(e.changed) + '</span>',
      '  </div>',
      '  <div class="pp-prompt">' + esc(truncate(e.prompt, PROMPT_MAX)) + '</div>',
      '  ' + thoughtHtml,
      '  ' + confHtml,
      '  ' + afterHtml,
      '</div>'
    ].join('');
  }

  function setButtonsEnabled(enabled) {
    var clear = document.getElementById('pp-clear');
    var exp = document.getElementById('pp-export');
    if (clear) clear.disabled = !enabled;
    if (exp) exp.disabled = !enabled;
  }

  function render(log) {
    var list = document.getElementById('pp-list');
    var count = document.getElementById('pp-count');
    if (!log || !log.length) {
      count.textContent = '';
      list.innerHTML = '<div class="pp-empty">' + EMPTY_HTML + '</div>';
      setButtonsEnabled(false);
      return;
    }
    var reversed = log.slice().reverse();
    count.textContent = reversed.length + (reversed.length === 1 ? ' entry' : ' entries');
    list.innerHTML = reversed.map(renderEntry).join('');
    setButtonsEnabled(true);
  }

  function readLog() {
    return chrome.storage.local.get(STORE_KEY).then(function (data) {
      return data[STORE_KEY] || [];
    });
  }

  function buildFilename() {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return 'pause-log-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
  }

  function handleExport() {
    readLog().then(function (log) {
      if (!log.length) return;
      var payload = { exportedAt: new Date().toISOString(), version: 1, count: log.length, entries: log };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = buildFilename();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      console.log('[Pause] exported ' + log.length + ' entries');
    }).catch(function (err) { console.warn('[Pause] export failed', err); });
  }

  function handleClear() {
    readLog().then(function (log) {
      if (!log.length) return;
      var n = log.length;
      var msg = 'Clear all ' + n + (n === 1 ? ' entry' : ' entries') + '?\n\nThis cannot be undone.';
      if (!window.confirm(msg)) return;
      return chrome.storage.local.remove(STORE_KEY).then(function () {
        console.log('[Pause] cleared ' + n + ' entries');
        render([]);
      });
    }).catch(function (err) { console.warn('[Pause] clear failed', err); });
  }

  function readSettings() {
    return chrome.storage.local.get(SETTINGS_KEY).then(function (data) {
      var s = data[SETTINGS_KEY] || {};
      return {
        frequency: s.frequency || 'every',
        triage: !!s.triage
      };
    });
  }

  function writeSettings(patch) {
    return readSettings().then(function (current) {
      var next = { frequency: current.frequency, triage: current.triage };
      if ('frequency' in patch) next.frequency = patch.frequency;
      if ('triage' in patch) next.triage = patch.triage;
      return chrome.storage.local.set({ [SETTINGS_KEY]: next });
    });
  }

  function resetGate() {
    return Promise.all([
      chrome.storage.local.remove(DAY_GATE_KEY),
      chrome.storage.session.remove(SESSION_GATE_KEY).catch(function () {})
    ]);
  }

  document.getElementById('pp-export').addEventListener('click', handleExport);
  document.getElementById('pp-clear').addEventListener('click', handleClear);

  document.getElementById('pp-frequency').addEventListener('change', function (e) {
    var freq = e.target.value;
    writeSettings({ frequency: freq }).then(function () {
      if (freq === 'day') return chrome.storage.local.remove(DAY_GATE_KEY);
      if (freq === 'session') return chrome.storage.session.remove(SESSION_GATE_KEY).catch(function () {});
    }).then(function () {
      console.log('[Pause] frequency set to ' + freq);
    });
  });

  document.getElementById('pp-triage').addEventListener('change', function (e) {
    var enabled = e.target.checked;
    writeSettings({ triage: enabled }).then(function () {
      console.log('[Pause] triage ' + (enabled ? 'on' : 'off'));
    });
  });

  document.getElementById('pp-reset-gate').addEventListener('click', function () {
    resetGate().then(function () {
      console.log('[Pause] gate reset');
    });
  });

  readSettings().then(function (s) {
    document.getElementById('pp-frequency').value = s.frequency;
    document.getElementById('pp-triage').checked = s.triage;
  });

  chrome.storage.local.get(STORE_KEY).then(function (data) {
    render(data[STORE_KEY] || []);
  }).catch(function (err) {
    console.warn('[Pause] popup read failed', err);
  });
})();
