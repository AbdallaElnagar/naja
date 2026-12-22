import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan';

const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const keys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
for (const method of ['Egyptian', 'MuslimWorldLeague', 'UmmAlQura']) {
  for (let d = 0; d < 5; d++) {
    const date = new Date(2026, 11, 22 + d, 12, 0, 0);
    const params = CalculationMethod[method]();
    params.madhab = Madhab.Shafi;
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
    const times = new PrayerTimes(new Coordinates(30.0444, 31.2357), date, params);
    console.log(`NODE ${method} ${fmt(date)} ` + keys.map((k) => `${k}=${fmt(times[k])}`).join(' '));
  }
}
