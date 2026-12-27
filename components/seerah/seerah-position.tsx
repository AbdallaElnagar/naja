'use client';
import Link from 'next/link';

import * as React from 'react';

const KEY = 'naja-seerah-position:v1';

type Stored = { id: number; title: string; at: number };

/** Remembers the chapter being read so the index can offer to continue. */
export function SeerahPosition({ id, title }: { id: number; title: string }) {
  React.useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ id, title, at: Date.now() } satisfies Stored));
    } catch {
      /* private mode */
    }
  }, [id, title]);
  return null;
}

export function SeerahResume({ label }: { label: string }) {
  const [stored, setStored] = React.useState<Stored | null>(null);
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setStored(JSON.parse(raw) as Stored);
    } catch {
      /* ignore */
    }
  }, []);
  if (!stored) return null;
  return (
    <Link
      href={`/seerah/${stored.id}`}
      className="flex items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm"
    >
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{stored.title}</span>
    </Link>
  );
}
