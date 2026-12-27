'use client';

import * as React from 'react';
import { Check, ExternalLink, Loader2, Pause, Play } from 'lucide-react';
import { ADHAN_SOUNDS, findSound } from '@/lib/notification-sounds';

const KEY = 'naja-native-reminders';

/**
 * The adhan voices, playable on demand and selectable. The choice is the
 * same one the prayer notification uses: it is stored with the reminder
 * settings, and inside the app the alerts are rescheduled onto the chosen
 * voice's channel right away. Nothing is fetched until a play button is
 * pressed — each recording is over a megabyte.
 */
export function AdhanPlayer({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const audio = React.useRef<HTMLAudioElement | null>(null);
  const [voice, setVoice] = React.useState('adam');
  const [playing, setPlaying] = React.useState<string | null>(null);
  const [state, setState] = React.useState<'idle' | 'loading' | 'blocked' | 'failed'>('idle');
  const [showJazi, setShowJazi] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const stored = JSON.parse(raw) as { adhan?: { sound?: string } };
        if (stored.adhan?.sound) setVoice(findSound('adhan', stored.adhan.sound).id);
      }
    } catch {
      /* default voice */
    }
    return () => audio.current?.pause();
  }, []);

  const toggle = async (id: string, preview: string) => {
    if (playing === id) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    audio.current?.pause();
    audio.current = new Audio(preview);
    audio.current.preload = 'none';
    audio.current.addEventListener('ended', () => setPlaying(null));
    audio.current.addEventListener('error', () => setState('failed'));
    try {
      setState('loading');
      await audio.current.play();
      setState('idle');
      setPlaying(id);
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      setState(name === 'NotAllowedError' ? 'blocked' : 'failed');
      setPlaying(null);
    }
  };

  const choose = async (id: string) => {
    setVoice(id);
    try {
      const { normalizeSettings, isNativeApp, permissionGranted, scheduleAll } =
        await import('@/lib/native-notifications');
      const raw = window.localStorage.getItem(KEY);
      const settings = normalizeSettings(raw ? JSON.parse(raw) : null);
      settings.adhan.sound = id;
      window.localStorage.setItem(KEY, JSON.stringify(settings));
      if (isNativeApp() && (await permissionGranted())) await scheduleAll(settings);
    } catch {
      /* the notifications screen can apply it by hand */
    }
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
      <h2 className="text-sm font-semibold">{ar ? 'الأذان — اختر الصوت' : 'The adhan — choose a voice'}</h2>
      <ul className="mt-3 flex flex-col gap-1.5">
        {ADHAN_SOUNDS.filter((option) => option.preview).map((option) => {
          const selected = option.id === voice;
          return (
            <li key={option.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void choose(option.id)}
                aria-pressed={selected}
                className={`flex h-11 flex-1 items-center justify-between rounded-xl border px-3 text-sm ${selected ? 'border-primary bg-primary/10 font-semibold' : 'border-border'}`}
              >
                <span>{ar ? option.nameAr : option.nameEn}</span>
                {selected ? <Check className="size-4 text-primary" aria-hidden /> : null}
              </button>
              <button
                type="button"
                aria-label={ar ? `اسمع ${option.nameAr}` : `Play ${option.nameEn}`}
                onClick={() => void toggle(option.id, option.preview as string)}
                className="grid size-11 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground"
              >
                {state === 'loading' && playing === null ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : playing === option.id ? (
                  <Pause className="size-4" />
                ) : (
                  <Play className="size-4" />
                )}
              </button>
            </li>
          );
        })}
        <li className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJazi((value) => !value)}
            aria-expanded={showJazi}
            className="flex h-11 flex-1 items-center justify-between rounded-xl border border-border px-3 text-sm"
          >
            <span>{ar ? 'أذان الشيخ محمد جازي عبدالله' : 'Mohamed Jazi Abdullah adhan'}</span>
            <span className="text-xs text-muted-foreground">{ar ? 'استماع يوتيوب' : 'YouTube'}</span>
          </button>
          <a
            href="https://youtu.be/3z72UYe3Hh0"
            target="_blank"
            rel="noreferrer noopener"
            aria-label={ar ? 'افتح أذان الشيخ محمد جازي على يوتيوب' : 'Open Mohamed Jazi adhan on YouTube'}
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground"
          >
            <ExternalLink className="size-4" aria-hidden />
          </a>
        </li>
      </ul>
      {showJazi ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-border">
          <iframe
            title={ar ? 'أذان الشيخ محمد جازي عبدالله' : 'Mohamed Jazi Abdullah adhan'}
            src="https://www.youtube-nocookie.com/embed/3z72UYe3Hh0?rel=0"
            className="aspect-video w-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
          <p className="p-2 text-xs text-muted-foreground">
            {ar
              ? 'استماع من قناة الشيخ الرسمية على يوتيوب. لا يمكن تعيينه صوتًا للإشعار حتى يتوفر ملف مرخّص.'
              : 'Streaming from the sheikh’s official YouTube channel. It cannot be set as the notification sound without a licensed file.'}
          </p>
        </div>
      ) : null}
      <p className="mt-2 text-xs text-muted-foreground">
        {ar
          ? 'الصوت المختار هو اللي هيتقال في إشعار الصلاة داخل التطبيق.'
          : 'The chosen voice is the one the prayer notification uses in the app.'}
      </p>
      {state === 'blocked' ? (
        <p className="mt-2 text-xs text-destructive">
          {ar ? 'المتصفح منع التشغيل. اضغط الزر تاني.' : 'The browser blocked playback. Press again.'}
        </p>
      ) : null}
      {state === 'failed' ? (
        <p className="mt-2 text-xs text-destructive">
          {ar ? 'مش قادر أشغّل الملف. اتأكد من الاتصال وجرّب تاني.' : 'The file would not play. Check the connection and try again.'}
        </p>
      ) : null}
    </section>
  );
}
