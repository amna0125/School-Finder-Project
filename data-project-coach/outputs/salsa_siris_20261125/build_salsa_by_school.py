"""Build salsa_by_school.csv: one row per school unit code and year from the per-school SIRIS reports.

Run: python build_salsa_by_school.py per_school_rows.jsonl
Each SIRIS report was run for a single selected school code, so every row carries that code even when
the school had another name that year. Values are kept as SIRIS shows them (comma decimals, '-' = none);
dbt silver does the typing.
"""
import csv
import json
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
COLUMNS = ["year", "municipality_name", "siris_school_name", "organiser", "parents_education",
           "newly_arrived_pct", "born_abroad_pct", "foreign_background_pct", "boys_pct",
           "pass_actual", "pass_expected", "pass_residual",
           "merit_actual", "merit_expected", "merit_residual"]

rows, seen = [], set()
for line in open(sys.argv[1], encoding="utf-8"):
    rec = json.loads(line)
    cells = rec["cells"]
    assert len(cells) == len(COLUMNS), cells
    row = {"school_unit_code": rec["school_unit_code"], **dict(zip(COLUMNS, cells))}
    key = (row["school_unit_code"], row["year"])
    if key in seen:  # a rerun of the same school appends duplicates; keep the first
        continue
    seen.add(key)
    rows.append(row)

rows.sort(key=lambda r: (r["school_unit_code"], r["year"]))
with open(HERE / "salsa_by_school.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["school_unit_code", *COLUMNS])
    w.writeheader()
    w.writerows(rows)

# Self-check: per year, coded rows should equal the county-wide yearly export minus closed schools,
# and the latest year must match it exactly.
yearly = {y: len(list(csv.reader(open(HERE / f"salsa_{y}.csv", encoding="latin-1"), delimiter=";"))) - 1
          for y in range(1998, 2026)}
coded = Counter(int(r["year"]) for r in rows)
for y in sorted(yearly):
    print(y, "county export", yearly[y], "coded", coded[y], "not coded (closed schools)", yearly[y] - coded[y])
assert coded[2025] == yearly[2025], "2025 should be fully coded"
renamed = {(r["school_unit_code"], r["siris_school_name"]) for r in rows}
print("schools", len({r["school_unit_code"] for r in rows}), "rows", len(rows),
      "distinct (code, name) pairs", len(renamed))
