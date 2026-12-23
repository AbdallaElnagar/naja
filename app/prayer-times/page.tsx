import { PrayerTimesClient, type AccountPrayerPrefs } from '@/components/prayer/prayer-times-client';
import { AdhanPlayer } from '@/components/prayer/adhan-player';
import { dict, getLocale } from '@/lib/i18n';
import { getPrayerPreferences } from '@/lib/prayer-prefs';
import { DEFAULT_METHOD_KEY } from '@/lib/prayer-methods.generated';

export const metadata = { title: 'مواقيت الصلاة' };

export default async function PrayerTimesPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const ar = locale === 'ar';

  // Signed in: the account's saved settings. Signed out: null, and the client
  // keeps using the device copy exactly as before.
  const prefs = await getPrayerPreferences();
  const account: AccountPrayerPrefs | null = prefs
    ? {
        method: prefs.methodKey ?? DEFAULT_METHOD_KEY,
        madhab: prefs.madhab,
        place:
          prefs.latitude !== null && prefs.longitude !== null
            ? {
                lat: prefs.latitude,
                lon: prefs.longitude,
                label: prefs.placeLabel ?? (ar ? 'موقعي المحفوظ' : 'My saved place'),
                timezone: prefs.timezone ?? undefined,
              }
            : null,
      }
    : null;
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t['prayer.title']}</h1>
      <PrayerTimesClient
        locale={locale}
        account={account}
        labels={{
          useLocation: ar ? 'استخدم موقعي' : 'Use my location',
          chooseCity: ar ? 'أو اختَر المدينة' : 'Or choose a city',
          cityPlaceholder: ar ? 'اكتب اسم المدينة…' : 'Type a city name…',
          method: ar ? 'طريقة الحساب' : 'Calculation method',
          madhab: ar ? 'مذهب العصر' : 'Asr madhab',
          shafi: ar ? 'الشافعي (الجمهور)' : 'Shafi (majority)',
          hanafi: ar ? 'الحنفي' : 'Hanafi',
          loading: t['prayer.loading'],
          next: t['prayer.next'],
          tomorrow: ar ? 'بكرة' : 'tomorrow',
          accountSaved: ar ? 'محفوظ في حسابك' : 'Saved to your account',
          deviceSaved: ar ? 'محفوظ على جهازك' : 'Saved on this device',
          night: ar ? 'الليل وقيامه' : 'The night',
          midnight: ar ? 'منتصف الليل' : 'Midnight',
          lastThird: ar ? 'الثلث الأخير' : 'Last third',
          nightLength: ar ? 'طول الليل' : 'Night length',
          nightRange: ar ? 'من المغرب إلى الفجر' : 'Maghrib to Fajr',
          noCity: ar ? 'مفيش نتائج. جرّب اسم تاني.' : 'No matches. Try another name.',
        }}
      />
      <AdhanPlayer locale={locale} />
    </div>
  );
}
