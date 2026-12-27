'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { QuoteCard } from '@/components/quotes/quote-card';
import { formatNumber } from '@/lib/numbers';
import type { Quote } from '@/lib/quotes';
const PAGE_SIZE = 20;
function Pager({ all, ar }: { all: Quote[]; ar: boolean }) {
  const page = useSearchParams().get('page');
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const current = Math.min(pages, Math.max(1, Number.parseInt(page ?? '1', 10) || 1));
  const from = (current - 1) * PAGE_SIZE;
  const shown = all.slice(from, from + PAGE_SIZE);
  return (<>
    <ul className="flex flex-col gap-3">{shown.map((quote) => (
      <li key={quote.id}><QuoteCard text={quote.text} grade={quote.grade} reference={quote.reference} copyLabel={ar ? 'انسخ' : 'Copy'} copiedLabel={ar ? 'اتنسخ' : 'Copied'} /></li>
    ))}</ul>
    {pages > 1 ? (<nav className="flex items-center justify-between gap-3 text-caption" aria-label={ar ? 'الصفحات' : 'Pages'}>
      {current > 1 ? <Link href={`/quotes?page=${current - 1}`} className="rounded-full border border-border px-3 py-1.5">{ar ? 'السابق' : 'Previous'}</Link> : <span />}
      <span className="numerals-ltr text-muted-foreground">{formatNumber(from + 1)}–{formatNumber(from + shown.length)} / {formatNumber(all.length)}</span>
      {current < pages ? <Link href={`/quotes?page=${current + 1}`} className="rounded-full border border-border px-3 py-1.5">{ar ? 'التالي' : 'Next'}</Link> : <span />}
    </nav>) : null}
  </>);
}
export function QuotesPager(props: { all: Quote[]; ar: boolean }) {
  return <Suspense fallback={null}><Pager {...props} /></Suspense>;
}
