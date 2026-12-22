import type { Metadata } from 'next';
import { TasbihClient } from '@/components/tasbih/tasbih-client';
import { TASBIH_PRESETS } from '@/lib/tasbih';
import { getLocale } from '@/lib/i18n';

export const metadata = { title: 'المسبحة' };

export default async function TasbihPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  return (
    <div data-immersive>
      <TasbihClient
        presets={TASBIH_PRESETS}
        labels={{
          back: ar ? 'رجوع' : 'Back',
          reset: ar ? 'تصفير' : 'Reset',
          tap: ar ? 'سبّح' : 'Count',
          change: ar ? 'تغيير الذكر' : 'Change dhikr',
          rounds: ar ? 'جولات' : 'Rounds',
          roundUnit: ar ? 'جولات' : 'rounds',
          today: ar ? 'اليوم' : 'Today',
          pickTitle: ar ? 'اختار الذكر' : 'Pick a dhikr',
          close: ar ? 'إغلاق' : 'Close',
        }}
      />
    </div>
  );
}
