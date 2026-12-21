#!/usr/bin/env node
/** Cross-checks the local adhan-js calculation against AlAdhan for a few cities. */
import * as adhan from 'adhan';

// [city, lat, lon, AlAdhan method number, adhan-js method key, timezone]
const cities = [
  ['Cairo', 30.0444, 31.2357, 5, 'Egyptian', 'Africa/Cairo'],
  ['Riyadh', 24.7136, 46.6753, 4, 'UmmAlQura', 'Asia/Riyadh'],
  ['London', 51.5074, -0.1278, 3, 'MuslimWorldLeague', 'Europe/London'],
];
const today = new Date();
const d = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;

for (const [name, lat, lon, method, methodKey, tz] of cities) {
  // same settings the app uses: chosen method, Shafi, MiddleOfTheNight high-latitude rule
  const params = adhan.CalculationMethod[methodKey]();
  params.madhab = adhan.Madhab.Shafi;
  params.highLatitudeRule = adhan.HighLatitudeRule.MiddleOfTheNight;
  const t = new adhan.PrayerTimes(new adhan.Coordinates(lat, lon), today, params);
  const local = Object.fromEntries(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => [k, t[k].toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz })]));
  const res = await fetch(`https://api.aladhan.com/v1/timings/${d}?latitude=${lat}&longitude=${lon}&method=${method}`);
  const j = await res.json();
  const remote = j?.data?.timings;
  if (!remote) { console.log(name, 'AlAdhan error', JSON.stringify(j).slice(0, 120)); continue; }
  const pairs = [['fajr','Fajr'],['sunrise','Sunrise'],['dhuhr','Dhuhr'],['asr','Asr'],['maghrib','Maghrib'],['isha','Isha']];
  const diffs = pairs.map(([a, b]) => {
    const [lh, lm] = local[a].split(':').map(Number);
    const [rh, rm] = String(remote[b]).slice(0,5).split(':').map(Number);
    return `${a}: ${local[a]} vs ${String(remote[b]).slice(0,5)} (${Math.round((lh*60+lm)-(rh*60+rm))}m)`;
  });
  console.log(`${name} (${tz}) qibla=${adhan.Qibla(new adhan.Coordinates(lat, lon)).toFixed(1)}°`);
  console.log('  ' + diffs.join(' | '));
}
