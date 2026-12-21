-- NAJA - 0004: Quran structure, canonical text, translations, tafsir, audio metadata.

create table public.surahs (
  id                   smallint primary key check (id between 1 and 114),
  name_ar              text not null,
  name_en              text not null,
  name_transliteration text not null,
  ayah_count           smallint not null check (ayah_count > 0),
  revelation_place     text not null check (revelation_place in ('makkah','madinah')),
  revelation_order     smallint not null check (revelation_order between 1 and 114),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create trigger surahs_set_updated_at before update on public.surahs
  for each row execute function public.set_updated_at();
alter table public.surahs enable row level security;

create table public.ayahs (
  id                 integer primary key check (id between 1 and 6236),
  surah_id           smallint not null references public.surahs(id) on delete restrict,
  ayah_number        smallint not null check (ayah_number > 0),
  text_uthmani       text not null,
  text_uthmani_simple text,
  juz                smallint not null check (juz between 1 and 30),
  hizb               smallint not null check (hizb between 1 and 60),
  rub                smallint check (rub between 1 and 240),
  page               smallint not null check (page between 1 and 604),
  sajda              boolean not null default false,
  source_id          uuid not null references public.content_sources(id) on delete restrict,
  edition_version    text not null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (surah_id, ayah_number)
);
create index ayahs_juz_idx on public.ayahs (juz);
create index ayahs_hizb_idx on public.ayahs (hizb);
create index ayahs_page_idx on public.ayahs (page);
create index ayahs_surah_ayah_idx on public.ayahs (surah_id, ayah_number);
create index ayahs_search_idx on public.ayahs using gin (public.normalize_arabic(text_uthmani) gin_trgm_ops);
create trigger ayahs_set_updated_at before update on public.ayahs
  for each row execute function public.set_updated_at();
alter table public.ayahs enable row level security;

create table public.quran_translation_editions (
  id                       uuid primary key default gen_random_uuid(),
  key                      text unique not null,
  language_code            text not null,
  translator               text not null,
  publisher                text,
  source_id                uuid not null references public.content_sources(id) on delete restrict,
  version                  text not null,
  last_synced_at           timestamptz,
  is_default_for_language  boolean not null default false,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);
create unique index quran_translation_editions_default_idx
  on public.quran_translation_editions (language_code) where is_default_for_language;
create trigger quran_translation_editions_set_updated_at before update on public.quran_translation_editions
  for each row execute function public.set_updated_at();
alter table public.quran_translation_editions enable row level security;

create table public.quran_translations (
  id         bigint generated always as identity primary key,
  ayah_id    integer not null references public.ayahs(id) on delete cascade,
  edition_id uuid not null references public.quran_translation_editions(id) on delete cascade,
  text       text not null,
  footnotes  text,
  created_at timestamptz not null default now(),
  unique (ayah_id, edition_id)
);
create index quran_translations_edition_idx on public.quran_translations (edition_id);
alter table public.quran_translations enable row level security;

create table public.tafsir_editions (
  id            uuid primary key default gen_random_uuid(),
  key           text unique not null,
  name_ar       text not null,
  name_en       text,
  author        text,
  language_code text not null,
  source_id     uuid not null references public.content_sources(id) on delete restrict,
  version       text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger tafsir_editions_set_updated_at before update on public.tafsir_editions
  for each row execute function public.set_updated_at();
alter table public.tafsir_editions enable row level security;

create table public.tafsir (
  id         bigint generated always as identity primary key,
  ayah_id    integer not null references public.ayahs(id) on delete cascade,
  edition_id uuid not null references public.tafsir_editions(id) on delete cascade,
  text       text not null,
  created_at timestamptz not null default now(),
  unique (ayah_id, edition_id)
);
create index tafsir_edition_idx on public.tafsir (edition_id);
alter table public.tafsir enable row level security;

create table public.reciters (
  id           uuid primary key default gen_random_uuid(),
  name_ar      text not null,
  name_en      text,
  riwayah      text not null default 'hafs',
  style        text,
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger reciters_set_updated_at before update on public.reciters
  for each row execute function public.set_updated_at();
alter table public.reciters enable row level security;

create table public.recitation_editions (
  id                uuid primary key default gen_random_uuid(),
  reciter_id        uuid not null references public.reciters(id) on delete cascade,
  source_id         uuid not null references public.content_sources(id) on delete restrict,
  granularity       text not null check (granularity in ('surah','ayah')),
  bitrate_kbps      smallint check (bitrate_kbps is null or bitrate_kbps > 0),
  base_url          text not null,
  url_pattern       text not null,
  timings_available boolean not null default false,
  offline_allowed   boolean not null,
  license_note      text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index recitation_editions_reciter_idx on public.recitation_editions (reciter_id);
create index recitation_editions_active_idx on public.recitation_editions (is_active) where is_active;
create trigger recitation_editions_set_updated_at before update on public.recitation_editions
  for each row execute function public.set_updated_at();
alter table public.recitation_editions enable row level security;

create table public.audio_tracks (
  id          bigint generated always as identity primary key,
  edition_id  uuid not null references public.recitation_editions(id) on delete cascade,
  surah_id    smallint not null references public.surahs(id) on delete cascade,
  ayah_id     integer references public.ayahs(id) on delete cascade,
  url         text not null,
  duration_ms int check (duration_ms is null or duration_ms >= 0),
  size_bytes  bigint check (size_bytes is null or size_bytes >= 0),
  created_at  timestamptz not null default now(),
  constraint audio_tracks_unique unique nulls not distinct (edition_id, surah_id, ayah_id)
);
create index audio_tracks_surah_idx on public.audio_tracks (surah_id);
alter table public.audio_tracks enable row level security;
