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
      <h1 className="text-title font-semibold">{title}</h1>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
