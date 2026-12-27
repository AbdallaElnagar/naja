import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { CalendarClient } from '@/components/features/calendar-client';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'التقويم الهجري' };

export default async function CalendarPage() {
  const locale = await getLocale();
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <PageHeader title={locale === 'ar' ? 'التقويم الهجري' : 'Hijri calendar'} />
      <CalendarClient locale={locale} />
    </div>
  );
}
