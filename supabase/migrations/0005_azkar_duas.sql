-- NAJA - 0005: azkar and duas. Every item points at its source hadith or ayah;
-- a published item cannot exist without provenance.

create table public.azkar_categories (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  name_ar      text not null,
  name_en      text,
  sort_order   smallint not null default 0,
  icon         text,
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger azkar_categories_set_updated_at before update on public.azkar_categories
  for each row execute function public.set_updated_at();
alter table public.azkar_categories enable row level security;

create table public.azkar_items (
  id           uuid primary key default gen_random_uuid(),
  category_id  uuid not null references public.azkar_categories(id) on delete restrict,
  text_ar      text not null,
  repeat_count smallint not null default 1 check (repeat_count between 1 and 1000),
  virtue       text,
  hadith_id    uuid,
  reference    text not null,
  source_id    uuid not null references public.content_sources(id) on delete restrict,
  status       public.content_status not null default 'draft',
  sort_order   smallint not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint azkar_items_published_needs_hadith
    check (status <> 'published' or hadith_id is not null)
);
create index azkar_items_category_idx on public.azkar_items (category_id, sort_order);
create index azkar_items_status_idx on public.azkar_items (status);
create trigger azkar_items_set_updated_at before update on public.azkar_items
  for each row execute function public.set_updated_at();
alter table public.azkar_items enable row level security;

create table public.azkar_item_translations (
  id              uuid primary key default gen_random_uuid(),
  item_id         uuid not null references public.azkar_items(id) on delete cascade,
  language_code   text not null,
  translation     text not null,
  transliteration text,
  created_at      timestamptz not null default now(),
  unique (item_id, language_code)
);
alter table public.azkar_item_translations enable row level security;

create table public.dua_categories (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  name_ar      text not null,
  name_en      text,
  parent_id    uuid references public.dua_categories(id) on delete set null,
  sort_order   smallint not null default 0,
  icon         text,
  is_published boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger dua_categories_set_updated_at before update on public.dua_categories
  for each row execute function public.set_updated_at();
alter table public.dua_categories enable row level security;

create table public.duas (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid references public.dua_categories(id) on delete set null,
  text_ar     text not null,
  context     text,
  hadith_id   uuid,
  ayah_id     integer references public.ayahs(id) on delete restrict,
  reference   text not null,
  source_id   uuid not null references public.content_sources(id) on delete restrict,
  status      public.content_status not null default 'draft',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint duas_needs_provenance check (hadith_id is not null or ayah_id is not null)
);
create index duas_category_idx on public.duas (category_id);
create index duas_status_idx on public.duas (status);
create trigger duas_set_updated_at before update on public.duas
  for each row execute function public.set_updated_at();
alter table public.duas enable row level security;

create table public.dua_translations (
  id              uuid primary key default gen_random_uuid(),
  dua_id          uuid not null references public.duas(id) on delete cascade,
  language_code   text not null,
  translation     text not null,
  transliteration text,
  created_at      timestamptz not null default now(),
  unique (dua_id, language_code)
);
alter table public.dua_translations enable row level security;
