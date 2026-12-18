-- DEC-0288 step 2 (applied live 18.12.2026, Fausto OK): page_leaderboard_live returns the platform of every lap
-- (for the PS/XB chip in the leaderboard). Additive only; checked: same rows as before.
do $$
declare def text; nd text;
begin
  select pg_get_functiondef('public.page_leaderboard_live(text,text)'::regprocedure) into def;
  nd := replace(def, E'             l.lap_time_ms,\n             l.track_entries,', E'             l.platform,\n             l.lap_time_ms,\n             l.track_entries,');
  if (length(nd) - length(def)) <> 3 * length(E'             l.platform,\n') then
    raise exception 'expected 3 replacements in page_leaderboard_live, got %', (length(nd) - length(def)) / length(E'             l.platform,\n');
  end if;
  execute nd;
end $$;
