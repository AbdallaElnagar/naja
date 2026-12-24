'use client';

/**
 * Reminders inside the Android app.
 *
 * The site alone can only ask the server to push. Inside the app the phone
 * schedules everything itself, so an alert arrives on time offline, and each
 * kind of reminder has its own channel — and so its own sound.
 *
 * Android freezes a channel's sound the first time that channel is created and
 * never lets it change afterwards, so the ids carry a version. A later build
 * that needs a different sound uses a new id instead of a silent old channel.
 *
 * Nothing here loads in a browser: the plugins are imported only when the
 * Capacitor bridge is present.
 */
import { computePrayerTimes } from '@/lib/prayer';
import { withTimeout } from '@/lib/native-timeout';
import { readPlace as sharedPlace } from '@/lib/place-store';

export type ChannelKey = 'adhan' | 'azkar' | 'wird' | 'sleep' | 'general';

export const CHANNELS: Record<ChannelKey, { id: string; sound: string; nameAr: string; nameEn: string; descriptionAr: string }> = {
  adhan: {
    id: 'adhan-3',
    sound: 'adhan',
    nameAr: 'أذان الصلاة',
    nameEn: 'Prayer adhan',
    descriptionAr: 'وقت كل صلاة، وقبلها 15 دقيقة',
  },
  azkar: {
    id: 'azkar-2',
    sound: 'azkar',
    nameAr: 'أذكار الصباح والمساء',
    nameEn: 'Morning and evening adhkar',
    descriptionAr: 'نغمة قصيرة',
  },
  wird: {
    id: 'wird-2',
    sound: 'wird',
    nameAr: 'الورد اليومي',
    nameEn: 'Daily reading',
    descriptionAr: 'نغمة قصيرة',
  },
  sleep: {
    id: 'sleep-2',
    sound: 'sleep',
    nameAr: 'قبل النوم',
    nameEn: 'Bedtime',
    descriptionAr: 'نغمة قصيرة هادئة',
  },
  general: {
    id: 'general-2',
    sound: 'general',
    nameAr: 'تذكيرات تانية',
    nameEn: 'Other reminders',
    descriptionAr: 'نغمة قصيرة',
  },
};

export type NativeSettings = {
  adhan: { enabled: boolean; leadMinutes: number };
  azkar: { enabled: boolean; morning: string; evening: string };
  wird: { enabled: boolean; time: string };
  sleep: { enabled: boolean; time: string };
  general: { enabled: boolean; time: string };
};

