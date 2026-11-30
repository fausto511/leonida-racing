-- Video link check (Fausto 30.11.2026): public laps with a YouTube video link are checked once a week
-- through YouTube's public oEmbed endpoint (no key). A link that fails twice in a row (401/403/404)
-- gets one line in #mod-alerts. Fausto decides by hand for now; no automatic change to the lap.
-- Daily at 03:31 UTC: send requests for links due (never checked, older than 7 days, or one failure).
-- Daily at 03:46 UTC: read the answers (pg_net keeps them for hours). Other answers (429, 5xx,
-- timeouts) change nothing. A link that works again is reset silently.
create table private.video_link_checks (
  evidence_id uuid primary key references public.evidence (evidence_id) on delete cascade,
  url text not null,
  status text not null default 'unknown' check (status in ('unknown', 'ok', 'gone')),
  http_status int,
  fail_count int not null default 0,
  pending_req_id bigint,
  last_checked_at timestamptz,
  gone_since timestamptz,
  alerted_at timestamptz
);
revoke all on private.video_link_checks from public, anon, authenticated;

create or replace function public.video_links_send_checks() returns int
language plpgsql security definer set search_path = public, private, net as $$
declare n int := 0; r record;
begin
  -- new links of public laps
  insert into private.video_link_checks (evidence_id, url)
  select e.evidence_id, e.storage_reference
  from public.evidence e join public.runs ru on ru.run_id = e.run_id
  where e.type = 'video_link' and ru.publication_status in ('official', 'provisional')
    and e.storage_reference ~* '^https?://([a-z0-9-]+\.)?(youtube\.com|youtu\.be)/'
  on conflict (evidence_id) do update set url = excluded.url;
  -- links whose lap is no longer public are not checked
  for r in
    select c.evidence_id, c.url from private.video_link_checks c
    join public.evidence e on e.evidence_id = c.evidence_id
    join public.runs ru on ru.run_id = e.run_id
    where ru.publication_status in ('official', 'provisional')
      and (c.last_checked_at is null or c.last_checked_at < now() - interval '7 days' or c.fail_count = 1)
  loop
    update private.video_link_checks set pending_req_id = net.http_get(
      'https://www.youtube.com/oembed?format=json&url=' ||
      replace(replace(replace(replace(replace(replace(r.url, '%', '%25'), '&', '%26'), '?', '%3F'), '=', '%3D'), '#', '%23'), '+', '%2B'),
      timeout_milliseconds := 15000)
    where evidence_id = r.evidence_id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.video_links_send_checks() from public, anon, authenticated;

create or replace function public.video_links_read_checks() returns int
language plpgsql security definer set search_path = public, private, net as $$
declare n int := 0; r record; v_ms int;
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
          coalesce(v.make || ' ' || v.model, ru.vehicle_id) || ' · ' ||
            (ru.lap_time_ms / 60000)::text || ':' || to_char((ru.lap_time_ms % 60000) / 1000.0, 'FM00.000') ||
            ' · ' || ru.publication_status || ' · ' || r.url,
          'moderator/'
        from public.evidence e join public.runs ru on ru.run_id = e.run_id
        left join public.drivers d on d.driver_id = ru.driver_id
        left join public.vehicles v on v.vehicle_id = ru.vehicle_id
        where e.evidence_id = r.evidence_id;
        update private.video_link_checks set alerted_at = now() where evidence_id = r.evidence_id;
        n := n + 1;
      end if;
    else
      -- 429, 5xx, timeout (status_code null): try again with the next weekly run
      update private.video_link_checks set pending_req_id = null where evidence_id = r.evidence_id;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.video_links_read_checks() from public, anon, authenticated;

select cron.schedule('video-links-check-send', '31 3 * * *', 'select public.video_links_send_checks();');
select cron.schedule('video-links-check-read', '46 3 * * *', 'select public.video_links_read_checks();');
