-- NAJA - 0013: read models. security_invoker keeps the caller's RLS in force.

create or replace view public.v_user_streaks
with (security_invoker = true) as
select
  wl.user_id,
  wl.log_date,
  count(*) filter (where wl.completed) as completed_acts
from public.worship_logs wl
group by wl.user_id, wl.log_date;

create or replace view public.v_content_pending_review
with (security_invoker = true) as
select cr.id, cr.entity_type, cr.entity_id, cr.status, cr.reviewer_id, cr.reviewed_at, cr.notes
from public.content_reviews cr
where cr.status in ('pending', 'changes_requested');

create or replace view public.v_public_content
with (security_invoker = true) as
select 'article'::text as entity_type, a.id::text as entity_id, a.slug as key, a.title_ar as title, a.published_at
from public.articles a
where a.status = 'published'
union all
select 'hadith'::text, h.id::text, h.hadith_number, h.narrator_ar, h.updated_at
from public.hadiths h
where h.status = 'published'
union all
select 'azkar_item'::text, i.id::text, i.reference, null, i.updated_at
from public.azkar_items i
where i.status = 'published'
union all
select 'dua'::text, d.id::text, d.reference, null, d.updated_at
from public.duas d
where d.status = 'published';
