import { NextResponse, type NextRequest } from 'next/server';

/**
 * Only surahs 1..114 exist. The page itself is prerendered, so an unknown
 * surah number would otherwise return the 404 UI with a 200 status; this makes
 * the status honest for crawlers and clients.
 */
export function middleware(request: NextRequest) {
  const match = request.nextUrl.pathname.match(/^\/quran\/([^/]+)\/?$/);
  if (!match) return NextResponse.next();

  const raw = decodeURIComponent(match[1]);
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isInteger(id) || id < 1 || id > 114) {
    return NextResponse.rewrite(new URL('/not-found', request.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/quran/:path*'],
};
