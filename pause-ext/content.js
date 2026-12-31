(function () {
  const PANEL_ID = 'pause-panel';
  const AFTER_ID = 'pause-after';
  const FOCUS_ID = 'pause-focus-curtain';
  const STORE_KEY = 'pause_log_v1';
  const I18N = globalThis.VorrowI18n;
  const SETTINGS_API = globalThis.VorrowSettings;
  const SETTINGS_KEY = SETTINGS_API.SETTINGS_KEY;
  const SITE_DEFINITIONS = SETTINGS_API.SITE_DEFINITIONS;
  const SUPPORTED_HOSTS = SETTINGS_API.SUPPORTED_HOSTS;
  const mergeSettings = SETTINGS_API.mergeSettings;
  const resolveEnabled = SETTINGS_API.resolveEnabled;
  const resolveHostKey = SETTINGS_API.resolveHostKey;
  const DAY_GATE_KEY = 'pause_day_gate_v1';
  const SESSION_GATE_KEY = 'pause_session_gate_v1';
  const ONBOARDING_KEY = 'pause_onboarding_v1';
  const MAX_LOG = 500;
  const AFTER_DELAY_MS = 15000;
  const TRIAGE_THRESHOLD = 0;
  const TRIAGE_DEBOUNCE_MS = 500;
  const HAS_ON_CHANGED = !!(typeof chrome !== 'undefined' && chrome.storage &&
    chrome.storage.onChanged && typeof chrome.storage.onChanged.addListener === 'function');

  function t(key, vars, language) {
    if (!I18N) return key;
    var code = I18N.normalizeLanguage(language || (settings && settings.language));
    return I18N.t(key, vars, code);
  }

  let panel = null;
  let panelMode = null;
  let panelLang = null;
  let lastCurtain = null;
  let thoughtEl = null;
  let triedEl = null;
  let hypothesisEl = null;
  let reflectEl = null;
  let activeEditor = null;
  let bypass = false;
  let afterTimer = null;
  let triageTimer = null;
  let settings = mergeSettings(undefined, SUPPORTED_HOSTS);
  let dayGateDate = '';
  let sessionGateDone = false;
  let onboardingSeen = true;
  let hasLogEntries = false;
  let confBeforeSel = null;
  let confAfterSel = null;

  function isFirstRunForGate(logEntries, onboardingState) {
    var seen = !!(onboardingState && typeof onboardingState === 'object' && !Array.isArray(onboardingState) && onboardingState.seen === true);
    var list = Array.isArray(logEntries) ? logEntries : [];
    return !seen && list.length === 0;
  }

  function updateOnboardingTooltip(panelRef) {
    if (!panelRef) return;
    var existing = panelRef.querySelector('.pp-onboarding-tip');
    var shouldShow = !onboardingSeen && !hasLogEntries;
    if (!shouldShow) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var tip = document.createElement('div');
    tip.className = 'pp-onboarding-tip';
    tip.setAttribute('lang', I18N ? I18N.normalizeLanguage(settings.language) : 'en');
    tip.innerHTML = '<span>' + esc(t('content.onboardingTip')) + ' </span><button type="button" class="pp-onboarding-tip-btn" aria-label="' + esc(t('content.helpAria')) + '">' + esc(t('common.gotIt')) + '</button>';
    var btn = tip.querySelector('.pp-onboarding-tip-btn');
    if (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        onboardingSeen = true;
        tip.remove();
        chrome.storage.local.set({ [ONBOARDING_KEY]: { seen: true } }).catch(function (err) {
          console.warn('[Pause] onboarding save failed', err);
        });
      });
    }
    var titleEl = panelRef.querySelector('.pp-title');
    if (titleEl) panelRef.insertBefore(tip, titleEl);
    else panelRef.prepend(tip);
  }

  function hostsFor(name) {
    var def = SITE_DEFINITIONS.find(function (d) { return d.name === name; });
    return def ? def.hosts : [];
  }

  function currentHostKey() {
    var rawHost = String(location.hostname || '').trim().toLowerCase();
    if (settings.sites && Object.hasOwn(settings.sites, rawHost)) {
      return rawHost;
    }
    return resolveHostKey(rawHost, SUPPORTED_HOSTS);
  }

  function isEnabledForCurrentHost() {
    return resolveEnabled(settings, currentHostKey());
  }

  // Fallback path used only if chrome.storage.onChanged is unavailable.
  // Keeps the in-memory cache fresh on send/focus attempts without writing back.
  function refreshSettingsFromStorage() {
    return chrome.storage.local.get(SETTINGS_KEY).then(function (data) {
      applySettings(data[SETTINGS_KEY]);
    }).catch(function (err) {
      console.warn('[Pause] settings refresh failed', err);
    });
  }

  function disableActiveUI() {
    if (triageTimer) { clearTimeout(triageTimer); triageTimer = null; }
    if (coachTimer) { clearTimeout(coachTimer); coachTimer = null; }
    if (afterTimer) { clearTimeout(afterTimer); afterTimer = null; }
    removeAfterCheck();
    var curtain = document.getElementById(FOCUS_ID);
    if (curtain) curtain.remove();
    // Clearing and hiding the panel leaves the editor's prompt text intact
    // and never triggers a send or logs an entry.
    clearPanelState();
    hidePanel();
  }

  function applySettings(stored) {
    var prevMode = settings.mode;
    var prevLang = settings.language;
    settings = mergeSettings(stored, SUPPORTED_HOSTS);
    if (!isEnabledForCurrentHost()) {
      disableActiveUI();
      return;
    }
    if (prevLang !== settings.language) {
      var afterEl = document.getElementById(AFTER_ID);
      if (afterEl) {
        afterEl.remove();
        showAfterCheck();
      }
      var curtainEl = document.getElementById(FOCUS_ID);
      if (curtainEl) {
        curtainEl.remove();
        if (lastCurtain) showFocusCurtain(lastCurtain.thought, lastCurtain.mode, lastCurtain.tried, lastCurtain.hypothesis);
      }
    }
    if (prevMode !== settings.mode || prevLang !== settings.language) {
      buildPanel();
    }
    updatePanelVisibility();
  }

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
      hosts: hostsFor('chatgpt'),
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
      hosts: hostsFor('claude'),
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
      hosts: hostsFor('gemini'),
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
      hosts: hostsFor('perplexity'),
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
      hosts: hostsFor('deepseek'),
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
      hosts: hostsFor('grok'),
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
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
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

  // Invariant: NEVER cache `findEditor()` / `findSendButton()` results across
  // sends. SPA editors and submit buttons are frequently replaced in place.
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

  async function updateLast(patch) {
    try {
      var data = await chrome.storage.local.get(STORE_KEY);
      var log = data[STORE_KEY] || [];
      if (!log.length) return;
      Object.assign(log[log.length - 1], patch);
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
    if (s.includes('?')) score += 1;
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
    if (!isEnabledForCurrentHost()) return false;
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
    if (!isEnabledForCurrentHost() || !settings.triage) return;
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
    var row = '<div class="pp-conf"><span class="pp-conf-label">' + esc(labelText) + '</span>';
    for (var n = 1; n <= 5; n++) {
      row += '<button type="button" data-v="' + n + '" aria-label="' +
        esc(t('content.confidenceAria', { n: n })) + '">' + n + '</button>';
    }
    return row + '</div>';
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
    'test', 'testing', 'asdf', 'n a', 'none', 'no idea',
    'पता नहीं', 'नहीं पता', 'टेस्ट', 'परीक्षण', 'कुछ नहीं'
  ];

  function isLowEffortThought(text) {
    var t = String(text == null ? '' : text).trim().toLowerCase();
    if (!t) return false;
    var words = t.split(/\s+/).filter(Boolean);
    if (words.length < 3) return true;
    var flat = t.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    return LOW_EFFORT_WORDS.includes(flat);
  }

  function coachTip(mode, thought, tried, reflectChecked) {
    var text = String(thought == null ? '' : thought).trim();
    var tr = (typeof t === 'function')
      ? function (key, fallback) { return t(key); }
      : function (key, fallback) { return fallback; };
    if ((mode === 'deep' || mode === 'reflect') && isLowEffortThought(text)) {
      return tr('content.tipPlaceholder', 'That looks like a placeholder \u2014 write your own guess in a full sentence.');
    }
    if (text.length < 15) return tr('content.tipShort', 'One full sentence works best \u2014 what do you already suspect?');
    if (text.includes('?')) return tr('content.tipQuestion', 'Before asking \u2014 write your own best guess as the thought.');
    if (mode === 'deep' && !String(tried == null ? '' : tried).trim()) return tr('content.tipDeepTried', 'Fill in what you\u2019ve already tried \u2014 even one line helps.');
    if (mode === 'reflect' && !reflectChecked) return tr('content.tipReflect', 'Tick the box only if you really gave it a moment first.');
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
      if (gapDays >= 5) {
        return { tier: 'nudge', message: typeof t === 'function' ? t('content.gapNudge') : 'It\'s been a while \u2014 one sentence is enough.' };
      }
    }
    var recent = list.slice(-10);
    var reviewed = 0;
    for (var j = 0; j < recent.length; j++) {
      var r = recent[j];
      if (r && (r.changed === true || r.changed === false)) reviewed++;
    }
    var recentRate = recent.length ? reviewed / recent.length : 0;
    if (recentRate < 0.3) {
      return { tier: 'nudge', message: typeof t === 'function' ? t('content.reviewNudge') : 'Reviews take 10 seconds and make your log useful.' };
    }
    var streak = localDayStreak(list);
    if (streak >= 5 && recentRate >= 0.5) {
      return {
        tier: 'light',
        message: typeof t === 'function' ? t('content.streakPraise', { n: streak }) : 'You\'re on a ' + streak + '-day streak \u2014 keep it up.'
      };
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
    if (panel && panelMode === settings.mode && panelLang === settings.language && document.body.contains(panel)) return;
    if (panel && document.body.contains(panel)) panel.remove();
    panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.setAttribute('lang', I18N ? I18N.normalizeLanguage(settings.language) : 'en');
    panel.classList.add('hidden');
    panelMode = settings.mode;
    panelLang = settings.language;

    var parts = [];
    parts.push('<div class="pp-title">' + esc(t('content.panelTitle')) + '</div>');
    parts.push('<textarea class="pp-thought-input" placeholder="' + esc(t('content.thoughtPlaceholder')) + '"></textarea>');
    if (settings.mode === 'deep') {
      parts.push('<textarea class="pp-deep-tried" placeholder="' + esc(t('content.triedPlaceholder')) + '"></textarea>');
      parts.push('<textarea class="pp-deep-hyp" placeholder="' + esc(t('content.hypPlaceholder')) + '"></textarea>');
    }
    if (settings.mode === 'reflect') {
      parts.push('<label class="pp-reflect"><input type="checkbox" class="pp-reflect-check"> ' + esc(t('content.reflectLabel')) + '</label>');
    }
    if (settings.coach) {
      parts.push('<div class="pp-coach-tip"></div>');
    }
    parts.push(buildConfRow(t('content.confidenceQuestion')));
    parts.push('<div class="pp-row">');
    parts.push('  <span class="pp-hint">' + esc(t('content.attachHint')) + '</span>');
    parts.push('  <button type="button" class="pp-skip">' + esc(t('content.skip')) + '</button>');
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
    updateOnboardingTooltip(panel);
    applyMomentum(panel);
  }

  function showPanel() {
    buildPanel();
    updateOnboardingTooltip(panel);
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

  function scheduleAfterCheck() {
    if (afterTimer) { clearTimeout(afterTimer); afterTimer = null; }
    removeAfterCheck();
    afterTimer = setTimeout(function () {
      afterTimer = null;
      showAfterCheck();
    }, AFTER_DELAY_MS);
  }

  function showAfterCheck() {
    if (document.getElementById(AFTER_ID)) return;
    confAfterSel = null;
    var d = document.createElement('div');
    d.id = AFTER_ID;
    d.setAttribute('lang', I18N ? I18N.normalizeLanguage(settings.language) : 'en');
    d.innerHTML = [
      '<div class="pp-title">' + esc(t('content.afterTitle')) + '</div>',
      '<textarea placeholder="' + esc(t('content.afterPlaceholder')) + '"></textarea>',
      buildConfRow(t('content.confidenceAfterQuestion')),
      '<div class="pp-row">',
      '  <button type="button" class="pp-dismiss">' + esc(t('content.afterDismiss')) + '</button>',
      '  <button type="button" class="pp-save primary">' + esc(t('content.afterSave')) + '</button>',
      '</div>'
    ].join('');
    document.body.appendChild(d);
    wireConfButtons(d, function () { return confAfterSel; }, function (v) { confAfterSel = v; });
    d.querySelector('.pp-dismiss').addEventListener('click', function () { d.remove(); });
    d.querySelector('.pp-save').addEventListener('click', async function () {
      var note = d.querySelector('textarea').value.trim();
      await updateLast({ changed: !!note, note: note, confAfter: confAfterSel });
      d.remove();
    });
  }

  function showFocusCurtain(thought, mode, tried, hypothesis) {
    if (document.getElementById(FOCUS_ID)) return;
    lastCurtain = { thought: thought, mode: mode, tried: tried, hypothesis: hypothesis };
    var extras = '';
    if (mode === 'deep') {
      if (tried) extras += '<div class="pp-focus-line"><b>' + esc(t('content.focusTried')) + '</b> ' + esc(tried) + '</div>';
      if (hypothesis) extras += '<div class="pp-focus-line"><b>' + esc(t('content.focusHypothesis')) + '</b> ' + esc(hypothesis) + '</div>';
    }
    var c = document.createElement('div');
    c.id = FOCUS_ID;
    c.setAttribute('lang', I18N ? I18N.normalizeLanguage(settings.language) : 'en');
    c.innerHTML = [
      '<div class="pp-focus-card">',
      '  <div class="pp-focus-title">' + esc(t('content.focusTitle')) + '</div>',
      '  <div class="pp-focus-label">' + esc(t('content.firstThought')) + '</div>',
      '  <div class="pp-focus-thought">' + esc(thought) + '</div>',
      '  ' + extras,
      '  <div class="pp-focus-hint">' + esc(t('content.focusHint')) + '</div>',
      '  <button type="button" class="pp-focus-show">' + esc(t('content.showAnswer')) + '</button>',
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

  function runInterception(editor, thought) {
    var originalPrompt = getEditorText(editor);
    var prefix = t('content.prefix', { thought: thought });
    injectPrefix(editor, prefix);
    hidePanel();

    var tried = triedEl ? triedEl.value.trim() : '';
    var hypothesis = hypothesisEl ? hypothesisEl.value.trim() : '';
    var reflectConfirmed = reflectEl ? !!reflectEl.checked : null;

    logEntry({
      ts: Date.now(),
      host: location.hostname,
      prompt: originalPrompt,
      thought: thought,
      changed: null,
      note: '',
      confBefore: confBeforeSel,
      confAfter: null,
      mode: settings.mode,
      tried: settings.mode === 'deep' ? (tried || null) : null,
      hypothesis: settings.mode === 'deep' ? (hypothesis || null) : null,
      reflectConfirmed: settings.mode === 'reflect' ? reflectConfirmed : null
    });
    scheduleAfterCheck();
    markGateDone();
    if (settings.focusMode) {
      showFocusCurtain(thought, settings.mode, tried, hypothesis);
    }
    clearPanelState();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      var c = document.getElementById(FOCUS_ID);
      if (c) { c.remove(); return; }
    }
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    var editor = findEditor();
    if (!editor) return;
    if (e.target !== editor && !editor.contains(e.target)) return;
    if (bypass) { bypass = false; return; }
    if (!HAS_ON_CHANGED) refreshSettingsFromStorage();
    if (!isEnabledForCurrentHost()) return;

    var thought = thoughtEl ? thoughtEl.value.trim() : '';
    if (!thought) return;

    e.preventDefault();
    e.stopPropagation();

    runInterception(editor, thought);

    bypass = true;
    setTimeout(function () { dispatchEnter(editor); }, 40);

    setTimeout(function () {
      bypass = false;
      if (getEditorText(editor).length > 0) {
        var btn = findSendButton();
        if (btn) btn.click();
      }
    }, 400);
  }

  function onClick(e) {
    if (bypass) { bypass = false; return; }
    var btn = isSendButton(e.target);
    if (!btn) return;
    var editor = findEditor();
    if (!editor) return;
    if (!HAS_ON_CHANGED) refreshSettingsFromStorage();
    if (!isEnabledForCurrentHost()) return;
    var thought = thoughtEl ? thoughtEl.value.trim() : '';
    if (!thought) return;

    e.preventDefault();
    e.stopPropagation();

    runInterception(editor, thought);

    bypass = true;
    setTimeout(function () { btn.click(); }, 40);

    setTimeout(function () {
      bypass = false;
      if (getEditorText(editor).length > 0) {
        var b = findSendButton();
        if (b) b.click();
      }
    }, 400);
  }

  function onFocusIn(e) {
    var ed = findEditor();
    if (!ed) return;
    if (e.target === ed || ed.contains(e.target)) {
      activeEditor = ed;
      if (!HAS_ON_CHANGED) refreshSettingsFromStorage();
      updatePanelVisibility();
    }
  }

  function onInput(e) {
    if (!isEnabledForCurrentHost() || !settings.triage) return;
    var ed = findEditor();
    if (!ed) return;
    if (e.target === ed || ed.contains(e.target)) {
      scheduleTriageCheck();
    }
  }

  function onMouseDown(e) {
    if (!panel || panel.classList.contains('hidden')) return;
    if (panel.contains(e.target)) return;
    if (activeEditor && (activeEditor === e.target || activeEditor.contains(e.target))) return;
    hidePanel();
  }

  // Register document-level listeners once per content-script lifetime using
  // named module-scope handlers so SPA route changes never accumulate listeners.
  var SEND_LISTENER_FLAG = '__vorrowSendListenersCount';
  if (!window[SEND_LISTENER_FLAG]) {
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('input', onInput, true);
    document.addEventListener('mousedown', onMouseDown);
    window[SEND_LISTENER_FLAG] = 1;
  }

  if (window.__vorrowDebug) {
    window.__vorrowDebugSendListenerCount = function () {
      return window[SEND_LISTENER_FLAG] || 0;
    };
  }

  new MutationObserver(function () {
    if (panel && !document.body.contains(panel)) {
      document.body.appendChild(panel);
      setConfUI(panel, confBeforeSel);
    }
  }).observe(document.body, { childList: true });

  if (HAS_ON_CHANGED) {
    chrome.storage.onChanged.addListener(function (changes, areaName) {
      if (areaName === 'local') {
        if (changes[SETTINGS_KEY]) {
          applySettings(changes[SETTINGS_KEY].newValue);
        }
        if (changes[DAY_GATE_KEY]) {
          var g = changes[DAY_GATE_KEY].newValue || {};
          dayGateDate = g.date || '';
          updatePanelVisibility();
        }
        if (changes[ONBOARDING_KEY]) {
          var ob = changes[ONBOARDING_KEY].newValue;
          onboardingSeen = !!(ob && typeof ob === 'object' && !Array.isArray(ob) && ob.seen === true);
          if (panel) updateOnboardingTooltip(panel);
        }
      } else if (areaName === 'session') {
        if (changes[SESSION_GATE_KEY]) {
          var s2 = changes[SESSION_GATE_KEY].newValue || {};
          sessionGateDone = !!s2.done;
          updatePanelVisibility();
        }
      }
    });
  }

  Promise.all([
    chrome.storage.local.get([SETTINGS_KEY, DAY_GATE_KEY, STORE_KEY, ONBOARDING_KEY]),
    chrome.storage.session.get(SESSION_GATE_KEY).catch(function () { return {}; })
  ]).then(function (results) {
    var localData = results[0] || {};
    var sessionData = results[1] || {};
    var initialLog = Array.isArray(localData[STORE_KEY]) ? localData[STORE_KEY] : [];
    settings = mergeSettings(localData[SETTINGS_KEY], SUPPORTED_HOSTS);
    dayGateDate = (localData[DAY_GATE_KEY] || {}).date || '';
    sessionGateDone = !!((sessionData[SESSION_GATE_KEY] || {}).done);
    hasLogEntries = initialLog.length > 0;
    onboardingSeen = !isFirstRunForGate(initialLog, localData[ONBOARDING_KEY]);
    var siteEnabled = isEnabledForCurrentHost();
    if (siteEnabled) {
      buildPanel();
    } else {
      disableActiveUI();
    }
    var readyMomentum = momentumTier(initialLog, settings.adaptive).tier;
    console.log('[Pause] adapter: ' + SITE_NAME + ' (' + location.hostname + ', enabled: ' + (siteEnabled ? 'on' : 'off') + ', sync: ' + (HAS_ON_CHANGED ? 'onChanged' : 'per-send') + ')');
    console.log('[Pause] ready (frequency: ' + settings.frequency + ', triage: ' + (settings.triage ? 'on' : 'off') + ', confidence: on, mode: ' + settings.mode + ', focus: ' + (settings.focusMode ? 'on' : 'off') + ', coach: ' + (settings.coach ? 'on' : 'off') + ', momentum: ' + readyMomentum + ')');
  });
})();
