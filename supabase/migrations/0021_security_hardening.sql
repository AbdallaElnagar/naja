-- NAJA - 0021: security hardening (audit 2026-12-27)
-- 1) A user may edit only harmless profile columns; suspended_at /
--    deletion_requested_at / id / timestamps are pinned for non-service roles.
create or replace function public.guard_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'service_role' then
    return new;
  end if;
  new.id := old.id;
  new.suspended_at := old.suspended_at;
  new.deletion_requested_at := old.deletion_requested_at;
  new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists profiles_guard_columns on public.profiles;
create trigger profiles_guard_columns before update on public.profiles
  for each row execute function public.guard_profile_columns();

-- 2) Cron secret moves from URL query (logged) to Authorization header,
--    and is rotated because the old value travelled in URLs.
update public.app_secrets
set value = replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','')
where key = 'cron_key';

select cron.unschedule('naja-notifications')
where exists (select 1 from cron.job where jobname = 'naja-notifications');
select cron.schedule('naja-notifications','*/5 * * * *',$job$
  select net.http_post(
    url := 'https://naja-ten.vercel.app/api/cron/notifications',
    headers := jsonb_build_object('content-type','application/json',
      'authorization','Bearer ' || (select value from public.app_secrets where key='cron_key')),
    body := '{}'::jsonb, timeout_milliseconds := 20000);
$job$);
