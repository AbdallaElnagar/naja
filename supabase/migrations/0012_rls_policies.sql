-- NAJA - 0012: row level security. Default deny: RLS is enabled on every table
-- in the migration that creates it, and nothing is readable until a policy says so.

create or replace function public.is_staff(min_role text default 'support')
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles r
    where r.user_id = auth.uid()
      and case min_role
            when 'support'  then r.role in ('support','reviewer','editor','admin','owner')
            when 'reviewer' then r.role in ('reviewer','admin','owner')
            when 'editor'   then r.role in ('editor','admin','owner')
            when 'admin'    then r.role in ('admin','owner')
            when 'owner'    then r.role = 'owner'
          end
  );
$$;

create or replace function public.is_reviewer_for(scope_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.reviewers rv
    join public.profiles p on p.id = rv.profile_id
    where p.id = auth.uid()
      and (rv.active_to is null or rv.active_to >= current_date)
      and (scope_name = any (rv.scope) or 'all' = any (rv.scope))
  );
$$;

-- ---------------------------------------------------------------- identity
create policy profiles_select_own on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy profiles_select_staff on public.profiles
  for select to authenticated using (public.is_staff('support'));
create policy profiles_update_own on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy user_roles_select_own on public.user_roles
  for select to authenticated using (auth.uid() = user_id);
create policy user_roles_select_staff on public.user_roles
  for select to authenticated using (public.is_staff('support'));
create policy user_roles_write_admin on public.user_roles
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

create policy reviewers_select_public on public.reviewers
  for select to anon, authenticated using (is_public);
create policy reviewers_select_staff on public.reviewers
  for select to authenticated using (public.is_staff('support'));
create policy reviewers_write_admin on public.reviewers
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

-- ------------------------------------------------------------- provenance
create policy content_sources_select_public on public.content_sources
  for select to anon, authenticated using (true);
create policy content_sources_write_admin on public.content_sources
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

-- ------------------------------------------------------- imported corpora
-- Public read, no client write path at all: only service_role (the import
-- pipeline) writes these tables, and service_role bypasses RLS.
create policy surahs_select_public on public.surahs
  for select to anon, authenticated using (true);
create policy ayahs_select_public on public.ayahs
  for select to anon, authenticated using (true);
create policy quran_translation_editions_select_public on public.quran_translation_editions
  for select to anon, authenticated using (true);
create policy quran_translations_select_public on public.quran_translations
  for select to anon, authenticated using (true);
create policy tafsir_editions_select_public on public.tafsir_editions
  for select to anon, authenticated using (true);
create policy tafsir_select_public on public.tafsir
  for select to anon, authenticated using (true);
create policy reciters_select_public on public.reciters
  for select to anon, authenticated using (true);
create policy recitation_editions_select_public on public.recitation_editions
  for select to anon, authenticated using (true);
create policy audio_tracks_select_public on public.audio_tracks
  for select to anon, authenticated using (true);
create policy hadith_collections_select_public on public.hadith_collections
  for select to anon, authenticated using (true);
create policy hadith_chapters_select_public on public.hadith_chapters
  for select to anon, authenticated using (true);

-- ------------------------------------------------ curated, status-gated
create policy hadiths_select_published on public.hadiths
  for select to anon, authenticated using (status = 'published');
create policy hadiths_select_staff on public.hadiths
  for select to authenticated using (public.is_staff('support'));
create policy hadiths_write_staff on public.hadiths
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy hadith_translations_select_published on public.hadith_translations
  for select to anon, authenticated using (
    exists (select 1 from public.hadiths h where h.id = hadith_id and h.status = 'published'));
create policy hadith_translations_select_staff on public.hadith_translations
  for select to authenticated using (public.is_staff('support'));
create policy hadith_translations_write_staff on public.hadith_translations
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy hadith_grades_select_published on public.hadith_grades
  for select to anon, authenticated using (
    exists (select 1 from public.hadiths h where h.id = hadith_id and h.status = 'published'));
create policy hadith_grades_select_staff on public.hadith_grades
  for select to authenticated using (public.is_staff('support'));
create policy hadith_grades_write_staff on public.hadith_grades
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy hadith_references_select_published on public.hadith_references
  for select to anon, authenticated using (
    exists (select 1 from public.hadiths h where h.id = hadith_id and h.status = 'published'));
create policy hadith_references_select_staff on public.hadith_references
  for select to authenticated using (public.is_staff('support'));
create policy hadith_references_write_staff on public.hadith_references
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy azkar_categories_select_published on public.azkar_categories
  for select to anon, authenticated using (is_published);
create policy azkar_categories_select_staff on public.azkar_categories
  for select to authenticated using (public.is_staff('support'));
create policy azkar_categories_write_staff on public.azkar_categories
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy azkar_items_select_published on public.azkar_items
  for select to anon, authenticated using (status = 'published');
create policy azkar_items_select_staff on public.azkar_items
  for select to authenticated using (public.is_staff('support'));
create policy azkar_items_write_staff on public.azkar_items
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy azkar_item_translations_select_published on public.azkar_item_translations
  for select to anon, authenticated using (
    exists (select 1 from public.azkar_items i where i.id = item_id and i.status = 'published'));
create policy azkar_item_translations_select_staff on public.azkar_item_translations
  for select to authenticated using (public.is_staff('support'));
