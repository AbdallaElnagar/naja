-- NAJA - 0008: user-owned data. Every table here is readable only by its owner.

create table public.user_preferences (
  user_id                uuid primary key references public.profiles(id) on delete cascade,
  quran_font_size        smallint not null default 3 check (quran_font_size between 1 and 6),
  quran_script           text not null default 'uthmani',
  translation_edition_id uuid references public.quran_translation_editions(id) on delete set null,
  tafsir_edition_id      uuid references public.tafsir_editions(id) on delete set null,
  recitation_edition_id  uuid references public.recitation_editions(id) on delete set null,
  theme                  text not null default 'system' check (theme in ('light','dark','system')),
  reduced_motion         boolean not null default false,
  show_transliteration   boolean not null default true,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create trigger user_preferences_set_updated_at before update on public.user_preferences
  for each row execute function public.set_updated_at();
alter table public.user_preferences enable row level security;

create table public.bookmarks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  entity_type text not null check (entity_type in ('ayah','hadith','dua','azkar_item','article')),
  -- text, not uuid: an ayah id is an integer (1..6236); hadith/dua/azkar/article ids are uuids.
  entity_id   text not null,
  kind        text not null default 'bookmark' check (kind in ('bookmark','favorite')),
  note        text,
  created_at  timestamptz not null default now(),
  unique (user_id, entity_type, entity_id, kind)
);
create index bookmarks_user_idx on public.bookmarks (user_id, kind, created_at desc);
alter table public.bookmarks enable row level security;

create table public.reading_progress (
  user_id      uuid primary key references public.profiles(id) on delete cascade,
  last_ayah_id integer references public.ayahs(id) on delete set null,
  last_surah_id smallint references public.surahs(id) on delete set null,
  last_page    smallint,
  updated_at   timestamptz not null default now()
);
create trigger reading_progress_set_updated_at before update on public.reading_progress
  for each row execute function public.set_updated_at();
alter table public.reading_progress enable row level security;

create table public.reading_history (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  ayah_id  integer references public.ayahs(id) on delete set null,
  surah_id smallint references public.surahs(id) on delete set null,
  seconds  int check (seconds is null or seconds >= 0),
  read_at  timestamptz not null default now()
);
create index reading_history_user_idx on public.reading_history (user_id, read_at desc);
alter table public.reading_history enable row level security;

create table public.worship_logs (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.profiles(id) on delete cascade,
  log_date  date not null,
  act       public.worship_act not null,
  value     int check (value is null or value >= 0),
  completed boolean not null default true,
  note      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date, act)
);
create index worship_logs_user_date_idx on public.worship_logs (user_id, log_date desc);
create trigger worship_logs_set_updated_at before update on public.worship_logs
  for each row execute function public.set_updated_at();
alter table public.worship_logs enable row level security;

create table public.user_goals (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.profiles(id) on delete cascade,
  act       public.worship_act not null,
  target    int not null check (target > 0),
  period    text not null default 'daily' check (period in ('daily','weekly','monthly')),
  starts_on date,
  ends_on   date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_goals_user_idx on public.user_goals (user_id) where is_active;
create trigger user_goals_set_updated_at before update on public.user_goals
  for each row execute function public.set_updated_at();
alter table public.user_goals enable row level security;

create table public.prayer_calculation_methods (
  id                     uuid primary key default gen_random_uuid(),
  key                    text unique not null,
  name_ar                text not null,
  name_en                text not null,
  fajr_angle             numeric(4,2) check (fajr_angle is null or fajr_angle between 0 and 30),
  isha_angle             numeric(4,2) check (isha_angle is null or isha_angle between 0 and 30),
  isha_interval_minutes  smallint check (isha_interval_minutes is null or isha_interval_minutes > 0),
  maghrib_angle          numeric(4,2),
  midnight_rule          text,
  high_latitude_rule     text,
  default_for_countries  text[] not null default '{}',
  notes                  text,
  source_note            text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  constraint prayer_methods_needs_isha check (isha_angle is not null or isha_interval_minutes is not null)
);
create trigger prayer_calculation_methods_set_updated_at before update on public.prayer_calculation_methods
  for each row execute function public.set_updated_at();
alter table public.prayer_calculation_methods enable row level security;

create table public.prayer_preferences (
  user_id               uuid primary key references public.profiles(id) on delete cascade,
  method_id             uuid references public.prayer_calculation_methods(id) on delete set null,
  asr_madhab            text not null default 'shafi' check (asr_madhab in ('shafi','hanafi')),
  high_latitude_rule    text,
  latitude              numeric(9,6) check (latitude is null or latitude between -90 and 90),
  longitude             numeric(9,6) check (longitude is null or longitude between -180 and 180),
  manual_city           text,
  manual_country_code   text check (manual_country_code is null or manual_country_code ~ '^[A-Z]{2}$'),
  timezone              text,
  use_device_location   boolean not null default true,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create trigger prayer_preferences_set_updated_at before update on public.prayer_preferences
  for each row execute function public.set_updated_at();
alter table public.prayer_preferences enable row level security;

create table public.notification_preferences (
  user_id           uuid primary key references public.profiles(id) on delete cascade,
  prayers           jsonb not null default '{}'::jsonb,
  azkar_morning     boolean not null default true,
  azkar_evening     boolean not null default true,
  daily_quran       boolean not null default true,
  goals             boolean not null default true,
  occasions         boolean not null default true,
  new_content       boolean not null default false,
  quiet_hours_start time,
  quiet_hours_end   time,
  push_enabled      boolean not null default true,
  email_enabled     boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger notification_preferences_set_updated_at before update on public.notification_preferences
  for each row execute function public.set_updated_at();
alter table public.notification_preferences enable row level security;

create table public.device_tokens (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  token        text not null unique,
  platform     text not null check (platform in ('ios','android','web')),
  app_version  text,
  last_seen_at timestamptz,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index device_tokens_user_idx on public.device_tokens (user_id) where revoked_at is null;
create trigger device_tokens_set_updated_at before update on public.device_tokens
  for each row execute function public.set_updated_at();
alter table public.device_tokens enable row level security;

create table public.data_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  kind          text not null check (kind in ('export','delete')),
  status        text not null default 'pending'
                  check (status in ('pending','processing','completed','failed')),
  requested_at  timestamptz not null default now(),
  completed_at  timestamptz,
  artifact_path text
);
create index data_requests_user_idx on public.data_requests (user_id, requested_at desc);
alter table public.data_requests enable row level security;
