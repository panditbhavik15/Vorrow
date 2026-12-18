# Pause validation study — operator checklist

Goal: recruit 10–15 participants, run a two-week study, then apply the
pre-registered KEEP / ITERATE / KILL criteria from `study/study_report.md`.

Over-recruit by 30%: invite 13–20 people so that 10–15 finish.

## 1. Recruit (Day -3 to Day 0)
- [ ] Invite 13–20 people who use ChatGPT, Claude or Gemini at least weekly.
- [ ] Give each participant a code: `P01`, `P02`, `P03`, …
- [ ] Keep one sheet with: code, name, email, Day 0 / Day 7 / Day 14 dates.

## 2. Send onboarding (Day -3)
- [ ] Send the onboarding email below to each participant. Fill in `[NAME]`,
      `[DATE]`, `[RESEARCHER EMAIL]` and `[RESEARCHER NAME]`.
- [ ] Record who replies "I agree". Do not continue with anyone who does not.

### Onboarding email (send verbatim, fill the brackets)

```
Subject: Welcome to the Pause study

Hi [NAME],

Pause is a Chrome extension that asks for your own first thought before you send a prompt to ChatGPT, Claude or Gemini, then adds that thought to the top of your message and keeps a private log on your computer.

To install Pause:
1. Open chrome://extensions in Chrome.
2. Turn on Developer mode (top right).
3. Click Load unpacked and select the pause-ext folder.

The study lasts two weeks. Please use Pause as you normally use AI. Your log stays local in your browser. You will export it from the Pause popup on Day 7 and Day 14, rename the file with your participant code, and email it to [RESEARCHER EMAIL]. I will not read individual entries unless you flag a specific entry for me to look at. By replying "I agree" you consent to take part and to send your exported logs.

Day 7: [DATE]
Day 14: [DATE]

Please reply "I agree" to confirm that you agree to take part and to send your exported logs.

Thanks,
[RESEARCHER NAME]
```

## 3. Day 0 — baseline
- [ ] Participant installs Pause (three steps in the email).
- [ ] Participant answers Survey A before installing or on the same day:
      `study/survey-a-baseline.md`.
- [ ] Save answers as one row with `wave=0` in a CSV:
      `participant,wave,aware_1,aware_2,aware_3,thought_fill,still_enabled,nps,keep_next_month,skip_freq`.
- [ ] Put the CSV in `study/surveys/`.

## 4. Day 7 — midpoint
- [ ] Send Survey B (`study/survey-b-midpoint.md`). Save each answer as one row
      with `wave=7`.
- [ ] Ask for the export: open the Pause popup → **Export JSON**. Rename the
      file to `<CODE>.json` (for example `P01.json`). Put it in `study/logs/`.

## 5. Day 14 — exit
- [ ] Send Survey C (`study/survey-c-exit.md`). Save each answer as one row
      with `wave=14`.
- [ ] Ask for the Day 14 export. Rename it to `<CODE>.json`. Replace the Day 7
      file in `study/logs/` (the Day 14 file has all entries).
- [ ] Note any dropout and the reason. A dropout keeps their last export.

## 6. Run the analysis
- [ ] From the repository root, run:
      `bash study/run_study.sh`
      (or directly: `python3 study/analyze_pause.py study/logs study/surveys`).
- [ ] Read the plain-text summary on screen.
- [ ] Check `out/participant_metrics.csv` and `out/cohort_summary.json`.
- [ ] Fix any WARNING lines (missing file, missing column, unknown value) and
      run again.

## 7. Fill the report
- [ ] Copy `study/report-template.md` wording into `study/study_report.md` if
      it is not filled yet.
- [ ] Replace every `[FILL IN]` with real values from `out/` and the survey
      files. Leave `[FILL IN]` where data is missing; do not invent numbers.
- [ ] Fill the 3–5 qualitative themes with real quotes and participant codes.

