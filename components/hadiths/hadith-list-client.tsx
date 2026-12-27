'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { formatNumber } from '@/lib/numbers';
const PAGE_SIZE = 40;
type Hadith = { id:number; title:string|null; text:string; grade:string|null; attribution:string|null; reference:string|null; explanation:string|null };
type Cat = { id:number; parent:number };
async function branchIds(id:number, cats:Cat[]): Promise<number[]> {
  const seen = new Set<number>();
  const queue=[id];
  while(queue.length){
    const cur=queue.pop()!;
    try{ const r=await fetch(`/data/hadiths/${cur}.json`); if(r.ok){ const d=await r.json(); for(const x of d.ids??[]) seen.add(x);} }catch{}
    for(const c of cats) if(c.parent===cur) queue.push(c.id);
  }
  return [...seen].sort((a,b)=>a-b);
}
function Inner({ categoryId, ar }: { categoryId:number; ar:boolean }) {
  const pageParam = useSearchParams().get('page');
  const [state,setState]=useState<{rows:Hadith[];total:number;current:number;pages:number;from:number}|null>(null);
  useEffect(()=>{ let alive=true;
    (async()=>{
      const idx=await fetch('/data/hadiths/index.json').then(r=>r.json());
      const ids=await branchIds(categoryId, idx.categories);
      const pages=Math.max(1,Math.ceil(ids.length/PAGE_SIZE));
      const current=Math.min(pages,Math.max(1,Number.parseInt(pageParam??'1',10)||1));
      const from=(current-1)*PAGE_SIZE;
      const slice=ids.slice(from,from+PAGE_SIZE);
      const shardNums=[...new Set(slice.map(id=>id%idx.shards))];
      const maps=new Map<number,Hadith>();
      await Promise.all(shardNums.map(async n=>{ const rows=await fetch(`/data/hadiths/store/${n}.json`).then(r=>r.json()) as Hadith[]; for(const row of rows) maps.set(row.id,row); }));
      if(alive) setState({rows:slice.map(id=>maps.get(id)).filter(Boolean) as Hadith[], total:ids.length, current, pages, from});
    })().catch(()=>{ if(alive) setState({rows:[],total:0,current:1,pages:1,from:0}); });
    return ()=>{alive=false};
  },[categoryId,pageParam]);
  if(!state) return <p className="text-sm text-muted-foreground">{ar?'جاري التحميل…':'Loading…'}</p>;
  if(state.total===0) return null;
  const {rows,total,current,pages,from}=state;
  return (<>
    <ul className="flex flex-col gap-3" data-hadith-list>
      {rows.map((hadith)=>(<li key={hadith.id} data-hadith className="rounded-2xl border border-border bg-card p-4 shadow-card">
        {hadith.title ? <h2 className="mb-2 text-sm font-semibold text-accent-ink">{hadith.title}</h2> : null}
        <p className="text-[16px] leading-9" dir="auto">{hadith.text}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-2 text-xs text-muted-foreground">
          {hadith.grade ? <span className="rounded-full bg-muted px-2 py-0.5">{hadith.grade}</span> : null}
          {hadith.attribution ? <span dir="auto">{hadith.attribution}</span> : null}
        </div>
        {hadith.reference ? <details className="mt-2 rounded-xl bg-muted/40 px-3 py-2"><summary className="cursor-pointer text-xs text-accent-ink">{ar?'التخريج والمراجع':'References'}</summary><p className="mt-2 text-[12px] leading-7 text-muted-foreground" dir="auto">{hadith.reference}</p></details> : null}
        {hadith.explanation ? <details className="mt-2 rounded-xl bg-muted/40 px-3 py-2 text-sm leading-8"><summary className="cursor-pointer text-xs text-accent-ink">{ar?'الشرح':'Explanation'}</summary><p className="mt-2" dir="auto">{hadith.explanation}</p></details> : null}
      </li>))}
    </ul>
    {pages>1 ? <nav className="flex items-center justify-between gap-3 text-xs" aria-label={ar?'التنقل بين الصفحات':'Pages'}>
      {current>1 ? <Link href={`/hadiths/${categoryId}?page=${current-1}`} className="rounded-full border border-border bg-card px-3 py-1.5">{ar?'السابق':'Previous'}</Link> : <span/>}
      <span className="numerals-ltr text-muted-foreground">{formatNumber(from+1)}–{formatNumber(from+rows.length)} / {formatNumber(total)}</span>
      {current<pages ? <Link href={`/hadiths/${categoryId}?page=${current+1}`} className="rounded-full border border-border bg-card px-3 py-1.5">{ar?'التالي':'Next'}</Link> : <span/>}
    </nav> : null}
  </>);
}
export function HadithListClient(props:{categoryId:number;ar:boolean}){
  return <Suspense fallback={null}><Inner {...props}/></Suspense>;
}
