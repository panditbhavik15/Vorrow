#!/usr/bin/env bash
# Run the Pause validation study analysis.
#
# Usage:
#   bash study/run_study.sh
#
# Inputs (must exist before you run this):
#   study/logs/     exported Pause logs, one JSON file per participant (P01.json ...
#                   renamed from the popup Export JSON file)
#   study/surveys/  survey CSV files with columns:
#                   participant, wave, aware_1, aware_2, aware_3, thought_fill,
#                   still_enabled, nps, keep_next_month, skip_freq
#                   wave is 0, 7 or 14 (Survey A, Survey B, Survey C)
#
# Outputs:
#   ./out/participant_metrics.csv   per-participant metrics
#   ./out/cohort_summary.json       cohort summary
#   plain-text summary on stdout
set -u

cd "$(dirname "$0")/.." || exit 1

if [ ! -d "study/logs" ]; then
  echo "Missing folder: study/logs" >&2
  echo "Create it and put one exported JSON file per participant inside (for example study/logs/P01.json)." >&2
  exit 1
fi

if [ ! -d "study/surveys" ]; then
  echo "Missing folder: study/surveys" >&2
  echo "Create it and put the survey CSV file(s) inside (for example study/surveys/surveys.csv)." >&2
  exit 1
fi

PY=""
if command -v python3 >/dev/null 2>&1 && python3 --version >/dev/null 2>&1; then
  PY="python3"
elif command -v python >/dev/null 2>&1 && python --version >/dev/null 2>&1; then
  PY="python"
elif command -v py >/dev/null 2>&1 && py -3 --version >/dev/null 2>&1; then
  PY="py -3"
fi
if [ -z "$PY" ]; then
  echo "python3 not found. Install Python 3 and run again." >&2
  exit 1
fi

$PY study/analyze_pause.py study/logs study/surveys
