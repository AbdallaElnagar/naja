'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HIJRI_MONTHS_AR, OCCASIONS, hijriOf } from '@/lib/occasions';

const WEEKDAYS_AR = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const WEEKDAYS_EN = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

/**
 * A Hijri month grid. Conversion is the platform's islamic-umalqura calendar
 * (the same one the home date and occasions use), walked day by day from a
 * known anchor so month lengths are the calendar's own, never guessed.
 */
export function CalendarClient({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [offset, setOffset] = React.useState(0);

  const { year, month, days } = React.useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const anchor = hijriOf(today);
    let targetYear = anchor.year;
    let targetMonth = anchor.month + offset;
    while (targetMonth > 12) {
      targetMonth -= 12;
      targetYear += 1;
    }
    while (targetMonth < 1) {
      targetMonth += 12;
      targetYear -= 1;
    }
    // Walk from today to the first day of the target month.
    const cursor = new Date(today);
    let guard = 0;
    while (guard < 800) {
      const h = hijriOf(cursor);
      if (h.year === targetYear && h.month === targetMonth && h.day === 1) break;
      const before = h.year < targetYear || (h.year === targetYear && h.month < targetMonth);
      cursor.setDate(cursor.getDate() + (before ? 1 : -1));
      guard += 1;
    }
    const list: { hijriDay: number; gregorian: Date; weekday: number }[] = [];
    for (let day = 0; day < 31; day += 1) {
      const date = new Date(cursor);
      date.setDate(date.getDate() + day);
      const h = hijriOf(date);
      if (h.month !== targetMonth || h.year !== targetYear) break;
      list.push({ hijriDay: h.day, gregorian: date, weekday: date.getDay() });
    }
    return { year: targetYear, month: targetMonth, days: list };
  }, [offset]);

  const todayHijri = hijriOf(new Date());
  const firstWeekday = days[0] ? (days[0].weekday + 1) % 7 : 0; // Saturday-first grid
  const monthOccasions = OCCASIONS.filter((item) => item.month === month);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between rounded-3xl border border-border bg-card px-3 py-3">
        <button
          type="button"
          onClick={() => setOffset((value) => value - 1)}
          aria-label={ar ? 'الشهر السابق' : 'Previous month'}
          className="grid size-10 place-items-center rounded-xl border border-border"
        >
          <ChevronRight className="size-5 rtl:hidden" aria-hidden />
          <ChevronLeft className="hidden size-5 rtl:block" aria-hidden />
        </button>
        <div className="text-center">
          <p className="font-quran text-lg font-semibold">
            {ar ? HIJRI_MONTHS_AR[month - 1] : HIJRI_MONTHS_AR[month - 1]}{' '}
            <span className="numerals-ltr">{year}</span> {ar ? 'هـ' : 'AH'}
          </p>
          {offset !== 0 ? (
            <button type="button" onClick={() => setOffset(0)} className="text-xs text-accent-ink underline underline-offset-4">
              {ar ? 'ارجع للشهر الحالي' : 'Back to this month'}
            </button>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setOffset((value) => value + 1)}
          aria-label={ar ? 'الشهر التالي' : 'Next month'}
          className="grid size-10 place-items-center rounded-xl border border-border"
        >
          <ChevronLeft className="size-5 rtl:hidden" aria-hidden />
          <ChevronRight className="hidden size-5 rtl:block" aria-hidden />
        </button>
      </div>

      <section className="rounded-3xl border border-border bg-card p-3">
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
          {(ar ? WEEKDAYS_AR : WEEKDAYS_EN).map((day) => (
            <span key={day} className="py-1">
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }).map((_, index) => (
            <span key={`blank-${index}`} />
          ))}
          {days.map((day) => {
            const isToday =
              todayHijri.year === year && todayHijri.month === month && todayHijri.day === day.hijriDay;
            const occasion = OCCASIONS.find((item) => item.month === month && item.day === day.hijriDay);
            return (
              <div
                key={day.hijriDay}
                title={occasion ? (ar ? occasion.ar : occasion.en) : undefined}
                className={`flex min-h-14 flex-col items-center justify-center rounded-xl px-0.5 py-1.5 ${isToday ? 'bg-primary text-primary-foreground' : occasion ? 'bg-primary/10' : 'bg-muted/40'}`}
              >
                <span className="numerals-ltr text-base font-semibold leading-none">{day.hijriDay}</span>
                <span className={`numerals-ltr mt-1 text-[10px] leading-none ${isToday ? 'text-primary-foreground/75' : 'text-muted-foreground'}`}>
                  {day.gregorian.getDate()}/{day.gregorian.getMonth() + 1}
                </span>
                {occasion ? <span className="mt-1 size-1.5 rounded-full bg-primary" aria-hidden /> : null}
              </div>
            );
          })}
        </div>
      </section>

      {monthOccasions.length ? (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-semibold">{ar ? 'مناسبات الشهر' : 'This month'}</h2>
          {monthOccasions.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
              <span className="text-sm font-medium">{ar ? item.ar : item.en}</span>
              <span className="numerals-ltr text-xs text-muted-foreground">
                {item.day} {HIJRI_MONTHS_AR[month - 1]}
              </span>
            </div>
          ))}
        </section>
      ) : null}
      <p className="px-1 text-xs text-muted-foreground">
        {ar
          ? 'التقويم بحساب أم القرى، وقد يختلف يومًا عن رؤية الهلال في بلدك.'
          : 'Umm al-Qura calculation; local moon sighting may differ by a day.'}
      </p>
    </div>
  );
}
