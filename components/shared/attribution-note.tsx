import type { ContentSource } from '@/lib/quran';

/**
 * One component renders every source credit, driven by
 * content_sources.attribution_text, so the required licence notice cannot drift
 * from screen to screen (architecture section 1.3).
 *
 * The notice is Latin text inside an RTL page: dir="auto" keeps its sentence
 * order and trailing punctuation intact, and the meta line is a flex row so the
 * separators cannot be reordered by the bidi algorithm.
 */
export function AttributionNote({ source }: { source: ContentSource }) {
  return (
    <footer className="rounded-lg bg-muted/60 p-4 text-xs leading-6 text-muted-foreground">
      <p dir="auto">{source.attribution_text}</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
        <a
          href={source.attribution_url}
          className="text-accent-ink underline decoration-accent/60 underline-offset-4 hover:decoration-accent"
          target="_blank"
          rel="noreferrer noopener"
        >
          {source.attribution_url.replace(/^https?:\/\//, '')}
        </a>
        <span aria-hidden className="text-border">
          |
        </span>
        <span>
          النسخة: <span className="numerals-ltr">{source.version}</span>
        </span>
        <span aria-hidden className="text-border">
          |
        </span>
        <span className="numerals-ltr" title="SHA-256">
          SHA-256: {source.checksum_sha256.slice(0, 16)}…
        </span>
      </p>
    </footer>
  );
}
