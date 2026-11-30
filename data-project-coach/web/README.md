# Skolväg (website)

The parent-facing school finder for Stockholm county. A React + TypeScript site that reads the dbt gold
tables as Parquet files and queries them **in the browser** with DuckDB-WASM. There is no backend:
every filter and figure is a SQL query, and the Data page shows the exact query that ran.

```
Skolverket APIs ──dlt / Prefect──▶ .state/schools.duckdb
                                        │  (attached read-only)
                                        ▼
                         dbt: bronze ▶ silver ▶ gold  (+ data tests)
                                        │  gold = materialized: external, format: parquet
                                        ▼
                         web/public/data/*.parquet + lineage.json
                                        │
                                        ▼
                     browser: DuckDB-WASM ◀── SQL ── React (map, chart, pages)
```

## Run it locally

You need Node.js 20 or newer and the project's Python venv with dbt-duckdb.

1. Build the data (from the project root):

   ```
   cd dbt
   dbt build --profiles-dir .
   python scripts/export_lineage.py
   ```

   This writes the Parquet files and `lineage.json` straight into `web/public/data/`.
   `kommuner.geojson` (kommun borders for the map) is kept in that folder by hand.

2. Start the site:

   ```
   cd web
   npm install
   npm run dev
   ```

   Open http://localhost:5199. For a production build: `npm run build`, then `npm run preview`.
   The `dist/` folder is a static site that can be hosted anywhere.

## Where things are

| Path | What it does |
|---|---|
| `src/lib/db.ts` | Starts DuckDB-WASM, registers the Parquet files as views, builds one record per school |
| `src/lib/scoring.ts` | Turns the parent's wishes into one SQL query and explains each verdict |
| `src/lib/store.tsx` | App state (wishes, home, saved schools) and re-scoring when anything changes |
| `src/lib/county.ts` | Where a school sits among all schools with a figure, in plain words; walking and cycling time |
| `src/pages/Home.tsx` | The letter: how the school teaches, what else matters, where you live |
| `src/pages/Find.tsx` | Results as map and chart, or a list; wishes as chips (`components/WishChips.tsx`) |
| `src/pages/School.tsx` | One school: its own words, measured figures against the county, SALSA, survey, everyday life |
| `src/pages/Compare.tsx` | Up to four saved schools side by side |
| `src/pages/Method.tsx` | How teaching claims are checked |
| `src/pages/Data.tsx` | Where the data comes from, the dbt layers and column-level lineage, tests, the live SQL |
| `src/components/RisoMap.tsx`, `RisoChart.tsx` | Map and scatter chart in the printed colours |

## Notes

- Map tiles come from OpenFreeMap and address search from Photon; both need an internet connection.
- A school's teaching approach is what it says on its own website, quoted and checked, not verified practice.
- Schools are compared with the county's typical school, never given a combined score.
