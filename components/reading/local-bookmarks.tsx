'use client';

import * as React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { readBookmarks, removeBookmark, renameBookmark, type Bookmark } from '@/lib/bookmarks';

const DATE = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

/** Every bookmark kept on this device: open it, rename it, delete it. */
export function LocalBookmarks({ labels }: { labels: { empty: string; open: string; rename: string; remove: string } }) {
  const [items, setItems] = React.useState<Bookmark[] | null>(null);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState('');

  const refresh = React.useCallback(() => setItems(readBookmarks()), []);
  React.useEffect(() => {
    refresh();
    window.addEventListener('naja-bookmarks', refresh);
    return () => window.removeEventListener('naja-bookmarks', refresh);
  }, [refresh]);

  const open = (bookmark: Bookmark) => {
    try {
      window.sessionStorage.setItem('naja-restore-ratio', String(bookmark.ratio));
    } catch {
      /* private mode */
    }
    window.location.href = bookmark.href;
  };

  if (items === null) return null;
  if (items.length === 0) return <p className="text-caption text-muted-foreground">{labels.empty}</p>;

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.id} className="rounded-2xl border border-border bg-card p-3">
          <div className="flex items-start justify-between gap-2">
            <button type="button" onClick={() => open(item)} className="min-w-0 flex-1 text-start">
              <span className="block text-body font-medium">{item.title}</span>
              <span className="mt-1 line-clamp-2 block text-caption leading-6 text-muted-foreground">{item.excerpt}</span>
              <span className="numerals-ltr mt-1 block text-eyebrow text-muted-foreground">{DATE.format(new Date(item.createdAt))}</span>
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={labels.rename}
                onClick={() => {
                  setEditing(item.id);
                  setDraft(item.title);
                }}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
              >
                <Pencil className="size-3.5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label={labels.remove}
                onClick={() => removeBookmark(item.id)}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </div>
          </div>

          {editing === item.id ? (
            <form
              className="mt-2 flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                renameBookmark(item.id, draft);
                setEditing(null);
              }}
            >
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-1 text-caption"
                aria-label={labels.rename}
              />
              <button type="submit" className="rounded-lg bg-primary px-2 py-1 text-caption text-primary-foreground">
                {labels.open}
              </button>
            </form>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
