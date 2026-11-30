"""Write web/public/data/lineage.json from dbt's manifest and run results.

Run after `dbt build --profiles-dir .` from the dbt folder:
    python scripts/export_lineage.py
The website's Data page draws the sources, the model lineage, the column lineage and the test results from this file.

Column lineage: each model's compiled SQL is parsed with sqlglot (DuckDB dialect), using the column names and
types in the warehouse, so every output column points to the columns it is built from, one step upstream.
"""
import json, os, pathlib, datetime
import duckdb
from sqlglot import exp
from sqlglot.lineage import lineage

HERE = pathlib.Path(__file__).resolve().parent.parent          # dbt/
target = HERE / "target"
out = pathlib.Path(os.environ.get("DBT_EXPORT_DIR", HERE.parent / "web" / "public" / "data"))
if not out.is_absolute():
    out = (HERE / out).resolve()
manifest = json.loads((target / "manifest.json").read_text())
runs = json.loads((target / "run_results.json").read_text())
status = {r["unique_id"]: r["status"] for r in runs["results"]}

warehouse = os.environ.get("DBT_WAREHOUSE", str(HERE.parent / ".state" / "warehouse.duckdb"))
con = duckdb.connect(warehouse, read_only=True)
raw = os.environ.get("DBT_RAW_DB", str(HERE.parent / ".state" / "schools.duckdb"))
con.execute(f"attach '{raw}' as raw (read_only)")

# Where each source comes from. dlt and the review tables do not record this themselves.
API = "https://api.skolverket.se/planned-educations/v4/school-units"
REGISTER = "https://api.skolverket.se/skolenhetsregistret/v2/school-units"
ORIGINS = {
    "pe": ("Skolverket planned educations API", API, "Statistics and school survey answers for each school"),
    "reg": ("Skolverket school unit register API", REGISTER, "Name, address, coordinates, grades and organiser"),
    "siris": ("Skolverket SIRIS", "https://siris.skolverket.se", "SALSA: year 9 results compared with what is expected for the pupils"),
    "web": ("School websites, reviewed by a person", None, "Teaching profiles and everyday life, quoted word for word"),
    "nv": ("Naturvårdsverket land cover", None, "Green space within 300 m of each school, from map data"),
    "seed": ("Lookup lists we keep in the dbt project", None, "Small CSV files in dbt/seeds: kommun names, metric labels, categories"),
}
SOURCE_ORIGIN = {  # source table -> (origins, how it was loaded)
    "schools": (["reg"], "Fetched per school by the Prefect flow, loaded with dlt"),
    "statistics": (["pe"], "Fetched per school by the Prefect flow, loaded with dlt"),
    "survey_observations": (["pe"], "Fetched per school by the Prefect flow, loaded with dlt"),
    "register_responses": (["reg"], "Full responses saved as JSON lines on 4 November 2026, read directly by dbt"),
    "salsa_by_school": (["siris"], "Downloaded as CSV on 25 November 2026, read directly by dbt"),
    "Approach_codes": (["web"], "Coded by a person under written rules, stored in the raw database"),
    "Approach_evidence": (["web"], "Quotes with the link and the date read, stored in the raw database"),
    "School_setting": (["nv", "web"], "Green space measured from map data; other features quoted from websites"),
}

def rows(sql):
    try:
        return int(con.execute(sql).fetchone()[0])
    except Exception:
        return None

os.chdir(HERE)  # file paths in the compiled SQL are relative to the dbt folder
schema = {}
for db, sch, tbl, col, typ in con.execute("select table_catalog, table_schema, table_name, column_name, data_type from information_schema.columns").fetchall():
    schema.setdefault(db, {}).setdefault(sch, {}).setdefault(tbl, {})[col] = typ
by_name = {n["name"].lower(): uid for uid, n in list(manifest["nodes"].items()) + list(manifest["sources"].items())
           if n["resource_type"] in ("model", "seed", "source")}

def node_of(t):
    """The dbt node a table in compiled SQL stands for: by table name, or by file name for exported Parquet."""
    name = t.name.lower()
    return by_name.get(pathlib.Path(name).stem if name.endswith((".parquet", ".csv", ".json", ".jsonl")) else name)

used = {}  # source or seed id -> columns other models read from it

