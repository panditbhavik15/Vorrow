(function () {
  const PANEL_ID = 'pause-panel';
  const AFTER_ID = 'pause-after';
  const FOCUS_ID = 'pause-focus-curtain';
  const GATE_ID = 'vorrow-gate-root';
  const STORE_KEY = 'pause_log_v1';
  const SETTINGS_KEY = 'pause_settings_v1';
  const DAY_GATE_KEY = 'pause_day_gate_v1';
  const SESSION_GATE_KEY = 'pause_session_gate_v1';
  const MAX_LOG = 500;
  const AFTER_DELAY_MS = 15000;
  const TRIAGE_THRESHOLD = 0;
  const TRIAGE_DEBOUNCE_MS = 500;

  let panel = null;
  let panelMode = null;
  let thoughtEl = null;
  let triedEl = null;
  let hypothesisEl = null;
  let reflectEl = null;
  let activeEditor = null;
  let bypass = false;
  let gateState = null;
  let pendingAfter = null;
  let afterTimer = null;
  let triageTimer = null;
  let settings = { frequency: 'every', triage: false, mode: 'quick', focusMode: false, coach: true, adaptive: true };
  let dayGateDate = '';
  let sessionGateDone = false;
  let confBeforeSel = null;

  // Site adapters. Each site lists its own editor and send-button selectors.
  // A broken selector on one site does not touch the other sites.
  const GENERIC_EDITORS = [
    'div[contenteditable="true"][role="textbox"]',
    'div[contenteditable="true"]',
    'textarea'
  ];

  const GENERIC_SEND = [
    'button[data-testid="send-button"]',
    'button[aria-label*="Send" i]',
    'button[aria-label*="Submit" i]',
    'button[type="submit"]'
  ];

  const SITE_ADAPTERS = [
    {
      name: 'chatgpt',
      hosts: ['chatgpt.com', 'chat.openai.com'],
      editors: [
        'div#prompt-textarea[contenteditable="true"]',
        'div.ProseMirror[contenteditable="true"]',
        'textarea#prompt-textarea'
      ],
      send: [
        'button[data-testid="send-button"]',
        '#composer-submit-button',
        'button[aria-label*="Send" i]',
        'button[type="submit"]'
      ]
    },
    {
      name: 'claude',
      hosts: ['claude.ai'],
      editors: [
        'div.ProseMirror[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'div.ql-editor[contenteditable="true"]'
      ],
      send: [
        'button[aria-label*="Send" i]',
        'button[aria-label*="send message" i]',
        'button[type="submit"]'
      ]
    },
    {
      name: 'gemini',
      hosts: ['gemini.google.com'],
      editors: [
        'rich-textarea div[contenteditable="true"]',
        'div.ql-editor[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]'
      ],
      send: [
        'button[aria-label*="Send" i]',
        'button.send-button',
        'button[type="submit"]'
      ]
    },
    {
      name: 'perplexity',
      hosts: ['perplexity.ai'],
      editors: [
        // Lexical composer (current UI). The aria-label is localized, so it is
        // not used. The id #ask-input only appears in some states.
        'div[data-lexical-editor="true"][contenteditable="true"]',
        '[data-ask-input-container] [contenteditable="true"]',
        'div#ask-input[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea#ask-input',
        'textarea[placeholder*="Ask" i]',
        'textarea'
      ],
      send: [
        'button[aria-label*="Submit" i]',
        'button[aria-label*="Send" i]',
        '[data-ask-input-container] button[type="submit"]',
        'button[type="submit"]'
      ]
    },
    {
      name: 'deepseek',
      hosts: ['deepseek.com', 'chat.deepseek.com'],
      editors: [
        'textarea#chat-input',
        'textarea[placeholder*="Message DeepSeek" i]',
        'textarea[placeholder*="Send a message" i]',
        'textarea[placeholder]',
        'textarea'
      ],
      send: [
        'button[aria-label*="Send" i]',
        'button[aria-label*="Send message" i]',
        'div[role="button"][aria-label*="Send" i]',
        'button[type="submit"]'
      ],
      // Current UI uses a design-system primary button with no aria-label.
      // It only counts when it sits in the same composer as the editor, so
      // other primary buttons on the page are ignored.
      composerSend: [
        'button.ds-button--primary'
      ]
    },
    {
      name: 'grok',
      hosts: ['grok.com'],
      editors: [
        'textarea[aria-label*="Ask" i]',
        'textarea[data-testid="grok-input"]',
        'textarea[placeholder*="Ask" i]',
        'div[contenteditable="true"][role="textbox"]',
        'textarea'
      ],
      send: [
        'button[data-testid="send-button"]',
        'button[aria-label*="Submit" i]',
        'button[aria-label*="Send" i]',
        'button[type="submit"]'
      ]
    }
  ];

  function pickAdapter() {
    var host = String(location.hostname || '').toLowerCase();
    for (var i = 0; i < SITE_ADAPTERS.length; i++) {
      var a = SITE_ADAPTERS[i];
      for (var j = 0; j < a.hosts.length; j++) {
        var h = a.hosts[j];
        if (host === h || host.slice(-(h.length + 1)) === '.' + h) return a;
      }
    }
    return null;
  }

  const siteAdapter = pickAdapter();
  const EDITOR_SELECTORS = siteAdapter ? siteAdapter.editors : GENERIC_EDITORS;
  const SEND_BUTTON_SELECTORS = siteAdapter ? siteAdapter.send : GENERIC_SEND;
  const COMPOSER_SEND_SELECTORS = siteAdapter && siteAdapter.composerSend ? siteAdapter.composerSend : [];
  const COMPOSER_MAX_DEPTH = 6;
  const SITE_NAME = siteAdapter ? siteAdapter.name : 'generic';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function todayLocal() {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function shouldGate() {
    if (settings.frequency === 'every') return true;
    if (settings.frequency === 'day') return dayGateDate !== todayLocal();
    if (settings.frequency === 'session') return !sessionGateDone;
    return true;
  }

  function markGateDone() {
    if (settings.frequency === 'day') {
      var today = todayLocal();
      dayGateDate = today;
      return chrome.storage.local.set({ [DAY_GATE_KEY]: { date: today } });
    }
    if (settings.frequency === 'session') {
      sessionGateDone = true;
      return chrome.storage.session.set({ [SESSION_GATE_KEY]: { done: true } })
        .catch(function (err) { console.warn('[Pause] session gate write failed', err); });
    }
    return Promise.resolve();
  }

  function findEditor() {
    for (var i = 0; i < EDITOR_SELECTORS.length; i++) {
      var el = document.querySelector(EDITOR_SELECTORS[i]);
      if (el) return el;
    }
    return null;
  }

  function usableButton(b) {
    return !!(b && !b.disabled && b.getAttribute('aria-disabled') !== 'true');
  }

  // Walk up from the editor to find the tightest element that holds a
  // composer-only send button. body is never used as the scope.
  function findComposerSendButton() {
    var editor = findEditor();
    if (!editor) return null;
    var root = editor.parentElement;
    for (var depth = 0; root && depth < COMPOSER_MAX_DEPTH && root !== document.body; depth++) {
      for (var i = 0; i < COMPOSER_SEND_SELECTORS.length; i++) {
        var b = root.querySelector(COMPOSER_SEND_SELECTORS[i]);
        if (usableButton(b)) return b;
      }
      root = root.parentElement;
    }
    return null;
  }

  function isInComposer(btn) {
    var editor = findEditor();
    if (!editor) return false;
    var root = editor.parentElement;
    for (var depth = 0; root && depth < COMPOSER_MAX_DEPTH && root !== document.body; depth++) {
      if (root.contains(btn)) return true;
      root = root.parentElement;
    }
    return false;
  }

  function findSendButton() {
    for (var i = 0; i < SEND_BUTTON_SELECTORS.length; i++) {
      var b = document.querySelector(SEND_BUTTON_SELECTORS[i]);
      if (usableButton(b)) return b;
    }
    return findComposerSendButton();
  }

  function isSendButton(target) {
    if (!target || !target.closest) return null;
    for (var i = 0; i < SEND_BUTTON_SELECTORS.length; i++) {
      var btn = target.closest(SEND_BUTTON_SELECTORS[i]);
      if (usableButton(btn)) return btn;
    }
    for (var j = 0; j < COMPOSER_SEND_SELECTORS.length; j++) {
      var cb = target.closest(COMPOSER_SEND_SELECTORS[j]);
      if (usableButton(cb) && isInComposer(cb)) return cb;
    }
    return null;
  }

  async function logEntry(entry) {
    try {
      var data = await chrome.storage.local.get(STORE_KEY);
      var log = data[STORE_KEY] || [];
      log.push(entry);
      if (log.length > MAX_LOG) log = log.slice(-MAX_LOG);
      await chrome.storage.local.set({ [STORE_KEY]: log });
      console.log('[Pause] entry logged');
    } catch (err) {
      console.warn('[Pause] log failed', err);
    }
  }

  async function updateEntryById(id, patch) {
    try {
      var data = await chrome.storage.local.get(STORE_KEY);
      var log = data[STORE_KEY] || [];
      if (!log.length) return;
      var idx = -1;
      if (id) {
        for (var i = log.length - 1; i >= 0; i--) {
          if (log[i] && log[i].id === id) { idx = i; break; }
        }
      }
      if (idx === -1) idx = log.length - 1;
      Object.assign(log[idx], patch);
      await chrome.storage.local.set({ [STORE_KEY]: log });
      console.log('[Pause] entry updated');
    } catch (err) {
      console.warn('[Pause] update failed', err);
    }
  }

  function getEditorText(el) {
    if (!el) return '';
    return el.tagName === 'TEXTAREA' ? el.value : (el.innerText || '').trim();
  }

  function scorePrompt(text) {
    if (!text) return 0;
    var s = String(text).trim();
    if (!s) return 0;
    var lower = s.toLowerCase();
    var score = 0;
    if (s.length > 500) score += 4;
    else if (s.length > 200) score += 3;
    else if (s.length > 100) score += 2;
    else if (s.length > 50) score += 1;
    if (s.length < 20) score -= 2;
    if (s.indexOf('?') >= 0) score += 1;
    if ((s.match(/\?/g) || []).length >= 2) score += 2;
    if (/\b(how|why)\b/.test(lower)) score += 1;
    if (/\b(explain|analyze|analyse|compare|contrast|evaluate|assess)\b/.test(lower)) score += 2;
    if (/\b(debug|refactor|design|architect|optimize|optimise|fix)\b/.test(lower)) score += 2;
    if (/\b(write|draft|compose|create)\b/.test(lower)) score += 2;
    if (/\b(should i|what if|how should|what would)\b/.test(lower)) score += 2;
    if (/\b(trade-?off|pros and cons|advantages and disadvantages)\b/.test(lower)) score += 2;
    if (/\bdifference between\b/.test(lower)) score += 1;
    if ((s.match(/[.!?]+/g) || []).length >= 2) score += 1;
    if (/\btranslate\b/.test(lower)) score -= 2;
    if (/\bcapital of\b/.test(lower)) score -= 2;
    if (/\bspell\b/.test(lower)) score -= 2;
    if (/\bwhat time\b|\bwhat day\b|\bwhat year\b|\bwhat date\b/.test(lower)) score -= 2;
    if (/\bconvert\b/.test(lower)) score -= 1;
    return score;
  }

  function shouldShowPanel() {
    if (!shouldGate()) return false;
    if (!settings.triage) return true;
    var ed = findEditor();
    if (!ed) return false;
    var text = getEditorText(ed).trim();
    if (!text) return true;
    var thought = thoughtEl ? thoughtEl.value.trim() : '';
    if (thought) return true;
    return scorePrompt(text) >= TRIAGE_THRESHOLD;
  }

  function updatePanelVisibility() {
    if (shouldShowPanel()) showPanel(); else hidePanel();
  }

  function scheduleTriageCheck() {
    if (!settings.triage) return;
    if (triageTimer) clearTimeout(triageTimer);
    triageTimer = setTimeout(function () {
      triageTimer = null;
      updatePanelVisibility();
    }, TRIAGE_DEBOUNCE_MS);
  }

  function setConfUI(container, value) {
    if (!container) return;
    var btns = container.querySelectorAll('.pp-conf button');
    for (var i = 0; i < btns.length; i++) {
      var v = parseInt(btns[i].getAttribute('data-v'), 10);
      if (v === value) btns[i].classList.add('active');
      else btns[i].classList.remove('active');
    }
  }

  function buildConfRow(labelText) {
    return [
      '<div class="pp-conf">',
      '  <span class="pp-conf-label">' + labelText + '</span>',
      '  <button type="button" data-v="1" aria-label="Confidence 1 of 5">1</button>',
      '  <button type="button" data-v="2" aria-label="Confidence 2 of 5">2</button>',
      '  <button type="button" data-v="3" aria-label="Confidence 3 of 5">3</button>',
      '  <button type="button" data-v="4" aria-label="Confidence 4 of 5">4</button>',
      '  <button type="button" data-v="5" aria-label="Confidence 5 of 5">5</button>',
      '</div>'
    ].join('');
  }

  function wireConfButtons(container, getSel, setSel) {
    var btns = container.querySelectorAll('.pp-conf button');
    for (var i = 0; i < btns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var v = parseInt(btn.getAttribute('data-v'), 10);
          var current = getSel();
          setSel(current === v ? null : v);
          setConfUI(container, getSel());
        });
      })(btns[i]);
    }
  }

  let coachTimer = null;

  const LOW_EFFORT_WORDS = [
    'idk', 'i dont know', 'i don\u2019t know', 'i do not know', 'dunno',
    'test', 'testing', 'asdf', 'n a', 'none', 'no idea'
  ];

  function isLowEffortThought(text) {
    var t = String(text == null ? '' : text).trim().toLowerCase();
    if (!t) return false;
    var words = t.split(/\s+/).filter(Boolean);
    if (words.length < 3) return true;
    var flat = t.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    return LOW_EFFORT_WORDS.indexOf(flat) !== -1;
  }

  function coachTip(mode, thought, tried, reflectChecked) {
    var t = String(thought == null ? '' : thought).trim();
    if ((mode === 'deep' || mode === 'reflect') && isLowEffortThought(t)) {
      return 'That looks like a placeholder \u2014 write your own guess in a full sentence.';
    }
    if (t.length < 15) return 'One full sentence works best \u2014 what do you already suspect?';
    if (t.indexOf('?') !== -1) return 'Before asking \u2014 write your own best guess as the thought.';
    if (mode === 'deep' && !String(tried == null ? '' : tried).trim()) return 'Fill in what you\u2019ve already tried \u2014 even one line helps.';
    if (mode === 'reflect' && !reflectChecked) return 'Tick the box only if you really gave it a moment first.';
    return '';
  }

  function updateCoachTip() {
    if (!panel) return;
    var tipEl = panel.querySelector('.pp-coach-tip');
    if (!tipEl) return;
    var thought = thoughtEl ? thoughtEl.value : '';
    var tried = triedEl ? triedEl.value : '';
    var reflectChecked = reflectEl ? !!reflectEl.checked : false;
    tipEl.textContent = coachTip(settings.mode, thought, tried, reflectChecked);
  }

  function scheduleCoachTip() {
    if (!settings.coach) return;
    if (coachTimer) clearTimeout(coachTimer);
    coachTimer = setTimeout(function () {
      coachTimer = null;
      updateCoachTip();
    }, 300);
  }

  function localDayKeyFromTs(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return null;
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return y + '-' + (m < 10 ? '0' + m : '' + m) + '-' + (day < 10 ? '0' + day : '' + day);
  }

  function localDayStreak(log) {
    var list = Array.isArray(log) ? log : [];
    var days = {};
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e || typeof e.ts !== 'number' || !isFinite(e.ts)) continue;
      var key = localDayKeyFromTs(e.ts);
      if (key) days[key] = true;
    }
    var streak = 0;
    var now = new Date();
    var end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!days[localDayKeyFromTs(end.getTime())]) {
      end.setDate(end.getDate() - 1);
      if (!days[localDayKeyFromTs(end.getTime())]) end = null;
    }
    if (end) {
      while (days[localDayKeyFromTs(end.getTime())]) {
        streak++;
        end.setDate(end.getDate() - 1);
      }
    }
    return streak;
  }

  function momentumTier(log, adaptiveOn) {
    if (!adaptiveOn) return { tier: 'steady', message: '' };
    var list = Array.isArray(log) ? log : [];
    if (list.length < 3) return { tier: 'steady', message: '' };
    var newest = null;
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e && typeof e.ts === 'number' && isFinite(e.ts)) {
        if (newest === null || e.ts > newest) newest = e.ts;
      }
    }
    if (newest !== null) {
      var today = new Date();
      var todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      var newestDay = new Date(newest);
      var newestStart = new Date(newestDay.getFullYear(), newestDay.getMonth(), newestDay.getDate());
      var gapDays = Math.round((todayStart.getTime() - newestStart.getTime()) / 86400000);
      if (gapDays >= 5) return { tier: 'nudge', message: 'It\'s been a while \u2014 one sentence is enough.' };
    }
    var recent = list.slice(-10);
    var reviewed = 0;
    for (var j = 0; j < recent.length; j++) {
      var r = recent[j];
      if (r && (r.changed === true || r.changed === false)) reviewed++;
    }
    var recentRate = recent.length ? reviewed / recent.length : 0;
    if (recentRate < 0.3) return { tier: 'nudge', message: 'Reviews take 10 seconds and make your log useful.' };
    var streak = localDayStreak(list);
    if (streak >= 5 && recentRate >= 0.5) {
      return { tier: 'light', message: 'You\'re on a ' + streak + '-day streak \u2014 keep it up.' };
    }
    return { tier: 'steady', message: '' };
  }

  function applyMomentum(panelRef) {
    chrome.storage.local.get(STORE_KEY).then(function (data) {
      if (panel !== panelRef || !document.body.contains(panelRef)) return;
      var old = panelRef.querySelector('.pp-momentum-line');
      if (old) old.remove();
      var result = momentumTier(data[STORE_KEY] || [], settings.adaptive);
      if (result.tier === 'steady' || !result.message) return;
      var line = document.createElement('div');
      line.className = 'pp-momentum-line';
      line.textContent = result.message;
      var ta = panelRef.querySelector('.pp-thought-input');
      if (ta) panelRef.insertBefore(line, ta);
      else panelRef.appendChild(line);
    }).catch(function (err) { console.warn('[Pause] momentum read failed', err); });
  }

  function buildPanel() {
    if (panel && panelMode === settings.mode && document.body.contains(panel)) return;
    if (panel && document.body.contains(panel)) panel.remove();
    panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.classList.add('hidden');
    panelMode = settings.mode;

    var parts = [];
    parts.push('<div class="pp-title">Before you ask \u2014 what\u2019s your first thought?</div>');
    parts.push('<textarea class="pp-thought-input" placeholder="One sentence is enough. Your own guess, before the AI answers."></textarea>');
    if (settings.mode === 'deep') {
      parts.push('<textarea class="pp-deep-tried" placeholder="What have I already tried? (optional)"></textarea>');
      parts.push('<textarea class="pp-deep-hyp" placeholder="My hypothesis \u2014 what do I think is true? (optional)"></textarea>');
    }
    if (settings.mode === 'reflect') {
      parts.push('<label class="pp-reflect"><input type="checkbox" class="pp-reflect-check"> I\u2019ve already tried thinking about this myself</label>');
    }
    if (settings.coach) {
      parts.push('<div class="pp-coach-tip"></div>');
    }
    parts.push(buildConfRow('How sure are you?'));
    parts.push('<div class="pp-row">');
    parts.push('  <span class="pp-hint">Your thought gets attached to the prompt</span>');
    parts.push('  <button type="button" class="pp-skip">Skip</button>');
    parts.push('</div>');

    panel.innerHTML = parts.join('');
    document.body.appendChild(panel);

    thoughtEl = panel.querySelector('.pp-thought-input');
    triedEl = panel.querySelector('.pp-deep-tried');
    hypothesisEl = panel.querySelector('.pp-deep-hyp');
    reflectEl = panel.querySelector('.pp-reflect-check');

    panel.querySelector('.pp-skip').addEventListener('click', function () {
      clearPanelState();
      hidePanel();
      markGateDone();
    });
    wireConfButtons(panel, function () { return confBeforeSel; }, function (v) { confBeforeSel = v; });
    if (thoughtEl) {
      thoughtEl.addEventListener('input', function () {
        if (settings.triage) scheduleTriageCheck();
        if (settings.coach) scheduleCoachTip();
      });
    }
    if (triedEl) {
      triedEl.addEventListener('input', function () {
        if (settings.coach) scheduleCoachTip();
      });
    }
    if (reflectEl) {
      reflectEl.addEventListener('change', function () {
        if (!settings.coach) return;
        if (coachTimer) { clearTimeout(coachTimer); coachTimer = null; }
        updateCoachTip();
      });
    }
    setConfUI(panel, confBeforeSel);
    applyMomentum(panel);
  }

  function showPanel() {
    buildPanel();
    panel.classList.remove('hidden');
  }

  function hidePanel() {
    if (panel) panel.classList.add('hidden');
  }

  function clearPanelState() {
    if (thoughtEl) thoughtEl.value = '';
    if (triedEl) triedEl.value = '';
    if (hypothesisEl) hypothesisEl.value = '';
    if (reflectEl) reflectEl.checked = false;
    if (coachTimer) { clearTimeout(coachTimer); coachTimer = null; }
    if (panel) {
      var tipEl = panel.querySelector('.pp-coach-tip');
      if (tipEl) tipEl.textContent = '';
    }
    confBeforeSel = null;
    if (panel) setConfUI(panel, null);
  }

  function removeAfterCheck() {
    var el = document.getElementById(AFTER_ID);
    if (el) el.remove();
  }

  function scheduleAfterCheck(entryId, firstThought) {
    if (afterTimer) { clearTimeout(afterTimer); afterTimer = null; }
    removeAfterCheck();
    pendingAfter = { id: entryId || null, firstThought: firstThought || '' };
    afterTimer = setTimeout(function () {
      afterTimer = null;
      showAfterCheck();
    }, AFTER_DELAY_MS);
  }

  function showAfterCheck() {
    if (document.getElementById(AFTER_ID)) return;
    var pending = pendingAfter || { id: null, firstThought: '' };
    var chips = '';
    for (var i = 0; i < VorrowSchema.REASON_TAGS.length; i++) {
      var tag = VorrowSchema.REASON_TAGS[i];
      chips += '<button type="button" class="pp-chip" data-reason="' + esc(tag.id) +
        '" aria-pressed="false">' + esc(tag.label) + '</button>';
    }
    var d = document.createElement('div');
    d.id = AFTER_ID;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Did your view change?');
    d.innerHTML = [
      '<div class="pp-title">Did your view change?</div>',
      '<div class="pp-after-thought"><b>Your first thought:</b> ' + esc(pending.firstThought) + '</div>',
      '<div class="pp-choices" role="group" aria-label="Did your view change?">',
      '  <button type="button" class="pp-choice" data-view="changed" aria-pressed="false">Changed</button>',
      '  <button type="button" class="pp-choice" data-view="not_changed" aria-pressed="false">Not changed</button>',
      '  <button type="button" class="pp-choice" data-view="unsure" aria-pressed="false">Unsure</button>',
      '</div>',
      '<div class="pp-reasons" role="group" aria-label="Why did your view change?" hidden>',
      '  <div class="pp-reasons-label">Why did your view change? Pick all that apply.</div>',
      '  <div class="pp-chips">' + chips + '</div>',
      '</div>',
      '<textarea class="pp-after-note" placeholder="Optional note \u2014 what shifted, if anything?" aria-label="Optional note"></textarea>',
      '<div class="pp-row">',
      '  <button type="button" class="pp-dismiss">Dismiss</button>',
      '  <button type="button" class="pp-save primary" disabled>Save reflection</button>',
      '</div>'
    ].join('');
    document.body.appendChild(d);

    var selectedView = null;
    var selectedReasons = [];
    var reasonsEl = d.querySelector('.pp-reasons');
    var noteEl = d.querySelector('.pp-after-note');
    var saveBtn = d.querySelector('.pp-save');
    var choiceBtns = d.querySelectorAll('.pp-choice');
    var chipBtns = d.querySelectorAll('.pp-chip');

    function refreshChoices() {
      for (var c = 0; c < choiceBtns.length; c++) {
        var on = choiceBtns[c].getAttribute('data-view') === selectedView;
        choiceBtns[c].setAttribute('aria-pressed', on ? 'true' : 'false');
        choiceBtns[c].classList.toggle('active', on);
      }
      var showReasons = selectedView === 'changed' || selectedView === 'unsure';
      reasonsEl.hidden = !showReasons;
      saveBtn.disabled = !selectedView;
    }

    for (var c = 0; c < choiceBtns.length; c++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          selectedView = btn.getAttribute('data-view');
          refreshChoices();
        });
      })(choiceBtns[c]);
    }

    for (var k = 0; k < chipBtns.length; k++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var tagId = btn.getAttribute('data-reason');
          var pos = selectedReasons.indexOf(tagId);
          if (pos === -1) selectedReasons.push(tagId);
          else selectedReasons.splice(pos, 1);
          var pressed = pos === -1;
          btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
          btn.classList.toggle('active', pressed);
        });
      })(chipBtns[k]);
    }

    async function finish(viewChanged) {
      var patch = VorrowSchema.buildReflectionPatch(
        viewChanged,
        selectedReasons,
        viewChanged === 'dismissed' ? '' : noteEl.value,
        new Date()
      );
      if (patch) await updateEntryById(pending.id, patch);
      pendingAfter = null;
      d.remove();
    }

    saveBtn.addEventListener('click', function () {
      if (!selectedView) return;
      finish(selectedView);
    });
    d.querySelector('.pp-dismiss').addEventListener('click', function () {
      finish('dismissed');
    });
  }

  function showFocusCurtain(thought, mode, tried, hypothesis) {
    if (document.getElementById(FOCUS_ID)) return;
    var extras = '';
    if (mode === 'deep') {
      if (tried) extras += '<div class="pp-focus-line"><b>You tried:</b> ' + esc(tried) + '</div>';
      if (hypothesis) extras += '<div class="pp-focus-line"><b>Your hypothesis:</b> ' + esc(hypothesis) + '</div>';
    }
    var c = document.createElement('div');
    c.id = FOCUS_ID;
    c.innerHTML = [
      '<div class="pp-focus-card">',
      '  <div class="pp-focus-title">Focus mode</div>',
      '  <div class="pp-focus-label">Your first thought</div>',
      '  <div class="pp-focus-thought">' + esc(thought) + '</div>',
      '  ' + extras,
      '  <div class="pp-focus-hint">Read your own thought again. Then reveal the answer.</div>',
      '  <button type="button" class="pp-focus-show">Show answer</button>',
      '</div>'
    ].join('');
    document.body.appendChild(c);
    c.querySelector('.pp-focus-show').addEventListener('click', function () { c.remove(); });
  }

  function setTextareaValue(editor, value) {
    var proto = window.HTMLTextAreaElement && window.HTMLTextAreaElement.prototype;
    var desc = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
    if (desc && desc.set) desc.set.call(editor, value);
    else editor.value = value;
  }

  function isLexicalEditor(el) {
    return !!(el && el.hasAttribute && el.hasAttribute('data-lexical-editor'));
  }

  function selectStartOfEditor(editor) {
    editor.focus();
    var sel = window.getSelection();
    if (!sel) return;
    var range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    // Lexical reads the caret from the DOM selection. Send this event so its
    // state sees the new caret before the insert event arrives.
    try { document.dispatchEvent(new Event('selectionchange')); } catch (err) { /* ignore */ }
  }

  function injectPrefix(editor, prefix) {
    if (editor.tagName === 'TEXTAREA') {
      // Use the native setter so frameworks such as React see the change.
      setTextareaValue(editor, prefix + editor.value);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    selectStartOfEditor(editor);
    var before = editor.textContent || '';

    // Lexical editors (for example the Perplexity composer) keep their own
    // state. execCommand can change the DOM text but leave the state empty.
    // A synthetic beforeinput event asks Lexical to insert the text, so the
    // state and the DOM change together.
    if (isLexicalEditor(editor)) {
      var ev = new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: prefix
      });
      editor.dispatchEvent(ev);
      if ((editor.textContent || '') !== before) return;
      // Do not try execCommand here. It can change the DOM text while the
      // Lexical state stays empty. Use the DOM and input fallback below.
    } else {
      var ok = false;
      try { ok = document.execCommand('insertText', false, prefix); } catch (err) { ok = false; }
      if (ok && (editor.textContent || '') !== before) return;
    }
    editor.textContent = prefix + (editor.textContent || '');
    editor.dispatchEvent(new InputEvent('input', {
      bubbles: true, inputType: 'insertText', data: prefix
    }));
  }

  function dispatchEnter(editor) {
    editor.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
      bubbles: true, cancelable: true
    }));
  }

  function runInterception(editor, thought, gateInfo) {
    var originalPrompt = getEditorText(editor);
    var prefix = 'My initial thought: ' + thought + '\n\n';
    injectPrefix(editor, prefix);
    hidePanel();

    var tried = triedEl ? triedEl.value.trim() : '';
    var hypothesis = hypothesisEl ? hypothesisEl.value.trim() : '';
    var reflectConfirmed = reflectEl ? !!reflectEl.checked : null;
    var info = gateInfo || {};

    var entry = VorrowSchema.buildEntryV2({
      now: new Date(),
      platform: SITE_NAME,
      host: location.hostname,
      prompt: originalPrompt,
      firstThought: thought,
      changeMind: info.changeMind == null ? null : info.changeMind,
      gateSkipped: !!info.gateSkipped,
      pauseMs: typeof info.pauseMs === 'number' ? info.pauseMs : null,
      mode: settings.mode,
      confBefore: confBeforeSel,
      tried: settings.mode === 'deep' ? (tried || null) : null,
      hypothesis: settings.mode === 'deep' ? (hypothesis || null) : null,
      reflectConfirmed: settings.mode === 'reflect' ? reflectConfirmed : null
    });
    logEntry(entry);
    scheduleAfterCheck(entry.id, entry.firstThought);
    markGateDone();
    if (settings.focusMode) {
      showFocusCurtain(thought, settings.mode, tried, hypothesis);
    }
    clearPanelState();
    return entry;
  }

  // Hypothesis gate: a two-step dialog shown before a prompt is sent.
  // It uses the same send interception as the panel and is guarded by
  // gateState, so only one gate can be open at a time.
  function buildGate() {
    var gate = gateState;
    var root = document.createElement('div');
    root.id = GATE_ID;
    root.innerHTML = [
      '<div class="vg-card" role="dialog" aria-modal="true" aria-labelledby="vorrow-gate-title1" tabindex="-1">',
      '  <div class="vg-step" data-step="1">',
      '    <h2 class="vg-title" id="vorrow-gate-title1">What\u2019s your first thought?</h2>',
      '    <label class="vg-label" for="vorrow-gate-thought">Your first thought (required)</label>',
      '    <textarea id="vorrow-gate-thought" class="vg-input" placeholder="Before the AI answers, write the take you already have\u2026"></textarea>',
      '    <div class="vg-error" id="vorrow-gate-error" role="alert"></div>',
      '    <div class="vg-row">',
      '      <button type="button" class="vg-btn vg-cancel">Cancel</button>',
      '      <button type="button" class="vg-btn vg-primary vg-next" disabled>Next</button>',
      '    </div>',
      '  </div>',
      '  <div class="vg-step" data-step="2" hidden>',
      '    <h2 class="vg-title" id="vorrow-gate-title2">What would change your mind?</h2>',
      '    <label class="vg-label" for="vorrow-gate-change">A counterexample, evidence, or question</label>',
      '    <textarea id="vorrow-gate-change" class="vg-input" placeholder="What evidence or answer would change your mind?"></textarea>',
      '    <div class="vg-row">',
      '      <button type="button" class="vg-btn vg-cancel">Cancel</button>',
      '      <button type="button" class="vg-btn vg-back">Back</button>',
      '      <button type="button" class="vg-btn vg-skip">Skip for now</button>',
      '      <button type="button" class="vg-btn vg-primary vg-unlock">Unlock send</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(root);

    var card = root.querySelector('.vg-card');
    var step1 = root.querySelector('[data-step="1"]');
    var step2 = root.querySelector('[data-step="2"]');
    var thoughtInput = root.querySelector('#vorrow-gate-thought');
    var changeInput = root.querySelector('#vorrow-gate-change');
    var nextBtn = root.querySelector('.vg-next');
    var errorEl = root.querySelector('#vorrow-gate-error');

    thoughtInput.value = gate.firstThought || '';
    nextBtn.disabled = !thoughtInput.value.trim();

    function showStep(step) {
      var onStep1 = step === 1;
      step1.hidden = !onStep1;
      step2.hidden = onStep1;
      card.setAttribute('aria-labelledby', onStep1 ? 'vorrow-gate-title1' : 'vorrow-gate-title2');
      if (onStep1) thoughtInput.focus();
      else changeInput.focus();
    }

    thoughtInput.addEventListener('input', function () {
      nextBtn.disabled = !thoughtInput.value.trim();
      errorEl.textContent = '';
    });

    nextBtn.addEventListener('click', function () {
      var t = thoughtInput.value.trim();
      if (!t) {
        errorEl.textContent = 'Write one short thought first.';
        thoughtInput.focus();
        return;
      }
      gate.firstThought = t;
      showStep(2);
    });

    var backs = root.querySelectorAll('.vg-back');
    for (var b = 0; b < backs.length; b++) {
      backs[b].addEventListener('click', function () {
        gate.changeMind = changeInput.value;
        showStep(1);
      });
    }

    var cancels = root.querySelectorAll('.vg-cancel');
    for (var x = 0; x < cancels.length; x++) {
      cancels[x].addEventListener('click', function () { closeGate(gate); });
    }

    root.querySelector('.vg-skip').addEventListener('click', function () {
      gate.changeMind = '';
      gate.gateSkipped = true;
      completeGate(gate);
    });

    root.querySelector('.vg-unlock').addEventListener('click', function () {
      gate.changeMind = changeInput.value;
      gate.gateSkipped = false;
      completeGate(gate);
    });

    // Keep typing and button keys inside the gate away from site handlers.
    root.addEventListener('keydown', function (e) { e.stopPropagation(); });

    showStep(1);
  }

  function openGate(editor, trigger, promptText) {
    if (document.getElementById(GATE_ID) || gateState) return false;
    gateState = {
      editor: editor,
      trigger: trigger || { type: 'enter' },
      prompt: promptText,
      openedAt: Date.now(),
      firstThought: thoughtEl ? thoughtEl.value.trim() : '',
      changeMind: '',
      gateSkipped: false
    };
    try {
      buildGate();
    } catch (err) {
      gateState = null;
      removeGate();
      return false;
    }
    return true;
  }

  function removeGate() {
    var el = document.getElementById(GATE_ID);
    if (el) el.remove();
  }

  function closeGate(gate) {
    if (!gate || gateState !== gate) return;
    gateState = null;
    removeGate();
    restorePrompt(gate.editor, gate.prompt);
  }

  function restorePrompt(editor, text) {
    if (!editor || !document.contains(editor)) return;
    var wanted = String(text == null ? '' : text);
    var current = getEditorText(editor);
    var same = editor.tagName === 'TEXTAREA' ? current === wanted : current === wanted.trim();
    if (!same) {
      if (editor.tagName === 'TEXTAREA') {
        setTextareaValue(editor, wanted);
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (wanted) {
        editor.textContent = wanted;
        editor.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: wanted }));
      }
    }
    try { editor.focus(); } catch (err) { /* ignore */ }
  }

  function completeGate(gate) {
    if (!gate || gateState !== gate) return;
    gateState = null;
    removeGate();
    var thought = String(gate.firstThought || '').trim();
    if (!thought) {
      restorePrompt(gate.editor, gate.prompt);
      return;
    }
    if (getEditorText(gate.editor).trim() === '' && gate.prompt) {
      restorePrompt(gate.editor, gate.prompt);
    }
    var changeMind = gate.gateSkipped ? null : (String(gate.changeMind || '').trim() || null);
    var pauseMs = Date.now() - gate.openedAt;
    runInterception(gate.editor, thought, {
      changeMind: changeMind,
      gateSkipped: !!gate.gateSkipped,
      pauseMs: pauseMs
    });
    triggerOriginalSend(gate);
  }

  // Trigger the original send once. bypass makes the interception handlers
  // ignore these synthetic events, so the send cannot open the gate again.
  function triggerOriginalSend(gate) {
    var editor = gate.editor;
    var trigger = gate.trigger || { type: 'enter' };
    if (trigger.type === 'click' && trigger.btn && document.contains(trigger.btn)) {
      setTimeout(function () {
        bypass = true;
        trigger.btn.click();
      }, 40);
    } else {
      setTimeout(function () {
        bypass = true;
        dispatchEnter(editor);
      }, 40);
    }
    setTimeout(function () {
      bypass = false;
      if (getEditorText(editor).length > 0) {
        var b = findSendButton();
        if (b) {
          bypass = true;
          b.click();
        }
      }
    }, 400);
  }

  function handleSendAttempt(editor, trigger) {
    onRouteChange();
    if (gateState) return true;
    var rawPrompt = getEditorText(editor);
    if (!rawPrompt.trim()) return false;
    if (shouldGate()) {
      return openGate(editor, trigger, rawPrompt);
    }
    var thought = thoughtEl ? thoughtEl.value.trim() : '';
    if (!thought) return false;
    runInterception(editor, thought, null);
    triggerOriginalSend({ editor: editor, trigger: trigger });
    return true;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var c = document.getElementById(FOCUS_ID);
      if (c) { c.remove(); return; }
      if (gateState) {
        e.preventDefault();
        e.stopPropagation();
        closeGate(gateState);
        return;
      }
    }
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    var editor = findEditor();
    if (!editor) return;
    if (e.target !== editor && !editor.contains(e.target)) return;
    if (bypass) { bypass = false; return; }
    if (handleSendAttempt(editor, { type: 'enter' })) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  document.addEventListener('click', function (e) {
    if (bypass) { bypass = false; return; }
    var btn = isSendButton(e.target);
    if (!btn) return;
    var editor = findEditor();
    if (!editor) return;
    if (handleSendAttempt(editor, { type: 'click', btn: btn })) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  document.addEventListener('focusin', function (e) {
    onRouteChange();
    var ed = findEditor();
    if (!ed) return;
    if (e.target === ed || ed.contains(e.target)) {
      activeEditor = ed;
      updatePanelVisibility();
    }
  });

  document.addEventListener('input', function (e) {
    if (!settings.triage) return;
    var ed = findEditor();
    if (!ed) return;
    if (e.target === ed || ed.contains(e.target)) {
      scheduleTriageCheck();
    }
  }, true);

  document.addEventListener('mousedown', function (e) {
    if (!panel || panel.classList.contains('hidden')) return;
    if (panel.contains(e.target)) return;
    if (activeEditor && (activeEditor === e.target || activeEditor.contains(e.target))) return;
    hidePanel();
  });

  // SPA route changes keep the same host, so the adapter stays the same.
  // Close a stale gate and re-attach the panel when the site swaps the DOM.
  let lastHref = location.href;

  function onRouteChange() {
    if (location.href === lastHref) return;
    lastHref = location.href;
    bypass = false;
    if (gateState) closeGate(gateState);
    if (panel && !document.body.contains(panel)) {
      document.body.appendChild(panel);
      setConfUI(panel, confBeforeSel);
    }
    updatePanelVisibility();
    console.log('[Pause] route changed (' + SITE_NAME + ')');
  }

  window.addEventListener('popstate', onRouteChange);
  window.addEventListener('hashchange', onRouteChange);

  new MutationObserver(function () {
    if (panel && !document.body.contains(panel)) {
      document.body.appendChild(panel);
      setConfUI(panel, confBeforeSel);
    }
    onRouteChange();
  }).observe(document.body, { childList: true });

  chrome.storage.onChanged.addListener(function (changes, areaName) {
    if (areaName === 'local') {
      if (changes[SETTINGS_KEY]) {
        var s = changes[SETTINGS_KEY].newValue || {};
        var prevMode = settings.mode;
        settings = {
          frequency: s.frequency || 'every',
          triage: !!s.triage,
          mode: s.mode || 'quick',
          focusMode: !!s.focusMode,
          coach: s.coach !== false,
          adaptive: s.adaptive !== false
        };
        if (prevMode !== settings.mode) {
          buildPanel();
        }
        updatePanelVisibility();
      }
      if (changes[DAY_GATE_KEY]) {
        var g = changes[DAY_GATE_KEY].newValue || {};
        dayGateDate = g.date || '';
        updatePanelVisibility();
      }
    } else if (areaName === 'session') {
      if (changes[SESSION_GATE_KEY]) {
        var s2 = changes[SESSION_GATE_KEY].newValue || {};
        sessionGateDone = !!s2.done;
        updatePanelVisibility();
      }
    }
  });

  Promise.all([
    chrome.storage.local.get([SETTINGS_KEY, DAY_GATE_KEY, STORE_KEY]),
    chrome.storage.session.get(SESSION_GATE_KEY).catch(function () { return {}; })
  ]).then(function (results) {
    var localData = results[0] || {};
    var sessionData = results[1] || {};
    var s = localData[SETTINGS_KEY] || {};
    settings = {
      frequency: s.frequency || 'every',
      triage: !!s.triage,
      mode: s.mode || 'quick',
      focusMode: !!s.focusMode,
      coach: s.coach !== false,
      adaptive: s.adaptive !== false
    };
    dayGateDate = (localData[DAY_GATE_KEY] || {}).date || '';
    sessionGateDone = !!((sessionData[SESSION_GATE_KEY] || {}).done);
    buildPanel();
    var readyMomentum = momentumTier(localData[STORE_KEY] || [], settings.adaptive).tier;
    console.log('[Pause] adapter: ' + SITE_NAME + ' (' + location.hostname + ')');
    console.log('[Pause] ready (frequency: ' + settings.frequency + ', triage: ' + (settings.triage ? 'on' : 'off') + ', confidence: on, mode: ' + settings.mode + ', focus: ' + (settings.focusMode ? 'on' : 'off') + ', coach: ' + (settings.coach ? 'on' : 'off') + ', momentum: ' + readyMomentum + ')');
  });
})();
