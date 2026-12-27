'use client';

import * as React from 'react';
import { Check, ExternalLink, Flame, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AMJAD_PLAN,
  AMJAD_SERIES,
  LESSON_CATEGORIES,
  lessonEmbedUrl,
  lessonOfTheDay,
  lessonThumbnailUrl,
  lessonWatchUrl,
  type FlatLesson,
  type LessonCategory,
} from '@/lib/amjad-samir';

/**
 * Daily Sheikh Amjad Samir lessons with on-device progress.
 *
 * Progress lives only in localStorage (`naja-amjad-progress:v1`):
 * `{ watched: { [lessonId]: 'YYYY-MM-DD' } }` — the date each lesson was
 * marked watched, which is all the streak and plan-day maths needs.
 * The player is click-to-load: no YouTube iframe (and no YouTube cookies)
 * until the reader actually presses play.
 */

const STORAGE_KEY = 'naja-amjad-progress:v1';

type Progress = { watched: Record<string, string> };

function localIso(date = new Date()): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Progress;
      if (parsed && typeof parsed.watched === 'object' && parsed.watched !== null) return parsed;
    }
  } catch {
    /* storage may be unavailable in private mode */
  }
  return { watched: {} };
}

/** Consecutive days with a watched lesson, ending today (or yesterday). */
function streakDays(watched: Record<string, string>): number {
  const days = new Set(Object.values(watched));
  const cursor = new Date();
  if (!days.has(localIso(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(localIso(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function Player({ entry, ar }: { entry: FlatLesson; ar: boolean }) {
  const [playing, setPlaying] = React.useState(false);
  const embedUrl = lessonEmbedUrl(entry);
  const thumbnail = lessonThumbnailUrl(entry);

  React.useEffect(() => setPlaying(false), [entry.lesson.id]);

  if (!embedUrl) {
    return (
      <a
        href={lessonWatchUrl(entry)}
        target="_blank"
        rel="noreferrer"
        className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl bg-primary/10 text-primary"
      >
        <Play className="size-10" />
        <span className="px-4 text-center text-sm font-medium">
          {ar ? 'افتح المجلس على القناة الرسمية' : 'Open on the official channel'}
        </span>
      </a>
    );
  }

  if (playing) {
    return (
      <iframe
        key={embedUrl}
        src={`${embedUrl}&autoplay=1`}
        title={entry.lesson.titleAr}
        className="aspect-video w-full rounded-2xl bg-black"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={ar ? `شغّل: ${entry.lesson.titleAr}` : `Play: ${entry.lesson.titleAr}`}
      className="group relative block aspect-video w-full overflow-hidden rounded-2xl bg-primary/10"
    >
      {thumbnail ? (
        // YouTube's own thumbnail for the verified video; plain <img> keeps
        // next/image remote config untouched for one host.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className="pattern-islamic absolute inset-0" aria-hidden />
      )}
      <span className="absolute inset-0 grid place-items-center bg-black/25 transition-colors group-hover:bg-black/35">
        <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-card">
          <Play className="size-7 translate-x-[-2px] rtl:-scale-x-100" fill="currentColor" />
        </span>
      </span>
    </button>
  );
}

export function AmjadLessons({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [progress, setProgress] = React.useState<Progress>({ watched: {} });
  const [ready, setReady] = React.useState(false);
  const [category, setCategory] = React.useState<LessonCategory | 'all'>('all');
  const [selectedId, setSelectedId] = React.useState<string>(() => lessonOfTheDay().lesson.id);

  React.useEffect(() => {
    setProgress(loadProgress());
    setReady(true);
  }, []);

  const toggleWatched = (lessonId: string) => {
    setProgress((previous) => {
      const watched = { ...previous.watched };
      if (watched[lessonId]) delete watched[lessonId];
      else watched[lessonId] = localIso();
      const next = { watched };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* storage may be unavailable in private mode */
      }
      return next;
    });
  };

  const today = lessonOfTheDay();
  const selected = AMJAD_PLAN.find((entry) => entry.lesson.id === selectedId) ?? today;
  const watchedCount = AMJAD_PLAN.filter((entry) => progress.watched[entry.lesson.id]).length;
  const streak = streakDays(progress.watched);
  const nextUnwatched = AMJAD_PLAN.find((entry) => !progress.watched[entry.lesson.id]);
  const percent = Math.round((watchedCount / AMJAD_PLAN.length) * 100);
  const visibleSeries = AMJAD_SERIES.filter((series) => category === 'all' || series.category === category);

  const watchedButton = (entry: FlatLesson) => {
    const done = Boolean(progress.watched[entry.lesson.id]);
    return (
      <button
        type="button"
        onClick={() => toggleWatched(entry.lesson.id)}
        aria-pressed={done}
        disabled={!ready}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-colors',
          done
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
        )}
      >
        <Check className="size-4" strokeWidth={done ? 3 : 2} />
        {done ? (ar ? 'شاهدته' : 'Watched') : ar ? 'علّم كمُشاهَد' : 'Mark watched'}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Progress: plan day, streak, overall bar */}
      <section className="rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold">
            {ar
              ? `خطتك: ${watchedCount} من ${AMJAD_PLAN.length} درسًا`
              : `Your plan: ${watchedCount} of ${AMJAD_PLAN.length} lessons`}
          </span>
          <span className="inline-flex items-center gap-1 text-accent-ink">
            <Flame className="size-4" />
            <span className="tabular-nums">
              {ar ? `${streak} يوم متتالٍ` : `${streak}-day streak`}
            </span>
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-calm"
            style={{ width: `${percent}%` }}
          />
        </div>
        {nextUnwatched ? (
          <button
            type="button"
            onClick={() => setSelectedId(nextUnwatched.lesson.id)}
            className="mt-3 text-sm text-accent-ink underline decoration-accent/40 underline-offset-4"
          >
            {ar
              ? `التالي في خطتك — اليوم ${nextUnwatched.planDay}: ${nextUnwatched.lesson.titleAr}`
              : `Next in your plan — day ${nextUnwatched.planDay}: ${nextUnwatched.lesson.titleAr}`}
          </button>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            {ar ? 'أتممت الخطة كلها، بارك الله فيك.' : 'You finished the whole plan.'}
          </p>
        )}
      </section>

      {/* Player for the selected / daily lesson */}
      <section className="pattern-islamic rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-accent-ink">
            {selected.lesson.id === today.lesson.id
              ? ar
                ? 'درس اليوم'
                : "Today's lesson"
              : ar
                ? `اليوم ${selected.planDay} من الخطة`
                : `Plan day ${selected.planDay}`}
          </span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {ar ? selected.series.titleAr : selected.series.titleEn}
          </span>
        </div>
        <h2 className="mt-2 text-base font-semibold leading-7">{selected.lesson.titleAr}</h2>
        <div className="mt-3">
          <Player entry={selected} ar={ar} />
        </div>
        {!selected.lesson.videoId && selected.series.playlistId ? (
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            {ar
              ? 'يُشغَّل من قائمة السلسلة على يوتيوب؛ اختر هذا المجلس من قائمة التشغيل داخل المشغّل، أو افتح القائمة كاملة من الرابط بالأسفل.'
              : 'Plays from the series playlist on YouTube; pick this session from the playlist inside the player, or open the full playlist below.'}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {watchedButton(selected)}
          <a
            href={lessonWatchUrl(selected)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            <ExternalLink className="size-4" />
            {ar ? 'على يوتيوب' : 'On YouTube'}
          </a>
          {selected.lesson.id !== today.lesson.id ? (
            <button
              type="button"
              onClick={() => setSelectedId(today.lesson.id)}
              className="text-sm text-accent-ink underline decoration-accent/40 underline-offset-4"
            >
              {ar ? 'ارجع لدرس اليوم' : "Back to today's lesson"}
            </button>
          ) : null}
        </div>
      </section>

      {/* Category filter */}
      <div className="flex flex-wrap gap-2" role="group" aria-label={ar ? 'تصنيف الدروس' : 'Lesson categories'}>
        {LESSON_CATEGORIES.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setCategory(item.key)}
            aria-pressed={category === item.key}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
              category === item.key
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground',
            )}
          >
            {ar ? item.ar : item.en}
          </button>
        ))}
      </div>

      {/* Series and their lessons */}
      {visibleSeries.map((series) => {
        const entries = AMJAD_PLAN.filter((entry) => entry.series.id === series.id);
        const doneInSeries = entries.filter((entry) => progress.watched[entry.lesson.id]).length;
        return (
          <section key={series.id} className="rounded-3xl border border-border bg-card p-4 shadow-soft">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold leading-6">{ar ? series.titleAr : series.titleEn}</h3>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{series.blurbAr}</p>
              </div>
              <span className="shrink-0 rounded-full bg-accent/16 px-2 py-0.5 text-xs text-accent-ink tabular-nums">
                {doneInSeries}/{entries.length}
              </span>
            </div>
            <ul className="mt-3 flex flex-col divide-y divide-border/70">
              {entries.map((entry) => {
                const done = Boolean(progress.watched[entry.lesson.id]);
                const isSelected = entry.lesson.id === selected.lesson.id;
                return (
                  <li key={entry.lesson.id} className="flex items-center gap-2 py-2">
                    <button
                      type="button"
                      onClick={() => toggleWatched(entry.lesson.id)}
                      aria-pressed={done}
                      aria-label={
                        ar
                          ? `${done ? 'إلغاء علامة المشاهدة عن' : 'علّم كمُشاهَد'}: ${entry.lesson.titleAr}`
                          : `${done ? 'Unmark' : 'Mark watched'}: ${entry.lesson.titleAr}`
                      }
                      disabled={!ready}
                      className={cn(
                        'grid size-7 shrink-0 place-items-center rounded-full border transition-colors',
                        done
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-muted/50 text-transparent hover:border-primary/50',
                      )}
                    >
                      <Check className="size-3.5" strokeWidth={3} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedId(entry.lesson.id)}
                      className={cn(
                        'min-w-0 flex-1 text-start text-sm leading-6',
                        isSelected ? 'font-semibold text-primary' : done ? 'text-muted-foreground' : 'text-foreground',
                      )}
                    >
                      <span className="line-clamp-2">{entry.lesson.titleAr}</span>
                    </button>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {ar ? `يوم ${entry.planDay}` : `Day ${entry.planDay}`}
                    </span>
                  </li>
                );
              })}
            </ul>
            {series.playlistId || series.externalUrl ? (
              <a
                href={
                  series.playlistId
                    ? `https://www.youtube.com/playlist?list=${series.playlistId}`
                    : (series.externalUrl as string)
                }
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-accent-ink underline decoration-accent/40 underline-offset-4"
              >
                <ExternalLink className="size-3.5" />
                {series.playlistId
                  ? ar
                    ? 'قائمة السلسلة كاملة على يوتيوب'
                    : 'Full series playlist on YouTube'
                  : ar
                    ? 'السلسلة على القناة الرسمية'
                    : 'Series on the official channel'}
              </a>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
