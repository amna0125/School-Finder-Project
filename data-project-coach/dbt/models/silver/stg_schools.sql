-- Silver: one clean row per school unit in the review (762), all from the school unit register (raw schools).
with s as (
    select
        *,
        from_json(school_types_json, '["VARCHAR"]') as school_types,
        from_json(grades_json, '["VARCHAR"]')       as gr_grades
    from {{ ref('brz_schools') }}
),
grades as (
    select
        school_unit_code,
        list_contains(school_types, 'FKLASS') as has_fklass,
        list_transform(list_filter(gr_grades, lambda g: regexp_matches(g, '^[0-9]+$')), lambda g: cast(g as integer)) as gr_int
    from s
)
select
    s.school_unit_code                                                as school_id,
    coalesce(s.display_name, s.name)                                  as school_name,
    s.municipality_code as municipality_code,
    m.municipality_name,
    trim(both ', ' from coalesce(s.visit_street, '') || ', ' || coalesce(s.visit_locality, '')) as address,
    try_cast(s.latitude as double)                                    as latitude_raw,
    try_cast(s.longitude as double)                                   as longitude_raw,
    case when s.organizer_type = 'KOMMUN' then 'municipal' else 'independent' end as organizer_type,
    s.organizer_name,
    case when g.has_fklass and len(g.gr_int) > 0 then list_prepend(0, g.gr_int) else g.gr_int end as grades,
    case when len(s.gr_grades) > 0
         then (case when g.has_fklass then 'F' else s.gr_grades[1] end) || '–' || s.gr_grades[-1]
         else '' end                                                  as grades_label,
    s.website,
    s.status                                                          as register_status
from s
left join grades g using (school_unit_code)
left join {{ ref('municipalities') }} m on m.municipality_code = s.municipality_code
