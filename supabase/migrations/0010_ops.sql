-- NAJA - 0010: operations - audit log, settings, feature flags, search index.

create table public.admin_audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles(id) on delete set null,
  actor_role  text,
  action      text not null,
  entity_type text,
  entity_id   text,
  before      jsonb,
  after       jsonb,
  ip          inet,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index admin_audit_logs_actor_idx on public.admin_audit_logs (actor_id, created_at desc);
create index admin_audit_logs_entity_idx on public.admin_audit_logs (entity_type, entity_id);
alter table public.admin_audit_logs enable row level security;

create table public.app_settings (
  key         text primary key,
  value       jsonb not null,
  type        text,
  description text,
  is_public   boolean not null default false,
  updated_by  uuid references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now()
);
alter table public.app_settings enable row level security;

create table public.feature_flags (
  key              text primary key,
  enabled          boolean not null default false,
  rollout_percent  smallint not null default 0 check (rollout_percent between 0 and 100),
  audience         jsonb,
  description      text,
  updated_at       timestamptz not null default now()
);
alter table public.feature_flags enable row level security;

create table public.search_documents (
  id          bigint generated always as identity primary key,
  entity_type text not null,
  entity_id   text not null,
  language    text not null,
  title       text,
  snippet     text,
  search_text text not null,
  tsv         tsvector generated always as (to_tsvector('simple', search_text)) stored,
  updated_at  timestamptz not null default now(),
  unique (entity_type, entity_id, language)
);
create index search_documents_tsv_idx on public.search_documents using gin (tsv);
create index search_documents_trgm_idx on public.search_documents using gin (search_text gin_trgm_ops);
alter table public.search_documents enable row level security;
