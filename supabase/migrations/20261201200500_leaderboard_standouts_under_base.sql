-- Applied 01.12.2026 ~20:05 UTC via execute_sql (apply_migration confirmations do not reach Fausto); objects checked right after (row counts unchanged: 39/36/62/104). Timestamp = time applied, for ordering only (MIGRATIONS.md, Sonderfälle).
-- DEC-0256 / Fausto 01.12.2026: standouts count as their base model on the leaderboard.
-- A lap in a standout (vehicles.base_vehicle_id set) is listed under the base model: vehicle_id/make/model/logo
-- are the base model's, best lap per driver + base model + track. New columns at the end: variant_id / variant_name
-- (the standout that was driven, null for the base model) so the site can show "Progen Emerus · Purple Drank".
-- With no standouts in vehicles the views return exactly what they did before.

create or replace view public.public_leaderboard as
 select distinct on (r.driver_id, coalesce(bv.vehicle_id, sv.vehicle_id), r.track_id) r.run_id,
    r.track_id,
        case
            when d.deleted_at is not null then 'Deleted driver'::text
            else d.display_name
        end as driver,
    coalesce(bv.vehicle_id, sv.vehicle_id) as vehicle_id,
    coalesce(bv.make, sv.make) as make,
    coalesce(bv.model, sv.model) as model,
    coalesce(bv.manufacturer_logo_slug, sv.manufacturer_logo_slug) as manufacturer_logo_slug,
    r.platform,
    r.lap_time_ms,
    r.standard_version,
    r.publication_status,
    r.verification_tier,
        case
            when r.verification_tier = 'verified'::text then true
            else false
        end as video_verified,
    ( select ev.storage_reference
           from evidence ev
          where ev.run_id = r.run_id and ev.type = 'video_link'::text and ev.visibility = 'public'::text and ev.retention_state = 'active'::text
          order by ev.submitted_at desc
         limit 1) as video_url,
    ( select count(*) as count
           from runs r2
          where r2.driver_id = r.driver_id and r2.track_id = r.track_id and (r2.publication_status = any (array['provisional'::text, 'official'::text]))) as track_entries,
    r.submitted_at,
    r.driver_id,
    case when bv.vehicle_id is not null then sv.vehicle_id end as variant_id,
    case when bv.vehicle_id is not null then sv.model end as variant_name
   from runs r
     join drivers d on d.driver_id = r.driver_id
     join vehicles sv on sv.vehicle_id = r.vehicle_id
     left join vehicles bv on bv.vehicle_id = sv.base_vehicle_id
  where r.publication_status = any (array['provisional'::text, 'official'::text])
  order by r.driver_id, coalesce(bv.vehicle_id, sv.vehicle_id), r.track_id, r.lap_time_ms;

create or replace view public.public_leaderboard_verified as
 select distinct on (r.driver_id, coalesce(bv.vehicle_id, sv.vehicle_id), r.track_id) r.run_id,
    r.track_id,
        case
            when d.deleted_at is not null then 'Deleted driver'::text
            else d.display_name
        end as driver,
    coalesce(bv.vehicle_id, sv.vehicle_id) as vehicle_id,
    coalesce(bv.make, sv.make) as make,
    coalesce(bv.model, sv.model) as model,
    coalesce(bv.manufacturer_logo_slug, sv.manufacturer_logo_slug) as manufacturer_logo_slug,
    r.platform,
    r.lap_time_ms,
    r.standard_version,
    r.publication_status,
    r.verification_tier,
    true as video_verified,
    ( select ev.storage_reference
           from evidence ev
          where ev.run_id = r.run_id and ev.type = 'video_link'::text and ev.visibility = 'public'::text and ev.retention_state = 'active'::text
          order by ev.submitted_at desc
         limit 1) as video_url,
    ( select count(*) as count
           from runs r2
          where r2.driver_id = r.driver_id and r2.track_id = r.track_id and (r2.publication_status = any (array['provisional'::text, 'official'::text]))) as track_entries,
    r.submitted_at,
    r.driver_id,
    case when bv.vehicle_id is not null then sv.vehicle_id end as variant_id,
    case when bv.vehicle_id is not null then sv.model end as variant_name
   from runs r
     join drivers d on d.driver_id = r.driver_id
     join vehicles sv on sv.vehicle_id = r.vehicle_id
     left join vehicles bv on bv.vehicle_id = sv.base_vehicle_id
  where (r.publication_status = any (array['provisional'::text, 'official'::text])) and r.verification_tier = 'verified'::text
  order by r.driver_id, coalesce(bv.vehicle_id, sv.vehicle_id), r.track_id, r.lap_time_ms;

create or replace view public.public_leaderboard_laps as
 select r.run_id,
    r.track_id,
        case
            when d.deleted_at is not null then 'Deleted driver'::text
            else d.display_name
        end as driver,
    coalesce(bv.vehicle_id, sv.vehicle_id) as vehicle_id,
    coalesce(bv.make, sv.make) as make,
    coalesce(bv.model, sv.model) as model,
    coalesce(bv.manufacturer_logo_slug, sv.manufacturer_logo_slug) as manufacturer_logo_slug,
    r.platform,
    r.lap_time_ms,
    r.verification_tier,
    r.verification_tier = 'verified'::text as video_verified,
    ( select ev.storage_reference
           from evidence ev
          where ev.run_id = r.run_id and ev.type = 'video_link'::text and ev.visibility = 'public'::text and ev.retention_state = 'active'::text
          order by ev.submitted_at desc
         limit 1) as video_url,
    ( select count(*) as count
           from runs r2
          where r2.driver_id = r.driver_id and r2.track_id = r.track_id and (r2.publication_status = any (array['provisional'::text, 'official'::text]))) as track_entries,
    r.nitro_used,
    r.track_limits,
    r.submitted_at,
    r.driver_id,
    case when bv.vehicle_id is not null then sv.vehicle_id end as variant_id,
    case when bv.vehicle_id is not null then sv.model end as variant_name
   from runs r
     join drivers d on d.driver_id = r.driver_id
     join vehicles sv on sv.vehicle_id = r.vehicle_id
     left join vehicles bv on bv.vehicle_id = sv.base_vehicle_id
  where r.publication_status = any (array['provisional'::text, 'official'::text]);
