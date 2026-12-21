(function () {
  var PS = window.VorrowStats;
  const STORE_KEY = 'pause_log_v1';
  const SETTINGS_KEY = 'pause_settings_v1';
  const DAY_GATE_KEY = 'pause_day_gate_v1';
  const SESSION_GATE_KEY = 'pause_session_gate_v1';
  const RECENT_LIMIT = 5;
  const EMPTY_MSG = 'No reflections yet \u2014 send a prompt to start.';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setTile(id, label, value) {
    var el = document.getElementById(id);
    if (el) el.setAttribute('aria-label', label + ': ' + value);
  }

  function formatPercent(rate) {
    if (typeof rate !== 'number' || !isFinite(rate)) return '0%';
    return Math.round(rate * 100) + '%';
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
    if (v === 'unsure') return 'unsure';
    return 'unreviewed';
  }

  function renderPlatforms(platformCounts) {
    var el = document.getElementById('pp-platforms');
    if (!el) return;
    var names = Object.keys(platformCounts || {});
    if (!names.length) {
      el.innerHTML = '<div class="pp-muted">No platforms yet.</div>';
      return;
    }
    names.sort(function (a, b) {
      var d = platformCounts[b] - platformCounts[a];
      if (d !== 0) return d;
      return a < b ? -1 : (a > b ? 1 : 0);
    });
    var max = platformCounts[names[0]] || 1;
    var rows = [];
    for (var i = 0; i < names.length; i++) {
      var name = names[i];
      var count = platformCounts[name];
      var pct = Math.max(1, Math.round(count / max * 100));
      rows.push(
        '<div class="pp-bar-row">' +
        '<span class="pp-bar-label">' + esc(name) + '</span>' +
        '<span class="pp-bar-track" aria-hidden="true"><span class="pp-bar-fill" style="width:' + pct + '%"></span></span>' +
        '<span class="pp-bar-count">' + count + '</span>' +
        '</div>'
      );
    }
    el.innerHTML = rows.join('');
  }

  function renderReasons(reasonCounts) {
    var el = document.getElementById('pp-reasons');
    if (!el) return;
    var order = {};
    for (var t = 0; t < PS.REASON_TAGS.length; t++) order[PS.REASON_TAGS[t].id] = t;
    var ids = [];
    for (var key in reasonCounts) {
      if (Object.prototype.hasOwnProperty.call(reasonCounts, key) && reasonCounts[key] > 0) ids.push(key);
    }
    ids.sort(function (a, b) {
      var d = reasonCounts[b] - reasonCounts[a];
      if (d !== 0) return d;
      return (order[a] || 0) - (order[b] || 0);
    });
    if (!ids.length) {
      el.innerHTML = '<span class="pp-muted">No reasons tagged yet.</span>';
      return;
    }
    var chips = [];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      chips.push(
        '<span class="pp-reason-chip">' + esc(PS.reasonLabel(id)) +
        ' <span class="pp-reason-count">' + reasonCounts[id] + '</span></span>'
      );
    }
    el.innerHTML = chips.join('');
  }

  function renderActivity(dailyActivity) {
    var el = document.getElementById('pp-activity');
    if (!el) return;
    var days = Object.keys(dailyActivity || {}).sort();
    var max = 1;
    for (var i = 0; i < days.length; i++) {
      if (dailyActivity[days[i]] > max) max = dailyActivity[days[i]];
    }
    var bars = [];
    for (var j = 0; j < days.length; j++) {
      var day = days[j];
      var count = dailyActivity[day];
      var label = day + ': ' + count + (count === 1 ? ' entry' : ' entries');
      var inner;
      if (count > 0) {
        var pct = Math.max(12, Math.round(count / max * 100));
        inner = '<span class="pp-day-fill" style="height:' + pct + '%"></span>';
      } else {
        inner = '<span class="pp-day-flat"></span>';
      }
      bars.push(
        '<span class="pp-day" role="img" title="' + esc(label) +
        '" aria-label="' + esc(label) + '">' + inner + '</span>'
      );
    }
    el.innerHTML = bars.join('');
  }

  function renderInsights(rawEntries) {
    var stats = PS.computeStats(rawEntries, new Date());
    var countEl = document.getElementById('pp-count');
    var emptyEl = document.getElementById('pp-stats-empty');
    var bodyEl = document.getElementById('pp-stats-body');
    var recentSection = document.getElementById('pp-recent-section');

    if (stats.empty) {
      if (countEl) countEl.textContent = '';
      if (emptyEl) emptyEl.hidden = false;
      if (bodyEl) bodyEl.hidden = true;
      if (recentSection) recentSection.hidden = true;
      return stats;
    }

    if (countEl) countEl.textContent = stats.total + (stats.total === 1 ? ' entry' : ' entries');
    if (emptyEl) emptyEl.hidden = true;
    if (bodyEl) bodyEl.hidden = false;
    if (recentSection) recentSection.hidden = false;

    var changeRateText = formatPercent(stats.changeRate);
    var currentText = stats.currentStreak + (stats.currentStreak === 1 ? ' day' : ' days');
    var longestText = stats.longestStreak + (stats.longestStreak === 1 ? ' day' : ' days');

    setText('pp-stat-total', String(stats.total));
    setText('pp-stat-changerate', changeRateText);
    setText('pp-stat-current', String(stats.currentStreak));
    setText('pp-stat-longest', String(stats.longestStreak));
    setTile('pp-tile-total', 'Total reflections', String(stats.total));
    setTile('pp-tile-changerate', 'Change rate', changeRateText);
    setTile('pp-tile-current', 'Current streak', currentText);
    setTile('pp-tile-longest', 'Longest streak', longestText);

    renderPlatforms(stats.platformCounts);
    renderReasons(stats.reasonCounts);
    renderActivity(stats.dailyActivity);
    setText(
      'pp-gate-line',
      'Gate completed: ' + stats.gateCompleted + ' / ' + stats.total +
      ' \u00b7 Skipped: ' + stats.gateSkippedCount
    );
    return stats;
  }

  function renderRecent(rawEntries) {
    var list = document.getElementById('pp-recent-list');
    if (!list) return;
    var recent = PS.groupRecent(rawEntries, RECENT_LIMIT);
    if (!recent.length) {
      list.innerHTML = '<div class="pp-empty">' + EMPTY_MSG + '</div>';
      return;
    }
    var rows = [];
    for (var i = 0; i < recent.length; i++) {
      var e = recent[i];
      var v1 = e.schemaVersion === 1 ? '<span class="pp-flag v1">v1</span>' : '';
      var platform = e.platform || 'unknown';
      var thought = e.firstThought ? e.firstThought : '(empty thought)';
      var tags = '';
      if (e.changeReasons.length) {
        var chips = [];
        for (var r = 0; r < e.changeReasons.length; r++) {
          chips.push('<span class="pp-tag">' + esc(PS.reasonLabel(e.changeReasons[r])) + '</span>');
        }
        tags = '<div class="pp-tags">' + chips.join('') + '</div>';
      }
      rows.push(
        '<div class="pp-entry">' +
        '<div class="pp-meta"><span>' + esc(platform) + v1 + '</span>' +
        '<span class="pp-flag ' + viewChangedClass(e.viewChanged) + '">' +
        viewChangedLabel(e.viewChanged) + '</span></div>' +
        '<div class="pp-thought pp-one-line" title="' + esc(thought) + '">' + esc(thought) + '</div>' +
        tags +
        '</div>'
      );
    }
    list.innerHTML = rows.join('');
  }

  function renderFromLog(rawEntries) {
    var raw = Array.isArray(rawEntries) ? rawEntries : [];
    renderInsights(raw);
    renderRecent(raw);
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

  // Read pause_log_v1 once on open. The popup never writes this key.
  chrome.storage.local.get(STORE_KEY).then(function (data) {
    renderFromLog(data[STORE_KEY] || []);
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
