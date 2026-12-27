import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPage } from '@/lib/quran';
import { tajweedWords, type TajweedCategory } from '@/lib/tajweed';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';


const COLOURS: Record<TajweedCategory, string> = {
  madd: 'text-[#c0392b]',
  ghunnah: 'text-[#1f8a4c]',
  ikhfa: 'text-[#b9770e]',
  idgham: 'text-[#7d3c98]',
  iqlab: 'text-[#2471a3]',
  qalqalah: 'text-[#117a65]',
  tafkheem: 'text-[#8d6e63]',
  silent: 'text-muted-foreground',
  other: 'text-foreground',
};

const LEGEND: { key: TajweedCategory; ar: string; en: string }[] = [
  { key: 'madd', ar: 'مد', en: 'Madd' },
  { key: 'ghunnah', ar: 'غنة', en: 'Ghunnah' },
  { key: 'ikhfa', ar: 'إخفاء', en: 'Ikhfa' },
  { key: 'idgham', ar: 'إدغام', en: 'Idgham' },
  { key: 'iqlab', ar: 'إقلاب', en: 'Iqlab' },
  { key: 'qalqalah', ar: 'قلقلة', en: 'Qalqalah' },
  { key: 'tafkheem', ar: 'تفخيم', en: 'Tafkheem' },
  { key: 'silent', ar: 'حذف/وصل', en: 'Silent' },
];

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const { n } = await params;
  return { title: `مصحف التجويد — صفحة ${n}` };
}

export const dynamicParams = false;
export function generateStaticParams() { return Array.from({length:604},(_,i)=>({n:String(i+1)})); }
export default async function TajweedPage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const pageNumber = Number(n);
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) notFound();
  const page = await getPage(pageNumber);
  if (!page) notFound();

  const locale = await getLocale();
  const ar = locale === 'ar';

  return (
    <article className="flex flex-col gap-4 pb-32">
      <header className="flex items-center justify-between gap-2">
        <Link href={pageNumber > 1 ? `/tajweed/${pageNumber - 1}` : '/quran'} className="rounded-full border border-border px-3 py-1.5 text-caption">
          {ar ? 'السابق' : 'Previous'}
        </Link>
        <span className="numerals-ltr text-caption text-muted-foreground">
          {formatNumber(pageNumber)} / 604
        </span>
        <Link href={pageNumber < 604 ? `/tajweed/${pageNumber + 1}` : '/quran'} className="rounded-full border border-border px-3 py-1.5 text-caption">
          {ar ? 'التالي' : 'Next'}
        </Link>
      </header>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        {page.ayahs.map((ayah) => (
          <p key={ayah.id} className="quran-text text-[23px] leading-[2.1] [text-align:justify] [text-justify:kashida] [word-spacing:0.12em]" dir="rtl">
            {tajweedWords(ayah.surah_id, ayah.ayah_number).map((run, index) => (
              <span key={index} className={run.category ? COLOURS[run.category] : undefined}>
                {run.text}
              </span>
            ))}
          </p>
        ))}
      </div>

      <section className="flex flex-wrap gap-2 text-caption">
        {LEGEND.map((item) => (
          <span key={item.key} className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1">
            <span className={`size-2.5 rounded-full bg-current ${COLOURS[item.key]}`} aria-hidden />
            {ar ? item.ar : item.en}
          </span>
        ))}
      </section>

      <p className="text-caption leading-6 text-muted-foreground">
        {ar
          ? 'التجويد من Quran.ws — بيانات CC BY 4.0 مع تنازل عن النسبة داخل المنتج. النص والعلامات من نفس النسخة (عثماني حفص).'
          : 'Tajweed from Quran.ws — CC BY 4.0 with attribution waived inside products.'}
      </p>
    </article>
  );
}
