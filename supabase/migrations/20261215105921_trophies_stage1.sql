-- Trophies, stage 1 (Fausto 15.12.2026, DEC-0231): catalogue, earned trophies, progress, award job.
-- Laps count from launch day 19.11.2026 00:00 US Eastern. Laps with parts removed count for collections,
-- not for pace / record trophies. Once earned, a trophy stays. Names = DEC-0231 vote 06.11., texts = Claude
-- placeholders -> Codex (DEC-0088). Emblems: placeholders in the site until the stickers are done.

create table public.trophy_catalog (
  key text primary key,
  name text not null,
  tier text not null check (tier in ('bronze', 'silver', 'gold', 'platinum')),
  category text not null,
  sort int not null,
  description text not null
);
alter table public.trophy_catalog enable row level security;
create policy trophy_catalog_read on public.trophy_catalog for select using (true);
grant select on public.trophy_catalog to anon, authenticated;

insert into public.trophy_catalog (key, name, tier, category, sort, description) values
  ('green_flag', 'Green Flag', 'bronze', 'first_laps', 10, 'Get your first lap on the board.'),
  ('day_one', 'Day One', 'gold', 'first_laps', 20, 'Set a lap in launch week, Nov 19 to 26, 2026. Gone for good now.'),
  ('trailblazer', 'Trailblazer', 'bronze', 'first_laps', 30, 'Be the first to set a lap in a car.'),
  ('personal_best', 'Personal Best', 'bronze', 'first_laps', 40, 'Beat your own best time in a car.'),
  ('proven_pace', 'Proven Pace', 'silver', 'first_laps', 50, 'Get your first video-verified lap.'),
  ('change_of_keys', 'Change of Keys', 'bronze', 'first_laps', 60, 'Set laps in 2 different cars.'),
  ('open_garage', 'Open Garage', 'silver', 'first_laps', 70, 'Set laps in 5 different cars.'),
  ('on_the_clock', 'On the Clock', 'gold', 'first_laps', 80, 'Get 25 laps on the board.'),
  ('proof_of_pace', 'Proof of Pace', 'gold', 'first_laps', 90, 'Get 25 video-verified laps.'),
  ('top_ten', 'Top Ten', 'gold', 'pace', 10, 'Make the top 10 in a car with at least 30 drivers.'),
  ('podium_pace', 'Podium Pace', 'gold', 'pace', 20, 'Make the top 3 in a car with at least 30 drivers.'),
  ('front_of_the_field', 'Front of the Field', 'silver', 'pace', 30, 'Be in the fastest 10 % of a car with at least 20 drivers.'),
  ('the_one_percent', 'The One Percent', 'platinum', 'pace', 40, 'Be in the fastest 1 % of a car with at least 100 drivers.'),
  ('record_setter', 'Record Setter', 'gold', 'pace', 50, 'Hold the record in a car with at least 10 drivers.'),
  ('record_breaker', 'Record Breaker', 'gold', 'pace', 60, 'Take a car record from another driver (cars with at least 10 drivers).'),
  ('double_crown', 'Double Crown', 'platinum', 'pace', 70, 'Hold two car records at the same time (cars with at least 10 drivers).'),
  ('hat_trick', 'Hat Trick', 'platinum', 'pace', 80, 'Set records in 3 different cars (cars with at least 10 drivers).'),
  ('king_of_gellhorn', 'King of Gellhorn', 'platinum', 'pace', 90, 'Set the fastest lap at Gellhorn, with at least 30 drivers on track.'),
  ('in_the_mix', 'In the Mix', 'bronze', 'seasons', 10, 'Get a lap on a season board.'),
  ('podium_finish', 'Podium Finish', 'silver', 'seasons', 20, 'Finish a season in the top 3.'),
  ('season_champ', 'Season Champ', 'gold', 'seasons', 30, 'Win a season.'),
  ('clean_sweep', 'Clean Sweep', 'gold', 'seasons', 40, 'Win seasons in 3 different classes.'),
  ('class_explorer', 'Class Explorer', 'bronze', 'variety', 10, 'Set laps in 3 classes.'),
  ('no_favorites', 'No Favorites', 'bronze', 'variety', 20, 'Set laps with cars from 5 makes.'),
  ('brand_loyalty', 'Brand Loyalty', 'silver', 'variety', 30, 'Set laps in 5 cars from the same make.'),
  ('rotation', 'Rotation', 'silver', 'variety', 40, 'Set laps in 15 different cars.'),
  ('full_spectrum', 'Full Spectrum', 'gold', 'variety', 50, 'Set a lap in every class.'),
  ('fleet_driver', 'Fleet Driver', 'gold', 'variety', 60, 'Set laps in 30 different cars.'),
  ('fifty_keys', 'Fifty Keys', 'gold', 'variety', 70, 'Set laps in 50 different cars.'),
  ('centurion', 'Centurion', 'platinum', 'variety', 80, 'Set laps in 100 different cars.'),
  ('tifosi', 'Tifosi', 'gold', 'makes', 10, 'Set a lap in every Grotti.'),
  ('declassified', 'Declassified', 'gold', 'makes', 20, 'Set a lap in every Declasse.'),
  ('silver_arrows', 'Silver Arrows', 'gold', 'makes', 30, 'Set a lap in every Benefactor.'),
  ('bull_run', 'Bull Run', 'gold', 'makes', 40, 'Set a lap in every Pegassi.'),
  ('flat_six_pack', 'Flat-Six Pack', 'gold', 'makes', 50, 'Set a lap in every Pfister.'),
  ('autobahn_royalty', 'Autobahn Royalty', 'gold', 'makes', 60, 'Set a lap in every Übermacht.'),
  ('full_bravado', 'Full Bravado', 'gold', 'makes', 70, 'Set a lap in every Bravado.'),
  ('vapid_fire', 'Vapid Fire', 'gold', 'makes', 80, 'Set a lap in every Vapid.'),
  ('kaizen', 'Kaizen', 'gold', 'makes', 90, 'Set a lap in every Karin.'),
  ('total_domination', 'Total Domination', 'silver', 'collections', 10, 'Set a lap in every Dominator.'),
  ('stampede', 'Stampede', 'silver', 'collections', 20, 'Set a lap in every Buffalo.'),
  ('scream_queen', 'Scream Queen', 'silver', 'collections', 30, 'Set a lap in every Banshee.'),
  ('tail_of_the_comet', 'Tail of the Comet', 'silver', 'collections', 40, 'Set a lap in every Comet.'),
  ('super_league', 'Super League', 'gold', 'collections', 50, 'Set a lap in every Super.'),
  ('sports_day', 'Sports Day', 'gold', 'collections', 60, 'Set a lap in every Sports car.'),
  ('muscle_memory', 'Muscle Memory', 'gold', 'collections', 70, 'Set a lap in every Muscle car.'),
  ('keys_to_the_city', 'Keys to the City', 'bronze', 'garage', 10, 'Add your first car to My garage.'),
  ('window_shopper', 'Window Shopper', 'bronze', 'garage', 20, 'Put your first car on your wishlist.'),
  ('dream_garage', 'Dream Garage', 'bronze', 'garage', 30, 'Put 10 cars on your wishlist.'),
  ('collectors_edition', 'Collector''s Edition', 'bronze', 'garage', 40, 'Have 25 cars in My garage.'),
  ('supercar_showroom', 'Supercar Showroom', 'bronze', 'garage', 50, 'Have every Super in My garage.'),
  ('complete_set', 'Complete Set', 'bronze', 'garage', 60, 'Have every car in My garage.'),
  ('squad_up', 'Squad Up', 'bronze', 'crews', 10, 'Join a crew.'),
  ('team_player', 'Team Player', 'bronze', 'crews', 20, 'Set a lap while you are in a crew.'),
  ('carrying_the_team', 'Carrying the Team', 'silver', 'crews', 30, 'Be the fastest driver of your crew at Gellhorn.'),
  ('full_grid', 'Full Grid', 'silver', 'crews', 40, 'Lead a crew with 10 members.'),
  ('everyones_a_critic', 'Everyone''s a Critic', 'bronze', 'community', 10, 'Rate your first car.'),
  ('road_tester', 'Road Tester', 'bronze', 'community', 20, 'Rate 25 cars.'),
  ('bookmarked', 'Bookmarked', 'bronze', 'community', 30, 'Save your first community track.');

