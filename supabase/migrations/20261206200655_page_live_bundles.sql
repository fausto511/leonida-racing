-- Save Supabase logs (Fausto 06.12.2026, DEC-0274): one call per page instead of 4-9 separate reads.
-- Plain SQL functions with BEGIN ATOMIC: Postgres records the dependencies on the views, so changing or
-- dropping a view these functions read fails loudly in that migration instead of silently emptying a page.
-- Columns are picked explicitly (same columns as the old browser queries) so egress stays the same.
-- security invoker: every read runs with the caller's rights (anon/authenticated), exactly like before.
-- Views read: public_leaderboard_ranks, public_standout_driver_laps, public_vehicle_owner_counts,
-- public_vehicle_ratings, public_icons, public_driver_badges, site_flags, public_leaderboard,
-- public_leaderboard_verified, public_leaderboard_laps, public_crew_roster, crews, game_patches.

-- Vehicle page (site/src/scripts/vehicle.ts)
create or replace function public.page_vehicle_live(p_vehicle text, p_track text, p_platform text, p_rows integer, p_driver uuid default null)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_temp
begin atomic
  with r as (
    select l.scope_key, l.rank, l.driver_id, l.driver, l.lap_time_ms
    from public.public_leaderboard_ranks l
    where l.track_id = p_track and l.platform = p_platform and l.scope = 'vehicle'
  ), t as (
    select r.scope_key, r.rank, r.driver_id, r.driver, r.lap_time_ms from r where r.scope_key = p_vehicle and r.rank <= p_rows
  ), o as (
    select r.scope_key, r.rank, r.driver_id, r.driver, r.lap_time_ms from r where r.scope_key = p_vehicle and r.driver_id = p_driver
  ), ids as (
    select t.driver_id from t union select o.driver_id from o
  )
  select jsonb_build_object(
    'best', coalesce((select jsonb_agg(jsonb_build_object('scope_key', r.scope_key, 'lap_time_ms', r.lap_time_ms)) from r where r.rank = 1), '[]'::jsonb),
    'top', coalesce((select jsonb_agg(to_jsonb(t) order by t.rank) from t), '[]'::jsonb),
    'own', (select to_jsonb(o) from o limit 1),
    'owner_count', coalesce((select c.owner_count from public.public_vehicle_owner_counts c where c.vehicle_id = p_vehicle), 0),
    'rating', (select jsonb_build_object('rating_avg', v.rating_avg, 'rating_count', v.rating_count) from public.public_vehicle_ratings v where v.vehicle_id = p_vehicle),
    'icons', coalesce((select jsonb_agg(i.driver_id) from public.public_icons i where i.driver_id in (select ids.driver_id from ids)), '[]'::jsonb),
    'badges', case when coalesce((select f.enabled from public.site_flags f where f.key = 'driver_badge'), false)
      then coalesce((select jsonb_agg(jsonb_build_object('driver_id', b.driver_id, 'n', b.n, 'tier', b.tier, 'ahead_pct', b.ahead_pct))
        from public.public_driver_badges b where b.driver_id in (select ids.driver_id from ids)), '[]'::jsonb) end
  );
end;

-- Standout page (site/src/scripts/standout.ts)
create or replace function public.page_standout_live(p_standout text, p_track text, p_platform text, p_rows integer, p_driver uuid default null)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_temp
begin atomic
  with s as (
    select l.rank, l.driver_id, l.driver, l.lap_time_ms
    from public.public_standout_driver_laps l
    where l.track_id = p_track and l.platform = p_platform and l.vehicle_id = p_standout
  ), t as (
    select s.rank, s.driver_id, s.driver, s.lap_time_ms from s where s.rank <= p_rows
  ), o as (
    select s.rank, s.driver_id, s.driver, s.lap_time_ms from s where s.driver_id = p_driver
  ), ids as (
    select t.driver_id from t union select o.driver_id from o
  )
  select jsonb_build_object(
    'best', coalesce((select jsonb_agg(jsonb_build_object('scope_key', l.scope_key, 'lap_time_ms', l.lap_time_ms))
      from public.public_leaderboard_ranks l
      where l.track_id = p_track and l.platform = p_platform and l.scope = 'vehicle' and l.rank = 1), '[]'::jsonb),
    'top', coalesce((select jsonb_agg(to_jsonb(t) order by t.rank) from t), '[]'::jsonb),
    'own', (select to_jsonb(o) from o limit 1),
    'owner_count', coalesce((select c.owner_count from public.public_vehicle_owner_counts c where c.vehicle_id = p_standout), 0),
    'rating', (select jsonb_build_object('rating_avg', v.rating_avg, 'rating_count', v.rating_count) from public.public_vehicle_ratings v where v.vehicle_id = p_standout),
    'icons', coalesce((select jsonb_agg(i.driver_id) from public.public_icons i where i.driver_id in (select ids.driver_id from ids)), '[]'::jsonb),
    'badges', case when coalesce((select f.enabled from public.site_flags f where f.key = 'driver_badge'), false)
      then coalesce((select jsonb_agg(jsonb_build_object('driver_id', b.driver_id, 'n', b.n, 'tier', b.tier, 'ahead_pct', b.ahead_pct))
        from public.public_driver_badges b where b.driver_id in (select ids.driver_id from ids)), '[]'::jsonb) end
  );
