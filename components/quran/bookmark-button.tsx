'use client';
import Link from 'next/link';

import * as React from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useBookmarks } from '@/components/quran/bookmarks-provider';
import { cn } from '@/lib/utils';

/** Marks one verse. Signed-out visitors get a link to sign in, never a silent no-op. */
export function BookmarkButton({
  ayahId,
  label,
  signInLabel,
}: {
  ayahId: number;
  label: string;
  signInLabel: string;
}) {
  const { signedIn, saved, ready, toggle } = useBookmarks();
  const pathname = usePathname();
  const isSaved = saved.has(String(ayahId));

  if (!ready) return <span aria-hidden className="inline-block size-7" />;

  if (!signedIn) {
    return (
      <Link
        href={`/auth/sign-in?next=${encodeURIComponent(pathname)}`}
        title={signInLabel}
        aria-label={signInLabel}
        className="mx-1 inline-grid size-7 translate-y-1 place-items-center rounded-full align-middle text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
      >
        <Bookmark className="size-3.5" aria-hidden />
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void toggle('ayah', String(ayahId))}
      aria-pressed={isSaved}
      title={label}
      aria-label={label}
      className={cn(
        'mx-1 inline-grid size-7 translate-y-1 place-items-center rounded-full align-middle transition-colors duration-150 hover:bg-muted',
        isSaved ? 'text-accent-ink' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {isSaved ? <BookmarkCheck className="size-3.5" aria-hidden /> : <Bookmark className="size-3.5" aria-hidden />}
    </button>
  );
}
