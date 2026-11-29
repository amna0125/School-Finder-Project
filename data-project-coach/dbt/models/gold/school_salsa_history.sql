-- Gold: SALSA by school and year for the trend charts, from 2016 (SALSA's current background model;
-- earlier years used foreign background instead of newly arrived pupils). Same kommun rule as school_salsa.
-- period uses the site's school-year format: SALSA 2025 = spring 2025 = '2024/25'.
select
    sa.school_id,
    sa.year,
    (sa.year - 1)::varchar || '/' || right(sa.year::varchar, 2)  as period,
    sa.merit_actual,
    sa.merit_expected,
    sa.merit_residual,
    sa.pass_actual,
    sa.pass_expected,
    sa.pass_residual
from {{ ref('stg_salsa') }} sa
join {{ ref('stg_schools') }} sc
  on sc.school_id = sa.school_id and lower(sc.municipality_name) = lower(sa.municipality_name)
where sa.year >= 2016
