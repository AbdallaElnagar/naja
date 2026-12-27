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
  matcher: ['/quran/:path*', '/account/:path*', '/admin/:path*', '/auth/:path*'],
};
