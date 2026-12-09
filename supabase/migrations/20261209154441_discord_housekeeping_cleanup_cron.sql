-- Second daily housekeeping run (Fausto 09.12.2026): role catch-up + retention cleanup 15 minutes after the
-- main run, so neither call gets near the 55 s limit. Older dispatch versions ignore the body and just process the queue.
select cron.schedule('discord-housekeeping-cleanup', '38 3 * * *', $cron$
  select net.http_post(
    url := 'https://pprzkexqltudeuqjnsqa.supabase.co/functions/v1/discord-dispatch',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-job-token', (select token from private.job_tokens where name = 'discord-dispatch')),
    body := '{"housekeeping": "cleanup"}'::jsonb,
    timeout_milliseconds := 55000);
$cron$);
