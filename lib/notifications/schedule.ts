import { computePrayerTimes } from '@/lib/prayer';

export type Prefs = {
  enabled: boolean;
  morning: boolean;
  morning_time: string;
  evening: boolean;
  evening_time: string;
  sleep: boolean;
  sleep_time: string;
  adhan: boolean;
  /** Deprecated: the pre-prayer alert is fixed at 15 minutes; kept for stored prefs. */
  adhan_lead_minutes: number;
  quiet_hours: boolean;
  timezone: string;
};

export type Due = { kind: string; dedupe: string; title: string; body: string; url: string };

const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
/**
 * How late a notification may still go out. The scheduler wakes every five
 * minutes, so the window has to cover that or a prayer would be skipped; a
 * one-minute schedule would let this shrink to 60s.
 */
const WINDOW_MS = 5 * 60_000;
const PRAYER_NAMES: Record<string, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

/** Local wall-clock parts for an instant, in the user's own timezone. */
export function localParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '00';
  const hour = Number(pick('hour')) % 24;
  return {
    day: `${pick('year')}-${pick('month')}-${pick('day')}`,
    hour,
    minute: Number(pick('minute')),
    minutes: hour * 60 + Number(pick('minute')),
  };
}

function parseTime(value: string) {
  const [h, m] = value.split(':');
  return (Number(h) || 0) * 60 + (Number(m) || 0);
}

/** Inside the 23:00-05:00 window where nothing should arrive unasked (Fajr adhan excepted). */
function inQuietWindow(minutes: number) {
  return minutes >= 23 * 60 || minutes < 5 * 60;
}

/** True when `now` sits in the five minute window that starts at the chosen time. */
function hit(minutes: number, chosen: number) {
  const diff = minutes - chosen;
  return diff >= 0 && diff < 5;
}

export type UserRow = {
  user_id: string;
  prefs: Prefs;
  prayer: { latitude: number | null; longitude: number | null; method: string | null; madhab: 'shafi' | 'hanafi' } | null;
};

/**
 * Which notifications are due for this user right now. Time based only: every
 * entry carries the dedupe key that the send log uses to keep one per day.
 */
export function dueFor(user: UserRow, now: Date): Due[] {
  const prefs = user.prefs;
  if (!prefs.enabled) return [];

  const local = localParts(now, prefs.timezone || 'Africa/Cairo');
  const out: Due[] = [];

  const push = (kind: string, chosen: number, title: string, body: string, url: string) => {
    if (inQuietWindow(chosen) && prefs.quiet_hours) return; // the user asked for a quiet time; respect it
    if (!hit(local.minutes, chosen)) return;
    out.push({ kind, dedupe: `${kind}:${local.day}`, title, body, url });
  };

  if (prefs.morning) push('morning', parseTime(prefs.morning_time), 'أذكار الصباح', 'وقت أذكار الصباح — افتحها من هنا.', '/azkar/azkar-morning');
  if (prefs.evening) push('evening', parseTime(prefs.evening_time), 'أذكار المساء', 'وقت أذكار المساء — افتحها من هنا.', '/azkar/azkar-evening');
  if (prefs.sleep) push('sleep', parseTime(prefs.sleep_time), 'أذكار النوم', 'قبل ما تنام — أذكار النوم في مكان واحد.', '/azkar/azkar-sleep');

  if (prefs.adhan && user.prayer?.latitude != null && user.prayer?.longitude != null) {
    const times = computePrayerTimes({
      latitude: Number(user.prayer.latitude),
      longitude: Number(user.prayer.longitude),
      method: user.prayer.method ?? 'Egyptian',
      madhab: user.prayer.madhab ?? 'shafi',
      // adhan-js reads the calendar day from the Date's UTC parts, so hand it noon
      // UTC of the user's own local day: near midnight the server's date differs.
      date: new Date(`${local.day}T12:00:00Z`),
    });
    for (const key of PRAYER_KEYS) {
      const entry = times.list.find((item) => item.key === key);
      if (!entry) continue;
      const name = PRAYER_NAMES[key];

      // Fixed pre-prayer alert: 15 minutes before every prayer, on by default
      // with the adhan toggle (the old adhan_lead_minutes setting no longer
      // changes it). Exempt from quiet hours like the Fajr adhan — a Fajr
      // lead alert almost always falls inside 23:00-05:00, and waking for
      // Fajr is the point. Two dedupe keys: each fires once a day.
      {
        const at = new Date(entry.time.getTime() - 15 * 60_000);
        const delta = now.getTime() - at.getTime();
        if (delta >= 0 && delta < WINDOW_MS) {
          out.push({
            kind: 'adhan-soon',
            dedupe: `adhan-soon:${key}:${local.day}`,
            title: `اقترب وقت صلاة ${name}`,
            body: `باقي 15 دقيقة على صلاة ${name} — استعد للوضوء والصلاة.`,
            url: '/prayer-times',
          });
        }
      }

      const delta = now.getTime() - entry.time.getTime();
      // Fajr adhan is exempt from quiet hours: it almost always falls inside
      // the 23:00-05:00 window, and waking for Fajr is the point of the alert.
      const quiet = prefs.quiet_hours && inQuietWindow(local.minutes) && key !== 'fajr';
      if (delta >= 0 && delta < WINDOW_MS && !quiet) {
        out.push({
          kind: 'adhan',
          dedupe: `adhan:${key}:${local.day}`,
          title: `حان الآن موعد صلاة ${name}`,
          body: 'حي على الصلاة.. تقبل الله طاعتكم.',
          url: '/prayer-times',
        });
      }
    }
  }

  return out;
}
