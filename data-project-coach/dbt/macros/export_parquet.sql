{# Gold models are stored as tables in the warehouse and then copied out as Parquet for the website.
   The folder is DBT_EXPORT_DIR (default ../web/public/data, relative to this dbt folder). #}
{% macro export_parquet() -%}
  copy {{ this }} to '{{ env_var("DBT_EXPORT_DIR", "../web/public/data") }}/{{ this.identifier }}.parquet' (format parquet)
{%- endmacro %}
