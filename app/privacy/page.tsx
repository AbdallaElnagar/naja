import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'سياسة الخصوصية' };

export default async function PrivacyPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  const blocks = ar
    ? [
        {
          title: 'اللي بيتخزن على جهازك',
          items: [
            'المظهر (فاتح/داكن) وحجم النص.',
            'آخر موضع قراءة، والورد اليومي، وتقدّم الأذكار.',
            'السور اللي نزّلتها للاستماع، ونص المصحف والأذكار المخزّن للعمل بدون إنترنت.',
            'كل ده في تخزين المتصفح (localStorage / IndexedDB / Cache Storage) ويمسحه «مسح جميع البيانات» في الإعدادات.',
          ],
        },
        {
          title: 'اللي بيتخزن على السيرفر',
          items: [
            'لو سجّلت حساب: بريدك الإلكتروني، ومحفوظاتك، وتقدّم الأذكار، وإعدادات إشعاراتك.',
            'لو فعّلت الإشعارات: معرّف اشتراك الدفع اللي المتصفح بيصدره، ووقت آخر إشعار اتبعت لك.',
            'مفيش أي بيانات تانية بتتجمع: مفيش تتبّع، ولا إعلانات، ولا بيع بيانات.',
          ],
        },
        {
          title: 'مين بيشوف البيانات',
          items: [
            'قاعدة البيانات عند Supabase (مزوّد قاعدة البيانات) والاستضافة عند Vercel — بيشيلوا البيانات زي أي مزوّد استضافة.',
            'خدمة الإشعارات في نظامك (Google أو Apple) بتشوف عنوان الجهاز المشفّر ووقت الإرسال بس، ومش بتشوف محتوى حسابك.',
            'مفيش أي طرف تالت تاني بياخد بياناتك.',
          ],
        },
        {
          title: 'حذف بياناتك',
          items: [
            '«مسح جميع البيانات» في الإعدادات يمسح كل حاجة على الجهاز (بما فيها الكاش).',
            'حذف الحساب من صفحة الحساب بيمسح بياناتك من السيرفر.',
            'لو عايز تتأكد إن مفيش حاجة متبقية، امسح بيانات الموقع من إعدادات المتصفح كمان.',
          ],
        },
      ]
    : [
        {
          title: 'Stored on your device',
          items: [
            'Theme (light/dark) and text size.',
            'Last reading position, daily wird and azkar progress.',
            'Downloaded recitations, plus the offline copy of the Quran and azkar text.',
            'All of it lives in browser storage (localStorage / IndexedDB / Cache Storage) and is removed by “Clear all data”.',
          ],
        },
        {
          title: 'Stored on the server',
          items: [
            'If you sign in: your email, bookmarks, azkar progress and notification settings.',
            'If you enable notifications: the push subscription id your browser issues, and when the last notification was sent.',
            'Nothing else is collected: no tracking, no ads, no selling data.',
          ],
        },
        {
          title: 'Who can see it',
          items: [
            'Supabase (database) and Vercel (hosting) hold the data as any provider does.',
            'Your platform push service (Google or Apple) sees only an encrypted device endpoint and a send time, never your account content.',
            'No other third party receives your data.',
          ],
        },
        {
          title: 'Deleting it',
          items: [
            '“Clear all data” in Settings removes everything on this device, caches included.',
            'Deleting your account from the account page removes your server data.',
            'For a clean slate, also clear the site data in your browser settings.',
          ],
        },
      ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <PageHeader title={ar ? 'سياسة الخصوصية' : 'Privacy policy'} />
        <p className="text-sm text-muted-foreground">
          {ar ? 'الحقيقة بالظبط: إيه اللي بيتخزن، فين، ومين يشوفه.' : 'Exactly what is stored, where, and who sees it.'}
        </p>
      </div>
      {blocks.map((block) => (
        <section key={block.title} className="rounded-2xl border border-border/70 bg-card/60 p-4">
          <h2 className="text-sm font-semibold">{block.title}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pe-4 text-xs leading-6 text-muted-foreground">
            {block.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
