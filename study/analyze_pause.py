#!/usr/bin/env python3
"""Pause Phase 9 validation study analysis (Python 3 standard library only).

Usage:
  python3 study/analyze_pause.py study/logs study/surveys
  py -3 analyze_pause.py --logs <log_folder> --surveys <survey_folder> --out <output_folder>
  Positional order: logs surveys [out]. Flags and positional arguments can be mixed;
  flags and positional values are not both required.

Log folder:
  One JSON file per participant, exported with the popup Export button.
  The file name without ".json" is the participant id (for example P01.json).
  Expected schema: { "exportedAt", "version", "count", "entries" }
  Each entry: { ts, host, prompt, thought, changed, note }.

Survey folder:
  One or more CSV files, one row per participant per wave.
  Expected columns:
    participant, wave, aware_1, aware_2, aware_3, thought_fill,
    still_enabled, nps, keep_next_month, skip_freq
  wave is 0, 7, or 14.
  thought_fill is one of: 0-10%, 10-25%, 25-50%, 50-75%, 75-100%.
  still_enabled is one of: yes, no, not sure.
  Missing files or missing columns print a warning and are skipped.

Outputs:
  <out>/participant_metrics.csv   per-participant metrics
  <out>/cohort_summary.json       cohort summary
  Plain-text summary on stdout.
"""

import argparse
import csv
import json
import math
import os
import statistics
import sys
from datetime import datetime, timezone

THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000

AWARENESS_COLS = ("aware_1", "aware_2", "aware_3")
EXPECTED_SURVEY_COLS = (
    "participant", "wave", "aware_1", "aware_2", "aware_3", "thought_fill",
    "still_enabled", "nps", "keep_next_month", "skip_freq",
)
FILL_BINS = (
    ("0-10%", 0.05),
    ("10-25%", 0.175),
    ("25-50%", 0.375),
    ("50-75%", 0.625),
    ("75-100%", 0.875),
)


def warn(msg):
    print("WARNING: " + msg, file=sys.stderr)


def parse_ts_ms(value):
    """Return a timestamp in milliseconds, or None."""
    try:
        n = float(value)
    except (TypeError, ValueError):
        return None
    if n <= 0:
        return None
    if n < 1e11:  # looks like seconds
        n *= 1000.0
    return n


def parse_iso_ms(text):
    if not text:
        return None
    s = str(text).strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(s)
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.timestamp() * 1000.0


def day_key(ts_ms):
    return datetime.fromtimestamp(ts_ms / 1000.0, tz=timezone.utc).date()


def norm_fill(value):
    """Map a thought-fill answer to its fraction midpoint, or None."""
    if value is None:
        return None
    s = str(value).strip().lower().replace(" ", "")
    s = s.replace("\u2013", "-").replace("\u2014", "-").replace("%", "")
    if not s:
        return None
    for label, mid in FILL_BINS:
        base = label.replace("%", "").lower()
        if s == base or s == label.lower():
            return mid
    if s.startswith("0-10"):
        return 0.05
    if s.startswith("10-25"):
        return 0.175
    if s.startswith("25-50"):
        return 0.375
    if s.startswith("50-75"):
        return 0.625
    if s.startswith("75-100"):
        return 0.875
    return None


def to_float(value):
    if value is None:
        return None
    s = str(value).strip()
    if s == "" or s.lower() in ("na", "n/a", "none", "null"):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def norm_wave(value):
    f = to_float(value)
    if f is None:
        return None
    return int(f)


def load_logs(log_dir):
    """Return {participant_id: {"exportedAt": iso, "entries": [...]}}."""
    out = {}
    if not log_dir or not os.path.isdir(log_dir):
        warn("log folder not found: %r" % (log_dir,))
        return out
    files = sorted(f for f in os.listdir(log_dir) if f.lower().endswith(".json"))
    if not files:
        warn("no JSON files found in log folder: %s" % log_dir)
        return out
    for name in files:
        path = os.path.join(log_dir, name)
        pid = os.path.splitext(name)[0]
        try:
            with open(path, "r", encoding="utf-8-sig") as fh:
                data = json.load(fh)
        except Exception as exc:  # noqa: BLE001 - warn and continue
            warn("cannot read log file %s: %s" % (name, exc))
            continue
        if not isinstance(data, dict):
            warn("log file %s is not a JSON object; skipped" % name)
            continue
        entries = data.get("entries")
        if not isinstance(entries, list):
            warn("log file %s has no 'entries' list; skipped" % name)
            continue
        out[pid] = {
            "exportedAt": data.get("exportedAt"),
            "entries": [e for e in entries if isinstance(e, dict)],
        }
    return out


