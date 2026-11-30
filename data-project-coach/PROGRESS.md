# School approach project: progress and next steps

Nov 25, 2026 · Amna

## Where the project stands

The project is a school finder for Stockholm county that shows parents what open data doesn't: each school's teaching approach and facilities, read from the school's own website and backed by quotes. All 762 compulsory schools now have a reviewed approach outcome, the facilities card is finished, and the website runs locally on Amna's PC. The main pieces left are adding Skolverket's SALSA figures, pushing the cleaned-up repo to GitHub, and deciding how to publish the site.

## What's done

### 1. Approach categorisation (2 to 18 Nov)

Every one of the 762 schools has a final outcome: 527 have at least one approach code, 220 show no clear evidence, and 15 have no usable public page. The database holds 891 evidence rows (quotes) and 771 codes across the seven categories.

- **Single county run (3 Nov):** the remaining 459 schools were reviewed in one run instead of batches of 10, with every quote checked against the saved page.
- **Joint review (3 to 9 Nov):** the 187 flagged schools were worked through together. Blocked sources were re-found, and rules A to D were agreed (provider pages, unit scope, name matches, isolated claims). A new label "No usable public page" was added. Amna checked the last 5 schools by hand, which emptied the review list.
- **Method write-up (9 Nov):** the full categorisation method is documented in `categorisation_method_20261109.md` (also as .docx).

### 2. Data quality, Rule E and second pass (17 to 18 Nov)

- **Rule E, support groups:** a school gets a Support code when its page names a standing resource group or special teaching group at that school. Legal duties every school has (extra adaptations, elevhälsa) don't count. 25 codes were added, 14 removed and 6 changed after Amna's review.
- **Data-quality check:** 30 random "no clear evidence" schools were spot-checked (28 confirmed). All 676 quotes were re-checked against the live pages, 13 reworded quotes were refreshed, and 7 schools whose claim had disappeared were reviewed with Amna.
- **Second pass:** 2,324 pages were re-fetched in a real browser and searched for missed approaches. After Amna's review, 90 codes were added at 85 schools, moving 21 schools to Reviewed.
- **New rules agreed:** staff training alone isn't an approach, Grön Flagg counts as Other stated profile, Waldorf and Freinet schools with thematic teaching also get a Project code, and a group named only as an example (Hagsätraskolan) doesn't count.
- The dbt build passes all 68 checks after the reload.

### 3. School setting (facilities) card (4 to 10 Nov)

A separate card outside the seven approach categories covers all 762 schools. It shows fritidshem (from Skolverket), green surroundings within 300 m (from Naturvårdsverket land cover, with a nearby-nature quote for 121 schools), and website-based facts: food cooked on site, sports hall, arts and science rooms, new premises and schoolyard. All setting review items are closed. Latest export: `school_setting_20261110.csv`.

### 4. School quality score (19 to 20 Nov)

A first score from 0 to 100 (bands A to E) was built for 551 schools: results 50%, surveys 30%, qualified teachers 20%. It isn't adjusted for pupils' background, so wealthier areas come out ahead (median 80 in Danderyd, 29 in Botkyrka). File: `school_quality_score_20261119.csv`.

After discussing SALSA, the agreed direction was not to blend everything into one number. Instead, SALSA becomes the headline for year 9 schools, surveys stay a separate wellbeing measure, and qualified teachers stay a plain fact. A year 6 regression of our own was dropped because it would be weaker than SALSA.

### 5. School finder website (3 to 20 Nov)

The site is built in React with DuckDB-WASM, reading the dbt gold tables as Parquet files, so there's no backend. It has Find (map and filters), School, Compare and Data pipeline pages, and runs locally from WSL with `npm run dev`. Refinements done since 18 Nov:

- Compare page: an "at a glance" chart of county rank per measure, name labels on marks, bigger trend charts with legend and county median, a compact survey grid, and an approach grid (categories by schools), plus Support staff and Facilities panels.
- A light and dark mode toggle, a readable dark map, darker grey dots for filtered-out schools, and borders for the 26 kommuner.

### 6. GitHub preparation (21 to 23 Nov)

The folder was swept for files that shouldn't go online, and no passwords or API keys were found. A new .gitignore keeps the code, dbt models, website, docs, final outputs and the extracted page text, and leaves out raw HTML, databases, backups, logs and step snapshots. Amna redid the first commit with it: about 6,900 files and 36 MB, with no file over 1.2 MB. It was ready to push on 23 Nov.

