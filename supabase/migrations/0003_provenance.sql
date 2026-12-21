-- NAJA - 0003: the licence registry. Nothing religious enters the database
-- without a row here that says which licence allows it and for what use.

create table public.content_sources (
  id               uuid primary key default gen_random_uuid(),
  key              text unique not null,
  name             text not null,
  publisher        text not null,
  url              text not null,
  license_name     text not null,
  license_url      text,
  noncommercial_ok boolean not null,
  commercial_ok    boolean not null,
  offline_allowed  boolean not null,
  refresh_days     int check (refresh_days is null or refresh_days > 0),
  attribution_text text not null,
  attribution_url  text,
  version          text,
  checksum_sha256  text check (checksum_sha256 is null or checksum_sha256 ~ '^[a-f0-9]{64}$'),
  verified_at      timestamptz,
  verified_by      uuid references public.profiles(id),
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index content_sources_verified_idx on public.content_sources (verified_at);
create trigger content_sources_set_updated_at before update on public.content_sources
  for each row execute function public.set_updated_at();
alter table public.content_sources enable row level security;
