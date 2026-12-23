-- Restored 23.12.2026 from supabase_migrations.schema_migrations.statements (Claude): applied live on 23.12. ~03:57 UTC
-- by another session without a file (Big House Storage Inc., public-mirror 6fd430f).
do $$ declare d text; begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conname='map_markers_category_check';
  execute 'alter table public.map_markers drop constraint map_markers_category_check';
  execute 'alter table public.map_markers add constraint map_markers_category_check ' || replace(d, '''playlist''::text', '''playlist''::text, ''storage''::text');
end $$;
insert into public.map_markers (category, name, x, y, is_primary, status, verified_at, source, source_ref, source_date, note)
values ('storage', 'Big House Storage Inc.', -624.2, 718.1, true, 'verified', now(), 'gtadb', 'L1540', '2026-12-23', 'Position GTADB landmarks (CC BY 4.0), in-game map checked by Fausto 23.12.2026');
select category, name, x, y, status from map_markers where category='storage';