create table public.driver_trophies (
  driver_id uuid not null references public.drivers(driver_id) on delete cascade,
  trophy_key text not null references public.trophy_catalog(key),
  earned_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (driver_id, trophy_key)
);
alter table public.driver_trophies enable row level security;
create policy driver_trophies_own on public.driver_trophies for select using (driver_id = public.current_driver_id());
revoke all on public.driver_trophies from anon, authenticated;
grant select on public.driver_trophies to authenticated;

-- Progress of every trophy (all drivers, or one). achieved_at = when it was first reached (also for the past).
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
  select m.driver_id, n.k, coalesce(least(max(e.cnt), n.n), 0)::int as have, n.n as need,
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

-- Award job: writes every reached trophy once (earned_at = when it was reached), never takes one away.
create or replace function public.trophies_award()
 returns int language plpgsql security definer set search_path to 'public' as $fn$
declare n int;
begin
  insert into public.driver_trophies (driver_id, trophy_key, earned_at)
  select p.driver_id, p.trophy_key, p.achieved_at from public.trophy_progress(null) p
   where p.achieved_at is not null
  on conflict (driver_id, trophy_key) do nothing;
  get diagnostics n = row_count;
  return n;
end $fn$;
revoke all on function public.trophies_award() from public, anon, authenticated;

