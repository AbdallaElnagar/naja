'use client';

import * as React from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SCALE: Record<number, { size: string; lineHeight: string }> = {
  1: { size: '24px', lineHeight: '40px' },
  2: { size: '28px', lineHeight: '46px' },
  3: { size: '32px', lineHeight: '54px' },
  4: { size: '38px', lineHeight: '64px' },
  5: { size: '44px', lineHeight: '74px' },
  6: { size: '52px', lineHeight: '88px' },
};

/** Font scale 1-6 from the design tokens (section 5.4); persisted per device. */
export function ReaderControls({ labels }: { labels: { group: string; increase: string; decrease: string } }) {
  const [scale, setScale] = React.useState(3);

  React.useEffect(() => {
    const stored = Number(window.localStorage.getItem('naja-quran-scale') ?? '3');
    if (stored >= 1 && stored <= 6) apply(stored);
  }, []);

  function apply(next: number) {
    setScale(next);
    const style = document.documentElement.style;
    style.setProperty('--quran-font-size', SCALE[next].size);
    style.setProperty('--quran-line-height', SCALE[next].lineHeight);
    window.localStorage.setItem('naja-quran-scale', String(next));
  }

  return (
    <div className="flex items-center gap-1 rounded-full bg-muted p-1" role="group" aria-label={labels.group}>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 rounded-full"
        onClick={() => apply(Math.max(1, scale - 1))}
        disabled={scale === 1}
        aria-label={labels.decrease}
      >
        <Minus />
      </Button>
      <span
        className="select-none px-1 text-[13px] font-semibold leading-none text-muted-foreground"
        aria-hidden
      >
        Aa
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 rounded-full"
        onClick={() => apply(Math.min(6, scale + 1))}
        disabled={scale === 6}
        aria-label={labels.increase}
      >
        <Plus />
      </Button>
    </div>
  );
}
