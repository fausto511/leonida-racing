-- Compare page (/cars/compare/, Fausto 02.01.2027): fastest lap with driver, number of drivers, and how
-- drivers with a lap in two of the chosen cars did in each of them. Public data only (same sources as
-- page_compare_live), read-only, at most four cars.
create or replace function public.page_compare_cars(p_track text, p_platform text, p_vehicles text[])
returns jsonb
language sql
stable
set search_path to 'public', 'pg_temp'
as $$
  with l0 as (
    select scope_key as vehicle_id, driver_id, driver, lap_time_ms
      from public_leaderboard_ranks
     where track_id = p_track and (p_platform = 'all' or platform = p_platform) and scope = 'vehicle'
       and scope_key = any (p_vehicles[1:4])
    union all
    select vehicle_id, driver_id, driver, lap_time_ms
      from public_standout_driver_laps
     where track_id = p_track and (p_platform = 'all' or platform = p_platform)
       and vehicle_id = any (p_vehicles[1:4])
  ), l as (
    select distinct on (vehicle_id, driver_id) vehicle_id, driver_id, driver, lap_time_ms
      from l0 order by vehicle_id, driver_id, lap_time_ms
  ), c as (
    select vehicle_id, count(*) as drivers, min(lap_time_ms) as best_ms,
           (array_agg(driver order by lap_time_ms))[1] as best_driver
      from l group by vehicle_id
  ), p as (
    select a.vehicle_id as a, b.vehicle_id as b, count(*) as n,
           count(*) filter (where a.lap_time_ms < b.lap_time_ms) as a_faster,
           count(*) filter (where b.lap_time_ms < a.lap_time_ms) as b_faster,
           percentile_cont(0.5) within group (order by b.lap_time_ms - a.lap_time_ms) as median_ms
      from l a join l b on a.driver_id = b.driver_id and a.vehicle_id < b.vehicle_id
     group by 1, 2
  )
  select jsonb_build_object(
    'cars', coalesce((select jsonb_agg(to_jsonb(c)) from c), '[]'::jsonb),
    'pairs', coalesce((select jsonb_agg(to_jsonb(p)) from p), '[]'::jsonb)
  );
$$;
revoke all on function public.page_compare_cars(text, text, text[]) from public;
grant execute on function public.page_compare_cars(text, text, text[]) to anon, authenticated, service_role;