def load_surveys(survey_dir):
    """Return {participant_id: {wave: {column: value}}}."""
    out = {}
    if not survey_dir or not os.path.isdir(survey_dir):
        warn("survey folder not found: %r" % (survey_dir,))
        return out
    files = sorted(f for f in os.listdir(survey_dir) if f.lower().endswith(".csv"))
    if not files:
        warn("no CSV files found in survey folder: %s" % survey_dir)
        return out
    for name in files:
        path = os.path.join(survey_dir, name)
        try:
            with open(path, "r", encoding="utf-8-sig", newline="") as fh:
                reader = csv.DictReader(fh)
                if reader.fieldnames is None:
                    warn("survey file %s is empty; skipped" % name)
                    continue
                cols = [c.strip() for c in reader.fieldnames]
                missing = [c for c in EXPECTED_SURVEY_COLS if c not in cols]
                if missing:
                    warn("survey file %s is missing columns: %s (continuing with available columns)"
                         % (name, ", ".join(missing)))
                if "participant" not in cols or "wave" not in cols:
                    warn("survey file %s needs 'participant' and 'wave' columns; skipped" % name)
                    continue
                reader.fieldnames = cols
                for row in reader:
                    row = {(k.strip() if k else k): (v.strip() if isinstance(v, str) else v)
                           for k, v in row.items()}
                    pid = (row.get("participant") or "").strip()
                    wave = norm_wave(row.get("wave"))
                    if not pid or wave is None:
                        warn("survey file %s has a row without participant or wave; skipped" % name)
                        continue
                    out.setdefault(pid, {})[wave] = row
        except Exception as exc:  # noqa: BLE001 - warn and continue
            warn("cannot read survey file %s: %s" % (name, exc))
            continue
    return out


def mean(values):
    values = [v for v in values if v is not None]
    if not values:
        return None
    return sum(values) / len(values)


def median(values):
    values = [v for v in values if v is not None]
    if not values:
        return None
    return statistics.median(values)


def beta_cf(a, b, x):
    """Continued fraction for the regularized incomplete beta function."""
    max_iter = 200
    eps = 3e-12
    fpmin = 1e-300
    qab = a + b
    qap = a + 1.0
    qam = a - 1.0
    c = 1.0
    d = 1.0 - qab * x / qap
    if abs(d) < fpmin:
        d = fpmin
    d = 1.0 / d
    h = d
    for m in range(1, max_iter + 1):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1.0 + aa * d
        if abs(d) < fpmin:
            d = fpmin
        c = 1.0 + aa / c
        if abs(c) < fpmin:
            c = fpmin
        d = 1.0 / d
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1.0 + aa * d
        if abs(d) < fpmin:
            d = fpmin
        c = 1.0 + aa / c
        if abs(c) < fpmin:
            c = fpmin
        d = 1.0 / d
        delta = d * c
        h *= delta
        if abs(delta - 1.0) < eps:
            break
    return h


def betai(a, b, x):
    """Regularized incomplete beta function I_x(a, b)."""
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    bt = math.exp(math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b)
                  + a * math.log(x) + b * math.log(1.0 - x))
    if x < (a + 1.0) / (a + b + 2.0):
        return bt * beta_cf(a, b, x) / a
    return 1.0 - bt * beta_cf(b, a, 1.0 - x) / b


def paired_ttest(diffs):
    """Two-sided paired t-test on a list of differences. Returns dict or None."""
    n = len(diffs)
    if n < 2:
        return None
    m = mean(diffs)
    sd = statistics.stdev(diffs)
    if sd == 0:
        return {"n": n, "mean_diff": m, "sd_diff": 0.0, "t": None, "p": None,
                "note": "zero variance; t-test undefined"}
    se = sd / math.sqrt(n)
    t = m / se
    df = n - 1
    p = betai(df / 2.0, 0.5, df / (df + t * t))
    return {"n": n, "mean_diff": m, "sd_diff": sd, "t": t, "p": p}


