-- DEC-0303 (Fausto 23.12.2026): from Season 2 on only fully clean laps count in Time Attack seasons:
-- no nitrous, track limits respected, all body parts on. "Not checked" does not count. Season 1 keeps its rules.
-- The main Gellhorn leaderboard is not affected.
do $$
declare def text; nd text;
begin
  select pg_get_viewdef('public.ta_season_laps'::regclass) into def;
  nd := replace(def, '(r.body_parts = ''intact''::text)',
                     '(r.body_parts = ''intact''::text) AND ((s.season_no = 1) OR ((r.nitro_used = false) AND (r.track_limits = ''respected''::text)))');
  if nd = def then raise exception 'ta_season_laps not replaced'; end if;
  execute 'create or replace view public.ta_season_laps as ' || nd;
end $$;
