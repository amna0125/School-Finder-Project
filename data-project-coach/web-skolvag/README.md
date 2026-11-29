# Skolväg (website, version 2)

The redesigned school finder. It has its own copy of everything it needs, so it keeps working when the first site (`../web`) is removed.

## Run it

You need Node.js 20 or newer.

```
cd web-skolvag
npm install
npm run dev
```

Open http://localhost:5199. For a production build: `npm run build`, then `npm run preview`. The `dist/` folder is a static site.

## Why the numbers match the first site

`src/lib/` (`db.ts`, `scoring.ts`, `store.tsx`, `types.ts`, `format.ts`, `constants.ts`) and `src/components/Salsa.tsx` are copied **unchanged** from the first site, and `public/data/` holds the same dbt gold Parquet files. Every figure, county median and match count comes from the same SQL. The only new calculation is `src/lib/county.ts`, which works out where a school sits among all schools with that figure (the same definition as SQL `percent_rank()`), to turn numbers into words like "higher than most".

## Updating the data

dbt writes its Parquet export and `lineage.json` to `web/public/data`. Until the dbt export path is changed to `web-skolvag/public/data`, copy those files here after each `dbt build`.

## Where things are

| Path | What it does |
|---|---|
| `src/pages/Home.tsx` | The letter, the proof numbers, the "two kinds of ink" example, browse by teaching approach |
| `src/pages/Find.tsx` | Results list and map; filters live in `components/RefineSheet.tsx` |
| `src/pages/School.tsx` | One school: its own words, measured figures against the county, SALSA, survey, everyday life, full figures |
| `src/pages/Compare.tsx` | Up to four schools side by side |
| `src/pages/Method.tsx`, `src/pages/Data.tsx` | How we check; lineage, tests and the live SQL |
| `src/components/RisoMap.tsx` | MapLibre map in the printed colours, school dots on a canvas |
| `src/lib/county.ts` | Percentiles, plain-language words, walking and cycling time |
