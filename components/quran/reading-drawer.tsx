'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, Menu, Minus, Plus, Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { applyQuranPercent, storedQuranPercent } from '@/lib/quran-scale';

type SurahEntry = { id: number; name_ar: string; name_en: string; ayah_count: number; page: number };

/**
 * The reading-settings drawer beside the mushaf page: font size as a
 * percentage, the mushaf edition, go-to-page, and a searchable numbered
 * surah list that jumps to each surah's first page.
 */
export function ReadingDrawer({
  surahs,
  page,
  totalPages,
  locale,
}: {
  surahs: SurahEntry[];
  page: number;
  totalPages: number;
  locale: 'ar' | 'en';
}) {
  const ar = locale === 'ar';
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [percent, setPercent] = React.useState(100);
  const [goTo, setGoTo] = React.useState('');
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    setMounted(true);
    const stored = storedQuranPercent();
    setPercent(stored);
    applyQuranPercent(stored);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const applyPercent = (next: number) => {
    const clamped = Math.min(200, Math.max(70, next));
    setPercent(clamped);
    applyQuranPercent(clamped);
  };

  const jump = (target: number) => {
    if (!Number.isInteger(target) || target < 1 || target > totalPages) return;
    setOpen(false);
    router.push(`/quran/page/${target}`);
  };

  const filtered = surahs.filter((surah) => {
    const q = query.trim();
    if (!q) return true;
    return (
      surah.name_ar.includes(q) ||
      surah.name_en.toLowerCase().includes(q.toLowerCase()) ||
      String(surah.id) === q
    );
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-label={ar ? 'إعدادات القراءة' : 'Reading settings'}
        className="grid size-9 place-items-center rounded-full text-muted-foreground"
      >
        <Menu className="size-5" aria-hidden />
      </button>
      {open && mounted
        ? createPortal(
            <>
              <button
                type="button"
                aria-label={ar ? 'إغلاق' : 'Close'}
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-40 bg-black/45"
              />
              <aside
                className="fixed inset-y-0 start-0 z-50 flex w-[85vw] max-w-sm flex-col border-e border-border bg-card shadow-2xl"
                aria-label={ar ? 'إعدادات القراءة' : 'Reading settings'}
              >
                <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
                  <h2 className="text-sm font-semibold">{ar ? 'إعدادات القراءة' : 'Reading settings'}</h2>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={ar ? 'إغلاق' : 'Close'}
                    className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>

                <div className="flex flex-col gap-5 overflow-y-auto px-4 py-4">
                  <section>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground">
                      {ar ? 'حجم الخط' : 'Font size'}
                    </h3>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => applyPercent(percent - 10)}
                        disabled={percent <= 70}
                        aria-label={ar ? 'تصغير الخط' : 'Smaller text'}
                        className="grid size-10 place-items-center rounded-xl border border-border disabled:opacity-40"
                      >
                        <Minus className="size-4" aria-hidden />
                      </button>
                      <span className="numerals-ltr text-base font-semibold">{percent}%</span>
                      <button
                        type="button"
                        onClick={() => applyPercent(percent + 10)}
                        disabled={percent >= 200}
                        aria-label={ar ? 'تكبير الخط' : 'Bigger text'}
                        className="grid size-10 place-items-center rounded-xl border border-border disabled:opacity-40"
                      >
                        <Plus className="size-4" aria-hidden />
                      </button>
                    </div>
                    <input
                      type="range"
                      min={70}
                      max={200}
                      step={10}
                      value={percent}
                      onChange={(event) => applyPercent(Number(event.target.value))}
                      aria-label={ar ? 'حجم الخط' : 'Font size'}
                      className="mt-3 w-full accent-emerald-600"
                    />
                  </section>

                  <section>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground">
                      {ar ? 'المصحف' : 'Mushaf'}
                    </h3>
                    <div className="flex items-center justify-between rounded-2xl border border-emerald-600/50 bg-emerald-600/10 px-3 py-3 text-sm font-semibold">
                      <span>{ar ? 'مصحف المدينة — حفص عن عاصم' : 'Madinah mushaf — Hafs'}</span>
                      <Check className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {ar
                        ? 'دي النسخة المتاحة حاليًا في نَجا، بالرسم العثماني وصفحات مصحف المدينة الـ604.'
                        : 'The edition currently in Naja: Uthmani script, 604 Madinah pages.'}
                    </p>
                  </section>

                  <section>
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground">
                      {ar ? 'الذهاب إلى صفحة' : 'Go to page'}
                    </h3>
                    <form
                      className="flex items-center gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        jump(Number(goTo));
                      }}
                    >
                      <input
                        inputMode="numeric"
                        value={goTo}
                        onChange={(event) => setGoTo(event.target.value.replace(/[^\d]/g, ''))}
                        placeholder={ar ? `رقم الصفحة (1 - ${totalPages})` : `Page (1 - ${totalPages})`}
                        aria-label={ar ? 'رقم الصفحة' : 'Page number'}
                        className="numerals-ltr h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
                      />
                      <button
                        type="submit"
                        className="h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
                      >
                        {ar ? 'اذهب' : 'Go'}
                      </button>
                    </form>
                    <p className="numerals-ltr mt-1.5 text-[11px] text-muted-foreground">
                      {page} / {totalPages}
                    </p>
                  </section>

                  <section className="min-h-0">
                    <h3 className="mb-2 text-xs font-semibold text-muted-foreground">
                      {ar ? 'السور' : 'Surahs'}
                    </h3>
                    <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3">
                      <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={ar ? 'ابحث عن سورة…' : 'Search surahs…'}
                        aria-label={ar ? 'ابحث عن سورة' : 'Search surahs'}
                        className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none"
                      />
                    </label>
                    <ul className="mt-2 flex flex-col">
                      {filtered.map((surah) => (
                        <li key={surah.id}>
                          <button
                            type="button"
                            onClick={() => jump(surah.page)}
                            className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-start text-sm hover:bg-muted"
                          >
                            <span className="numerals-ltr grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
                              {surah.id}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="font-quran block truncate text-[15px]">{surah.name_ar}</span>
                              <span className="block text-[11px] text-muted-foreground">
                                {ar ? `${surah.ayah_count} آية` : `${surah.ayah_count} ayat`}
                              </span>
                            </span>
                            <span className="numerals-ltr shrink-0 text-xs text-muted-foreground">
                              {ar ? 'صفحة' : 'p.'} {surah.page}
                            </span>
                          </button>
                        </li>
                      ))}
                      {filtered.length === 0 ? (
                        <li className="px-2 py-3 text-sm text-muted-foreground">
                          {ar ? 'مفيش سورة بالاسم ده.' : 'No surah matches.'}
                        </li>
                      ) : null}
                    </ul>
                  </section>
                </div>
              </aside>
            </>,
            document.body,
          )
        : null}
    </>
  );
}
