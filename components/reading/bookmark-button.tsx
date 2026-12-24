'use client';

import * as React from 'react';
import { Bookmark as BookmarkIcon, BookmarkCheck } from 'lucide-react';
import { readBookmarks, saveBookmark, type Bookmark } from '@/lib/bookmarks';

/** Saves the current place: the chapter, the fraction scrolled, and a short excerpt. */
export function BookmarkButton({
  book,
  href,
  title,
  labels,
}: {
  book: Bookmark['book'];
  href: string;
  title: string;
  labels: { add: string; added: string; saved: string };
}) {
  const [active, setActive] = React.useState(false);
  const [flash, setFlash] = React.useState(false);

  const ratioNow = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    return max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;
  };

  const refresh = React.useCallback(() => {
    const here = readBookmarks().filter((item) => item.href === href);
    const ratio = ratioNow();
    setActive(here.some((item) => Math.abs(item.ratio - ratio) < 0.08));
  }, [href]);

  React.useEffect(() => {
    refresh();
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('naja-bookmarks', refresh);
    return () => {
      window.removeEventListener('scroll', refresh);
      window.removeEventListener('naja-bookmarks', refresh);
    };
  }, [refresh]);

  const add = () => {
    const paragraphs = Array.from(document.querySelectorAll('article p'));
    const visible = paragraphs.find((element) => element.getBoundingClientRect().bottom > 120) ?? paragraphs[0];
    saveBookmark({
      book,
      href,
      title,
      excerpt: (visible?.textContent ?? '').trim().slice(0, 120),
      ratio: ratioNow(),
    });
    setFlash(true);
    window.setTimeout(() => setFlash(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={add}
      aria-label={labels.add}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-caption transition-colors ${
        active ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground'
      }`}
    >
      {active ? <BookmarkCheck className="size-4" aria-hidden /> : <BookmarkIcon className="size-4" aria-hidden />}
      {flash ? labels.saved : active ? labels.added : labels.add}
    </button>
  );
}

/** Restores the saved scroll fraction after the chapter renders. */
export function RestoreScroll() {
  React.useEffect(() => {
    const raw = window.sessionStorage.getItem('naja-restore-ratio');
    if (!raw) return;
    window.sessionStorage.removeItem('naja-restore-ratio');
    const ratio = Number.parseFloat(raw);
    if (!Number.isFinite(ratio)) return;
    window.setTimeout(() => {
      const max = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      window.scrollTo({ top: Math.max(0, ratio * max) });
    }, 120);
  }, []);
  return null;
}
