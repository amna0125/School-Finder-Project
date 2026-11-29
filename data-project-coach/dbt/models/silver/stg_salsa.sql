-- Silver: SALSA typed. SIRIS uses comma decimals and '-' for no value.
-- Residual = actual - expected (model-based on parents' education, newly arrived and boys).
{% set num = ['parents_education', 'newly_arrived_pct', 'born_abroad_pct', 'foreign_background_pct', 'boys_pct',
              'pass_actual', 'pass_expected', 'pass_residual', 'merit_actual', 'merit_expected', 'merit_residual'] %}
select
    school_unit_code                as school_id,
    cast(year as integer)           as year,
    municipality_name,
    siris_school_name,
    case organiser when 'Kom.' then 'municipal' when 'Ensk.' then 'independent' end as organizer_type,
    {%- for c in num %}
    try_cast(replace(nullif(trim({{ c }}), '-'), ',', '.') as double) as {{ c }}{{ ',' if not loop.last }}
    {%- endfor %}
from {{ ref('brz_salsa') }}
