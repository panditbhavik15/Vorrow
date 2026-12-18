# Final run — Pause close-out runbook

Run these steps in this exact order before you close the program.
Do every step by hand. Do not skip a step. Do not invent numbers.

## 1. QA checklist (25 steps)

- Open `study/QA.md`.
- Do all 25 steps on ChatGPT, Claude and Gemini.
- Fix any failure before you go on.

## 2. Smoke test (10 steps)

- Run `bash study/smoke.sh`.
- Do the 10 steps on ChatGPT, Claude and Gemini.

## 3. Study analysis

- Put each participant's final Export JSON in `study/logs/` as `<CODE>.json`.
- Put the survey CSV file(s) in `study/surveys/`.
- From the repository root, run `bash study/run_study.sh`.
- Read `out/participant_metrics.csv` and `out/cohort_summary.json`.

## 4. Fill the verdict

- Open `study/VERDICT.md`.
- Replace every `[FILL IN]` with real data. Do not invent numbers.
- Write exactly one verdict word: `KEEP`, `ITERATE` or `KILL`.
- Name the driving criterion. Use the frozen rules:
  - KEEP if R ≥ 0.50 AND T ≥ 0.40 AND A ≥ +0.3
  - ITERATE if (0.30 ≤ R < 0.50) OR (0.20 ≤ T < 0.40) OR (0 ≤ A < 0.3)
  - KILL if R < 0.30 OR T < 0.20 OR A < 0
  - If criteria disagree, the more conservative verdict wins
    (KILL > ITERATE > KEEP).
- Copy the same verdict into section 9 of `study/study_report.md`.

## 5. Apply the verdict

- **KEEP:** tag the release and upload the store update.
  - Build the zip: `cd pause-ext && zip -r ../vorrow-pause-1.0.4.zip . -x '*.DS_Store'`
  - Run `git tag -a v1.0.4 -m "Vorrow / Pause 1.0.4 — final build, program frozen"`
  - Run `git push && git push --tags`
  - Upload the zip in the Chrome Web Store dashboard as an update.
  - Put the store link in the README Status section.
- **ITERATE:** do not tag. Open one GitHub issue that names the failing
  criterion and the single change to test.
- **KILL:** go to GitHub → Settings → Archive. Then note the archive in the
  README Status section.

## 6. Commit

- Use the commit message `phase-27-final` for the final close-out commit.
