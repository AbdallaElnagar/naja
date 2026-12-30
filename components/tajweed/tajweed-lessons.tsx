'use client';
import Link from 'next/link';

import * as React from 'react';
import { BellRing, Check, ChevronDown, Flame, X } from 'lucide-react';
import { TAJWEED_LESSONS } from '@/lib/tajweed-lessons';
import { cn } from '@/lib/utils';
import { dateKey, streakOf } from '@/lib/memorization';
import {
  EMPTY_TAJWEED,
  answerLesson,
  completeLesson,
  completeLessonReview,
  loadTajweed,
  saveTajweed,
  type TajweedState,
} from '@/lib/tajweed-progress';

type CustomReminder = { id: number; title: string; time: string; daily: boolean };
const CUSTOM_REMINDERS_KEY = 'naja-custom-reminders';

function loadCustomReminders(): CustomReminder[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CUSTOM_REMINDERS_KEY) ?? '[]') as CustomReminder[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.title && item.time) : [];
  } catch {
    return [];
  }
}

/** Daily tajweed reminder on the shared custom-reminders infrastructure. */
async function syncReminderList(list: CustomReminder[]): Promise<boolean> {
  try {
    window.localStorage.setItem(CUSTOM_REMINDERS_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
  try {
    const [{ isNativeApp, ensureChannels, ensurePermission, normalizeSettings, channelId, CUSTOM_REMINDER_ID_MIN }, { LocalNotifications }] =
      await Promise.all([import('@/lib/native-notifications'), import('@capacitor/local-notifications')]);
    if (!isNativeApp() || !(await ensurePermission())) return false;
    const raw = window.localStorage.getItem('naja-native-reminders');
    const settings = normalizeSettings(raw ? JSON.parse(raw) : null);
    await ensureChannels(settings);
    const pending = await LocalNotifications.getPending();
    const ours = pending.notifications.filter((item) => item.id >= CUSTOM_REMINDER_ID_MIN && item.id < 4000);
    if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((item) => ({ id: item.id })) });
    if (list.length) {
      await LocalNotifications.schedule({
        notifications: list.map((item) => {
          const [hour, minute] = item.time.split(':').map(Number);
          return {
            id: item.id,
            title: item.title,
            body: 'تذكير من نَجا',
            channelId: channelId('general', settings),
            smallIcon: 'ic_stat_naja',
            schedule: { on: { hour, minute }, allowWhileIdle: true },
          };
        }),
      });
    }
    return true;
  } catch {
    return false;
  }
}

