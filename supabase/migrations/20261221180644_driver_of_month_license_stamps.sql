-- Driver of the Month + licence stamps (RS-0161, Fausto 21.12.2026).
-- Driver of the Month = most different cars (variants count as their base car) with a video-verified, accepted
-- Gellhorn lap (PS5 + Xbox) submitted in the calendar month (UTC). At least 3 cars, else no title that month.
-- Tie: whoever reached that number first (time of the lap that added their last counted car).
-- Laps count if they are video-verified when the month is closed (1st of the next month, 17:07 UTC).
create table public.driver_of_month (
  month       date primary key check (extract(day from month) = 1),
  driver_id   uuid not null references public.drivers(driver_id) on delete cascade,
  cars        integer not null check (cars >= 3),
  reached_at  timestamptz not null,
  runner_up   jsonb not null default '[]'::jsonb,   -- places 2 and 3 for the post: [{driver_id, cars}]
  posted_at   timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.driver_of_month enable row level security;
revoke all on public.driver_of_month from anon, authenticated;

-- Standings for one month (also usable mid-month). Service role only.
create or replace function public.driver_of_month_standings(p_month date)
returns table (driver_id uuid, cars integer, reached_at timestamptz)
language sql stable security definer set search_path = public as $$
  with m as (
    select r.driver_id, coalesce(v.base_vehicle_id, v.vehicle_id) as car, min(r.submitted_at) as first_at
      from runs r
      join vehicles v on v.vehicle_id = r.vehicle_id
      join drivers d on d.driver_id = r.driver_id and d.deleted_at is null
     where r.publication_status in ('provisional', 'official') and r.verification_tier = 'verified'
       and r.track_id = 'gellhorn-international-raceway' and r.platform in ('ps5', 'xbox_series')
       and r.submitted_at >= date_trunc('month', p_month::timestamp) at time zone 'UTC'
       and r.submitted_at <  (date_trunc('month', p_month::timestamp) + interval '1 month') at time zone 'UTC'
     group by 1, 2
  )
  select driver_id, count(*)::int, max(first_at) from m group by driver_id
  order by 2 desc, 3, 1;
$$;

-- Close a month once: stores the winner (if >= 3 cars) and returns the row. Idempotent.
create or replace function public.driver_of_month_close(p_month date)
returns public.driver_of_month
language plpgsql security definer set search_path = public as $$
declare mo date := date_trunc('month', p_month)::date; res public.driver_of_month;
begin
  if mo >= date_trunc('month', now() at time zone 'UTC')::date then raise exception 'month not over yet'; end if;
  select * into res from driver_of_month where month = mo;
  if found then return res; end if;
  insert into driver_of_month (month, driver_id, cars, reached_at, runner_up)
  select mo, s.driver_id, s.cars, s.reached_at,
         coalesce((select jsonb_agg(jsonb_build_object('driver_id', x.driver_id, 'cars', x.cars) order by x.cars desc, x.reached_at)
                     from (select * from driver_of_month_standings(mo) offset 1 limit 2) x), '[]'::jsonb)
    from driver_of_month_standings(mo) s where s.cars >= 3 limit 1
  returning * into res;
  return res;  -- null: nobody reached 3 cars
end $$;
revoke all on function public.driver_of_month_standings(date) from public, anon, authenticated;
revoke all on function public.driver_of_month_close(date) from public, anon, authenticated;
grant execute on function public.driver_of_month_standings(date), public.driver_of_month_close(date) to service_role;

-- Trophy (category Variety, Gold).
insert into public.trophy_catalog (key, name, tier, category, sort, description)
values ('driver_of_the_month', 'Driver of the Month', 'gold', 'variety', 75,
        'Drive the most different cars with video-verified laps in a calendar month (at least 3).')
on conflict (key) do nothing;

-- trophy_progress: one more one-off trophy, read from driver_of_month (rest of the function unchanged).
do $$
declare f text;
begin
  f := pg_get_functiondef('public.trophy_progress(uuid)'::regprocedure);
  if position('driver_of_the_month' in f) > 0 then return; end if;
  f := replace(f, '  -- seasons (after the results are final)',
    E'  union all select driver_id, ''driver_of_the_month'', min(created_at) from public.driver_of_month group by driver_id  -- RS-0161\n  -- seasons (after the results are final)');
  if position('driver_of_the_month' in f) = 0 then raise exception 'trophy_progress: anchor not found'; end if;
  execute f;
end $$;

-- Racing License: stamps (registered drivers only).
--   record      = held the overall Gellhorn record at some point (trophy rule King of Gellhorn: video-verified,
--                 all parts on, at least 30 drivers at the time), computed live; current = holds it now
--   season      = Time Attack season titles: latest season + class, how many
--   dotm        = Driver of the Month: latest month, how many
--   launch_week = Leonida Racing account created by 26.11.2026 (end of day US Eastern, Fausto 21.12.)
create or replace function public.racing_license_data(p_discord_user_id text)
returns jsonb language sql stable security definer set search_path = public as $$
  with d as (
    select driver_id, created_at, display_name from drivers
    where discord_user_id = p_discord_user_id and deleted_at is null limit 1
  ),
  best as (
    select l.lap_time_ms, l.make, l.model, l.variant_name
    from public_leaderboard l, d
    where l.driver_id = d.driver_id and l.track_id = 'gellhorn-international-raceway'
    order by l.lap_time_ms, l.submitted_at limit 1
  ),
  crew as (
    select c.tag, c.name, c.color from crew_memberships m join crews c on c.crew_id = m.crew_id, d
    where m.driver_id = d.driver_id and m.status = 'active' and c.is_published
    order by m.is_primary desc nulls last, m.decided_at limit 1
  ),
  season as (
    select r.season_no, r.rank from ta_season_results r, d
    where r.driver_id = d.driver_id order by r.rank, r.season_no limit 1
  ),
  titles as (
    select count(*) as n, (array_agg(s.season_no order by s.season_no desc))[1] as last_no,
           (array_agg(s.vehicle_class order by s.season_no desc))[1] as last_class
    from ta_seasons s, d where s.champion_driver_id = d.driver_id and s.finalized_at is not null
  ),
  dotm as (
    select count(*) as n, max(m.month) as last_month from driver_of_month m, d where m.driver_id = d.driver_id
  ),
  holder as (
    select l.driver_id from public_leaderboard_laps l
    where l.track_id = 'gellhorn-international-raceway' and l.video_verified and l.body_parts is distinct from 'removed'
    order by l.lap_time_ms, l.submitted_at limit 1
  )
  select case when not exists (select 1 from d) then jsonb_build_object('registered', false,
           'trophies_total', (select count(*) from trophy_catalog))
  else jsonb_build_object(
    'registered', true,
    'registered_at', (select created_at from d),
    'display_name', (select display_name from d),
    'badges_on', coalesce((select enabled from site_flags where key = 'driver_badge'), false),
    'badge', (select jsonb_build_object('n', b.n, 'tier', b.tier, 'ahead_pct', b.ahead_pct)
              from public_driver_badges b, d where b.driver_id = d.driver_id),
    'best', (select to_jsonb(best) from best),
    'car_records', (select count(*) from public_leaderboard_ranks r, d
                    where r.driver_id = d.driver_id and r.track_id = 'gellhorn-international-raceway'
                      and r.scope = 'vehicle' and r.rank = 1),
    'verified_laps', (select count(*) from public_leaderboard_laps l, d where l.driver_id = d.driver_id and l.video_verified),
    'best_season', (select to_jsonb(season) from season),
    'trophies', (select count(*) from driver_trophies t, d where t.driver_id = d.driver_id),
    'trophies_total', (select count(*) from trophy_catalog),
    'garage', (select count(*) from owned_vehicles o, d where o.driver_id = d.driver_id),
    'crew', (select to_jsonb(crew) from crew),
    'icon', exists (select 1 from public_icons i, d where i.driver_id = d.driver_id),
    'stamps', jsonb_build_object(
      'record', (select case when exists (select 1 from trophy_progress(d.driver_id) p
                                          where p.trophy_key = 'king_of_gellhorn' and p.achieved_at is not null)
                        then jsonb_build_object('current', exists (select 1 from holder h where h.driver_id = d.driver_id)) end from d),
      'season', (select case when n > 0 then jsonb_build_object('no', last_no, 'class', last_class, 'times', n) end from titles),
      'dotm', (select case when n > 0 then jsonb_build_object('month', last_month, 'times', n) end from dotm),
      'launch_week', (select created_at < timestamptz '2026-11-27 05:00+00' from d)
    )
  ) end;
$$;
revoke all on function public.racing_license_data(text) from public, anon, authenticated;
grant execute on function public.racing_license_data(text) to service_role;

-- Monthly post: 1st of every month, same time as the weekly records recap (17:07 UTC).
select cron.schedule('discord-driver-of-month', '7 17 1 * *', $cron$
  select net.http_post(
    url := 'https://pprzkexqltudeuqjnsqa.supabase.co/functions/v1/discord-dispatch',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-job-token', (select token from private.job_tokens where name = 'discord-dispatch')),
    body := '{"monthly": "driver"}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);
