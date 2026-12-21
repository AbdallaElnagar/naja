export function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`h-4 animate-pulse rounded bg-muted ${className}`} aria-hidden />;
}

export function SkeletonVerses({ count = 6 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex flex-col items-end gap-2">
          <SkeletonLine className="h-7 w-full" />
          <SkeletonLine className="h-7 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="h-16 animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}
