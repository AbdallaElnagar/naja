-- NAJA - 0018: per-item daily progress for the azkar wird.
--
-- `worship_logs` records one row per (user, day, act) — enough for "did I pray
-- Fajr", not enough for "which of the 91 azkar did I finish today". This table
-- stores exactly that, one row per finished item per day, owned by the user.

create table public.azkar_progress (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  item_id      uuid not null references public.azkar_items(id) on delete cascade,
  log_date     date not null default current_date,
  completed_at timestamptz not null default now(),
  unique (user_id, item_id, log_date)
);
create index azkar_progress_user_date_idx on public.azkar_progress (user_id, log_date desc);
alter table public.azkar_progress enable row level security;

create policy azkar_progress_own on public.azkar_progress
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
