# Vorrow — Repository Audit

**Repository:** `https://github.com/panditbhavik15/Vorrow`  
**Audited commit:** `4e54d71` (`main`)  
**Audit date:** 2026-12-30  
**Scope:** Full source, manifest, storage, security/privacy, documentation, and automated test inspection (no live browser run performed in this environment).

## 1. Version Reconciliation

| Source | Reported Version | Meaning |
|---|---|---|
| `pause-ext/manifest.json` | **`2.2.1`** | **Canonical runtime extension version** |
| `pause-ext/package.json` | **`2.2.1`** | Matches `manifest.json` |
| `CHANGELOG.md` | **`2.2.1`** (2026-12-25) | Matches `manifest.json` |
| `README.md` | **`2.2.1`** | Matches `manifest.json` |
| Git tags `v1.0.5`, `sealed-v1.0.5` | `1.0.5` | Historical close-out tag prior to `dev/v2.0` branch |
| `BUILDING_COMPLETE.md`, `FULL_AND_FINAL.md` | `1.0.5` | Preserved historical v1.0.5 close-out records (superseded) |
| `study/QA.md` | `2.2` / `2.2.0` | **Outdated**: pre-`2.2.1` and still lists removed plaintext JSON/CSV export buttons |

**Conclusion:** The actual implemented version is **`2.2.1`**. Do not edit historical `1.0.5` records (`BUILDING_COMPLETE.md`, `FULL_AND_FINAL.md`, `SEAL.md`, `archive/`).

## 2. Architecture & Layout

- `pause-ext/` — plain JavaScript/CSS MV3 extension, zero runtime dependencies, no bundler required:
  - `manifest.json`, `browser-api.js`, `settings.js`, `weekly.js`, `export.js`, `crypto.js`, `content.js`, `styles.css`, `popup.html`, `popup.js`, `icons/`.
- `tests/` — Node.js built-in `node --test` suite (44 tests across 7 test files).
- `.github/workflows/` — `ci.yml` and `release-zip.yml`.
- `study/` — QA checklists, security audit, launch readiness, discovery docs, and study templates.

## 3. Key Inconsistencies Found

1. `README.md` still listed `VOR-SEC-001` as an open medium finding even though `pause-ext/popup.js` already implements strict `new URL()` validation (fixed in this PR).
2. `study/QA.md` still references version `2.2.0` and removed plaintext **Export JSON** / **Export CSV** controls (now replaced by AES-GCM-256 encrypted export/import).
3. `pause-ext/manifest.firefox.json` and `scripts/package-firefox.sh` are referenced in `README.md` as not yet created.
4. `docs/screenshots/popup.png` and `insights.png` reflect older v1.0.x layouts and remain flagged for refresh prior to Chrome Web Store submission.
