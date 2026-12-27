import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { MatnReader } from '@/components/tajweed/matn-reader';
import { TAJWEED_MATNS, matnVerseCount } from '@/lib/tajweed-matns';

export function generateStaticParams() {
  return TAJWEED_MATNS.map((matn) => ({ slug: matn.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const matn = TAJWEED_MATNS.find((item) => item.slug === slug);
  return { title: matn ? matn.title : 'متن التجويد' };
}

export default async function MatnPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const matn = TAJWEED_MATNS.find((item) => item.slug === slug);
  if (!matn) notFound();
  return (
    <div className="flex flex-col gap-4 pb-24">
      <PageHeader title={matn.title} />
      <p className="text-sm leading-7 text-muted-foreground">
        {matn.author} — {matn.intro} النص كاملًا ({matnVerseCount(matn)} بيتًا) بأبوابه وترقيم أبياته، ويُقرأ من غير نت.
      </p>
      <p className="text-center font-quran text-xl leading-[2]" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</p>
      <MatnReader matn={matn} />
      <p className="text-caption leading-6 text-muted-foreground">
        متن تراثي في الملك العام. قوبل النص على نسخة منشورة:{' '}
        <a href={matn.source} target="_blank" rel="noreferrer" className="text-accent-ink underline">المصدر</a>
      </p>
    </div>
  );
}
