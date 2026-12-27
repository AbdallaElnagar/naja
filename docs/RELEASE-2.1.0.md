# naja 2.1.0 — security audit & release checklist (2026-12-27)

## Fixed in this release
- Cron route: removed `x-vercel-cron` header trust (anyone could forge it);
  Bearer secret only, timing-safe compare. Migration 0021 moves the pg_cron
  secret from URL query to Authorization header and rotates it.
- Push subscribe: https + push-provider host allowlist, length caps,
  endpoint cannot be reassigned from another user (SSRF/hijack).
- Open redirect: backslash/encoded-slash bypass closed in auth actions+callback.
- Security headers: CSP, nosniff, Referrer-Policy, X-Frame-Options,
  Permissions-Policy.
- Profiles: migration 0021 trigger pins suspended_at/deletion_requested_at/id
  for non-service roles (self-unsuspend via PostgREST closed).
- Service worker: /account and /bookmarks removed from precache shell.
- Android: allowBackup=false, network security config (no cleartext, system CAs).
- Middleware matcher covers /admin; bookmarks intentionally public-local.
- CI workflow: permissions contents:read. Test toast/auto test notification removed.

## Blockers before public/store release (owner actions)
1. Supabase Auth: enable email confirmation (currently OFF) + redirect allowlist.
2. Run migration 0021 on production Supabase; verify RLS live with two users.
3. Release signing: create real keystore (not debug.p12), store in CI secrets,
   build signed AAB; debug APK is for testing only. assetlinks.json must match
   the release certificate for App Links.
4. Set CRON_SECRET in Vercel if using Vercel cron (pg_cron path works via 0021).
5. npm audit could not run in the build environment (registry 403) — run in CI.
6. Play policy: justify USE_EXACT_ALARM / battery-optimization exemption;
   data-safety form, privacy policy URL, screenshots, targetSdk 35 done.
7. Capacitor loads the live site (server.url): native plugins are exposed to
   the WebView origin — accepted risk while domain is controlled; bundling
   web assets is the long-term hardening.