/** دروس التجويد: شرح ومثال وخطأ شائع وسؤال لكل درس، والتقدم محفوظ على الجهاز. */
export function TajweedLessons() {
  const [open, setOpen] = React.useState<string | null>(TAJWEED_LESSONS[0].id);
  const [state, setState] = React.useState<TajweedState>(EMPTY_TAJWEED);
  const [reminderTime, setReminderTime] = React.useState('20:00');
  const [reminderNote, setReminderNote] = React.useState<string | null>(null);
  const today = dateKey();

  React.useEffect(() => {
    const loaded = loadTajweed(Object.fromEntries(TAJWEED_LESSONS.map((l) => [l.id, l.quiz.answer])));
    setState(loaded);
    saveTajweed(loaded);
    if (loaded.reminderTime) setReminderTime(loaded.reminderTime);
  }, []);

  const update = (next: TajweedState) => {
    setState(next);
    saveTajweed(next);
  };

  const answers = state.answers;
  const answer = (lessonId: string, option: number) => {
    const lesson = TAJWEED_LESSONS.find((item) => item.id === lessonId);
    update(answerLesson(state, lessonId, option, option === lesson?.quiz.answer));
  };

  const completed = TAJWEED_LESSONS.filter((lesson) => state.lessons[lesson.id]);
  const mastered = completed.filter((lesson) => state.lessons[lesson.id].dueOn === null);
  const due = completed.filter((lesson) => {
    const dueOn = state.lessons[lesson.id].dueOn;
    return dueOn !== null && dueOn <= today;
  });
  const nextLesson = TAJWEED_LESSONS.find((lesson) => !state.lessons[lesson.id]);
  const percent = Math.round((completed.length / TAJWEED_LESSONS.length) * 100);
  const streak = streakOf(state.activityDays, today);

  const setReminder = async () => {
    const list = loadCustomReminders().filter((item) => item.id !== state.reminderId);
    const { CUSTOM_REMINDER_ID_MIN, CUSTOM_REMINDER_ID_MAX } = await import('@/lib/native-notifications');
    const span = CUSTOM_REMINDER_ID_MAX - CUSTOM_REMINDER_ID_MIN + 1;
    const id = CUSTOM_REMINDER_ID_MIN + ((Math.max(0, ...list.map((item) => item.id - CUSTOM_REMINDER_ID_MIN)) + 1) % span);
    const native = await syncReminderList([...list, { id, title: 'درس ومراجعة التجويد', time: reminderTime, daily: true }]);
    update({ ...state, reminderId: id, reminderTime });
    setReminderNote(native ? 'اتجدول على موبايلك كل يوم.' : 'اتحفظ في تذكيراتك؛ للتنبيه والتطبيق مقفول استخدم تطبيق أندرويد.');
  };

  const clearReminder = async () => {
    await syncReminderList(loadCustomReminders().filter((item) => item.id !== state.reminderId));
    update({ ...state, reminderId: null, reminderTime: null });
    setReminderNote(null);
  };

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-2xl border border-accent/40 bg-gradient-to-b from-primary/15 to-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          <span className="numerals-ltr">أكملت {completed.length} من {TAJWEED_LESSONS.length} دروس ({percent}٪)</span>
          <span className="inline-flex items-center gap-1.5">
            <Flame className="size-4 text-accent-ink" aria-hidden />
            {streak > 0 ? `${streak} ${streak === 1 ? 'يوم' : 'أيام'} متتالية` : 'ابدأ سلسلتك النهاردة'}
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 text-caption text-muted-foreground">
          {mastered.length ? `أتقنت ${mastered.length} دروس بعد مراجعاتها. ` : ''}
          {nextLesson ? `الدرس الجاي: ${nextLesson.title}` : 'خلصت كل الدروس — كمّل المراجعات لحد الإتقان.'}
        </p>
        {due.length ? (
          <div className="mt-3 flex flex-col gap-1.5">
            <p className="text-sm font-semibold">مراجعة مستحقة النهاردة ({due.length})</p>
            {due.map((lesson) => (
              <div key={lesson.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm">
                <button type="button" className="text-start font-medium" onClick={() => setOpen(lesson.id)}>{lesson.title}</button>
                <button
                  type="button"
                  onClick={() => update(completeLessonReview(state, lesson.id, today))}
                  className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                >
                  راجعت
                </button>
              </div>
            ))}
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <BellRing className="size-4 text-accent-ink" aria-hidden /> تذكير يومي بالتجويد
          </span>
          {state.reminderId !== null ? (
            <>
              <span className="numerals-ltr text-sm font-semibold">{state.reminderTime}</span>
              <button type="button" onClick={() => void clearReminder()} className="rounded-lg border border-border px-3 py-1.5 text-xs">إيقاف</button>
            </>
          ) : (
            <>
              <input
                type="time"
                value={reminderTime}
                onChange={(event) => setReminderTime(event.target.value)}
                aria-label="وقت تذكير التجويد"
                className="h-9 rounded-lg border border-border bg-background px-2 text-sm"
              />
              <button type="button" onClick={() => void setReminder()} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">فعّل التذكير</button>
            </>
          )}
        </div>
        {reminderNote ? <p className="mt-2 text-caption text-muted-foreground">{reminderNote}</p> : null}
      </section>
      {TAJWEED_LESSONS.map((lesson, index) => {
        const isOpen = open === lesson.id;
        const picked = answers[lesson.id];
        return (
          <section key={lesson.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : lesson.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center gap-3 p-4 text-start"
            >
              <span className="numerals-ltr grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm">{index + 1}</span>
              <span className="flex-1 font-semibold">{lesson.title}</span>
              {state.lessons[lesson.id] ? <Check className="size-4 text-primary" aria-label="أجبت صح" /> : null}
              <ChevronDown className={cn('size-4 shrink-0 transition-transform', isOpen && 'rotate-180')} aria-hidden />
            </button>
            {isOpen ? (
              <div className="flex flex-col gap-3 border-t border-border p-4 text-sm leading-7">
                <p>{lesson.summary}</p>
                {lesson.letters ? (
                  <p className="rounded-xl bg-muted/60 px-3 py-2 text-center font-quran text-lg">{lesson.letters}</p>
                ) : null}
                <ul className="list-disc space-y-1 ps-5">
                  {lesson.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <div className="rounded-xl border border-border p-3">
                  <p className="font-quran text-xl leading-[2]" dir="rtl">
                    {lesson.example.text}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {lesson.example.ref} — {lesson.example.note}{' '}
                    <Link href={`/quran/${lesson.example.surah}#ayah-${lesson.example.ayah}`} className="text-accent-ink underline">
                      افتح الآية واسمعها
                    </Link>
                  </p>
                </div>
                <p>
                  <span className="font-semibold">خطأ شائع: </span>
                  {lesson.mistake}
                </p>
                <div className="rounded-xl bg-muted/50 p-3">
                  <p className="font-semibold">{lesson.quiz.question}</p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {lesson.quiz.options.map((option, optionIndex) => {
                      const isPicked = picked === optionIndex;
                      const isRight = optionIndex === lesson.quiz.answer;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => answer(lesson.id, optionIndex)}
                          className={cn(
                            'flex items-center gap-2 rounded-lg border px-3 py-2 text-start',
                            picked !== undefined && isRight
                              ? 'border-primary/50 bg-primary/12'
                              : isPicked
                                ? 'border-destructive/50 bg-destructive/10'
                                : 'border-border bg-card',
                          )}
                        >
                          {picked !== undefined && isRight ? <Check className="size-4 text-primary" aria-hidden /> : null}
                          {isPicked && !isRight ? <X className="size-4 text-destructive" aria-hidden /> : null}
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined ? <p className="mt-2 text-caption text-muted-foreground">{lesson.quiz.explain}</p> : null}
                </div>
                {state.lessons[lesson.id] ? (
                  <p className="text-caption text-muted-foreground">
                    {state.lessons[lesson.id].dueOn === null
                      ? 'أتقنت الدرس ده بعد كل مراجعاته.'
                      : `أكملته — المراجعة الجاية ${state.lessons[lesson.id].dueOn}`}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => update(completeLesson(state, lesson.id, today))}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
                  >
                    <Check className="size-4" aria-hidden /> أكملت الدرس
                  </button>
                )}
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
