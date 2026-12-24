'use client';

import * as React from 'react';

/** A hairline progress bar and a small sticky chapter title, both driven by scroll. */
export function ReadingProgress({ title }: { title: string }) {
  const [progress, setProgress] = React.useState(0);
  const [stuck, setStuck] = React.useState(false);

  React.useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0);
      setStuck(doc.scrollTop > 120);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <>
      <div className="sticky top-16 z-30 -mx-4 h-0.5 bg-border/60" aria-hidden>
        <div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
      </div>
      <div
        className={`sticky top-16 z-20 -mx-4 flex items-center justify-between gap-3 bg-background/95 px-4 py-2 text-caption text-muted-foreground backdrop-blur transition-opacity ${
          stuck ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!stuck}
      >
        <span className="truncate">{title}</span>
        <span className="numerals-ltr shrink-0">{Math.round(progress * 100)}%</span>
      </div>
    </>
  );
}
