import { MUJAWWAD_SURAH_RECITERS, surahAudioUrl } from '@/lib/quran-audio';

export const dynamic = 'force-dynamic';

/** Whole-surah mujawwad audio, proxied same-origin like the per-ayah files. */
export async function GET(_request: Request, { params }: { params: Promise<{ reciter: string; surah: string }> }) {
  const { reciter, surah } = await params;
  const voice = MUJAWWAD_SURAH_RECITERS.find((item) => item.id === reciter);
  const surahId = Number(surah);
  if (!voice || !Number.isInteger(surahId) || surahId < 1 || surahId > 114) {
    return new Response('bad request', { status: 400 });
  }
  const upstream = await fetch(surahAudioUrl(voice, surahId), { cache: 'no-store' });
  if (!upstream.ok || !upstream.body) return new Response('not found', { status: 404 });
  const headers = new Headers({
    'content-type': 'audio/mpeg',
    'cache-control': 'public, max-age=31536000, immutable',
  });
  const length = upstream.headers.get('content-length');
  if (length) headers.set('content-length', length);
  return new Response(upstream.body, { headers });
}
