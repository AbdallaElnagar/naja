import type { NextConfig } from 'next';

const isStatic = process.env.NAJA_STATIC === '1';
const nextConfig: NextConfig = {
  ...(isStatic ? { output: 'export' as const, trailingSlash: true, images: { unoptimized: true } } : {}),
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  // No framework badge floating over the mushaf: it is not part of the app.
  devIndicators: false,
  experimental: { typedRoutes: false, optimizePackageImports: ['lucide-react'] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=()' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https: wss:; font-src 'self' data:; frame-src https://www.youtube-nocookie.com https://www.youtube.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'" },
        ],
      },
      {
        // The app file must download, not open as a page in the in-app browser.
        source: '/download/:file*.apk',
        headers: [{ key: 'Content-Disposition', value: 'attachment' }],
      },
      {
        // This page prints the version and size of the file on the server. A
        // cached copy is a wrong answer the moment a new build lands.
        source: '/download',
        headers: [{ key: 'Cache-Control', value: 'no-store, must-revalidate' }],
      },
      {
        // A page is never cached: the app loads the site from the server, and a
        // stored copy of a page is how a fix that shipped hours ago never
        // reaches the phone. Assets keep their own caching.
        source: '/:path*',
        has: [{ type: 'header', key: 'accept', value: '.*text/html.*' }],
        headers: [{ key: 'Cache-Control', value: 'no-store, must-revalidate' }],
      },
    ];
  },
};

export default nextConfig;
