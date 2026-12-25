(function (root) {
  'use strict';

  var REAL_BROWSER = (typeof root !== 'undefined' && root && root.browser) ? root.browser : null;
  var REAL_CHROME = (typeof root !== 'undefined' && root && root.chrome) ? root.chrome : null;

  var isFirefox = (function () {
    if (REAL_BROWSER && REAL_BROWSER.runtime && typeof REAL_BROWSER.runtime.getBrowserInfo === 'function') {
      return true;
    }
    var nav = (typeof root !== 'undefined' && root && root.navigator) ? root.navigator : null;
    var ua = nav && typeof nav.userAgent === 'string' ? nav.userAgent : '';
    return ua.includes('Firefox/');
  })();

  var api = (isFirefox && REAL_BROWSER) ? REAL_BROWSER : (REAL_CHROME || REAL_BROWSER || null);
  var storage = api && api.storage ? api.storage : null;
  var runtime = api && api.runtime ? api.runtime : null;
  var tabs = api && api.tabs ? api.tabs : null;

  // Synchronous browser detection.
  // Order: isFirefox flag -> Firefox/ UA -> Edg/ UA -> navigator.brave -> chrome fallback.
  // Note: navigator.brave.isBrave() is async; sync check treats presence of navigator.brave
  // as Brave, and callers may optionally verify asynchronously.
  function detectBrowser(navOverride) {
    var usingOverride = arguments.length > 0 && navOverride !== undefined;
    if (!usingOverride && isFirefox) return 'firefox';
    var nav = usingOverride
      ? navOverride
      : ((typeof root !== 'undefined' && root && root.navigator) ? root.navigator : null);
    var ua = nav && typeof nav.userAgent === 'string' ? nav.userAgent : '';
    if (ua.includes('Firefox/')) return 'firefox';
    if (ua.includes('Edg/')) return 'edge';
    if (nav && nav.brave) return 'brave';
    return 'chrome';
  }

  function getExtensionId() {
    if (runtime && typeof runtime.id === 'string' && runtime.id.length > 0) {
      return runtime.id;
    }
    return '';
  }

  // Pure URL mapping for each supported browser's extension management page.
  // Unknown browsers fall back to the Chromium default (`chrome://extensions`).
  // If `extensionId` is empty or unavailable, returns the bare URL without `?id=`.
  function getExtensionsPageUrl(extensionId, browserName) {
    var target = typeof browserName === 'string' && browserName.length > 0
      ? browserName.trim().toLowerCase()
      : detectBrowser();
    var id = typeof extensionId === 'string'
      ? extensionId.trim()
      : (extensionId === undefined ? getExtensionId() : '');

    if (target === 'firefox') {
      // No reliable deep-link to a specific extension inside about:addons.
      return 'about:addons';
    }

    var base;
    if (target === 'edge') base = 'edge://extensions';
    else if (target === 'brave') base = 'brave://extensions';
    else base = 'chrome://extensions'; // chrome + unknown browser fallback

    return id ? (base + '/?id=' + encodeURIComponent(id)) : base;
  }

  // Recommended open strategy per browser (no "tabs" permission required).
  // - chrome/edge/brave: Approach A (<a target="_blank" rel="noopener">), fallback B (tabs.create).
  // - firefox: Approach C (plain-text instruction) because privileged about:addons
  //   URLs are blocked from both extension popup anchors and browser.tabs.create.
  function getOpenStrategy(browserName) {
    var target = typeof browserName === 'string' && browserName.length > 0
      ? browserName.trim().toLowerCase()
      : detectBrowser();
    if (target === 'firefox') return 'instructions';
    return 'anchor';
  }

  var exported = {
    isFirefox: isFirefox,
    api: api,
    storage: storage,
    runtime: runtime,
    tabs: tabs,
    detectBrowser: detectBrowser,
    getExtensionId: getExtensionId,
    getExtensionsPageUrl: getExtensionsPageUrl,
    getOpenStrategy: getOpenStrategy
  };

  Object.freeze(exported);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
  if (root) {
    root.VorrowBrowser = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
