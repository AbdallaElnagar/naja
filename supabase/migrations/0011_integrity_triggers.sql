-- NAJA - 0011: the rules that must hold even when someone bypasses the UI.
-- Source: architecture section 3.5 and ADR-011.

-- 1. Canonical Quran text is immutable once imported.
create or replace function public.block_ayah_text_change()
returns trigger
language plpgsql
as $$
begin
  if new.text_uthmani is distinct from old.text_uthmani
     or new.surah_id is distinct from old.surah_id
     or new.ayah_number is distinct from old.ayah_number then
    raise exception 'ayah text and numbering are immutable (source: %, version: %)',
      (select key from public.content_sources where id = old.source_id),
      old.edition_version;
  end if;
  return new;
end;
$$;

create trigger ayahs_immutable
  before update on public.ayahs
  for each row execute function public.block_ayah_text_change();

create or replace function public.block_delete()
returns trigger
language plpgsql
as $$
begin
  raise exception 'rows in % are append-only (% blocked)', tg_table_name, tg_op;
end;
$$;

create trigger ayahs_no_delete
  before delete on public.ayahs
  for each row execute function public.block_delete();

create trigger content_review_events_append_only
  before update or delete on public.content_review_events
  for each row execute function public.block_delete();

create trigger admin_audit_logs_append_only
  before update or delete on public.admin_audit_logs
  for each row execute function public.block_delete();

-- 2. Nothing religious publishes without an approved review row.
create or replace function public.enforce_review_gate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  entity text := tg_argv[0];
begin
  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    if not exists (
      select 1
      from public.content_reviews cr
      where cr.entity_type = entity
        and cr.entity_id = new.id
        and cr.status = 'approved'
        and cr.reviewer_id is not null
    ) then
      raise exception 'cannot publish % % without an approved content_reviews row', entity, new.id
        using hint = 'create content_reviews(status=approved, reviewer_id=...) first';
    end if;
  end if;
  return new;
end;
$$;

create trigger articles_review_gate
  before insert or update on public.articles
  for each row execute function public.enforce_review_gate('article');

create trigger hadiths_review_gate
  before insert or update on public.hadiths
  for each row execute function public.enforce_review_gate('hadith');

create trigger azkar_items_review_gate
  before insert or update on public.azkar_items
  for each row execute function public.enforce_review_gate('azkar_item');

create trigger duas_review_gate
  before insert or update on public.duas
  for each row execute function public.enforce_review_gate('dua');

-- 3. A published article needs a reviewer whose scope covers its category.
create or replace function public.enforce_article_reviewer_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    if not exists (
      select 1
      from public.content_reviews cr
      join public.reviewers rv on rv.id = cr.reviewer_id
      join public.article_categories ac on ac.id = new.category_id
      where cr.entity_type = 'article'
        and cr.entity_id = new.id
        and cr.status = 'approved'
        and ('all' = any (rv.scope) or ac.slug = any (rv.scope))
        and (rv.active_to is null or rv.active_to >= current_date)
    ) then
      raise exception 'publishing an article requires an approving reviewer whose scope covers its category'
        using hint = 'appoint a reviewer in public.reviewers with scope covering this category';
    end if;
  end if;
  return new;
end;
$$;

create trigger articles_reviewer_scope
  before insert or update on public.articles
  for each row execute function public.enforce_article_reviewer_scope();

-- 4. Anything that states a ruling needs two independent approvals.
create or replace function public.enforce_two_reviewers()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.contains_ruling and new.status = 'published' then
    if (select count(distinct cr.reviewer_id)
        from public.content_reviews cr
        where cr.entity_type = 'article'
          and cr.entity_id = new.id
          and cr.status = 'approved') < 2 then
      raise exception 'content that states a ruling requires two approving reviewers';
    end if;
  end if;
  return new;
end;
$$;

create trigger articles_two_reviewers
  before insert or update on public.articles
  for each row execute function public.enforce_two_reviewers();

-- 5. The last owner row cannot be removed: a bad update must not lock the
--    project out of its own admin.
create or replace function public.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' and old.role = 'owner' then
    if (select count(*) from public.user_roles where role = 'owner') <= 1 then
      raise exception 'the last owner role cannot be deleted';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.role = 'owner' and new.role <> 'owner' then
    if (select count(*) from public.user_roles where role = 'owner') <= 1 then
      raise exception 'the last owner role cannot be demoted';
    end if;
  end if;
  return new;
end;
$$;

create trigger user_roles_protect_owner
  before update or delete on public.user_roles
  for each row execute function public.protect_last_owner();

-- 6. Bookmarks are polymorphic; a bookmark that points nowhere makes the
--    "my bookmarks" page lie. Validate the target on insert.
create or replace function public.validate_bookmark_target()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.entity_type = 'ayah' then
    if not exists (select 1 from public.ayahs where id = new.entity_id::integer) then
      raise exception 'bookmark target ayah % does not exist', new.entity_id;
    end if;
  elsif new.entity_type = 'hadith' then
    if not exists (select 1 from public.hadiths where id = new.entity_id::uuid) then
      raise exception 'bookmark target hadith % does not exist', new.entity_id;
    end if;
  elsif new.entity_type = 'dua' then
    if not exists (select 1 from public.duas where id = new.entity_id::uuid) then
      raise exception 'bookmark target dua % does not exist', new.entity_id;
    end if;
  elsif new.entity_type = 'azkar_item' then
    if not exists (select 1 from public.azkar_items where id = new.entity_id::uuid) then
      raise exception 'bookmark target azkar item % does not exist', new.entity_id;
    end if;
  elsif new.entity_type = 'article' then
    if not exists (select 1 from public.articles where id = new.entity_id::uuid) then
      raise exception 'bookmark target article % does not exist', new.entity_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger bookmarks_validate_target
  before insert or update on public.bookmarks
  for each row execute function public.validate_bookmark_target();

-- 7. Review events record every transition; nothing else may write them by hand
--    with a status the workflow did not produce.
create or replace function public.require_reviewer_for_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'approved' then
    if new.reviewer_id is null then
      raise exception 'an approved review requires reviewer_id';
    end if;
    if new.reviewed_at is null then
      new.reviewed_at = now();
    end if;
  end if;
  return new;
end;
$$;

create trigger content_reviews_require_reviewer
  before insert or update on public.content_reviews
  for each row execute function public.require_reviewer_for_approval();
