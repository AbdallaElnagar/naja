-- NAJA - 0001: extensions, enums, shared helpers.
-- Source of truth: NAJA Phase 0 architecture, section 3.
-- Extensions here are all available on Supabase Postgres (pg_trgm, pgcrypto).
-- gen_random_uuid() is core in Postgres 13+, so pgcrypto is not required.

create extension if not exists pg_trgm;

create type public.content_status as enum (
  'draft', 'pending_review', 'changes_requested', 'approved', 'published', 'rejected', 'archived'
);

create type public.review_status as enum (
  'pending', 'approved', 'rejected', 'changes_requested'
);

create type public.hadith_grade as enum (
  'authentic', 'hasan', 'weak', 'disputed'
);

create type public.worship_act as enum (
  'fajr', 'dhuhr', 'asr', 'maghrib', 'isha',
  'quran', 'azkar_morning', 'azkar_evening', 'dhikr', 'fast', 'charity'
);

-- Touches updated_at on every UPDATE. Attached per table.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Arabic normalisation for search. Deliberately conservative and applied to a
-- shadow column only: the canonical text is never touched (ADR-006).
create or replace function public.normalize_arabic(t text)
returns text
language sql
immutable
as $$
  select translate(
           translate(coalesce(t, ''), 'ًٌٍَُِّْٰٕٓٔـ', ''),
           'أإآٱىةؤئ',
           'اااايهوء'
         );
$$;
