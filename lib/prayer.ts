import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';

export type MethodKey = keyof typeof CalculationMethod;

export type PrayerInput = {
  latitude: number;
  longitude: number;
  method: string;
  madhab: 'shafi' | 'hanafi';
  date: Date;
};

const PRAYER_LABELS: { key: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'; ar: string }[] = [
  { key: 'fajr', ar: 'الفجر' },
  { key: 'sunrise', ar: 'الشروق' },
  { key: 'dhuhr', ar: 'الظهر' },
  { key: 'asr', ar: 'العصر' },
  { key: 'maghrib', ar: 'المغرب' },
  { key: 'isha', ar: 'العشاء' },
];

/** Prayer times computed locally with adhan-js (MIT). No network, no third party. */
export function computePrayerTimes({ latitude, longitude, method, madhab, date }: PrayerInput) {
  const coordinates = new Coordinates(latitude, longitude);
  const factory = (CalculationMethod as Record<string, (() => unknown) | undefined>)[method];
  const params = (typeof factory === 'function' ? factory() : CalculationMethod.MuslimWorldLeague()) as ReturnType<
    typeof CalculationMethod.MuslimWorldLeague
  >;
  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;

  const times = new PrayerTimes(coordinates, date, params);
  const sunnah = new SunnahTimes(times);
  const qibla = Qibla(coordinates);

  return {
    list: PRAYER_LABELS.map(({ key, ar }) => ({ key, label: ar, time: times[key] as Date })),
    qibla,
    sunnah,
    methodName: params.method,
  };
}

export { PRAYER_LABELS };
