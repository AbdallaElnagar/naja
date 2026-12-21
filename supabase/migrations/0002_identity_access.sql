-- NAJA - 0002: identity and access (profiles, user_roles, reviewers).

create table public.profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  display_name          text not null check (char_length(display_name) between 1 and 80),
  locale                text not null default 'ar' check (locale in ('ar','en')),
  country_code          text check (country_code ~ '^[A-Z]{2}$'),
  city                  text,
  timezone              text not null default 'Africa/Cairo',
  avatar_url            text,
  suspended_at          timestamptz,
  deletion_requested_at timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index profiles_country_idx on public.profiles (country_code);
create index profiles_suspended_idx on public.profiles (suspended_at) where suspended_at is not null;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
alter table public.profiles enable row level security;

create table public.user_roles (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  role       text not null check (role in ('owner','admin','editor','reviewer','support')),
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now(),
  unique (user_id, role)
);
create index user_roles_role_idx on public.user_roles (role);
alter table public.user_roles enable row level security;

create table public.reviewers (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid unique references public.profiles(id) on delete set null,
  display_name text not null,
  credentials  text not null,
  scope        text[] not null,
  languages    text[] not null default '{ar}',
  is_public    boolean not null default true,
  active_from  date,
  active_to    date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index reviewers_active_idx on public.reviewers (active_to);
create trigger reviewers_set_updated_at before update on public.reviewers
  for each row execute function public.set_updated_at();
alter table public.reviewers enable row level security;

-- Supabase standard: one profile per auth user, created by trigger (never by a client insert).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(coalesce(new.email, 'user'), '@', 1)),
    'ar'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
