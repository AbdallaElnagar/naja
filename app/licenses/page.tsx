import { getSource } from '@/lib/quran';
import { dict, getLocale } from '@/lib/i18n';
import { Card, CardContent } from '@/components/ui/card';

export const metadata = { title: 'المصادر والتراخيص' };

export default async function LicensesPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const source = await getSource();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t['sources.title']}</h1>
        <p className="text-sm text-muted-foreground">
          {t['sources.subtitle']}
        </p>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-2 pt-6 text-sm">
          <h2 className="text-base font-semibold">نص القرآن الكريم</h2>
          <p className="text-muted-foreground" dir="auto">{source.attribution_text}</p>
          <dl className="mt-2 grid gap-2 text-muted-foreground sm:grid-cols-2">
            <div>
              <dt className="text-foreground">الناشر</dt>
              <dd>{source.publisher}</dd>
            </div>
            <div>
              <dt className="text-foreground">الترخيص</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href={source.license_url}>
                  {source.license_name}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">النسخة</dt>
              <dd className="numerals-ltr">{source.version}</dd>
            </div>
            <div>
              <dt className="text-foreground">SHA-256</dt>
              <dd className="numerals-ltr break-all">{source.checksum_sha256}</dd>
            </div>
            <div>
              <dt className="text-foreground">تاريخ التحقق</dt>
              <dd className="numerals-ltr">{source.verified_at.slice(0, 10)}</dd>
            </div>
            <div>
              <dt className="text-foreground">الاستخدام التجاري</dt>
              <dd>{source.commercial_ok ? 'مسموح بالترخيص' : 'غير مسموح'} — المشروع مجاني بلا إعلانات</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
