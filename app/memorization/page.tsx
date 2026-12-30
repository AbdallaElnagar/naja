import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { MemorizationClient } from '@/components/features/memorization-client';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'الحفظ والمراجعة' };

export default async function Page() {
  const locale = await getLocale();
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <PageHeader title={locale === 'ar' ? 'الحفظ والمراجعة' : 'Memorization & review'} />
      <MemorizationClient locale={locale} />
    </div>
  );
}
