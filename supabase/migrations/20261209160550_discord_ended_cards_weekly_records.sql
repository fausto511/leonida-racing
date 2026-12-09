-- Fausto 09.12.2026: (1) event cards turn grey once the event is over -> the minute cron also fires while a live card's
-- event has ended; (2) weekly Gellhorn records recap every Monday 17:07 UTC (18:07 CET) into the record feeds.
create or replace function public.discord_cards_ended_pending()
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from public.discord_messages m join public.hub_events e on e.event_id = m.event_id
    where m.state = 'live' and m.message_id is not null
      and coalesce(e.ends_at, e.starts_at + interval '2 hours') < now());
$$;
revoke execute on function public.discord_cards_ended_pending() from public, anon, authenticated;

select cron.alter_job((select jobid from cron.job where jobname = 'discord-dispatch'), command := $cron$
  select net.http_post(
    url := 'https://pprzkexqltudeuqjnsqa.supabase.co/functions/v1/discord-dispatch',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-job-token', (select token from private.job_tokens where name = 'discord-dispatch')),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000)
  where exists (select 1 from public.discord_outbox where processed_at is null and not_before <= now())
     or exists (select 1 from public.discord_role_jobs where processed_at is null and not_before <= now())
     or public.discord_reminders_pending()
     or public.discord_lfg_pending()
     or public.discord_mod_alerts_pending()
     or public.discord_cards_ended_pending();
$cron$);

select cron.schedule('discord-weekly-records', '7 17 * * 1', $cron$
  select net.http_post(
    url := 'https://pprzkexqltudeuqjnsqa.supabase.co/functions/v1/discord-dispatch',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-job-token', (select token from private.job_tokens where name = 'discord-dispatch')),
    body := '{"weekly": "records"}'::jsonb,
    timeout_milliseconds := 55000);
$cron$);
