'use client';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { normalizeArabic } from '@/lib/arabic';
import { formatNumber } from '@/lib/numbers';
type Row={ayahId:number;surahId:number;surahName:string;ayahNumber:number;page:number;textUthmani:string;simple:string};
const MIN=2, LIMIT=50;
function Inner({labels}:{labels:Record<string,string>}){
  const q=useSearchParams().get('q')??'';
  const term=q.trim();
  const [result,setResult]=useState<{total:number;hits:Row[]}|null>(null);
  useEffect(()=>{ if(term.length<MIN){setResult(null);return;} let alive=true;
    fetch('/data/quran-search.json').then(r=>r.json()).then((rows:Row[])=>{
      const needle=normalizeArabic(term);
      const hits=rows.filter(r=>normalizeArabic(r.simple).includes(needle));
      if(alive) setResult({total:hits.length,hits:hits.slice(0,LIMIT)});
    }).catch(()=>alive&&setResult({total:0,hits:[]}));
    return ()=>{alive=false};
  },[term]);
  const tooShort=term.length>0&&term.length<MIN;
  return (<>
    <form action="/quran/search" method="get" className="flex flex-wrap items-end gap-2" role="search">
      <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm"><span className="sr-only">{labels.title}</span>
      <input type="search" name="q" defaultValue={term} placeholder={labels.placeholder} autoComplete="off" className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"/></label>
      <Button type="submit" size="lg"><Search className="size-4" aria-hidden/>{labels.submit}</Button>
    </form>
    {tooShort && <p className="rounded-xl border border-border bg-muted px-3 py-2 text-sm">{labels.tooShort}</p>}
    {term.length>=MIN && result && (<>
      <div className="flex flex-wrap items-center gap-2"><Badge variant="muted"><span className="numerals-ltr">{formatNumber(result.total)}</span> {labels.results}</Badge>
      <span className="text-xs text-muted-foreground">«<span className="font-medium text-foreground">{term}</span>»</span>
      {result.total>result.hits.length ? <span className="text-xs text-muted-foreground">{labels.showing} <span className="numerals-ltr">{formatNumber(result.hits.length)}</span></span>:null}</div>
      {result.hits.length===0 && <Card><CardContent className="pt-6 text-sm text-muted-foreground">{labels.empty}</CardContent></Card>}
      {result.hits.length>0 && <ul className="flex flex-col gap-3">{result.hits.map(hit=>(
        <li key={hit.ayahId}><Card><CardContent className="flex flex-col gap-3 py-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Badge variant="muted">{labels.surahOf} {hit.surahName}</Badge><span>{labels.ayahs} <span className="numerals-ltr">{formatNumber(hit.ayahNumber)}</span></span></div>
          <p className="quran-text !text-[22px] !leading-[42px]">{hit.textUthmani}</p>
          <Link href={`/quran/page/${hit.page}#ayah-${hit.ayahNumber}`} className="self-start text-sm text-accent-ink underline decoration-accent/50 underline-offset-4">{labels.open}</Link>
        </CardContent></Card></li>))}</ul>}
    </>)}
  </>);
}
export function QuranSearchClient(props:{labels:Record<string,string>}){
  return <Suspense fallback={null}><Inner {...props}/></Suspense>;
}
