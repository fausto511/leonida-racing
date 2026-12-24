-- Moderator block for lap submissions (Fausto 23./24.12.2026, spam protection).
-- One timestamp on the driver: set = no new laps, no screenshot uploads. It belongs to the website account
-- and is cleared when the account is deleted (Fausto: no Discord ID is kept for this).
-- Drivers can read their own row but have no update right on this column.

alter table public.drivers add column submit_blocked_at timestamptz;
comment on column public.drivers.submit_blocked_at is 'Set by a moderator (mod_set_submit_block): driver cannot submit laps or upload screenshots. Cleared on account deletion.';

create or replace function public.drivers_clear_psn_on_delete()
returns trigger language plpgsql set search_path to 'public' as $function$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    new.psn_name := null; new.xbox_gamertag := null; new.submit_blocked_at := null;
  end if;
  return new;
end $function$;

-- Used by the edge function submit-lap (service role).
create function public.submit_blocked(p_driver uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.drivers where driver_id = p_driver and submit_blocked_at is not null)
$$;
revoke all on function public.submit_blocked(uuid) from public, anon, authenticated;
grant execute on function public.submit_blocked(uuid) to service_role;

-- Same check for the signed-in driver: submit form and storage policy.
create function public.my_submit_blocked() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from public.drivers where auth_user_id = auth.uid() and submit_blocked_at is not null)
$$;
revoke all on function public.my_submit_blocked() from public, anon;
grant execute on function public.my_submit_blocked() to authenticated;

create function public.mod_set_submit_block(p_driver uuid, p_blocked boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.is_moderator() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_blocked and exists (select 1 from public.moderators where driver_id = p_driver) then
    raise exception 'Moderators cannot be blocked.' using errcode = 'P0001';
  end if;
  update public.drivers set submit_blocked_at = case when p_blocked then now() end
   where driver_id = p_driver and deleted_at is null;
  if not found then raise exception 'Driver not found.' using errcode = 'P0001'; end if;
  insert into public.moderation_log (moderator_driver_id, action, new_value)
    values (public.current_driver_id(), case when p_blocked then 'submit_block' else 'submit_unblock' end,
            jsonb_build_object('driver_id', p_driver));
end $$;
revoke all on function public.mod_set_submit_block(uuid, boolean) from public, anon;
grant execute on function public.mod_set_submit_block(uuid, boolean) to authenticated;

-- Blocked drivers cannot upload screenshots either.
alter policy lap_evidence_owner_insert on storage.objects
  with check (
    bucket_id = 'lap-evidence'
    and (storage.foldername(name))[1] = (auth.uid())::text
    and not (select public.my_submit_blocked())
  );