def wilcoxon_signed_rank(diffs):
    """Two-sided Wilcoxon signed-rank test (normal approximation, tie corrected)."""
    d = [x for x in diffs if x != 0]
    n = len(d)
    if n < 1:
        return None
    order = sorted(range(n), key=lambda i: abs(d[i]))
    ranks = [0.0] * n
    tie_sum = 0.0
    i = 0
    while i < n:
        j = i
        while j + 1 < n and abs(d[order[j + 1]]) == abs(d[order[i]]):
            j += 1
        avg_rank = (i + 1 + j + 1) / 2.0
        for k in range(i, j + 1):
            ranks[order[k]] = avg_rank
        t = j - i + 1
        if t > 1:
            tie_sum += t ** 3 - t
        i = j + 1
    w_plus = sum(ranks[k] for k in range(n) if d[k] > 0)
    w_minus = sum(ranks[k] for k in range(n) if d[k] < 0)
    mn = n * (n + 1) / 4.0
    var = n * (n + 1) * (2 * n + 1) / 24.0 - tie_sum / 48.0
    if var <= 0:
        return {"n": n, "w_plus": w_plus, "w_minus": w_minus, "z": None, "p": None,
                "note": "zero variance"}
    z = (w_plus - mn) / math.sqrt(var)
    p = math.erfc(abs(z) / math.sqrt(2.0))
    return {"n": n, "w_plus": w_plus, "w_minus": w_minus, "z": z, "p": p}


def analyze_log(pid, log, surveys):
    entries = log["entries"]
    total = len(entries)
    ts_values = []
    host_counts = {}
    mode_counts = {}
    completed = 0
    changed_true = 0
    for e in entries:
        ts = parse_ts_ms(e.get("ts"))
        if ts is not None:
            ts_values.append(ts)
        host = str(e.get("host") or "unknown")
        host_counts[host] = host_counts.get(host, 0) + 1
        mode = str(e.get("mode") or "legacy")
        mode_counts[mode] = mode_counts.get(mode, 0) + 1
        if e.get("changed") is not None:
            completed += 1
            if e.get("changed") is True:
                changed_true += 1

    exported_ms = parse_iso_ms(log.get("exportedAt"))
    if exported_ms is None and ts_values:
        exported_ms = max(ts_values)
        warn("participant %s: exportedAt missing; using newest entry time" % pid)

    if ts_values:
        first_day = day_key(min(ts_values))
        end_ms = max(exported_ms or 0.0, max(ts_values))
        last_day = day_key(end_ms)
        span_days = (last_day - first_day).days + 1
        if span_days < 1:
            span_days = 1
    else:
        span_days = 1

    entries_per_day = total / float(span_days)
    completion_rate = (completed / float(total)) if total else None
    changed_true_rate = (changed_true / float(completed)) if completed else None
    distinct_hosts = len(host_counts)
    avg_per_host = (total / float(distinct_hosts)) if distinct_hosts else None
    mode_mix = {m: (c / float(total)) for m, c in mode_counts.items()} if total else {}
    active_last_3d = False
    if exported_ms is not None:
        cutoff = exported_ms - THREE_DAYS_MS
        active_last_3d = any(t >= cutoff for t in ts_values)

    # Still enabled self-report at wave 14
    row14 = surveys.get(pid, {}).get(14)
    still_enabled = None
    if row14 is not None:
        raw = str(row14.get("still_enabled") or "").strip().lower()
        if raw in ("yes", "no", "not sure"):
            still_enabled = raw
    retained_day14 = bool(total > 0 and still_enabled == "yes")

    return {
        "participant": pid,
        "total_entries": total,
        "entries_per_day": entries_per_day,
        "study_span_days": span_days,
        "after_check_completion_rate": completion_rate,
        "changed_true_rate": changed_true_rate,
        "distinct_hosts": distinct_hosts,
        "avg_entries_per_host": avg_per_host,
        "host_counts": host_counts,
        "mode_counts": mode_counts,
        "mode_mix": mode_mix,
        "active_last_3_days": active_last_3d,
        "day14_still_enabled": still_enabled,
        "day14_retained": retained_day14,
    }


def awareness_value(row, col):
    return to_float(row.get(col))


def composite_awareness(row):
    vals = [awareness_value(row, c) for c in AWARENESS_COLS]
    vals = [v for v in vals if v is not None]
    if len(vals) != len(AWARENESS_COLS):
        return None
    return sum(vals) / len(vals)


def survey_deltas(surveys):
    result = {}
    for w_to in (7, 14):
        key = "day0_to_day%d" % w_to
        block = {"composite": {"pairs": []}, "items": {}}
        for c in AWARENESS_COLS:
            block["items"][c] = {"pairs": []}
        for pid in sorted(surveys.keys()):
            r0 = surveys[pid].get(0)
            r1 = surveys[pid].get(w_to)
            if r0 is None or r1 is None:
                continue
            comp0 = composite_awareness(r0)
            comp1 = composite_awareness(r1)
            if comp0 is not None and comp1 is not None:
                block["composite"]["pairs"].append((pid, comp1 - comp0))
            for c in AWARENESS_COLS:
                v0 = awareness_value(r0, c)
                v1 = awareness_value(r1, c)
                if v0 is not None and v1 is not None:
                    block["items"][c]["pairs"].append((pid, v1 - v0))

        def summarize(pairs):
            diffs = [d for _, d in pairs]
            out = {"n": len(diffs), "mean_change": mean(diffs)}
            t = paired_ttest(diffs)
            if t is not None:
                out["paired_t"] = t
            if len(diffs) >= 10:
                w = wilcoxon_signed_rank(diffs)
                if w is not None:
                    out["wilcoxon"] = w
            return out

        summary = {"composite": summarize(block["composite"]["pairs"]), "items": {}}
        for c in AWARENESS_COLS:
            summary["items"][c] = summarize(block["items"][c]["pairs"])
        result[key] = summary
    return result


