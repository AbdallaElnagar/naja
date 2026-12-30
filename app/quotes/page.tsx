import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { quotes } from '@/lib/quotes';
import { QuotesPager } from '@/components/quotes/quotes-pager';

export const metadata: Metadata = { title: 'رسالة اليوم' };

export default async function QuotesPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const all = quotes();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={ar ? 'رسالة اليوم' : 'Daily Message'} />
      <p className="text-caption leading-6 text-muted-foreground">
        {ar
          ? `${formatNumber(all.length)} رسالة دينية محفزة تذكّرك بالعبادة وتقرّبك من ربنا — كلام تذكيري من نَجا، مش أحاديث منسوبة للنبي ﷺ. الأحاديث الموثقة بمصادرها في قسم الأحاديث.`
          : `${formatNumber(all.length)} motivational faith reminders from Naja — original reminder wording, not hadith attributed to the Prophet ﷺ. Sourced hadith is in the Hadith section.`}
      </p>

      <QuotesPager all={all} ar={ar} />
    </div>
  );
}
