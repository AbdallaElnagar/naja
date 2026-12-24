import * as React from 'react';
import { cn } from '@/lib/utils';

/** The empty case is a state, not a blank space: it says what is missing and what to do. */
export function EmptyState({
  icon,
  title,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-10 text-center',
        className,
      )}
    >
      {icon ? <div className="text-muted-foreground" aria-hidden>{icon}</div> : null}
      <p className="text-body text-muted-foreground">{title}</p>
      {action}
    </div>
  );
}
