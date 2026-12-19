# Final run — Vorrow / Pause close-out runbook

Do this, in this order, then stop. Do every step by hand. Do not skip a step.
Do not invent numbers.

a. **Load unpacked.** Open `chrome://extensions`. Turn on **Developer mode**.
   Click **Load unpacked** and select `pause-ext`. Confirm zero errors and zero
   warnings. Check the card shows version **1.0.5**.

b. **QA checklist.** Open `study/QA.md`. Do all steps on ChatGPT, Claude and
   Gemini, plus the new-site and offline-coach steps. Tick all boxes. Fix any
   failure before you go on.

c. **Smoke test.** Run `bash study/smoke.sh`. Confirm the 10-step checklist
   passes on all three sites.

d. **Recruit.** Recruit 10–15 participants (over-recruit 30%). Send the
   onboarding email from `study/CHECKLIST.md`. Wait for the reply "I agree".

e. **Day 0.** Send Survey A (`study/survey-a-baseline.md`). Save the answers as
   `study/surveys/day0.csv`.

f. **Day 7.** Send Survey B (`study/survey-b-midpoint.md`) and ask for the
   Export JSON from the Pause popup. Save as `study/logs/<id>-day7.json` and
   `study/surveys/day7.csv`.

g. **Day 14.** Send Survey C (`study/survey-c-exit.md`) and ask for the Export
   JSON. Save as `study/logs/<id>-day14.json` and `study/surveys/day14.csv`.

h. **Analyze.** Run:
   `python3 study/analyze_pause.py study/logs study/surveys`
   (or: `bash study/run_study.sh`). Read `out/participant_metrics.csv` and
   `out/cohort_summary.json`.

i. **Fill the report.** Open `study/study_report.md`. Replace every `[FILL IN]`
   with real numbers, or leave `[FILL IN]` if the value is genuinely unknown.

j. **Fill the verdict.** Open `study/VERDICT.md`. Fill: date, participants,
   completed Day 14, R, T, A, verdict (exactly one of KEEP / ITERATE / KILL),
   driving criterion, justification (2–4 sentences, no invented numbers), next
   action. Use the frozen rules:
   - KEEP if R ≥ 0.50 AND T ≥ 0.40 AND A ≥ +0.3
   - ITERATE if (0.30 ≤ R < 0.50) OR (0.20 ≤ T < 0.40) OR (0 ≤ A < 0.3)
   - KILL if R < 0.30 OR T < 0.20 OR A < 0
   - If criteria disagree, the more conservative verdict wins
     (KILL > ITERATE > KEEP).
   Copy the same verdict into section 9 of `study/study_report.md`.

k. **Apply the verdict.**
   - **KEEP** → run
     `git tag -a v1.0.5 -m "Vorrow / Pause 1.0.5 — final" && git push --tags`;
     build the zip as in `RELEASE.md`; upload it to the Chrome Web Store as an
     update.
   - **ITERATE** → open ONE GitHub issue naming the failing criterion (R, T or
     A) and the single change to test next. Do not tag.
   - **KILL** → go to GitHub → Settings → Archive. Add one line to the README
     Status section: "Program closed by study verdict (KILL)."

l. **Commit.** Run:
   `git add -A && git commit -m "phase-28-end"; git push`

m. **Announce.** Post the final store link and the verdict link in the repo's
   pinned issue or in the README Status section.
