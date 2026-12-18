# Pause — Phase 9 Validation Study Report

Author: [FILL IN]  
Date: [FILL IN]  
Study window: [FILL IN] to [FILL IN]  
Participants enrolled: [FILL IN]  
Data source: exported Pause logs (JSON) + survey CSV (waves 0, 7, 14)  
Analysis script: `analyze_pause.py` (outputs in `out/`)

## 1. Executive summary

[FILL IN — at most 3 sentences: what was tested, the main result, the verdict.]

## 2. Participants

[FILL IN — enrolled count, completed count, dropouts and reasons, participant codes.]

| Participant code | Day 0 survey | Day 7 survey + export | Day 14 survey + export | Notes |
|---|---|---|---|---|
| [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] |

## 3. Data collected

[FILL IN — number of JSON exports, number of survey rows per wave, date range of entries, hosts used.]

| Source | Expected | Received | Missing / warnings |
|---|---|---|---|
| Day 14 export JSON | [FILL IN] | [FILL IN] | [FILL IN] |
| Day 0 surveys | [FILL IN] | [FILL IN] | [FILL IN] |
| Day 7 surveys | [FILL IN] | [FILL IN] | [FILL IN] |
| Day 14 surveys | [FILL IN] | [FILL IN] | [FILL IN] |

## 4. Per-participant table

[FILL IN — copy from `out/participant_metrics.csv`. Do not edit the values.]

| Participant | Total entries | Entries per day | After-check completion rate | % of after-checks changed = true | Avg entries per host | Active in last 3 days | Still enabled (Day 14) |
|---|---|---|---|---|---|---|---|
| [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] |

Mode mix per participant (from `out/cohort_summary.json` → `participants[].mode_mix`): [FILL IN]

## 5. Cohort metrics

[FILL IN — from `out/cohort_summary.json`.]

| Metric | Value |
|---|---|
| Median entries per day | [FILL IN] |
| Median after-check completion rate | [FILL IN] |
| Day 14 retention rate (count > 0 AND still enabled) | [FILL IN] |
| Day 14 retained AND at least one entry in last 3 days | [FILL IN] |

## 6. Survey deltas

[FILL IN — mean change for each of the 3 awareness items and the 3-item average, Day 0 to Day 7 and Day 0 to Day 14, with n. Add the paired t-test and Wilcoxon results where the script reports them.]

| Item | Day 0 → Day 7 mean change (n) | Day 0 → Day 14 mean change (n) |
|---|---|---|
| Before I send a question to an AI chat assistant, I form my own view of the answer. | [FILL IN] | [FILL IN] |
| After an AI chat assistant answers, I can tell whether its answer changed my view. | [FILL IN] | [FILL IN] |
| I notice when I have not yet formed my own opinion about a question before asking AI. | [FILL IN] | [FILL IN] |
| 3-item average (this is A) | [FILL IN] | [FILL IN] |

Paired t-test (Day 0 → Day 7): [FILL IN]  
Paired t-test (Day 0 → Day 14): [FILL IN]  
Wilcoxon signed-rank (n ≥ 10), Day 0 → Day 7: [FILL IN]  
Wilcoxon signed-rank (n ≥ 10), Day 0 → Day 14: [FILL IN]

## 7. NPS

[FILL IN — Day 14 NPS score, promoter count, passive count, detractor count, n.]

| Promoters (9–10) | Passives (7–8) | Detractors (0–6) | n | NPS |
|---|---|---|---|---|
| [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] | [FILL IN] |

## 8. Qualitative themes

[FILL IN — group the open-ended answers (Day 7 "What did you notice?", Day 14 awareness question, Day 14 uninstall question, Day 5 "if no, why?") into 3–5 themes. Use one section per theme. Each theme has 2–4 short quotes. Do not invent quotes.]

### Theme 1: [FILL IN]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]
- "[FILL IN — quote]" — [participant code]

### Theme 2: [FILL IN]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]
- "[FILL IN — quote]" — [participant code]

### Theme 3: [FILL IN]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]
- "[FILL IN — quote]" — [participant code]

### Theme 4: [FILL IN — optional]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]

### Theme 5: [FILL IN — optional]
[FILL IN — one or two sentences that describe the theme.]
- "[FILL IN — quote]" — [participant code]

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

### Verdict

**Verdict: [FILL IN — exactly one of: KEEP / ITERATE / KILL]**

Driving criterion: [FILL IN — name the criterion and value that decided the verdict.]

Justification: [FILL IN — one paragraph that cites R, T and A, states the conservative-wins rule if criteria disagree, and explains the choice.]

The single source of truth for the verdict is [study/VERDICT.md](VERDICT.md). Fill that file first, then mirror the same verdict, driving criterion and numbers here. Do not let the two files disagree.

## 10. Next steps

- [FILL IN — copy the "Next action" from study/VERDICT.md. For KEEP: tag v1.0.1 and link the store listing. For ITERATE: open one issue naming the failing criterion and the single change to test. For KILL: archive the repository and note it in README Status.]
- [FILL IN]
- [FILL IN]