create policy azkar_item_translations_write_staff on public.azkar_item_translations
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy dua_categories_select_published on public.dua_categories
  for select to anon, authenticated using (is_published);
create policy dua_categories_select_staff on public.dua_categories
  for select to authenticated using (public.is_staff('support'));
create policy dua_categories_write_staff on public.dua_categories
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy duas_select_published on public.duas
  for select to anon, authenticated using (status = 'published');
create policy duas_select_staff on public.duas
  for select to authenticated using (public.is_staff('support'));
create policy duas_write_staff on public.duas
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy dua_translations_select_published on public.dua_translations
  for select to anon, authenticated using (
    exists (select 1 from public.duas d where d.id = dua_id and d.status = 'published'));
create policy dua_translations_select_staff on public.dua_translations
  for select to authenticated using (public.is_staff('support'));
create policy dua_translations_write_staff on public.dua_translations
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

-- ------------------------------------------------------------- editorial
create policy article_categories_select_public on public.article_categories
  for select to anon, authenticated using (true);
create policy article_categories_write_staff on public.article_categories
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy articles_select_published on public.articles
  for select to anon, authenticated using (status = 'published');
create policy articles_select_staff on public.articles
  for select to authenticated using (public.is_staff('support'));
create policy articles_write_staff on public.articles
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

create policy article_revisions_select_staff on public.article_revisions
  for select to authenticated using (public.is_staff('support'));
create policy article_revisions_write_staff on public.article_revisions
  for insert to authenticated with check (public.is_staff('editor'));

create policy content_reviews_select_staff on public.content_reviews
  for select to authenticated using (public.is_staff('support'));
create policy content_reviews_write_reviewer on public.content_reviews
  for all to authenticated using (public.is_staff('reviewer')) with check (public.is_staff('reviewer'));

create policy content_review_events_select_staff on public.content_review_events
  for select to authenticated using (public.is_staff('support'));
create policy content_review_events_select_public_corrections on public.content_review_events
  for select to anon, authenticated using (is_public_correction);
create policy content_review_events_insert_staff on public.content_review_events
  for insert to authenticated with check (public.is_staff('editor'));

create policy content_error_reports_insert_authenticated on public.content_error_reports
  for insert to authenticated with check (reported_by = auth.uid());
create policy content_error_reports_select_own on public.content_error_reports
  for select to authenticated using (reported_by = auth.uid());
create policy content_error_reports_select_staff on public.content_error_reports
  for select to authenticated using (public.is_staff('support'));
create policy content_error_reports_update_staff on public.content_error_reports
  for update to authenticated using (public.is_staff('support')) with check (public.is_staff('support'));

create policy islamic_occasions_select_public on public.islamic_occasions
  for select to anon, authenticated using (true);
create policy islamic_occasions_write_staff on public.islamic_occasions
  for all to authenticated using (public.is_staff('editor')) with check (public.is_staff('editor'));

-- ------------------------------------------------------------- user data
create policy user_preferences_own on public.user_preferences
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy bookmarks_own on public.bookmarks
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy reading_progress_own on public.reading_progress
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy reading_history_own on public.reading_history
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy worship_logs_own on public.worship_logs
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy user_goals_own on public.user_goals
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy prayer_preferences_own on public.prayer_preferences
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy notification_preferences_own on public.notification_preferences
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy device_tokens_own on public.device_tokens
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy device_tokens_select_staff on public.device_tokens
  for select to authenticated using (public.is_staff('support'));

create policy data_requests_own_insert on public.data_requests
  for insert to authenticated with check (auth.uid() = user_id);
create policy data_requests_own_select on public.data_requests
  for select to authenticated using (auth.uid() = user_id);
create policy data_requests_update_staff on public.data_requests
  for update to authenticated using (public.is_staff('support')) with check (public.is_staff('support'));

create policy prayer_calculation_methods_select_public on public.prayer_calculation_methods
  for select to anon, authenticated using (true);
create policy prayer_calculation_methods_write_admin on public.prayer_calculation_methods
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

-- --------------------------------------------------------- notifications
create policy notifications_select_active on public.notifications
  for select to anon, authenticated using (is_active);
create policy notifications_write_staff on public.notifications
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

create policy notification_campaigns_staff on public.notification_campaigns
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

create policy notification_deliveries_select_own on public.notification_deliveries
  for select to authenticated using (auth.uid() = user_id);
create policy notification_deliveries_select_staff on public.notification_deliveries
  for select to authenticated using (public.is_staff('support'));

-- ----------------------------------------------------------------- ops
create policy admin_audit_logs_select_admin on public.admin_audit_logs
  for select to authenticated using (public.is_staff('admin'));
create policy admin_audit_logs_insert_admin on public.admin_audit_logs
  for insert to authenticated with check (public.is_staff('admin'));

create policy app_settings_select_public on public.app_settings
  for select to anon, authenticated using (is_public);
create policy app_settings_select_staff on public.app_settings
  for select to authenticated using (public.is_staff('support'));
create policy app_settings_write_admin on public.app_settings
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

create policy feature_flags_select_public on public.feature_flags
  for select to anon, authenticated using (true);
create policy feature_flags_write_admin on public.feature_flags
  for all to authenticated using (public.is_staff('admin')) with check (public.is_staff('admin'));

create policy search_documents_select_public on public.search_documents
  for select to anon, authenticated using (true);
