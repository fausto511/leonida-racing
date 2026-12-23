-- Fixed search_path for the 7 season/series helper functions (Supabase advisor "function_search_path_mutable",
-- security check 22.12.2026, Fausto 23.12.2026). Behaviour unchanged: they only use objects in public and pg_catalog.
alter function public.season_parse_rounds(p jsonb) set search_path = public;
alter function public.series_dates(p_freq text, p_anchor date, p_nth smallint, p_weekday smallint, p_from date, p_n integer) set search_path = public;
alter function public.series_from_json(s public.hub_event_series, p jsonb) set search_path = public;
alter function public.ta_season_class(p_no integer) set search_path = public;
alter function public.ta_season_final_at(p_ends timestamp with time zone) set search_path = public;
alter function public.ta_season_mid_at(p_starts timestamp with time zone) set search_path = public;
alter function public.ta_season_start(p_no integer) set search_path = public;
