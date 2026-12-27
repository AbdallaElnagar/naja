'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

/**
 * Turning mushaf pages the way a physical Arabic mushaf turns: swipe
 * rightward for the next page, leftward for the previous one. Tapping the
 * left edge also advances and the right edge goes back, and the arrow keys
 * follow the same direction. A swipe must not also count as an ayah tap, so
 * the click that follows a real swipe is swallowed.
 */
export function PageTurn({
  page,
  totalPages,
  labels,
  children,
}: {
  page: number;
  totalPages: number;
  labels: { next: string; previous: string };
  children: React.ReactNode;
}) {
  const router = useRouter();
  const start = React.useRef<{ x: number; y: number; at: number } | null>(null);
  const swiped = React.useRef(false);

  const next = page < totalPages ? `/quran/page/${page + 1}` : null;
  const previous = page > 1 ? `/quran/page/${page - 1}` : null;

  React.useEffect(() => {
    if (next) router.prefetch(next);
    if (previous) router.prefetch(previous);
  }, [next, previous, router]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' && next) router.push(next);
      if (event.key === 'ArrowRight' && previous) router.push(previous);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, previous, router]);

  return (
    <div
      className="relative"
      onTouchStart={(event) => {
        const touch = event.touches[0];
        start.current = { x: touch.clientX, y: touch.clientY, at: Date.now() };
        swiped.current = false;
      }}
      onTouchEnd={(event) => {
        if (!start.current) return;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - start.current.x;
        const dy = touch.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        swiped.current = true;
        if (dx > 0 && next) router.push(next);
        else if (dx < 0 && previous) router.push(previous);
      }}
      onClickCapture={(event) => {
        if (swiped.current) {
          event.preventDefault();
          event.stopPropagation();
          swiped.current = false;
        }
      }}
    >
      {children}
      {next ? (
        <button
          type="button"
          aria-label={labels.next}
          onClick={() => router.push(next)}
          className="absolute inset-y-0 left-0 z-10 w-6 cursor-pointer"
        />
      ) : null}
      {previous ? (
        <button
          type="button"
          aria-label={labels.previous}
          onClick={() => router.push(previous)}
          className="absolute inset-y-0 right-0 z-10 w-6 cursor-pointer"
        />
      ) : null}
    </div>
  );
}
