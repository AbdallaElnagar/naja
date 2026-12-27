import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { dict, getLocale } from '@/lib/i18n';
import { QuranSearchClient } from '@/components/quran/quran-search-client';
export const metadata: Metadata = { title: 'بحث في القرآن' };
export default async function QuranSearchPage() {
  const locale = await getLocale();
  const t = dict(locale);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link href="/quran" className="text-xs text-muted-foreground hover:text-foreground">{t['quran.backToIndex']}</Link>
        <PageHeader title={t['search.title']} />
      </div>
      <QuranSearchClient labels={{ title:t['search.title'], placeholder:t['search.placeholder'], submit:t['search.submit'], tooShort:t['search.tooShort'], results:t['search.results'], showing:t['search.showing'], empty:t['search.empty'], surahOf:t['quran.surahOf'], ayahs:t['quran.ayahs'], open:t['search.open'] }} />
    </div>
  );
}
