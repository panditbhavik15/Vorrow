(function () {
  const PANEL_ID = 'pause-panel';
  let panel = null;
  let thoughtEl = null;
  let activeEditor = null;

  const EDITOR_SELECTORS = [
    'div#prompt-textarea[contenteditable="true"]',
    'div.ProseMirror[contenteditable="true"]',
    'div.ql-editor[contenteditable="true"]',
    'div[contenteditable="true"][role="textbox"]',
    'textarea#prompt-textarea',
    'textarea[data-id="root"]'
  ];

  function findEditor() {
    for (const sel of EDITOR_SELECTORS) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function buildPanel() {
    if (panel && document.body.contains(panel)) return;
    panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.classList.add('hidden');
    panel.innerHTML = [
      '<div class="pp-title">Before you ask — what\u2019s your first thought?</div>',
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
    });
  }

  function showPanel() {
    buildPanel();
    panel.classList.remove('hidden');
  }

  function hidePanel() {
    if (panel) panel.classList.add('hidden');
  }

  document.addEventListener('focusin', function (e) {
    const ed = findEditor();
    if (!ed) return;
    if (e.target === ed || ed.contains(e.target)) {
      activeEditor = ed;
      showPanel();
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

  buildPanel();
  console.log('[Pause] panel ready');
})();
