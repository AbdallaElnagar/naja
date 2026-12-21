import { listSurahs } from '@/lib/quran';
import { Badge } from '@/components/ui/badge';
import { dict, formatNumber, getLocale } from '@/lib/i18n';

export const metadata = { title: 'فهرس السور' };

export default async function QuranIndexPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const surahs = await listSurahs();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t['quran.title']}</h1>
        <p className="text-sm text-muted-foreground">
          <span className="numerals-ltr">{formatNumber(surahs.length, locale)}</span> {t['quran.subtitle']}
        </p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {surahs.map((surah) => (
          <li key={surah.id}>
            <a
              href={`/quran/${surah.id}`}
              className="flex items-center gap-3 rounded-lg bg-card p-3 shadow-soft transition-colors duration-150 ease-calm hover:bg-muted"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-sm text-muted-foreground numerals-ltr">
                {surah.id}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{surah.name_ar}</span>
                <span className="truncate text-xs text-muted-foreground" dir="ltr">
                  {surah.name_transliteration} · {surah.name_en}
                </span>
              </span>
              <Badge variant="outline" className="shrink-0 numerals-ltr">
                {surah.ayah_count}
              </Badge>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
