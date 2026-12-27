'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';
import { Bookmark, BookOpenText, Check, Copy, Heart, Loader2, Play, Share2 } from 'lucide-react';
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

const FAVORITES_KEY = 'naja-favorite-ayahs';

function localFavorites(): number[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? '[]') as number[];
    return Array.isArray(parsed) ? parsed.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

/**
 * The ayah tools sheet: tapping a verse in the mushaf opens this — play it,
 * read its tafsir, mark where you stopped, keep it among your favorites,
 * share or copy it. Favorites live in the account when signed in and on the
 * device when not, so the tool works either way.
 */
export function AyahSheet({
  surahId,
  ayahNumber,
  ayahId,
  page,
  surahName,
  text,
  locale,
  onClose,
}: {
  surahId: number | null;
  ayahNumber: number | null;
  ayahId?: number | null;
  page?: number;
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
  const [showTafsir, setShowTafsir] = React.useState(false);
  const [favorite, setFavorite] = React.useState<boolean | null>(null);
  const [signedIn, setSignedIn] = React.useState<boolean | null>(null);
  const [note, setNote] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setShowTafsir(false);
    setNote(null);
    setFavorite(null);
    let cancelled = false;
    fetch(apiUrl('/api/me/bookmarks'), { cache: 'no-store' })
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 401) {
          setSignedIn(false);
          setFavorite(ayahId != null && localFavorites().includes(ayahId));
          return;
        }
        const data = (await response.json()) as { bookmarks?: { entityType: string; entityId: string }[] };
        setSignedIn(true);
        setFavorite(Boolean(data.bookmarks?.some((b) => b.entityType === 'ayah' && Number(b.entityId) === ayahId)));
      })
      .catch(() => {
        if (!cancelled) {
          setSignedIn(false);
          setFavorite(ayahId != null && localFavorites().includes(ayahId));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, ayahId]);

  const reference = surahName && ayahNumber ? `${surahName} — ${ar ? 'الآية' : 'ayah'} ${ayahNumber}` : '';
  const shareText = text ? `${text}\n${reference}` : reference;

  const toggleFavorite = async () => {
    if (ayahId == null || favorite === null) return;
    const next = !favorite;
    setFavorite(next);
    if (signedIn) {
      try {
        const response = await fetch(apiUrl('/api/me/bookmarks'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ entityType: 'ayah', entityId: String(ayahId), action: next ? 'add' : 'remove' }),
        });
        if (!response.ok) throw new Error('failed');
      } catch {
        setFavorite(!next);
        setNote(ar ? 'حصلت مشكلة — جرّب تاني.' : 'Something failed — try again.');
        return;
      }
    } else {
      const list = localFavorites().filter((id) => id !== ayahId);
      if (next) list.push(ayahId);
      try {
        window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
      } catch {
        /* storage unavailable */
      }
    }
    window.dispatchEvent(new Event('naja:favorites-changed'));
    setNote(next ? (ar ? 'اتضافت للآيات المحببة.' : 'Added to favorites.') : ar ? 'اتشالت من المحببة.' : 'Removed from favorites.');
  };

  const markStop = async () => {
    if (surahId === null || ayahNumber === null) return;
    const value = {
      surahId,
      surahName: (surahName ?? '').replace(/^سورة /, ''),
      ayahNumber,
      page,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem('naja-last-read', JSON.stringify(value));
      window.localStorage.setItem('naja-stop-mark', JSON.stringify({ ayahId, at: Date.now() }));
    } catch {
      /* storage unavailable */
    }
    if (signedIn && ayahId != null) {
      fetch(apiUrl('/api/me/last-read'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ surahId, ayahId, page }),
        keepalive: true,
      }).catch(() => undefined);
    }
    setNote(ar ? 'اتحطت علامة التوقف هنا — هتكمل من الآية دي.' : 'Stop mark set — you will continue from this ayah.');
  };

  const share = async () => {
    const url = surahId !== null ? `${window.location.origin}/quran/${surahId}#ayah-${ayahNumber}` : window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: reference, text: shareText, url });
        return;
      } catch {
        return; // the user closed the share sheet
      }
    }
    await copy();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setNote(ar ? 'اتنسخت الآية.' : 'Ayah copied.');
    } catch {
      setNote(ar ? 'مش قادر أنسخ دلوقتي.' : 'Copy failed.');
    }
  };

  const play = () => {
    if (surahId === null || ayahNumber === null) return;
    window.dispatchEvent(new CustomEvent('naja:play-ayah', { detail: { surahId, ayah: ayahNumber } }));
    onClose();
  };

  React.useEffect(() => {
    if (!open || !showTafsir || surahId === null) return;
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
  }, [open, showTafsir, surahId]);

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
          <span>{ar ? `أدوات الآية ${formatNumber(ayahNumber ?? 0)}` : `Ayah ${ayahNumber ?? 0} tools`}</span>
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


      <div className="mb-3 grid grid-cols-3 gap-2">
        {[
          { key: 'play', icon: Play, label: ar ? 'تشغيل الآية' : 'Play ayah', onClick: play, active: false },
          { key: 'tafsir', icon: BookOpenText, label: ar ? 'التفسير' : 'Tafsir', onClick: () => setShowTafsir((v) => !v), active: showTafsir },
          { key: 'stop', icon: Bookmark, label: ar ? 'علامة توقف' : 'Stop mark', onClick: () => void markStop(), active: false },
          {
            key: 'favorite',
            icon: Heart,
            label: favorite ? (ar ? 'في المحببة' : 'Favorited') : ar ? 'آيات محببة' : 'Favorite',
            onClick: () => void toggleFavorite(),
            active: Boolean(favorite),
          },
          { key: 'share', icon: Share2, label: ar ? 'مشاركة الآية' : 'Share ayah', onClick: () => void share(), active: false },
          { key: 'copy', icon: Copy, label: ar ? 'نسخ الآية' : 'Copy ayah', onClick: () => void copy(), active: false },
        ].map((tool) => (
          <button
            key={tool.key}
            type="button"
            onClick={tool.onClick}
            aria-pressed={tool.active}
            className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-xs ${tool.active ? 'border-primary bg-primary/10 font-semibold' : 'border-border bg-card/60'}`}
          >
            <tool.icon className="size-5 text-accent-ink" aria-hidden />
            {tool.label}
          </button>
        ))}
      </div>
      {note ? (
        <p aria-live="polite" className="mb-3 flex items-center gap-1.5 text-xs text-accent-ink">
          <Check className="size-3.5" aria-hidden />
          {note}
        </p>
      ) : null}

      {!showTafsir ? null : failed ? (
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


    </Sheet>
  );
}
