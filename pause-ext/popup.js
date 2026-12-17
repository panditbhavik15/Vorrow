(function () {
  const STORE_KEY = 'pause_log_v1';
  const PROMPT_MAX = 140;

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
    if (changed === true) {
      return '<span class="pp-flag changed">view changed</span>';
    }
    if (changed === false) {
      return '<span class="pp-flag same">reviewed \u2014 same</span>';
    }
    return '<span class="pp-flag unreviewed">not reviewed</span>';
  }

  function renderEntry(e) {
    var thoughtHtml = '<div class="pp-thought"><b>First thought:</b> ' + esc(e.thought) + '</div>';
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
      '  ' + afterHtml,
      '</div>'
    ].join('');
  }

  function render(log) {
    var list = document.getElementById('pp-list');
    var count = document.getElementById('pp-count');
    if (!log || !log.length) {
      count.textContent = '';
      return;
    }
    var reversed = log.slice().reverse();
    count.textContent = reversed.length + (reversed.length === 1 ? ' entry' : ' entries');
    list.innerHTML = reversed.map(renderEntry).join('');
  }

  chrome.storage.local.get(STORE_KEY).then(function (data) {
    render(data[STORE_KEY] || []);
  }).catch(function (err) {
    console.warn('[Pause] popup read failed', err);
  });
})();
