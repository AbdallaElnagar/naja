'use client';
import Link from 'next/link';

import * as React from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { TAJWEED_LESSONS } from '@/lib/tajweed-lessons';
import { cn } from '@/lib/utils';

const STORE_KEY = 'naja-tajweed-progress:v1';

/** دروس التجويد: شرح ومثال وخطأ شائع وسؤال لكل درس، والتقدم محفوظ على الجهاز. */
export function TajweedLessons() {
  const [open, setOpen] = React.useState<string | null>(TAJWEED_LESSONS[0].id);
  const [answers, setAnswers] = React.useState<Record<string, number>>({});

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) setAnswers(JSON.parse(raw) as Record<string, number>);
    } catch {
      /* ignore */
    }
  }, []);

  const answer = (lessonId: string, option: number) => {
    setAnswers((previous) => {
      const next = { ...previous, [lessonId]: option };
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const solved = TAJWEED_LESSONS.filter((lesson) => answers[lesson.id] === lesson.quiz.answer).length;

  return (
    <div className="flex flex-col gap-3">
      <p className="numerals-ltr text-caption text-muted-foreground">
        أجبت صح عن {solved} من {TAJWEED_LESSONS.length} دروس
      </p>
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
              {picked === lesson.quiz.answer ? <Check className="size-4 text-primary" aria-label="أجبت صح" /> : null}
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
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
