'use client';

import * as React from 'react';
import { AlarmClock, BatteryCharging, BellRing, Check, Loader2, Play, ShieldAlert } from 'lucide-react';
import {
  CHANNELS,
  DEFAULT_SETTINGS,
  cancelAll,
  ensurePermission,
  openBatterySettings,
  openExactAlarmSettings,
  openNotificationSettings,
  permissionGranted,
  scheduleAll,
  systemStatus,
  testChannel,
  type ChannelKey,
  type NativeSettings,
  type SystemStatus,
} from '@/lib/native-notifications';

const KEY = 'naja-native-reminders';

function TimeField({ value, onChange, label }: { value: string; onChange: (next: string) => void; label: string }) {
  const [hour, minute] = value.split(':');
  const hours = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'));
  const minutes = Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, '0'));
  if (!minutes.includes(minute)) minutes.push(minute);
  const cls = 'h-9 rounded-lg border border-border bg-background px-1 text-sm tabular-nums';
  return (
    <div dir="ltr" className="flex items-center gap-1">
      <select aria-label={label} value={hour} onChange={(event) => onChange(`${event.target.value}:${minute}`)} className={cls}>
        {hours.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
      <span className="text-sm text-muted-foreground">:</span>
      <select aria-label={label} value={minute} onChange={(event) => onChange(`${hour}:${event.target.value}`)} className={cls}>
        {minutes.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
    </div>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${on ? 'border-primary bg-primary' : 'border-border bg-muted'}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-[20px]' : 'translate-x-0'}`}
        aria-hidden
      />
    </button>
  );
}

/** The whole notifications screen inside the app: native scheduling, nothing about browsers. */
export function NativeNotifications({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [settings, setSettings] = React.useState<NativeSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = React.useState<SystemStatus | null>(null);
  const [permission, setPermission] = React.useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [busy, setBusy] = React.useState(false);
  const [scheduled, setScheduled] = React.useState<number | null>(null);
  const [note, setNote] = React.useState<'idle' | 'denied' | 'error' | 'tested'>('idle');

  const refreshStatus = React.useCallback(async () => {
    try {
      setStatus(await systemStatus());
    } catch {
      setStatus(null);
    }
    try {
      setPermission((await permissionGranted()) ? 'granted' : 'denied');
    } catch {
      // No bridge answer (a preview render, or a plugin that failed to load):
      // stay silent rather than claim the alerts are off.
      setPermission('unknown');
    }
  }, []);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<NativeSettings>) });
    } catch {
      /* defaults are fine */
    }
    void refreshStatus();
  }, [refreshStatus]);

  // Coming back from a settings screen is the moment the status changes.
  React.useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshStatus();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refreshStatus]);

  const persist = (next: NativeSettings) => {
    setSettings(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* storage can be unavailable */
    }
  };

  const apply = async (next: NativeSettings) => {
    setBusy(true);
    setNote('idle');
    persist(next);
    try {
      if (!(await ensurePermission())) {
        setNote('denied');
        setBusy(false);
        await refreshStatus();
        return;
      }
      setScheduled(await scheduleAll(next));
      setBusy(false);
      await refreshStatus();
    } catch {
      setNote('error');
      setBusy(false);
    }
  };

  const test = async (key: ChannelKey) => {
    setBusy(true);
    try {
      if (!(await ensurePermission())) {
        setNote('denied');
      } else {
        await testChannel(key);
        setNote('tested');
      }
    } catch {
      setNote('error');
    }
    setBusy(false);
    await refreshStatus();
  };

  const exactOk = status ? status.exactAlarms || !status.needsExactRequest : true;
  const batteryOk = status ? status.batteryUnrestricted : true;

  const rows: { key: ChannelKey; on: boolean; toggle: (on: boolean) => void; times: { label: string; value: string; set: (v: string) => void }[] }[] = [
    {
      key: 'adhan',
      on: settings.adhan.enabled,
      toggle: (on) => void apply({ ...settings, adhan: { ...settings.adhan, enabled: on } }),
      times: [],
    },
    {
      key: 'azkar',
      on: settings.azkar.enabled,
      toggle: (on) => void apply({ ...settings, azkar: { ...settings.azkar, enabled: on } }),
      times: [
        { label: ar ? 'الصباح' : 'Morning', value: settings.azkar.morning, set: (v) => persist({ ...settings, azkar: { ...settings.azkar, morning: v } }) },
        { label: ar ? 'المساء' : 'Evening', value: settings.azkar.evening, set: (v) => persist({ ...settings, azkar: { ...settings.azkar, evening: v } }) },
      ],
    },
    {
      key: 'wird',
      on: settings.wird.enabled,
      toggle: (on) => void apply({ ...settings, wird: { ...settings.wird, enabled: on } }),
      times: [{ label: ar ? 'الوقت' : 'Time', value: settings.wird.time, set: (v) => persist({ ...settings, wird: { ...settings.wird, time: v } }) }],
    },
    {
      key: 'sleep',
      on: settings.sleep.enabled,
      toggle: (on) => void apply({ ...settings, sleep: { ...settings.sleep, enabled: on } }),
      times: [{ label: ar ? 'الوقت' : 'Time', value: settings.sleep.time, set: (v) => persist({ ...settings, sleep: { ...settings.sleep, time: v } }) }],
    },
    {
      key: 'general',
      on: settings.general.enabled,
      toggle: (on) => void apply({ ...settings, general: { ...settings.general, enabled: on } }),
      times: [{ label: ar ? 'الوقت' : 'Time', value: settings.general.time, set: (v) => persist({ ...settings, general: { ...settings.general, time: v } }) }],
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold">{ar ? 'الإشعارات' : 'Notifications'}</h1>

      {/* System state: each row only appears when something actually blocks the alerts. */}
      {permission === 'denied' ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4">
          <BellRing className="size-4 text-destructive" aria-hidden />
          <p className="flex-1 text-sm">{ar ? 'الإشعارات مقفولة للتطبيق.' : 'Notifications are off for this app.'}</p>
          <button type="button" onClick={() => void apply(settings)} className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            {ar ? 'اسمح بالإشعارات' : 'Allow notifications'}
          </button>
          <button type="button" onClick={() => void openNotificationSettings()} className="rounded-xl border border-border px-3 py-2 text-xs">
            {ar ? 'إعدادات النظام' : 'System settings'}
          </button>
        </div>
      ) : null}

      {!exactOk ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <AlarmClock className="size-4 text-amber-500" aria-hidden />
          <p className="flex-1 text-sm">
            {ar
              ? 'التوقيت مش مضمون بالدقيقة: أندرويد مش سامح للتطبيق بالمنبّهات الدقيقة، فالتنبيه ممكن يتأخر دقايق.'
              : 'Timing is not guaranteed to the minute: Android is not allowing exact alarms, so an alert can arrive a few minutes late.'}
          </p>
          <button type="button" onClick={() => void openExactAlarmSettings()} className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
            {ar ? 'اسمح بالمنبّهات الدقيقة' : 'Allow exact alarms'}
          </button>
        </div>
      ) : null}

      {!batteryOk ? (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
          <BatteryCharging className="size-4 text-amber-500" aria-hidden />
          <p className="flex-1 text-sm">
            {ar
              ? 'تحسين البطارية بيأخّر التنبيهات لما الموبايل يكون ساكن. اسمح للتطبيق يشتغل في الخلفية.'
              : 'Battery optimisation delays alerts while the phone is idle. Allow the app to run in the background.'}
          </p>
          <button type="button" onClick={() => void openBatterySettings()} className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
            {ar ? 'اسمح بالعمل في الخلفية' : 'Allow background'}
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        {rows.map((row) => {
          const channel = CHANNELS[row.key];
          return (
            <section key={row.key} className="rounded-2xl border border-border/70 bg-card/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold">{ar ? channel.nameAr : channel.nameEn}</h2>
                  <p className="text-xs text-muted-foreground">{channel.descriptionAr}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={ar ? 'جرّب الصوت' : 'Test the sound'}
                    onClick={() => void test(row.key)}
                    className="grid size-9 place-items-center rounded-xl border border-border text-muted-foreground"
                  >
                    <Play className="size-3.5" />
                  </button>
                  <Switch on={row.on} onChange={row.toggle} label={ar ? channel.nameAr : channel.nameEn} />
                </div>
              </div>
              {row.times.length ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {row.times.map((time) => (
                    <div key={time.label} className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{time.label}</span>
                      <TimeField value={time.value} onChange={time.set} label={time.label} />
                    </div>
                  ))}
                </div>
              ) : null}
              {row.key === 'adhan' ? (
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">{ar ? 'قبل الصلاة بـ' : 'Before the prayer'}</span>
                  <select
                    aria-label={ar ? 'قبل الصلاة بدقايق' : 'Minutes before'}
                    value={settings.adhan.leadMinutes}
                    onChange={(event) => void apply({ ...settings, adhan: { ...settings.adhan, leadMinutes: Number(event.target.value) } })}
                    className="h-9 rounded-lg border border-border bg-background px-2 text-sm tabular-nums"
                  >
                    {[0, 5, 10, 15, 20, 30].map((value) => (
                      <option key={value} value={value}>{value}</option>
                    ))}
                  </select>
                  <span className="text-xs text-muted-foreground">{ar ? 'دقيقة' : 'min'}</span>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void apply(settings)}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
          {ar ? 'احفظ وجدول' : 'Save and schedule'}
        </button>
        <button
          type="button"
          onClick={async () => {
            await cancelAll();
            setScheduled(0);
          }}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm"
        >
          {ar ? 'أوقف الكل' : 'Stop all'}
        </button>
        <button type="button" onClick={() => void refreshStatus()} className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm">
          <ShieldAlert className="size-4" />
          {ar ? 'افحص حالة النظام' : 'Check system state'}
        </button>
      </div>

      {scheduled !== null ? (
        <p className="text-xs text-accent-ink">
          {ar ? `متجدول ${scheduled} تنبيه.` : `${scheduled} alerts scheduled.`}
        </p>
      ) : null}
      {note === 'denied' ? (
        <p className="text-xs text-destructive">{ar ? 'لازم تسمح بالإشعارات من إعدادات النظام.' : 'Allow notifications in the system settings.'}</p>
      ) : null}
      {note === 'error' ? (
        <p className="text-xs text-destructive">{ar ? 'حصلت مشكلة — جرّب تاني.' : 'Something failed — try again.'}</p>
      ) : null}
      {note === 'tested' ? (
        <p className="text-xs text-accent-ink">{ar ? 'التجربة اتبعتت — هتوصل بعد 3 ثواني.' : 'Test sent — it arrives in 3 seconds.'}</p>
      ) : null}
    </div>
  );
}
