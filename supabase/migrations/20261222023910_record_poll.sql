-- Community poll: what should be allowed for an official Gellhorn record (Fausto 22.12.2026, DEC-0294).
-- One vote per driver, changeable while the poll is open. Close it by hand (goal: about 100 votes):
--   update public.polls set closed_at = now() where poll_id = 'gellhorn-record';
create table public.polls (
  poll_id text primary key,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
alter table public.polls enable row level security;
comment on table public.polls is 'Website polls: open/closed only. No direct access; read through functions.';
insert into public.polls (poll_id) values ('gellhorn-record');

create table public.record_poll_votes (
  driver_id uuid primary key references public.drivers(driver_id) on delete cascade,
  rec_nitrous text not null check (rec_nitrous in ('allowed','banned')),
  rec_cutting text not null check (rec_cutting in ('allowed','banned')),
  rec_missing_parts text not null check (rec_missing_parts in ('allowed','banned')),
  own_plan text not null check (own_plan in ('already_clean','new_laps','fewer','no_change','no_laps')),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);
comment on table public.record_poll_votes is 'Poll /time-attack/poll/ (Fausto 22.12.2026): one vote per driver; drivers see only their own vote, moderators see all. Only totals are published.';
alter table public.record_poll_votes enable row level security;

create function public.record_poll_open() returns boolean
  language sql stable security definer set search_path to 'public'
  as $$ select exists (select 1 from public.polls where poll_id = 'gellhorn-record' and closed_at is null) $$;
create function public.record_poll_status() returns table (votes integer, is_open boolean)
  language sql stable security definer set search_path to 'public'
  as $$ select (select count(*)::integer from public.record_poll_votes), public.record_poll_open() $$;
revoke all on function public.record_poll_open() from public;
revoke all on function public.record_poll_status() from public;
grant execute on function public.record_poll_open() to authenticated;
grant execute on function public.record_poll_status() to anon, authenticated;

create policy record_poll_votes_insert on public.record_poll_votes for insert to authenticated
  with check (driver_id = current_driver_id() and record_poll_open());
create policy record_poll_votes_update on public.record_poll_votes for update to authenticated
  using (driver_id = current_driver_id() and record_poll_open()) with check (driver_id = current_driver_id() and record_poll_open());
create policy record_poll_votes_select on public.record_poll_votes for select to authenticated
  using (driver_id = current_driver_id() or is_moderator());
grant select, insert, update on public.record_poll_votes to authenticated;
