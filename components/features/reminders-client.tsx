'use client';

import * as React from 'react';
import { BellPlus, Trash2 } from 'lucide-react';

type Reminder = { id: number; title: string; time: string; daily: boolean };
const KEY = 'naja-custom-reminders';

function load(): Reminder[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? '[]') as Reminder[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.title && item.time) : [];
  } catch {
    return [];
  }
}

/**
 * Custom reminders. Inside the Android app they are scheduled natively on
 * the general-reminders channel (with its chosen tone), so they arrive with
 * the app closed; in a browser they fire while the site is open.
 */
export function RemindersClient({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [items, setItems] = React.useState<Reminder[]>([]);
  const [title, setTitle] = React.useState('');
  const [time, setTime] = React.useState('20:00');
  const [daily, setDaily] = React.useState(true);
  const [note, setNote] = React.useState<string | null>(null);
  const timers = React.useRef<number[]>([]);

  const scheduleWeb = React.useCallback((list: Reminder[]) => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    for (const item of list) {
      const [hour, minute] = item.time.split(':').map(Number);
      const at = new Date();
      at.setHours(hour, minute, 0, 0);
      if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
      const delay = at.getTime() - Date.now();
      if (delay > 2_147_483_647) continue;
      timers.current.push(
        window.setTimeout(() => {
          new Notification(item.title, { body: ar ? 'تذكير من نَجا' : 'A reminder from Naja' });
          if (item.daily) scheduleWeb(load());
        }, delay),
      );
    }
  }, [ar]);

  const scheduleNative = React.useCallback(async (list: Reminder[]) => {
    try {
      const [{ isNativeApp, ensureChannels, ensurePermission, normalizeSettings, channelId }, { LocalNotifications }] =
        await Promise.all([import('@/lib/native-notifications'), import('@capacitor/local-notifications')]);
      if (!isNativeApp()) return false;
      if (!(await ensurePermission())) return false;
      const raw = window.localStorage.getItem('naja-native-reminders');
      const settings = normalizeSettings(raw ? JSON.parse(raw) : null);
      // The general channel must exist before scheduling onto it, or
      // Android drops the reminder silently.
      await ensureChannels(settings);
      const pending = await LocalNotifications.getPending();
      const ours = pending.notifications.filter((item) => item.id >= 3000 && item.id < 4000);
      if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((item) => ({ id: item.id })) });
      if (list.length) {
        await LocalNotifications.schedule({
          notifications: list.map((item) => {
            const [hour, minute] = item.time.split(':').map(Number);
            const at = new Date();
            at.setHours(hour, minute, 0, 0);
            if (!item.daily && at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
            return {
              id: item.id,
              title: item.title,
              body: ar ? 'تذكير من نَجا' : 'A reminder from Naja',
              channelId: channelId('general', settings),
              smallIcon: 'ic_stat_naja',
              schedule: item.daily
                ? { on: { hour, minute }, allowWhileIdle: true }
                : { at, allowWhileIdle: true },
            };
          }),
        });
      }
      return true;
    } catch {
      return false;
    }
  }, [ar]);

  React.useEffect(() => {
    const list = load();
    setItems(list);
    scheduleWeb(list);
    void scheduleNative(list);
  }, [scheduleWeb, scheduleNative]);

  const persist = async (list: Reminder[]) => {
    setItems(list);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* storage unavailable */
    }
    scheduleWeb(list);
    const native = await scheduleNative(list);
    setNote(
      native
        ? ar
          ? 'اتجدول على موبايلك بنغمة التذكيرات اللي اخترتها.'
          : 'Scheduled on your phone with your chosen reminder tone.'
        : ar
          ? 'هيوصلك وانت فاتح نَجا؛ للتنبيه والتطبيق مقفول استخدم تطبيق أندرويد.'
          : 'It fires while Naja is open; use the Android app for closed-app alerts.',
    );
  };

  const add = async () => {
    const clean = title.trim();
    if (!clean) return;
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => undefined);
    }
    const id = 3000 + (Math.max(0, ...items.map((item) => item.id - 3000)) + 1) % 900;
    setTitle('');
    await persist([...items, { id, title: clean, time, daily }]);
  };

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-3xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">{ar ? 'تذكير جديد' : 'New reminder'}</h2>
        <div className="mt-3 flex flex-col gap-2">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={ar ? 'عنوان التذكير — مثلًا: ورد الحفظ' : 'Reminder title'}
            aria-label={ar ? 'عنوان التذكير' : 'Reminder title'}
            className="h-11 rounded-xl border border-border bg-background px-3 text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              aria-label={ar ? 'وقت التذكير' : 'Reminder time'}
              className="numerals-ltr h-11 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
            />
            <label className="flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm">
              <input type="checkbox" checked={daily} onChange={(event) => setDaily(event.target.checked)} />
              {ar ? 'كل يوم' : 'Daily'}
            </label>
          </div>
          <button
            type="button"
            onClick={() => void add()}
            disabled={!title.trim()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            <BellPlus className="size-4" aria-hidden />
            {ar ? 'إضافة تذكير' : 'Add reminder'}
          </button>
          {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
        </div>
      </section>

      {items.length ? (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{item.title}</span>
                <span className="numerals-ltr block text-xs text-muted-foreground">
                  {item.time} · {item.daily ? (ar ? 'كل يوم' : 'daily') : ar ? 'مرة واحدة' : 'once'}
                </span>
              </span>
              <button
                type="button"
                aria-label={ar ? 'حذف التذكير' : 'Delete reminder'}
                onClick={() => void persist(items.filter((entry) => entry.id !== item.id))}
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-1 text-sm text-muted-foreground">
          {ar ? 'مفيش تذكيرات مخصصة لسه.' : 'No custom reminders yet.'}
        </p>
      )}
    </div>
  );
}
