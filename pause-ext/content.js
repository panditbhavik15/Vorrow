(function () {
  const PANEL_ID = 'pause-panel';
  const AFTER_ID = 'pause-after';
  const STORE_KEY = 'pause_log_v1';
  const SETTINGS_KEY = 'pause_settings_v1';
  const DAY_GATE_KEY = 'pause_day_gate_v1';
  const MAX_LOG = 500;
  const AFTER_DELAY_MS = 15000;

  let panel = null;
  let thoughtEl = null;
  let activeEditor = null;
  let bypass = false;
  let afterTimer = null;
  let settings = { frequency: 'every' };
  let dayGateDate = '';

  const EDITOR_SELECTORS = [
    'div#prompt-textarea[contenteditable="true"]',
    'div.ProseMirror[contenteditable="true"]',
    'div.ql-editor[contenteditable="true"]',
    'div[contenteditable="true"][role="textbox"]',
    'textarea#prompt-textarea',
    'textarea[data-id="root"]'
  ];

  const SEND_BUTTON_SELECTORS = [
    'button[data-testid="send-button"]',
    'button[aria-label*="Send" i]',
    'button[aria-label*="send message" i]',
    'button[type="submit"]'
  ];

  function todayLocal() {
    var d = new Date();
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function shouldGate() {
    if (settings.frequency === 'every') return true;
    if (settings.frequency === 'day') return dayGateDate !== todayLocal();
    return true;
  }

  function markGateDone() {
    if (settings.frequency === 'day') {
      var today = todayLocal();
      dayGateDate = today;
      return chrome.storage.local.set({ [DAY_GATE_KEY]: { date: today } });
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

  function findSendButton() {
    for (var i = 0; i < SEND_BUTTON_SELECTORS.length; i++) {
      var b = document.querySelector(SEND_BUTTON_SELECTORS[i]);
      if (b && !b.disabled) return b;
    }
    return null;
  }

  function isSendButton(target) {
    if (!target || !target.closest) return null;
    for (var i = 0; i < SEND_BUTTON_SELECTORS.length; i++) {
      var btn = target.closest(SEND_BUTTON_SELECTORS[i]);
      if (btn && !btn.disabled) return btn;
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

  function buildPanel() {
    if (panel && document.body.contains(panel)) return;
    panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.classList.add('hidden');
    panel.innerHTML = [
      '<div class="pp-title">Before you ask \u2014 what\u2019s your first thought?</div>',
      '<textarea placeholder="One sentence is enough. Your own guess, before the AI answers."></textarea>',
      '<div class="pp-row">',
      '  <span class="pp-hint">Your thought gets attached to the prompt</span>',
      '  <button type="button" class="pp-skip">Skip</button>',
      '</div>'
    ].join('');
    document.body.appendChild(panel);
    thoughtEl = panel.querySelector('textarea');
    panel.querySelector('.pp-skip').addEventListener('click', function () {
      if (thoughtEl) thoughtEl.value = '';
      hidePanel();
      markGateDone();
    });
  }

  function showPanel() {
    buildPanel();
    panel.classList.remove('hidden');
  }

  function hidePanel() {
    if (panel) panel.classList.add('hidden');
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
    var d = document.createElement('div');
    d.id = AFTER_ID;
    d.innerHTML = [
      '<div class="pp-title">Did your view change?</div>',
      '<textarea placeholder="Briefly \u2014 what shifted, if anything?"></textarea>',
      '<div class="pp-row">',
      '  <button type="button" class="pp-dismiss">Dismiss</button>',
      '  <button type="button" class="pp-save primary">Save</button>',
      '</div>'
    ].join('');
    document.body.appendChild(d);
    d.querySelector('.pp-dismiss').addEventListener('click', function () { d.remove(); });
    d.querySelector('.pp-save').addEventListener('click', async function () {
      var note = d.querySelector('textarea').value.trim();
      await updateLast({ changed: !!note, note: note });
      d.remove();
    });
  }

  function getEditorText(el) {
    if (!el) return '';
    return el.tagName === 'TEXTAREA' ? el.value : (el.innerText || '').trim();
  }

  function injectPrefix(editor, prefix) {
    if (editor.tagName === 'TEXTAREA') {
      editor.value = prefix + editor.value;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    editor.focus();
    var sel = window.getSelection();
    var range = document.createRange();
    range.selectNodeContents(editor);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    var ok = false;
    try { ok = document.execCommand('insertText', false, prefix); } catch (err) { ok = false; }
    if (!ok) {
      editor.textContent = prefix + editor.textContent;
      editor.dispatchEvent(new InputEvent('input', {
        bubbles: true, inputType: 'insertText', data: prefix
      }));
    }
  }

  function dispatchEnter(editor) {
    editor.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
      bubbles: true, cancelable: true
    }));
  }

  function runInterception(editor, thought) {
    var originalPrompt = getEditorText(editor);
    var prefix = 'My initial thought: ' + thought + '\n\n';
    injectPrefix(editor, prefix);
    hidePanel();

    logEntry({
      ts: Date.now(),
      host: location.hostname,
      prompt: originalPrompt,
      thought: thought,
      changed: null,
      note: ''
    });
    scheduleAfterCheck();
    markGateDone();
    if (thoughtEl) thoughtEl.value = '';
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    var editor = findEditor();
    if (!editor) return;
    if (e.target !== editor && !editor.contains(e.target)) return;
    if (bypass) { bypass = false; return; }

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
  }, true);

  document.addEventListener('click', function (e) {
    if (bypass) { bypass = false; return; }
    var btn = isSendButton(e.target);
    if (!btn) return;
    var editor = findEditor();
    if (!editor) return;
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
  }, true);

  document.addEventListener('focusin', function (e) {
    var ed = findEditor();
    if (!ed) return;
    if (e.target === ed || ed.contains(e.target)) {
      activeEditor = ed;
      if (shouldGate()) showPanel(); else hidePanel();
    }
  });

  document.addEventListener('mousedown', function (e) {
    if (!panel || panel.classList.contains('hidden')) return;
    if (panel.contains(e.target)) return;
    if (activeEditor && (activeEditor === e.target || activeEditor.contains(e.target))) return;
    hidePanel();
  });

  new MutationObserver(function () {
    if (panel && !document.body.contains(panel)) {
      document.body.appendChild(panel);
    }
  }).observe(document.body, { childList: true });

  chrome.storage.onChanged.addListener(function (changes, areaName) {
    if (areaName !== 'local') return;
    if (changes[SETTINGS_KEY]) {
      settings = changes[SETTINGS_KEY].newValue || { frequency: 'every' };
    }
    if (changes[DAY_GATE_KEY]) {
      var g = changes[DAY_GATE_KEY].newValue || {};
      dayGateDate = g.date || '';
    }
  });

  chrome.storage.local.get([SETTINGS_KEY, DAY_GATE_KEY]).then(function (data) {
    settings = data[SETTINGS_KEY] || { frequency: 'every' };
    dayGateDate = (data[DAY_GATE_KEY] || {}).date || '';
    buildPanel();
    console.log('[Pause] ready (frequency: ' + settings.frequency + ')');
  });
})();
