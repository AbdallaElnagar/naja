import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * One page title, one place for its action. Screens used to hand-roll this
 * block with a different gap each time; every new section starts here.
 */
export function PageHeader({
  title,
  action,
  className,
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-title font-semibold">{title}</h1>
        <span aria-hidden className="flex items-center gap-1.5">
          <span className="h-1 w-8 rounded-full bg-accent" />
          <span className="size-1.5 rotate-45 bg-primary" />
          <span className="h-px w-10 bg-border" />
        </span>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
