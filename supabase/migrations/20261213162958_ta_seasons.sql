-- RS-0118 · Time Attack seasons (DEC-0227 + Nachtrag 13.12.2026, Fausto)
--
-- One class per season, 14 days, Thursday 00:00 US Eastern, Gellhorn, PS5 only.
-- Class cycle: Sports -> Muscle -> Coupes -> Sedans -> SUVs -> Pickups -> Vans -> Super, then again.
-- Season 1 (Sports) is started by hand (Fausto 13.12.2026: "when I say so"): select public.ta_seasons_begin();
-- It ends Thu 31.12.2026 00:00 US Eastern; every later season starts on its own.
-- Early result (Fausto 13.12.2026): select public.ta_season_finish_review(<no>); once a season has ended and all
-- videos are checked, freezes it at once instead of waiting the 3 days.
-- Counts: laps submitted inside the season, class of the (base) car matches, video-verified
-- (verification_tier = 'verified', accepted, published), verified at the latest 3 days after the end, and checked
-- with all body parts on (body_parts = 'intact', Fausto 13.12.2026: removing parts is not allowed in seasons;
-- nitrous and track limits are). A lap not yet marked does not count until a moderator marks it.
-- Season leaderboard: best lap per driver; same time -> earlier submission first.
-- 3 days after the end the result is frozen (ta_season_results) and the champion stored;
-- fewer than 3 drivers -> no champion. Start and end are posted by the Discord bot to every
-- feed with source 'gellhorn' (outbox kinds season_start / season_end). Runs every 10 minutes (pg_cron).

-- 1) When did a lap become video-verified? (rule "approved by 3 days after the end")
alter table public.runs add column if not exists verified_at timestamptz;

update public.runs r
   set verified_at = coalesce(
         (select min(l.created_at) from public.moderation_log l where l.run_id = r.run_id and l.action = 'verify'),
         r.status_changed_at, r.updated_at)
 where r.verification_tier = 'verified' and r.verified_at is null;

create or replace function public.runs_set_verified_at()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.verification_tier = 'verified' then
    if tg_op = 'INSERT' or old.verification_tier is distinct from 'verified' then
      new.verified_at := now();
    end if;
  else
    new.verified_at := null;
  end if;
  return new;
end $$;

drop trigger if exists runs_set_verified_at on public.runs;
create trigger runs_set_verified_at
  before insert or update of verification_tier on public.runs
  for each row execute function public.runs_set_verified_at();

-- 2) Calendar
create or replace function public.ta_season_class(p_no integer)
returns text language sql immutable as $$
  select (array['Sports','Muscle','Coupes','Sedans','SUVs','Pickups','Vans','Super'])[((p_no - 1) % 8) + 1]
$$;

-- Start of season p_no (p_no >= 2): Thursday 00:00 US Eastern, every 14 days from 31.12.2026 (DST-safe).
-- Season 1 has its own start (stored in its row).
create or replace function public.ta_season_start(p_no integer)
returns timestamptz language sql stable as $$
  select ((date '2026-12-31' + (p_no - 2) * 14)::timestamp at time zone 'America/New_York')
$$;

create table if not exists public.ta_seasons (
  season_no           integer primary key check (season_no >= 1),
  track_id            text not null references public.tracks(track_id),
  platform            text not null default 'ps5',
  vehicle_class       text not null,
  starts_at           timestamptz not null,
  ends_at             timestamptz not null,
  results_at          timestamptz not null,           -- ends_at + 3 days: freeze + champion
  start_queued_at     timestamptz,                    -- Discord start post queued
  finalized_at        timestamptz,
  participants        integer,
  champion_run_id     uuid references public.runs(run_id) on delete set null,
  champion_driver_id  uuid references public.drivers(driver_id) on delete set null,
  champion_lap_ms     integer,
  champion_vehicle_id text,                           -- base model (as on the leaderboard)
  champion_variant_id text,                           -- standout driven, if any
  created_at          timestamptz not null default now(),
  check (ends_at > starts_at),
  check (results_at >= ends_at)
);

-- Frozen final standings (written once, 3 days after the end)
create table if not exists public.ta_season_results (
  season_no    integer not null references public.ta_seasons(season_no) on delete cascade,
  rank         integer not null,
  run_id       uuid references public.runs(run_id) on delete set null,
  driver_id    uuid references public.drivers(driver_id) on delete set null,
  lap_time_ms  integer not null,
  submitted_at timestamptz not null,
  vehicle_id   text not null,
  variant_id   text,
  primary key (season_no, rank)
);

