import { SkeletonCards, SkeletonLine } from '@/components/shared/skeleton';

export default function LoadingQuranIndex() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonLine className="h-7 w-40" />
      <SkeletonCards count={12} />
    </div>
  );
}
