import * as adhan from 'adhan';
const coords = new adhan.Coordinates(30.0444, 31.2357);
const date = new Date('2026-12-21T09:20:00Z'); // ~11:20 Cairo
const params = adhan.CalculationMethod.Egyptian();
params.madhab = adhan.Madhab.Shafi;
params.highLatitudeRule = adhan.HighLatitudeRule.MiddleOfTheNight;
const t = new adhan.PrayerTimes(coords, date, params);
for (const k of ['fajr','sunrise','dhuhr','asr','maghrib','isha']) {
  const d = t[k];
  console.log(k.padEnd(8),
    'UTC', d.toISOString().slice(11,16),
    '| Cairo', d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Cairo'}),
    '| ar-EG', d.toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Africa/Cairo'}),
    '| tz offset', -d.getTimezoneOffset());
}
console.log('solar noon check: dhuhr UTC', t.dhuhr.toISOString());
