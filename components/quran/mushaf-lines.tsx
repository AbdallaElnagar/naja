'use client';
import * as React from 'react';
import type { Ayah, Surah } from '@/lib/quran';
import { AyahSheet } from '@/components/quran/ayah-sheet';

export type MushafWord = [number, number, string]; // surah, ayah, text ('' = ayah end marker)

/** True Madinah 15-line page: exact printed line breaks (Quran.com line data),
 *  each line stretched edge-to-edge like the printed mushaf. */
export function MushafLines({ lines, ayahs, surahs, locale, basmala }: {
  lines: MushafWord[][]; ayahs: Ayah[]; surahs: Surah[]; locale: 'ar' | 'en'; basmala?: string | null;
}) {
  const ar = locale === 'ar';
  const byKey = new Map(ayahs.map((a) => [`${a.surah_id}:${a.ayah_number}`, a]));
  const surahById = new Map(surahs.map((s) => [s.id, s]));
  const [picked, setPicked] = React.useState<Ayah | null>(null);
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  // Fit the fixed printed lines inside the padded frame. Each line is
  // nowrap, so at a guessed vw size dense pages (page 3) spill past the
  // frame edges, and 15 lines at 1.8 line-height spill past its bottom on
  // short screens. Measure the natural size at fit=1, then scale the font
  // by the tighter of width/height. Re-measure on resize/rotation, when
  // the Quran font arrives, and when the user changes font percentage
  // (a style change on <html>). Runs before paint, so no overflow flash.
  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    const measure = () => {
      root.style.setProperty('--mushaf-fit', '1');
      const availableWidth = root.clientWidth;
      const availableHeight = root.clientHeight;
      if (!availableWidth || !availableHeight) return;
      const fontSize = parseFloat(getComputedStyle(root).fontSize) || 16;
      let ratio = 1;
      root.querySelectorAll<HTMLElement>('.mushaf-line').forEach((line) => {
        const words = [...line.children] as HTMLElement[];
        if (!words.length) return;
        line.style.fontSize = '';
        const natural = words.reduce((sum, word) => sum + word.getBoundingClientRect().width, 0)
          + Math.max(0, words.length - 1) * fontSize * 0.30;
        if (natural <= 0) return;
        if (line.classList.contains('is-short')) return;
        // Printed-mushaf justification without stretched word gaps: scale
        // each line's font (kashida-like) so its natural width fills the
        // column, keeping natural 0.30em word spacing like quran.com.
        const scale = Math.max(0.82, Math.min(1.28, availableWidth / natural));
        line.style.fontSize = `${scale}em`;
        if (natural * scale > availableWidth) ratio = Math.min(ratio, availableWidth / (natural * scale));
      });
      // Only in-flow page rows count (the ayah sheet is fixed when open).
      const naturalHeight = [...root.querySelectorAll<HTMLElement>(
        ':scope > .mushaf-line, :scope > .mushaf-surah-band, :scope > .mushaf-basmala',
      )].reduce((sum, child) => sum + child.getBoundingClientRect().height, 0);
      if (naturalHeight > 0) ratio = Math.min(ratio, availableHeight / naturalHeight);
      // Hair of headroom for the text stroke / sub-pixel rounding.
      const fitted = Math.max(0.4, Math.min(1, ratio * 0.995));
      root.style.setProperty('--mushaf-fit', String(fitted));
      root.dataset.mushafFit = fitted.toFixed(3);
    };
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure(); // synchronous in the layout effect: fitted before first paint
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    observer?.observe(root);
    if (root.parentElement) observer?.observe(root.parentElement);
    const styleObserver = new MutationObserver(fit);
    styleObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    let cancelled = false;
    document.fonts?.ready.then(() => { if (!cancelled) fit(); }).catch(() => {});
    window.addEventListener('orientationchange', fit);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      styleObserver.disconnect();
      window.removeEventListener('orientationchange', fit);
    };
  }, [lines]);
  const seenSurahStart = new Set<number>();
  // #ayah-N anchors: the first word of each ayah carries the id, so links
  // from bookmarks/search/continue-reading land on the ayah. A page holding
  // several short surahs repeats ayah numbers; only the first occurrence of
  // a number gets the id (ids stay unique, fragment finds the first anyway).
  const anchored = new Set<number>();
  const startedAyahs = new Set<string>();

  React.useEffect(() => {
    const reveal = () => {
      const match = /^#ayah-(\d+)$/.exec(window.location.hash);
      if (!match) return;
      const all = document.querySelectorAll<HTMLElement>(`[data-ayah="${match[1]}"]`);
      if (!all.length) return;
      // Short-surah pages repeat ayah numbers; flash only the first surah's.
      const words = [...all].filter((word) => word.dataset.surahId === all[0].dataset.surahId);
      // Native fragment scrolling fires before fonts/layout settle and the
      // page surface is fixed-height, so scroll explicitly and flash the
      // whole ayah, not just its first word.
      words[0].scrollIntoView({ block: 'center' });
      words.forEach((word) => word.classList.add('is-flash'));
      window.setTimeout(() => words.forEach((word) => word.classList.remove('is-flash')), 2500);
    };
    const frame = requestAnimationFrame(reveal);
    window.addEventListener('hashchange', reveal);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', reveal);
    };
  }, []);

  return (
    <div ref={rootRef} className="mushaf-lines" dir="rtl">
      {lines.map((line, li) => {
        const first = line[0];
        const startsSurah = first && first[1] === 1 && line.some((w) => w[2]) &&
          ayahs.some((a) => a.surah_id === first[0] && a.ayah_number === 1) && !seenSurahStart.has(first[0]);
        if (startsSurah) seenSurahStart.add(first[0]);
        const surah = first ? surahById.get(first[0]) : undefined;
        return (
          <React.Fragment key={li}>
            {startsSurah && surah ? (
              <div className="mushaf-surah-band"><span className="mushaf-surah-band__name">{ar ? `سورة ${surah.name_ar}` : surah.name_en}</span></div>
            ) : null}
            {startsSurah && basmala && first[0] !== 1 && first[0] !== 9 ? <div className="mushaf-basmala">{basmala}</div> : null}
            <div className={line.length <= 3 ? 'mushaf-line is-short' : 'mushaf-line'}>
              {line.map((w, wi) => {
                const ayah = byKey.get(`${w[0]}:${w[1]}`);
                if (!w[2]) return <span key={wi} data-ayah={w[1]} data-surah-id={w[0]} className="ayah-mark mushaf-line-mark" aria-label={String(w[1])}>{'\u06DD'}{w[1].toLocaleString('ar-EG')}</span>;
                const ayahKey = `${w[0]}:${w[1]}`;
                const isFirstWord = !startedAyahs.has(ayahKey);
                if (isFirstWord) startedAyahs.add(ayahKey);
                const anchorId = isFirstWord && !anchored.has(w[1]) ? `ayah-${w[1]}` : undefined;
                if (anchorId) anchored.add(w[1]);
                return (
                  <span key={wi} id={anchorId} data-ayah={w[1]} data-surah-id={w[0]} role="button" tabIndex={0} className="mushaf-line-word"
                    aria-label={ar ? `أدوات الآية ${w[1]}` : `Ayah ${w[1]} tools`}
                    onClick={() => ayah && setPicked(ayah)}
                    onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && ayah) { e.preventDefault(); setPicked(ayah); } }}>{w[2]}</span>
                );
              })}
            </div>
          </React.Fragment>
        );
      })}
      <AyahSheet surahId={picked?.surah_id ?? null} ayahNumber={picked?.ayah_number ?? null}
        ayahId={picked?.id ?? null} page={picked?.page}
        surahName={picked ? (ar ? `سورة ${surahById.get(picked.surah_id)?.name_ar ?? ''}` : surahById.get(picked.surah_id)?.name_en ?? '') : undefined}
        text={picked?.text_uthmani} locale={locale} onClose={() => setPicked(null)} />
    </div>
  );
}
