-- Video link check: the mod alert detail is clipped at 80 characters by discord-dispatch, so the line
-- carries only car · time · link without its query string (Claude 30.11.2026).
create or replace function public.video_links_read_checks() returns int
language plpgsql security definer set search_path = public, private, net as $$
declare n int := 0; r record;
begin
  for r in
    select c.*, h.status_code
    from private.video_link_checks c join net._http_response h on h.id = c.pending_req_id
  loop
    if r.status_code = 200 then
      update private.video_link_checks set status = 'ok', http_status = 200, fail_count = 0, gone_since = null,
        alerted_at = null, last_checked_at = now(), pending_req_id = null where evidence_id = r.evidence_id;
    elsif r.status_code in (401, 403, 404) then
      update private.video_link_checks set http_status = r.status_code, fail_count = fail_count + 1,
        gone_since = coalesce(gone_since, now()), last_checked_at = now(), pending_req_id = null,
        status = case when fail_count + 1 >= 2 then 'gone' else status end
      where evidence_id = r.evidence_id;
      if r.fail_count + 1 >= 2 and r.alerted_at is null then
        insert into public.discord_mod_alerts (kind, actor, detail, link)
        select 'Video gone', coalesce(d.display_name, 'Unknown driver'),
          coalesce(v.model, ru.vehicle_id) || ' · ' ||
            (ru.lap_time_ms / 60000)::text || ':' || to_char((ru.lap_time_ms % 60000) / 1000.0, 'FM00.000') ||
            ' · ' || case when r.url ~* 'youtube\.com/watch' then r.url else split_part(r.url, '?', 1) end,
          'moderator/'
        from public.evidence e join public.runs ru on ru.run_id = e.run_id
        left join public.drivers d on d.driver_id = ru.driver_id
        left join public.vehicles v on v.vehicle_id = ru.vehicle_id
        where e.evidence_id = r.evidence_id;
        update private.video_link_checks set alerted_at = now() where evidence_id = r.evidence_id;
        n := n + 1;
      end if;
    else
      -- 429, 5xx, timeout (status_code null): try again with the next run
      update private.video_link_checks set pending_req_id = null where evidence_id = r.evidence_id;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.video_links_read_checks() from public, anon, authenticated;
