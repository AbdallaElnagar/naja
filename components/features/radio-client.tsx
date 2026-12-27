'use client';

import * as React from 'react';
import { Loader2, Pause, Play, Radio } from 'lucide-react';
import { onWebRadioState, playRadio, radioState, stopRadio } from '@/lib/radio';

/**
 * Live Quran radio. Streams play directly from the stations' own servers
 * (Mp3Quran's qurango.net and mp3islam), verified reachable when added;
 * nothing is relayed or recorded by Naja.
 *
 * Cairo: the RadioJar address redirects to a plain-http node, which the
 * app (cleartext off, mixed content off) and the https site both refuse,
 * so it never played. The xecod relay of the same station stays on https
 * end to end (verified 2026-12-27: 200 audio/mpeg, icy-name "Holy Quran
 * Radio Cairo"); RadioJar stays as a last-resort fallback. Stations list
 * their urls in the order they should be tried.
 */
const STATIONS = [
  { id: 'cairo-quran', ar: 'إذاعة القرآن الكريم من القاهرة', en: 'Holy Quran Radio Cairo', urls: ['https://radio.xecod.com/station/quran-cairo', 'https://stream.radiojar.com/8s5u5tpdtwzuv?rj-ttl=5'] },
  { id: 'alafasi', ar: 'إذاعة مشاري راشد العفاسي', en: 'Mishary Alafasi', urls: ['https://qurango.net/radio/mishary_alafasi'] },
  { id: 'mustafa', ar: 'إذاعة مصطفى إسماعيل', en: 'Mustafa Ismail', urls: ['https://qurango.net/radio/mustafa_ismail'] },
  { id: 'hussary', ar: 'إذاعة محمود خليل الحصري', en: 'Mahmoud Khalil Al-Hussary', urls: ['https://qurango.net/radio/mahmoud_khalil_alhussary'] },
  { id: 'abdulbasit', ar: 'إذاعة عبد الباسط عبد الصمد', en: 'Abdul Basit Abdul Samad', urls: ['https://qurango.net/radio/abdulbasit_abdulsamad'] },
  { id: 'dosari', ar: 'إذاعة ياسر الدوسري', en: 'Yasser Al-Dosari', urls: ['https://qurango.net/radio/yasser_aldosari'] },
  { id: 'sudais', ar: 'إذاعة عبد الرحمن السديس', en: 'Abdul Rahman Al-Sudais', urls: ['https://radio.mp3islam.com/listen/sudais/radio.mp3'] },
];

export function RadioClient({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [playing, setPlaying] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState<string | null>(null);

  // Playback lives outside this page (native foreground service / web
  // singleton), so leaving the page keeps the stream and its notification;
  // this screen only mirrors the real state.
  React.useEffect(() => {
    let alive = true;
    const sync = async () => {
      try {
        const state = await radioState();
        if (!alive) return;
        setPlaying(state.playing ? state.stationId : null);
        setLoading(state.loading ? state.stationId : null);
        if (state.error && state.stationId) setFailed(state.stationId);
      } catch { /* keep last known state */ }
    };
    void sync();
    const timer = window.setInterval(sync, 1500);
    const off = onWebRadioState((state) => {
      if (!alive) return;
      setPlaying(state.playing ? state.stationId : null);
      setLoading(state.loading ? state.stationId : null);
    });
    return () => { alive = false; window.clearInterval(timer); off(); };
  }, []);

  const toggle = async (station: (typeof STATIONS)[number]) => {
    if (playing === station.id || loading === station.id) {
      await stopRadio().catch(() => undefined);
      setPlaying(null);
      setLoading(null);
      return;
    }
    setFailed(null);
    setPlaying(null);
    setLoading(station.id);
    try {
      await playRadio(station.id, ar ? station.ar : station.en, station.urls);
      // Native playback confirms via polling; web resolves once playing.
      const state = await radioState().catch(() => null);
      if (state?.playing) { setPlaying(station.id); setLoading(null); }
    } catch {
      setFailed(station.id);
      setLoading(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {STATIONS.map((station) => {
        const active = playing === station.id;
        return (
          <section
            key={station.id}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${active ? 'border-primary/50 bg-primary/5' : 'border-border bg-card'}`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                <Radio className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{ar ? station.ar : station.en}</span>
                <span className="block text-xs text-muted-foreground">
                  {failed === station.id
                    ? ar
                      ? 'البث مش شغال دلوقتي — جرّب محطة تانية'
                      : 'Stream unavailable right now'
                    : active
                      ? ar
                        ? 'بيبث دلوقتي'
                        : 'Live now'
                      : ar
                        ? 'بث مباشر 24 ساعة'
                        : 'Live 24/7'}
                </span>
              </span>
            </span>
            <button
              type="button"
              onClick={() => void toggle(station)}
              aria-label={active ? (ar ? 'إيقاف' : 'Stop') : ar ? 'تشغيل' : 'Play'}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
            >
              {loading === station.id ? (
                <Loader2 className="size-5 animate-spin" aria-hidden />
              ) : active ? (
                <Pause className="size-5" aria-hidden />
              ) : (
                <Play className="size-5" aria-hidden />
              )}
            </button>
          </section>
        );
      })}
      <p className="px-1 pt-1 text-xs leading-5 text-muted-foreground">
        {ar
          ? 'البث من خوادم المحطات نفسها وبيستهلك من باقة النت.'
          : 'Streams come from the stations’ own servers (Mp3Quran) and use mobile data.'}
      </p>
    </div>
  );
}
