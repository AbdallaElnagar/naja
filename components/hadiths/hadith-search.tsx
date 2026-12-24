'use client';

import * as React from 'react';
import { Loader2, Search } from 'lucide-react';
import { normalizeArabic } from '@/lib/arabic';

/**
 * Search over the hadith text, in the browser.
 *
 * The index is one static file the app loads when the reader first types, so the
 * search works offline once the library is stored and never calls the server.
 * Matching is Arabic-normalised through lib/arabic.ts — the same mapping the
 * Quran search uses — so «الايمان» finds «الإيمان» and diacritics are ignored.
 */
type Entry = { i: number; t: string; ti?: string; c: number[] };
type Row = Entry & { n: string };

const LIMIT = 30;
const MIN_LENGTH = 2;

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const words = text.split(/(\s+)/);
  return (
    <>
      {words.map((word, position) => {
        const hit = word.trim() && normalizeArabic(word).includes(term);
        return hit ? (
          <mark key={position} className="rounded bg-primary/25 text-foreground">
            {word}
          </mark>
        ) : (
          <React.Fragment key={position}>{word}</React.Fragment>
        );
      })}
    </>
  );
}

export function HadithSearch({
  labels,
}: {
  labels: { placeholder: string; empty: string; loading: string; hint: string; showing: string };
}) {
  const [query, setQuery] = React.useState('');
  const [rows, setRows] = React.useState<Row[] | null>(null);
  const [titles, setTitles] = React.useState<Record<number, string>>({});
  const started = React.useRef(false);
  const [failed, setFailed] = React.useState(false);

  const load = React.useCallback(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      try {
        const [search, index] = await Promise.all([
          fetch('/data/hadiths/search.json').then((response) => response.json() as Promise<Entry[]>),
          fetch('/data/hadiths/index.json').then((response) => response.json() as Promise<{ categories: { id: number; title: string }[] }>),
        ]);
        const map: Record<number, string> = {};
        for (const category of index.categories) map[category.id] = category.title;
        setTitles(map);
        setRows(search.map((entry) => ({ ...entry, n: normalizeArabic(entry.t) })));
      } catch {
        setFailed(true);
        started.current = false;
      }
    })();
  }, []);

  const term = normalizeArabic(query.trim());
  const results = React.useMemo(() => {
    if (!rows || term.length < MIN_LENGTH) return [];
    return rows.filter((row) => row.n.includes(term));
  }, [rows, term]);

  const shown = results.slice(0, LIMIT);

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={load}
          placeholder={labels.placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          aria-label={labels.placeholder}
        />
        {rows === null && query.trim().length >= MIN_LENGTH ? (
          <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
            <Loader2 className="size-3 animate-spin" aria-hidden />
            {labels.loading}
          </span>
        ) : null}
      </label>

      {term.length > 0 && term.length < MIN_LENGTH ? (
        <p className="text-xs text-muted-foreground">{labels.hint}</p>
      ) : null}

      {term.length >= MIN_LENGTH && rows && results.length === 0 ? (
        <p className="text-xs text-muted-foreground">{labels.empty}</p>
      ) : null}

      {shown.length > 0 ? (
        <>
          <p className="numerals-ltr text-[11px] text-muted-foreground">
            {labels.showing
              .replace('{shown}', new Intl.NumberFormat('en-US').format(shown.length))
              .replace('{total}', new Intl.NumberFormat('en-US').format(results.length))}
          </p>
          <ul className="flex flex-col gap-2">
            {shown.map((row) => {
              const category = row.c[0];
              return (
                <li key={row.i} className="rounded-2xl border border-border bg-card p-3">
                  <div className="flex flex-col gap-1">
                    {row.ti ? <span className="line-clamp-1 text-body font-medium text-accent-ink">{row.ti}</span> : null}
                    <p className="line-clamp-2 text-caption leading-7 text-muted-foreground" dir="auto">
                      <Highlight text={row.t} term={term} />
                    </p>
                    {category && titles[category] ? (
                      <a
                        href={`/hadiths/${category}`}
                        className="mt-1 inline-block w-fit rounded-full bg-muted px-2 py-0.5 text-eyebrow text-muted-foreground hover:text-foreground"
                      >
                        {titles[category]}
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {failed ? <p className="text-xs text-muted-foreground">{labels.empty}</p> : null}
    </div>
  );
}
