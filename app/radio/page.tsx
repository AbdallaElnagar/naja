import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { RadioClient } from '@/components/features/radio-client';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'راديو القرآن' };

export default async function Page() {
  const locale = await getLocale();
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <PageHeader title={locale === 'ar' ? 'راديو القرآن' : 'Quran radio'} />
      <RadioClient locale={locale} />
    </div>
  );
}
