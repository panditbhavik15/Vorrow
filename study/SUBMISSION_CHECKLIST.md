# Store Submission Checklist — Vorrow / Pause (v2.2.1)

> Maintainer checklist — **no steps are marked done** because no store submission has been performed yet. Requirements map directly to `study/STORE_REQUIREMENTS.md`.

## Common Pre-Submission (All Stores)

- [ ] Confirm `pause-ext/manifest.json` version is `2.2.1` (or newer release version) and `npm test` passes.
- [ ] Confirm GitHub Actions CI (`.github/workflows/ci.yml`) is green on the target commit.
- [ ] Build the extension zip using `.github/workflows/release-zip.yml` or `cd pause-ext && npm run zip` (confirm `manifest.json` is at zip root and `scripts/seed-demo-data.js` is NOT included).
- [ ] Host `PRIVACY.md` at a public HTTPS URL (e.g., GitHub raw/blob or GitHub Pages) and replace `<HOSTED_PRIVACY_POLICY_URL>` in `study/STORE_LISTING.md`.
- [ ] Capture all 5 fresh `1280x800` screenshots per `study/SCREENSHOT_PLAN.md` (no stale v1.0.x images, no PII, no alpha channel).
- [ ] Confirm `pause-ext/icons/` includes crisp `16`, `32`, `48`, and `128` PNG icons (and create `300x300` PNG for Edge Add-ons).
- [ ] Verify permission justifications in `study/PERMISSIONS.md` match `manifest.json`.
- [ ] Complete `study/QA.md` manual verification and fill `study/VERDICT.md`.

## 1. Chrome Web Store

### Pre-submission
- [ ] Register/verify Chrome Web Store developer account (one-time `$5.00 USD` fee).
- [ ] Verify title, summary (`<= 132` chars), and long description from `study/STORE_LISTING.md`.
- [ ] Verify `128x128` store icon and 1–5 `1280x800` screenshots (no alpha).

### Submission
- [ ] Open Chrome Web Store Developer Dashboard → **New item** → upload `vorrow-pause-2.2.1.zip`.
- [ ] Paste title, summary, description, category (`Productivity`), language (`English`), homepage URL, and support URL.
- [ ] Fill Privacy practices: single purpose + `storage` justification (`study/PERMISSIONS.md`), Remote code = `No`, Data collection disclosures matching `PRIVACY.md`.
- [ ] Add hosted Privacy Policy URL.
- [ ] Upload screenshots and optional `440x280` small promo tile.
- [ ] Submit for review.

### Post-submission
- [ ] Record real `[STORE_ID]` in `README.md` only **after** approval.
- [ ] Check status in Chrome Web Store Developer Dashboard (turnaround unverified).
- [ ] If rejected: review policy email (common causes: privacy-policy mismatch vs optional Coach outbound request, missing `storage` justification, or stale/mismatched screenshots).

## 2. Microsoft Edge Add-ons

### Pre-submission
- [ ] Register Microsoft Partner Center developer account (free).
- [ ] Confirm Edge description is `250–10,000` chars and does not reference competing browsers (`study/STORE_LISTING.md`).
- [ ] Prepare `300x300` PNG logo (recommended; min `128x128`) and up to 6 `1280x800` screenshots.
- [ ] Smoke test `pause-ext/` unpacked via `edge://extensions`.

### Submission
- [ ] Open Microsoft Partner Center → create new extension → upload `vorrow-pause-2.2.1.zip`.
- [ ] Paste description, up to 7 search terms, category (`Productivity`), hosted Privacy Policy URL, homepage & support URLs.
- [ ] Fill permission justification (`storage`) and single-purpose notes.
- [ ] Upload `300x300` icon and screenshots.
- [ ] Submit for certification.

### Post-submission
- [ ] Monitor certification status in Partner Center.
- [ ] If rejected: address certification notes (common causes: mentioning "Chrome" in listing, missing privacy URL, or broken Edge selector behavior).

## 3. Firefox Add-ons (AMO)

### Pre-submission (**currently blocked**)
- [ ] Create `pause-ext/manifest.firefox.json` with a permanent `browser_specific_settings.gecko.id` and `strict_min_version`.
- [ ] Create `scripts/package-firefox.sh` producing a Firefox zip containing only `pause-ext/` with `manifest.json` swapped from `manifest.firefox.json`.
- [ ] Test unpacked in `about:debugging#/runtime/this-firefox` (verify `storage.session`, popup Coach wizard, CORS behavior, and `about:addons` note).
- [ ] Verify summary (`<= 250` chars) and Markdown description from `study/STORE_LISTING.md`.
- [ ] Verify `128x128` icon and `1280x800` screenshots.

### Submission
- [ ] Sign in to Mozilla Add-ons Developer Hub → **Submit a New Add-on** → upload Firefox zip.
- [ ] Select category (`Productivity`), paste summary & Markdown description, add hosted Privacy Policy URL, homepage & support URLs.
- [ ] Upload screenshots and submit for review.

### Post-submission
- [ ] Monitor status in AMO Developer Hub.
- [ ] If rejected: check AMO linter/reviewer notes (common causes: missing `gecko.id`, `chrome.*` API quirks, or CSP/innerHTML review questions).
