import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { RemindersClient } from '@/components/features/reminders-client';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'إضافة تذكير' };

export default async function Page() {
  const locale = await getLocale();
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <PageHeader title={locale === 'ar' ? 'إضافة تذكير' : 'Reminders'} />
      <RemindersClient locale={locale} />
    </div>
  );
}
