-- Fausto 03.12.2026: standout page "Fastest drivers in this car" shows only laps driven in that standout.
-- Best published lap per driver + standout + track (same publication filter and display name rule as public_leaderboard).
create or replace view public.public_standout_driver_laps as
with best as (
  select distinct on (r.driver_id, r.vehicle_id, r.track_id)
    r.track_id, r.vehicle_id, r.driver_id,
    case when d.deleted_at is not null then 'Deleted driver'::text else d.display_name end as driver,
    r.platform, r.lap_time_ms, r.submitted_at
  from runs r
    join drivers d on d.driver_id = r.driver_id
    join vehicles v on v.vehicle_id = r.vehicle_id and v.base_vehicle_id is not null
  where r.publication_status = any (array['provisional'::text, 'official'::text])
  order by r.driver_id, r.vehicle_id, r.track_id, r.lap_time_ms, r.submitted_at
)
select track_id, vehicle_id,
  (row_number() over (partition by track_id, vehicle_id order by lap_time_ms, submitted_at))::integer as rank,
  driver_id, driver, platform, lap_time_ms, submitted_at
from best;
grant select on public.public_standout_driver_laps to anon, authenticated;
