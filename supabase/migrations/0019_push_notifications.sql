-- NAJA - 0019: Web Push subscriptions, notification settings and send log.
--
-- Everything here is server-written: the browser posts a subscription through an
-- API route that runs with the service role, so no client ever reads another
-- user's endpoint. RLS still pins each row to its owner for the signed-in reads.

create table public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  endpoint     text not null unique,
  p256dh       text not null,
  auth         text not null,
  device_label text,
  user_agent   text,
  timezone     text not null default 'Africa/Cairo',
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  failed_count integer not null default 0
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

create policy push_subscriptions_own on public.push_subscriptions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.notification_prefs (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  enabled            boolean not null default false,
  morning            boolean not null default true,
  morning_time       time not null default '06:30',
  evening            boolean not null default true,
  evening_time       time not null default '17:30',
  sleep              boolean not null default false,
  sleep_time         time not null default '22:30',
  adhan              boolean not null default false,
  adhan_lead_minutes integer not null default 0,
  quiet_hours        boolean not null default true,
  timezone           text not null default 'Africa/Cairo',
  updated_at         timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;

create policy notification_prefs_own on public.notification_prefs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- One row per (user, day, kind): the unique key is what stops a second send.
create table public.notification_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null,
  dedupe_key text not null,
  sent_at    timestamptz not null default now(),
  ok         boolean not null default true,
  detail     text,
  unique (user_id, dedupe_key)
);
create index notification_log_user_idx on public.notification_log (user_id, sent_at desc);
alter table public.notification_log enable row level security;

create policy notification_log_own on public.notification_log
  for select to authenticated using (auth.uid() = user_id);

-- Server-only secrets (the VAPID pair when it is not supplied through env, and
-- the cron key). RLS on with no policy: only the service role can read it.
create table public.app_secrets (
  key        text primary key,
  value      text not null,
  created_at timestamptz not null default now()
);
alter table public.app_secrets enable row level security;
