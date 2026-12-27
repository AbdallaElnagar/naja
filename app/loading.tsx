export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 pb-2" aria-busy="true">
      <div className="h-8 w-40 animate-pulse rounded-2xl bg-muted" />
      <div className="h-36 animate-pulse rounded-3xl bg-muted" />
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-3xl bg-muted" />
        ))}
      </div>
      <div className="h-28 animate-pulse rounded-3xl bg-muted" />
    </div>
  );
}
