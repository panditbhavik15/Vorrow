# Pause — Phase 9 Validation Study Report

Author: [FILL IN]  
Date: [FILL IN]  
Study window: [FILL IN] to [FILL IN]  
Participants enrolled: [FILL IN]  
Data source: exported Pause logs (JSON) + survey CSV (waves 0, 7, 14)  
Analysis script: `analyze_pause.py` (outputs in `out/`)

## 1. Executive summary

[FILL IN — at most 3 sentences: what was tested, the main result, the verdict.]

Guidance: A reader should get the verdict and the one number behind it in 3 sentences. No new numbers that are not in later sections.

## 2. Participants

[FILL IN — enrolled count, completed count, dropouts and reasons, participant codes.]

Guidance: "Good" is a clear count of who started, who finished, and who dropped out, with a reason for each dropout.

| Participant code | Day 0 survey | Day 7 survey + export | Day 14 survey + export | Notes |
|---|---|---|---|---|
| [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] |

Guidance: Every enrolled participant has a row. Missing items show "missing", not a guess.

## 3. Data collected

[FILL IN — number of JSON exports, number of survey rows per wave, date range of entries, hosts used.]

Guidance: "Good" is a count that matches storage and the survey files, plus any missing files listed as warnings from the script.

| Source | Expected | Received | Missing / warnings |
|---|---|---|---|
| Day 14 export JSON | [FILL IN] | [FILL IN] | [FILL IN] |
| Day 0 surveys | [FILL IN] | [FILL IN] | [FILL IN] |
| Day 7 surveys | [FILL IN] | [FILL IN] | [FILL IN] |
| Day 14 surveys | [FILL IN] | [FILL IN] | [FILL IN] |

Guidance: "Good" is that every missing item is named with a reason, and no row is silently dropped.

## 4. Per-participant table

[FILL IN — copy from `out/participant_metrics.csv`. Do not edit the values.]

| Participant | Total entries | Entries per day | After-check completion rate | % of after-checks changed = true | Avg entries per host | Active in last 3 days | Still enabled (Day 14) |
|---|---|---|---|---|---|---|---|
| [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] |

Guidance: "Good" is that every participant with a log file has a row and the numbers match the CSV output.

## 5. Cohort metrics

[FILL IN — from `out/cohort_summary.json`.]

| Metric | Value |
|---|---|
| Median entries per day | [FILL IN] |
| Median after-check completion rate | [FILL IN] |
| Day 14 retention rate (count > 0 AND still enabled) | [FILL IN] |
| Day 14 retained AND at least one entry in last 3 days | [FILL IN] |

Guidance: "Good" is that each value is copied from the summary file and the retention definition is stated next to the number.

## 6. Survey deltas

[FILL IN — mean change for each of the 3 awareness items and the 3-item average, Day 0 to Day 7 and Day 0 to Day 14, with n. Add the paired t-test and Wilcoxon results where the script reports them.]

| Item | Day 0 → Day 7 mean change (n) | Day 0 → Day 14 mean change (n) |
|---|---|---|
| Before I send a question to an AI chat assistant, I form my own view of the answer. | [FILL IN] | [FILL IN] |
| After an AI chat assistant answers, I can tell whether its answer changed my view. | [FILL IN] | [FILL IN] |
| I notice when I have not yet formed my own opinion about a question before asking AI. | [FILL IN] | [FILL IN] |
| 3-item average (this is A) | [FILL IN] | [FILL IN] |

Guidance: "Good" is that n is stated for each comparison and only participants with both waves are included. No extra tests are added.

## 7. NPS

[FILL IN — Day 14 NPS score, promoter count, passive count, detractor count, n.]

| Promoters (9–10) | Passives (7–8) | Detractors (0–6) | n | NPS |
|---|---|---|---|---|
| [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] |

Guidance: "Good" is that the counts add up to n and the NPS matches the script output. With n = 10–15, treat NPS as a direction, not a precise score.

## 8. Qualitative themes

[FILL IN — group the open-ended answers (Day 7 "What did you notice?", Day 14 awareness question, Day 14 uninstall question, Day 5 "if no, why?") into 3–5 themes. Use one section per theme. Each theme has 2–4 short quotes. Do not invent quotes.]

### Theme 1: [FILL IN]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]
- "[FILL IN — quote]" — [participant code]

Guidance: "Good" is a theme backed by quotes from at least two different participants.

### Theme 2: [FILL IN]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]
- "[FILL IN — quote]" — [participant code]

Guidance: "Good" is a theme backed by quotes from at least two different participants.

### Theme 3: [FILL IN]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]
- "[FILL IN — quote]" — [participant code]

Guidance: "Good" is a theme backed by quotes from at least two different participants.

### Theme 4: [FILL IN — optional]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]

Guidance: "Good" is a theme backed by quotes from at least two different participants. Use 3–5 themes in total.

### Theme 5: [FILL IN — optional]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]

Guidance: "Good" is a theme backed by quotes from at least two different participants. Use 3–5 themes in total.

## 9. Decision

### Decision criteria (applied literally)

Let R = Day 14 retention (% of participants whose extension is still enabled AND who have at least one entry in the last 3 days).  
Let T = median self-reported thought-fill at Day 14 (as fraction, 0–1).  
Let A = mean change in the 3 awareness items from Day 0 to Day 14 (each item is 1–5, so A ranges from -4 to +4).

Verdict:
- **KEEP** if R ≥ 0.50 AND T ≥ 0.40 AND A ≥ +0.3
- **ITERATE** if (0.30 ≤ R < 0.50) OR (0.20 ≤ T < 0.40) OR (0 ≤ A < 0.3)
- **KILL** if R < 0.30 OR T < 0.20 OR A < 0

If two criteria point at different verdicts, the more conservative one wins (KILL > ITERATE > KEEP). State explicitly which criterion drove the verdict.

### Criteria values

| Criterion | Definition | Value | Threshold result |
|---|---|---|---|
| R | Day 14 retention: still enabled AND at least one entry in last 3 days | [FILL IN] | [FILL IN: KEEP / ITERATE / KILL / not met] |
| T | Median self-reported thought-fill at Day 14 (fraction) | [FILL IN] | [FILL IN: KEEP / ITERATE / KILL / not met] |
| A | Mean change in the 3 awareness items, Day 0 to Day 14 | [FILL IN] | [FILL IN: KEEP / ITERATE / KILL / not met] |

Guidance: "Good" is that each value is copied from `cohort_summary.json` (or computed exactly as defined) and each threshold is checked against the criteria above.

### Verdict

**Verdict: [FILL IN — exactly one of: KEEP / ITERATE / KILL]**

Driving criterion: [FILL IN — name the criterion and value that decided the verdict.]

Justification: [FILL IN — one paragraph that cites R, T and A, states the conservative-wins rule if criteria disagree, and explains the choice.]

Guidance: "Good" is one verdict, one driving criterion, and a paragraph that a reader can check against the table above without doing new math.

## 10. Next steps

[FILL IN — 3–5 concrete actions that follow from the verdict and the themes.]

Guidance: "Good" is that each step names an owner and a rough date, and each step follows from a finding in this report.

- [FILL IN]
- [FILL IN]
- [FILL IN]
