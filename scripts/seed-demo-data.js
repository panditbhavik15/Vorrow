/**
 * DEV-ONLY screenshot fixture script — NOT part of pause-ext/ and NOT shipped.
 *
 * Usage (in Vorrow popup DevTools Console):
 *   1. Paste this entire script and run it.
 *   2. Reload the popup to inspect realistic redacted demo data.
 *   3. When done capturing screenshots, run:
 *        await window.__vorrowDemoCleanup();
 */
(async function seedVorrowDemoData() {
  'use strict';

  const day = 86400000;
  const now = new Date();
  const baseMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0, 0).getTime();

  function ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function mondayOf(d) {
    const dayIdx = (d.getDay() + 6) % 7;
    return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayIdx));
  }

  const demoLog = [
    {
      ts: baseMs - 6 * day,
      host: 'chatgpt.com',
      mode: 'deep',
      prompt: 'Compare SQLite and IndexedDB for a local-first browser app.',
      thought: 'SQLite is better for complex queries, IndexedDB needs less setup.',
      tried: 'Read MDN storage quota notes',
      hypothesis: 'IndexedDB fits small key-value logs better.',
      changed: true,
      note: 'Realized chrome.storage.local is simpler for under 500 entries.',
      confBefore: 3,
      confAfter: 5
    },
    {
      ts: baseMs - 4 * day,
      host: 'claude.ai',
      mode: 'reflect',
      prompt: 'Outline trade-offs between polling and storage.onChanged listeners.',
      thought: 'Event listeners avoid unnecessary wakeups and stale reads.',
      reflectConfirmed: true,
      changed: false,
      note: '',
      confBefore: 4,
      confAfter: 4
    },
    {
      ts: baseMs - 2 * day,
      host: 'gemini.google.com',
      mode: 'quick',
      prompt: 'How do I check WCAG 2.1 contrast ratios for dark mode buttons?',
      thought: 'Check relative luminance ratio against 4.5:1 for normal text.',
      changed: true,
      note: 'Darkened button fill from #4f7cff to #2b5cd9 for 5.78:1 contrast.',
      confBefore: 2,
      confAfter: 4
    },
    {
      ts: baseMs - 1 * day,
      host: 'perplexity.ai',
      mode: 'quick',
      prompt: 'Summarize W3C Secure Contexts rules for localhost.',
      thought: 'Loopback addresses are treated as potentially trustworthy.',
      changed: null,
      note: '',
      confBefore: 4,
      confAfter: null
    },
    {
      ts: baseMs - 3600000,
      host: 'deepseek.com',
      mode: 'deep',
      prompt: 'When should I use PBKDF2-SHA256 instead of Argon2id?',
      thought: 'When Web Crypto is required with zero third-party libraries.',
      tried: 'Checked SubtleCrypto algorithm support',
      hypothesis: '600,000 iterations meets OWASP baseline.',
      changed: false,
      note: '',
      confBefore: 4,
      confAfter: 4
    }
  ];

  const prevWeek = new Date(now.getTime() - 7 * day);
  const twoWeeksAgo = new Date(now.getTime() - 14 * day);
  const demoWeekly = {
    schemaVersion: 1,
    weeks: [
      {
        weekStart: mondayOf(prevWeek),
        generatedAt: prevWeek.toISOString(),
        viewedAt: prevWeek.toISOString(),
        skippedAt: null,
        commitment: 'Write a concrete hypothesis before using deep mode.',
        committedAt: prevWeek.toISOString(),
        followUp: {
          answer: 'yes',
          answeredAt: now.toISOString(),
          note: 'Did this on 3 design prompts.'
        },
        weekStatsSnapshot: { total: 4, reflected: 3, dismissed: 1, changeRate: 67, reasonCounts: {}, platformCounts: {}, currentStreak: 4 },
        highlightedEntryId: String(demoLog[0].ts)
      },
      {
        weekStart: mondayOf(twoWeeksAgo),
        generatedAt: twoWeeksAgo.toISOString(),
        viewedAt: twoWeeksAgo.toISOString(),
        skippedAt: null,
        commitment: 'Review after-check notes before closing the tab.',
        committedAt: twoWeeksAgo.toISOString(),
        followUp: {
          answer: 'partially',
          answeredAt: prevWeek.toISOString(),
          note: 'Skipped two late-night sessions.'
        },
        weekStatsSnapshot: { total: 3, reflected: 2, dismissed: 1, changeRate: 50, reasonCounts: {}, platformCounts: {}, currentStreak: 2 },
        highlightedEntryId: String(demoLog[2].ts)
      }
    ]
  };

  await chrome.storage.local.set({
    pause_log_v1: demoLog,
    pause_weekly_v1: demoWeekly,
    pause_onboarding_v1: { seen: true }
  });

  window.__vorrowDemoCleanup = async function () {
    await chrome.storage.local.remove(['pause_log_v1', 'pause_weekly_v1', 'pause_onboarding_v1']);
    console.log('[Vorrow demo] cleaned up demo data.');
  };

  console.log('[Vorrow demo] seeded', demoLog.length, 'entries and', demoWeekly.weeks.length, 'weekly records. Reload popup to view. Run await window.__vorrowDemoCleanup() to remove.');
})();
