'use client';
import Link from 'next/link';

import * as React from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import { useAzkarStore } from '@/components/azkar/azkar-store';
import { cn } from '@/lib/utils';

export type CategoryCard = { slug: string; title: string; ids: string[] };

export type OverviewLabels = {
  totalDone: string;
  categoriesDone: string;
  percent: string;
  complete: string;
  dhikrCount: string;
  open: string;
  accountSaved: string;
  deviceSaved: string;
};

function ProgressRow({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${percent}%` }} />
    </div>
  );
}

function useCounts(categories: CategoryCard[]) {
  const { done } = useAzkarStore();
  return React.useMemo(() => {
    const perCategory = categories.map((category) => ({
      ...category,
      done: category.ids.filter((id) => done.has(id)).length,
    }));
    const totalItems = categories.reduce((sum, category) => sum + category.ids.length, 0);
    const totalDone = perCategory.reduce((sum, category) => sum + category.done, 0);
    const complete = perCategory.filter((category) => category.ids.length > 0 && category.done === category.ids.length).length;
    return { perCategory, totalItems, totalDone, complete };
  }, [categories, done]);
}

/** The three headline numbers above the categories. */
export function AzkarStats({ categories, labels }: { categories: CategoryCard[]; labels: OverviewLabels }) {
  const { totalDone, complete, totalItems } = useCounts(categories);
  const percent = totalItems === 0 ? 0 : Math.round((totalDone / totalItems) * 100);
  return (
    <div className="grid grid-cols-3 gap-2">
      {[
        { value: totalDone, label: labels.totalDone },
        { value: `${complete}/${categories.length}`, label: labels.categoriesDone },
        { value: `${percent}%`, label: labels.percent },
      ].map((card) => (
        <div key={card.label} className="flex flex-col items-center gap-1 rounded-2xl bg-card px-2 py-4">
          <span className="numerals-ltr text-2xl font-bold tabular-nums">{card.value}</span>
          <span className="text-center text-xs text-muted-foreground">{card.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Big cards for the two main categories, the way the reference lays them out. */
export function AzkarFeatureCards({ categories, labels }: { categories: CategoryCard[]; labels: OverviewLabels }) {
  const { perCategory } = useCounts(categories);
  return (
    <div className="flex flex-col gap-2">
      {perCategory.map((category) => {
        const complete = category.ids.length > 0 && category.done === category.ids.length;
        return (
          <Link
            key={category.slug}
            href={`/azkar/${category.slug}`}
            className="flex flex-col gap-2 rounded-2xl bg-card p-4 transition-colors hover:bg-muted/60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-base font-semibold">
                {complete ? (
                  <span className="grid size-5 place-items-center rounded-full bg-accent text-accent-foreground">
                    <Check className="size-3" aria-hidden />
                  </span>
                ) : null}
                {category.title}
              </span>
              <span className="numerals-ltr text-xs text-muted-foreground">
                {category.ids.length} {labels.dhikrCount}
              </span>
            </div>
            <ProgressRow done={category.done} total={category.ids.length} />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="numerals-ltr">
                {category.done}/{category.ids.length}
              </span>
              <span className="inline-flex items-center gap-1 text-accent-ink">
                {labels.open}
                <ChevronLeft className="size-3" aria-hidden />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

/** Compact tiles for the smaller categories, grouped under a heading. */
export function AzkarTiles({ categories, labels }: { categories: CategoryCard[]; labels: OverviewLabels }) {
  const { perCategory } = useCounts(categories);
  return (
    <div className="grid grid-cols-3 gap-2">
      {perCategory.map((category) => {
        const complete = category.ids.length > 0 && category.done === category.ids.length;
        return (
          <Link
            key={category.slug}
            href={`/azkar/${category.slug}`}
            className={cn(
              'flex flex-col items-center gap-2 rounded-2xl bg-card px-2 py-4 text-center transition-colors hover:bg-muted/60',
              complete && 'ring-1 ring-accent/50',
            )}
          >
            <span className="line-clamp-2 min-h-[2.4em] text-[13px] font-medium leading-tight">{category.title}</span>
            <span className="numerals-ltr text-xs text-muted-foreground">
              {category.done}/{category.ids.length}
            </span>
            <ProgressRow done={category.done} total={category.ids.length} />
          </Link>
        );
      })}
    </div>
  );
}

export function AzkarSavedNote({ labels }: { labels: OverviewLabels }) {
  const { mode } = useAzkarStore();
  if (mode === 'loading') return null;
  return (
    <p className="text-xs text-muted-foreground">{mode === 'account' ? labels.accountSaved : labels.deviceSaved}</p>
  );
}
