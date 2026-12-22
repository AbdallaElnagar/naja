import type { Metadata } from 'next';
import { TasbihClient } from '@/components/tasbih/tasbih-client';
import { TASBIH_PRESETS } from '@/lib/tasbih';
import { getLocale } from '@/lib/i18n';

export const metadata = { title: 'المسبحة' };

export default async function TasbihPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{ar ? 'المسبحة' : 'Tasbih'}</h1>
        <p className="text-sm text-muted-foreground">
          {ar
            ? 'اضغط في أي مكان في المربع الكبير للتسبيح. الجولة تزيد لوحدها لما توصل للعدد.'
            : 'Tap anywhere in the big square to count. The round ticks over when you reach the target.'}
        </p>
      </div>
      <TasbihClient
        presets={TASBIH_PRESETS}
        labels={{
          tap: ar ? 'اضغط للتسبيح' : 'Tap to count',
          of: ar ? 'من' : 'of',
          rounds: ar ? 'الجولات' : 'Rounds',
          roundDone: ar ? 'تمت جولة' : 'Round complete',
          reset: ar ? 'تصفير' : 'Reset',
          hint: ar ? 'العداد والجولات محفوظين على جهازك' : 'Counter and rounds are saved on your device',
          source: ar ? 'المصدر' : 'Source',
        }}
      />
    </div>
  );
}
