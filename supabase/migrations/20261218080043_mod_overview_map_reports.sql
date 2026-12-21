do $$
declare d text := pg_get_functiondef('public.mod_overview'::regproc);
declare a text := $a$'content_reports', (select count(*) from content_reports where status = 'open')$a$;
begin
  if position(a in d) = 0 then raise exception 'anchor not found'; end if;
  d := replace(d, a, a || $b$,
      'map_reports', (select count(*) from map_marker_reports where status = 'open')$b$);
  execute d;
end $$;