import { NextResponse } from 'next/server';

/**
 * Small guards for the cookie-authenticated API routes.
 *
 * Origin check: a browser always sends Origin on POST/PUT, so a present Origin
 * that is neither this host nor the bundled native app is a cross-site request
 * riding the session cookie (CSRF) and is refused. An absent Origin means a
 * non-browser client, which cannot be tricked into sending the cookie, so it
 * is let through to the normal auth check.
 *
 * Rate limit: in-memory fixed window, per server instance. That is not a
 * distributed limit, but it caps the obvious abuse (test-push spam, device
 * churn) without another service; the durable caps live in the routes.
 */

// The bundled native app runs on these origins and calls the site APIs;
// mirrors the CORS allowlist in middleware.ts.
const NATIVE_ORIGINS = new Set(['https://localhost', 'capacitor://localhost', 'http://localhost']);

export function checkOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;
  if (NATIVE_ORIGINS.has(origin)) return null;

  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_origin' }, { status: 403 });
  }

  const host = request.headers.get('host') ?? '';
  const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  if (parsed.host !== host || (parsed.protocol !== 'https:' && !isLocalHost)) {
    return NextResponse.json({ ok: false, error: 'bad_origin' }, { status: 403 });
  }
  return null;
}

type Window = { count: number; resetAt: number };

const store = ((globalThis as { __najaRateLimits?: Map<string, Window> }).__najaRateLimits ??=
  new Map<string, Window>());

/** Returns a 429 response when `key` exceeds `limit` hits per `windowMs`, else null. */
export function rateLimit(key: string, limit: number, windowMs: number): NextResponse | null {
  const now = Date.now();

  if (store.size > 10_000) {
    for (const [k, w] of store) if (w.resetAt <= now) store.delete(k);
  }

  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  current.count += 1;
  if (current.count <= limit) return null;

  const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
  return NextResponse.json(
    { ok: false, error: 'rate_limited' },
    { status: 429, headers: { 'retry-after': String(retryAfter) } },
  );
}
