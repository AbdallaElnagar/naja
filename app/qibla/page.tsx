import { QiblaClient } from '@/components/prayer/qibla-client';
import { dict, getLocale } from '@/lib/i18n';

export const metadata = { title: 'اتجاه القبلة' };

export default async function QiblaPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const ar = locale === 'ar';
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t['qibla.title']}</h1>
        <p className="text-sm text-muted-foreground">
          {ar
            ? 'الاتجاه من إحداثياتك إلى الكعبة، مع بوصلة لو الجهاز بيدعمها.'
            : 'The bearing from your coordinates to the Kaaba, with a compass when the device supports one.'}
        </p>
      </div>
      <QiblaClient
        labels={{
          useLocation: ar ? 'استخدم موقعي' : 'Use my location',
          changeCity: ar ? 'تغيير المدينة' : 'Change city',
          start: ar ? 'تشغيل البوصلة' : 'Start compass',
          bearingLabel: ar ? 'اتجاه القبلة من الشمال' : 'Qibla bearing from north',
          hint: ar
            ? 'البوصلة محتاجة حسّاس في الجهاز وإذن من المتصفح. لو مش متاح، استخدم الرقم: وجّه أعلى الجهاز ناحية الشمال، ثم لفّ بمقدار الدرجة المكتوبة تجاه اليمين.'
            : 'The compass needs a device sensor and browser permission. If unavailable, use the number: point the top of the device north, then turn by the stated degrees to the right.',
          running: ar ? 'البوصلة شغالة — حرّك الجهاز في الهواء بعيدًا عن المعادن.' : 'Compass live — move the device away from metal.',
          unavailable: ar
            ? 'مفيش حسّاس بوصلة متاح على الجهاز ده، أو الإذن مرفوض. الاتجاه الرقمي فوق صحيح.'
            : 'No compass sensor on this device, or permission was denied. The numeric bearing above is correct.',
          note: ar
            ? 'الاتجاه محسوب من إحداثياتك إلى الكعبة (دائرة عظمى) بواسطة adhan-js. البوصلة المغناطيسية قد تنحرف قرب المعادن والأجهزة، والمعايرة من إعدادات الجهاز تحسّن الدقة.'
            : 'The bearing is a great-circle calculation to the Kaaba via adhan-js. A magnetic compass drifts near metal and devices; calibrating it improves accuracy.',
        }}
      />
    </div>
  );
}
