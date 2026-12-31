(function (root) {
  'use strict';

  var SETTINGS_KEY = 'pause_settings_v1';
  var I18N = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./i18n.js')
    : (root && root.VorrowI18n);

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

  function normalizeLanguage(lang) {
    if (I18N && typeof I18N.normalizeLanguage === 'function') return I18N.normalizeLanguage(lang);
    return String(lang == null ? '' : lang).trim().toLowerCase() === 'hi' ? 'hi' : 'en';
  }

  var DEFAULT_SETTINGS = {
    language: 'en',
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
    if (list.includes(h)) return h;
    if (h.startsWith('www.')) {
      var stripped = h.slice(4);
      if (list.includes(stripped)) return stripped;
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

    var merged = Object.assign({}, src);
    delete merged.sites;

    merged.language = normalizeLanguage(src.language);
    merged.frequency = src.frequency || DEFAULT_SETTINGS.frequency;
    merged.triage = Object.hasOwn(src, 'triage') ? !!src.triage : DEFAULT_SETTINGS.triage;
    merged.mode = src.mode || DEFAULT_SETTINGS.mode;
    merged.focusMode = Object.hasOwn(src, 'focusMode') ? !!src.focusMode : DEFAULT_SETTINGS.focusMode;
    merged.coach = Object.hasOwn(src, 'coach') ? src.coach !== false : DEFAULT_SETTINGS.coach;
    merged.adaptive = Object.hasOwn(src, 'adaptive') ? src.adaptive !== false : DEFAULT_SETTINGS.adaptive;

    merged.masterEnabled = typeof src.masterEnabled === 'boolean'
      ? src.masterEnabled
      : DEFAULT_SETTINGS.masterEnabled;
    merged.defaultForOthers = typeof src.defaultForOthers === 'boolean'
      ? src.defaultForOthers
      : DEFAULT_SETTINGS.defaultForOthers;

    var nextSites = {};
    var srcSites = isPlainObject(src.sites) ? src.sites : {};
    Object.keys(srcSites).forEach(function (sk) {
      if (typeof srcSites[sk] === 'boolean') {
        nextSites[normalizeHost(sk)] = srcSites[sk];
      }
    });
    hosts.forEach(function (host) {
      var hostKey = normalizeHost(host);
      if (hostKey && !Object.hasOwn(nextSites, hostKey)) {
        nextSites[hostKey] = merged.defaultForOthers;
      }
    });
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
    if (sites && hostKey && Object.hasOwn(sites, hostKey) && typeof sites[hostKey] === 'boolean') {
      return sites[hostKey];
    }
    return defaultOthers;
  }

  function freezeDeep(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    Object.freeze(obj);
    Object.values(obj).forEach(freezeDeep);
    return obj;
  }

  var api = {
    SETTINGS_KEY: SETTINGS_KEY,
    SITE_DEFINITIONS: SITE_DEFINITIONS,
    SUPPORTED_HOSTS: SUPPORTED_HOSTS,
    SUPPORTED_HOST_ENTRIES: SUPPORTED_HOST_ENTRIES,
    DEFAULT_SITES: DEFAULT_SITES,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    normalizeLanguage: normalizeLanguage,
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