-- My account > Trophies: whole catalogue with my progress and what I have earned
create or replace function public.my_trophies()
 returns table (key text, name text, tier text, category text, sort int, description text,
                have int, need int, earned_at timestamptz, is_new boolean)
 language plpgsql stable security definer set search_path to 'public' as $fn$
declare me uuid := public.current_driver_id(); seen timestamptz;
begin
  if me is null then return; end if;
  select s.seen_at into seen from public.driver_notice_seen s where s.driver_id = me and s.area = 'trophies';
  return query
    select c.key, c.name, c.tier, c.category, c.sort, c.description, p.have, p.need, t.earned_at,
           (t.created_at is not null and t.created_at > coalesce(seen, '-infinity'::timestamptz))
      from public.trophy_catalog c
      left join public.trophy_progress(me) p on p.trophy_key = c.key
      left join public.driver_trophies t on t.driver_id = me and t.trophy_key = c.key
     order by c.category, c.sort;
end $fn$;
revoke all on function public.my_trophies() from public, anon;
grant execute on function public.my_trophies() to authenticated;

alter table public.driver_notice_seen drop constraint driver_notice_seen_area_check;
alter table public.driver_notice_seen add constraint driver_notice_seen_area_check
  check (area = any (array['laps', 'crews', 'events', 'tracks', 'settings', 'garage', 'trophies']));

