#!/usr/bin/env bash
# Pause manual smoke checklist.
# Usage: bash study/smoke.sh
# No dependencies. This only prints the checklist. Run the steps by hand in Chrome.
# For the full 25-step QA + accessibility checklist, see study/QA.md.
# Runbook order for final close-out: see study/FINAL_RUN.md.

cat <<'EOF'
Full close-out runbook (do this first): study/FINAL_RUN.md
Pause smoke test — 10 steps (run on ChatGPT, Claude and Gemini)
Full 25-step QA + accessibility checklist: study/QA.md

Load unpacked first:
- Open chrome://extensions, turn on Developer mode, click Load unpacked, select pause-ext.
- Check the Pause card shows version 1.0.2 and no errors.

1. Open the site and click the prompt box. The Pause panel must appear.
2. Type a first thought and a prompt, then press Enter.
   The sent message must start with "My initial thought: ...".
3. Wait 15 seconds. The after-check box must appear.
   Type a note and click Save.
4. Click the Pause toolbar icon. The popup log must show the new entry.
5. In the popup, type text in Search. The list must filter.
   Try the host, flag and mode filters.
6. Click Export JSON. The file must open as JSON with exportedAt, version 1, count, entries.
7. Click Export CSV. The file must have a 12-column header and no BOM.
8. Click Insights. The streak, stats and mode table must show.
9. Open the Coach section. The static privacy note must show.
   Click Ask coach with no endpoint. The status must say "set an endpoint first".
10. Set the endpoint to "ftp://x" and click Ask coach and Test connection.
    The status must say "endpoint must be https or localhost". No request is sent.

Repeat steps 1-8 on all three sites: ChatGPT, Claude, Gemini.
EOF