export const DEFAULT_SETTINGS: NativeSettings = {
  adhan: { enabled: true, leadMinutes: 15 },
  azkar: { enabled: false, morning: '06:30', evening: '18:30' },
  wird: { enabled: false, time: '20:00' },
  sleep: { enabled: false, time: '22:30' },
  general: { enabled: false, time: '12:00' },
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

async function localNotifications() {
  const mod = await import('@capacitor/local-notifications');
  return mod.LocalNotifications;
}

async function system() {
  const { registerPlugin } = await import('@capacitor/core');
  return registerPlugin<{
    status: () => Promise<{
      exactAlarms: boolean;
      needsExactRequest: boolean;
      batteryUnrestricted: boolean;
      notificationsEnabled: boolean;
      sdk: number;
    }>;
    openExactAlarmSettings: () => Promise<void>;
    openBatterySettings: () => Promise<void>;
    openNotificationSettings: () => Promise<void>;
    channel: (options: { id: string }) => Promise<{
      id: string;
      exists: boolean;
      importance: number;
      sound: string | null;
      highImportance: boolean;
    }>;
    resetChannel: (options: { id: string }) => Promise<void>;
    refreshWidgets: () => Promise<{ refreshed: boolean }>;
    appVersion: () => Promise<{ name: string; code: number }>;
  }>('NajaSystem');
}

export type SystemStatus = {
  exactAlarms: boolean;
  needsExactRequest: boolean;
  batteryUnrestricted: boolean;
  notificationsEnabled: boolean;
  sdk: number;
};

/** The version of the build installed on the phone, or null outside the app. */
export async function installedVersion(): Promise<string | null> {
  try {
    const info = await (await system()).appVersion();
    return typeof info?.name === 'string' && info.name ? info.name : null;
  } catch {
    return null;
  }
}

export async function systemStatus(): Promise<SystemStatus> {
  return (await system()).status();
}

export async function openExactAlarmSettings(): Promise<void> {
  await (await system()).openExactAlarmSettings();
}

export async function openBatterySettings(): Promise<void> {
  await (await system()).openBatterySettings();
}

export async function openNotificationSettings(): Promise<void> {
  await (await system()).openNotificationSettings();
}

/** Asks the native side to redraw the home-screen widget. */
export async function refreshWidgets(): Promise<void> {
  await (await system()).refreshWidgets();
}

/** What the phone really holds for a channel: exists, and how loud the system treats it. */
export async function channelState(id: string) {
  return (await system()).channel({ id });
}

/** Deletes a channel so it can be created again with its sound and importance. */
export async function resetChannel(id: string): Promise<void> {
  await (await system()).resetChannel({ id });
}

function readPlace(): Place {
  const shared = sharedPlace();
  if (shared) return { lat: shared.lat, lon: shared.lon, label: shared.label, timezone: shared.timezone };
  return { lat: 30.0444, lon: 31.2357, label: 'القاهرة' };
}

function readMethod(): string {
  try {
    return window.localStorage.getItem('naja-method') ?? 'Egyptian';
  } catch {
    return 'Egyptian';
  }
}

/** Creates one channel with its own sound and importance. */
async function createOne(
  LocalNotifications: Awaited<ReturnType<typeof localNotifications>>,
  key: ChannelKey,
): Promise<void> {
  const channel = CHANNELS[key];
  const settings = {
    id: channel.id,
    name: channel.nameAr,
    description: channel.descriptionAr,
    importance: (key === 'adhan' ? 5 : 4) as 4 | 5,
    visibility: 1 as const,
    vibration: true,
  };
  try {
    await withTimeout(
      LocalNotifications.createChannel({ ...settings, sound: channel.sound }),
      CALL_TIMEOUT_MS,
      'createChannel',
    );
  } catch (error) {
    // A channel that will not take its own sound still has to exist: a silent
    // channel is far better than no channel, which drops the alert entirely.
    await withTimeout(
      LocalNotifications.createChannel({ ...settings, sound: undefined }),
      CALL_TIMEOUT_MS,
      'createChannel(no sound)',
    );
    lastChannelError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
}

/** The last native failure, so the diagnosis screen can show the real reason. */
let lastChannelError: string | null = null;
export function channelError(): string | null {
  return lastChannelError;
}

/**
 * Every channel is created with its own sound, before anything is scheduled.
 *
 * Creating a channel needs no notification permission, so this runs on every app
 * start whatever the user has switched on — otherwise a channel that was never
 * needed yet does not exist, and an alert scheduled onto it is dropped silently.
 */
/** Every native call is bounded, so a stuck bridge shows up as an error. */
const CALL_TIMEOUT_MS = 6000;

export async function ensureChannels(): Promise<void> {
  const LocalNotifications = await localNotifications();
  for (const key of Object.keys(CHANNELS) as ChannelKey[]) {
    const channel = CHANNELS[key];
    // A channel keeps the importance and sound it was born with. If an older
    // build created this id quiet, delete it first so the settings below apply.
    try {
      const state = await withTimeout(channelState(channel.id), CALL_TIMEOUT_MS, 'channel');
      if (state.exists && !state.highImportance) await withTimeout(resetChannel(channel.id), CALL_TIMEOUT_MS, 'resetChannel');
    } catch {
      /* no bridge answer: createChannel below still runs */
    }
    await createOne(LocalNotifications, key);
  }
}

/** Deletes and recreates every channel, so a wrong-importance channel is rebuilt now. */
export async function recreateChannels(): Promise<void> {
  const LocalNotifications = await localNotifications();
  for (const key of Object.keys(CHANNELS) as ChannelKey[]) {
    try {
      await withTimeout(resetChannel(CHANNELS[key].id), CALL_TIMEOUT_MS, 'resetChannel');
    } catch {
      /* it may not exist */
    }
    await createOne(LocalNotifications, key);
  }
}

export async function permissionGranted(): Promise<boolean> {
  const LocalNotifications = await localNotifications();
  const status = await withTimeout(LocalNotifications.checkPermissions(), CALL_TIMEOUT_MS, 'checkPermissions');
  return status.display === 'granted';
}

export async function ensurePermission(): Promise<boolean> {
  const LocalNotifications = await localNotifications();
  const status = await withTimeout(LocalNotifications.checkPermissions(), CALL_TIMEOUT_MS, 'checkPermissions');
  if (status.display === 'granted') return true;
  const asked = await withTimeout(LocalNotifications.requestPermissions(), 30000, 'requestPermissions');
  return asked.display === 'granted';
}

function at(hour: number, minute: number): { hour: number; minute: number } {
  return { hour, minute };
}

function parseTime(value: string, fallback: [number, number]): { hour: number; minute: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return at(fallback[0], fallback[1]);
  return at(Math.min(23, Number(match[1])), Math.min(59, Number(match[2])));
}

/** Schedules everything that is switched on: the next seven days of prayers and one daily repeat per reminder. */
export async function scheduleAll(settings: NativeSettings): Promise<number> {
  const LocalNotifications = await localNotifications();
  await ensureChannels();
  await cancelAll();

  const place = readPlace();
  const method = readMethod();
  const now = Date.now();
  const items: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];

  if (settings.adhan.enabled) {
    for (let day = 0; day < 7; day += 1) {
      const date = new Date();
      date.setDate(date.getDate() + day);
      date.setHours(12, 0, 0, 0);
      const times = computePrayerTimes({ latitude: place.lat, longitude: place.lon, method, madhab: 'shafi', date });

      for (const prayer of PRAYERS) {
        const entry = times.list.find((item) => item.key === prayer.key);
        if (!entry) continue;
        const time = entry.time.getTime();
        const base = 1000 + day * 100 + PRAYERS.findIndex((item) => item.key === prayer.key) * 2;

        if (settings.adhan.leadMinutes > 0 && time - settings.adhan.leadMinutes * 60_000 > now) {
          items.push({
            id: base + 1,
            title: `باقي ${settings.adhan.leadMinutes} دقيقة على صلاة ${prayer.name}`,
            body: 'استعد، حي على الصلاة.',
            channelId: CHANNELS.adhan.id,
            schedule: { at: new Date(time - settings.adhan.leadMinutes * 60_000), allowWhileIdle: true },
            smallIcon: 'ic_stat_naja',
          });
        }
        if (time > now) {
          items.push({
            id: base + 2,
            title: `حان الآن موعد صلاة ${prayer.name}`,
            body: 'حي على الصلاة.. تقبل الله طاعتكم.',
            channelId: CHANNELS.adhan.id,
            schedule: { at: new Date(time), allowWhileIdle: true },
            smallIcon: 'ic_stat_naja',
          });
        }
      }
    }
  }

  if (settings.azkar.enabled) {
    items.push({
      id: 2001,
      title: 'أذكار الصباح',
      body: 'ابدأ يومك بالأذكار.',
      channelId: CHANNELS.azkar.id,
      schedule: { on: parseTime(settings.azkar.morning, [6, 30]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
    items.push({
      id: 2002,
      title: 'أذكار المساء',
      body: 'وقت أذكار المساء.',
      channelId: CHANNELS.azkar.id,
      schedule: { on: parseTime(settings.azkar.evening, [18, 30]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (settings.wird.enabled) {
    items.push({
      id: 2003,
      title: 'وردك اليومي',
      body: 'لسه مفتحتش وردك النهاردة.',
      channelId: CHANNELS.wird.id,
      schedule: { on: parseTime(settings.wird.time, [20, 0]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (settings.sleep.enabled) {
    items.push({
      id: 2004,
      title: 'قبل النوم',
      body: 'اقفل يومك بأذكار النوم.',
      channelId: CHANNELS.sleep.id,
      schedule: { on: parseTime(settings.sleep.time, [22, 30]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (settings.general.enabled) {
    items.push({
      id: 2005,
      title: 'تذكير',
      body: 'افتح نَجا وكمّل يومك.',
      channelId: CHANNELS.general.id,
      schedule: { on: parseTime(settings.general.time, [12, 0]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (items.length) await withTimeout(LocalNotifications.schedule({ notifications: items }), 15000, 'schedule');
  return items.length;
}

/** One immediate notification on a channel, so the user can hear that channel's sound. */
export async function testChannel(key: ChannelKey): Promise<void> {
  const LocalNotifications = await localNotifications();
  await ensureChannels();
  await withTimeout(LocalNotifications.schedule({
    notifications: [
      {
        id: 9000 + Object.keys(CHANNELS).indexOf(key),
        title: CHANNELS[key].nameAr,
        body: 'دي تجربة للصوت.',
        channelId: CHANNELS[key].id,
        smallIcon: 'ic_stat_naja',
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
      },
    ],
  }), CALL_TIMEOUT_MS, 'testSchedule');
}

export async function cancelAll(): Promise<void> {
  const LocalNotifications = await localNotifications();
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((item) => ({ id: item.id })) });
  }
}
