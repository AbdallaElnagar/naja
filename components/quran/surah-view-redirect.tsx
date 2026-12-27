'use client';
import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

/**
 * The surah route defaults to the printed mushaf page. A #ayah-N link (a
 * bookmark, a tajweed example, a shared ayah) must land on that ayah's page
 * with the anchor intact — not on the surah's first page. `pages[n - 1]` is
 * the mushaf page ayah n sits on. In scroll view the ayah is scrolled to.
 */
function Inner({ page, ayah, pages }: { page: number; ayah: number; pages?: number[] }) {
  const view = useSearchParams().get('view');
  const router = useRouter();
  const handled = useRef(false);
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const match = /^#ayah-(\d+)$/.exec(window.location.hash);
    const target = match ? Number(match[1]) : null;
    const targetPage = target !== null && pages && target >= 1 && target <= pages.length
      ? pages[target - 1]
      : null;
    if (view !== 'scroll') {
      router.replace(`/quran/page/${targetPage ?? page}#ayah-${targetPage ? target : ayah}`);
      return;
    }
    if (target !== null) {
      // Native fragment scrolling can fire before the text has laid out.
      requestAnimationFrame(() => {
        document.getElementById(`ayah-${target}`)?.scrollIntoView({ block: 'center' });
      });
    }
  }, [view, page, ayah, pages, router]);
  return null;
}
export function SurahViewRedirect(props: { page: number; ayah: number; pages?: number[] }) {
  return <Suspense fallback={null}><Inner {...props} /></Suspense>;
}
