import { getLocale } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/page-header';
import { AmjadLessons } from '@/components/lessons/amjad-lessons';
import { AMJAD_CHANNEL_URL, AMJAD_SITE_URL } from '@/lib/amjad-samir';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'دروس الشيخ أمجد سمير' };

export default async function LessonsPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  return (
    <div className="flex flex-col gap-4 pb-24">
      <PageHeader title={ar ? 'دروس الشيخ أمجد سمير' : 'Sheikh Amjad Samir lessons'} />
      <p className="text-sm leading-7 text-muted-foreground">
        {ar
          ? 'خطة يومية من سلاسل الشيخ أمجد سمير على قناته الرسمية: تدبّر، وتزكية، وآداب، وفقه. درس كل يوم، وعلّم على ما شاهدته ليتابع تقدّمك وسلسلة أيامك على جهازك.'
          : 'A daily plan from Sheikh Amjad Samir’s series on his official channel: reflection, purification, manners and fiqh. One lesson a day; mark what you watched to track your progress and streak on this device.'}
      </p>
      <AmjadLessons locale={locale} />
      <p className="text-caption leading-6 text-muted-foreground">
        {ar ? (
          <>
            كل الدروس من القناة الرسمية للشيخ على يوتيوب وتُشغَّل منها مباشرة، ولا تُنسخ ولا تُعاد
            استضافتها في نَجا. تابع الجديد على{' '}
            <a href={AMJAD_CHANNEL_URL} target="_blank" rel="noreferrer" className="text-accent-ink underline decoration-accent/40 underline-offset-4">
              القناة الرسمية
            </a>{' '}
            أو{' '}
            <a href={AMJAD_SITE_URL} target="_blank" rel="noreferrer" className="text-accent-ink underline decoration-accent/40 underline-offset-4">
              موقع الشيخ
            </a>
            .
          </>
        ) : (
          <>
            All lessons come from the sheikh’s official YouTube channel and play from there; nothing is
            copied or re-hosted in Naja. Follow new lessons on the{' '}
            <a href={AMJAD_CHANNEL_URL} target="_blank" rel="noreferrer" className="text-accent-ink underline decoration-accent/40 underline-offset-4">
              official channel
            </a>{' '}
            or{' '}
            <a href={AMJAD_SITE_URL} target="_blank" rel="noreferrer" className="text-accent-ink underline decoration-accent/40 underline-offset-4">
              his site
            </a>
            .
          </>
        )}
      </p>
    </div>
  );
}
