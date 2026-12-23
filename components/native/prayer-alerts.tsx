'use client';

import * as React from 'react';
import { BellRing, Check, Loader2, Volume2, VolumeX } from 'lucide-react';
import {
  ADHAN_CHANNEL,
  SILENT_CHANNEL,
  cancelAll,
  ensurePermission,
  isNativeApp,
  scheduleWeek,
  type NativePrayerSettings,
} from '@/lib/native-prayer-notifications';

const KEY = 'naja-native-alerts';
const DEFAULTS: NativePrayerSettings = { sound: true, leadMinutes: 15 };

/** Only exists inside the Android app: the site itself cannot schedule a phone alarm. */
export function PrayerAlerts({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [native, setNative] = React.useState(false);
  const [settings, setSettings] = React.useState<NativePrayerSettings>(DEFAULTS);
  const [state, setState] = React.useState<'idle' | 'working' | 'done' | 'denied' | 'error'>('idle');
  const [scheduled, setScheduled] = React.useState<number | null>(null);

  React.useEffect(() => {
    setNative(isNativeApp());
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setSettings({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<NativePrayerSettings>) });
    } catch {
      /* defaults are fine */
    }
  }, []);

  if (!native) return null;

  const persist = (next: NativePrayerSettings) => {
    setSettings(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage can be unavailable */
    }
  };

  const apply = async (next: NativePrayerSettings) => {
    setState('working');
    persist(next);
    try {
      const granted = await ensurePermission();
      if (!granted) {
        setState('denied');
        return;
      }
      const count = await scheduleWeek(next);
      setScheduled(count);
      setState('done');
    } catch {
      setState('error');
    }
  };

  const test = async () => {
    setState('working');
    try {
      const granted = await ensurePermission();
      if (!granted) {
        setState('denied');
        return;
      }
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 9999,
            title: 'حان الآن موعد صلاة العصر',
            body: 'حي على الصلاة.. تقبل الله طاعتكم.',
            channelId: settings.sound ? ADHAN_CHANNEL : SILENT_CHANNEL,
            schedule: { at: new Date(Date.now() + 5000) },
          },
        ],
      });
      setState('done');
    } catch {
      setState('error');
    }
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <BellRing className="size-4 text-accent-ink" />
            {ar ? 'إشعارات الصلاة على الجهاز' : 'Prayer alerts on this phone'}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {ar
              ? 'التطبيق بيجدول الصلوات على الموبايل نفسه — تيجي في وقتها وبدون إنترنت.'
              : 'The app schedules the prayers on the phone itself — on time and offline.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => apply({ ...settings, sound: !settings.sound })}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border px-3 text-xs"
        >
          {settings.sound ? <Volume2 className="size-4 text-accent-ink" /> : <VolumeX className="size-4" />}
          {settings.sound ? (ar ? 'أذان' : 'Adhan') : ar ? 'بلا صوت' : 'Silent'}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => apply(settings)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
        >
          {state === 'working' ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
          {ar ? 'فعّل إشعارات الصلاة' : 'Enable prayer alerts'}
        </button>
        <button type="button" onClick={test} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-xs">
          {ar ? 'جرّب إشعار' : 'Test a notification'}
        </button>
        <button
          type="button"
          onClick={async () => {
            await cancelAll();
            setScheduled(0);
            setState('done');
          }}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-xs text-muted-foreground"
        >
          {ar ? 'إيقاف' : 'Stop'}
        </button>
      </div>

      {state === 'done' && scheduled !== null ? (
        <p className="mt-2 text-xs text-accent-ink">
          {ar ? `اتجدول ${scheduled} تنبيه للأسبوع الجاي.` : `${scheduled} alerts scheduled for the coming week.`}
        </p>
      ) : null}
      {state === 'denied' ? (
        <p className="mt-2 text-xs text-destructive">
          {ar ? 'لازم تسمح بالإشعارات من إعدادات الموبايل للتطبيق.' : 'Allow notifications for the app in the phone settings.'}
        </p>
      ) : null}
      {state === 'error' ? (
        <p className="mt-2 text-xs text-destructive">{ar ? 'حصلت مشكلة — جرّب تاني.' : 'Something failed — try again.'}</p>
      ) : null}
      <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
        {ar
          ? 'صوت الأذان: Adam-synagda — Wikimedia Commons — CC0 1.0 (ملك عام).'
          : 'Adhan recording: Adam-synagda — Wikimedia Commons — CC0 1.0 (public domain).'}
      </p>
    </section>
  );
}
