import { ExternalLink } from 'lucide-react';
import { getAzkar } from '@/lib/azkar';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AzkarList } from '@/components/azkar/azkar-list';

export const metadata = { title: 'الأذكار' };

export default async function AzkarPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const azkar = await getAzkar();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t['azkar.title']}</h1>
        <p className="text-sm text-muted-foreground">
          {locale === 'ar' ? (
            <>
              <span className="numerals-ltr">{formatNumber(azkar.counts.items, locale)}</span> ذكرًا في{' '}
              <span className="numerals-ltr">{formatNumber(azkar.counts.categories, locale)}</span> أبواب، منقولة حرفيًا من{' '}
              {azkar.source.name} مع درجة الحديث ومرجعه في كل ذكر.
            </>
          ) : (
            <>
              <span className="numerals-ltr">{formatNumber(azkar.counts.items, locale)}</span> azkar in{' '}
              <span className="numerals-ltr">{formatNumber(azkar.counts.categories, locale)}</span> categories, reproduced
              verbatim from {azkar.source.name} with each item&apos;s grade and reference.
            </>
          )}
        </p>
      </div>

      <AzkarList
        categories={azkar.categories.map((category) => ({
          id: category.id,
          title: category.title,
          items: category.items.map((item) => ({
            id: item.id,
            text_ar: item.text_ar,
            reference: item.reference,
            grade: item.grade,
            attribution: item.attribution,
            source_url: item.source_url,
            repeat_count: item.repeat_count,
          })),
        }))}
        labels={{
          wird: locale === 'ar' ? 'ورد اليوم' : "Today's wird",
          progressTemplate: locale === 'ar' ? '{done} من {total}' : '{done} of {total}',
          done: locale === 'ar' ? 'تم' : 'Done',
          next: locale === 'ar' ? 'الذكر التالي' : 'Next',
          prev: locale === 'ar' ? 'الذكر السابق' : 'Previous',
          complete: locale === 'ar' ? 'خلّصت الورد' : 'Wird complete',
          tap: locale === 'ar' ? 'اضغط للعدّ' : 'Tap to count',
          accountSaved: locale === 'ar' ? 'محفوظ في حسابك' : 'Saved to your account',
          deviceSaved: locale === 'ar' ? 'محفوظ على جهازك' : 'Saved on this device',
          source: t['azkar.source'],
          reset: locale === 'ar' ? 'ابدأ الورد من جديد' : 'Start the wird over',
        }}
      />

      <footer className="rounded-lg bg-muted/60 p-4 text-xs leading-6 text-muted-foreground" dir="auto">
        {azkar.source.attribution_text}
      </footer>
    </div>
  );
}