alter table public.ta_seasons enable row level security;
alter table public.ta_season_results enable row level security;
revoke all on public.ta_seasons, public.ta_season_results from anon, authenticated;

-- 3) Laps that count for a season (internal; not granted)
create or replace view public.ta_season_laps as
select s.season_no, r.run_id, r.driver_id, r.lap_time_ms, r.submitted_at, r.verified_at,
       coalesce(bv.vehicle_id, sv.vehicle_id) as vehicle_id,
       case when bv.vehicle_id is not null then sv.vehicle_id end as variant_id
  from public.ta_seasons s
  join public.runs r on r.track_id = s.track_id and r.platform = s.platform
                    and r.submitted_at >= s.starts_at and r.submitted_at < s.ends_at
  join public.vehicles sv on sv.vehicle_id = r.vehicle_id
  left join public.vehicles bv on bv.vehicle_id = sv.base_vehicle_id
 where r.verification_tier = 'verified'
   and r.review_status = 'accepted'
   and r.publication_status in ('provisional', 'official')
   and r.verified_at <= s.results_at
   and r.body_parts = 'intact'                      -- no removed parts in seasons (Fausto 13.12.2026)
   and s.vehicle_class = any (coalesce(bv.classes, sv.classes));
revoke all on public.ta_season_laps from anon, authenticated;

-- Best lap per driver, ranked (same time -> earlier submission first)
create or replace view public.ta_season_ranked as
with best as (
  select distinct on (l.season_no, l.driver_id) l.*
    from public.ta_season_laps l
   order by l.season_no, l.driver_id, l.lap_time_ms, l.submitted_at, l.run_id
)
select b.season_no,
       row_number() over (partition by b.season_no order by b.lap_time_ms, b.submitted_at, b.run_id)::integer as rank,
       b.run_id, b.driver_id, b.lap_time_ms, b.submitted_at, b.vehicle_id, b.variant_id
  from best b;
revoke all on public.ta_season_ranked from anon, authenticated;

-- 4) Public views (website)
-- Leaderboard: live while a season is open or in its 3-day review, frozen after that.
create or replace view public.public_ta_season_board as
with rows_ as (
  select k.season_no, k.rank, k.run_id, k.driver_id, k.lap_time_ms, k.submitted_at, k.vehicle_id, k.variant_id
    from public.ta_season_ranked k
    join public.ta_seasons s on s.season_no = k.season_no
   where s.finalized_at is null and s.starts_at <= now()
  union all
  select x.season_no, x.rank, x.run_id, x.driver_id, x.lap_time_ms, x.submitted_at, x.vehicle_id, x.variant_id
    from public.ta_season_results x
)
select b.season_no, b.rank,
       case when d.driver_id is null or d.deleted_at is not null then 'Deleted driver' else d.display_name end as driver,
       b.driver_id, b.vehicle_id, v.make, v.model, v.manufacturer_logo_slug,
       b.variant_id, sv.model as variant_name, b.lap_time_ms, b.submitted_at,
       ru.nitro_used, ru.track_limits, ru.body_parts,   -- lap marks, same as the Gellhorn leaderboard
       (select ev.storage_reference from public.evidence ev
         where ev.run_id = b.run_id and ev.type = 'video_link' and ev.visibility = 'public' and ev.retention_state = 'active'
         order by ev.submitted_at desc limit 1) as video_url
  from rows_ b
  left join public.runs ru on ru.run_id = b.run_id
  left join public.drivers d on d.driver_id = b.driver_id
  join public.vehicles v on v.vehicle_id = b.vehicle_id
  left join public.vehicles sv on sv.vehicle_id = b.variant_id;

-- Seasons (current, next, past) incl. champion for the Hall of Champions
create or replace view public.public_ta_seasons as
select s.season_no, s.track_id, t.name as track_name, s.platform, s.vehicle_class,
       s.starts_at, s.ends_at, s.results_at, s.finalized_at,
       case when now() < s.starts_at then 'upcoming'
            when now() < s.ends_at then 'live'
            when s.finalized_at is null then 'review'
            else 'final' end as state,
       coalesce(s.participants, (select count(*) from public.ta_season_ranked k where k.season_no = s.season_no))::integer as participants,
       case when s.champion_driver_id is not null then
         (select case when d.deleted_at is not null then 'Deleted driver' else d.display_name end
            from public.drivers d where d.driver_id = s.champion_driver_id)
         when s.champion_lap_ms is not null then 'Deleted driver' end as champion,
       s.champion_driver_id, s.champion_lap_ms, s.champion_vehicle_id,
       v.make as champion_make, v.model as champion_model, v.manufacturer_logo_slug as champion_logo,
       s.champion_variant_id, sv.model as champion_variant_name,
       (select ev.storage_reference from public.evidence ev
         where ev.run_id = s.champion_run_id and ev.type = 'video_link' and ev.visibility = 'public' and ev.retention_state = 'active'
         order by ev.submitted_at desc limit 1) as champion_video_url
  from public.ta_seasons s
  join public.tracks t on t.track_id = s.track_id
  left join public.vehicles v on v.vehicle_id = s.champion_vehicle_id
  left join public.vehicles sv on sv.vehicle_id = s.champion_variant_id;

