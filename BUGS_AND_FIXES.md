# Vorrow — Bugs and Fixes

## Verified Issues Fixed

| ID | File | Issue | Fix |
|---|---|---|---|
| `VOR-DOC-001` | `README.md` | Listed `VOR-SEC-001` as an open medium finding even though `coachEndpointAllowed()` in `pause-ext/popup.js` was already hardened in `2.2.1`. | Updated `README.md` to accurately reflect that `VOR-SEC-001` is resolved in `2.2.1` and links to `SECURITY_AUDIT.md`. |
| `VOR-DOC-002` | `study/QA.md` | Header and step 1 said `v2.2` / `2.2.0` and steps 7–8 tested removed plaintext **Export JSON** / **Export CSV** buttons. | Updated `study/QA.md` to `2.2.1` and replaced steps 7–8 with encrypted export/import verification steps. |
| `VOR-PKG-001` | `pause-ext/manifest.firefox.json`, `scripts/package-firefox.sh` | Referenced by `README.md` and `study/LAUNCH_READINESS.md` but missing from repository. | Added MV3 Firefox manifest (`permissions: ["storage"]`, `gecko.id: pause@vorrow.local`, `strict_min_version: 109.0`) and `scripts/package-firefox.sh`. |

## Verified Issues Tracked (Not Changed Here)

| ID | File | Issue | Recommended Fix |
|---|---|---|---|
| `VOR-IMG-001` | `docs/screenshots/popup.png`, `docs/screenshots/insights.png` | Show older v1.0.x popup UI. | Refresh screenshots on live Chrome before store submission. |
