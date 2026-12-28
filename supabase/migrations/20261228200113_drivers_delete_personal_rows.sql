-- Account deletion also removes poll votes, map reports, garages and other personal rows (Codex LEGAL26-F01, Fausto 28.12.2026).
-- The driver row is kept as "Deleted driver", so the ON DELETE CASCADE foreign keys never fire.
create or replace function public.drivers_delete_personal_rows()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
  delete from public.record_poll_votes    where driver_id = new.driver_id;
  delete from public.map_marker_reports   where reporter_driver_id = new.driver_id;
  delete from public.driver_garages       where driver_id = new.driver_id;
  delete from public.track_ratings        where driver_id = new.driver_id;
  delete from public.saved_tracks         where driver_id = new.driver_id;
  delete from public.hub_series_entries   where driver_id = new.driver_id;
  delete from public.event_hosts          where driver_id = new.driver_id;
  delete from public.crew_invite_declines where driver_id = new.driver_id;
  delete from public.crew_auto_invites    where driver_id = new.driver_id;
  delete from public.driver_notice_seen   where driver_id = new.driver_id;
  return null;
end $$;

revoke all on function public.drivers_delete_personal_rows() from public, anon, authenticated;

create trigger drivers_delete_personal_rows
  after update of deleted_at on public.drivers
  for each row
  when (old.deleted_at is null and new.deleted_at is not null)
  execute function public.drivers_delete_personal_rows();

delete from public.driver_notice_seen n
 using public.drivers d
 where d.driver_id = n.driver_id and d.deleted_at is not null;
