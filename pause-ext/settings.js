(function (root) {
  'use strict';

  var SETTINGS_KEY = 'pause_settings_v1';

  // Single source of truth for supported sites and their hosts (adapter order).
  // Both content.js and popup.js derive host lists and UI rows from this list.
  var SITE_DEFINITIONS = [
    { name: 'chatgpt', displayName: 'ChatGPT', hosts: ['chatgpt.com', 'chat.openai.com'] },
    { name: 'claude', displayName: 'Claude', hosts: ['claude.ai'] },
    { name: 'gemini', displayName: 'Gemini', hosts: ['gemini.google.com'] },
    { name: 'perplexity', displayName: 'Perplexity', hosts: ['perplexity.ai'] },
    { name: 'deepseek', displayName: 'DeepSeek', hosts: ['deepseek.com', 'chat.deepseek.com'] },
    { name: 'grok', displayName: 'Grok', hosts: ['grok.com'] }
  ];

  var SUPPORTED_HOSTS = [];
  var SUPPORTED_HOST_ENTRIES = [];
  var DEFAULT_SITES = {};

  for (var i = 0; i < SITE_DEFINITIONS.length; i++) {
    var def = SITE_DEFINITIONS[i];
    for (var j = 0; j < def.hosts.length; j++) {
      var h = def.hosts[j];
      SUPPORTED_HOSTS.push(h);
      SUPPORTED_HOST_ENTRIES.push({
        name: def.name,
        displayName: def.displayName,
        host: h,
        multiHost: def.hosts.length > 1
      });
      DEFAULT_SITES[h] = true;
    }
  }

  var DEFAULT_SETTINGS = {
    frequency: 'every',
    triage: false,
    mode: 'quick',
    focusMode: false,
    coach: true,
    adaptive: true,
    masterEnabled: true,
    defaultForOthers: true,
    sites: DEFAULT_SITES
  };

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function normalizeHost(host) {
    return String(host == null ? '' : host).trim().toLowerCase();
  }

  // Maps redirect/www aliases (e.g. www.perplexity.ai) to their canonical
  // supported host key when the exact hostname is not in supportedHosts.
  function resolveHostKey(hostname, supportedHosts) {
    var h = normalizeHost(hostname);
    if (!h) return '';
    var list = Array.isArray(supportedHosts) ? supportedHosts : SUPPORTED_HOSTS;
    if (list.indexOf(h) !== -1) return h;
    if (h.indexOf('www.') === 0) {
      var stripped = h.slice(4);
      if (list.indexOf(stripped) !== -1) return stripped;
    }
    return h;
  }

  // Pure helper: returns a fully populated settings object without mutating
  // `stored`. Preserves every existing field (including unknown future fields)
  // and fills only missing/non-boolean new fields with safe defaults.
  // Missing site keys inherit `defaultForOthers` so removing a host key from
  // storage respects the configured fallback.
  function mergeSettings(stored, supportedHosts) {
    var src = isPlainObject(stored) ? stored : {};
    var hosts = Array.isArray(supportedHosts) ? supportedHosts : SUPPORTED_HOSTS;

    var merged = {};
    var keys = Object.keys(src);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k !== 'sites') merged[k] = src[k];
    }

    merged.frequency = src.frequency || DEFAULT_SETTINGS.frequency;
    merged.triage = hasOwn(src, 'triage') ? !!src.triage : DEFAULT_SETTINGS.triage;
    merged.mode = src.mode || DEFAULT_SETTINGS.mode;
    merged.focusMode = hasOwn(src, 'focusMode') ? !!src.focusMode : DEFAULT_SETTINGS.focusMode;
    merged.coach = hasOwn(src, 'coach') ? src.coach !== false : DEFAULT_SETTINGS.coach;
    merged.adaptive = hasOwn(src, 'adaptive') ? src.adaptive !== false : DEFAULT_SETTINGS.adaptive;

    merged.masterEnabled = typeof src.masterEnabled === 'boolean'
      ? src.masterEnabled
      : DEFAULT_SETTINGS.masterEnabled;
    merged.defaultForOthers = typeof src.defaultForOthers === 'boolean'
      ? src.defaultForOthers
      : DEFAULT_SETTINGS.defaultForOthers;

    var nextSites = {};
    var srcSites = isPlainObject(src.sites) ? src.sites : {};
    var srcSiteKeys = Object.keys(srcSites);
    for (var j = 0; j < srcSiteKeys.length; j++) {
      var sk = srcSiteKeys[j];
      if (typeof srcSites[sk] === 'boolean') {
        nextSites[normalizeHost(sk)] = srcSites[sk];
      }
    }
    for (var m = 0; m < hosts.length; m++) {
      var hostKey = normalizeHost(hosts[m]);
      if (hostKey && !hasOwn(nextSites, hostKey)) {
        nextSites[hostKey] = merged.defaultForOthers;
      }
    }
    merged.sites = nextSites;

    return merged;
  }

  // Pure helper: determines whether Vorrow should intercept on `host`.
  // Missing host keys fall back to `defaultForOthers`.
  function resolveEnabled(settings, host) {
    var s = isPlainObject(settings) ? settings : {};
    if (s.masterEnabled === false) return false;
    var defaultOthers = typeof s.defaultForOthers === 'boolean'
      ? s.defaultForOthers
      : DEFAULT_SETTINGS.defaultForOthers;
    var sites = isPlainObject(s.sites) ? s.sites : null;
    var hostKey = normalizeHost(host);
    if (sites && hostKey && hasOwn(sites, hostKey) && typeof sites[hostKey] === 'boolean') {
      return sites[hostKey];
    }
    return defaultOthers;
  }

  function freezeDeep(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    Object.freeze(obj);
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      freezeDeep(obj[keys[i]]);
    }
    return obj;
  }

  var api = {
    SETTINGS_KEY: SETTINGS_KEY,
    SITE_DEFINITIONS: SITE_DEFINITIONS,
    SUPPORTED_HOSTS: SUPPORTED_HOSTS,
    SUPPORTED_HOST_ENTRIES: SUPPORTED_HOST_ENTRIES,
    DEFAULT_SITES: DEFAULT_SITES,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    mergeSettings: mergeSettings,
    resolveEnabled: resolveEnabled,
    resolveHostKey: resolveHostKey
  };

  freezeDeep(SITE_DEFINITIONS);
  Object.freeze(SUPPORTED_HOSTS);
  Object.freeze(SUPPORTED_HOST_ENTRIES);
  Object.freeze(DEFAULT_SITES);
  Object.freeze(DEFAULT_SETTINGS);
  Object.freeze(api);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.VorrowSettings = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