## 8. Apply the verdict
- [ ] Copy R, T and A into the Criteria values table:
      - R = Day 14 retention: still enabled AND at least one entry in the last 3 days
      - T = median self-reported thought-fill at Day 14 (fraction, 0–1)
      - A = mean change in the 3 awareness items, Day 0 to Day 14 (-4..+4)
- [ ] Apply the rules literally:
      - **KEEP** if R ≥ 0.50 AND T ≥ 0.40 AND A ≥ +0.3
      - **ITERATE** if (0.30 ≤ R < 0.50) OR (0.20 ≤ T < 0.40) OR (0 ≤ A < 0.3)
      - **KILL** if R < 0.30 OR T < 0.20 OR A < 0
- [ ] If criteria disagree, the more conservative verdict wins
      (KILL > ITERATE > KEEP).
- [ ] Write one verdict, the driving criterion, and the next steps.

## 9. Close-out
- [ ] Run `bash study/run_study.sh` one last time on the final data.
- [ ] Fill `study/VERDICT.md` (replace every `[FILL IN]`, leave exactly one
      verdict word). Mirror the same verdict in section 9 of
      `study/study_report.md`.
- [ ] If KEEP: tag v1.0.1 (`git tag -a v1.0.1 -m "Vorrow / Pause 1.0.1 — program close"`
      and `git push --tags`) and link the store listing in README Status.
- [ ] If ITERATE: open one issue naming the failing criterion and the single
      change to test. Do not tag.
- [ ] If KILL: archive the repository (GitHub → Settings → Archive) and note
      it in README Status.

## 10. Final close-out
- [ ] Run `bash study/run_study.sh` on the final data.
- [ ] Fill `study/VERDICT.md` (every `[FILL IN]`, one verdict word). Mirror it
      in `study/study_report.md`.
- [ ] If KEEP: tag v1.0.2 (`git tag -a v1.0.2 -m "Vorrow / Pause 1.0.2 — final close"`
      and `git push --tags`) and upload the store update.
- [ ] If ITERATE: open one issue naming the failing criterion and the single
      change to test. Do not tag.
- [ ] If KILL: archive the repo (GitHub → Settings → Archive) and note it in
      README Status.

## 11. Absolute close-out
1. a. Load unpacked in chrome://extensions — confirm zero errors/warnings.
2. b. Run study/QA.md (25 steps) on ChatGPT, Claude, Gemini — tick all boxes.
3. c. Run study/smoke.sh — confirm the 10-step checklist passes on all three sites.
4. d. Recruit 10–15 participants (over-recruit 30%). Send the onboarding email from study/CHECKLIST.md. Wait for "I agree".
5. e. Day 0: send Survey A. Save as study/surveys/day0.csv.
6. f. Day 7: send Survey B + request Export JSON. Save as study/logs/<id>-day7.json and study/surveys/day7.csv.
7. g. Day 14: send Survey C + request Export JSON. Save as study/logs/<id>-day14.json and study/surveys/day14.csv.
8. h. Run: python3 study/analyze_pause.py study/logs study/surveys (or: bash study/run_study.sh).
9. i. Fill study/study_report.md (every [FILL IN] replaced by real numbers or left as [FILL IN] if genuinely unknown).
10. j. Fill study/VERDICT.md: date, participants, completed Day 14, R, T, A, verdict (exactly one of KEEP / ITERATE / KILL), driving criterion, justification (2–4 sentences, no invented numbers), next action.
11. k. Apply verdict: KEEP → git tag -a v1.0.5 -m "Vorrow / Pause 1.0.5 — final" && git push --tags; upload zip from RELEASE.md as store update. ITERATE → open ONE GitHub issue naming the failing criterion (R, T, or A) and the single change to test next; do not tag. KILL → Settings → Archive repository; add one line to README Status: "Program closed by study verdict (KILL)."
12. l. Commit: git add -A && git commit -m "phase-28-end"; git push.
13. m. Announce: post final store link + verdict link in the repo's pinned issue or README Status.
