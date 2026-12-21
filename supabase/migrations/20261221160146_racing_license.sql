-- Racing License (RS-0159, Fausto 21.12.2026): welcome card for new Discord members + /license.
-- One row per member of the official Discord server, written only by the edge function racing-license
-- (service role). Stores the Discord user id, the licence number and three dates, nothing else
-- (data minimisation, Fausto 21.12.2026: no separate join date, issued_at is the join date).
--   license_no  = member number on the server: existing members numbered by Discord join order (1..N),
--                 every new member gets the next number, assigned once and never reused.
--   issued_at   = date on the "Issued" stamp = Discord join date (for /license before the first poll: that day).
--   welcomed_at = welcome card posted (null for members who were already there at launch).
--   left_at     = left the server; the number stays reserved, the row is kept so a re-join keeps it.
create table public.discord_licenses (
  discord_user_id text primary key check (discord_user_id ~ '^\d{15,25}$'),
  license_no      integer not null unique check (license_no > 0),
  issued_at       timestamptz not null default now(),
  welcomed_at     timestamptz,
  left_at         timestamptz,
  created_at      timestamptz not null default now()
);
alter table public.discord_licenses enable row level security;
-- no policies: not readable or writable through the API, only by the service role
revoke all on public.discord_licenses from anon, authenticated;

-- Everything the card shows for one Discord user, in one call. Only public data (the same the website shows).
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
    'icon', exists (select 1 from public_icons i, d where i.driver_id = d.driver_id)
  ) end;
$$;
revoke all on function public.racing_license_data(text) from public, anon, authenticated;
grant execute on function public.racing_license_data(text) to service_role;

-- Job token for the cron job "racing-license" (created later, same scheme as the other jobs).
insert into private.job_tokens (name, token)
values ('racing-license', encode(extensions.gen_random_bytes(32), 'hex'))
on conflict (name) do nothing;

-- Channel for the welcome cards (#✌️welcome on the official server, Fausto 21.12.2026).
-- Change later: update public.discord_bot_state set value = '<channel id>' where key = 'license_channel';
insert into public.discord_bot_state (key, value, updated_at)
values ('license_channel', '1584596692173586552', now())
on conflict (key) do update set value = excluded.value, updated_at = now();
