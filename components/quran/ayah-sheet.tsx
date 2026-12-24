'use client';

import * as React from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { Sheet } from '@/components/ui/sheet';
import { formatNumber } from '@/lib/numbers';

type Passage = { from: number; to: number; type: string; text: string };

const cache = new Map<number, Passage[]>();

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
// A separate non-global copy: testing a /g regex moves its lastIndex.
const IS_MARK = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;

/** The source prints the verse without tashkeel, so compare with the marks stripped. */
function bare(text: string): string {
  return text.replace(DIACRITICS, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\s+/g, ' ').trim();
}

/**
 * Saadi's passage opens by quoting the verse, which is already shown above it.
 * Split that opening quote off the explanation without touching either: both
 * halves are the source text exactly, only which one is visible first changes.
 */
function splitQuote(passage: string, verse: string): { quote: string; body: string } | null {
  // The source prints the verse it is explaining inside braces: {الآية}. That
  // brace is the boundary, and both halves stay exactly as published.
  const braced = /^\s*\{([^{}]{20,})\}\s*/.exec(passage);
  if (braced) {
    const body = passage.slice(braced[0].length).trim();
    if (body.length >= 40) return { quote: braced[1].trim(), body };
  }
  // No braces: fall back to matching the verse text with the marks stripped.
  const target = bare(verse).slice(0, 60);
  if (target.length < 20) return null;
  let seen = '';
  for (let index = 0; index < passage.length; index += 1) {
    const char = passage[index];
    if (IS_MARK.test(char)) continue;
    seen += char;
    if (bare(seen).length >= target.length) {
      if (!target.startsWith(bare(seen).slice(0, 24))) return null;
      const quote = passage.slice(0, index + 1).trim();
      const body = passage.slice(index + 1).trim();
      if (body.length < 40) return null;
      return { quote, body };
    }
  }
  return null;
}

export function AyahSheet({
  surahId,
  ayahNumber,
  surahName,
  text,
  locale,
  onClose,
}: {
  surahId: number | null;
  ayahNumber: number | null;
  surahName?: string;
  text?: string;
  locale: 'ar' | 'en';
  onClose: () => void;
}) {
  const ar = locale === 'ar';
  const open = surahId !== null && ayahNumber !== null;
  const [rows, setRows] = React.useState<Passage[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    if (!open || surahId === null) return;
    const cached = cache.get(surahId);
    if (cached) {
      setRows(cached);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setRows(null);
    setFailed(false);
    fetch(`/data/tafsir/saadi/${surahId}.json`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: { rows: Passage[] }) => {
        if (cancelled) return;
        cache.set(surahId, data.rows);
        setRows(data.rows);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, surahId]);

  // The source ships the verse passage and the explanation as separate rows.
  // When an explanation exists it is the whole point of the sheet, so it leads;
  // the verse passage is only used when it is all the edition has.
  const covering = rows && ayahNumber !== null ? rows.filter((row) => row.from <= ayahNumber && ayahNumber <= row.to) : [];
  const explained = covering.filter((row) => row.type.includes('تفسير') || row.type.includes('تكملة') || row.type.includes('تمهيد'));
  const passages = explained.length ? explained : covering;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        <span className="flex flex-col gap-0.5">
          <span>{ar ? `الآية ${formatNumber(ayahNumber ?? 0)}` : `Ayah ${ayahNumber ?? 0}`}</span>
          {surahName ? <span className="text-caption font-normal text-muted-foreground">{surahName}</span> : null}
        </span>
      }
    >
      {text ? (
        <div className="mb-2">
          {/* The tafsir is what was asked for, so the verse never takes more
              than a third of the sheet; a long ayah scrolls inside its box and
              can be opened in full when the reader wants the whole text. */}
          <div className="relative">
            <div className={expanded ? 'max-h-[30vh] overflow-y-auto rounded-xl bg-muted/50 p-3' : 'max-h-[15vh] overflow-hidden rounded-xl bg-muted/50 p-3'}>
              <p className="quran-text !text-[17px] !leading-[34px]" dir="rtl">
                {text}
              </p>
            </div>
            {/* A folded verse stops mid-line; the fade says the cut is the box,
                not a broken text. */}
            {expanded ? null : (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-b-xl bg-gradient-to-t from-muted to-transparent" />
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="mt-1 text-caption text-accent-ink underline underline-offset-4"
          >
            {expanded ? (ar ? 'اطوِ الآية' : 'Collapse the ayah') : (ar ? 'اعرض الآية كاملة' : 'Show the full ayah')}
          </button>
        </div>
      ) : null}

      {failed ? (
        <p className="text-body text-muted-foreground">
          {ar ? 'مش قادر أجيب التفسير دلوقتي. اتأكد من الاتصال وجرّب تاني.' : 'The tafsir could not be loaded. Check the connection and try again.'}
        </p>
      ) : rows === null ? (
        <p className="flex items-center gap-2 text-body text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {ar ? 'بيحمّل التفسير…' : 'Loading the tafsir…'}
        </p>
      ) : passages.length === 0 ? (
        <p className="text-body text-muted-foreground">{ar ? 'مفيش تفسير منشور لهذه الآية في هذه النسخة.' : 'No tafsir for this ayah in this edition.'}</p>
      ) : (
        <div className="flex flex-col gap-4">
          {passages.map((passage, index) => {
            const split = text ? splitQuote(passage.text, text) : null;
            return (
              <div key={`${passage.from}-${index}`} className="flex flex-col gap-2">
                <div className="text-[17px] leading-[1.85]" dir="rtl">
                  {split ? split.body : passage.text}
                </div>
                {split ? (
                  <details className="rounded-xl bg-muted/40 p-2 text-caption text-muted-foreground">
                    <summary className="cursor-pointer select-none">{ar ? 'نص الآية كما ورد في التفسير' : 'The verse as quoted in the tafsir'}</summary>
                    <p className="mt-2 text-[15px] leading-[1.8]" dir="rtl">
                      {split.quote}
                    </p>
                  </details>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-5 border-t border-border pt-3 text-caption text-muted-foreground">
        {ar ? 'المصدر: QuranEnc.com — تفسير السعدي — نسخة 1.0.0' : 'Source: QuranEnc.com — Tafsir as-Saadi — version 1.0.0'}
        <a
          href="https://quranenc.com/ar/browse/arabic_saadi"
          target="_blank"
          rel="noreferrer noopener"
          className="ms-2 inline-flex items-center gap-1 text-accent-ink underline underline-offset-4"
        >
          {ar ? 'الرابط' : 'link'}
          <ExternalLink className="size-3" aria-hidden />
        </a>
      </p>
    </Sheet>
  );
}
