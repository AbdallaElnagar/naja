'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { LAST_READ_KEY } from '@/components/quran/last-read-tracker';
export function QuranEntry(){
 const router=useRouter();
 React.useEffect(()=>{let page=1;try{const raw=localStorage.getItem(LAST_READ_KEY);const p=raw?JSON.parse(raw)?.page:1;if(Number.isInteger(p)&&p>=1&&p<=604)page=p;}catch{}router.replace(`/quran/page/${page}`);},[router]);
 return <p className="py-16 text-center text-sm text-muted-foreground">جارٍ فتح المصحف…</p>;
}
