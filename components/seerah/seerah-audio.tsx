'use client';
import * as React from 'react';
import { Play, Pause, Download, Trash2, Check, Loader2, ExternalLink } from 'lucide-react';
import { SEERAH_EPISODES, SEERAH_YOUTUBE_PLAYLIST } from '@/lib/seerah-audio';

const CACHE = 'naja-seerah-audio';

function isNative() {
  return typeof window !== 'undefined' && !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
}

export function SeerahAudio() {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = React.useState<number | null>(null);
  const [saved, setSaved] = React.useState<Record<number, boolean>>({});
  const [busy, setBusy] = React.useState<number | null>(null);
  const [error, setError] = React.useState('');

  const fileName = (i: number) => `seerah-${i + 1}.m4a`;

  React.useEffect(() => {
    (async () => {
      const state: Record<number, boolean> = {};
      if (isNative()) {
        try {
          const { Filesystem, Directory } = await import('@capacitor/filesystem');
          for (let i = 0; i < SEERAH_EPISODES.length; i += 1) {
            try { await Filesystem.stat({ path: `seerah/${fileName(i)}`, directory: Directory.Data }); state[i] = true; } catch { /* not saved */ }
          }
        } catch { /* ignore */ }
      } else if (typeof caches !== 'undefined') {
        const cache = await caches.open(CACHE).catch(() => null);
        if (cache) {
          for (let i = 0; i < SEERAH_EPISODES.length; i += 1) {
            if (await cache.match(SEERAH_EPISODES[i].url).catch(() => undefined)) state[i] = true;
          }
        }
      }
      setSaved(state);
    })();
  }, []);

  const localSrc = async (i: number): Promise<string> => {
    if (isNative()) {
      try {
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        const uri = await Filesystem.getUri({ path: `seerah/${fileName(i)}`, directory: Directory.Data });
        const cap = (window as unknown as { Capacitor?: { convertFileSrc?: (u: string) => string } }).Capacitor;
        return cap?.convertFileSrc ? cap.convertFileSrc(uri.uri) : uri.uri;
      } catch { return SEERAH_EPISODES[i].url; }
    }
    if (typeof caches !== 'undefined') {
      const hit = await caches.match(SEERAH_EPISODES[i].url).catch(() => undefined);
      if (hit) return URL.createObjectURL(await hit.blob());
    }
    return SEERAH_EPISODES[i].url;
  };

  const toggle = async (i: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing === i) { audio.pause(); setPlaying(null); return; }
    setError('');
    audio.src = saved[i] ? await localSrc(i) : SEERAH_EPISODES[i].url;
    try { await audio.play(); setPlaying(i); }
    catch { setError('مش قادر يشغّل الحلقة دلوقتي — اتأكد من النت أو نزّلها الأول.'); }
  };

  const download = async (i: number) => {
    setBusy(i); setError('');
    try {
      if (isNative()) {
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        await Filesystem.downloadFile({ url: SEERAH_EPISODES[i].url, path: `seerah/${fileName(i)}`, directory: Directory.Data, recursive: true });
      } else {
        const response = await fetch(SEERAH_EPISODES[i].url);
        if (!response.ok) throw new Error('download failed');
        const cache = await caches.open(CACHE);
        await cache.put(SEERAH_EPISODES[i].url, response);
      }
      setSaved((s) => ({ ...s, [i]: true }));
    } catch { setError('التنزيل ما كملش — جرّب تاني على نت ثابت.'); }
    setBusy(null);
  };

  const remove = async (i: number) => {
    if (playing === i) { audioRef.current?.pause(); setPlaying(null); }
    try {
      if (isNative()) {
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        await Filesystem.deleteFile({ path: `seerah/${fileName(i)}`, directory: Directory.Data });
      } else if (typeof caches !== 'undefined') {
        const cache = await caches.open(CACHE);
        await cache.delete(SEERAH_EPISODES[i].url);
      }
    } catch { /* ignore */ }
    setSaved((s) => ({ ...s, [i]: false }));
  };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">استمع للسيرة — أحمد عامر</h2>
        <a href={SEERAH_YOUTUBE_PLAYLIST} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-caption text-accent-ink underline">
          يوتيوب <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </div>
      <p className="text-caption leading-6 text-muted-foreground">
        {SEERAH_EPISODES.length} حلقة من البودكاست الرسمي. شغّلها على طول، أو نزّل الحلقة واسمعها من غير نت.
      </p>
      {error ? <p className="text-caption text-destructive">{error}</p> : null}
      <audio ref={audioRef} preload="none" onEnded={() => setPlaying(null)} />
      <ol className="flex flex-col gap-2">
        {SEERAH_EPISODES.map((episode, i) => (
          <li key={episode.url} className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${playing === i ? 'border-primary/60 bg-primary/10' : 'border-border'}`}>
            <button type="button" onClick={() => toggle(i)} aria-label={playing === i ? 'إيقاف' : 'تشغيل'}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              {playing === i ? <Pause className="size-4" /> : <Play className="size-4 -scale-x-100" />}
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{i + 1}. {episode.title}</p>
              <p className="numerals-ltr text-caption text-muted-foreground">
                {episode.duration} · {Math.round(episode.bytes / 1048576)}MB{saved[i] ? ' · محفوظة أوفلاين ✓' : ''}
              </p>
            </div>
            {saved[i] ? (
              <button type="button" onClick={() => remove(i)} aria-label="حذف النسخة المحفوظة" className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground">
                <Trash2 className="size-4" />
              </button>
            ) : (
              <button type="button" onClick={() => download(i)} disabled={busy === i} aria-label="تنزيل للاستماع من غير نت"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-accent-ink disabled:opacity-50">
                {busy === i ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              </button>
            )}
            {saved[i] ? <Check className="size-4 shrink-0 text-primary" aria-hidden /> : null}
          </li>
        ))}
      </ol>
      <p className="text-caption leading-6 text-muted-foreground">الصوت من بودكاست «السيرة النبوية - أحمد عامر» الرسمي، بيتبث وبيتنزّل من مصدره على جهازك.</p>
    </section>
  );
}
