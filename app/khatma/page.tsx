import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { KhatmaClient } from '@/components/features/khatma-client';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'الختمة' };

export default async function Page() {
  const locale = await getLocale();
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <PageHeader title={locale === 'ar' ? 'الختمة' : 'Khatma'} />
      <KhatmaClient locale={locale} />
    </div>
  );
}
