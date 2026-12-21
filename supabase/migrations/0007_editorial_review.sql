-- NAJA - 0007: editorial content and the religious review workflow.

create table public.article_categories (
  id                        uuid primary key default gen_random_uuid(),
  slug                      text unique not null,
  name_ar                   text not null,
  name_en                   text,
  parent_id                 uuid references public.article_categories(id) on delete set null,
  requires_religious_review boolean not null default true,
  sort_order                smallint not null default 0,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);
create trigger article_categories_set_updated_at before update on public.article_categories
  for each row execute function public.set_updated_at();
alter table public.article_categories enable row level security;

create table public.articles (
  id              uuid primary key default gen_random_uuid(),
  slug            text unique not null,
  category_id     uuid not null references public.article_categories(id) on delete restrict,
  title_ar        text not null,
  title_en        text,
  excerpt_ar      text,
  excerpt_en      text,
  body_ar         jsonb not null default '[]'::jsonb,
  body_en         jsonb,
  reading_minutes smallint,
  "references"    jsonb not null default '[]'::jsonb,  -- quoted: REFERENCES is a reserved keyword
  contains_ruling boolean not null default false,
  status          public.content_status not null default 'draft',
  author_id       uuid references public.profiles(id) on delete set null,
  reviewer_id     uuid references public.reviewers(id) on delete set null,
  published_at    timestamptz,
  scheduled_for   timestamptz,
  language        text not null default 'ar',
  seo_title       text,
  seo_description text,
  source_id       uuid references public.content_sources(id) on delete restrict,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint articles_published_needs_review
    check (status <> 'published' or (reviewer_id is not null and "references" <> '[]'::jsonb))
);
create index articles_status_published_idx on public.articles (status, published_at desc);
create index articles_category_idx on public.articles (category_id);
create trigger articles_set_updated_at before update on public.articles
  for each row execute function public.set_updated_at();
alter table public.articles enable row level security;

create table public.article_revisions (
  id         uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  body       jsonb not null,
  title_ar   text,
  title_en   text,
  editor_id  uuid references public.profiles(id) on delete set null,
  version    int not null check (version > 0),
  created_at timestamptz not null default now(),
  unique (article_id, version)
);
create index article_revisions_article_idx on public.article_revisions (article_id, version desc);
alter table public.article_revisions enable row level security;

create table public.content_reviews (
  id          uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('article','hadith','azkar_item','dua','occasion')),
  entity_id   uuid not null,
  status      public.review_status not null default 'pending',
  reviewer_id uuid references public.reviewers(id) on delete set null,
  reviewed_at timestamptz,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (entity_type, entity_id)
);
create index content_reviews_status_idx on public.content_reviews (status);
create index content_reviews_reviewer_idx on public.content_reviews (reviewer_id);
create trigger content_reviews_set_updated_at before update on public.content_reviews
  for each row execute function public.set_updated_at();
alter table public.content_reviews enable row level security;

create table public.content_review_events (
  id                  bigint generated always as identity primary key,
  entity_type         text not null,
  entity_id           uuid not null,
  action              text not null,
  actor_id            uuid references public.profiles(id) on delete set null,
  actor_role          text,
  from_status         public.review_status,
  to_status           public.review_status,
  note                text,
  is_public_correction boolean not null default false,
  created_at          timestamptz not null default now()
);
create index content_review_events_entity_idx
  on public.content_review_events (entity_type, entity_id, created_at desc);
create index content_review_events_public_idx
  on public.content_review_events (created_at desc) where is_public_correction;
alter table public.content_review_events enable row level security;

create table public.content_error_reports (
  id            uuid primary key default gen_random_uuid(),
  entity_type   text not null,
  -- text, not uuid: reports can point at an ayah, whose id is an integer (1..6236).
  entity_id     text not null,
  reported_by   uuid references public.profiles(id) on delete set null,
  message       text not null check (char_length(message) between 5 and 4000),
  contact_email text,
  status        text not null default 'new'
                  check (status in ('new','triaged','accepted','rejected','fixed')),
  resolved_by   uuid references public.profiles(id) on delete set null,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index content_error_reports_status_idx on public.content_error_reports (status, created_at desc);
alter table public.content_error_reports enable row level security;

create table public.islamic_occasions (
  id                 uuid primary key default gen_random_uuid(),
  key                text unique not null,
  name_ar            text not null,
  name_en            text,
  hijri_month        smallint not null check (hijri_month between 1 and 12),
  hijri_day          smallint not null check (hijri_day between 1 and 30),
  gregorian_start    date,
  gregorian_end      date,
  date_confidence    text not null check (date_confidence in ('calculated','announced','confirmed')),
  calculation_basis  text not null,
  requires_sighting  boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger islamic_occasions_set_updated_at before update on public.islamic_occasions
  for each row execute function public.set_updated_at();
alter table public.islamic_occasions enable row level security;
