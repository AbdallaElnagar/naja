'use client';

import * as React from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiUrl } from '@/lib/api-url';

export type DeleteAccountLabels = {
  title: string;
  hint: string;
  warning: string;
  localNote: string;
  confirmLabel: string;
  confirmWord: string;
  confirmButton: string;
  cancel: string;
  deleting: string;
  error: string;
};

/**
 * Danger zone on /account. Deleting is never a single press: the first press
 * only opens the warning, and the destructive button stays disabled until the
 * user types the confirmation word. On success the server has already signed
 * the session out; we land on the public deletion page, which confirms it.
 */
export function DeleteAccount({ labels }: { labels: DeleteAccountLabels }) {
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const confirmed = typed.trim() === labels.confirmWord;

  async function submit() {
    if (!confirmed || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(apiUrl('/api/account/delete'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean } | null;
      if (!response.ok || !data?.ok) throw new Error('delete failed');
      window.location.assign('/delete-account?deleted=1');
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <section className="rounded-2xl border border-destructive/40 bg-destructive/5 p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-destructive">
        <Trash2 className="size-4" aria-hidden />
        {labels.title}
      </h2>
      <p className="mt-1 text-xs leading-6 text-muted-foreground">{labels.hint}</p>

      {!open ? (
        <Button
          type="button"
          variant="outline"
          className="mt-3 border-destructive/50 text-destructive hover:bg-destructive/10"
          onClick={() => setOpen(true)}
        >
          {labels.title}
        </Button>
      ) : (
        <div role="alertdialog" aria-label={labels.title} className="mt-3 flex flex-col gap-3">
          <p className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm leading-7">
            <AlertTriangle className="mt-1 size-4 shrink-0 text-destructive" aria-hidden />
            <span>{labels.warning}</span>
          </p>
          <p className="text-xs leading-6 text-muted-foreground">{labels.localNote}</p>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{labels.confirmLabel}</span>
            <input
              ref={inputRef}
              type="text"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </label>
          {failed && (
            <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              {labels.error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={!confirmed || busy}
              onClick={submit}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {busy ? labels.deleting : labels.confirmButton}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setTyped('');
                setFailed(false);
              }}
            >
              {labels.cancel}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
