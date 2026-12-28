-- Video checked, not enough for "Video verified", but the screenshot counts (Fausto 28.12.2026).
-- The lap is accepted with its screenshot, leaves "Videos to check" and the driver sees why in My laps.
-- A new video from the driver puts the lap back into "Videos to check".

alter table public.runs add column video_checked_at timestamptz, add column video_note text;
comment on column public.runs.video_checked_at is 'A moderator checked the video: not enough for Video verified, lap counts with its screenshot (mod_video_not_enough). Cleared when the driver adds a new video.';
comment on column public.runs.video_note is 'Reason for video_checked_at, shown to the driver in My laps.';

create function public.mod_video_not_enough(p_run uuid, p_note text default null) returns void
language plpgsql security definer set search_path to 'public' as $$
declare r public.runs; v_note text := nullif(left(btrim(coalesce(p_note, '')), 1000), ''); v_pub text;
begin
  if not public.is_moderator() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into r from public.runs where run_id = p_run for update;
  if not found then raise exception 'Lap not found.' using errcode = 'P0001'; end if;
  if r.review_status not in ('submitted', 'under_review', 'accepted') or r.verification_tier <> 'video_submitted' then
    raise exception 'Only open or accepted laps with an unverified video.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.evidence where run_id = p_run and type = 'screenshot' and retention_state = 'active') then
    raise exception 'This lap has no screenshot. Without one the video has to be enough.' using errcode = 'P0001';
  end if;
  -- DEC-0295: Gellhorn laps under 2:53.000 need a video
  if r.track_id = 'gellhorn-international-raceway' and r.lap_time_ms < 173000 then
    raise exception 'Laps under 2:53.000 need a full video. A screenshot is not enough.' using errcode = 'P0001';
  end if;
  v_pub := case when r.publication_status = 'hidden' and r.display_name_consent then 'provisional' else r.publication_status end;
  update public.runs set review_status = 'accepted', publication_status = v_pub,
         video_checked_at = now(), video_note = v_note, status_changed_at = now() -- status_changed_at: "new" badge in My laps
   where run_id = p_run;
  insert into public.moderation_log (run_id, moderator_driver_id, action, previous_value, new_value, reason)
    values (p_run, public.current_driver_id(), 'video_not_enough',
            jsonb_build_object('review_status', r.review_status, 'publication_status', r.publication_status),
            jsonb_build_object('review_status', 'accepted', 'publication_status', v_pub), v_note);
end $$;
revoke all on function public.mod_video_not_enough(uuid, text) from public, anon;
grant execute on function public.mod_video_not_enough(uuid, text) to authenticated;

create function public.evidence_new_video_recheck() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  update public.runs set video_checked_at = null, video_note = null
   where run_id = new.run_id and video_checked_at is not null;
  return null;
end $$;
revoke all on function public.evidence_new_video_recheck() from public, anon, authenticated;
create trigger evidence_new_video_recheck after insert on public.evidence
  for each row when (new.type = 'video_link') execute function public.evidence_new_video_recheck();

-- Moderator overview: only count videos nobody has checked yet
do $$
declare
  d text := pg_get_functiondef('public.mod_overview()'::regprocedure);
  a text := $q$where review_status = 'accepted' and verification_tier = 'video_submitted')$q$;
begin
  if (length(d) - length(replace(d, a, ''))) <> length(a) then raise exception 'mod_overview: line not found exactly once'; end if;
  execute replace(d, a, $q$where review_status = 'accepted' and verification_tier = 'video_submitted' and video_checked_at is null)$q$);
end $$;
