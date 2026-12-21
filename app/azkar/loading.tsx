import { SkeletonLine } from '@/components/shared/skeleton';

export default function LoadingAzkar() {
  return (
    <div className="flex flex-col gap-4">
      <SkeletonLine className="h-7 w-32" />
      <SkeletonLine className="h-4 w-2/3" />
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="h-32 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}
