import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getSource } from '@/lib/quran';
import { PageHeader } from '@/components/ui/page-header';
import { dict, getLocale } from '@/lib/i18n';
import { Card, CardContent } from '@/components/ui/card';

export const metadata = { title: 'المصادر والتراخيص' };


/** The Seerah book's own metadata, so what is shown is what ships. */
function seerahMeta(): { book: string; author: string; rights: string; text_source: string; text_source_url: string; compared_with: string; compared_with_url: string; edition: string; verification: string } | null {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', 'seerah', 'seerah.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** The tafsir bundle's own metadata, so the version shown is the one shipped. */
function tafsirMeta(): { title_ar: string; publisher: string; version: string; source_url: string; terms: string } | null {
  try {
    return JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', 'tafsir', 'saadi.json'), 'utf8'));
  } catch {
    return null;
  }
}

export default async function LicensesPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const source = await getSource();
  const tafsir = tafsirMeta();
  const seerah = seerahMeta();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <PageHeader title={t['sources.title']} />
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

      <Card>
        <CardContent className="flex flex-col gap-2 pt-6 text-sm">
          <h2 className="text-base font-semibold">الأذكار والأحاديث</h2>
          <p className="text-muted-foreground" dir="auto">
            أذكار الصباح وأذكار المساء: حصن المسلم — سعيد بن علي بن وهف القحطاني، البابان 28 و29. النص والتخريج
            منقولان كما هما من نسخة hisnalmuslem.com. باقي الأذكار والأحاديث: HadeethEnc.com مع التخريج والدرجة
            كما نشرها.
          </p>
          <dl className="mt-2 grid gap-2 text-muted-foreground sm:grid-cols-2">
            <div>
              <dt className="text-foreground">حصن المسلم</dt>
              <dd>
                <a
                  className="text-accent-ink underline underline-offset-4"
                  href="https://hisnalmuslem.com/%D8%A3%D8%B0%D9%83%D8%A7%D8%B1-%D8%A7%D9%84%D8%B5%D8%A8%D8%A7%D8%AD/"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  الباب 28 — أذكار الصباح
                </a>
                <span className="mx-1 text-muted-foreground/60">·</span>
                <a
                  className="text-accent-ink underline underline-offset-4"
                  href="https://hisnalmuslem.com/%D8%A3%D8%B0%D9%83%D8%A7%D8%B1-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%A1/"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  الباب 29 — أذكار المساء
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">شروط الاستخدام</dt>
              <dd>نسبة المصدر فقط — الموقع لا يذكر شروط استخدام، ولم تُنسب إليه أي شروط من عندنا.</dd>
            </div>
            <div>
              <dt className="text-foreground">HadeethEnc</dt>
              <dd>
                <a
                  className="text-accent-ink underline underline-offset-4"
                  href="https://hadeethenc.com"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  hadeethenc.com
                </a>
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-2 pt-6 text-sm">
          <h2 className="text-base font-semibold">أسطر المصحف</h2><p className="text-muted-foreground" dir="auto">تقسيم أسطر صفحات مصحف المدينة (15 سطر) من بيانات Quran.com API.</p></CardContent></Card><Card><CardContent className="flex flex-col gap-2 pt-6 text-sm"><h2 className="text-base font-semibold">نغمات التذكير</h2>
          <p className="text-muted-foreground" dir="auto">
            نغمات قصيرة (نقرة واحدة، بدون موسيقى) للتذكيرات: أذكار الصباح والمساء، الورد اليومي، وقبل
            النوم، وتذكير عام. كلها CC0 1.0 (ملك عام) من Wikimedia Commons، والنسبة مذكورة هنا للأمانة.
          </p>
          <dl className="mt-2 grid gap-2 text-muted-foreground sm:grid-cols-2">
            <div>
              <dt className="text-foreground">سبحان الله — صوت بشري — CC BY-SA</dt>
              <dd>تسجيل من Wikimedia Commons، بدون موسيقى.</dd>
            </div>
            <div>
              <dt className="text-foreground">تكبير (الله أكبر) — Assem khidhr — CC BY-SA 4.0</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Ar-eg-%D8%A7%D9%84%D9%84%D9%87_%D8%A3%D9%83%D8%A8%D8%B1.oga" target="_blank" rel="noreferrer noopener">
                  Ar-eg-الله أكبر — Wikimedia Commons
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">أذكار — جرس</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Gong_or_bell_vibrant_(short).ogg" target="_blank" rel="noreferrer noopener">
                  Gong or bell vibrant (short) — PDSounds
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">الورد — جونج</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Gong55.ogg" target="_blank" rel="noreferrer noopener">
                  Gong55 — stephan
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">قبل النوم — ناقوس هوائي</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Windglockenspiel.Koshi.ogg" target="_blank" rel="noreferrer noopener">
                  Windglockenspiel Koshi — Membeth
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">تذكير عام — دياپازون</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Tuning-fork-440Hz.ogg" target="_blank" rel="noreferrer noopener">
                  Tuning fork 440 Hz — jmuehlhans
                </a>
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-2 pt-6 text-sm">
          <h2 className="text-base font-semibold">تسجيلات الأذان</h2>
          <p className="text-muted-foreground" dir="auto">
            أصوات يختار منها المستخدم من Wikimedia Commons ومصادر مفتوحة للتطبيقات الإسلامية. النسخ في التطبيق
            مضغوطة وموحّدة مستوى الصوت عن الأصل.
          </p>
          <dl className="mt-2 grid gap-2 text-muted-foreground sm:grid-cols-2">
            <div>
              <dt className="text-foreground">أذان هادئ — Adam-synagda — CC0 1.0</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg" target="_blank" rel="noreferrer noopener">
                  Beautiful adhan — Wikimedia Commons
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">أذان الحرم المكي — Seyfula Islam — CC BY 3.0</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm" target="_blank" rel="noreferrer noopener">
                  Adhan, Great Mosque of Mecca — Wikimedia Commons
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">أذان المسجد النبوي — ejaz215 — CC BY 3.0</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg" target="_blank" rel="noreferrer noopener">
                  Call to prayer from the Prophet&apos;s Mosque — Wikimedia Commons
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">أذان الشيخ نصر الدين طوبار (الفجر)</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://github.com/Kiwifu/adhan-mp3" target="_blank" rel="noreferrer noopener">
                  adhan-mp3 — حر للتطبيقات الإسلامية
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">أذان الشيخ محمد جازي عبدالله</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://youtu.be/3z72UYe3Hh0" target="_blank" rel="noreferrer noopener">
                  قناة الشيخ الرسمية على يوتيوب — أُضيف بناءً على تأكيد صاحب التطبيق أن الشيخ تركه دون حقوق
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">صوت تحفة الأطفال والجزرية</dt>
              <dd>قراءة صوتية مولّدة آليًا لأبيات المتنين التراثيين في الملك العام، مضمّنة في التطبيق للاستماع من غير نت.</dd>
            </div>
            <div>
              <dt className="text-foreground">السيرة النبوية — أحمد عامر</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://anchor.fm/s/b9963fd4/podcast/rss" target="_blank" rel="noreferrer noopener">
                  البودكاست الرسمي — الحلقات تُبث وتُنزَّل من مصدرها على جهاز المستخدم ولا تُستضاف في التطبيق
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-foreground">أذان عاقب عزيز — Aaqib Azeez — CC0 1.0</dt>
              <dd>
                <a className="text-accent-ink underline underline-offset-4" href="https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3" target="_blank" rel="noreferrer noopener">
                  The Adhan — Aaqib Azeez — Wikimedia Commons
                </a>
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      {tafsir ? (
        <Card>
          <CardContent className="flex flex-col gap-2 pt-6 text-sm">
            <h2 className="text-base font-semibold">{tafsir.title_ar}</h2>
            <dl className="mt-2 grid gap-2 text-muted-foreground sm:grid-cols-2">
              <div>
                <dt className="text-foreground">الناشر</dt>
                <dd>{tafsir.publisher}</dd>
              </div>
              <div>
                <dt className="text-foreground">الرابط</dt>
                <dd>
                  <a
                    className="text-accent-ink underline underline-offset-4"
                    href={tafsir.source_url}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {tafsir.source_url}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-foreground">النسخة</dt>
                <dd className="numerals-ltr">{tafsir.version}</dd>
              </div>
              <div>
                <dt className="text-foreground">شروط الاستخدام</dt>
                <dd>
                  <a
                    className="text-accent-ink underline underline-offset-4"
                    href={tafsir.terms}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    quranenc.com — Terms and Policies
                  </a>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      ) : null}
      {seerah ? (
        <Card>
          <CardContent className="flex flex-col gap-2 pt-6 text-sm">
            <h2 className="text-base font-semibold">{seerah.book}</h2>
            <dl className="mt-2 grid gap-2 text-muted-foreground sm:grid-cols-2">
              <div>
                <dt className="text-foreground">المؤلف</dt>
                <dd>{seerah.author}</dd>
              </div>
              <div>
                <dt className="text-foreground">الحقوق</dt>
                <dd>{seerah.rights}</dd>
              </div>
              <div>
                <dt className="text-foreground">مصدر النص</dt>
                <dd>
                  <a className="text-accent-ink underline underline-offset-4" href={seerah.text_source_url} target="_blank" rel="noreferrer noopener">
                    {seerah.text_source}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-foreground">قوبل على</dt>
                <dd>
                  <a className="text-accent-ink underline underline-offset-4" href={seerah.compared_with_url} target="_blank" rel="noreferrer noopener">
                    {seerah.compared_with}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-foreground">الطبعة</dt>
                <dd>{seerah.edition}</dd>
              </div>
              <div>
                <dt className="text-foreground">التحقق</dt>
                <dd>{seerah.verification}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
