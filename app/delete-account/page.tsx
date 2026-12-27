import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { DeletedBanner } from '@/components/account/deleted-banner';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'حذف الحساب',
  description: 'احذف حسابك في نَجا وكل بياناتك على السيرفر نهائيًا — من داخل التطبيق أو من الويب.',
};

const CONTACT = 'abdalla.elnagar.dev@gmail.com';
const ACCOUNT_URL = 'https://naja-ten.vercel.app/account';

/**
 * Public account-deletion page (the web URL store listings point to).
 * No sign-in is needed to read it; the deletion itself happens on /account
 * after signing in, or by email if the user can no longer sign in.
 */
export default async function DeleteAccountPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  const steps = ar
    ? [
        'افتح صفحة «حسابي» وسجّل دخولك بنفس البريد اللي عملت بيه الحساب.',
        'انزل لآخر الصفحة واضغط «حذف الحساب نهائيًا».',
        'اقرأ التحذير، واكتب كلمة «حذف» للتأكيد، وبعدين اضغط «أيوه، احذف حسابي نهائيًا».',
        'الحساب بيتمسح فورًا وبيتعملك تسجيل خروج. مفيش فترة انتظار ومفيش تراجع.',
      ]
    : [
        'Open “My account” and sign in with the email you registered with.',
        'Scroll to the bottom and press “Delete account permanently”.',
        'Read the warning, type DELETE to confirm, then press “Yes, delete my account permanently”.',
        'The account is deleted immediately and you are signed out. There is no waiting period and no undo.',
      ];

  const deleted = ar
    ? [
        'حساب الدخول نفسه: البريد الإلكتروني وكلمة المرور (المحفوظة مشفّرة عند Supabase).',
        'البروفايل: الاسم المعروض، اللغة، المنطقة الزمنية.',
        'المحفوظات، وموضع القراءة وسجلّها، وتقدّم الأذكار والورد.',
        'إعدادات المواقيت: المدينة أو إحداثيات الموقع المحفوظة، طريقة الحساب، والمذهب.',
        'إعدادات الإشعارات، واشتراكات الدفع لأجهزتك، وسجل الإشعارات المرسلة.',
      ]
    : [
        'The sign-in account itself: email and password (stored hashed by Supabase).',
        'Profile: display name, language, time zone.',
        'Bookmarks, reading position and history, azkar and wird progress.',
        'Prayer settings: saved city or location coordinates, calculation method, madhab.',
        'Notification settings, push subscriptions for your devices, and the sent-notification log.',
      ];

  const kept = ar
    ? [
        'بيانات الجهاز نفسه مش بتتمسح بحذف الحساب: آخر موضع قراءة والأذكار والتلاوات المنزّلة بتفضل على موبايلك لحد ما تمسحها من «مسح جميع البيانات» في الإعدادات أو تمسح التطبيق.',
        'سجلات الاستضافة والنسخ الاحتياطية عند مزوّدينا (Vercel وSupabase) بتتمسح حسب دوراتهم، ومش متاحة للاستخدام بعد حذف الحساب.',
        'لو كان لحسابك دور تحريري، سجلات المراجعة التحريرية بتفضل من غير أي رابط لحسابك أو بياناتك.',
      ]
    : [
        'Data on the device itself is not removed by deleting the account: last reading position, adhkar and downloaded recitations stay on your phone until you use “Clear all data” in Settings or remove the app.',
        'Hosting logs and backups at our providers (Vercel and Supabase) are purged on their own cycles and are not usable after the account is deleted.',
        'If your account had an editorial role, editorial review records remain with no link to your account or data.',
      ];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 py-4">
      <div className="flex flex-col gap-1">
        <PageHeader title={ar ? 'حذف حساب نَجا' : 'Delete your NAJA account'} />
        <p className="text-sm leading-7 text-muted-foreground">
          {ar
            ? 'تقدر تحذف حسابك وكل بياناتك على السيرفر نهائيًا في أي وقت، من داخل التطبيق أو من هنا على الويب. الحذف فوري ولا يمكن التراجع عنه.'
            : 'You can permanently delete your account and all your server data at any time, in the app or here on the web. Deletion is immediate and cannot be undone.'}
        </p>
      </div>

      <DeletedBanner
        text={
          ar
            ? 'تم حذف حسابك نهائيًا وتم تسجيل خروجك. بيانات الجهاز نفسه لسه موجودة على موبايلك — امسحها من «مسح جميع البيانات» في الإعدادات لو عايز.'
            : 'Your account has been permanently deleted and you have been signed out. Data on this device is still on your phone — remove it with “Clear all data” in Settings if you wish.'
        }
      />

      <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
        <h2 className="text-sm font-semibold">{ar ? 'خطوات الحذف' : 'How to delete'}</h2>
        <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm leading-7 text-muted-foreground">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <a
          href={ACCOUNT_URL}
          className="mt-4 inline-flex h-11 items-center rounded-2xl bg-destructive px-5 text-sm font-semibold text-white transition-all duration-150 hover:bg-destructive/90 active:scale-[0.98]"
        >
          {ar ? 'افتح صفحة حسابك واحذفه' : 'Open your account page to delete it'}
        </a>
        <p className="mt-3 text-xs leading-6 text-muted-foreground">
          {ar ? (
            <>
              من داخل التطبيق: الإعدادات ← «حذف الحساب نهائيًا»، أو قسم «حسابي». مش قادر تدخل حسابك؟ ابعتلنا من نفس
              بريد الحساب على{' '}
              <a href={`mailto:${CONTACT}?subject=${encodeURIComponent('طلب حذف حساب نَجا')}`} className="text-accent-ink underline underline-offset-4">
                <span dir="ltr">{CONTACT}</span>
              </a>{' '}
              وهنحذفه يدويًا بعد التأكد إن البريد بتاعك.
            </>
          ) : (
            <>
              In the app: Settings → “Delete account permanently”, or the “My account” section. Cannot sign in?
              Email us from the account email at{' '}
              <a href={`mailto:${CONTACT}?subject=${encodeURIComponent('NAJA account deletion request')}`} className="text-accent-ink underline underline-offset-4">
                <span dir="ltr">{CONTACT}</span>
              </a>{' '}
              and we will delete it manually after verifying the address is yours.
            </>
          )}
        </p>
      </section>

      <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
        <h2 className="text-sm font-semibold">{ar ? 'إيه اللي بيتمسح' : 'What is deleted'}</h2>
        <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-7 text-muted-foreground">
          {deleted.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
        <h2 className="text-sm font-semibold">{ar ? 'إيه اللي ممكن يفضل' : 'What may remain'}</h2>
        <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-7 text-muted-foreground">
          {kept.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <p className="text-xs leading-6 text-muted-foreground">
        {ar ? 'تفاصيل أكتر في ' : 'More detail in the '}
        <Link href="/privacy" className="text-accent-ink underline underline-offset-4">
          {ar ? 'سياسة الخصوصية' : 'privacy policy'}
        </Link>
        {ar ? '.' : '.'}
      </p>
    </div>
  );
}
