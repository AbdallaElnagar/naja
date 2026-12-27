import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { quotes } from '@/lib/quotes';
import { QuoteCard } from '@/components/quotes/quote-card';

export const metadata: Metadata = { title: 'اقتباسات' };
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;

export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const { page } = await searchParams;
  const all = quotes();
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const current = Math.min(pages, Math.max(1, Number.parseInt(page ?? '1', 10) || 1));
  const from = (current - 1) * PAGE_SIZE;
  const shown = all.slice(from, from + PAGE_SIZE);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={ar ? 'اقتباسات' : 'Quotes'} />
      <p className="text-caption leading-6 text-muted-foreground">
        {ar
          ? `${formatNumber(all.length)} حديثاً قصيراً من HadeethEnc.com — النص والدرجة والتخريج كما نشروها، من غير أي تعديل.`
          : `${formatNumber(all.length)} short hadith from HadeethEnc.com, unmodified.`}
      </p>

      <ul className="flex flex-col gap-3">
        {shown.map((quote) => (
          <li key={quote.id}>
            <QuoteCard
              text={quote.text}
              grade={quote.grade}
              reference={quote.reference}
              copyLabel={ar ? 'انسخ' : 'Copy'}
              copiedLabel={ar ? 'اتنسخ' : 'Copied'}
            />
          </li>
        ))}
      </ul>

      {pages > 1 ? (
        <nav className="flex items-center justify-between gap-3 text-caption" aria-label={ar ? 'الصفحات' : 'Pages'}>
          {current > 1 ? (
            <Link href={`/quotes?page=${current - 1}`} className="rounded-full border border-border px-3 py-1.5">{ar ? 'السابق' : 'Previous'}</Link>
          ) : <span />}
          <span className="numerals-ltr text-muted-foreground">
            {formatNumber(from + 1)}–{formatNumber(from + shown.length)} / {formatNumber(all.length)}
          </span>
          {current < pages ? (
            <Link href={`/quotes?page=${current + 1}`} className="rounded-full border border-border px-3 py-1.5">{ar ? 'التالي' : 'Next'}</Link>
          ) : <span />}
        </nav>
      ) : null}
    </div>
  );
}
