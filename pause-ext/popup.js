(function () {
  var STORE_KEY = 'pause_log_v1';
  var list = document.getElementById('list');

  function changedLabel(changed) {
    if (changed === true) return 'Changed view';
    if (changed === false) return 'Did not change view';
    return 'Not reviewed';
  }

  function changedClass(changed) {
    if (changed === true) return 'changed-true';
    if (changed === false) return 'changed-false';
    return 'changed-null';
  }

  function makeRow(label, text, cls) {
    var row = document.createElement('div');
    row.className = 'row';
    var l = document.createElement('span');
    l.className = 'label';
    l.textContent = label;
    var v = document.createElement('span');
    if (cls) v.className = cls;
    v.textContent = text;
    row.appendChild(l);
    row.appendChild(v);
    return row;
  }

  function render(log) {
    list.textContent = '';
    if (!log || !log.length) {
      var empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'No entries yet.';
      list.appendChild(empty);
      return;
    }
    var entries = log.slice().reverse();
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i] || {};
      var card = document.createElement('div');
      card.className = 'entry';

      var meta = document.createElement('div');
      meta.className = 'meta';
      var when = e.ts ? new Date(e.ts).toLocaleString() : 'Unknown time';
      meta.textContent = when + (e.host ? ' · ' + e.host : '');
      card.appendChild(meta);

      card.appendChild(makeRow('Prompt', e.prompt || '(empty)', 'prompt'));
      card.appendChild(makeRow('Your first thought', e.thought || '(none)', 'prompt'));
      card.appendChild(makeRow('Did your view change?', changedLabel(e.changed), changedClass(e.changed)));
      card.appendChild(makeRow('Note', e.note || '(none)', 'prompt'));

      list.appendChild(card);
    }
  }

  function load() {
    chrome.storage.local.get(STORE_KEY, function (data) {
      render(data[STORE_KEY] || []);
    });
  }

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === 'local' && changes[STORE_KEY]) {
      render(changes[STORE_KEY].newValue || []);
    }
  });

  load();
})();
