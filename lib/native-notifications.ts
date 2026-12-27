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
import { registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { computePrayerTimes } from '@/lib/prayer';
import { withTimeout } from '@/lib/native-timeout';
import { readPlace as sharedPlace, readMethod as sharedMethod, readMadhab as sharedMadhab } from '@/lib/place-store';
import { channelIdFor, findSound } from '@/lib/notification-sounds';

export type ChannelKey = 'adhan' | 'azkar' | 'wird' | 'sleep' | 'general';

export const CHANNELS: Record<ChannelKey, { nameAr: string; nameEn: string; descriptionAr: string }> = {
  adhan: {
    nameAr: 'أذان الصلاة',
    nameEn: 'Prayer adhan',
    descriptionAr: 'وقت كل صلاة، وقبلها 15 دقيقة',
  },
  azkar: {
    nameAr: 'أذكار الصباح والمساء',
    nameEn: 'Morning and evening adhkar',
    descriptionAr: 'نغمة قصيرة',
  },
  wird: {
    nameAr: 'الورد اليومي',
    nameEn: 'Daily reading',
    descriptionAr: 'نغمة قصيرة',
  },
  sleep: {
    nameAr: 'قبل النوم',
    nameEn: 'Bedtime',
    descriptionAr: 'نغمة قصيرة هادئة',
  },
  general: {
    nameAr: 'تذكيرات تانية',
    nameEn: 'Other reminders',
    descriptionAr: 'نغمة قصيرة',
  },
};

/** The channel a category currently schedules onto, for its chosen sound. */
export function channelId(key: ChannelKey, settings: NativeSettings): string {
  return channelIdFor(key, settings[key].sound);
}

export type NativeSettings = {
  adhan: { enabled: boolean; leadMinutes: number; sound: string; leadSound: string };
  azkar: { enabled: boolean; morning: string; evening: string; sound: string };
  wird: { enabled: boolean; time: string; sound: string };
  sleep: { enabled: boolean; time: string; sound: string };
  general: { enabled: boolean; time: string; sound: string };
};

export const DEFAULT_SETTINGS: NativeSettings = {
  adhan: { enabled: true, leadMinutes: 15, sound: 'adam', leadSound: 'bell' },
  azkar: { enabled: false, morning: '06:30', evening: '18:30', sound: 'bell' },
  wird: { enabled: false, time: '20:00', sound: 'gong' },
  sleep: { enabled: false, time: '22:30', sound: 'koshi' },
  general: { enabled: false, time: '12:00', sound: 'tuning' },
};

/**
 * Merges stored settings over the defaults one category at a time, so a
 * settings object saved before a field existed (like the sound choice)
 * gains the default instead of losing the whole category.
 */
export function normalizeSettings(raw: unknown): NativeSettings {
  const stored = (raw ?? {}) as Partial<NativeSettings>;
  return {
    adhan: { ...DEFAULT_SETTINGS.adhan, ...stored.adhan },
    azkar: { ...DEFAULT_SETTINGS.azkar, ...stored.azkar },
    wird: { ...DEFAULT_SETTINGS.wird, ...stored.wird },
    sleep: { ...DEFAULT_SETTINGS.sleep, ...stored.sleep },
    general: { ...DEFAULT_SETTINGS.general, ...stored.general },
  };
}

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

function localNotifications() {
  return LocalNotifications;
}

type NajaSystemPlugin = {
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
    saveWidgetPrefs: (options: {
      lat: number; lon: number; city: string; method: string; madhab: string;
    }) => Promise<{ saved: boolean }>;
    appVersion: () => Promise<{ name: string; code: number }>;
    createChannels: (options?: { choices?: Record<string, string> }) => Promise<void>;
    testNotification: (options: { id: string; title: string }) => Promise<{ posted: boolean }>;
};

let systemProxy: NajaSystemPlugin | null = null;
function system(): NajaSystemPlugin {
  systemProxy ??= registerPlugin<NajaSystemPlugin>('NajaSystem');
  return systemProxy;
}

/** Every native call is bounded, so a stuck bridge shows up as an error. */
const CALL_TIMEOUT_MS = 6000;
function call<T>(promise: Promise<T>, label: string, ms = CALL_TIMEOUT_MS): Promise<T> {
  return withTimeout(promise, ms, label);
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
    const info = await call(system().appVersion(), 'appVersion');
    return typeof info?.name === 'string' && info.name ? info.name : null;
  } catch {
    return null;
  }
}

export async function systemStatus(): Promise<SystemStatus> {
  return call(system().status(), 'status');
}

export async function openExactAlarmSettings(): Promise<void> {
  await call(system().openExactAlarmSettings(), 'openExactAlarmSettings');
}