-- Tab count: new trophies since the driver last opened the tab. No "seen" row on the first call, so every
-- driver sees the trophies earned so far as new once (they are new to the site).
create or replace function public.mark_notices_seen(p_area text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare me uuid := public.current_driver_id();
begin
  if me is null or p_area not in ('laps', 'crews', 'events', 'tracks', 'settings', 'garage', 'trophies') then return; end if;
  insert into public.driver_notice_seen (driver_id, area, seen_at) values (me, p_area, now())
    on conflict (driver_id, area) do update set seen_at = excluded.seen_at;
end $function$;

create or replace function public.my_notices()
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  me uuid := public.current_driver_id();
  s_laps timestamptz; s_crews timestamptz; s_events timestamptz; s_tracks timestamptz; s_settings timestamptz; s_garage timestamptz;
  s_trophies timestamptz;
  r jsonb;
begin
  if me is null then return null; end if;
  -- first call: start from now, so old decisions never show up as "new" (trophies: see above)
  insert into public.driver_notice_seen (driver_id, area)
    select me, a from unnest(array['laps', 'crews', 'events', 'tracks', 'settings', 'garage']) a
    on conflict do nothing;
  select max(seen_at) filter (where area = 'laps'), max(seen_at) filter (where area = 'crews'),
         max(seen_at) filter (where area = 'events'), max(seen_at) filter (where area = 'tracks'),
         max(seen_at) filter (where area = 'settings'), max(seen_at) filter (where area = 'garage'),
         max(seen_at) filter (where area = 'trophies')
    into s_laps, s_crews, s_events, s_tracks, s_settings, s_garage, s_trophies
    from public.driver_notice_seen where driver_id = me;

  r := jsonb_build_object(
    'laps', jsonb_build_object(
      'fix', (select count(*) from public.runs where driver_id = me and review_status = 'needs_correction'),
      'new', (select count(*) from public.runs where driver_id = me and status_changed_at > s_laps
                and review_status in ('accepted', 'rejected', 'invalidated'))),
    'crews', jsonb_build_object(
      'fix', (select count(*) from public.crew_memberships where driver_id = me and status = 'invited')
           + (select count(*) from public.crew_memberships m where m.status = 'pending' and m.driver_id <> me
                and exists (select 1 from public.hub_roles h where h.driver_id = me and h.crew_id = m.crew_id and h.role in ('crew_leader', 'crew_commissioner'))),
      'new', (select count(*) from public.crew_memberships where driver_id = me and status = 'active'
                and decided_at > s_crews and decided_by is distinct from me)
           + (select count(*) from public.hub_role_requests where driver_id = me and role in ('crew_leader', 'crew_commissioner')
                and status in ('approved', 'rejected') and decided_at > s_crews)),
    'events', jsonb_build_object(
      -- a series counts once, not once per round
      'fix', (select count(distinct coalesce(e.series_id, e.event_id)) from public.hub_events e where e.created_by = me
                and coalesce(e.ends_at, e.starts_at) > now()
                and (e.host_notice is not null or e.review_status in ('needs_changes', 'rejected'))),
      'new', (select count(distinct coalesce(e.series_id, e.event_id)) from public.hub_events e join public.hub_event_reviews v on v.event_id = e.event_id
                where e.created_by = me and e.review_status = 'approved' and v.reviewed_at > s_events
                  and v.reviewed_by is distinct from me)
           + (select count(*) from public.hub_role_requests where driver_id = me and role = 'event_host'
                and status in ('approved', 'rejected') and decided_at > s_events)),
    'tracks', jsonb_build_object(
      'fix', (select count(*) from public.community_tracks where created_by = me and not is_published and review_note is not null),
      'new', (select count(*) from public.community_tracks where created_by = me and is_published and published_at > s_tracks)),
    'settings', jsonb_build_object(
      'fix', 0,
      'new', (select count(*) from public.hub_role_requests where driver_id = me
                and role not in ('crew_leader', 'crew_commissioner', 'event_host')
                and status in ('approved', 'rejected') and decided_at > s_settings)),
    'garage', jsonb_build_object(
      'fix', 0,
      'new', (select count(*) from public.garage_new_stats(me, s_garage))),
    'trophies', jsonb_build_object(
      'fix', 0,
      'new', (select count(*) from public.driver_trophies where driver_id = me and created_at > coalesce(s_trophies, '-infinity'::timestamptz)))
  );
  return r;
end $function$;

-- award job every 10 minutes; first run = backfill of everything earned since 19.11.2026
select cron.schedule('trophies-award', '*/10 * * * *', 'select public.trophies_award();');
select public.trophies_award();
