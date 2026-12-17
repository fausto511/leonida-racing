-- Under review mark (Fausto 17.12.2026, DEC-0284): moderators can mark a published lap as "under review"
-- while they check it (e.g. an unusually fast time). Shown as an icon on the leaderboards; the lap keeps
-- counting until a decision. Set in Moderator > Laps (logged in moderation_log like the other marks).

alter table public.runs add column if not exists under_review_at timestamptz;
comment on column public.runs.under_review_at is
  'Set by a moderator while a published lap is being checked (DEC-0284). Shown as "Under review" on the leaderboards; the lap still counts.';

-- Gellhorn leaderboard laps: + under_review (appended, rest unchanged)
create or replace view public.public_leaderboard_laps as
 SELECT r.run_id,
    r.track_id,
        CASE
            WHEN d.deleted_at IS NOT NULL THEN 'Deleted driver'::text
            ELSE d.display_name
        END AS driver,
    COALESCE(bv.vehicle_id, sv.vehicle_id) AS vehicle_id,
    COALESCE(bv.make, sv.make) AS make,
    COALESCE(bv.model, sv.model) AS model,
    COALESCE(bv.manufacturer_logo_slug, sv.manufacturer_logo_slug) AS manufacturer_logo_slug,
    r.platform,
    r.lap_time_ms,
    r.verification_tier,
    r.verification_tier = 'verified'::text AS video_verified,
    ( SELECT ev.storage_reference
           FROM evidence ev
          WHERE ev.run_id = r.run_id AND ev.type = 'video_link'::text AND ev.visibility = 'public'::text AND ev.retention_state = 'active'::text
          ORDER BY ev.submitted_at DESC
         LIMIT 1) AS video_url,
    ( SELECT count(*) AS count
           FROM runs r2
          WHERE r2.driver_id = r.driver_id AND r2.track_id = r.track_id AND (r2.publication_status = ANY (ARRAY['provisional'::text, 'official'::text]))) AS track_entries,
    r.nitro_used,
    r.track_limits,
    r.submitted_at,
    r.driver_id,
        CASE
            WHEN bv.vehicle_id IS NOT NULL THEN sv.vehicle_id
            ELSE NULL::text
        END AS variant_id,
        CASE
            WHEN bv.vehicle_id IS NOT NULL THEN sv.model
            ELSE NULL::text
        END AS variant_name,
    r.body_parts,
    r.under_review_at IS NOT NULL AS under_review
   FROM runs r
     JOIN drivers d ON d.driver_id = r.driver_id
     JOIN vehicles sv ON sv.vehicle_id = r.vehicle_id
     LEFT JOIN vehicles bv ON bv.vehicle_id = sv.base_vehicle_id
  WHERE r.publication_status = ANY (ARRAY['provisional'::text, 'official'::text]);

-- Season board: + under_review (appended, rest unchanged)
create or replace view public.public_ta_season_board as
 WITH rows_ AS (
         SELECT k.season_no, k.rank, k.run_id, k.driver_id, k.lap_time_ms, k.submitted_at, k.vehicle_id, k.variant_id
           FROM ta_season_ranked k
             JOIN ta_seasons s ON s.season_no = k.season_no
          WHERE s.finalized_at IS NULL AND s.starts_at <= now()
        UNION ALL
         SELECT x.season_no, x.rank, x.run_id, x.driver_id, x.lap_time_ms, x.submitted_at, x.vehicle_id, x.variant_id
           FROM ta_season_results x
        )
 SELECT b.season_no,
    b.rank,
        CASE
            WHEN d.driver_id IS NULL OR d.deleted_at IS NOT NULL THEN 'Deleted driver'::text
            ELSE d.display_name
        END AS driver,
    b.driver_id,
    b.vehicle_id,
    v.make,
    v.model,
    v.manufacturer_logo_slug,
    b.variant_id,
    sv.model AS variant_name,
    b.lap_time_ms,
    b.submitted_at,
    ru.nitro_used,
    ru.track_limits,
    ru.body_parts,
    ( SELECT ev.storage_reference
           FROM evidence ev
          WHERE ev.run_id = b.run_id AND ev.type = 'video_link'::text AND ev.visibility = 'public'::text AND ev.retention_state = 'active'::text
          ORDER BY ev.submitted_at DESC
         LIMIT 1) AS video_url,
    COALESCE(ru.under_review_at IS NOT NULL, false) AS under_review
   FROM rows_ b
     LEFT JOIN runs ru ON ru.run_id = b.run_id
     LEFT JOIN drivers d ON d.driver_id = b.driver_id
     JOIN vehicles v ON v.vehicle_id = b.vehicle_id
     LEFT JOIN vehicles sv ON sv.vehicle_id = b.variant_id;

