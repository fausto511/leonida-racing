-- Racing License (RS-0159, Fausto 21.12.2026): poll the official server's member list every 2 minutes
-- (new members -> licence number + welcome card in #✌️welcome). Edge function racing-license, job token 'racing-license'.
-- Stop: select cron.unschedule('racing-license');
select cron.schedule('racing-license', '*/2 * * * *', $cron$
  select net.http_post(
    url := 'https://pprzkexqltudeuqjnsqa.supabase.co/functions/v1/racing-license',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-job-token', (select token from private.job_tokens where name = 'racing-license')),
    body := '{"poll": true}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);
