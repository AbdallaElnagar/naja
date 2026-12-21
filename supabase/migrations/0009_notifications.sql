-- NAJA - 0009: notifications with a per-delivery record, so the UI can only
-- report what the provider confirmed (ADR-010).

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  key        text unique not null,
  title_ar   text not null,
  title_en   text,
  body_ar    text not null,
  body_en    text,
  category   text not null,
  deep_link  text,
  payload    jsonb not null default '{}'::jsonb,
  is_active  boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger notifications_set_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();
alter table public.notifications enable row level security;

create table public.notification_campaigns (
  id              uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete restrict,
  audience        jsonb not null,
  scheduled_for   timestamptz,
  status          text not null default 'draft'
                    check (status in ('draft','scheduled','sending','sent','cancelled')),
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index notification_campaigns_status_idx on public.notification_campaigns (status, scheduled_for);
create trigger notification_campaigns_set_updated_at before update on public.notification_campaigns
  for each row execute function public.set_updated_at();
alter table public.notification_campaigns enable row level security;

create table public.notification_deliveries (
  id                  bigint generated always as identity primary key,
  campaign_id         uuid references public.notification_campaigns(id) on delete set null,
  user_id             uuid not null references public.profiles(id) on delete cascade,
  device_token_id     uuid references public.device_tokens(id) on delete set null,
  channel             text not null check (channel in ('push','email','in_app')),
  status              text not null check (status in ('queued','sent','delivered','failed','opened')),
  provider_message_id text,
  error               text,
  attempted_at        timestamptz,
  confirmed_at        timestamptz,
  created_at          timestamptz not null default now()
);
create index notification_deliveries_user_idx on public.notification_deliveries (user_id, created_at desc);
create index notification_deliveries_campaign_idx on public.notification_deliveries (campaign_id, status);
alter table public.notification_deliveries enable row level security;
