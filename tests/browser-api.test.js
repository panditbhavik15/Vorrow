'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vorBrowser = require('../pause-ext/browser-api.js');

test('detectBrowser identifies chrome, edge, firefox, brave, and unknown fallback', () => {
  assert.equal(
    vorBrowser.detectBrowser({ userAgent: 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36' }),
    'chrome'
  );
  assert.equal(
    vorBrowser.detectBrowser({ userAgent: 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0' }),
    'edge'
  );
  assert.equal(
    vorBrowser.detectBrowser({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; rv:133.0) Gecko/20100101 Firefox/133.0' }),
    'firefox'
  );
  assert.equal(
    vorBrowser.detectBrowser({ userAgent: 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36', brave: { isBrave: async () => true } }),
    'brave'
  );
  assert.equal(
    vorBrowser.detectBrowser({ userAgent: 'Mozilla/5.0 Chrome/131.0.0.0', brave: {} }),
    'brave'
  );
  assert.equal(
    vorBrowser.detectBrowser({ userAgent: 'UnknownAgent/1.0' }),
    'chrome'
  );
  assert.equal(vorBrowser.detectBrowser(null), 'chrome');
});

test('getExtensionsPageUrl returns browser-specific URLs with and without extensionId', () => {
  assert.equal(vorBrowser.getExtensionsPageUrl('abc', 'chrome'), 'chrome://extensions/?id=abc');
  assert.equal(vorBrowser.getExtensionsPageUrl('abc', 'edge'), 'edge://extensions/?id=abc');
  assert.equal(vorBrowser.getExtensionsPageUrl('abc', 'brave'), 'brave://extensions/?id=abc');
  assert.equal(vorBrowser.getExtensionsPageUrl('abc', 'firefox'), 'about:addons');

  assert.equal(vorBrowser.getExtensionsPageUrl('', 'chrome'), 'chrome://extensions');
  assert.equal(vorBrowser.getExtensionsPageUrl(undefined, 'chrome'), 'chrome://extensions');
  assert.equal(vorBrowser.getExtensionsPageUrl('', 'edge'), 'edge://extensions');
  assert.equal(vorBrowser.getExtensionsPageUrl('', 'brave'), 'brave://extensions');
  assert.equal(vorBrowser.getExtensionsPageUrl('', 'firefox'), 'about:addons');
  assert.equal(vorBrowser.getExtensionsPageUrl('abc', 'unknown-browser'), 'chrome://extensions/?id=abc');
  assert.equal(vorBrowser.getExtensionsPageUrl('', 'unknown-browser'), 'chrome://extensions');
});

test('getExtensionsPageUrl and detectBrowser are pure and getOpenStrategy matches policy', () => {
  const ua = { userAgent: 'Mozilla/5.0 Chrome/131.0.0.0 Edg/131.0.0.0' };
  assert.equal(vorBrowser.detectBrowser(ua), vorBrowser.detectBrowser(ua));
  assert.equal(
    vorBrowser.getExtensionsPageUrl('ext-1', 'edge'),
    vorBrowser.getExtensionsPageUrl('ext-1', 'edge')
  );
  assert.equal(vorBrowser.getExtensionId(), '');
  assert.equal(vorBrowser.getOpenStrategy('chrome'), 'anchor');
  assert.equal(vorBrowser.getOpenStrategy('edge'), 'anchor');
  assert.equal(vorBrowser.getOpenStrategy('brave'), 'anchor');
  assert.equal(vorBrowser.getOpenStrategy('firefox'), 'instructions');
  assert.equal(Object.isFrozen(vorBrowser), true);
});
