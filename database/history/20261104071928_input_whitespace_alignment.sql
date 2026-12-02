begin;
create or replace function private.clean_required_text(t text) returns text language sql immutable security invoker set search_path='' as $$
select btrim(regexp_replace(replace(translate(t,U&'\200B\200C\200D\2060\FEFF',''),U&'\00A0',' '),'^[[:space:]]+|[[:space:]]+$','','g'));
$$;
commit;