grant select on public.public_ta_season_board, public.public_ta_seasons to anon, authenticated;

-- 5) Hint after submitting: does this car count for the running season?
create or replace function public.ta_season_for_vehicle(p_vehicle_id text)
returns table (season_no integer, vehicle_class text, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.season_no, s.vehicle_class, s.ends_at
    from public.ta_seasons s
    join public.vehicles sv on sv.vehicle_id = p_vehicle_id
    left join public.vehicles bv on bv.vehicle_id = sv.base_vehicle_id
   where s.starts_at <= now() and now() < s.ends_at
     and s.vehicle_class = any (coalesce(bv.classes, sv.classes))
$$;
revoke all on function public.ta_season_for_vehicle(text) from public;
grant execute on function public.ta_season_for_vehicle(text) to anon, authenticated;

-- 6) Discord: outbox kinds season_start / season_end (feed source 'gellhorn')
alter table public.discord_outbox add column if not exists season_no integer;
alter table public.discord_outbox drop constraint if exists discord_outbox_kind_check;
alter table public.discord_outbox add constraint discord_outbox_kind_check
  check (kind = any (array['event','backfill','vehicle','record','record_sync','values','season_start','season_end']));
alter table public.discord_outbox drop constraint if exists discord_outbox_season_check;
alter table public.discord_outbox add constraint discord_outbox_season_check
  check ((kind = any (array['season_start','season_end'])) = (season_no is not null));

create or replace function public.discord_claim_seasons()
returns setof public.discord_outbox language sql security definer set search_path = public as $$
  update public.discord_outbox o set processed_at = now(), attempts = o.attempts + 1
   where o.id in (select id from public.discord_outbox
                   where processed_at is null and not_before <= now() and kind in ('season_start','season_end')
                   order by id limit 10 for update skip locked)
  returning o.*;
$$;
revoke all on function public.discord_claim_seasons() from public, anon, authenticated;

-- 7) The job: keep the calendar filled, queue start posts, freeze results + champion.
create or replace function public.ta_seasons_sync()
returns void language plpgsql security definer set search_path = public as $$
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
end $$;
revoke all on function public.ta_seasons_sync() from public, anon, authenticated;

-- 8) Start Season 1 (by hand, once). Ends Thu 31.12.2026 00:00 US Eastern = the Thursday after the start + 14 days,
--    so it must start before Thu 17.12.2026 00:00 US Eastern.
create or replace function public.ta_seasons_begin()
returns text language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.ta_seasons) then return 'already started'; end if;
  if now() >= public.ta_season_start(2) - interval '14 days' then
    raise exception 'Season 1 must start before Thu 17.12.2026 00:00 US Eastern';
  end if;
  insert into public.ta_seasons (season_no, track_id, platform, vehicle_class, starts_at, ends_at, results_at)
  values (1, 'gellhorn-international-raceway', 'ps5', 'Sports', now(),
          public.ta_season_start(2), public.ta_season_start(2) + interval '3 days');
  perform public.ta_seasons_sync();
  return 'Season 1 started';
end $$;
revoke all on function public.ta_seasons_begin() from public, anon, authenticated;

-- 9) Early result: all videos of an ended season checked -> freeze it now instead of after 3 days.
create or replace function public.ta_season_finish_review(p_season_no integer)
returns text language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select * into s from public.ta_seasons where season_no = p_season_no for update;
  if not found then return 'no such season'; end if;
  if s.finalized_at is not null then return 'already final'; end if;
  if now() < s.ends_at then return 'season still running'; end if;
  update public.ta_seasons set results_at = now() where season_no = p_season_no;
  perform public.ta_seasons_sync();
  return 'final';
end $$;
revoke all on function public.ta_season_finish_review(integer) from public, anon, authenticated;

select cron.schedule('ta-seasons', '*/10 * * * *', $$select public.ta_seasons_sync();$$);
