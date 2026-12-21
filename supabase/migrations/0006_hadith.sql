-- NAJA - 0006: hadith. Collections carry the licence decision; grades are
-- per-grader rows, never a single invented label.

create table public.hadith_collections (
  id                         uuid primary key default gen_random_uuid(),
  key                        text unique not null,
  name_ar                    text not null,
  name_en                    text not null,
  author_ar                  text,
  source_id                  uuid not null references public.content_sources(id) on delete restrict,
  offline_allowed            boolean not null,
  is_searchable_online_only  boolean not null default false,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);
create trigger hadith_collections_set_updated_at before update on public.hadith_collections
  for each row execute function public.set_updated_at();
alter table public.hadith_collections enable row level security;

create table public.hadith_chapters (
  id             uuid primary key default gen_random_uuid(),
  collection_id  uuid not null references public.hadith_collections(id) on delete cascade,
  book_number    int,
  chapter_number int,
  title_ar       text,
  title_en       text,
  created_at     timestamptz not null default now(),
  unique (collection_id, book_number, chapter_number)
);
create index hadith_chapters_collection_idx on public.hadith_chapters (collection_id);
alter table public.hadith_chapters enable row level security;

create table public.hadiths (
  id            uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.hadith_collections(id) on delete restrict,
  chapter_id    uuid references public.hadith_chapters(id) on delete set null,
  hadith_number text not null,
  text_ar       text not null,
  narrator_ar   text,
  explanation_ar text,
  grade_summary public.hadith_grade,
  status        public.content_status not null default 'draft',
  source_id     uuid not null references public.content_sources(id) on delete restrict,
  external_url  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (collection_id, hadith_number)
);
create index hadiths_collection_chapter_idx on public.hadiths (collection_id, chapter_id);
create index hadiths_grade_idx on public.hadiths (grade_summary);
create index hadiths_status_idx on public.hadiths (status);
create trigger hadiths_set_updated_at before update on public.hadiths
  for each row execute function public.set_updated_at();
alter table public.hadiths enable row level security;

create table public.hadith_translations (
  id            uuid primary key default gen_random_uuid(),
  hadith_id     uuid not null references public.hadiths(id) on delete cascade,
  language_code text not null,
  text          text not null,
  explanation   text,
  translator    text,
  created_at    timestamptz not null default now(),
  unique (hadith_id, language_code)
);
alter table public.hadith_translations enable row level security;

create table public.hadith_grades (
  id              uuid primary key default gen_random_uuid(),
  hadith_id       uuid not null references public.hadiths(id) on delete cascade,
  grader          text not null,
  grade           public.hadith_grade not null,
  grade_reference text,
  created_at      timestamptz not null default now(),
  unique (hadith_id, grader)
);
create index hadith_grades_hadith_idx on public.hadith_grades (hadith_id);
alter table public.hadith_grades enable row level security;

create table public.hadith_references (
  id         uuid primary key default gen_random_uuid(),
  hadith_id  uuid not null references public.hadiths(id) on delete cascade,
  edition    text not null,
  volume     text,
  page       text,
  number     text,
  note       text,
  created_at timestamptz not null default now()
);
create index hadith_references_hadith_idx on public.hadith_references (hadith_id);
alter table public.hadith_references enable row level security;

alter table public.azkar_items
  add constraint azkar_items_hadith_fk foreign key (hadith_id) references public.hadiths(id) on delete restrict;
alter table public.duas
  add constraint duas_hadith_fk foreign key (hadith_id) references public.hadiths(id) on delete restrict;
