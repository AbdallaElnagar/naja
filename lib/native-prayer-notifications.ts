'use client';

/**
 * Prayer alerts inside the Android app.
 *
 * The site alone can only send a web push from the server. Inside the app the
 * phone schedules the five prayers itself, so the alert arrives on time offline
 * and can carry the adhan recording as its own notification channel.
 *
 * Nothing here loads in a browser: the plugin is imported only when the
 * Capacitor bridge is present.
 */
import { computePrayerTimes } from '@/lib/prayer';

// Android freezes a channel's sound the first time it is created, so the ids
// carry a version: a later build that changes the sound gets a fresh channel.
export const ADHAN_CHANNEL = 'adhan-2';
export const SILENT_CHANNEL = 'silent-2';

export type NativePrayerSettings = {
  sound: boolean;
  leadMinutes: number;
};

type Place = { lat: number; lon: number; label?: string; timezone?: string };

const PRAYERS = [
  { key: 'fajr', name: 'الفجر' },
  { key: 'dhuhr', name: 'الظهر' },
  { key: 'asr', name: 'العصر' },
  { key: 'maghrib', name: 'المغرب' },
  { key: 'isha', name: 'العشاء' },
] as const;

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const bridge = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(bridge?.isNativePlatform?.());
}

async function notifications() {
  const mod = await import('@capacitor/local-notifications');
  return mod.LocalNotifications;
}

function readPlace(): Place {
  try {
    const raw = window.localStorage.getItem('naja-place');
    if (raw) {
      const parsed = JSON.parse(raw) as { lat?: number; lon?: number; label?: string; timezone?: string };
      if (typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
        return { lat: parsed.lat, lon: parsed.lon, label: parsed.label, timezone: parsed.timezone };
      }
    }
  } catch {
    /* fall through to the default */
  }
  return { lat: 30.0444, lon: 31.2357, label: 'القاهرة' };
}

function readMethod(): string {
  try {
    return window.localStorage.getItem('naja-method') ?? 'Egyptian';
  } catch {
    return 'Egyptian';
  }
}

export async function ensureChannels(settings: NativePrayerSettings): Promise<void> {
  const LocalNotifications = await notifications();
  await LocalNotifications.createChannel({
    id: ADHAN_CHANNEL,
    name: 'أذان الصلاة',
    description: 'تنبيه الصلاة بصوت الأذان',
    importance: 5,
    visibility: 1,
    sound: 'adhan',
    vibration: true,
  });
  await LocalNotifications.createChannel({
    id: SILENT_CHANNEL,
    name: 'تنبيه الصلاة (بدون صوت)',
    importance: 4,
    visibility: 1,
    vibration: true,
  });
}

/** True when the user already allowed notifications: no prompt, just scheduling. */
export async function permissionGranted(): Promise<boolean> {
  const LocalNotifications = await notifications();
  const status = await LocalNotifications.checkPermissions();
  return status.display === 'granted';
}

export async function ensurePermission(): Promise<boolean> {
  const LocalNotifications = await notifications();
  const status = await LocalNotifications.checkPermissions();
  if (status.display === 'granted') return true;
  const asked = await LocalNotifications.requestPermissions();
  return asked.display === 'granted';
}

/** Schedules the next seven days: one reminder before each prayer and one at its time. */
export async function scheduleWeek(settings: NativePrayerSettings): Promise<number> {
  const LocalNotifications = await notifications();
  await ensureChannels(settings);
  await LocalNotifications.cancel({ notifications: await pendingIds() });

  const place = readPlace();
  const method = readMethod();
  const channelId = settings.sound ? ADHAN_CHANNEL : SILENT_CHANNEL;
  const now = Date.now();
  const items = [];

  for (let day = 0; day < 7; day += 1) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    date.setHours(12, 0, 0, 0);
    const times = computePrayerTimes({ latitude: place.lat, longitude: place.lon, method, madhab: 'shafi', date });

    for (const prayer of PRAYERS) {
      const entry = times.list.find((item) => item.key === prayer.key);
      if (!entry) continue;
      const at = entry.time.getTime();
      const base = day * 100 + PRAYERS.findIndex((item) => item.key === prayer.key) * 2;

      if (settings.leadMinutes > 0 && at - settings.leadMinutes * 60_000 > now) {
        items.push({
          id: base + 1,
          title: `باقي ${settings.leadMinutes} دقيقة على صلاة ${prayer.name}`,
          body: 'استعد، حي على الصلاة.',
          channelId,
          schedule: { at: new Date(at - settings.leadMinutes * 60_000), allowWhileIdle: true },
          smallIcon: 'ic_stat_naja',
        });
      }
      if (at > now) {
        items.push({
          id: base + 2,
          title: `حان الآن موعد صلاة ${prayer.name}`,
          body: 'حي على الصلاة.. تقبل الله طاعتكم.',
          channelId,
          schedule: { at: new Date(at), allowWhileIdle: true },
          smallIcon: 'ic_stat_naja',
        });
      }
    }
  }

  if (items.length) await LocalNotifications.schedule({ notifications: items });
  return items.length;
}

async function pendingIds(): Promise<{ id: number }[]> {
  const LocalNotifications = await notifications();
  const pending = await LocalNotifications.getPending();
  return pending.notifications.map((item) => ({ id: item.id }));
}

export async function cancelAll(): Promise<void> {
  const LocalNotifications = await notifications();
  await LocalNotifications.cancel({ notifications: await pendingIds() });
}
