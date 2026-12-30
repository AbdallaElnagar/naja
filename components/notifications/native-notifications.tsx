'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';
import { Check, CircleHelp, Loader2, Pause, Play, ShieldAlert, X } from 'lucide-react';
import {
  CHANNELS,
  DEFAULT_SETTINGS,
  batteryStateOf,
  expectedChannelIds,
  normalizeSettings,
  cancelAll,
  channelState,
  ensurePermission,
  openBatterySettings,
  openExactAlarmSettings,
  openNotificationSettings,
  permissionGranted,
  scheduleAll,
  systemStatus,
  testChannel,
  recreateChannels,
  channelError,
  PRE_PRAYER_CHANNELS,
  pickDeviceSound,
  type ChannelKey,
  type NativeSettings,
  type SystemStatus,
} from '@/lib/native-notifications';
import { ADHAN_SOUNDS, TONE_SOUNDS, type SoundOption } from '@/lib/notification-sounds';

const KEY = 'naja-native-reminders';

function TimeField({ value, onChange, label }: { value: string; onChange: (next: string) => void; label: string }) {
  const [hour, minute] = value.split(':');
  const hours = Array.from({ length: 12 }, (_, index) => String(index + 1));
  const hour24 = Number(hour); const hour12 = String(hour24 % 12 || 12); const period = hour24 < 12 ? 'ص' : 'م';
  const emit = (h12: string, per: string, min: string) => { let h = Number(h12) % 12; if (per === 'م') h += 12; onChange(`${String(h).padStart(2, '0')}:${min}`); };
  const minutes = Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, '0'));
  if (!minutes.includes(minute)) minutes.push(minute);
  const cls = 'h-9 rounded-lg border border-border bg-background px-1 text-sm tabular-nums';
  return (
    <div dir="ltr" className="flex items-center gap-1">
      <select aria-label={label} value={hour12} onChange={(event) => emit(event.target.value, period, minute)} className={cls}>
        {hours.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
      <span className="text-sm text-muted-foreground">:</span>
      <select aria-label={label} value={minute} onChange={(event) => emit(hour12, period, event.target.value)} className={cls}>
        {minutes.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
      <select aria-label={label} value={period} onChange={(event) => emit(hour12, event.target.value, minute)} className={cls}><option value="ص">ص</option><option value="م">م</option></select>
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

/**
 * Pick a sound for one category: hear it first, then choose. Choosing
 * reschedules immediately, because Android channels are immutable — the
 * alerts move to the new sound's channel.
 */
function SoundPicker({
  label,
  options,
  value,
  ar,
  deviceTitle,
  onPick,
  onPickDevice,
}: {
  label: string;
  options: SoundOption[];
  value: string;
  ar: boolean;
  deviceTitle?: string;
  onPick: (id: string) => void;
  onPickDevice: () => void;
}) {
  const audio = React.useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = React.useState<string | null>(null);
  React.useEffect(() => () => audio.current?.pause(), []);
  const preview = (option: SoundOption) => {
    if (!option.preview) return;
    if (playing === option.id) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    audio.current?.pause();
    audio.current = new Audio(option.preview);
    audio.current.addEventListener('ended', () => setPlaying(null));
    void audio.current.play().then(() => setPlaying(option.id)).catch(() => setPlaying(null));
  };
  return (
    <div className="mt-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <li key={option.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => (option.id === 'device' ? onPickDevice() : onPick(option.id))}
                aria-pressed={selected}
                className={`flex h-10 flex-1 items-center justify-between rounded-xl border px-3 text-sm ${selected ? 'border-primary bg-primary/10 font-semibold' : 'border-border'}`}
              >
                <span>{option.id === 'device' && selected && deviceTitle ? `${ar ? 'صوت الجهاز' : 'Device sound'}: ${deviceTitle}` : ar ? option.nameAr : option.nameEn}</span>
                {selected ? <Check className="size-4 text-primary" aria-hidden /> : null}
              </button>
              {option.preview ? (
                <button
                  type="button"
                  aria-label={ar ? `اسمع ${option.nameAr}` : `Preview ${option.nameEn}`}
                  onClick={() => preview(option)}
                  className="grid size-10 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground"
                >
                  {playing === option.id ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Tri-state diagnosis icon: unknown is a question mark, never a green check. */
function StateIcon({ ok }: { ok: boolean | null }) {
  if (ok === null) return <CircleHelp className="size-4 text-muted-foreground" aria-hidden />;
  return ok
    ? <Check className="size-4 text-primary" aria-hidden />
    : <X className="size-4 text-destructive" aria-hidden />;
}

/** The whole notifications screen inside the app: native scheduling, nothing about browsers. */
export function NativeNotifications({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [settings, setSettings] = React.useState<NativeSettings>(DEFAULT_SETTINGS);
  const settingsRef = React.useRef(settings);
  settingsRef.current = settings;
  const [status, setStatus] = React.useState<SystemStatus | null>(null);
  const [permission, setPermission] = React.useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [channels, setChannels] = React.useState<
    Record<string, { exists: boolean; highImportance: boolean; importance: number; sound: string | null } | null> | null
  >(null);
  const [busy, setBusy] = React.useState(false);
  const [scheduled, setScheduled] = React.useState<number | null>(null);
  const [note, setNote] = React.useState<'idle' | 'denied' | 'error' | 'tested' | 'recreated' | 'working' | 'copied'>('idle');
  const [busyKey, setBusyKey] = React.useState<string | null>(null);
  const [build, setBuild] = React.useState<{ web: string | null; app: string | null }>({ web: null, app: null });
  const [faults, setFaults] = React.useState<Record<string, string>>({});
  const [platform, setPlatform] = React.useState<{ platform: string; native: boolean; capacitor: boolean }>({
    platform: '?',
    native: false,
    capacitor: false,
  });

  const refreshStatus = React.useCallback(async (current: NativeSettings = settingsRef.current) => {
    // In parallel, each already time-bounded in the lib: one stuck native
    // call must not leave every other diagnostic unknown forever. Each
    // channel is isolated too — one failure used to blank all five rows.
    const nextFaults: Record<string, string> = {};
    const fail = (key: string) => (error: unknown) => {
      nextFaults[key] = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      return null;
    };
    const expected = expectedChannelIds(current);
    const [nextStatus, entries, granted] = await Promise.all([
      systemStatus().catch(fail('status')),
      Promise.all(
        Object.entries(expected).map(async ([key, id]) => {
          try {
            const state = await channelState(id);
            return [key, {
              exists: state.exists,
              highImportance: state.highImportance,
              importance: state.importance,
              sound: state.sound ?? null,
            }] as const;
          } catch (error) {
            fail(`channel:${key}`)(error);
            return [key, null] as const;
          }
        }),
      ),
      permissionGranted().catch(fail('permission')),
    ]);
    setStatus(nextStatus);
    setChannels(Object.fromEntries(entries));
    setPermission(granted === null ? 'unknown' : granted ? 'granted' : 'denied');
    setFaults(nextFaults);
  }, []);

  // Which build is on screen: the web bundle the phone actually loaded and the
  // installed app. Without it, "the fix is not showing" cannot be told apart
  // from "the phone is still running yesterday's bundle".
  React.useEffect(() => {
    const bridge = (window as unknown as {
      Capacitor?: { getPlatform?: () => string; isNativePlatform?: () => boolean };
    }).Capacitor;
    setPlatform({
      platform: bridge?.getPlatform?.() ?? 'none',
      native: Boolean(bridge?.isNativePlatform?.()),
      capacitor: Boolean(bridge),
    });

    void (async () => {
      try {
        const status = (await fetch(apiUrl('/api/status'), { cache: 'no-store' }).then((r) => r.json())) as { commit?: string };
        const { installedVersion } = await import('@/lib/native-notifications');
        const app = await installedVersion();
        setBuild({ web: status?.commit ? status.commit.slice(0, 7) : null, app });
      } catch {
        /* leave it blank rather than guess */
      }
    })();
  }, []);

  React.useEffect(() => {
    // Check the channels for the user's actual sound choices: refreshing
    // with the defaults first reported the wrong ids as missing/present.
    let current = DEFAULT_SETTINGS;
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) current = normalizeSettings(JSON.parse(raw));
    } catch {
      /* defaults are fine */
    }
    setSettings(current);
    settingsRef.current = current;
    void refreshStatus(current);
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
        await refreshStatus(next);
        return;
      }
      setScheduled(await scheduleAll(next));
      setBusy(false);
      await refreshStatus(next);
    } catch {
      setNote('error');
      setBusy(false);
    }
  };

  const test = async (key: ChannelKey) => {
    setBusy(true);
    setBusyKey(`test:${key}`);
    setNote('working');
    try {
      if (!(await ensurePermission())) {
        setNote('denied');
      } else {
        await testChannel(key, settings);
        setNote('tested');
      }
    } catch {
      setNote('error');
    } finally {
      setBusy(false);
      setBusyKey(null);
    }
    await refreshStatus(settings);
  };

  // Unknown is not OK: a failed/absent status used to render green checks.
  const exactOk = status ? status.exactAlarms || !status.needsExactRequest : null;
  const batteryState = batteryStateOf(status);
  const batteryOk = batteryState === 'unknown' ? null : batteryState === 'exempt';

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
      <h1 className="text-title font-semibold">{ar ? 'الإشعارات' : 'Notifications'}</h1>

      {/* Where the alerts are blocked, one row per gate, each with the screen that fixes it. */}
      <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="size-4 text-accent-ink" aria-hidden />
          {ar ? 'التشخيص' : 'Diagnosis'}
        </h2>
        <ul className="flex flex-col gap-2 text-sm">
          <li className="flex flex-wrap items-center gap-2">
            <StateIcon ok={status?.notificationsEnabled === false || permission === 'denied' ? false : permission === 'granted' && status ? true : null} />
            <span className="flex-1">
              {ar ? 'إذن الإشعارات' : 'Notification permission'}
              {permission === 'unknown' && !status ? (
                <span className="ms-1 text-xs text-muted-foreground">{ar ? '— لسه بنفحص' : '— checking'}</span>
              ) : null}
            </span>
            {status?.notificationsEnabled === false || permission === 'denied' ? (
              <button type="button" onClick={() => void openNotificationSettings()} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                {ar ? 'افتح الإعدادات' : 'Open settings'}
              </button>
            ) : null}
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <StateIcon ok={exactOk} />
            <span className="flex-1">
              {ar ? 'المنبّه الدقيق' : 'Exact alarms'}
              {exactOk === null ? <span className="ms-1 text-xs text-muted-foreground">{ar ? '— غير معروف' : '— unknown'}</span> : null}
            </span>
            {exactOk === false ? (
              <button type="button" onClick={() => void openExactAlarmSettings()} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                {ar ? 'اسمح' : 'Allow'}
              </button>
            ) : null}
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <StateIcon ok={batteryOk} />
            <span className="flex-1">
              {ar ? 'استثناء توفير البطارية' : 'Battery optimisation exemption'}
              <span className="ms-1 text-xs text-muted-foreground">
                {batteryState === 'exempt'
                  ? ar ? '— مستثنى، التنبيهات مش هتتأخر بسبب البطارية' : '— exempt'
                  : batteryState === 'optimized'
                    ? ar ? '— خاضع لتوفير البطارية، التنبيهات ممكن تتأخر' : '— optimised, alerts may be delayed'
                    : ar ? '— غير معروف' : '— unknown'}
              </span>
            </span>
            {batteryState === 'optimized' ? (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await openBatterySettings();
                  } catch {
                    setNote('error');
                  }
                }}
                className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
              >
                {ar ? 'استثنِ نَجا' : 'Exempt Naja'}
              </button>
            ) : null}
          </li>
          {Object.entries(expectedChannelIds(settings)).map(([key, id]) => {
            const state = channels?.[key];
            const ok = state == null ? null : state.exists && state.highImportance;
            const leadPrayer = key.startsWith('adhan-lead-') ? key.slice('adhan-lead-'.length) : null;
            const label = leadPrayer
              ? ar ? PRE_PRAYER_CHANNELS[leadPrayer].nameAr : `Before ${leadPrayer} prayer`
              : ar ? CHANNELS[key as ChannelKey].nameAr : CHANNELS[key as ChannelKey].nameEn;
            const lowImportance = Boolean(state?.exists && !state.highImportance);
            return (
              <li key={key} className="flex flex-wrap items-center gap-2">
                <StateIcon ok={ok} />
                <span className="flex-1">
                  {label}
                  <span className="ms-1 text-xs text-muted-foreground">
                    {state == null
                      ? ar ? '— لسه بنفحص' : '— checking'
                      : !state.exists
                        ? ar ? '— مش موجودة' : '— missing'
                        : lowImportance
                          ? ar ? `— أولوية منخفضة (${state.importance})` : `— low importance (${state.importance})`
                          : state.sound
                            ? ''
                            : ar ? '— بدون صوت' : '— no sound'}
                  </span>
                  <span className="numerals-ltr block text-[11px] text-muted-foreground" dir="ltr">{id}</span>
                  {state && !state.exists ? (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {ar
                        ? 'الإشعارات المرسلة على قناة مش موجودة بتتشال من النظام قبل ما تظهر. أعد إنشاءها وبعدها جرّب.'
                        : 'Android drops alerts sent to a missing channel. Recreate it, then test.'}
                    </span>
                  ) : null}
                  {lowImportance ? (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {ar
                        ? 'الأولوية دي متظبطة من إعدادات النظام ومش هتتغير بإعادة الإنشاء — ارفعها من إعدادات القناة.'
                        : 'Importance is set in system settings and recreate cannot change it — raise it there.'}
                    </span>
                  ) : null}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    if (lowImportance) {
                      await openNotificationSettings();
                      return;
                    }
                    setBusyKey(`recreate:${key}`);
                    setNote('working');
                    try {
                      await recreateChannels(settings);
                      await refreshStatus(settings);
                      setNote('recreated');
                    } catch {
                      setNote('error');
                    }
                    setBusyKey(null);
                  }}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs disabled:opacity-60"
                  disabled={busyKey !== null}
                >
                  {busyKey === `recreate:${key}`
                    ? ar ? 'بتتعمل…' : 'Working…'
                    : lowImportance
                      ? ar ? 'إعدادات القناة' : 'Channel settings'
                      : ar ? 'أعد إنشاءها' : 'Recreate'}
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={() => void test('adhan')}
          className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground"
        >
          <Play className="size-4" />
          {busyKey?.startsWith('test:') ? (ar ? 'بيبعت…' : 'Sending…') : ar ? 'جرّب إشعار دلوقتي' : 'Send a notification now'}
        </button>

        {/* Feedback sits next to the button that was pressed, not at the bottom
            of the page where the user cannot see it. */}
        <button
          type="button"
          onClick={async () => {
            const lines = [
              `platform: ${platform.platform} native: ${platform.native} capacitor: ${platform.capacitor}`,
              `web: ${build.web ?? '?'} app: ${build.app ?? '?'}`,
              `permission: ${permission}`,
              `exactAlarms: ${status?.exactAlarms ?? '?'} needsRequest: ${status?.needsExactRequest ?? '?'}`,
              `battery: state=${batteryState} unrestricted=${status?.batteryUnrestricted ?? '?'} standbyBucket=${status?.standbyBucket ?? '?'} sdk: ${status?.sdk ?? '?'} device: ${status?.manufacturer ?? '?'} ${status?.model ?? ''}`,
              `sounds: adhan=${settings.adhan.sound} lead=${settings.adhan.leadMinutes}min azkar=${settings.azkar.sound} wird=${settings.wird.sound} sleep=${settings.sleep.sound} general=${settings.general.sound}`,
              ...(channels
                ? Object.entries(expectedChannelIds(settings)).map(
                    ([key, id]) =>
                      `${key} (${id}): exists=${channels[key]?.exists ?? 'unknown'} importance=${channels[key]?.importance ?? 'unknown'} high=${channels[key]?.highImportance ?? 'unknown'} sound=${channels[key]?.sound ?? 'none'}`,
                  )
                : ['channels: unknown']),
              `lastError: ${channelError() ?? 'none'}`,
              ...(Object.keys(faults).length ? Object.entries(faults).map(([k, v]) => `error ${k}: ${v}`) : ['errors: none']),
            ];
            try {
              await navigator.clipboard.writeText(lines.join('\n'));
              setNote('copied');
            } catch {
              setNote('error');
            }
          }}
          className="mt-2 inline-flex h-9 w-full items-center justify-center rounded-xl border border-border text-xs"
        >
          {ar ? 'انسخ التشخيص (سطر واحد لكل بند)' : 'Copy diagnostics'}
        </button>

        <p className="numerals-ltr mt-3 text-xs text-muted-foreground">
          {ar ? 'الواجهة' : 'web'} {build.web ?? '—'} · {ar ? 'التطبيق' : 'app'} {build.app ?? '—'} · platform {platform.platform}
        </p>
        {Object.entries(faults).length ? (
          <ul className="numerals-ltr mt-1 flex flex-col gap-0.5 text-xs text-destructive">
            {Object.entries(faults).map(([key, message]) => (
              <li key={key} dir="ltr">
                {key}: {message}
              </li>
            ))}
          </ul>
        ) : null}

        <p aria-live="polite" className="mt-2 min-h-5 text-xs">
          {note === 'working' ? <span className="text-muted-foreground">{ar ? 'بيشتغل…' : 'Working…'}</span> : null}
          {note === 'recreated' ? <span className="text-accent-ink">{ar ? 'اتعملت القنوات من جديد — شوف الحالة فوق.' : 'Channels rebuilt — see the state above.'}</span> : null}
          {note === 'tested' ? <span className="text-accent-ink">{ar ? 'التجربة اتبعتت دلوقتي.' : 'Test sent now.'}</span> : null}
          {note === 'denied' ? <span className="text-destructive">{ar ? 'لازم تسمح بالإشعارات من إعدادات النظام.' : 'Allow notifications in the system settings.'}</span> : null}
          {note === 'copied' ? <span className="text-accent-ink">{ar ? 'اتنسخ — ابعته زي ما هو.' : 'Copied.'}</span> : null}
          {note === 'error' ? (
            <span className="text-destructive">
              {ar ? 'حصلت مشكلة — جرّب تاني.' : 'Something failed — try again.'}
              {channelError() ? <span className="numerals-ltr block text-xs opacity-80">{channelError()}</span> : null}
            </span>
          ) : null}
        </p>
      </section>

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
              <SoundPicker
                label={row.key === 'adhan' ? (ar ? 'صوت الأذان' : 'Adhan voice') : ar ? 'نغمة التنبيه' : 'Alert tone'}
                options={row.key === 'adhan' ? ADHAN_SOUNDS : TONE_SOUNDS}
                value={settings[row.key].sound}
                ar={ar}
                deviceTitle={settings[row.key].deviceTitle}
                onPick={(id) => void apply({ ...settings, [row.key]: { ...settings[row.key], sound: id } } as NativeSettings)}
                onPickDevice={async () => {
                  try {
                    const picked = await pickDeviceSound(row.key);
                    await apply({
                      ...settings,
                      [row.key]: { ...settings[row.key], sound: 'device', deviceChannelId: picked.channelId, deviceTitle: picked.title },
                    } as NativeSettings);
                  } catch {
                    /* picker cancelled or unavailable outside the app */
                  }
                }}
              />
              {row.key === 'adhan' ? (
                <div className="mt-3 rounded-xl border border-border/70 bg-background/60 px-3 py-2.5">
                  <p className="text-xs leading-6 text-muted-foreground">
                    {ar
                      ? 'تنبيه بصوت بشري قبل كل صلاة: «اقترب وقت صلاة الفجر» وهكذا لكل صلاة. اختر قبلها بكام دقيقة:'
                      : 'A human-voice alert before every prayer, naming the prayer. Choose how many minutes before:'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[0, 5, 10, 15, 20, 30, 45, 60].map((minutes) => (
                      <button
                        key={minutes}
                        type="button"
                        aria-pressed={settings.adhan.leadMinutes === minutes}
                        onClick={() => void apply({ ...settings, adhan: { ...settings.adhan, leadMinutes: minutes } })}
                        className={`h-9 rounded-xl border px-3 text-sm ${settings.adhan.leadMinutes === minutes ? 'border-primary bg-primary/10 font-semibold' : 'border-border'}`}
                      >
                        {minutes === 0 ? (ar ? 'إيقاف' : 'Off') : ar ? `${minutes} دقيقة` : `${minutes} min`}
                      </button>
                    ))}
                  </div>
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

      <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">{ar ? 'رسالة اليوم — كل ساعتين' : 'Daily Message — every 2 hours'}</h2>
            <p className="text-xs text-muted-foreground">{ar ? 'رسالة دينية محفزة مختلفة تذكّرك بالعبادة، من غير تكرار قريب' : 'A varied motivational faith reminder, without near repeats'}</p>
          </div>
          <Switch on={settings.quotes.enabled} onChange={(on) => void apply({ ...settings, quotes: { ...settings.quotes, enabled: on } })} label={ar ? 'رسالة اليوم كل ساعتين' : 'Daily Message every 2 hours'} />
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{ar ? 'ساعات الهدوء 11 بالليل – 5 الفجر' : 'Quiet hours 11pm – 5am'}</p>
          <Switch on={settings.quotes.quietHours} onChange={(on) => void apply({ ...settings, quotes: { ...settings.quotes, quietHours: on } })} label={ar ? 'ساعات الهدوء' : 'Quiet hours'} />
        </div>
      </section>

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
        <p className="text-xs text-accent-ink">{ar ? 'التجربة اتبعتت دلوقتي.' : 'Test sent now.'}</p>
      ) : null}
    </div>
  );
}
