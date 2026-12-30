/**
 * Quran memorization (حفظ) + spaced review (مراجعة) — pure logic, no I/O.
 *
 * A plan walks a sequence of ayahs (one surah range, or mushaf pages from a
 * start page to the end). Each day's memorized chunk becomes a "portion"
 * that enters the review queue: reviewed after 1 day, then 3, then 7, then a
 * 30-day consolidation review, after which it is mastered. All state lives in
 * localStorage on the device (see components/features/memorization-client).
 */

export type MemorizationPlan = {
  mode: 'surah' | 'pages';
  /** surah mode: the surah and the ayah range inside it to memorize. */
  surahId?: number;
  fromAyah?: number;
  toAyah?: number;
  /** pages mode: first mushaf page (1..604); the plan runs to page 604. */
  startPage?: number;
  /** Daily target: ayahs per day (surah mode) or pages per day (pages mode). */
  perDay: number;
  /** How many times each day's portion should be repeated while memorizing. */
  repeats: number;
  createdOn: string; // date key
};

export type Portion = {
  id: string;
  label: string;
  ayahIds: number[];
  memorizedOn: string; // date key
  /** Index into REVIEW_INTERVALS of the review currently scheduled. */
  stage: number;
  /** Date key of the next review, or null once mastered. */
  dueOn: string | null;
};

export type MemorizationState = {
  plan: MemorizationPlan | null;
  /** Cursor into the plan's ayah sequence: ayahs before it are memorized. */
  cursor: number;
  portions: Portion[];
  /** Date keys on which the user memorized or reviewed (drives the streak). */
  activityDays: string[];
  /** Id of this feature's entry in the shared custom-reminders list, if set. */
  reminderId: number | null;
  reminderTime: string | null;
};

export const EMPTY_STATE: MemorizationState = {
  plan: null,
  cursor: 0,
  portions: [],
  activityDays: [],
  reminderId: null,
  reminderTime: null,
};

/** Days to wait before each successive review of a portion. */
export const REVIEW_INTERVALS = [1, 3, 7, 30] as const;

export const STORAGE_KEY = 'naja-memorization-v1';

/** Local-time date key, e.g. "2026-12-30". */
export function dateKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + days));
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const parse = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d).getTime();
  };
  return Math.round((parse(to) - parse(from)) / 86_400_000);
}

/**
 * Consecutive active days ending today — or yesterday, so the streak is not
 * shown as broken before today's session is done.
 */
export function streakOf(activityDays: string[], today: string = dateKey()): number {
  const active = new Set(activityDays);
  let cursor = active.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Portions whose review is due today or overdue, oldest first. */
export function duePortions(portions: Portion[], today: string = dateKey()): Portion[] {
  return portions
    .filter((portion) => portion.dueOn !== null && portion.dueOn <= today)
    .sort((a, b) => (a.dueOn ?? '').localeCompare(b.dueOn ?? ''));
}

/** Portions with a future review scheduled, soonest first. */
export function upcomingPortions(portions: Portion[], today: string = dateKey()): Portion[] {
  return portions
    .filter((portion) => portion.dueOn !== null && portion.dueOn > today)
    .sort((a, b) => (a.dueOn ?? '').localeCompare(b.dueOn ?? ''));
}

export function isMastered(portion: Portion): boolean {
  return portion.dueOn === null;
}

/** A freshly memorized chunk: first review tomorrow. */
export function newPortion(label: string, ayahIds: number[], today: string = dateKey()): Portion {
  return {
    id: `${today}-${ayahIds[0] ?? 0}-${ayahIds.length}`,
    label,
    ayahIds,
    memorizedOn: today,
    stage: 0,
    dueOn: addDays(today, REVIEW_INTERVALS[0]),
  };
}

/**
 * Record a completed review: advance to the next interval (3, 7, then the
 * 30-day consolidation), or master the portion after the last one. The next
 * due date counts from the day the review was actually done, so an overdue
 * review does not compress the following interval.
 */
export function completeReview(portion: Portion, today: string = dateKey()): Portion {
  const nextStage = portion.stage + 1;
  if (nextStage >= REVIEW_INTERVALS.length) {
    return { ...portion, stage: nextStage, dueOn: null };
  }
  return { ...portion, stage: nextStage, dueOn: addDays(today, REVIEW_INTERVALS[nextStage]) };
}

/** Mark a date as active (idempotent, keeps the list bounded). */
export function withActivity(state: MemorizationState, today: string = dateKey()): MemorizationState {
  if (state.activityDays.includes(today)) return state;
  return { ...state, activityDays: [...state.activityDays, today].slice(-400) };
}

export function loadState(): MemorizationState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<MemorizationState>;
    return {
      plan: parsed.plan ?? null,
      cursor: Number.isInteger(parsed.cursor) ? (parsed.cursor as number) : 0,
      portions: Array.isArray(parsed.portions) ? parsed.portions : [],
      activityDays: Array.isArray(parsed.activityDays) ? parsed.activityDays : [],
      reminderId: typeof parsed.reminderId === 'number' ? parsed.reminderId : null,
      reminderTime: typeof parsed.reminderTime === 'string' ? parsed.reminderTime : null,
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveState(state: MemorizationState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}
