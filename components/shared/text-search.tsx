'use client';
import Link from 'next/link';

import * as React from 'react';
import { Loader2, Search } from 'lucide-react';
import { normalizeArabic } from '@/lib/arabic';

/**
 * Search over one static index file, in the browser.
 *
 * Nothing calls the server: the index is fetched once when the reader first
 * types, the service worker keeps it, and matching runs through
 * lib/arabic.ts — the same normalisation as the Quran search — so «الايمان»
 * finds «الإيمان» and diacritics never matter.
 */
type Entry = { i: number; t: string; ti?: string };
type Row = Entry & { n: string };

const LIMIT = 30;
const MIN_LENGTH = 2;

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  return (
    <>
      {text.split(/(\s+)/).map((word, position) =>
        word.trim() && normalizeArabic(word).includes(term) ? (
          <mark key={position} className="rounded bg-primary/25 text-foreground">
            {word}
          </mark>
        ) : (
          <React.Fragment key={position}>{word}</React.Fragment>
        ),
      )}
    </>
  );
}

export function TextSearch({
  indexUrl,
  hrefPrefix,
  labels,
}: {
  indexUrl: string;
  hrefPrefix: string;
  labels: { placeholder: string; empty: string; loading: string; hint: string; showing: string };
}) {
  const [query, setQuery] = React.useState('');
  const [rows, setRows] = React.useState<Row[] | null>(null);
  const started = React.useRef(false);

  const load = React.useCallback(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      try {
        const entries = (await fetch(indexUrl).then((response) => response.json())) as Entry[];
        setRows(entries.map((entry) => ({ ...entry, n: normalizeArabic(entry.t) })));
      } catch {
        started.current = false;
      }
    })();
  }, [indexUrl]);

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
          aria-label={labels.placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        {rows === null && query.trim().length >= MIN_LENGTH ? (
          <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            <Loader2 className="size-3 animate-spin" aria-hidden />
            {labels.loading}
          </span>
        ) : null}
      </label>

      {term.length > 0 && term.length < MIN_LENGTH ? <p className="text-xs text-muted-foreground">{labels.hint}</p> : null}
      {term.length >= MIN_LENGTH && rows && results.length === 0 ? (
        <p className="text-xs text-muted-foreground">{labels.empty}</p>
      ) : null}

      {shown.length > 0 ? (
        <>
          <p className="numerals-ltr text-xs text-muted-foreground">
            {labels.showing
              .replace('{shown}', new Intl.NumberFormat('en-US').format(shown.length))
              .replace('{total}', new Intl.NumberFormat('en-US').format(results.length))}
          </p>
          <ul className="flex flex-col gap-2">
            {shown.map((row) => (
              <li key={row.i} className="rounded-2xl border border-border bg-card p-3">
                <Link href={`${hrefPrefix}${row.i}`} className="group flex flex-col gap-1">
                  {row.ti ? <span className="text-body font-medium text-accent-ink group-hover:underline">{row.ti}</span> : null}
                  <span className="line-clamp-2 text-caption leading-7 text-muted-foreground" dir="auto">
                    <Highlight text={row.t} term={term} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
