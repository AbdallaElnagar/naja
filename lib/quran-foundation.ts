import 'server-only';
import type { MushafWord } from '@/components/quran/mushaf-lines';

/**
 * Official Quran Foundation Content API (the API behind quran.com).
 * Server-only: OAuth2 client-credentials, secret never reaches the client.
 * Set QF_CLIENT_ID / QF_CLIENT_SECRET (Developer Console, Backend app)
 * and optionally QF_ENV=prelive|production, QF_SCOPE.
 * Without credentials or on any failure returns null -> caller uses the
 * bundled offline mushaf line data (same Madinah 15-line layout).
 * Docs: https://api-docs.quran.foundation/docs/quickstart/manual-authentication/
 */
const ENV = {
  production: { auth: 'https://oauth2.quran.foundation', api: 'https://apis.quran.foundation' },
  prelive: { auth: 'https://prelive-oauth2.quran.foundation', api: 'https://apis-prelive.quran.foundation' },
} as const;

let cached: { token: string; expires: number } | null = null;

async function accessToken(): Promise<string | null> {
  const id = process.env.QF_CLIENT_ID;
  const secret = process.env.QF_CLIENT_SECRET;
  if (!id || !secret) return null;
  if (cached && cached.expires > Date.now() + 30_000) return cached.token;
  const env = ENV[process.env.QF_ENV === 'prelive' ? 'prelive' : 'production'];
  try {
    const res = await fetch(`${env.auth}/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        scope: process.env.QF_SCOPE ?? 'content.quran.read',
      }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return null;
    cached = { token: data.access_token, expires: Date.now() + (data.expires_in ?? 3600) * 1000 };
    return cached.token;
  } catch { return null; }
}

type QfWord = { char_type_name?: string; text_uthmani?: string; line_number?: number; verse_key?: string };
type QfVerse = { verse_key: string; words?: QfWord[] };

/** Madinah mushaf page lines from Quran Foundation, or null for offline fallback. */
export async function quranFoundationPageLines(page: number): Promise<MushafWord[][] | null> {
  const token = await accessToken();
  const id = process.env.QF_CLIENT_ID;
  if (!token || !id) return null;
  const env = ENV[process.env.QF_ENV === 'prelive' ? 'prelive' : 'production'];
  const url = `${env.api}/content/api/v4/verses/by_page/${page}`
    + '?words=true&word_fields=text_uthmani,line_number,verse_key&fields=text_uthmani&per_page=50';
  try {
    const res = await fetch(url, {
      headers: { 'x-auth-token': token, 'x-client-id': id },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { verses?: QfVerse[] };
    if (!data.verses?.length) return null;
    const byLine = new Map<number, MushafWord[]>();
    for (const verse of data.verses) {
      const [surah, ayah] = verse.verse_key.split(':').map(Number);
      for (const word of verse.words ?? []) {
        const line = word.line_number ?? 1;
        const list = byLine.get(line) ?? [];
        list.push([surah, ayah, word.char_type_name === 'end' ? '' : (word.text_uthmani ?? '')]);
        byLine.set(line, list);
      }
    }
    const lines = [...byLine.entries()].sort((a, b) => a[0] - b[0]).map(([, words]) => words);
    return lines.length ? lines : null;
  } catch { return null; }
}
