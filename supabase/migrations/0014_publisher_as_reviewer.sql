-- NAJA - 0014: the publisher of a licensed corpus is its reviewer of record.
--
-- Imported (T0) content is not authored by NAJA: the publisher verified it, and
-- NAJA verified the licence, the checksum and the version. The publish gate must
-- still keep the difference visible, so a bypass is only allowed for imported
-- entity types whose source is flagged publisher_is_reviewer, and every bypass
-- writes an append-only content_review_events row saying who reviewed and why.

alter table public.content_sources
  add column publisher_is_reviewer boolean not null default false;

comment on column public.content_sources.publisher_is_reviewer is
  'true when this source''s publisher is the reviewer of record for content imported from it. Lets T0 imports publish without a NAJA reviewer, and forces a publisher_review event row. Never true for a source NAJA authors against.';

create or replace function public.enforce_review_gate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  entity         text := tg_argv[0];
  imported_type  boolean := tg_argv[0] in ('hadith', 'azkar_item', 'dua');
  publisher_ok   boolean := false;
  source_key     text;
begin
  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published') then

    if imported_type and new.source_id is not null then
      select cs.publisher_is_reviewer, cs.key
        into publisher_ok, source_key
        from public.content_sources cs
       where cs.id = new.source_id;
    end if;

    if publisher_ok then
      insert into public.content_review_events
        (entity_type, entity_id, action, actor_role, to_status, note)
      values
        (entity, new.id, 'publisher_review', 'publisher', 'approved',
         format('imported verbatim from licensed source %s: the publisher is the reviewer of record, not a NAJA reviewer', source_key));
      return new;
    end if;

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