export async function openBatterySettings(): Promise<void> {
  await call(system().openBatterySettings(), 'openBatterySettings');
}

export async function openNotificationSettings(): Promise<void> {
  await call(system().openNotificationSettings(), 'openNotificationSettings');
}

/** Asks the native side to redraw the home-screen widget. */
export async function refreshWidgets(): Promise<void> {
  await call(system().refreshWidgets(), 'refreshWidgets');
}

/**
 * Mirrors the web place / method / madhab into the native prefs the widgets
 * (and the next-prayer alarm) read. Nothing called the native save before,
 * so the widgets forever computed for the Cairo defaults whatever city the
 * user picked in the app. The native side redraws the widgets on save.
 */
export async function syncWidgetPrefs(): Promise<void> {
  if (!isNativeApp()) return;
  const place = sharedPlace();
  await call(
    system().saveWidgetPrefs({
      lat: place?.lat ?? 30.0444,
      lon: place?.lon ?? 31.2357,
      // A GPS fix has no city name; never mirror a blank label.
      city: place?.label ?? (place ? 'موقعي الحالي' : 'القاهرة'),
      method: sharedMethod(),
      madhab: sharedMadhab(),
    }),
    'saveWidgetPrefs',
  );
}

/** What the phone really holds for a channel: exists, and how loud the system treats it. */
export async function channelState(id: string) {
  return call(system().channel({ id }), 'channel');
}

