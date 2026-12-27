import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAzkar } from '@/lib/azkar';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { AzkarStoreProvider } from '@/components/azkar/azkar-store';
import { AzkarReader } from '@/components/azkar/azkar-reader';

export const dynamicParams = false;
export async function generateStaticParams(){ const azkar=await getAzkar(); return azkar.categories.map(c=>({slug:c.slug})); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const azkar = await getAzkar();
  const category = azkar.categories.find((item) => item.slug === slug);
  return { title: category?.title ?? 'الأذكار' };
}

export default async function AzkarCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = dict(locale);
  const ar = locale === 'ar';
  const azkar = await getAzkar();
  const category = azkar.categories.find((item) => item.slug === slug);
  if (!category) notFound();

  return (
    <AzkarStoreProvider>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <Link href="/azkar" className="text-xs text-muted-foreground hover:text-foreground">
            {ar ? 'كل الأقسام' : 'All categories'}
          </Link>
          <span className="numerals-ltr text-xs text-muted-foreground">
            {formatNumber(category.items.length, locale)} {ar ? 'ذكر' : 'items'}
          </span>
        </div>
        <h1 className="text-title font-semibold">{category.title}</h1>
        <AzkarReader
          items={category.items.map((item) => ({
            id: item.id,
            text_ar: item.text_ar,
            reference: item.reference,
            grade: item.grade,
            attribution: item.attribution,
            source_url: item.source_url,
            repeat_count: item.repeat_count,
          }))}
          labels={{
            progressTemplate: ar ? '{done} من {total}' : '{done} of {total}',
            done: ar ? 'تم' : 'Done',
            source: t['azkar.source'],
            next: ar ? 'الذكر التالي' : 'Next',
            prev: ar ? 'الذكر السابق' : 'Previous',
            accountSaved: ar ? 'محفوظ في حسابك' : 'Saved to your account',
            deviceSaved: ar ? 'محفوظ على جهازك' : 'Saved on this device',
            reset: ar ? 'ابدأ القسم من جديد' : 'Start this category over',
          }}
        />
      </div>
    </AzkarStoreProvider>
  );
}
