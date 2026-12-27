import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { quotes } from '@/lib/quotes';
import { QuotesPager } from '@/components/quotes/quotes-pager';

export const metadata: Metadata = { title: 'اقتباسات' };

export default async function QuotesPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const all = quotes();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={ar ? 'اقتباسات' : 'Quotes'} />
      <p className="text-caption leading-6 text-muted-foreground">
        {ar
          ? `${formatNumber(all.length)} حديثاً قصيراً من HadeethEnc.com — النص والدرجة والتخريج كما نشروها، من غير أي تعديل.`
          : `${formatNumber(all.length)} short hadith from HadeethEnc.com, unmodified.`}
      </p>

      <QuotesPager all={all} ar={ar} />
    </div>
  );
}
