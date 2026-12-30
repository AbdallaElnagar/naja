import { SEERAH_EPISODES } from '@/lib/seerah-audio';

/**
 * Same-origin proxy for Seerah episode downloads on the web. The podcast
 * host (CloudFront) sends no CORS headers, so a direct browser fetch is
 * blocked even on a perfect connection. Only fixed episode indexes are
 * proxied — never an arbitrary URL.
 */
export async function GET(request: Request) {
  const index = Number(new URL(request.url).searchParams.get('i'));
  const episode = Number.isInteger(index) ? SEERAH_EPISODES[index] : undefined;
  if (!episode) return new Response('not found', { status: 404 });
  const upstream = await fetch(episode.url, { headers: { 'user-agent': 'naja-web' } });
  if (!upstream.ok || !upstream.body) return new Response('upstream failed', { status: 502 });
  return new Response(upstream.body, {
    headers: {
      'content-type': upstream.headers.get('content-type') ?? 'audio/mp4',
      'content-length': String(episode.bytes),
      'cache-control': 'public, max-age=86400',
    },
  });
}
