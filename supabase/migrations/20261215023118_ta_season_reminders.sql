-- Time Attack seasons: two reminder posts with the standings (Fausto 15.12.2026, RS-0118).
-- 'season_mid'   = first 18:00 UTC at least 7 days after the start (normal season: Thursday one week in)
-- 'season_final' = last 18:00 UTC at least 24 h before the end (normal season: Tuesday before the end)
-- Season 1: 21.12.2026 and 29.12.2026, 18:00 UTC (19:00 German time, 13:00 US Eastern).

alter table public.ta_seasons
  add column if not exists mid_queued_at timestamptz,
  add column if not exists final_queued_at timestamptz;

create or replace function public.ta_season_mid_at(p_starts timestamptz)
 returns timestamptz language sql stable as $$
  select case when p_starts + interval '7 days' <= date_trunc('day', p_starts + interval '7 days', 'UTC') + interval '18 hours'
              then date_trunc('day', p_starts + interval '7 days', 'UTC') + interval '18 hours'
              else date_trunc('day', p_starts + interval '7 days', 'UTC') + interval '42 hours' end
$$;

create or replace function public.ta_season_final_at(p_ends timestamptz)
 returns timestamptz language sql stable as $$
  select case when date_trunc('day', p_ends - interval '24 hours', 'UTC') + interval '18 hours' <= p_ends - interval '24 hours'
              then date_trunc('day', p_ends - interval '24 hours', 'UTC') + interval '18 hours'
              else date_trunc('day', p_ends - interval '24 hours', 'UTC') - interval '6 hours' end
$$;

alter table public.discord_outbox drop constraint discord_outbox_kind_check;
alter table public.discord_outbox add constraint discord_outbox_kind_check
  check (kind = any (array['event','backfill','vehicle','record','record_sync','values',
                           'season_start','season_mid','season_final','season_end']));
alter table public.discord_outbox drop constraint discord_outbox_season_check;
alter table public.discord_outbox add constraint discord_outbox_season_check
  check ((kind = any (array['season_start','season_mid','season_final','season_end'])) = (season_no is not null));

create or replace function public.discord_claim_seasons()
 returns setof discord_outbox language sql security definer set search_path to 'public' as $$
  update public.discord_outbox o set processed_at = now(), attempts = o.attempts + 1
   where o.id in (select id from public.discord_outbox
                   where processed_at is null and not_before <= now()
                     and kind in ('season_start','season_mid','season_final','season_end')
                   order by id limit 10 for update skip locked)
  returning o.*;
$$;

create or replace function public.ta_seasons_sync()
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare
  last_ record;
  s record;
  n integer;
  c record;
begin
  -- calendar: always one season ahead (the next one is shown as "Next up")
  loop
    select season_no, starts_at into last_ from public.ta_seasons order by season_no desc limit 1;
    exit when not found or last_.starts_at > now();   -- nothing before Season 1 is started
    insert into public.ta_seasons (season_no, track_id, platform, vehicle_class, starts_at, ends_at, results_at)
    values (last_.season_no + 1, 'gellhorn-international-raceway', 'ps5', public.ta_season_class(last_.season_no + 1),
            public.ta_season_start(last_.season_no + 1), public.ta_season_start(last_.season_no + 2),
            public.ta_season_start(last_.season_no + 2) + interval '3 days');
  end loop;

  -- start posts (only while the season is still running)
  for s in select * from public.ta_seasons
            where start_queued_at is null and starts_at <= now() and now() < ends_at for update loop
    insert into public.discord_outbox (kind, season_no) values ('season_start', s.season_no);
    update public.ta_seasons set start_queued_at = now() where season_no = s.season_no;
  end loop;

  -- reminders with the standings (Fausto 15.12.2026): one week in, and the last 18:00 UTC >= 24 h before the end
  for s in select * from public.ta_seasons
            where mid_queued_at is null and now() >= public.ta_season_mid_at(starts_at)
              and now() < public.ta_season_final_at(ends_at) and now() < ends_at for update loop
    insert into public.discord_outbox (kind, season_no) values ('season_mid', s.season_no);
    update public.ta_seasons set mid_queued_at = now() where season_no = s.season_no;
  end loop;
  for s in select * from public.ta_seasons
            where final_queued_at is null and now() >= public.ta_season_final_at(ends_at) and now() < ends_at for update loop
    insert into public.discord_outbox (kind, season_no) values ('season_final', s.season_no);
    update public.ta_seasons set final_queued_at = now() where season_no = s.season_no;
  end loop;

  -- end: freeze standings, store the champion (min. 3 drivers), queue the end post
  for s in select * from public.ta_seasons
            where finalized_at is null and results_at <= now() order by season_no for update loop
    insert into public.ta_season_results (season_no, rank, run_id, driver_id, lap_time_ms, submitted_at, vehicle_id, variant_id)
    select season_no, rank, run_id, driver_id, lap_time_ms, submitted_at, vehicle_id, variant_id
      from public.ta_season_ranked where season_no = s.season_no;
    get diagnostics n = row_count;
    select * into c from public.ta_season_results where season_no = s.season_no and rank = 1;
    update public.ta_seasons
       set finalized_at = now(), participants = n,
           champion_run_id     = case when n >= 3 then c.run_id end,
           champion_driver_id  = case when n >= 3 then c.driver_id end,
           champion_lap_ms     = case when n >= 3 then c.lap_time_ms end,
           champion_vehicle_id = case when n >= 3 then c.vehicle_id end,
           champion_variant_id = case when n >= 3 then c.variant_id end
     where season_no = s.season_no;
    insert into public.discord_outbox (kind, season_no) values ('season_end', s.season_no);
  end loop;
end $function$;
