import { DEFAULT_RECITER, RECITERS, audioUrl } from '@/lib/quran-audio';

export const dynamic = 'force-dynamic';

/**
 * Recitation files are served through us: the CDN sends no CORS header, so the
 * browser could play them but never store them. Proxied here they become
 * same-origin, which is what lets the service worker keep a surah for offline.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ reciter: string; surah: string; ayah: string }> }) {
  const { reciter, surah, ayah } = await params;
  const voice = RECITERS.find((item) => item.id === reciter) ?? DEFAULT_RECITER;
  const surahId = Number(surah);
  const ayahNumber = Number(ayah);
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114 || !Number.isInteger(ayahNumber) || ayahNumber < 1) {
    return new Response('bad request', { status: 400 });
  }

  const upstream = await fetch(audioUrl(voice, surahId, ayahNumber), { cache: 'no-store' });
  if (!upstream.ok || !upstream.body) return new Response('not found', { status: 404 });

  const headers = new Headers({
    'content-type': 'audio/mpeg',
    'cache-control': 'public, max-age=31536000, immutable',
  });
  const length = upstream.headers.get('content-length');
  if (length) headers.set('content-length', length);

  return new Response(upstream.body, { headers });
}