def thought_fill_distribution(surveys, wave):
    counts = {label: 0 for label, _ in FILL_BINS}
    fractions = []
    for pid in sorted(surveys.keys()):
        row = surveys[pid].get(wave)
        if row is None:
            continue
        raw = str(row.get("thought_fill") or "").strip()
        frac = norm_fill(raw)
        if frac is None:
            if raw:
                warn("participant %s wave %s: unknown thought_fill value %r" % (pid, wave, raw))
            continue
        fractions.append(frac)
        for label, mid in FILL_BINS:
            if mid == frac:
                counts[label] += 1
                break
    return {
        "n": len(fractions),
        "median_fraction": median(fractions),
        "counts": counts,
    }


def compute_nps(surveys):
    promoters = 0
    passives = 0
    detractors = 0
    for pid in sorted(surveys.keys()):
        row = surveys[pid].get(14)
        if row is None:
            continue
        v = to_float(row.get("nps"))
        if v is None:
            continue
        if v >= 9:
            promoters += 1
        elif v >= 7:
            passives += 1
        else:
            detractors += 1
    n = promoters + passives + detractors
    score = None
    if n > 0:
        score = (promoters - detractors) / float(n) * 100.0
    return {
        "n": n,
        "promoters": promoters,
        "passives": passives,
        "detractors": detractors,
        "nps": score,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description="Analyze Pause Phase 9 study data.")
    parser.add_argument("logs_pos", nargs="?", default=None,
                        help="folder with exported JSON files (positional)")
    parser.add_argument("surveys_pos", nargs="?", default=None,
                        help="folder with survey CSV files (positional)")
    parser.add_argument("out_pos", nargs="?", default=None,
                        help="folder for output files (positional)")
    parser.add_argument("--logs", default=None, help="folder with exported JSON files")
    parser.add_argument("--surveys", default=None, help="folder with survey CSV files")
    parser.add_argument("--out", default=None, help="folder for output files")
    args = parser.parse_args(argv)
    args.logs = args.logs or args.logs_pos or "logs"
    args.surveys = args.surveys or args.surveys_pos or "surveys"
    args.out = args.out or args.out_pos or "out"

    logs = load_logs(args.logs)
    surveys = load_surveys(args.surveys)

    log_pids = set(logs.keys())
    survey_pids = set(surveys.keys())
    for pid in sorted(log_pids - survey_pids):
        warn("participant %s has a log file but no survey rows" % pid)
    for pid in sorted(survey_pids - log_pids):
        warn("participant %s has survey rows but no log file" % pid)

    per_participant = [analyze_log(pid, logs[pid], surveys) for pid in sorted(logs.keys())]

    entries_per_day = [p["entries_per_day"] for p in per_participant]
    completion = [p["after_check_completion_rate"] for p in per_participant
                  if p["after_check_completion_rate"] is not None]
    day14_logs = [p for p in per_participant
                  if logs[p["participant"]].get("exportedAt")]
    retained = [p for p in day14_logs if p["day14_retained"]]
    active3 = [p for p in day14_logs if p["day14_retained"] and p["active_last_3_days"]]
    day14_retention_rate = (len(retained) / float(len(day14_logs))) if day14_logs else None
    day14_active3_rate = (len(active3) / float(len(day14_logs))) if day14_logs else None

    cohort = {
        "participants_with_logs": len(per_participant),
        "participants_with_surveys": len(surveys),
        "median_entries_per_day": median(entries_per_day),
        "median_after_check_completion_rate": median(completion),
        "day14_export_count": len(day14_logs),
        "day14_retention_rate": day14_retention_rate,
        "day14_retention_with_entry_last3d_rate": day14_active3_rate,
        "median_thought_fill_day7": thought_fill_distribution(surveys, 7)["median_fraction"],
        "median_thought_fill_day14": thought_fill_distribution(surveys, 14)["median_fraction"],
        "survey_deltas": survey_deltas(surveys),
        "thought_fill_distribution": {
            "day7": thought_fill_distribution(surveys, 7),
            "day14": thought_fill_distribution(surveys, 14),
        },
        "nps_day14": compute_nps(surveys),
    }

    summary = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "logsFolder": args.logs,
        "surveysFolder": args.surveys,
        "cohort": cohort,
        "participants": per_participant,
    }

    os.makedirs(args.out, exist_ok=True)
    csv_path = os.path.join(args.out, "participant_metrics.csv")
    cols = [
        "participant", "total_entries", "entries_per_day", "study_span_days",
        "after_check_completion_rate", "changed_true_rate", "distinct_hosts",
        "avg_entries_per_host", "host_counts", "mode_counts", "mode_mix",
        "active_last_3_days", "day14_still_enabled", "day14_retained",
    ]
    with open(csv_path, "w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=cols)
        writer.writeheader()
        for p in per_participant:
            row = dict(p)
            row["host_counts"] = json.dumps(p["host_counts"], sort_keys=True)
            row["mode_counts"] = json.dumps(p["mode_counts"], sort_keys=True)
            row["mode_mix"] = json.dumps(p["mode_mix"], sort_keys=True)
            writer.writerow(row)

    json_path = os.path.join(args.out, "cohort_summary.json")
    with open(json_path, "w", encoding="utf-8") as fh:
        json.dump(summary, fh, indent=2, sort_keys=True)

    def fmt(v, digits=3):
        if v is None:
            return "n/a"
        if isinstance(v, float):
            return ("%." + str(digits) + "f") % v
        return str(v)

    print("Pause Phase 9 analysis")
    print("======================")
    print("Participants with logs: %d" % cohort["participants_with_logs"])
    print("Participants with surveys: %d" % cohort["participants_with_surveys"])
    print("")
    print("Per-participant metrics:")
    for p in per_participant:
        print("  %s: entries=%d, entries/day=%s, after-check completion=%s, changed-true rate=%s, hosts=%d, avg/host=%s, active last 3d=%s, retained day14=%s" % (
            p["participant"], p["total_entries"], fmt(p["entries_per_day"]),
            fmt(p["after_check_completion_rate"]), fmt(p["changed_true_rate"]),
            p["distinct_hosts"], fmt(p["avg_entries_per_host"]),
            p["active_last_3_days"], p["day14_retained"]))
        mix_text = ", ".join("%s=%s" % (m, fmt(v)) for m, v in sorted(p["mode_mix"].items()))
        print("    mode mix: %s" % (mix_text or "n/a"))
    print("")
    print("Cohort metrics:")
    print("  median entries per day: %s" % fmt(cohort["median_entries_per_day"]))
    print("  median after-check completion rate: %s" % fmt(cohort["median_after_check_completion_rate"]))
    print("  day-14 retention rate: %s (n=%d exports)" % (fmt(cohort["day14_retention_rate"]), len(day14_logs)))
    print("  day-14 retained + entry in last 3 days: %s" % fmt(cohort["day14_retention_with_entry_last3d_rate"]))
    print("")
    print("Survey deltas (awareness items, 1-5):")
    for key, block in cohort["survey_deltas"].items():
        comp = block["composite"]
        print("  %s composite: n=%d mean change=%s" % (key, comp["n"], fmt(comp["mean_change"])))
        if "paired_t" in comp:
            t = comp["paired_t"]
            print("    paired t: t=%s p=%s" % (fmt(t.get("t")), fmt(t.get("p"))))
        if "wilcoxon" in comp:
            w = comp["wilcoxon"]
            print("    wilcoxon: z=%s p=%s" % (fmt(w.get("z")), fmt(w.get("p"))))
        for c in AWARENESS_COLS:
            info = block["items"][c]
            print("    %s: n=%d mean change=%s" % (c, info["n"], fmt(info["mean_change"])))
    print("")
    print("Thought-fill distribution:")
    for wave in (7, 14):
        d = cohort["thought_fill_distribution"]["day%d" % wave]
        counts_text = ", ".join("%s=%d" % (label, d["counts"][label]) for label, _ in FILL_BINS)
        print("  day %d: n=%d median fraction=%s (%s)" % (wave, d["n"], fmt(d["median_fraction"]), counts_text))
    print("")
    nps = cohort["nps_day14"]
    print("NPS (day 14): %s (n=%d, promoters=%d, passives=%d, detractors=%d)" % (
        fmt(nps["nps"], 1), nps["n"], nps["promoters"], nps["passives"], nps["detractors"]))
    print("")
    print("Wrote %s" % csv_path)
    print("Wrote %s" % json_path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
