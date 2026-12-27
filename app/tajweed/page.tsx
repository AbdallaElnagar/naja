import Link from 'next/link';
import { getLocale } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/page-header';
import { TajweedLessons } from '@/components/tajweed/tajweed-lessons';

export const metadata = { title: 'تعليم التجويد' };

export default async function TajweedIndexPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  return (
    <div className="flex flex-col gap-4 pb-24">
      <PageHeader title={ar ? 'تعليم التجويد' : 'Learn tajweed'} />
      <p className="text-sm leading-7 text-muted-foreground">
        {ar
          ? 'دروس مرتبة في أحكام التجويد برواية حفص عن عاصم: شرح مختصر ومثال من القرآن وخطأ شائع وسؤال في آخر كل درس. التجويد يُؤخذ بالتلقي والمشافهة، فاجعل هذه الدروس مدخلًا واسمع وطبّق مع المصحف المجود والمصحف الملون.'
          : 'Ordered tajweed lessons (Hafs) with examples and a quiz per lesson.'}
      </p>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link href="/tajweed/1" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {ar ? 'المصحف الملون بأحكام التجويد — 604 صفحة' : 'Colour-coded tajweed mushaf'}
        </Link>
        <Link href="/mujawwad" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {ar ? 'المصحف المجود — سماع وتطبيق' : 'Mujawwad recitation'}
        </Link>
        <Link href="/tajweed/matn/tuhfat-al-atfal" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {ar ? 'متن تحفة الأطفال والغلمان — كاملًا' : 'Tuhfat al-Atfal (full matn)'}
        </Link>
        <Link href="/tajweed/matn/al-jazariyya" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {ar ? 'متن المقدمة الجزرية — كاملًا' : 'Al-Jazariyya (full matn)'}
        </Link>
      </div>
      <TajweedLessons />
      <p className="text-caption leading-6 text-muted-foreground">
        {ar
          ? 'ملخصات الدروس مكتوبة لنجا على قواعد التجويد المستقرة في المتون الكلاسيكية (تحفة الأطفال والمقدمة الجزرية). ألوان المصحف من Quran.ws بترخيص CC BY 4.0.'
          : 'Lesson summaries written for Naja from the classical tajweed rules; mushaf colours from Quran.ws (CC BY 4.0).'}
      </p>
    </div>
  );
}
