'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';
import { Bell, BellOff, Loader2, Send, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';

type Prefs = {
  enabled: boolean;
  morning: boolean;
  morning_time: string;
  evening: boolean;
  evening_time: string;
  sleep: boolean;
  sleep_time: string;
  adhan: boolean;
  adhan_lead_minutes: number;
  quiet_hours: boolean;
  timezone: string;
};

/** The technical line, kept for the «تفاصيل» disclosure and the console only. */
function describe(cause: unknown): string {
  if (cause instanceof Error) return `${cause.name}: ${cause.message}`;
  try {
    return JSON.stringify(cause);
  } catch {
    return String(cause);
  }
}

/** What the reader sees, per failure. Never a raw code. */
const MESSAGES: Record<string, { ar: string; en: string }> = {
  denied: {
    ar: 'الإشعارات مرفوضة من إعدادات المتصفح. اضغط القفل اللي جنب عنوان الموقع ← «الإشعارات» ← «السماح»، وبعدها ارجع هنا واضغط «شغّل الإشعارات» تاني.',
    en: 'Notifications are blocked in your browser. Tap the lock next to the address, allow notifications, then come back and try again.',
  },
  dismissed: {
    ar: 'لازم تضغط «السماح» في نافذة المتصفح عشان الإشعارات تشتغل. جرّب تاني واضغط السماح.',
    en: 'You need to tap Allow in the browser prompt. Try again and choose Allow.',
  },
  permission: {
    ar: 'المتصفح رفض طلب الإذن. اتأكد إنك بتفتح الموقع من رابط https ومش في وضع التصفح المتخفي، وجرّب تاني.',
    en: 'The browser refused the permission request. Make sure you are on https and not in private mode, then try again.',
  },
  inapp: {
    ar: 'إنت فاتح الصفحة من جوّه تطبيق تاني (واتساب أو انستجرام مثلًا). الإشعارات مش بتشتغل في المتصفح الداخلي — اضغط القائمة ⋮ واختار «فتح في كروم»، وبعدها شغّل الإشعارات من هناك.',
    en: 'This page is open inside another app (WhatsApp, Instagram...). Notifications do not work in those browsers — open it in Chrome from the ⋮ menu, then enable them there.',
  },
  unsupportedPush: {
    ar: 'المتصفح منع تسجيل الإشعارات. اتأكد من تلات حاجات: (1) إنك مش في وضع التصفح المتخفي، (2) إن إشعارات كروم نفسه مسموحة من إعدادات الموبايل ← التطبيقات ← كروم ← الإشعارات، (3) إن الصفحة مفتوحة في كروم مش جوّه تطبيق تاني. وبعدها جرّب تاني.',
    en: 'The browser refused the push registration. Check three things: you are not in private mode, Chrome itself is allowed to post notifications in the phone settings, and the page is open in Chrome rather than inside another app. Then try again.',
  },
  subscribe: {
    ar: 'حصلت مشكلة وإحنا بنسجّل الجهاز. اضغط «شغّل الإشعارات» تاني — لو كرّرت نفس المشكلة افتح «تفاصيل» وابعتلي السطر اللي فيها.',
    en: 'Something failed while registering this device. Tap again; if it repeats, open Details and send the line inside.',
  },
  load: {
    ar: 'مش قادر أقرأ إعداداتك دلوقتي. حدّث الصفحة وجرّب تاني.',
    en: 'Your settings could not be loaded. Refresh and try again.',
  },
  save: {
    ar: 'مش قادر أحفظ التغيير. جرّب تاني.',
    en: 'The change could not be saved. Try again.',
  },
};

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}


/**
 * Hour and minute as two plain selects: the browser's own time input follows the
 * device locale and prints "05:30 PM" in an Arabic screen, which reads wrong next
 * to everything else here. This keeps 12-hour ص/م everywhere.
 */