end;

-- Compare page (site/src/scripts/compare-page.ts)
create or replace function public.page_compare_live(p_track text, p_platform text, p_driver uuid default null)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_temp
begin atomic
  with r as (
    select l.scope_key, l.rank, l.driver_id, l.lap_time_ms
    from public.public_leaderboard_ranks l
    where l.track_id = p_track and l.platform = p_platform and l.scope = 'vehicle' and (l.rank = 1 or l.driver_id = p_driver)
  ), s as (
    select l.vehicle_id, l.rank, l.driver_id, l.lap_time_ms
    from public.public_standout_driver_laps l
    where l.track_id = p_track and l.platform = p_platform and (l.rank = 1 or l.driver_id = p_driver)
  )
  select jsonb_build_object(
    'best', coalesce((select jsonb_agg(jsonb_build_object('scope_key', r.scope_key, 'lap_time_ms', r.lap_time_ms)) from r where r.rank = 1), '[]'::jsonb),
    'own', coalesce((select jsonb_agg(jsonb_build_object('scope_key', r.scope_key, 'rank', r.rank, 'lap_time_ms', r.lap_time_ms)) from r where r.driver_id = p_driver), '[]'::jsonb),
    'so_best', coalesce((select jsonb_agg(jsonb_build_object('vehicle_id', s.vehicle_id, 'lap_time_ms', s.lap_time_ms)) from s where s.rank = 1), '[]'::jsonb),
    'so_own', coalesce((select jsonb_agg(jsonb_build_object('vehicle_id', s.vehicle_id, 'rank', s.rank, 'lap_time_ms', s.lap_time_ms)) from s where s.driver_id = p_driver), '[]'::jsonb),
    'owners', coalesce((select jsonb_agg(jsonb_build_object('vehicle_id', c.vehicle_id, 'owner_count', c.owner_count)) from public.public_vehicle_owner_counts c), '[]'::jsonb),
    'ratings', coalesce((select jsonb_agg(jsonb_build_object('vehicle_id', v.vehicle_id, 'rating_avg', v.rating_avg, 'rating_count', v.rating_count)) from public.public_vehicle_ratings v), '[]'::jsonb)
  );
end;

