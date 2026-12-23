import type { Metadata } from 'next';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getLocale } from '@/lib/i18n';
import { SettingsClient } from '@/components/settings/settings-client';

export const metadata: Metadata = { title: 'الإعدادات' };

function appVersion(): string {
  try {
    const raw = readFileSync(path.join(process.cwd(), 'package.json'), 'utf8');
    return (JSON.parse(raw) as { version?: string }).version ?? '';
  } catch {
    return '';
  }
}

export default async function SettingsPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  const labels = ar
    ? {
        appearance: 'المظهر والتخصيص',
        theme: 'المظهر',
        light: 'فاتح',
        dark: 'داكن',
        textSize: 'حجم النص',
        smaller: 'أصغر',
        bigger: 'أكبر',
        latinNumbers: 'أرقام إنجليزية',
        latinNumbersHint: 'كل الأرقام في نَجا لاتينية بالفعل (0-9)',
        alwaysOn: 'دائمًا',
        notifications: 'الإشعارات',
        notificationSettings: 'إعدادات الإشعارات',
        aboutApp: 'عن التطبيق',
        appInfo: 'معلومات التطبيق',
        privacy: 'سياسة الخصوصية',
        rate: 'تقييم التطبيق',
        rateHint: 'مفيش متجر بعد — التطبيق بيتنزّل من صفحة التنزيل',
        soon: 'قريبًا',
        developer: 'التعريف بالمطور',
        developerHint: 'مطوّر نَجا',
        open: 'افتح',
        share: 'شارك التطبيق',
        copied: 'اتنسخ',
        shareTitle: 'نَجا — منصة إسلامية',
        clearAll: 'مسح جميع البيانات',
        clearAllHint: 'يمسح كل حاجة محفوظة على الجهاز فقط',
        clearConfirm: 'متأكد؟ اضغط تاني',
        clearConfirmHint: 'هيت مسح المحفوظات المحلية والكاش. الحساب على السيرفر مايتأثرش.',
        footer: 'مشروع مجاني غير ربحي — بلا إعلانات ولا تتبّع',
      }
    : {
        appearance: 'Appearance',
        theme: 'Theme',
        light: 'Light',
        dark: 'Dark',
        textSize: 'Text size',
        smaller: 'Smaller',
        bigger: 'Bigger',
        latinNumbers: 'Latin digits',
        latinNumbersHint: 'Every number in NAJA is already 0-9',
        alwaysOn: 'Always',
        notifications: 'Notifications',
        notificationSettings: 'Notification settings',
        aboutApp: 'About',
        appInfo: 'App information',
        privacy: 'Privacy policy',
        rate: 'Rate the app',
        rateHint: 'No store listing yet — the app downloads from the download page',
        soon: 'Soon',
        developer: 'About the developer',
        developerHint: 'The NAJA developer',
        open: 'Open',
        share: 'Share the app',
        copied: 'Copied',
        shareTitle: 'NAJA',
        clearAll: 'Clear all data',
        clearAllHint: 'Clears everything stored on this device',
        clearConfirm: 'Sure? Tap again',
        clearConfirmHint: 'Local storage and caches are cleared. Your server account stays.',
        footer: 'A free, non-profit project — no ads, no tracking',
      };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{ar ? 'الإعدادات' : 'Settings'}</h1>
        <p className="text-sm text-muted-foreground">
          {ar ? 'المظهر، حجم النص، الإشعارات، وبياناتك على الجهاز.' : 'Appearance, text size, notifications and your data.'}
        </p>
      </div>
      <SettingsClient
        labels={labels}
        version={appVersion()}
        notificationSummary={
          ar ? 'أذكار الصباح والمساء، قبل النوم، وكل صلاة' : 'Morning and evening adhkar, bedtime, and every prayer'
        }
      />
    </div>
  );
}
