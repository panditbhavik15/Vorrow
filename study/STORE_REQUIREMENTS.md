# Per-Store Requirements Matrix

- **Last checked:** `2026-12-25`
- **Rule:** Every value cites a source from `RESEARCH_LOG.md` or is explicitly marked `unverified — check before submission`.

| Requirement | Chrome Web Store | Microsoft Edge Add-ons | Firefox AMO |
|---|---|---|---|
| **Manifest version** | MV3 required | MV3 required (no new MV2 since July 2022) — Microsoft docs | MV3 supported; requires permanent `browser_specific_settings.gecko.id` — Mozilla Extension Workshop |
| **Title / Name limit** | unverified — check dashboard | Pulled from `manifest.json` — search summary (`turbostarter.dev`) | unverified exact char cap — check AMO form |
| **Short description / Summary** | `<= 132` chars — `RELEASE.md` / CWS practice (re-verify in dashboard) | unverified separate summary cap; detailed desc `250–10,000` chars | `<= 250` chars recommended — search summary (`playmockup.com`, `dev.to`) |
| **Long / Detailed description** | unverified exact current cap — check dashboard | `250–10,000` chars; do not mention competing browsers — Microsoft docs / search | Markdown supported; HTML not supported — Mozilla docs / search |
| **Screenshots (count & size)** | 1–5 screenshots; `1280x800` or `640x400`, JPEG or 24-bit PNG (no alpha) — search summary (`appscreenshots.net`, `github.com`) | Up to 6 screenshots; `1280x800` (or `640x480` / `640x400`), PNG or JPEG — search summary (`playmockup.com`, `turbostarter.dev`) | Recommended `1280x800` (~1.6:1); count cap unverified — check AMO form |
| **Promo tiles** | Small `440x280`; marquee `1400x560` (optional) — search summary | Store tiles required per Partner Center — exact sizes unverified | N/A (not listed in search summary) |
| **Icon sizes** | `128x128` PNG (96x96 art + 16px padding recommended) + `16/32/48` in package — [Chrome docs](https://developer.chrome.com/docs/webstore/images/) (via search) | `300x300` recommended (min `128x128`), square `1:1` — search summary | `128x128` recommended, PNG or JPEG — search summary |
| **Privacy policy URL** | Required if handling user data (public URL) — `PRIVACY.md` must be hosted | Required if handling user data — Microsoft docs | unverified exact form rule — recommended; host `PRIVACY.md` |
| **Permission justification** | Required per permission + single-purpose statement — CWS dashboard | Required for sensitive permissions + single-purpose — Microsoft docs | unverified exact wording — check AMO form |
| **Categories (relevant)** | `Productivity` (verify current dropdown) | `Productivity` (verify Partner Center dropdown) | `Productivity` (avoid generic "Other" — search summary) |
| **Developer account / fee** | One-time `$5.00 USD` registration fee — [Chrome docs](https://developer.chrome.com/docs/webstore/register/) (via search) | Free Partner Center developer account — search summary (`cwspy.com`) | unverified current fee/verification — check AMO portal |
| **Review process / timing** | unverified current turnaround — check dashboard | Separate Microsoft pipeline; unverified turnaround | Separate AMO pipeline; unverified turnaround |
| **Source code submission** | Not required (no obfuscation/remote code) — unverified exact rule | No remote code allowed — Microsoft docs | unverified whether unminified plain JS requires notes |
