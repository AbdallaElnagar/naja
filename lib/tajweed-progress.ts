/**
 * Tajweed learning tracking — same model as Quran memorization: a completed
 * lesson enters spaced review (1/3/7/30 days, then mastered), activity days
 * drive the streak, and a daily reminder can be scheduled. Device-local.
 */
import { REVIEW_INTERVALS, addDays, dateKey } from '@/lib/memorization';

export type LessonProgress = {
  completedOn: string;
  stage: number;
  dueOn: string | null;
};

export type TajweedState = {
  answers: Record<string, number>;
  lessons: Record<string, LessonProgress>;
  activityDays: string[];
  reminderId: number | null;
  reminderTime: string | null;
};

export const TAJWEED_STORAGE_KEY = 'naja-tajweed-tracking-v1';
const LEGACY_ANSWERS_KEY = 'naja-tajweed-progress:v1';

export const EMPTY_TAJWEED: TajweedState = {
  answers: {},
  lessons: {},
  activityDays: [],
  reminderId: null,
  reminderTime: null,
};

export function loadTajweed(correctAnswers: Record<string, number>): TajweedState {
  try {
    const raw = window.localStorage.getItem(TAJWEED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TajweedState>;
      return {
        answers: parsed.answers ?? {},
        lessons: parsed.lessons ?? {},
        activityDays: Array.isArray(parsed.activityDays) ? parsed.activityDays : [],
        reminderId: typeof parsed.reminderId === 'number' ? parsed.reminderId : null,
        reminderTime: typeof parsed.reminderTime === 'string' ? parsed.reminderTime : null,
      };
    }
    // Migrate the old answers-only store: lessons already answered correctly
    // count as completed and enter review from today.
    const legacy = window.localStorage.getItem(LEGACY_ANSWERS_KEY);
    if (legacy) {
      const answers = JSON.parse(legacy) as Record<string, number>;
      const today = dateKey();
      const lessons: Record<string, LessonProgress> = {};
      for (const [id, answer] of Object.entries(correctAnswers)) {
        if (answers[id] === answer) {
          lessons[id] = { completedOn: today, stage: 0, dueOn: addDays(today, REVIEW_INTERVALS[0]) };
        }
      }
      return { ...EMPTY_TAJWEED, answers, lessons, activityDays: Object.keys(lessons).length ? [today] : [] };
    }
  } catch {
    /* defaults */
  }
  return EMPTY_TAJWEED;
}

export function saveTajweed(state: TajweedState): void {
  try {
    window.localStorage.setItem(TAJWEED_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

function withActivity(state: TajweedState, today: string): TajweedState {
  return state.activityDays.includes(today)
    ? state
    : { ...state, activityDays: [...state.activityDays, today].slice(-400) };
}

export function completeLesson(state: TajweedState, lessonId: string, today: string = dateKey()): TajweedState {
  if (state.lessons[lessonId]) return withActivity(state, today);
  return withActivity(
    {
      ...state,
      lessons: {
        ...state.lessons,
        [lessonId]: { completedOn: today, stage: 0, dueOn: addDays(today, REVIEW_INTERVALS[0]) },
      },
    },
    today,
  );
}

export function completeLessonReview(state: TajweedState, lessonId: string, today: string = dateKey()): TajweedState {
  const lesson = state.lessons[lessonId];
  if (!lesson) return state;
  const nextStage = lesson.stage + 1;
  const updated: LessonProgress =
    nextStage >= REVIEW_INTERVALS.length
      ? { ...lesson, stage: nextStage, dueOn: null }
      : { ...lesson, stage: nextStage, dueOn: addDays(today, REVIEW_INTERVALS[nextStage]) };
  return withActivity({ ...state, lessons: { ...state.lessons, [lessonId]: updated } }, today);
}

export function answerLesson(state: TajweedState, lessonId: string, option: number, correct: boolean): TajweedState {
  const next = withActivity({ ...state, answers: { ...state.answers, [lessonId]: option } }, dateKey());
  return correct ? completeLesson(next, lessonId) : next;
}
