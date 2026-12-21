import { ArrowLeft, BookOpen, Compass, MoonStar, ShieldCheck, Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ContinueReading } from '@/components/quran/continue-reading';
import { HomePrayerSummary } from '@/components/prayer/home-prayer-summary';
import { ayahAt, getSource, listSurahs } from '@/lib/quran';
import { azkarAt, getAzkar } from '@/lib/azkar';
import { dayIndex } from '@/lib/daily';
import { dict, formatNumber, getLocale } from '@/lib/i18n';

// The locale comes from a cookie and the "of the day" picks change daily, so the
// page is rendered per request; the data itself is read from memory snapshots.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const locale = await getLocale();
  const t = dict(locale);

  const surahs = await listSurahs();
  const ayahCount = surahs.reduce((sum, s) => sum + s.ayah_count, 0);
  const azkar = await getAzkar();
  const source = await getSource();

  const verse = await ayahAt(dayIndex(6236));
  const hadith = await azkarAt(dayIndex(azkar.counts.items, new Date()) * 2);
  const dhikr = await azkarAt(dayIndex(azkar.counts.items, new Date()) * 2 + 1);

  const rtl = locale === 'ar';

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col items-start gap-4 pt-2">
        <Badge variant="accent">{rtl ? 'المرحلة 1' : 'Phase 1'}</Badge>
        <h1 className="max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">{t['home.title']}</h1>
        <p className="max-w-2xl text-muted-foreground">{t['home.subtitle']}</p>
        <ContinueReading labels={{ continue: t['home.continueReading'], start: t['home.startReading'] }} />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {verse ? (
          <Card className="lg:col-span-2">
            <CardContent className="flex flex-col gap-4 pt-6">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="size-4 text-accent-ink" />
                  {t['home.verseOfDay']}
                </span>
                <Badge variant="muted">
                  {rtl ? 'سورة' : 'Surah'} {verse.surah.name_ar}
                </Badge>
              </div>
              <p className="quran-text !text-[26px] !leading-[48px]">{verse.ayah.text_uthmani}</p>
              <a
                href={`/quran/${verse.surah.id}#ayah-${verse.ayah.ayah_number}`}
                className="inline-flex items-center gap-1 self-start text-sm text-accent-ink underline decoration-accent/50 underline-offset-4"
              >
                {t['home.readVerse']}
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
              </a>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardContent className="flex flex-col gap-3 pt-6">
            <span className="flex items-center gap-2 text-sm font-medium">
              <MoonStar className="size-4 text-accent-ink" />
              {t['home.prayerSummary']}
            </span>
            <HomePrayerSummary
              locale={locale}
              labels={{ setLocation: t['home.setLocation'], open: t['home.openPrayer'] }}
            />
          </CardContent>
        </Card>

        {hadith ? (
          <Card className="lg:col-span-3">
            <CardContent className="flex flex-col gap-3 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">{t['home.hadithOfDay']}</span>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{hadith.item.grade}</Badge>
                  {hadith.item.attribution ? <span>{hadith.item.attribution}</span> : null}
                </div>
              </div>
              <p className="text-[1.0625rem] leading-9">{hadith.item.text_ar}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="line-clamp-2">{hadith.item.reference}</span>
                <a
                  href={hadith.item.source_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-accent-ink underline decoration-accent/50 underline-offset-4"
                >
                  {t['azkar.source']}
                </a>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {dhikr ? (
          <Card className="lg:col-span-3">
            <CardContent className="flex flex-col gap-3 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">{t['home.dhikrOfDay']}</span>
                <Badge variant="muted">{dhikr.category.title}</Badge>
              </div>
              <p className="text-[1.0625rem] leading-9">{dhikr.item.text_ar}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant="outline">{dhikr.item.grade}</Badge>
                <span className="line-clamp-2">{dhikr.item.reference}</span>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t['home.quickAccess']}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: '/quran', label: t['home.openQuran'], icon: BookOpen },
            { href: '/azkar', label: t['home.openAzkar'], icon: MoonStar },
            { href: '/qibla', label: t['home.openQibla'], icon: Compass },
            { href: '/licenses', label: t['nav.sources'], icon: ShieldCheck },
          ].map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-lg bg-card p-4 text-sm shadow-soft transition-colors duration-150 ease-calm hover:bg-muted"
            >
              <span className="grid size-9 place-items-center rounded-md bg-muted text-accent-ink">
                <Icon className="size-4" />
              </span>
              {label}
            </a>
          ))}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <CardTitle className="text-3xl numerals-ltr">{formatNumber(surahs.length, locale)}</CardTitle>
            <CardDescription>{t['home.count.surahs']}</CardDescription>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <CardTitle className="text-3xl numerals-ltr">{formatNumber(ayahCount, locale)}</CardTitle>
            <CardDescription>{t['home.count.ayahs']}</CardDescription>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <CardTitle className="text-3xl numerals-ltr">{formatNumber(azkar.counts.items, locale)}</CardTitle>
            <CardDescription>{t['home.count.azkar']}</CardDescription>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="size-4 text-success" />
            {t['home.provenance']}
          </div>
          <dl className="grid gap-2 text-muted-foreground sm:grid-cols-2">
            <div className="flex gap-2">
              <dt className="text-foreground">{rtl ? 'المصدر:' : 'Source:'}</dt>
              <dd>{source.name}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-foreground">{rtl ? 'الترخيص:' : 'Licence:'}</dt>
              <dd>{source.license_name}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-foreground">{rtl ? 'النسخة:' : 'Version:'}</dt>
              <dd className="numerals-ltr">{source.version}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-foreground">SHA-256:</dt>
              <dd className="numerals-ltr break-all">{source.checksum_sha256.slice(0, 32)}…</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
