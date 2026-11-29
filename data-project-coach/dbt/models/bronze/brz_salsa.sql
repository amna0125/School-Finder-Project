-- Bronze: SALSA rows as downloaded from SIRIS, all text.
select * from {{ source('salsa', 'salsa_by_school') }}
