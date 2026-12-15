-- Trophies: progress showed the goal instead of 0 for counted trophies without any progress
-- (least(NULL, n) = n in Postgres). Display only; awards were not affected (Fausto 15.12.2026).
create or replace function public.trophy_progress(p_driver uuid default null)
 returns table (driver_id uuid, trophy_key text, have int, need int, achieved_at timestamptz)
 language sql stable security definer set search_path to 'public' as $fn$
with
-- laps that count: public, Gellhorn PS5, from launch day 19.11.2026 00:00 US Eastern (Fausto 15.12.2026)
lap as (
  select r.run_id, r.driver_id, coalesce(sv.base_vehicle_id, sv.vehicle_id) as car, r.submitted_at as t,
         case when r.verification_tier = 'verified' then coalesce(r.verified_at, r.submitted_at) end as vt,
         r.body_parts is distinct from 'removed' as intact, r.lap_time_ms as ms
    from public.runs r
    join public.vehicles sv on sv.vehicle_id = r.vehicle_id
    join public.drivers d on d.driver_id = r.driver_id and d.deleted_at is null
   where r.publication_status in ('provisional', 'official')
     and r.track_id = 'gellhorn-international-raceway' and r.platform = 'ps5'
     and r.submitted_at >= timestamptz '2026-11-19 05:00+00'
),
car as (select vehicle_id as car, make, family, classes from public.vehicles where base_vehicle_id is null),
fc as (select driver_id, car, min(t) as ft from lap group by 1, 2),
mine as (select driver_id from public.drivers where deleted_at is null and (p_driver is null or driver_id = p_driver)),

