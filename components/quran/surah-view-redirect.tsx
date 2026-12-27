'use client';
import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
function Inner({ page, ayah }: { page: number; ayah: number }) {
  const view = useSearchParams().get('view');
  const router = useRouter();
  useEffect(() => { if (view !== 'scroll') router.replace(`/quran/page/${page}#ayah-${ayah}`); }, [view, page, ayah, router]);
  return null;
}
export function SurahViewRedirect(props: { page: number; ayah: number }) {
  return <Suspense fallback={null}><Inner {...props} /></Suspense>;
}
