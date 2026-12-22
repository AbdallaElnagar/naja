-- NAJA - 0020: the every-five-minutes sender.
--
-- Vercel's Hobby plan only runs a cron once a day, so the schedule lives in the
-- database instead: pg_cron fires every five minutes and pg_net posts to the
-- app's sender route with the secret key kept in app_secrets. Nothing about
-- this needs a dashboard setting or a second service.

create extension if not exists pg_cron;
create extension if not exists pg_net;

insert into public.app_secrets (key, value)
values ('cron_key', replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

select cron.unschedule('naja-notifications')
where exists (select 1 from cron.job where jobname = 'naja-notifications');

select cron.schedule(
  'naja-notifications',
  '*/5 * * * *',
  $job$
  select net.http_post(
    url := 'https://naja-ten.vercel.app/api/cron/notifications?key=' || (select value from public.app_secrets where key = 'cron_key'),
    headers := jsonb_build_object('content-type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $job$
);