### 7. Skolväg redesign and pipeline cleanup (29 to 30 Nov)

- **One website:** the redesigned site (Skolväg) replaced the first one and now lives in `web/` (port 5199). It shares the same gold tables and search SQL, so every figure is unchanged.
- **Data page:** shows where each table comes from (Skolverket APIs, SIRIS, school websites, Naturvårdsverket, our lookup lists), the dbt layers, and column-level lineage drawn as lines. `dbt/scripts/export_lineage.py` works the column lineage out from each model's compiled SQL with sqlglot (272 of 273 columns traced).
- **Cleanup:** removed the SQLite loader and smoke test, the 3-school pilot flow, the finished SQLite-to-DuckDB and legacy-focus migrations, the ClickHouse compose file, and the unused `dim_metrics` model. County medians are now worked out in one place (`county_medians`).
- **Register read once:** the dlt load of raw `schools` now keeps address, coordinates, grades and organiser, so dbt no longer reads a separately saved register file. Raw `schools` was reloaded from the saved 25 Nov register responses (no new download); `school_card` is identical to before. `dbt build` 87/87 PASS.

## What's left to do

In suggested order:

- [ ] **Push the repo to GitHub.** Run `git push -u origin main` from the project folder and check the files on GitHub. Optionally, first add one .gitignore line to drop about 590 small `robots/*.json` files that slipped through.
- [ ] **Add SALSA.** Download Skolverket's SALSA table for the county's year 9 schools, ideally three years averaged. Load it through the pipeline and dbt, and show the residual (better or worse than expected) as the headline result for year 9 schools on the website.
  - *25 Nov, data in:* SIRIS SALSA for 1998–2025 downloaded with one report per school code (`outputs/salsa_siris_20261125/`, script `download_per_school.sh`, table `salsa_by_school.csv`: 358 schools, 6,381 rows, every row has its code, so renamed schools are paired exactly). dbt: `brz_salsa` → `stg_salsa` → gold `school_salsa.parquet` (349 of our schools; merit and pass residual averaged 2023–2025, 319 have all three years). `dbt build` 84/84 PASS on Amad's Mac with Amna's DB copy in `.state/`. *25 Nov, on the website:* School page card "Results compared with similar pupils" (3-year gap in merit points, band, kommun rank, or county position where a kommun has fewer than 5 schools, actual vs expected) and a trend of merit value against expected since 2015/16; Compare has an At a glance row and a gap trend; Find preview cards show the gap, and "Strong results" has a "Year 9, compared with similar pupils" option. Bands: ±10 merit points = about as expected (198 above, 130 as expected, 21 below: most county schools beat the national model).
- [ ] **Show surveys as a wellbeing measure.** If wanted, switch from "% positive" to the 0 to 10 index, compared within each group (parents, year 5, year 8), so schools at 100% can be told apart.
- [ ] **Retire or relabel the 19 Nov quality score**, so the website doesn't show a blended score that the project has moved away from.
- [ ] **Keep the kommun borders file safe.** `public/data/kommuner.geojson` isn't made by the dbt export, so a rebuild that clears that folder would need it copied back. Adding it to the export would fix this for good.
- [ ] **Publish the website.** `npm run build` makes a static site that can go on GitHub Pages, Netlify or Cloudflare Pages.
- [ ] **Plan the AI agent** on top of the site, which was set aside as a later step.
- [ ] **Plan data refreshes.** School websites change: 7 claims had already disappeared by 18 Nov. A yearly or termly re-check of quotes, plus new Skolverket and survey data each year, keeps the finder accurate.

## Open questions

- [x] **SALSA scale:** decided 25 Nov: merit points, with words (above / about as expected / below, ±10) and kommun rank. No blended score.
- [ ] **Schools without SALSA:** about two thirds of schools (F to 6 and small schools) have none. Should they show raw results labelled "not adjusted", or no results headline at all?
- [ ] **Special teachers on Compare:** keep it, given Skolverket hides it for most schools and only about 99 of 762 have a value?
- [ ] **Two must-have approaches:** when a parent picks two, should a school need both, or either? This was raised when the site was built and needs checking.
- [ ] **Public or private repo:** if public, the extracted page text from school websites is republished. Is that acceptable, or should the text stay private?
- [ ] **Hosting:** where should the site live, and who is it for first (a demo, or real parents)?
- [ ] **Crawl depth:** the second pass followed at most 3 subpages per school. Is that enough, or is a deeper pass worth it for schools with no clear evidence?