def column_lineage(n):
    sql, parents = n.get("compiled_code") or "", n.get("depends_on", {}).get("nodes", [])
    try:
        names = [r[0] for r in con.execute(f"describe select * from ({sql}) q limit 0").fetchall()]
    except Exception:
        return []
    out = []
    for c in names:
        kind, expr, src = "computed", None, []
        try:
            top = lineage(c, sql, schema=schema, dialect="duckdb")
            steps = list(top.walk())
            # Calculated if any step inside the query (CTEs included) is more than a plain column reference.
            calc = [st for st in steps if st.downstream and not isinstance(st.expression.this if isinstance(st.expression, exp.Alias) else st.expression, exp.Column)]
            for leaf in steps:
                if not leaf.downstream and isinstance(leaf.source, exp.Table):
                    uid = node_of(leaf.source)
                    if uid:
                        src.append({"node": uid, "col": leaf.name.split(".")[-1]})
            if calc:
                e = calc[0].expression
                expr = (e.this if isinstance(e, exp.Alias) else e).sql(dialect="duckdb")[:400]
            else:
                kind = "passthrough" if any(d["col"].lower() == c.lower() for d in src) or not src else "rename"
        except Exception:
            pass
        if not src and len(parents) == 1:  # select * from a file, which sqlglot cannot expand
            kind, src = "passthrough", [{"node": parents[0], "col": c}]
        src = [dict(t) for t in {tuple(sorted(d.items())) for d in src}]
        for d in src:
            used.setdefault(d["node"], set()).add(d["col"])
        out.append({"name": c, "kind": kind, "expr": expr, "from": sorted(src, key=lambda d: (d["node"], d["col"]))})
    return out

nodes = []
for uid, n in manifest["nodes"].items():
    if n["resource_type"] not in ("model", "seed"):
        continue
    layer = "seed" if n["resource_type"] == "seed" else n["fqn"][1]
    if layer == "gold":
        loc = (out / f"{n['name']}.parquet").as_posix()
        count = rows(f"select count(*) from read_parquet('{loc}')")
    else:
        count = rows(f"select count(*) from {n['schema']}.{n['name']}")
    nodes.append(dict(
        id=uid, name=n["name"], layer=layer, kind=n["resource_type"],
        materialized=n["config"].get("materialized"),
        description=n.get("description", ""),
        depends_on=list(n.get("depends_on", {}).get("nodes", [])),
        columns=len(n.get("columns", {})), rows=count, status=status.get(uid),
        sql=n.get("raw_code", "") if n["resource_type"] == "model" else "",
        path=n.get("original_file_path"),
        cols=column_lineage(n) if n["resource_type"] == "model" else [],
    ))
for uid, s in manifest["sources"].items():
    count = rows(f"select count(*) from {s['relation_name']}") if s["source_name"] == "raw" else None
    origins, how = SOURCE_ORIGIN.get(s["name"], ([], None))
    fetched = None
    if s["source_name"] == "raw":
        try:
            fetched = con.execute(f"select max(retrieved_at)::varchar from {s['relation_name']}").fetchone()[0]
        except Exception:
            pass
    nodes.append(dict(id=uid, name=s["name"], layer="source", kind="source", materialized=None,
                      description=s.get("description") or s.get("source_description", ""),
                      depends_on=[], columns=0, rows=count, status=None, sql="",
                      path=s.get("original_file_path"), source=s["source_name"],
                      origins=origins, how=how, fetched=fetched))
# Sources and seeds have no SQL of their own: list the columns the models read from them.
for nd in nodes:
    if nd["kind"] in ("source", "seed"):
        nd["cols"] = [{"name": c, "kind": "loaded", "expr": None, "from": []} for c in sorted(used.get(nd["id"], ()))]
    if nd["kind"] == "seed":
        nd["origins"], nd["how"] = ["seed"], "CSV in dbt/seeds, loaded with dbt seed"

tests = []
for uid, t in manifest["nodes"].items():
    if t["resource_type"] != "test":
        continue
    meta = t.get("test_metadata") or {}
    tests.append(dict(name=t["name"], kind=meta.get("name", "singular"), column=t.get("column_name"),
                      on=list(t.get("depends_on", {}).get("nodes", [])), status=status.get(uid)))

doc = dict(generated=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
           dbt_version=manifest["metadata"]["dbt_version"], adapter=manifest["metadata"].get("adapter_type"),
           elapsed=runs.get("elapsed_time"), nodes=sorted(nodes, key=lambda n: n["name"]), tests=tests,
           origins=[dict(key=k, title=t, url=u, note=d) for k, (t, u, d) in ORIGINS.items()])
(out / "lineage.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1))
traced = sum(1 for nd in nodes if nd["kind"] == "model" for c in nd["cols"] if c["from"] or c["kind"] == "computed")
total = sum(len(nd["cols"]) for nd in nodes if nd["kind"] == "model")
print(f"lineage.json: {len(nodes)} nodes, {len(tests)} tests, {traced}/{total} model columns with lineage ->", out / "lineage.json")
