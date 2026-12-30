# Vorrow — V2 Roadmap

After completing the P0/P1 store-readiness tasks in `REMAINING_TASKS.md`:

1. **Cross-Browser Store Releases**
   - Chrome Web Store submission (v2.2.1+, refreshed screenshots, verified privacy listing).
   - Firefox AMO release via `manifest.firefox.json` and `scripts/package-firefox.sh`.
2. **Thinking Coach Expansion (Strictly Opt-In)**
   - Optional native Anthropic `/v1/messages` adapter behind existing `coachEndpointAllowed()` validation.
   - Configurable prompt templates while keeping zero default network calls.
3. **Browser-Level Automated QA**
   - Dev-only Playwright harness testing extension popup, encrypted export/import round-trip, and content-script panel on local HTML fixtures.
4. **Longitudinal Insights (Local-Only)**
   - Exportable anonymized aggregate summary (opt-in) for optional user reflection studies, keeping raw logs encrypted and strictly local.
