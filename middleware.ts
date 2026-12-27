import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PROTECTED_PREFIXES = ['/account', '/admin'];

/**
 * Two jobs:
 * 1. Only surahs 1..114 exist. The page itself is prerendered, so an unknown
 *    surah number would otherwise return the 404 UI with a 200 status.
 * 2. Keep the Supabase session fresh and gate the signed-in area. The session
 *    is verified with the auth server, not trusted from the cookie alone.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The bundled native app runs on https://localhost and calls the site APIs
  // for account sync only; everything else is local on the device.
  if (pathname.startsWith('/api/')) {
    const origin = request.headers.get('origin') ?? '';
    const allowed = ['https://localhost', 'capacitor://localhost', 'http://localhost'].includes(origin);
    if (request.method === 'OPTIONS') {
      return new NextResponse(null, { status: 204, headers: allowed ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      } : {} });
    }
    const res = NextResponse.next();
    if (allowed) {
      res.headers.set('Access-Control-Allow-Origin', origin);
      res.headers.set('Access-Control-Allow-Credentials', 'true');
      res.headers.set('Vary', 'Origin');
    }
    return res;
  }

  const surahMatch = pathname.match(/^\/quran\/([^/]+)\/?$/);
  if (surahMatch && surahMatch[1] !== 'search') {
    const raw = decodeURIComponent(surahMatch[1]);
    const id = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isInteger(id) || id < 1 || id > 114) {
      return NextResponse.rewrite(new URL('/not-found', request.url), { status: 404 });
    }
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isAuthPage = pathname === '/auth/sign-in' || pathname === '/auth/sign-up';
  if (!isProtected && !isAuthPage) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return isProtected ? NextResponse.redirect(new URL('/auth/sign-in?e=not_configured', request.url)) : NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const pending: { name: string; value: string; options?: Record<string, unknown> }[] = [];

  const supabase = createServerClient(url, key, {
    // Server-only auth: session cookie is httpOnly. Keep in sync with
    // lib/supabase-auth.ts (which middleware cannot import: next/headers).
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
          pending.push({ name, value, options: options as Record<string, unknown> });
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const carry = (target: NextResponse) => {
    for (const { name, value, options } of pending) {
      target.cookies.set(name, value, options as Parameters<typeof target.cookies.set>[2]);
    }
    return target;
  };

  if (isProtected && !user) {
    const target = new URL('/auth/sign-in', request.url);
    target.searchParams.set('next', pathname);
    return carry(NextResponse.redirect(target));
  }

  if (isAuthPage && user) {
    return carry(NextResponse.redirect(new URL('/account', request.url)));
  }

  return response;
}

export const config = {
  matcher: ['/quran/:path*', '/account/:path*', '/admin/:path*', '/auth/:path*', '/api/:path*'],
};