-- Leaderboard page RPC: + under_review in "laps" (rest unchanged)
CREATE OR REPLACE FUNCTION public.page_leaderboard_live(p_track text, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
BEGIN ATOMIC
 WITH a AS (
          SELECT l.driver, l.driver_id, l.vehicle_id, l.make, l.model, l.manufacturer_logo_slug, l.lap_time_ms,
             l.track_entries, l.video_verified, l.video_url, l.variant_name
            FROM public_leaderboard l
           WHERE ((l.track_id = page_leaderboard_live.p_track) AND (l.platform = page_leaderboard_live.p_platform))
         ), v AS (
          SELECT l.driver, l.driver_id, l.vehicle_id, l.make, l.model, l.manufacturer_logo_slug, l.lap_time_ms,
             l.track_entries, l.video_verified, l.video_url, l.variant_name
            FROM public_leaderboard_verified l
           WHERE ((l.track_id = page_leaderboard_live.p_track) AND (l.platform = page_leaderboard_live.p_platform))
         ), lp AS (
          SELECT l.driver, l.driver_id, l.vehicle_id, l.make, l.model, l.manufacturer_logo_slug, l.lap_time_ms,
             l.track_entries, l.video_verified, l.video_url, l.variant_name, l.nitro_used, l.track_limits,
             l.body_parts, l.submitted_at, l.under_review
            FROM public_leaderboard_laps l
           WHERE ((l.track_id = page_leaderboard_live.p_track) AND (l.platform = page_leaderboard_live.p_platform))
         ), ids AS (
          SELECT a.driver_id FROM a
         UNION
          SELECT v.driver_id FROM v
         ), ro AS (
          SELECT cr.crew_id, cr.tag, cr.color, cr.driver_id, cr.is_primary
            FROM public_crew_roster cr
           WHERE (cr.driver_id IN ( SELECT ids.driver_id FROM ids))
         )
  SELECT jsonb_build_object(
    'patches', COALESCE(( SELECT jsonb_agg(jsonb_build_object('version', g.version, 'released_on', g.released_on)) FROM game_patches g WHERE g.vehicle_changes), '[]'::jsonb),
    'all', COALESCE(( SELECT jsonb_agg(to_jsonb(a.*) ORDER BY a.lap_time_ms) FROM a), '[]'::jsonb),
    'verified', COALESCE(( SELECT jsonb_agg(to_jsonb(v.*) ORDER BY v.lap_time_ms) FROM v), '[]'::jsonb),
    'laps', COALESCE(( SELECT jsonb_agg(to_jsonb(lp.*) ORDER BY lp.lap_time_ms) FROM lp), '[]'::jsonb),
    'roster', COALESCE(( SELECT jsonb_agg(to_jsonb(ro.*)) FROM ro), '[]'::jsonb),
    'crews', COALESCE(( SELECT jsonb_agg(jsonb_build_object('crew_id', c.crew_id, 'slug', c.slug, 'name', c.name)) FROM crews c
              WHERE (c.is_published AND (c.crew_id IN ( SELECT ro.crew_id FROM ro)))), '[]'::jsonb),
    'icons', COALESCE(( SELECT jsonb_agg(i.driver_id) FROM public_icons i WHERE (i.driver_id IN ( SELECT ids.driver_id FROM ids))), '[]'::jsonb),
    'badges', CASE
      WHEN COALESCE(( SELECT f.enabled FROM site_flags f WHERE (f.key = 'driver_badge'::text)), false)
      THEN COALESCE(( SELECT jsonb_agg(jsonb_build_object('driver_id', b.driver_id, 'n', b.n, 'tier', b.tier, 'ahead_pct', b.ahead_pct)) FROM public_driver_badges b), '[]'::jsonb)
      ELSE NULL::jsonb
    END);
END;