/** Deletes a channel so it can be created again with its sound and importance. */
export async function resetChannel(id: string): Promise<void> {
  await call(system().resetChannel({ id }), 'resetChannel');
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
  LocalNotifications: typeof import('@capacitor/local-notifications').LocalNotifications,
  key: ChannelKey,
  soundId: string,
): Promise<void> {
  const channel = CHANNELS[key];
  const sound = findSound(key, soundId);
  const settings = {
    id: channelIdFor(key, sound.id),
    name: channel.nameAr,
    description: channel.descriptionAr,
    importance: (key === 'adhan' ? 5 : 4) as 4 | 5,
    visibility: 1 as const,
    vibration: true,
  };
  try {
    await withTimeout(
      LocalNotifications.createChannel({ ...settings, sound: sound.raw ?? undefined }),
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
export async function ensureChannels(settings: NativeSettings = DEFAULT_SETTINGS): Promise<void> {
  const choices: Record<string, string> = {
    adhan: settings.adhan.sound,
    'adhan-lead': settings.adhan.leadSound,
    azkar: settings.azkar.sound,
    wird: settings.wird.sound,
    sleep: settings.sleep.sound,
    general: settings.general.sound,
  };
  try {
    // The native side validates the choices, remembers them, and creates
    // exactly the channels those choices schedule onto.
    await call(system().createChannels({ choices }), 'createChannels');
    return;
  } catch {
    /* older app build without the native method: fall back to the plugin */
  }
  const LocalNotifications = localNotifications();
  await Promise.all(
    (Object.keys(CHANNELS) as ChannelKey[]).map(async (key) => {
      const id = channelId(key, settings);
      try {
        const state = await call(channelState(id), 'channel');
        if (state.exists && !state.highImportance) await call(resetChannel(id), 'resetChannel');
      } catch {
        /* createChannel below still runs */
      }
      await createOne(LocalNotifications, key, settings[key].sound);
    }),
  );
}

/** Deletes and recreates every channel, so a wrong-importance channel is rebuilt now. */
export async function recreateChannels(settings: NativeSettings = DEFAULT_SETTINGS): Promise<void> {
  await Promise.all(
    (Object.keys(CHANNELS) as ChannelKey[]).map(async (key) => {
      try {
        await call(resetChannel(channelId(key, settings)), 'resetChannel');
      } catch {
        /* it may not exist */
      }
    }),
  );
  await ensureChannels(settings);
}

export async function permissionGranted(): Promise<boolean> {
  const LocalNotifications = localNotifications();
  const status = await withTimeout(LocalNotifications.checkPermissions(), CALL_TIMEOUT_MS, 'checkPermissions');
  return status.display === 'granted';
}

export async function ensurePermission(): Promise<boolean> {
  const LocalNotifications = localNotifications();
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

/**
 * Custom reminders (components/features/reminders-client.tsx) own ids
 * 3000-3899 and schedule themselves; scheduleAll must never wipe them.
 */
export const CUSTOM_REMINDER_ID_MIN = 3000;
export const CUSTOM_REMINDER_ID_MAX = 3899;

function isCustomReminderId(id: number): boolean {
  return id >= CUSTOM_REMINDER_ID_MIN && id <= CUSTOM_REMINDER_ID_MAX;
}

/** Schedules everything that is switched on: the next seven days of prayers and one daily repeat per reminder. */
export async function scheduleAll(settings: NativeSettings): Promise<number> {
  const LocalNotifications = localNotifications();
  await ensureChannels(settings);
  await cancelAll({ preserveCustomReminders: true });

  const place = readPlace();
  const method = readMethod();
  const madhab = sharedMadhab();
  const now = Date.now();
  const items: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = [];

  if (settings.adhan.enabled) {
    for (let day = 0; day < 7; day += 1) {
      const date = new Date();
      date.setDate(date.getDate() + day);
      date.setHours(12, 0, 0, 0);
      const times = computePrayerTimes({ latitude: place.lat, longitude: place.lon, method, madhab, date });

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
            channelId: channelIdFor('adhan-lead', findSound('general', settings.adhan.leadSound).id),
            schedule: { at: new Date(time - settings.adhan.leadMinutes * 60_000), allowWhileIdle: true },
            smallIcon: 'ic_stat_naja',
          });
        }
        if (time > now) {
          items.push({
            id: base + 2,
            title: `حان الآن موعد صلاة ${prayer.name}`,
            body: 'حي على الصلاة.. تقبل الله طاعتكم.',
            channelId: channelId('adhan', settings),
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
      channelId: channelId('azkar', settings),
      schedule: { on: parseTime(settings.azkar.morning, [6, 30]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
    items.push({
      id: 2002,
      title: 'أذكار المساء',
      body: 'وقت أذكار المساء.',
      channelId: channelId('azkar', settings),
      schedule: { on: parseTime(settings.azkar.evening, [18, 30]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (settings.wird.enabled) {
    items.push({
      id: 2003,
      title: 'وردك اليومي',
      body: 'لسه مفتحتش وردك النهاردة.',
      channelId: channelId('wird', settings),
      schedule: { on: parseTime(settings.wird.time, [20, 0]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (settings.sleep.enabled) {
    items.push({
      id: 2004,
      title: 'قبل النوم',
      body: 'اقفل يومك بأذكار النوم.',
      channelId: channelId('sleep', settings),
      schedule: { on: parseTime(settings.sleep.time, [22, 30]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (settings.general.enabled) {
    items.push({
      id: 2005,
      title: 'تذكير',
      body: 'افتح نَجا وكمّل يومك.',
      channelId: channelId('general', settings),
      schedule: { on: parseTime(settings.general.time, [12, 0]), allowWhileIdle: true },
      smallIcon: 'ic_stat_naja',
    });
  }

  if (items.length) await withTimeout(LocalNotifications.schedule({ notifications: items }), 15000, 'schedule');
  return items.length;
}

/** One immediate notification on a channel, so the user can hear that channel's sound. */
export async function testChannel(key: ChannelKey, settings: NativeSettings = DEFAULT_SETTINGS): Promise<void> {
  await ensureChannels(settings);
  try {
    const result = await call(
      system().testNotification({ id: channelId(key, settings), title: CHANNELS[key].nameAr }),
      'testNotification',
    );
    if (result.posted) return;
    throw new Error('notifications are disabled for the app');
  } catch (error) {
    if (error instanceof Error && error.message.includes('disabled')) throw error;
    /* older app build: fall back to scheduling through the plugin */
  }
  const LocalNotifications = localNotifications();
  await withTimeout(LocalNotifications.schedule({
    notifications: [
      {
        id: 9000 + Object.keys(CHANNELS).indexOf(key),
        title: CHANNELS[key].nameAr,
        body: 'دي تجربة للصوت.',
        channelId: channelId(key, settings),
        smallIcon: 'ic_stat_naja',
        schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
      },
    ],
  }), CALL_TIMEOUT_MS, 'testSchedule');
}

/**
 * Cancels pending notifications. By default everything goes (the explicit
 * "stop all" action); scheduleAll passes preserveCustomReminders so a
 * reschedule of prayers/azkar leaves the user's custom reminders (ids
 * 3000-3899, owned by reminders-client) untouched.
 */
export async function cancelAll(options?: { preserveCustomReminders?: boolean }): Promise<void> {
  const LocalNotifications = localNotifications();
  const pending = await withTimeout(LocalNotifications.getPending(), CALL_TIMEOUT_MS, 'getPending');
  const targets = pending.notifications.filter(
    (item) => !(options?.preserveCustomReminders && isCustomReminderId(item.id)),
  );
  if (targets.length) {
    await withTimeout(
      LocalNotifications.cancel({ notifications: targets.map((item) => ({ id: item.id })) }),
      CALL_TIMEOUT_MS,
      'cancel',
    );
  }
}
