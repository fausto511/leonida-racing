-- Driver Badge colour: rated per vehicle instead of per class (Fausto 13.12.2026, DEC-0230 Nachtrag).
-- A vehicle counts once at least 4 drivers have an accepted lap on it (Gellhorn, PS5).
-- Position on that vehicle: 1st = 0, last = 1; score = average over these vehicles.
-- Number (n) unchanged: one per vehicle + track with an accepted lap (official or provisional = accepted).
-- Same columns as before, so page_live_bundles keeps working.
create or replace view public.public_driver_badges with (security_invoker = true) as
with lb as (
  select driver_id, vehicle_id, track_id, platform, lap_time_ms from public.public_leaderboard
), cars as (
  select driver_id, count(distinct (vehicle_id, track_id)) as n from lb group by driver_id
), g as (
  select driver_id, vehicle_id, min(lap_time_ms) as best
  from lb
  where track_id = 'gellhorn-international-raceway' and platform = 'ps5'
  group by driver_id, vehicle_id
), gc as (
  select driver_id, vehicle_id, best,
         count(*) over (partition by vehicle_id) as cnt,
         row_number() over (partition by vehicle_id order by best, driver_id) - 1 as i
  from g
), pos as (
  select driver_id, avg(i::numeric / (cnt - 1)::numeric) as score
  from gc where cnt >= 4 group by driver_id
), rk as (
  select driver_id,
         row_number() over (order by score, driver_id) - 1 as i,
         count(*) over () as cnt
  from pos
), b as (
  select driver_id,
         case when cnt > 1 then (cnt - 1 - i)::numeric / (cnt - 1)::numeric else 1::numeric end as better
  from rk
)
select c.driver_id,
       c.n::integer as n,
       case
         when b.better is null then 'grey'
         when b.better >= 0.90 then 'pink'
         when b.better >= 0.65 then 'gold'
         when b.better >= 0.30 then 'silver'
         else 'bronze'
       end as tier,
       round(b.better * 100::numeric)::integer as ahead_pct
from cars c left join b using (driver_id);

grant select on public.public_driver_badges to anon, authenticated;
