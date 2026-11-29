-- Gold: SALSA per school. Headline = merit residual (actual minus model-expected merit points) averaged
-- over the latest three SALSA years (county-wide latest year and the two before), using whichever of
-- those years the school has. Latest values come from the school's most recent year in that window.
-- Only rows from the school's current kommun: a few codes were reused by another school earlier
-- (84585645 was Djurgårdens Waldorfskola, Stockholm, 2016–18; Hagaskolan, Solna, since 2019).
-- Band: ±10 merit points (about 4 grade steps) counts as "about as expected" (project rule, 25 Nov).
with s as (
    select sa.*, sc.municipality_name as kommun
    from {{ ref('stg_salsa') }} sa
    join {{ ref('stg_schools') }} sc
      on sc.school_id = sa.school_id and lower(sc.municipality_name) = lower(sa.municipality_name)
),
win as (
    select * from (select s.*, max(year) over () as latest_year from s)
    where year between latest_year - 2 and latest_year
),
agg as (
    select
        school_id,
        any_value(kommun)                                             as municipality_name,
        max(latest_year)                                              as latest_salsa_year,
        count(*)                                                      as years_used,
        min(year)                                                     as first_year_used,
        round(avg(merit_residual), 1)                                 as merit_residual_3yr,
        round(avg(pass_residual), 1)                                  as pass_residual_3yr,
        max(year)                                                     as year,
        arg_max(merit_actual, year)                                   as merit_actual,
        arg_max(merit_expected, year)                                 as merit_expected,
        arg_max(merit_residual, year)                                 as merit_residual,
        arg_max(pass_actual, year)                                    as pass_actual,
        arg_max(pass_expected, year)                                  as pass_expected,
        arg_max(pass_residual, year)                                  as pass_residual,
        arg_max(parents_education, year)                              as parents_education,
        arg_max(newly_arrived_pct, year)                              as newly_arrived_pct,
        arg_max(boys_pct, year)                                       as boys_pct
    from win
    group by school_id
)
select
    *,
    case when merit_residual_3yr >= 10 then 'above'
         when merit_residual_3yr <= -10 then 'below'
         else 'as_expected' end                                       as band,
    -- rank 1 = furthest above expected; ties share a rank
    rank() over (partition by municipality_name order by merit_residual_3yr desc) as kommun_rank,
    count(*) over (partition by municipality_name)                    as kommun_schools,
    -- share of county SALSA schools with a lower 3-year residual, percent
    round(100.0 * (rank() over (order by merit_residual_3yr) - 1) / greatest(count(*) over () - 1, 1)) as county_pct_below
from agg
