-- Gold: the county median per metric (the median of school values, no ranking) and the school year
-- it describes. The website draws these as the "county typical" reference lines.
select
    metric_key,
    round(median(value), 1) as county_median,
    max(period) filter (where value_status in ('reported','estimate')) as latest_period,
    count(value) as schools_with_value
from {{ ref('fct_school_metrics') }}
group by 1