-- ---------- counted trophies: one row per unit (distinct car, lap, class, ...) with the time it was reached ----------
ev as (
  -- distinct cars
  select fc.driver_id, k.k, fc.ft as t from fc
    cross join (values ('green_flag'), ('change_of_keys'), ('open_garage'), ('rotation'), ('fleet_driver'), ('fifty_keys'), ('centurion')) k(k)
  union all select driver_id, 'on_the_clock', t from lap
  union all select driver_id, k.k, vt from lap cross join (values ('proven_pace'), ('proof_of_pace')) k(k) where vt is not null
  -- classes / makes reached
  union all select driver_id, k.k, min(fc.ft) from fc join car using (car) cross join unnest(car.classes) cl
    cross join (values ('class_explorer'), ('full_spectrum')) k(k) group by driver_id, k.k, cl
  union all select driver_id, 'no_favorites', min(fc.ft) from fc join car using (car) group by driver_id, car.make
  -- every car of a make / family / class
  union all select fc.driver_id, m.k, fc.ft from fc join car using (car)
    join (values ('tifosi','Grotti'), ('declassified','Declasse'), ('silver_arrows','Benefactor'), ('bull_run','Pegassi'),
                 ('flat_six_pack','Pfister'), ('autobahn_royalty','Übermacht'), ('full_bravado','Bravado'),
                 ('vapid_fire','Vapid'), ('kaizen','Karin')) m(k, make) on m.make = car.make
  union all select fc.driver_id, f.k, fc.ft from fc join car using (car)
    join (values ('total_domination','dominator'), ('stampede','buffalo'), ('scream_queen','banshee'), ('tail_of_the_comet','comet')) f(k, fam) on f.fam = car.family
  union all select fc.driver_id, c.k, fc.ft from fc join car using (car)
    join (values ('super_league','Super'), ('muscle_memory','Muscle'), ('sports_day','Sports')) c(k, cls) on c.cls = any(car.classes)
  -- garage / wishlist (self-reported, any date)
  union all select o.driver_id, k.k, min(o.created_at) from public.owned_vehicles o
    join public.vehicles v on v.vehicle_id = o.vehicle_id
    cross join (values ('keys_to_the_city'), ('collectors_edition'), ('complete_set')) k(k)
    group by o.driver_id, k.k, coalesce(v.base_vehicle_id, v.vehicle_id)
  union all select o.driver_id, 'supercar_showroom', min(o.created_at) from public.owned_vehicles o
    join public.vehicles v on v.vehicle_id = o.vehicle_id join car on car.car = coalesce(v.base_vehicle_id, v.vehicle_id)
    where 'Super' = any(car.classes) group by o.driver_id, car.car
  union all select w.driver_id, k.k, min(w.created_at) from public.wishlist_vehicles w
    join public.vehicles v on v.vehicle_id = w.vehicle_id
    cross join (values ('window_shopper'), ('dream_garage')) k(k)
    group by w.driver_id, k.k, coalesce(v.base_vehicle_id, v.vehicle_id)
  -- community
  union all select driver_id, k.k, created_at from public.vehicle_ratings cross join (values ('everyones_a_critic'), ('road_tester')) k(k)
  union all select driver_id, 'bookmarked', created_at from public.saved_tracks
  -- seasons
  union all select driver_id, 'in_the_mix', min(submitted_at) from public.ta_season_ranked group by driver_id
  union all select champion_driver_id, 'clean_sweep', min(finalized_at) from public.ta_seasons
    where champion_driver_id is not null group by champion_driver_id, vehicle_class
  -- crews
  union all select driver_id, 'squad_up', min(joined_at) from public.crew_membership_history group by driver_id
),
need as (
  select k, n from (values ('green_flag',1), ('change_of_keys',2), ('open_garage',5), ('rotation',15), ('fleet_driver',30),
     ('fifty_keys',50), ('centurion',100), ('on_the_clock',25), ('proven_pace',1), ('proof_of_pace',25),
     ('class_explorer',3), ('no_favorites',5), ('keys_to_the_city',1), ('collectors_edition',25), ('window_shopper',1),
     ('dream_garage',10), ('everyones_a_critic',1), ('road_tester',25), ('bookmarked',1), ('in_the_mix',1),
     ('clean_sweep',3), ('squad_up',1), ('brand_loyalty',5), ('hat_trick',3)) v(k, n)
  union all select 'full_spectrum', count(distinct cl)::int from car, unnest(classes) cl
  union all select 'complete_set', count(*)::int from car
  union all select 'supercar_showroom', count(*)::int from car where 'Super' = any(classes)
  union all select m.k, count(*)::int from car join (values ('tifosi','Grotti'), ('declassified','Declasse'), ('silver_arrows','Benefactor'),
     ('bull_run','Pegassi'), ('flat_six_pack','Pfister'), ('autobahn_royalty','Übermacht'), ('full_bravado','Bravado'),
     ('vapid_fire','Vapid'), ('kaizen','Karin')) m(k, make) on m.make = car.make group by m.k
  union all select f.k, count(*)::int from car join (values ('total_domination','dominator'), ('stampede','buffalo'),
     ('scream_queen','banshee'), ('tail_of_the_comet','comet')) f(k, fam) on f.fam = car.family group by f.k
  union all select c.k, count(*)::int from car join (values ('super_league','Super'), ('muscle_memory','Muscle'), ('sports_day','Sports')) c(k, cls)
     on c.cls = any(car.classes) group by c.k
),
evn as (select driver_id, k, t, row_number() over (partition by driver_id, k order by t) as i, count(*) over (partition by driver_id, k) as cnt from ev where t is not null),
counted as (  -- every driver gets every counted trophy, also at 0
  -- least() ignores NULL, so count first (fix 15.12.)
  select m.driver_id, n.k, least(coalesce(max(e.cnt), 0), n.n)::int as have, n.n as need,
         min(e.t) filter (where e.i = n.n) as at
    from mine m cross join need n
    left join evn e on e.driver_id = m.driver_id and e.k = n.k
   group by m.driver_id, n.k, n.n
),
-- brand loyalty: 5 cars of one make
bl as (select fc.driver_id, fc.ft, row_number() over (partition by fc.driver_id, car.make order by fc.ft) as i,
              count(*) over (partition by fc.driver_id, car.make) as cnt from fc join car using (car)),
brand as (select driver_id, 'brand_loyalty'::text as k, least(max(cnt), 5)::int as have, 5 as need, min(ft) filter (where i = 5) as at from bl group by driver_id),

-- ---------- one-off trophies ----------
pb as (select a.driver_id, min(a.t) as at from lap a where exists (select 1 from lap b where b.driver_id = a.driver_id and b.car = a.car and b.t < a.t and b.ms > a.ms) group by a.driver_id),
tb as (select driver_id, min(t) as at from (select distinct on (car) driver_id, t from lap order by car, t, run_id) x group by driver_id),
d1 as (select driver_id, min(t) as at from lap where t < timestamptz '2026-11-27 05:00+00' group by driver_id),
il as (select * from lap where intact),
-- laps with parts removed do not count for pace / record trophies (as for the Driver Badge, 14.12.)
-- rank of every intact lap on its car's board at the moment it was submitted (board = intact public laps)
pos as (
  select c.*, s.field, s.better, s.prev_holder, s.faster_any, s.field_all
    from il c
    cross join lateral (
      select count(distinct x.driver_id) as field,
             count(distinct x.driver_id) filter (where x.driver_id <> c.driver_id and x.ms < c.ms) as better,
             (select y.driver_id from il y where y.car = c.car and y.t < c.t order by y.ms, y.t limit 1) as prev_holder,
             (select count(*) from il z where z.t <= c.t and z.ms < c.ms) as faster_any,
             (select count(distinct z.driver_id) from il z where z.t <= c.t) as field_all
        from il x where x.car = c.car and x.t <= c.t
    ) s
),
pv as (select * from pos where vt is not null),  -- proof needed: video-verified
recev as (select pos.*, (select min(n.t) from pos n where n.car = pos.car and n.t > pos.t and n.better = 0 and n.field >= 10 and n.driver_id <> pos.driver_id) as ended
            from pos where better = 0 and field >= 10),  -- a car record counts from 10 drivers (Fausto 15.12.)
