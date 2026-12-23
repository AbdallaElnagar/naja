import type { Metadata } from 'next';
import { NotificationsClient } from '@/components/notifications/notifications-client';
import { getCurrentUser } from '@/lib/supabase-auth';
import { getLocale } from '@/lib/i18n';

export const metadata = { title: 'الإشعارات' };
export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const user = await getCurrentUser();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{ar ? 'الإشعارات' : 'Notifications'}</h1>
        <p className="text-sm text-muted-foreground">
          {ar
            ? 'تنبيهات حقيقية على جهازك: أذكار الصباح والمساء، وقبل النوم، ووقت كل صلاة.'
            : 'Real notifications on your device: morning and evening adhkar, bedtime, and every prayer.'}
        </p>
      </div>
      <NotificationsClient
        signedIn={Boolean(user)}
        locale={locale}
        labels={{
          on: ar ? 'الإشعارات شغالة' : 'Notifications are on',
          off: ar ? 'الإشعارات مقفولة' : 'Notifications are off',
          enable: ar ? 'شغّل الإشعارات' : 'Turn on notifications',
          disable: ar ? 'اقفل الإشعارات' : 'Turn off',
          denied: ar ? 'الإشعارات مرفوضة من إعدادات المتصفح' : 'Notifications are blocked in your browser settings',
          deniedHelp: ar
            ? 'افتح إعدادات الموقع في المتصفح واسمح بالإشعارات، وبعدها ارجع هنا.'
            : 'Allow notifications for this site in your browser settings, then come back.',
          signIn: ar ? 'سجّل دخولك الأول عشان نقدر نحفظ إعداداتك.' : 'Sign in first so your settings can be saved.',
          iosTitle: ar ? 'على الآيفون لازم تضيف نَجا للشاشة الرئيسية' : 'On iPhone, add NAJA to your home screen first',
          iosBody: ar
            ? 'الإشعارات على iOS بتشتغل من نسخة 16.4 وبس لما التطبيق يكون مضاف للشاشة الرئيسية: من سفاري زرار المشاركة ← «إضافة إلى الشاشة الرئيسية».'
            : 'iOS delivers web push from 16.4 only when the app is installed: Safari, Share, Add to Home Screen.',
          types: ar ? 'أنواع الإشعارات' : 'Notification types',
          daily: ar ? 'التذكيرات اليومية' : 'Daily reminders',
          adhanSection: ar ? 'الأذان والاهتزاز' : 'Adhan and vibration',
          leadHint: ar ? 'إشعار قبل دخول الوقت' : 'A reminder before the time enters',
          less: ar ? 'أقل' : 'Less',
          more: ar ? 'أكتر' : 'More',
          minutes: ar ? 'دقيقة' : 'min',
          vibration: ar ? 'الاهتزاز' : 'Vibration',
          vibrationHint: ar ? 'مش متاح على الويب — بيجي مع تطبيق الأندرويد' : 'Not available on the web — comes with the Android app',
          withApp: ar ? 'مع التطبيق' : 'With the app',
          morning: ar ? 'أذكار الصباح' : 'Morning adhkar',
          evening: ar ? 'أذكار المساء' : 'Evening adhkar',
          sleep: ar ? 'قبل النوم' : 'Bedtime',
          adhan: ar ? 'الأذان لكل صلاة' : 'Adhan for each prayer',
          time: ar ? 'الوقت' : 'Time',
          lead: ar ? 'قبل الأذان بـ' : 'Minutes before adhan',
          quiet: ar ? 'سكوت من 11 بالليل لـ5 الصبح' : 'Quiet 11pm-5am',
          devices: ar ? 'الأجهزة المشتركة' : 'Devices',
          test: ar ? 'جرّب إشعار' : 'Send a test',
          testing: ar ? 'بيتبعت…' : 'Sending…',
          testResult: ar ? 'اتبعت لـ' : 'Sent to',
          devicesUnit: ar ? 'جهاز' : 'device(s)',
          note: ar
            ? 'المواعيد بتتحسب بتوقيت القاهرة، والضغط على الإشعار بيفتح الصفحة بتاعته.'
            : 'Times use Cairo time, and tapping a notification opens its page.',
          needCity: ar ? 'عشان الأذان يشتغل لازم تكون محدد مدينتك في المواقيت.' : 'Set your city in Prayer Times for adhan alerts.',
        }}
      />
    </div>
  );
}
