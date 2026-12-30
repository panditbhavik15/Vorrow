# Vorrow — Bugs and Fixes

## Verified Issues Fixed in This Audit

| ID | File | Issue | Fix |
|---|---|---|---|
| `VOR-DOC-001` | `README.md` | Listed `VOR-SEC-001` as an open medium finding even though `coachEndpointAllowed()` in `pause-ext/popup.js` was already hardened in `2.2.1`. | Updated `README.md` to accurately reflect that `VOR-SEC-001` is resolved in `2.2.1` and links to `SECURITY_AUDIT.md`. |

## Verified Issues Tracked (Not Changed Here)

| ID | File | Issue | Recommended Fix |
|---|---|---|---|
| `VOR-DOC-002` | `study/QA.md` | Header and step 1 say `v2.2` / `2.2.0` and steps 7–8 test removed plaintext **Export JSON** / **Export CSV** buttons. | Update `study/QA.md` to `2.2.1` and replace steps 7–8 with encrypted export/import verification steps. |
| `VOR-PKG-001` | `pause-ext/manifest.firefox.json` | Referenced by `README.md` and `study/LAUNCH_READINESS.md` but does not exist in repo yet. | Create MV3 Firefox manifest with `browser_specific_settings.gecko` and packaging script. |
| `VOR-IMG-001` | `docs/screenshots/popup.png`, `docs/screenshots/insights.png` | Show older v1.0.x popup UI. | Refresh screenshots on live Chrome before store submission. |