function TimeField({ value, onChange, label }: { value: string; onChange: (next: string) => void; label: string }) {
  const [hour, minute] = value.split(':');
  const hours = Array.from({ length: 12 }, (_, index) => String(index + 1));
  const hour24 = Number(hour); const hour12 = String(hour24 % 12 || 12); const period = hour24 < 12 ? 'ص' : 'م';
  const emit = (h12: string, per: string, min: string) => { let h = Number(h12) % 12; if (per === 'م') h += 12; onChange(`${String(h).padStart(2, '0')}:${min}`); };
  const minutes = Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, '0'));
  if (!minutes.includes(minute)) minutes.push(minute);

  const selectClass = 'h-8 rounded-lg border border-border bg-background px-1 text-xs tabular-nums';

  return (
    <div dir="ltr" className="flex items-center gap-1">
      <select aria-label={label} value={hour12} onChange={(event) => emit(event.target.value, period, minute)} className={selectClass}>
        {hours.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
      <span className="text-xs text-muted-foreground">:</span>
      <select aria-label={label} value={minute} onChange={(event) => emit(hour12, period, event.target.value)} className={selectClass}>
        {minutes.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
      <select aria-label={label} value={period} onChange={(event) => emit(hour12, event.target.value, minute)} className={selectClass}><option value="ص">ص</option><option value="م">م</option></select>
    </div>
  );
}

export function NotificationsClient({ signedIn, locale, labels }: { signedIn: boolean; locale: 'ar' | 'en'; labels: Record<string, string> }) {
  const [supported, setSupported] = React.useState(true);
  const [permission, setPermission] = React.useState<NotificationPermission>('default');
  const [prefs, setPrefs] = React.useState<Prefs | null>(null);
  const [devices, setDevices] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [testState, setTestState] = React.useState<'idle' | 'sending' | 'done' | 'failed'>('idle');
  const [testCount, setTestCount] = React.useState(0);
  const [iosHint, setIosHint] = React.useState(false);
  const [inApp, setInApp] = React.useState(false);
  const [error, setError] = React.useState<{ code: string; detail: string } | null>(null);

  React.useEffect(() => {
    const hasPush = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;
    setSupported(hasPush);
    if (typeof Notification !== 'undefined') setPermission(Notification.permission);

    const ua = navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setIosHint(isIos && !standalone);
    // In-app browsers (WhatsApp, Instagram, Facebook, Android WebView) expose no
    // Push API at all, which surfaces as a bare "permission denied" on subscribe.
    setInApp(/\bwv\b|WebView|Instagram|FBAN|FBAV|Line\/|WhatsApp/i.test(ua));

    if (!signedIn) return;
    fetch(apiUrl('/api/notifications/prefs'))
      .then((res) => res.json())
      .then((data: { prefs?: Prefs; devices?: number | null }) => {
        if (data.prefs) setPrefs(data.prefs);
      })
      .catch((cause: unknown) => setError({ code: 'load', detail: describe(cause) }));

    navigator.serviceWorker
      ?.getRegistration('/sw.js')
      .then((registration) => registration?.pushManager.getSubscription())
      .then((sub) => {
        if (sub) setDevices((value) => Math.max(value, 1));
      })
      .catch(() => {});
  }, [signedIn]);

  const save = async (patch: Partial<Prefs>) => {
    setPrefs((current) => (current ? { ...current, ...patch } : current));
    await fetch(apiUrl('/api/notifications/prefs'), {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(patch),
    }).catch((cause: unknown) => setError({ code: 'save', detail: describe(cause) }));
  };

  const enable = async () => {
    setBusy(true);
    setError(null);

    // The permission prompt has to be the first thing after the tap: Chrome on
    // Android drops the user activation once an await has run, and then answers
    // "denied" without ever showing the dialog.
    let asked: NotificationPermission = 'denied';
    try {
      if (typeof Notification === 'undefined') throw new Error('Notification API missing');
      asked = await Notification.requestPermission();
    } catch (cause) {
      console.error('[naja] notification permission request failed:', cause);
      setBusy(false);
      setError({ code: 'permission', detail: describe(cause) });
      return;
    }
    setPermission(asked);
    if (asked !== 'granted') {
      setBusy(false);
      setError({ code: asked === 'denied' ? 'denied' : 'dismissed', detail: `permission=${asked}` });
      return;
    }

    try {
      const registration = (await navigator.serviceWorker.getRegistration('/sw.js')) ?? (await navigator.serviceWorker.register('/sw.js'));
      await navigator.serviceWorker.ready;

      const keyResponse = await fetch(apiUrl('/api/push/public-key'));
      const { key } = (await keyResponse.json()) as { key?: string };
      if (!key) throw new Error(`no VAPID key (${keyResponse.status})`);

      // A subscription made with an older VAPID key can never be reused and makes
      // subscribe() throw InvalidStateError, so drop whatever is there first.
      const existing = await registration.pushManager.getSubscription();
      if (existing) await existing.unsubscribe().catch(() => undefined);

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      });

      const payload = subscription.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
      const response = await fetch(apiUrl('/api/push/subscribe'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...payload, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, label: navigator.platform }),
      });
      if (!response.ok) throw new Error(`subscribe route ${response.status}`);

      const refreshed = await fetch(apiUrl('/api/notifications/prefs')).then((res) => res.json()).catch(() => null);
      if (refreshed?.devices != null) setDevices(Number(refreshed.devices) || 1);
      else setDevices((value) => Math.max(value, 1));
      await save({ enabled: true });
    } catch (cause) {
      console.error('[naja] push subscribe failed:', cause);
      const message = cause instanceof Error ? `${cause.name}: ${cause.message}` : String(cause);
      const blocked = /permission denied|not supported|incognito/i.test(message);
      setError({ code: blocked ? 'unsupportedPush' : 'subscribe', detail: message });
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js');
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await fetch(apiUrl('/api/push/unsubscribe'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setDevices(0);
      await save({ enabled: false });
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setTestState('sending');
    const response = await fetch(apiUrl('/api/push/test'), { method: 'POST' }).catch(() => null);
    if (!response?.ok) {
      setTestState('failed');
      return;
    }
    const data = (await response.json()) as { sent?: number };
    setTestCount(data.sent ?? 0);
    setTestState('done');
  };

  const on = prefs?.enabled && permission === 'granted' && devices > 0;

  const row = (title: string, checked: boolean, onChange: (value: boolean) => void, extra?: React.ReactNode) => (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
      <span className="text-sm">{title}</span>
      <div className="flex items-center gap-3">
        {extra}
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={title}
          onClick={() => onChange(!checked)}
          className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-muted')}
        >
          <span
            className={cn(
              'absolute top-0.5 size-5 rounded-full bg-background transition-all',
              checked ? 'start-[1.375rem]' : 'start-0.5',
            )}
          />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {!supported ? (
        <p className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          {locale === 'ar'
            ? 'المتصفح ده مش بيدعم الإشعارات. جرّب كروم أو سفاري على الموبايل، أو حدّث المتصفح.'
            : 'This browser does not support notifications. Try Chrome or Safari on a phone, or update the browser.'}
        </p>
      ) : null}

      {inApp ? (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4">
          <p className="text-sm font-semibold">{locale === 'ar' ? 'افتح الصفحة في كروم الأول' : 'Open this page in Chrome first'}</p>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">{MESSAGES.inapp[locale]}</p>
        </div>
      ) : null}

      {iosHint ? (
        <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Smartphone className="size-4" aria-hidden />
            {labels.iosTitle}
          </p>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">{labels.iosBody}</p>
        </div>
      ) : null}

      <div className={cn('rounded-3xl border p-4', on ? 'border-primary/50 bg-primary/10' : 'border-border bg-card')}>
        <div className="flex items-start gap-3">
          <span className={cn('grid size-10 place-items-center rounded-full', on ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground')}>
            {on ? <Bell className="size-5" aria-hidden /> : <BellOff className="size-5" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{on ? labels.on : labels.off}</p>
            {permission === 'denied' ? (
              <p className="mt-1 text-xs leading-6 text-muted-foreground">
                {labels.denied} — {labels.deniedHelp}
              </p>
            ) : null}
            {!signedIn ? <p className="mt-1 text-xs leading-6 text-muted-foreground">{labels.signIn}</p> : null}
            {error ? (
              <div className="mt-1">
                <p className="text-xs leading-6 text-destructive">{(MESSAGES[error.code] ?? MESSAGES.subscribe)[locale]}</p>
                <details className="mt-1">
                  <summary className="cursor-pointer text-xs text-muted-foreground">{locale === 'ar' ? 'تفاصيل' : 'Details'}</summary>
                  <p className="mt-1 break-all text-xs text-muted-foreground">{error.detail}</p>
                </details>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {on ? (
            <button type="button" onClick={disable} disabled={busy} className="h-10 rounded-xl border border-border px-4 text-sm">
              {labels.disable}
            </button>
          ) : (
            <button
              type="button"
              onClick={enable}
              disabled={busy || !signedIn || !supported || permission === 'denied' || inApp}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Bell className="size-4" aria-hidden />}
              {labels.enable}
            </button>
          )}
          <button
            type="button"
            onClick={test}
            disabled={!on || testState === 'sending'}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm disabled:opacity-50"
          >
            <Send className="size-4" aria-hidden />
            {testState === 'sending' ? labels.testing : labels.test}
          </button>
        </div>
        {testState === 'done' ? (
          <p className="mt-2 text-xs text-accent-ink">
            {labels.testResult} <span className="numerals-ltr tabular-nums">{testCount}</span> {labels.devicesUnit}
          </p>
        ) : null}
        {testState === 'failed' ? <p className="mt-2 text-xs text-destructive">مفيش جهاز متسجل.</p> : null}
      </div>

      {prefs ? (
        <div className="flex flex-col gap-2">
          <p className="px-1 text-xs font-semibold text-muted-foreground">{labels.daily}</p>
          {row(labels.morning, prefs.morning, (value) => save({ morning: value }), (
            <TimeField
              value={prefs.morning_time}
              onChange={(next) => save({ morning_time: next })}
              label={labels.time}
            />
          ))}
          {row(labels.evening, prefs.evening, (value) => save({ evening: value }), (
            <TimeField
              value={prefs.evening_time}
              onChange={(next) => save({ evening_time: next })}
              label={labels.time}
            />
          ))}
          {row(labels.sleep, prefs.sleep, (value) => save({ sleep: value }), (
            <TimeField
              value={prefs.sleep_time}
              onChange={(next) => save({ sleep_time: next })}
              label={labels.time}
            />
          ))}

          <p className="mt-2 px-1 text-xs font-semibold text-muted-foreground">{labels.adhanSection}</p>
          {row(labels.adhan, prefs.adhan, (value) => save({ adhan: value }))}
          {prefs.adhan ? (
            <>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
                <span className="min-w-0">
                  <span className="block text-sm">{labels.lead}</span>
                  <span className="block text-xs text-muted-foreground">{labels.leadHint}</span>
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={labels.less}
                    onClick={() => save({ adhan_lead_minutes: Math.max(0, prefs.adhan_lead_minutes - 5) })}
                    className="grid size-8 place-items-center rounded-lg border border-border text-sm"
                  >
                    −
                  </button>
                  <span className="numerals-ltr w-14 text-center text-sm tabular-nums">
                    {prefs.adhan_lead_minutes} {labels.minutes}
                  </span>
                  <button
                    type="button"
                    aria-label={labels.more}
                    onClick={() => save({ adhan_lead_minutes: Math.min(60, prefs.adhan_lead_minutes + 5) })}
                    className="grid size-8 place-items-center rounded-lg border border-border text-sm"
                  >
                    +
                  </button>
                </div>
              </div>
              <p className="px-1 text-xs leading-6 text-muted-foreground">{labels.needCity}</p>
            </>
          ) : null}
          {row(labels.quiet, prefs.quiet_hours, (value) => save({ quiet_hours: value }))}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 opacity-60">
            <span className="min-w-0">
              <span className="block text-sm">{labels.vibration}</span>
              <span className="block text-xs text-muted-foreground">{labels.vibrationHint}</span>
            </span>
            <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
              {labels.withApp}
            </span>
          </div>

          <p className="px-1 text-xs leading-6 text-muted-foreground">{labels.note}</p>
        </div>
      ) : null}
    </div>
  );
}
