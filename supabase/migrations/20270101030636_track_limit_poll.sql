-- Poll round 2: track limits at Sunset Bend (Fausto 01.01.2027, follows DEC-0294 / DEC-0307).
-- Round 1 (gellhorn-record) is closed here, its votes stay. Round 2 has no end date (Fausto): it runs until at least 100 votes are in, then close it by hand:
--   update public.polls set closed_at = now() where poll_id = 'sunset-bend-track-limits';
insert into public.polls (poll_id) values ('sunset-bend-track-limits');
update public.polls set closed_at = now() where poll_id = 'gellhorn-record' and closed_at is null;

create table public.track_limit_poll_votes (
  driver_id uuid primary key references public.drivers(driver_id) on delete cascade,
  answer text not null check (answer in ('show','hide')),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);
comment on table public.track_limit_poll_votes is 'Poll round 2 on /time-attack/poll/ (Fausto 01.01.2027): show or hide laps with a track-limit violation by default. Hidden only from 60% "hide" on. One vote per driver; drivers see only their own vote, moderators see all. Only totals are published.';
alter table public.track_limit_poll_votes enable row level security;
revoke all on public.track_limit_poll_votes from anon, authenticated;

create function public.track_limit_poll_open() returns boolean
  language sql stable security definer set search_path to 'public'
  as $$ select exists (select 1 from public.polls where poll_id = 'sunset-bend-track-limits' and (closed_at is null or closed_at > now())) $$;
create function public.track_limit_poll_status() returns table (votes integer, is_open boolean)
  language sql stable security definer set search_path to 'public'
  as $$ select (select count(*)::integer from public.track_limit_poll_votes), public.track_limit_poll_open() $$;
revoke all on function public.track_limit_poll_open() from public;
revoke all on function public.track_limit_poll_status() from public;
grant execute on function public.track_limit_poll_open() to authenticated;
grant execute on function public.track_limit_poll_status() to anon, authenticated;

create policy track_limit_poll_votes_insert on public.track_limit_poll_votes for insert to authenticated
  with check (driver_id = current_driver_id() and track_limit_poll_open());
create policy track_limit_poll_votes_update on public.track_limit_poll_votes for update to authenticated
  using (driver_id = current_driver_id() and track_limit_poll_open()) with check (driver_id = current_driver_id() and track_limit_poll_open());
create policy track_limit_poll_votes_select on public.track_limit_poll_votes for select to authenticated
  using (driver_id = current_driver_id() or is_moderator());
grant select, insert, update on public.track_limit_poll_votes to authenticated;

-- Account deletion also removes the new vote (same function as 20261228200113, one line added).
create or replace function public.drivers_delete_personal_rows()
 returns trigger
 language plpgsql
 set search_path to 'public'
as $function$
begin
  delete from public.record_poll_votes      where driver_id = new.driver_id;
  delete from public.track_limit_poll_votes where driver_id = new.driver_id;
  delete from public.map_marker_reports     where reporter_driver_id = new.driver_id;
  delete from public.driver_garages         where driver_id = new.driver_id;
  delete from public.track_ratings          where driver_id = new.driver_id;
  delete from public.saved_tracks           where driver_id = new.driver_id;
  delete from public.hub_series_entries     where driver_id = new.driver_id;
  delete from public.event_hosts            where driver_id = new.driver_id;
  delete from public.crew_invite_declines   where driver_id = new.driver_id;
  delete from public.crew_auto_invites      where driver_id = new.driver_id;
  delete from public.driver_notice_seen     where driver_id = new.driver_id;
  return null;
end $function$;
