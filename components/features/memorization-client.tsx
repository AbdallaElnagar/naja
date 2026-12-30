'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  BellRing,
  BookOpen,
  CalendarCheck,
  Check,
  Eye,
  EyeOff,
  Flame,
  ListChecks,
  Repeat,
  RotateCcw,
  Target,
} from 'lucide-react';
import { formatNumber } from '@/lib/numbers';
import {
  REVIEW_INTERVALS,
  addDays,
  completeReview,
  dateKey,
  daysBetween,
  duePortions,
  isMastered,
  loadState,
  newPortion,
  saveState,
  streakOf,
  upcomingPortions,
  withActivity,
  type MemorizationPlan,
  type MemorizationState,
  type Portion,
} from '@/lib/memorization';

/** One row of the offline Quran index the search page already ships. */
type Row = {
  ayahId: number;
  surahId: number;
  surahName: string;
  ayahNumber: number;
  page: number;
  textUthmani: string;
};

type SurahInfo = { id: number; name: string; ayahCount: number; firstPage: number };

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

function bare(text: string): string {
  return text
    .replace(DIACRITICS, '')
    .replace(/[\u0671\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\s+/g, ' ')
    .trim();
}

const BASMALA_BARE = bare('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');

/**
 * The index carries the basmala as a prefix of ayah 1 (except Al-Fatiha and
 * At-Tawbah); a printed mushaf sets it apart, so drop the prefix for display
 * only — same treatment as the reader (lib/quran.ts).
 */
function displayText(row: Row): string {
  if (row.ayahNumber !== 1 || row.surahId === 1 || row.surahId === 9) return row.textUthmani;
  if (!bare(row.textUthmani).startsWith(BASMALA_BARE)) return row.textUthmani;
  let prefix = '';
  let index = 0;
  while (index < row.textUthmani.length && bare(prefix).length < BASMALA_BARE.length) {
    prefix += row.textUthmani[index];
    index += 1;
  }
  return row.textUthmani.slice(index).replace(/^[\s\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]+/, '').trim();
}

function portionLabel(rows: Row[], ar: boolean): string {
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (!first || !last) return '';
  if (first.surahId === last.surahId) {
    if (first.ayahNumber === last.ayahNumber) {
      return ar
        ? `سورة ${first.surahName} — الآية ${formatNumber(first.ayahNumber)}`
        : `${first.surahName}, ayah ${formatNumber(first.ayahNumber)}`;
    }
    return ar
      ? `سورة ${first.surahName} — الآيات ${formatNumber(first.ayahNumber)}–${formatNumber(last.ayahNumber)}`
      : `${first.surahName}, ayahs ${formatNumber(first.ayahNumber)}–${formatNumber(last.ayahNumber)}`;
  }
  return ar
    ? `من سورة ${first.surahName} الآية ${formatNumber(first.ayahNumber)} إلى سورة ${last.surahName} الآية ${formatNumber(last.ayahNumber)}`
    : `${first.surahName} ${formatNumber(first.ayahNumber)} to ${last.surahName} ${formatNumber(last.ayahNumber)}`;
}

function stageLabel(stage: number, ar: boolean): string {
  const days = REVIEW_INTERVALS[Math.min(stage, REVIEW_INTERVALS.length - 1)];
  if (!ar) return `review after ${days} day${days === 1 ? '' : 's'}`;
  if (days === 1) return 'مراجعة بعد يوم';
  if (days === 3) return 'مراجعة بعد 3 أيام';
  if (days === 7) return 'مراجعة بعد أسبوع';
  return 'مراجعة تثبيت بعد شهر';
}

/** The ordered ayah ids a plan walks through. */
function planSequence(rows: Row[], plan: MemorizationPlan): number[] {
  if (plan.mode === 'surah') {
    return rows
      .filter(
        (row) =>
          row.surahId === plan.surahId &&
          row.ayahNumber >= (plan.fromAyah ?? 1) &&
          row.ayahNumber <= (plan.toAyah ?? row.ayahNumber),
      )
      .map((row) => row.ayahId);
  }
  return rows.filter((row) => row.page >= (plan.startPage ?? 1)).map((row) => row.ayahId);
}

/** Today's chunk: the next `perDay` ayahs, or the ayahs of the next pages. */
function todayChunk(rowsById: Map<number, Row>, sequence: number[], cursor: number, plan: MemorizationPlan): Row[] {
  const rest = sequence.slice(cursor);
  if (!rest.length) return [];
  if (plan.mode === 'surah') {
    return rest.slice(0, plan.perDay).map((id) => rowsById.get(id)).filter((row): row is Row => Boolean(row));
  }
  const first = rowsById.get(rest[0]);
  if (!first) return [];
  const lastPage = first.page + plan.perDay - 1;
  const chunk: Row[] = [];
  for (const id of rest) {
    const row = rowsById.get(id);
    if (!row || row.page > lastPage) break;
    chunk.push(row);
  }
  return chunk;
}

/**
 * Hide/reveal practice for one portion: each ayah starts hidden behind its
 * first word, tapping reveals it. Includes the repetition counter.
 */
function Practice({
  rows,
  repeats,
  ar,
  completeLabel,
  onComplete,
}: {
  rows: Row[];
  repeats: number;
  ar: boolean;
  completeLabel: string;
  onComplete: () => void;
}) {
  const [revealed, setRevealed] = React.useState<Set<number>>(new Set());
  const [count, setCount] = React.useState(0);

  // A new portion starts fully hidden with a fresh counter.
  const portionKey = rows.map((row) => row.ayahId).join(',');
  React.useEffect(() => {
    setRevealed(new Set());
    setCount(0);
  }, [portionKey]);

  const toggle = (ayahId: number) =>
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(ayahId)) next.delete(ayahId);
      else next.add(ayahId);
      return next;
    });

  const allRevealed = revealed.size >= rows.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setRevealed(allRevealed ? new Set() : new Set(rows.map((row) => row.ayahId)))}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium"
        >
          {allRevealed ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          {allRevealed ? (ar ? 'إخفاء الكل' : 'Hide all') : ar ? 'إظهار الكل' : 'Show all'}
        </button>
        <span className="text-xs text-muted-foreground">
          {ar ? 'الآيات مخفية ورا أول كلمة — سمّع، ودوس على الآية عشان تتأكد.' : 'Ayahs hide behind their first word — recite, then tap to check.'}
        </span>
      </div>

      <ol className="flex flex-col gap-2">
        {rows.map((row) => {
          const text = displayText(row);
          const [firstWord, ...restWords] = text.split(' ');
          const isRevealed = revealed.has(row.ayahId);
          return (
            <li key={row.ayahId}>
              <button
                type="button"
                onClick={() => toggle(row.ayahId)}
                aria-expanded={isRevealed}
                aria-label={
                  ar
                    ? `سورة ${row.surahName} الآية ${formatNumber(row.ayahNumber)} — ${isRevealed ? 'إخفاء' : 'إظهار'}`
                    : `${row.surahName} ayah ${formatNumber(row.ayahNumber)} — ${isRevealed ? 'hide' : 'reveal'}`
                }
                className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-start transition-colors ${
                  isRevealed ? 'border-accent/50 bg-accent/10' : 'border-border bg-background/60'
                }`}
              >
                <span className="numerals-ltr mt-1.5 grid size-7 shrink-0 place-items-center rounded-full border border-accent/60 text-xs font-semibold text-accent-ink">
                  {formatNumber(row.ayahNumber)}
                </span>
                <span className="quran-text !text-[24px] !leading-[46px]">
                  {isRevealed ? (
                    text
                  ) : (
                    <>
                      {firstWord}{' '}
                      <span aria-hidden className="select-none opacity-50 blur-[7px]">
                        {restWords.join(' ')}
                      </span>
                    </>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="rounded-2xl border border-border bg-background/60 p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-medium">
            <Repeat className="size-4 text-primary" aria-hidden />
            {ar ? 'تكرار الورد' : 'Repetitions'}
          </span>
          <span className="numerals-ltr text-sm font-semibold">
            {formatNumber(count)} / {formatNumber(repeats)}
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${Math.min(100, (count / Math.max(1, repeats)) * 100)}%` }}
          />
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setCount((value) => value + 1)}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground active:scale-[0.98]"
          >
            <Repeat className="size-4" aria-hidden />
            {ar ? 'كرّرت مرة' : 'I repeated it'}
          </button>
          <button
            type="button"
            onClick={() => setCount(0)}
            aria-label={ar ? 'تصفير العدّاد' : 'Reset counter'}
            className="grid size-11 place-items-center rounded-xl border border-border text-muted-foreground"
          >
            <RotateCcw className="size-4" aria-hidden />
          </button>
        </div>
        {count < repeats ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {ar
              ? `الأفضل تكمل ${formatNumber(repeats)} تكرارات قبل ما تعلّم الإتمام.`
              : `Best to finish ${formatNumber(repeats)} repetitions before marking complete.`}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground active:scale-[0.98]"
      >
        <Check className="size-5" aria-hidden />
        {completeLabel}
      </button>
    </div>
  );
}

const inputClass =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

function PlanForm({
  surahs,
  ar,
  onStart,
}: {
  surahs: SurahInfo[];
  ar: boolean;
  onStart: (plan: MemorizationPlan) => void;
}) {
  const [mode, setMode] = React.useState<'surah' | 'pages'>('surah');
  const [surahId, setSurahId] = React.useState(78);
  const [fromAyah, setFromAyah] = React.useState(1);
  const [toAyah, setToAyah] = React.useState(40);
  const [startPage, setStartPage] = React.useState(1);
  const [perDay, setPerDay] = React.useState(5);
  const [repeats, setRepeats] = React.useState(10);

  const surah = surahs.find((item) => item.id === surahId);
  const ayahCount = surah?.ayahCount ?? 1;

  const pickSurah = (id: number) => {
    setSurahId(id);
    setFromAyah(1);
    setToAyah(surahs.find((item) => item.id === id)?.ayahCount ?? 1);
  };

  const totalAyahs =
    mode === 'surah'
      ? Math.max(0, Math.min(toAyah, ayahCount) - Math.max(1, fromAyah) + 1)
      : null;
  const estimatedDays =
    mode === 'surah' && totalAyahs
      ? Math.ceil(totalAyahs / perDay)
      : mode === 'pages'
        ? Math.ceil((604 - startPage + 1) / perDay)
        : null;

  const start = () => {
    const today = dateKey();
    if (mode === 'surah') {
      const from = Math.min(Math.max(1, fromAyah), ayahCount);
      const to = Math.min(Math.max(from, toAyah), ayahCount);
      onStart({ mode, surahId, fromAyah: from, toAyah: to, perDay, repeats, createdOn: today });
    } else {
      onStart({
        mode,
        startPage: Math.min(Math.max(1, startPage), 604),
        perDay: Math.min(perDay, 5),
        repeats,
        createdOn: today,
      });
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-4">
      <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
        <Target className="size-4 text-primary" aria-hidden />
        {ar ? 'خطة الحفظ' : 'Memorization plan'}
      </h2>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        {ar
          ? 'اختار سورة ونطاق آيات، أو امشِ بالصفحات من صفحة معينة. كل يوم ورد جديد، وكل ورد بيتراجع بعد يوم، وبعد 3 أيام، وبعد أسبوع.'
          : 'Pick a surah and ayah range, or walk page by page. Each day brings a new portion, reviewed after 1, 3 and 7 days.'}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2" role="tablist" aria-label={ar ? 'نوع الخطة' : 'Plan type'}>
        {(
          [
            { value: 'surah', label: ar ? 'سورة ونطاق آيات' : 'Surah range' },
            { value: 'pages', label: ar ? 'صفحات في اليوم' : 'Pages per day' },
          ] as const
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={mode === option.value}
            onClick={() => {
              setMode(option.value);
              setPerDay(option.value === 'surah' ? 5 : 1);
            }}
            className={`h-11 rounded-xl border text-sm font-semibold transition-colors ${
              mode === option.value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border text-muted-foreground'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {mode === 'surah' ? (
        <div className="mt-3 flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            {ar ? 'السورة' : 'Surah'}
            <select value={surahId} onChange={(event) => pickSurah(Number(event.target.value))} className={inputClass}>
              {surahs.map((item) => (
                <option key={item.id} value={item.id}>
                  {ar ? `سورة ${item.name}` : item.name} ({formatNumber(item.ayahCount)} {ar ? 'آية' : 'ayahs'})
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
              {ar ? 'من آية' : 'From ayah'}
              <input
                type="number"
                min={1}
                max={ayahCount}
                value={fromAyah}
                onChange={(event) => setFromAyah(Number(event.target.value))}
                className={`${inputClass} numerals-ltr`}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
              {ar ? 'إلى آية' : 'To ayah'}
              <input
                type="number"
                min={1}
                max={ayahCount}
                value={toAyah}
                onChange={(event) => setToAyah(Number(event.target.value))}
                className={`${inputClass} numerals-ltr`}
              />
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            {ar ? 'الهدف اليومي (آيات في اليوم)' : 'Daily target (ayahs per day)'}
            <select value={perDay} onChange={(event) => setPerDay(Number(event.target.value))} className={`${inputClass} numerals-ltr`}>
              {[1, 2, 3, 5, 7, 10, 15, 20].map((value) => (
                <option key={value} value={value}>
                  {formatNumber(value)}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            {ar ? 'ابدأ من صفحة' : 'Start page'}
            <input
              type="number"
              min={1}
              max={604}
              value={startPage}
              onChange={(event) => setStartPage(Number(event.target.value))}
              className={`${inputClass} numerals-ltr`}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            {ar ? 'صفحات في اليوم' : 'Pages per day'}
            <select value={perDay} onChange={(event) => setPerDay(Number(event.target.value))} className={`${inputClass} numerals-ltr`}>
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {formatNumber(value)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <label className="mt-3 flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
        {ar ? 'عدد مرات تكرار الورد' : 'Repetitions per portion'}
        <select value={repeats} onChange={(event) => setRepeats(Number(event.target.value))} className={`${inputClass} numerals-ltr`}>
          {[3, 5, 10, 15, 20, 30].map((value) => (
            <option key={value} value={value}>
              {formatNumber(value)}
            </option>
          ))}
        </select>
      </label>

      {estimatedDays ? (
        <p className="mt-3 text-xs text-muted-foreground">
          {ar
            ? `بالوتيرة دي هتخلص في حوالي ${formatNumber(estimatedDays)} يوم (تقريبًا ${addDays(dateKey(), estimatedDays)}).`
            : `At this pace you finish in about ${formatNumber(estimatedDays)} days (around ${addDays(dateKey(), estimatedDays)}).`}
        </p>
      ) : null}

      <button
        type="button"
        onClick={start}
        className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground active:scale-[0.98]"
      >
        <BookOpen className="size-5" aria-hidden />
        {ar ? 'ابدأ الخطة' : 'Start the plan'}
      </button>
    </section>
  );
}

type CustomReminder = { id: number; title: string; time: string; daily: boolean };
const CUSTOM_REMINDERS_KEY = 'naja-custom-reminders';

/**
 * The daily memorization reminder rides the existing custom-reminders
 * infrastructure: it is stored in the same list the reminders page manages
 * (so it survives that page re-scheduling), and scheduled natively through
 * the exported native-notifications APIs on the general channel.
 */
async function syncReminderList(list: CustomReminder[], ar: boolean): Promise<boolean> {
  try {
    window.localStorage.setItem(CUSTOM_REMINDERS_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable */
  }
  try {
    const [{ isNativeApp, ensureChannels, ensurePermission, normalizeSettings, channelId, CUSTOM_REMINDER_ID_MIN }, { LocalNotifications }] =
      await Promise.all([import('@/lib/native-notifications'), import('@capacitor/local-notifications')]);
    if (!isNativeApp()) return false;
    if (!(await ensurePermission())) return false;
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
          const at = new Date();
          at.setHours(hour, minute, 0, 0);
          if (!item.daily && at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
          return {
            id: item.id,
            title: item.title,
            body: ar ? 'تذكير من نَجا' : 'A reminder from Naja',
            channelId: channelId('general', settings),
            smallIcon: 'ic_stat_naja',
            schedule: item.daily ? { on: { hour, minute }, allowWhileIdle: true } : { at, allowWhileIdle: true },
          };
        }),
      });
    }
    return true;
  } catch {
    return false;
  }
}

function loadCustomReminders(): CustomReminder[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CUSTOM_REMINDERS_KEY) ?? '[]') as CustomReminder[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.title && item.time) : [];
  } catch {
    return [];
  }
}

/**
 * Memorization & review: a daily portion with hide/reveal practice and a
 * repetition counter, a spaced review queue (1/3/7 days, then a 30-day
 * consolidation), progress and streak — all kept on the device.
 */
export function MemorizationClient({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [rows, setRows] = React.useState<Row[] | null>(null);
  const [loadError, setLoadError] = React.useState(false);
  const [state, setState] = React.useState<MemorizationState | null>(null);
  const [reviewingId, setReviewingId] = React.useState<string | null>(null);
  const [changingPlan, setChangingPlan] = React.useState(false);
  const [reminderTime, setReminderTime] = React.useState('20:00');
  const [reminderNote, setReminderNote] = React.useState<string | null>(null);
  const today = dateKey();

  React.useEffect(() => {
    setState(loadState());
    let alive = true;
    fetch('/data/quran-search.json')
      .then((response) => response.json())
      .then((data: Row[]) => {
        if (alive) setRows(data);
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const update = React.useCallback((next: MemorizationState) => {
    setState(next);
    saveState(next);
  }, []);

  const surahs = React.useMemo<SurahInfo[]>(() => {
    if (!rows) return [];
    const map = new Map<number, SurahInfo>();
    for (const row of rows) {
      const found = map.get(row.surahId);
      if (found) found.ayahCount += 1;
      else map.set(row.surahId, { id: row.surahId, name: row.surahName, ayahCount: 1, firstPage: row.page });
    }
    return [...map.values()].sort((a, b) => a.id - b.id);
  }, [rows]);

  const rowsById = React.useMemo(() => new Map((rows ?? []).map((row) => [row.ayahId, row])), [rows]);

  if (loadError) {
    return (
      <p className="rounded-3xl border border-border bg-card p-4 text-sm text-muted-foreground">
        {ar ? 'معرفناش نحمّل بيانات المصحف. اتأكد من الاتصال وجرّب تاني.' : 'Could not load the Quran data. Check your connection and try again.'}
      </p>
    );
  }
  if (!rows || !state) return <div className="h-40 animate-pulse rounded-3xl bg-muted" aria-hidden />;

  const { plan } = state;
  const sequence = plan ? planSequence(rows, plan) : [];
  const chunk = plan ? todayChunk(rowsById, sequence, state.cursor, plan) : [];
  const planDone = Boolean(plan) && state.cursor >= sequence.length;
  const planPercent = sequence.length ? Math.min(100, Math.round((state.cursor / sequence.length) * 100)) : 0;
  const memorizedToday = state.portions.some((portion) => portion.memorizedOn === today);
  const due = duePortions(state.portions, today);
  const upcoming = upcomingPortions(state.portions, today);
  const mastered = state.portions.filter(isMastered);
  const totalMemorizedAyahs = state.portions.reduce((sum, portion) => sum + portion.ayahIds.length, 0);
  const streak = streakOf(state.activityDays, today);
  const reviewing = reviewingId ? state.portions.find((portion) => portion.id === reviewingId) ?? null : null;
  const lastWeek = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));

  const startPlan = (nextPlan: MemorizationPlan) => {
    setChangingPlan(false);
    update({ ...state, plan: nextPlan, cursor: 0 });
  };

  const completeToday = () => {
    if (!plan || !chunk.length) return;
    const portion = newPortion(
      portionLabel(chunk, ar),
      chunk.map((row) => row.ayahId),
      today,
    );
    update(
      withActivity(
        {
          ...state,
          cursor: Math.min(sequence.length, state.cursor + chunk.length),
          portions: [...state.portions, portion],
        },
        today,
      ),
    );
  };

  const completePortionReview = (portion: Portion) => {
    setReviewingId(null);
    update(
      withActivity(
        {
          ...state,
          portions: state.portions.map((item) => (item.id === portion.id ? completeReview(item, today) : item)),
        },
        today,
      ),
    );
  };

  const setReminder = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => undefined);
    }
    const list = loadCustomReminders().filter((item) => item.id !== state.reminderId);
    const { CUSTOM_REMINDER_ID_MIN, CUSTOM_REMINDER_ID_MAX } = await import('@/lib/native-notifications');
    const span = CUSTOM_REMINDER_ID_MAX - CUSTOM_REMINDER_ID_MIN + 1;
    const id = CUSTOM_REMINDER_ID_MIN + ((Math.max(0, ...list.map((item) => item.id - CUSTOM_REMINDER_ID_MIN)) + 1) % span);
    const title = ar ? 'ورد الحفظ والمراجعة' : 'Memorization & review';
    const native = await syncReminderList([...list, { id, title, time: reminderTime, daily: true }], ar);
    update({ ...state, reminderId: id, reminderTime });
    setReminderNote(
      native
        ? ar
          ? 'اتجدول على موبايلك كل يوم بنغمة التذكيرات اللي اخترتها.'
          : 'Scheduled on your phone daily with your chosen reminder tone.'
        : ar
          ? 'اتحفظ في تذكيراتك؛ للتنبيه والتطبيق مقفول استخدم تطبيق أندرويد.'
          : 'Saved to your reminders; use the Android app for closed-app alerts.',
    );
  };

  const clearReminder = async () => {
    const list = loadCustomReminders().filter((item) => item.id !== state.reminderId);
    await syncReminderList(list, ar);
    update({ ...state, reminderId: null, reminderTime: null });
    setReminderNote(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Progress & streak */}
      <section className="rounded-3xl border border-accent/40 bg-gradient-to-b from-primary/15 to-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <Flame className="size-5 text-accent-ink" aria-hidden />
            {ar
              ? streak > 0
                ? `${formatNumber(streak)} ${streak === 1 ? 'يوم' : 'أيام'} متتالية`
                : 'ابدأ سلسلتك النهاردة'
              : streak > 0
                ? `${formatNumber(streak)}-day streak`
                : 'Start your streak today'}
          </span>
          <span className="flex items-center gap-1.5" aria-label={ar ? 'آخر 7 أيام' : 'Last 7 days'}>
            {lastWeek.map((day) => (
              <span
                key={day}
                title={day}
                className={`size-2.5 rounded-full ${state.activityDays.includes(day) ? 'bg-accent' : 'bg-muted'} ${
                  day === today ? 'ring-2 ring-primary/50 ring-offset-1 ring-offset-card' : ''
                }`}
              />
            ))}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            { value: totalMemorizedAyahs, label: ar ? 'آية محفوظة' : 'ayahs memorized' },
            { value: mastered.length, label: ar ? 'ورد متقن' : 'portions mastered' },
            { value: due.length, label: ar ? 'مراجعة مستحقة' : 'reviews due' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-border bg-card/80 px-2 py-3">
              <span className="numerals-ltr block text-lg font-bold text-primary">{formatNumber(stat.value)}</span>
              <span className="text-[11px] leading-4 text-muted-foreground">{stat.label}</span>
            </div>
          ))}
        </div>
        {plan ? (
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {plan.mode === 'surah'
                  ? ar
                    ? `خطة سورة ${surahs.find((item) => item.id === plan.surahId)?.name ?? ''} — ${formatNumber(plan.perDay)} آيات في اليوم`
                    : `${surahs.find((item) => item.id === plan.surahId)?.name ?? ''} plan — ${formatNumber(plan.perDay)} ayahs/day`
                  : ar
                    ? `خطة صفحات من صفحة ${formatNumber(plan.startPage ?? 1)} — ${formatNumber(plan.perDay)} صفحة في اليوم`
                    : `Pages plan from page ${formatNumber(plan.startPage ?? 1)} — ${formatNumber(plan.perDay)} pages/day`}
              </span>
              <span className="numerals-ltr font-semibold text-foreground">{planPercent}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${planPercent}%` }} />
            </div>
            <p className="numerals-ltr mt-1.5 text-xs text-muted-foreground">
              {formatNumber(Math.min(state.cursor, sequence.length))} / {formatNumber(sequence.length)} {ar ? 'آية في الخطة' : 'ayahs in plan'}
            </p>
          </div>
        ) : null}
      </section>

      {/* Plan setup / change */}
      {!plan || changingPlan ? (
        <>
          <PlanForm surahs={surahs} ar={ar} onStart={startPlan} />
          {changingPlan ? (
            <button
              type="button"
              onClick={() => setChangingPlan(false)}
              className="self-start rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground"
            >
              {ar ? 'إلغاء — كمّل خطتي الحالية' : 'Cancel — keep my current plan'}
            </button>
          ) : null}
        </>
      ) : planDone ? (
        <section className="rounded-3xl border border-border bg-card p-4 text-center">
          <p className="text-sm font-semibold text-primary">
            {ar ? 'تقبل الله — خلصت خطة الحفظ. المراجعات لسه شغالة تحت.' : 'Plan complete — reviews continue below.'}
          </p>
          <button
            type="button"
            onClick={() => setChangingPlan(true)}
            className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            <Target className="size-4" aria-hidden />
            {ar ? 'ابدأ خطة جديدة' : 'Start a new plan'}
          </button>
        </section>
      ) : (
        <section className="rounded-3xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
                <BookOpen className="size-4 text-primary" aria-hidden />
                {ar ? 'ورد حفظ النهاردة' : "Today's portion"}
                {memorizedToday ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    <Check className="size-3" aria-hidden />
                    {ar ? 'حفظت النهاردة — دا ورد إضافي' : 'Done today — this is extra'}
                  </span>
                ) : null}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {portionLabel(chunk, ar)}
                {chunk.length
                  ? ` · ${ar ? 'صفحة' : 'page'} ${formatNumber(chunk[0].page)}${chunk[chunk.length - 1].page !== chunk[0].page ? `–${formatNumber(chunk[chunk.length - 1].page)}` : ''}`
                  : ''}
              </p>
            </div>
            {chunk.length ? (
              <Link
                href={`/quran/page/${chunk[0].page}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium"
              >
                <BookOpen className="size-4" aria-hidden />
                {ar ? 'افتح في المصحف' : 'Open in mushaf'}
              </Link>
            ) : null}
          </div>
          <div className="mt-3">
            <Practice
              rows={chunk}
              repeats={plan.repeats}
              ar={ar}
              completeLabel={ar ? 'أتممت حفظ الورد' : 'I memorized this portion'}
              onComplete={completeToday}
            />
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            {ar
              ? 'بعد الإتمام، الورد هيدخل قائمة المراجعة: بكرة، وبعد 3 أيام، وبعد أسبوع، وبعد شهر للتثبيت.'
              : 'Once done, this portion joins the review queue: tomorrow, in 3 days, in a week, then a 30-day consolidation.'}
          </p>
          <button
            type="button"
            onClick={() => setChangingPlan(true)}
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            {ar ? 'غيّر الخطة (المراجعات والسلسلة هيفضلوا)' : 'Change plan (reviews & streak are kept)'}
          </button>
        </section>
      )}

      {/* Review queue */}
      <section className="rounded-3xl border border-border bg-card p-4">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
          <ListChecks className="size-4 text-primary" aria-hidden />
          {ar ? 'قائمة المراجعة' : 'Review queue'}
          {due.length ? (
            <span className="numerals-ltr rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-bold text-accent-ink">
              {formatNumber(due.length)}
            </span>
          ) : null}
        </h2>

        {reviewing ? (
          <div className="mt-3">
            <p className="mb-3 text-xs text-muted-foreground">
              {reviewing.label} · {stageLabel(reviewing.stage, ar)}
            </p>
            <Practice
              rows={reviewing.ayahIds.map((id) => rowsById.get(id)).filter((row): row is Row => Boolean(row))}
              repeats={plan?.repeats ?? 5}
              ar={ar}
              completeLabel={ar ? 'أتممت المراجعة' : 'Review complete'}
              onComplete={() => completePortionReview(reviewing)}
            />
            <button
              type="button"
              onClick={() => setReviewingId(null)}
              className="mt-3 rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground"
            >
              {ar ? 'رجوع للقائمة' : 'Back to the queue'}
            </button>
          </div>
        ) : due.length ? (
          <ul className="mt-3 flex flex-col gap-2">
            {due.map((portion) => {
              const overdue = portion.dueOn ? daysBetween(portion.dueOn, today) : 0;
              return (
                <li
                  key={portion.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-accent/50 bg-accent/10 px-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{portion.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {stageLabel(portion.stage, ar)}
                      {overdue > 0
                        ? ar
                          ? ` · متأخرة ${formatNumber(overdue)} ${overdue === 1 ? 'يوم' : 'أيام'}`
                          : ` · ${formatNumber(overdue)} day(s) overdue`
                        : ar
                          ? ' · مستحقة النهاردة'
                          : ' · due today'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReviewingId(portion.id)}
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground"
                  >
                    <CalendarCheck className="size-4" aria-hidden />
                    {ar ? 'راجع' : 'Review'}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {state.portions.length
              ? ar
                ? 'مفيش مراجعات مستحقة النهاردة — أحسنت.'
                : 'No reviews due today — well done.'
              : ar
                ? 'لسه مفيش أوراد محفوظة. أول ورد تحفظه هيظهر هنا في معاد مراجعته.'
                : 'Nothing memorized yet. Your first portion will appear here when its review is due.'}
          </p>
        )}

        {upcoming.length && !reviewing ? (
          <div className="mt-4">
            <h3 className="text-xs font-semibold text-muted-foreground">{ar ? 'المراجعات الجاية' : 'Upcoming reviews'}</h3>
            <ul className="mt-2 flex flex-col gap-1.5">
              {upcoming.slice(0, 8).map((portion) => (
                <li
                  key={portion.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 text-xs"
                >
                  <span className="min-w-0 truncate">{portion.label}</span>
                  <span className="numerals-ltr shrink-0 text-muted-foreground">
                    {portion.dueOn} · {stageLabel(portion.stage, ar)}
                  </span>
                </li>
              ))}
            </ul>
            {upcoming.length > 8 ? (
              <p className="mt-1.5 text-xs text-muted-foreground">
                {ar ? `و${formatNumber(upcoming.length - 8)} مراجعات تانية بعدها.` : `And ${formatNumber(upcoming.length - 8)} more after those.`}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Daily reminder */}
      <section className="rounded-3xl border border-border bg-card p-4">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
          <BellRing className="size-4 text-primary" aria-hidden />
          {ar ? 'تذكير يومي بالحفظ والمراجعة' : 'Daily memorization reminder'}
        </h2>
        {state.reminderId !== null ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <p className="text-sm">
              {ar ? 'التذكير شغال كل يوم الساعة' : 'Reminder on, daily at'}{' '}
              <span className="numerals-ltr font-semibold">{state.reminderTime}</span>
            </p>
            <button
              type="button"
              onClick={() => void clearReminder()}
              className="rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground"
            >
              {ar ? 'إيقاف التذكير' : 'Turn off'}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <input
              type="time"
              value={reminderTime}
              onChange={(event) => setReminderTime(event.target.value)}
              aria-label={ar ? 'وقت التذكير' : 'Reminder time'}
              className="numerals-ltr h-11 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => void setReminder()}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <BellRing className="size-4" aria-hidden />
              {ar ? 'فعّل التذكير' : 'Enable'}
            </button>
          </div>
        )}
        {reminderNote ? <p className="mt-2 text-xs text-muted-foreground">{reminderNote}</p> : null}
        <p className="mt-2 text-xs text-muted-foreground">
          {ar ? 'التذكير بيتحفظ مع تذكيراتك المخصصة وتقدر تديره من صفحة التذكيرات.' : 'It is stored with your custom reminders and can be managed from the reminders page.'}
        </p>
      </section>
    </div>
  );
}
