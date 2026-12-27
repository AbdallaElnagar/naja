'use client';
import * as React from 'react';
import { Search } from 'lucide-react';
import type { TajweedMatn } from '@/lib/tajweed-matns';
import { matnVerseCount } from '@/lib/tajweed-matns';

function normalize(text: string): string {
  return text
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

export function MatnReader({ matn }: { matn: TajweedMatn }) {
  const [query, setQuery] = React.useState('');
  const needle = normalize(query);
  let verseNumber = 0;
  const chapters = matn.chapters.map((chapter) => {
    const verses = chapter.verses.map((verse) => ({ verse, number: ++verseNumber }));
    return {
      title: chapter.title,
      verses: needle
        ? verses.filter(({ verse, number }) => normalize(verse).includes(needle) || String(number) === needle)
        : verses,
    };
  }).filter((chapter) => chapter.verses.length > 0);
  const shown = chapters.reduce((sum, chapter) => sum + chapter.verses.length, 0);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2.5">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ابحث في أبيات المتن أو برقم البيت…"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          type="search"
        />
      </label>
      <nav aria-label="أبواب المتن" className="flex flex-wrap gap-1.5">
        {matn.chapters.map((chapter, index) => (
          <a key={chapter.title} href={`#chapter-${index + 1}`} className="rounded-full border border-border bg-card px-2.5 py-1 text-caption text-accent-ink">
            {index + 1}. {chapter.title}
          </a>
        ))}
      </nav>
      <p className="numerals-ltr text-caption text-muted-foreground">
        {needle ? `${shown} بيتًا مطابقًا من ${matnVerseCount(matn)}` : `${matnVerseCount(matn)} بيتًا — يعمل من غير نت`}
      </p>
      {chapters.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-4 text-center text-sm text-muted-foreground">لا توجد أبيات مطابقة لبحثك.</p>
      ) : chapters.map((chapter) => {
        const chapterIndex = matn.chapters.findIndex((item) => item.title === chapter.title);
        return (
          <section key={chapter.title} id={`chapter-${chapterIndex + 1}`} className="scroll-mt-24 rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-3 text-center font-semibold text-accent-ink">{chapter.title}</h2>
            <ol className="flex flex-col gap-3">
              {chapter.verses.map(({ verse, number }) => {
                const [first, second] = verse.split(' * ');
                return (
                  <li key={number} className="flex items-start gap-2.5">
                    <span className="numerals-ltr mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-muted text-caption">{number}</span>
                    <p className="flex-1 text-center font-quran text-lg leading-[2.1]" dir="rtl">
                      <span className="block sm:inline">{first}</span>
                      {second ? <span className="block sm:inline"> ۞ {second}</span> : null}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
