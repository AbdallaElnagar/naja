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
import { canonicalSoundId, channelIdFor, findSound } from '@/lib/notification-sounds';
import { DAILY_MESSAGES } from '@/lib/daily-messages';

export type ChannelKey = 'adhan' | 'azkar' | 'wird' | 'sleep' | 'general';

export const CHANNELS: Record<ChannelKey, { nameAr: string; nameEn: string; descriptionAr: string }> = {
  adhan: {
    nameAr: 'أذان الصلاة',
    nameEn: 'Prayer adhan',
    descriptionAr: 'وقت كل صلاة، وتنبيه صوتي قبلها بالمدة اللي تختارها',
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
  const choice = settings[key];
  if (choice.sound === 'device' && choice.deviceChannelId) return choice.deviceChannelId;
  return channelIdFor(key, choice.sound);
}

/**
 * Pre-prayer alert with the approved real human voice naming each prayer
 * («اقترب وقت صلاة الفجر» …), default 15 minutes before, duration chosen by
 * the user (adhan.leadMinutes, 0 = off). One channel per prayer because
 * Android freezes a channel's sound at creation. Keep in sync with
 * NotificationChannels.java.
 */
export const PRE_PRAYER_LEAD_MINUTES = 15;
export const PRE_PRAYER_CHANNELS: Record<string, { id: string; nameAr: string }> = {
  fajr: { id: 'adhan-lead-fajr-v2', nameAr: 'تنبيه قبل صلاة الفجر' },
  dhuhr: { id: 'adhan-lead-dhuhr-v2', nameAr: 'تنبيه قبل صلاة الظهر' },
  asr: { id: 'adhan-lead-asr-v2', nameAr: 'تنبيه قبل صلاة العصر' },
  maghrib: { id: 'adhan-lead-maghrib-v2', nameAr: 'تنبيه قبل صلاة المغرب' },
  isha: { id: 'adhan-lead-isha-v2', nameAr: 'تنبيه قبل صلاة العشاء' },
};

/** Every channel that must exist, including the five pre-prayer channels. */
export function expectedChannelIds(settings: NativeSettings): Record<string, string> {
  return {
    adhan: channelId('adhan', settings),
    ...(settings.adhan.enabled && settings.adhan.leadMinutes > 0
      ? Object.fromEntries(
          Object.entries(PRE_PRAYER_CHANNELS).map(([key, channel]) => [`adhan-lead-${key}`, channel.id]),
        )
      : {}),
    azkar: channelId('azkar', settings),
    wird: channelId('wird', settings),
    sleep: channelId('sleep', settings),
    general: channelId('general', settings),
  };
}

export type SoundChoice = { sound: string; deviceChannelId?: string; deviceTitle?: string };
export type NativeSettings = {
  adhan: { enabled: boolean; leadMinutes: number } & SoundChoice;
  azkar: { enabled: boolean; morning: string; evening: string } & SoundChoice;
  wird: { enabled: boolean; time: string } & SoundChoice;
  sleep: { enabled: boolean; time: string } & SoundChoice;
  general: { enabled: boolean; time: string } & SoundChoice;
  /** رسالة اليوم every 2 hours. Key name kept so stored settings survive the rename. */
  quotes: { enabled: boolean; quietHours: boolean };
};

export const DEFAULT_SETTINGS: NativeSettings = {
  adhan: { enabled: true, sound: 'adam', leadMinutes: PRE_PRAYER_LEAD_MINUTES },
  azkar: { enabled: false, morning: '06:30', evening: '18:30', sound: 'bell' },
  wird: { enabled: false, time: '20:00', sound: 'bell' },
  sleep: { enabled: false, time: '22:30', sound: 'bell' },
  general: { enabled: false, time: '12:00', sound: 'bell' },
  quotes: { enabled: true, quietHours: true },
};

/**
 * Merges stored settings over the defaults one category at a time, so a
 * settings object saved before a field existed (like the sound choice)
 * gains the default instead of losing the whole category.
 */
export function normalizeSettings(raw: unknown): NativeSettings {
  const stored = (raw ?? {}) as Partial<NativeSettings>;
  const merged: NativeSettings = {
    adhan: {
      ...DEFAULT_SETTINGS.adhan,
      ...stored.adhan,
      leadMinutes: [0, 5, 10, 15, 20, 30, 45, 60].includes(stored.adhan?.leadMinutes as number)
        ? (stored.adhan?.leadMinutes as number)
        : PRE_PRAYER_LEAD_MINUTES,
    },
    azkar: { ...DEFAULT_SETTINGS.azkar, ...stored.azkar },
    wird: { ...DEFAULT_SETTINGS.wird, ...stored.wird },
    sleep: { ...DEFAULT_SETTINGS.sleep, ...stored.sleep },
    general: { ...DEFAULT_SETTINGS.general, ...stored.general },
    quotes: { ...DEFAULT_SETTINGS.quotes, ...stored.quotes },
  };
  // Canonicalise stored sound ids (legacy spoken tones, unknown ids) so the
  // picker, the scheduled channel and the diagnostics all name the same id.
  merged.adhan.sound = canonicalSoundId('adhan', merged.adhan.sound);
  for (const key of ['azkar', 'wird', 'sleep', 'general'] as const) {
    merged[key].sound = canonicalSoundId(key, merged[key].sound);
  }
  return merged;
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
      batteryState?: 'exempt' | 'optimized' | 'unknown';
      standbyBucket?: number;
      manufacturer?: string;
      model?: string;
      notificationsEnabled: boolean;
      sdk: number;
    }>;
    openExactAlarmSettings: () => Promise<void>;
    openBatterySettings: () => Promise<{ opened?: string } | void>;
    openNotificationSettings: () => Promise<void>;
    channel: (options: { id: string }) => Promise<{
      id: string;
      exists: boolean;
      importance: number;
      sound: string | null;
      highImportance: boolean;
      enabled?: boolean;
    }>;
    resetChannel: (options: { id: string }) => Promise<void>;
    refreshWidgets: () => Promise<{ refreshed: boolean }>;
    saveWidgetPrefs: (options: {
      lat: number; lon: number; city: string; method: string; madhab: string;
    }) => Promise<{ saved: boolean }>;
    appVersion: () => Promise<{ name: string; code: number }>;
    createChannels: (options?: { choices?: Record<string, string> }) => Promise<{ channels?: string[]; expected?: string[] } | void>;
    pickDeviceSound: (options: { category: string }) => Promise<{ channelId: string; title: string; uri: string }>;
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
  /** Absent on older app builds: then batteryUnrestricted is all we know. */
  batteryState?: 'exempt' | 'optimized' | 'unknown';
  standbyBucket?: number;
  manufacturer?: string;
  model?: string;
  notificationsEnabled: boolean;
  sdk: number;
};

