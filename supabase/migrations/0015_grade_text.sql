-- NAJA - 0015: keep the source's own grading wording.
--
-- hadith_grade is a small enum (authentic/hasan/weak/disputed). Publishers use
-- finer wording ("حسن بشواهده", "صحيح لغيره"). Mapping those onto the enum is a
-- scholarly judgement, so the raw wording is stored in grade_text and the enum is
-- filled only when it maps exactly. A grade row must carry at least one of them.

alter table public.hadith_grades alter column grade drop not null;
alter table public.hadith_grades add column grade_text text;

alter table public.hadith_grades
  add constraint hadith_grades_has_grade
  check (grade is not null or (grade_text is not null and btrim(grade_text) <> ''));

comment on column public.hadith_grades.grade_text is
  'The publisher''s own grading wording, verbatim. Never replaced by the enum value.';
