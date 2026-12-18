-- DEC-0288 Xbox im Leaderboard, Schritt 1 (DB). Ergebnis identisch, solange es keine Xbox-Runde gibt.
-- Applied live 18.12.2026 (Fausto OK); before/after check: ranks, badges, trophies, season laps/ranking, page RPCs identical.
alter table public.runs add column if not exists console_model text
  check (console_model is null
      or (platform = 'ps5' and console_model in ('ps5', 'ps5_pro'))
      or (platform = 'xbox_series' and console_model in ('xbox_series_x', 'xbox_series_s')));
comment on column public.runs.console_model is 'DEC-0288: console model, self-reported, internal only (NULL = older lap, model unknown)';

alter table public.drivers add column if not exists xbox_gamertag text
  check (xbox_gamertag is null or xbox_gamertag ~ '^[A-Za-z0-9][A-Za-z0-9 ]{0,14}(#[0-9]{1,4})?$');
grant update (xbox_gamertag) on public.drivers to authenticated;
create or replace function public.drivers_clear_psn_on_delete() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then new.psn_name := null; new.xbox_gamertag := null; end if;
  return new;
end $$;

do $$
declare f text; def text; nd text;
begin
  -- page RPCs: p_platform = 'all' means both platforms; 'ps5' keeps working as before
  foreach f in array array['page_compare_live','page_home_band','page_leaderboard_live','page_standout_live','page_vehicle_live'] loop
    select pg_get_functiondef(p.oid) into def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = f;
    nd := regexp_replace(def, '\(l\.platform = (' || f || ')\.p_platform\)',
                         '((\1.p_platform = ''all''::text) OR (l.platform = \1.p_platform))', 'g');
    if nd = def then raise exception 'no platform filter replaced in %', f; end if;
    execute nd;
  end loop;

  -- trophies: laps of both platforms count
  select pg_get_functiondef('public.trophy_progress(uuid)'::regprocedure) into def;
  nd := replace(def, 'r.platform = ''ps5''', 'r.platform in (''ps5'', ''xbox_series'')');
  if nd = def then raise exception 'trophy_progress not replaced'; end if;
  execute replace(nd, '-- laps that count: public, Gellhorn PS5,', '-- laps that count: public, Gellhorn PS5 + Xbox (DEC-0288),');

  -- Driver Badge: both platforms
  select pg_get_viewdef('public.public_driver_badges'::regclass) into def;
  nd := replace(def, '(public_leaderboard_laps.platform = ''ps5''::text)',
                     '(public_leaderboard_laps.platform = ANY (ARRAY[''ps5''::text, ''xbox_series''::text]))');
  if nd = def then raise exception 'public_driver_badges not replaced'; end if;
  execute 'create or replace view public.public_driver_badges with (security_invoker = true) as ' || nd;

  -- seasons: platform 'all' = both platforms; Season 1 (running) stays 'ps5', from Season 2 'all'
  select pg_get_viewdef('public.ta_season_laps'::regclass) into def;
  nd := replace(def, '(r.platform = s.platform)', '((s.platform = ''all''::text) OR (r.platform = s.platform))');
  if nd = def then raise exception 'ta_season_laps not replaced'; end if;
  execute 'create or replace view public.ta_season_laps as ' || nd;

  select pg_get_functiondef('public.ta_seasons_sync()'::regprocedure) into def;
  nd := replace(def, '''gellhorn-international-raceway'', ''ps5'', public.ta_season_class', '''gellhorn-international-raceway'', ''all'', public.ta_season_class');
  if nd = def then raise exception 'ta_seasons_sync not replaced'; end if;
  execute nd;
end $$;

update public.ta_seasons set platform = 'all' where season_no >= 2 and starts_at > now();