rec as (select * from recev where vt is not null and (ended is null or ended > vt)),
recn as (select driver_id, car, min(vt) as at from rec group by 1, 2),
dc as (select a.driver_id, min(greatest(a.vt, b.vt)) as at from rec a join rec b on a.driver_id = b.driver_id and a.car < b.car
        where greatest(a.vt, b.vt) < least(coalesce(a.ended, 'infinity'), coalesce(b.ended, 'infinity')) group by a.driver_id),
hat as (select driver_id, 'hat_trick'::text as k, least(count(*), 3)::int as have, 3 as need,
               (array_agg(at order by at))[3] as at from recn group by driver_id),
oneoff as (
            select driver_id, 'personal_best'::text as k, at from pb
  union all select driver_id, 'trailblazer', at from tb
  union all select driver_id, 'day_one', at from d1
  union all select driver_id, 'top_ten', min(vt) from pv where better < 10 and field >= 30 group by driver_id
  union all select driver_id, 'podium_pace', min(vt) from pv where better < 3 and field >= 30 group by driver_id
  union all select driver_id, 'front_of_the_field', min(vt) from pv where field >= 20 and better + 1 <= ceil(field * 0.10) group by driver_id
  union all select driver_id, 'the_one_percent', min(vt) from pv where field >= 100 and better + 1 <= ceil(field * 0.01) group by driver_id
  union all select driver_id, 'record_setter', min(at) from recn group by driver_id
  union all select driver_id, 'record_breaker', min(vt) from rec where prev_holder is not null and prev_holder <> driver_id group by driver_id
  union all select driver_id, 'double_crown', at from dc
  union all select driver_id, 'king_of_gellhorn', min(vt) from pv where faster_any = 0 and field_all >= 30 group by driver_id  -- at least 30 drivers at Gellhorn (Fausto 15.12.)
  -- seasons (after the results are final)
  union all select r.driver_id, 'podium_finish', min(s.finalized_at) from public.ta_season_results r join public.ta_seasons s using (season_no)
              where r.rank <= 3 and s.finalized_at is not null group by r.driver_id
  union all select champion_driver_id, 'season_champ', min(finalized_at) from public.ta_seasons where champion_driver_id is not null group by 1
  -- crews
  union all select l.driver_id, 'team_player', min(l.t) from lap l join public.crew_membership_history h
              on h.driver_id = l.driver_id and h.joined_at <= l.t and (h.left_at is null or h.left_at > l.t) group by l.driver_id
  union all select x.driver_id, 'carrying_the_team', now() from (
              select m.crew_id, b.driver_id, row_number() over (partition by m.crew_id order by b.best, b.driver_id) as i,
                     count(*) over (partition by m.crew_id) as n
                from public.crew_memberships m
                join (select driver_id, min(ms) as best from il group by 1) b on b.driver_id = m.driver_id
               where m.status = 'active') x where x.i = 1 and x.n >= 2
),
grid as (
  select h.driver_id, 'full_grid'::text as k, least(max(c.n), 10)::int as have, 10 as need, case when max(c.n) >= 10 then now() end as at
    from public.hub_roles h
    join (select crew_id, count(*) as n from public.crew_memberships where status = 'active' group by 1) c on c.crew_id = h.crew_id
   where h.role = 'crew_leader' group by h.driver_id
),
alls as (
            select driver_id, k, have, need, at from counted
  union all select driver_id, k, have, need, at from brand
  union all select driver_id, k, have, need, at from hat
  union all select driver_id, k, have, need, at from grid
  union all select driver_id, k, null::int, null::int, min(at) from oneoff where at is not null group by driver_id, k
)
select a.driver_id, a.k as trophy_key, max(a.have)::int as have, max(a.need)::int as need, min(a.at) as achieved_at
  from alls a join mine using (driver_id)
 group by a.driver_id, a.k
$fn$;
revoke all on function public.trophy_progress(uuid) from public, anon, authenticated;
