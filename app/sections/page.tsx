import { SectionGrid, SECTIONS } from '@/components/home/sections';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';

export const metadata = { title: 'كل الأقسام' };

export default async function SectionsPage() {
  const ar = (await getLocale()) === 'ar';
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 pb-2">
      <PageHeader title={ar ? 'كل الأقسام' : 'All sections'} />
      <SectionGrid cards={SECTIONS} ar={ar} />
    </div>
  );
}
