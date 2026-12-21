create table public.map_marker_reports (
  report_id uuid primary key default gen_random_uuid(),
  marker_id uuid not null references public.map_markers(id) on delete cascade,
  reporter_driver_id uuid not null references public.drivers(driver_id) on delete cascade,
  reason text not null check (reason in ('wrong_position','not_there','wrong_info','other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open','fixed','rejected')),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references public.drivers(driver_id),
  moderator_note text
);
comment on table public.map_marker_reports is 'Leonida Map: "position is wrong" reports from signed-in drivers (Fausto 18.12.2026). Same rules as run_reports: own reports only, max 5 open per driver, moderators handle them.';
create index map_marker_reports_open_idx on public.map_marker_reports (status, created_at desc);
alter table public.map_marker_reports enable row level security;
create policy map_marker_reports_insert on public.map_marker_reports for insert to authenticated
  with check (reporter_driver_id = current_driver_id() and status = 'open' and handled_at is null and handled_by is null and moderator_note is null
    and (select count(*) from public.map_marker_reports r where r.reporter_driver_id = current_driver_id() and r.status = 'open') < 5);
create policy map_marker_reports_select on public.map_marker_reports for select to authenticated using (reporter_driver_id = current_driver_id() or is_moderator());
create policy map_marker_reports_moderate on public.map_marker_reports for update to authenticated using (is_moderator()) with check (is_moderator());
create policy map_marker_reports_delete on public.map_marker_reports for delete to authenticated using ((reporter_driver_id = current_driver_id() and status = 'open') or is_moderator());
grant select, insert, update, delete on public.map_marker_reports to authenticated;