/** Three-valued battery exemption; never guess from a missing field. */
export function batteryStateOf(status: SystemStatus | null): 'exempt' | 'optimized' | 'unknown' {
  if (!status) return 'unknown';
  if (status.batteryState) return status.batteryState;
  return typeof status.batteryUnrestricted === 'boolean'
    ? status.batteryUnrestricted ? 'exempt' : 'optimized'
    : 'unknown';
}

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

export type DeviceSoundPick = { channelId: string; title: string; uri: string };
/** Opens Android's ringtone picker; the native side saves the URI and creates a fresh channel for it. */
export async function pickDeviceSound(key: ChannelKey): Promise<DeviceSoundPick> {
  return call(system().pickDeviceSound({ category: key }), 'pickDeviceSound', 180000);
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

const CHANNEL_SPECS: Record<string, { nameAr: string; descriptionAr: string; importance: 4 | 5 }> = {
  adhan: { nameAr: CHANNELS.adhan.nameAr, descriptionAr: CHANNELS.adhan.descriptionAr, importance: 5 },
  ...Object.fromEntries(
    Object.entries(PRE_PRAYER_CHANNELS).map(([key, channel]) => [
      `adhan-lead-${key}`,
      { nameAr: channel.nameAr, descriptionAr: 'صوت بشري: اقترب وقت الصلاة', importance: 4 as const },
    ]),
  ),
  azkar: { nameAr: CHANNELS.azkar.nameAr, descriptionAr: CHANNELS.azkar.descriptionAr, importance: 4 },
  wird: { nameAr: CHANNELS.wird.nameAr, descriptionAr: CHANNELS.wird.descriptionAr, importance: 4 },
  sleep: { nameAr: CHANNELS.sleep.nameAr, descriptionAr: CHANNELS.sleep.descriptionAr, importance: 4 },
  general: { nameAr: CHANNELS.general.nameAr, descriptionAr: CHANNELS.general.descriptionAr, importance: 4 },
};

/** Creates one channel with its own sound and importance (plugin fallback). */
async function createOne(key: string, soundId: string, expectedId?: string): Promise<void> {
  const spec = CHANNEL_SPECS[key];
  const leadPrayer = key.startsWith('adhan-lead-') ? key.slice('adhan-lead-'.length) : null;
  const sound = leadPrayer
    ? { id: 'voice', raw: `pre_prayer_${leadPrayer}` }
    : findSound(key === 'adhan' ? 'adhan' : 'general', soundId);
  const settings = {
    id: leadPrayer ? PRE_PRAYER_CHANNELS[leadPrayer].id : expectedId ?? channelIdFor(key, sound.id),
    name: spec.nameAr,
    description: spec.descriptionAr,
    importance: spec.importance,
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

function soundFor(key: string, settings: NativeSettings): string {
  return key.startsWith('adhan-lead-') ? 'voice' : settings[key as ChannelKey].sound;
}

/**
 * Every channel is created with its own sound, before anything is scheduled,
 * and then verified to exist. A native call resolving is not proof: an
 * unknown sound id used to be rejected silently, leaving adhan/azkar/wird
 * missing while sleep/general existed. Anything still missing after the
 * native pass is repaired through the LocalNotifications plugin, and what
 * remains missing is reported via channelError() instead of hidden.
 * Returns the ids verified present.
 */
export async function ensureChannels(settings: NativeSettings = DEFAULT_SETTINGS): Promise<string[]> {
  const expected = expectedChannelIds(settings);
  const choices: Record<string, string> = {
    adhan: canonicalSoundId('adhan', settings.adhan.sound),
    azkar: canonicalSoundId('azkar', settings.azkar.sound),
    wird: canonicalSoundId('wird', settings.wird.sound),
    sleep: canonicalSoundId('sleep', settings.sleep.sound),
    general: canonicalSoundId('general', settings.general.sound),
  };
  let present = new Set<string>();
  try {
    const result = await call(system().createChannels({ choices }), 'createChannels');
    if (result && Array.isArray(result.channels)) present = new Set(result.channels);
  } catch (error) {
    lastChannelError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  }
  // Verify against the system itself (also covers older builds whose
  // createChannels resolves with nothing).
  const missing: string[] = [];
  await Promise.all(
    Object.entries(expected).map(async ([key, id]) => {
      if (present.has(id)) return;
      try {
        const state = await call(channelState(id), 'channel');
        if (state.exists) present.add(id);
        else missing.push(key);
      } catch {
        missing.push(key);
      }
    }),
  );
  for (const key of missing) {
    try {
      await createOne(key, soundFor(key, settings), expected[key]);
      const state = await call(channelState(expected[key]), 'channel');
      if (state.exists) present.add(expected[key]);
    } catch (error) {
      lastChannelError = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    }
  }
  const stillMissing = Object.values(expected).filter((id) => !present.has(id));
  if (stillMissing.length) {
    lastChannelError = `channels still missing: ${stillMissing.join(', ')}`;
  }
  return [...present];
}

/**
 * Deletes and recreates every channel (all of them, pre-prayer included). Android
 * resurrects a deleted id with its old settings, so this repairs missing
 * channels; a user-lowered importance must be raised in system settings.
 */
export async function recreateChannels(settings: NativeSettings = DEFAULT_SETTINGS): Promise<string[]> {
  await Promise.all(
    Object.values(expectedChannelIds(settings)).map(async (id) => {
      try {
        await call(resetChannel(id), 'resetChannel');
      } catch {
        /* it may not exist */
      }
    }),
  );
  return ensureChannels(settings);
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

        const lead = settings.adhan.leadMinutes;
        if (lead > 0 && time - lead * 60_000 > now) {
          items.push({
            id: base + 1,
            title: `اقترب وقت صلاة ${prayer.name}`,
            body: `باقي ${lead} دقيقة على صلاة ${prayer.name} — استعد للوضوء والصلاة.`,
            channelId: PRE_PRAYER_CHANNELS[prayer.key].id,
            schedule: { at: new Date(time - lead * 60_000), allowWhileIdle: true },
            smallIcon: 'ic_stat_naja',
            extra: { route: '/prayer-times' },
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

  if (settings.quotes.enabled && DAILY_MESSAGES.length) {
    // Every two hours, next seven days, deterministic rotation (no repeats
    // until the whole list cycles). Quiet hours 23:00-05:00 are skipped
    // unless the user turned that protection off.
    const startDay = Math.floor(now / 86400000);
    let slot = 0;
    for (let day = 0; day < 7; day += 1) {
      for (let hour = 0; hour < 24; hour += 2) {
        if (settings.quotes.quietHours && (hour >= 23 || hour < 5)) continue;
        const when = new Date();
        when.setDate(when.getDate() + day);
        when.setHours(hour, 0, 0, 0);
        if (when.getTime() <= now) continue;
        const index = ((startDay + day) * 9 + slot) % DAILY_MESSAGES.length;
        slot += 1;
        items.push({
          id: 2100 + day * 12 + hour / 2,
          title: 'رسالة اليوم — نَجا',
          body: DAILY_MESSAGES[index],
          channelId: channelId('general', settings),
          schedule: { at: when, allowWhileIdle: true },
          smallIcon: 'ic_stat_naja',
          extra: { route: '/quotes' },
        });
      }
    }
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
