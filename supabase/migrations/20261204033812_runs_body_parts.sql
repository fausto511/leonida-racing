-- Fausto 04.12.2026: drivers remove bumpers/doors to make cars faster. Moderators mark it per lap
-- (like track_limits): 'intact' = all parts on, 'removed' = parts removed, null = not checked. Not asked at submission.
alter table public.runs add column if not exists body_parts text;
alter table public.runs drop constraint if exists runs_body_parts_check;
alter table public.runs add constraint runs_body_parts_check check (body_parts is null or body_parts in ('intact','removed'));
comment on column public.runs.body_parts is 'Moderator check from the video: intact | removed (bumpers, doors etc. taken off) | null = not checked';

create or replace view public.public_leaderboard_laps as
 SELECT r.run_id, r.track_id,
    CASE WHEN d.deleted_at IS NOT NULL THEN 'Deleted driver'::text ELSE d.display_name END AS driver,
    COALESCE(bv.vehicle_id, sv.vehicle_id) AS vehicle_id,
    COALESCE(bv.make, sv.make) AS make,
    COALESCE(bv.model, sv.model) AS model,
    COALESCE(bv.manufacturer_logo_slug, sv.manufacturer_logo_slug) AS manufacturer_logo_slug,
    r.platform, r.lap_time_ms, r.verification_tier,
    (r.verification_tier = 'verified'::text) AS video_verified,
    ( SELECT ev.storage_reference FROM evidence ev
          WHERE ev.run_id = r.run_id AND ev.type = 'video_link'::text AND ev.visibility = 'public'::text AND ev.retention_state = 'active'::text
          ORDER BY ev.submitted_at DESC LIMIT 1) AS video_url,
    ( SELECT count(*) FROM runs r2
          WHERE r2.driver_id = r.driver_id AND r2.track_id = r.track_id AND r2.publication_status = ANY (ARRAY['provisional'::text, 'official'::text])) AS track_entries,
    r.nitro_used, r.track_limits, r.submitted_at, r.driver_id,
    CASE WHEN bv.vehicle_id IS NOT NULL THEN sv.vehicle_id ELSE NULL::text END AS variant_id,
    CASE WHEN bv.vehicle_id IS NOT NULL THEN sv.model ELSE NULL::text END AS variant_name,
    r.body_parts
   FROM runs r
     JOIN drivers d ON d.driver_id = r.driver_id
     JOIN vehicles sv ON sv.vehicle_id = r.vehicle_id
     LEFT JOIN vehicles bv ON bv.vehicle_id = sv.base_vehicle_id
  WHERE r.publication_status = ANY (ARRAY['provisional'::text, 'official'::text]);