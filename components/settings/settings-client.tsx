'use client';
import Link from 'next/link';

import * as React from 'react';
import {
  Bell, Check, ChevronLeft, Clock, FileText, Info, Lock, Mail, Palette, Share2, Smartphone, Star, Trash2, Type, User,
} from 'lucide-react';

type Labels = Record<string, string>;

const TEXT_STEPS = [90, 100, 110, 120, 130];

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
}

/** One row: icon, title, optional hint, and a control on the far side. */
function Row({
  icon, title, hint, children, onClick, tone,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  children?: React.ReactNode;
  onClick?: () => void;
  tone?: 'danger';
}) {
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-3">
        <span className={`grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 ${tone === 'danger' ? 'text-red-400' : 'text-accent-ink'}`}>
          {icon}
        </span>
        <span className="min-w-0">
          <span className={`block truncate text-sm font-medium ${tone === 'danger' ? 'text-red-400' : ''}`}>{title}</span>
          {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">{children}</span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
        {body}
      </button>
    );
  }
  return <div className="flex w-full items-center justify-between gap-3 px-4 py-3">{body}</div>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-xs font-medium text-muted-foreground">{title}</h2>
      <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card/60">{children}</div>
    </section>
  );
}

export function SettingsClient({ labels, version, notificationSummary }: { labels: Labels; version: string; notificationSummary: string }) {
  const [theme, setTheme] = React.useState<'light' | 'dark' | 'auto'>('dark');
  const [scale, setScale] = React.useState(100);
  const [confirming, setConfirming] = React.useState(0);
  const [cleared, setCleared] = React.useState(false);
  const [shared, setShared] = React.useState(false);

  React.useEffect(() => {
    const storedTheme = read('naja-theme');
    setTheme(storedTheme === 'light' || storedTheme === 'auto' ? storedTheme : 'dark');
    const stored = Number(read('naja-text-scale'));
    setScale(TEXT_STEPS.includes(stored) ? stored : 100);
  }, []);

  const applyTheme = (next: 'light' | 'dark' | 'auto') => {
    setTheme(next);
    write('naja-theme', next);
    const dark = next === 'auto' ? window.matchMedia('(prefers-color-scheme: dark)').matches : next === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    document.cookie = `naja-theme=${next}; path=/; max-age=31536000; samesite=lax`;
  };

  const applyScale = (next: number) => {
    setScale(next);
    write('naja-text-scale', String(next));
    document.documentElement.style.fontSize = next === 100 ? '' : `${next}%`;
  };

  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: labels.shareTitle, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
      setShared(true);
      window.setTimeout(() => setShared(false), 2000);
    } catch {
      /* the user dismissed the share sheet */
    }
  };

  const clearAll = async () => {
    if (confirming === 0) {
      setConfirming(1);
      return;
    }
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      /* ignore */
    }
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      /* ignore */
    }
    setConfirming(0);
    setCleared(true);
    window.setTimeout(() => window.location.reload(), 900);
  };

  return (
    <div className="flex flex-col gap-6">
      <Section title={labels.appearance}>
        <Row icon={<Palette className="size-4" />} title={labels.theme} hint={theme === 'dark' ? labels.dark : labels.light}>
          <div className="flex overflow-hidden rounded-xl border border-border">
            {(['auto', 'light', 'dark'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => applyTheme(option)}
                className={`px-2.5 py-1.5 text-xs ${theme === option ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'}`}
              >
                {option === 'auto' ? labels.auto : option === 'dark' ? labels.dark : labels.light}
              </button>
            ))}
          </div>
        </Row>

        <Row icon={<Type className="size-4" />} title={labels.textSize} hint={`${scale}%`}>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={labels.smaller}
              onClick={() => applyScale(TEXT_STEPS[Math.max(0, TEXT_STEPS.indexOf(scale) - 1)])}
              className="grid size-8 place-items-center rounded-lg border border-border text-sm"
            >
              −
            </button>
            <button
              type="button"
              aria-label={labels.bigger}
              onClick={() => applyScale(TEXT_STEPS[Math.min(TEXT_STEPS.length - 1, TEXT_STEPS.indexOf(scale) + 1)])}
              className="grid size-8 place-items-center rounded-lg border border-border text-sm"
            >
              +
            </button>
          </div>
        </Row>

        <Row icon={<Smartphone className="size-4" />} title={labels.latinNumbers} hint={labels.latinNumbersHint}>
          <span className="flex items-center gap-1.5 rounded-full bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground">
            <Check className="size-3.5 text-accent-ink" />
            {labels.alwaysOn}
          </span>
        </Row>
      </Section>

      <Section title={labels.notifications}>
        <Link href="/prayer-times" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 text-accent-ink">
              <Clock className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{labels.prayerTimes}</span>
              <span className="block truncate text-xs text-muted-foreground">{labels.prayerTimesHint}</span>
            </span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>
        <Link href="/notifications" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 text-accent-ink">
              <Bell className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{labels.notificationSettings}</span>
              <span className="block truncate text-xs text-muted-foreground">{notificationSummary}</span>
            </span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </Section>

      <Section title={labels.aboutApp}>
        <Link href="/about" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 text-accent-ink"><Info className="size-4" /></span>
            <span className="text-sm font-medium">{labels.appInfo}</span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>

        <Link href="/licenses" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 text-accent-ink"><FileText className="size-4" /></span>
            <span className="text-sm font-medium">{labels.sources}</span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>

        <Link href="/privacy" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 text-accent-ink"><Lock className="size-4" /></span>
            <span className="text-sm font-medium">{labels.privacy}</span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>

        <Row icon={<Star className="size-4" />} title={labels.rate} hint={labels.rateHint}>
          <span className="text-xs text-muted-foreground">{labels.soon}</span>
        </Row>

        <a href="mailto:abdalla.elnagar.dev@gmail.com" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 text-accent-ink"><Mail className="size-4" /></span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{labels.contact}</span>
              <span className="block truncate text-xs text-muted-foreground">abdalla.elnagar.dev@gmail.com</span>
            </span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </a>

        <Row icon={<User className="size-4" />} title={labels.developer} hint={labels.developerHint}>
          <Link href="/about#developer" className="text-xs text-accent-ink underline underline-offset-4">{labels.open}</Link>
        </Row>

        <Row icon={<Share2 className="size-4" />} title={labels.share} onClick={share}>
          <span className="text-xs text-muted-foreground">{shared ? labels.copied : ''}</span>
          <ChevronLeft className="size-4 text-muted-foreground" />
        </Row>

        <Link href="/delete-account" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start">
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-muted/60 text-red-400">
              <Trash2 className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-red-400">{labels.deleteAccount}</span>
              <span className="block truncate text-xs text-muted-foreground">{labels.deleteAccountHint}</span>
            </span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>

        <Row
          icon={<Trash2 className="size-4" />}
          title={confirming === 1 ? labels.clearConfirm : labels.clearAll}
          hint={confirming === 1 ? labels.clearConfirmHint : labels.clearAllHint}
          onClick={clearAll}
          tone="danger"
        >
          {cleared ? <Check className="size-4 text-accent-ink" /> : null}
        </Row>
      </Section>

      <footer className="flex items-center justify-center gap-2 pb-2 text-center text-xs text-muted-foreground">
        <span>نَجا</span>
        <span aria-hidden>·</span>
        <span className="numerals-ltr">© {new Date().getFullYear()}</span>
        <span aria-hidden>·</span>
        <span className="numerals-ltr rounded-full border border-border px-2.5 py-0.5">{version}</span>
      </footer>
    </div>
  );
}