-- Leaderboard (site/src/components/Leaderboard.astro): patches, all / verified / laps, crew tags, crew names, ICONs, badges
create or replace function public.page_leaderboard_live(p_track text, p_platform text)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_temp
begin atomic
  with a as (
    select l.driver, l.driver_id, l.vehicle_id, l.make, l.model, l.manufacturer_logo_slug, l.lap_time_ms, l.track_entries, l.video_verified, l.video_url, l.variant_name
    from public.public_leaderboard l where l.track_id = p_track and l.platform = p_platform
  ), v as (
    select l.driver, l.driver_id, l.vehicle_id, l.make, l.model, l.manufacturer_logo_slug, l.lap_time_ms, l.track_entries, l.video_verified, l.video_url, l.variant_name
    from public.public_leaderboard_verified l where l.track_id = p_track and l.platform = p_platform
  ), lp as (
    select l.driver, l.driver_id, l.vehicle_id, l.make, l.model, l.manufacturer_logo_slug, l.lap_time_ms, l.track_entries, l.video_verified, l.video_url, l.variant_name,
      l.nitro_used, l.track_limits, l.body_parts, l.submitted_at
    from public.public_leaderboard_laps l where l.track_id = p_track and l.platform = p_platform
  ), ids as (
    select a.driver_id from a union select v.driver_id from v
  ), ro as (
    select cr.crew_id, cr.tag, cr.color, cr.driver_id, cr.is_primary
    from public.public_crew_roster cr where cr.driver_id in (select ids.driver_id from ids)
  )
  select jsonb_build_object(
    'patches', coalesce((select jsonb_agg(jsonb_build_object('version', g.version, 'released_on', g.released_on)) from public.game_patches g), '[]'::jsonb),
    'all', coalesce((select jsonb_agg(to_jsonb(a) order by a.lap_time_ms) from a), '[]'::jsonb),
    'verified', coalesce((select jsonb_agg(to_jsonb(v) order by v.lap_time_ms) from v), '[]'::jsonb),
    'laps', coalesce((select jsonb_agg(to_jsonb(lp) order by lp.lap_time_ms) from lp), '[]'::jsonb),
    'roster', coalesce((select jsonb_agg(to_jsonb(ro)) from ro), '[]'::jsonb),
    'crews', coalesce((select jsonb_agg(jsonb_build_object('crew_id', c.crew_id, 'slug', c.slug, 'name', c.name))
      from public.crews c where c.is_published and c.crew_id in (select ro.crew_id from ro)), '[]'::jsonb),
    'icons', coalesce((select jsonb_agg(i.driver_id) from public.public_icons i where i.driver_id in (select ids.driver_id from ids)), '[]'::jsonb),
    'badges', case when coalesce((select f.enabled from public.site_flags f where f.key = 'driver_badge'), false)
      then coalesce((select jsonb_agg(jsonb_build_object('driver_id', b.driver_id, 'n', b.n, 'tier', b.tier, 'ahead_pct', b.ahead_pct))
        from public.public_driver_badges b), '[]'::jsonb) end
  );
end;

-- Home page, Time Attack band for guests (site/src/scripts/home.ts, bandOverall)
create or replace function public.page_home_band(p_track text, p_platform text)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_temp
begin atomic
  with t as (
    select l.scope, l.scope_key, l.rank, l.run_id, l.driver_id, l.driver, l.make, l.model, l.lap_time_ms, l.gap_to_ahead_ms, l.classes
    from public.public_leaderboard_ranks l
    where l.track_id = p_track and l.platform = p_platform and l.scope = 'overall' and l.rank <= 5
  )
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(to_jsonb(t) order by t.rank) from t), '[]'::jsonb),
    'roster', coalesce((select jsonb_agg(jsonb_build_object('driver_id', cr.driver_id, 'tag', cr.tag, 'color', cr.color, 'is_primary', cr.is_primary))
      from public.public_crew_roster cr where cr.driver_id in (select t.driver_id from t)), '[]'::jsonb),
    'icons', coalesce((select jsonb_agg(i.driver_id) from public.public_icons i where i.driver_id in (select t.driver_id from t)), '[]'::jsonb),
    'badges', case when coalesce((select f.enabled from public.site_flags f where f.key = 'driver_badge'), false)
      then coalesce((select jsonb_agg(jsonb_build_object('driver_id', b.driver_id, 'n', b.n, 'tier', b.tier, 'ahead_pct', b.ahead_pct))
        from public.public_driver_badges b where b.driver_id in (select t.driver_id from t)), '[]'::jsonb) end
  );
end;

-- Moderator > Videos: one "last checked" time per bot run (discord_bot_state 'videos_last_checked'), moderators only.
create or replace function public.mod_videos_last_checked()
returns timestamptz
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case when public.is_moderator()
    then (select nullif(s.value, '')::timestamptz from public.discord_bot_state s where s.key = 'videos_last_checked') end;
$$;

revoke all on function public.page_vehicle_live(text, text, text, integer, uuid) from public;
revoke all on function public.page_standout_live(text, text, text, integer, uuid) from public;
revoke all on function public.page_compare_live(text, text, uuid) from public;
revoke all on function public.page_leaderboard_live(text, text) from public;
revoke all on function public.page_home_band(text, text) from public;
revoke all on function public.mod_videos_last_checked() from public, anon;
grant execute on function public.page_vehicle_live(text, text, text, integer, uuid) to anon, authenticated, service_role;
grant execute on function public.page_standout_live(text, text, text, integer, uuid) to anon, authenticated, service_role;
grant execute on function public.page_compare_live(text, text, uuid) to anon, authenticated, service_role;
grant execute on function public.page_leaderboard_live(text, text) to anon, authenticated, service_role;
grant execute on function public.page_home_band(text, text) to anon, authenticated, service_role;
grant execute on function public.mod_videos_last_checked() to authenticated, service_role;
