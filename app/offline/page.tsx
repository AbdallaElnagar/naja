import Link from 'next/link';
import { dict, getLocale } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/page-header';

export const metadata = { title: 'بدون إنترنت' };

export default async function OfflinePage() {
  const locale = await getLocale();
  const t = dict(locale);
  const ar = locale === 'ar';
  return (
    <div className="flex flex-col items-start gap-3 py-10">
      <PageHeader title={ar ? 'أنت بدون إنترنت' : 'You are offline'} />
      <p className="max-w-xl text-sm text-muted-foreground">
        {ar
          ? 'الصفحة دي مش محفوظة على جهازك بعد. الصفحات اللي فتحتها قبل كده — والقرآن والأذكار لو نزّلتها — بتشتغل عادي بدون نت.'
          : 'This page is not stored on your device yet. Pages you opened before — and the Quran and azkar once downloaded — keep working offline.'}
      </p>
      <Link href="/" className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">
        {t['common.backHome']}
      </Link>
    </div>
  );
}
