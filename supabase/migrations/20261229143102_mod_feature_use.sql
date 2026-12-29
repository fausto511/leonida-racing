-- Moderator overview: garage and Lap Analyzer use (Fausto 29.12.2026, DEC-0310).
-- Lap Analyzer counter: anonymous daily totals only. No account, IP, video, lap time or time of day is stored.
-- Written by the website through log_lap_analyzer(); runs of logged-in moderators (own tests) are not counted.
create table public.lap_analyzer_daily (
  day date primary key,
  started int not null default 0,
  finished int not null default 0,
  low_res int not null default 0,
  bad_format int not null default 0,
  unreadable int not null default 0
);
alter table public.lap_analyzer_daily enable row level security;
revoke all on public.lap_analyzer_daily from public, anon, authenticated;

create or replace function public.log_lap_analyzer(p_event text) returns void
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Europe/Berlin')::date;
begin
  if p_event is null or p_event not in ('started', 'finished', 'low_res', 'bad_format', 'unreadable') then return; end if;
  if public.is_moderator() then return; end if;
  insert into public.lap_analyzer_daily (day) values (d) on conflict (day) do nothing;
  -- cap against junk: at most 2,000 per day and event
  update public.lap_analyzer_daily set
    started = least(started + (p_event = 'started')::int, 2000),
    finished = least(finished + (p_event = 'finished')::int, 2000),
    low_res = least(low_res + (p_event = 'low_res')::int, 2000),
    bad_format = least(bad_format + (p_event = 'bad_format')::int, 2000),
    unreadable = least(unreadable + (p_event = 'unreadable')::int, 2000)
  where day = d;
end $$;
revoke all on function public.log_lap_analyzer(text) from public;
grant execute on function public.log_lap_analyzer(text) to anon, authenticated;

-- Totals for the moderator overview. Own function, because mod_overview() runs on every moderator page.
create or replace function public.mod_feature_use() returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare
  v_today date := (now() at time zone 'Europe/Berlin')::date;
  v_week date := date_trunc('week', now() at time zone 'Europe/Berlin')::date;
  r jsonb;
begin
  if not public.is_moderator() then
    raise exception 'not_moderator' using errcode = '42501';
  end if;
  with o as (
    select driver_id, count(*) n, count(garage_id) placed,
      count(distinct (created_at at time zone 'Europe/Berlin')::date) days, max(created_at) last_at
    from owned_vehicles group by driver_id),
  w as (select (v_week - 7 * g)::date wk from generate_series(0, 7) g),
  l as (select * from lap_analyzer_daily where day > v_today - 30)
  select jsonb_build_object(
    'garage', jsonb_build_object(
      'accounts', (select count(*) from auth.users),
      'drivers', (select count(*) from o),
      'active_7', (select count(*) from o where last_at > now() - interval '7 days'),
      'came_back', (select count(*) from o where days > 1),
      'cars', (select coalesce(sum(n), 0) from o),
      'median', (select coalesce(percentile_disc(0.5) within group (order by n), 0) from o),
      'picked', (select count(distinct driver_id) from driver_garages),
      'sorted', (select count(*) from o where placed > 0),
      'weeks', (select jsonb_agg(jsonb_build_object('day', w.wk, 'n',
          (select count(distinct v.driver_id) from owned_vehicles v
           where (v.created_at at time zone 'Europe/Berlin')::date between w.wk and w.wk + 6)) order by w.wk) from w)
    ),
    'analyzer', jsonb_build_object(
      'since', (select min(day) from lap_analyzer_daily),
      'started', (select coalesce(sum(started), 0) from l),
      'finished', (select coalesce(sum(finished), 0) from l),
      'low_res', (select coalesce(sum(low_res), 0) from l),
      'bad_format', (select coalesce(sum(bad_format), 0) from l),
      'unreadable', (select coalesce(sum(unreadable), 0) from l),
      'weeks', (select jsonb_agg(jsonb_build_object('day', w.wk, 'n',
          (select coalesce(sum(a.finished), 0) from lap_analyzer_daily a where a.day between w.wk and w.wk + 6)) order by w.wk) from w)
    )) into r;
  return r;
end $$;
revoke all on function public.mod_feature_use() from public, anon;
grant execute on function public.mod_feature_use() to authenticated;
