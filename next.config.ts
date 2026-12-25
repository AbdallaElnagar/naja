import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // No framework badge floating over the mushaf: it is not part of the app.
  devIndicators: false,
  experimental: { typedRoutes: false },
  async headers() {
    return [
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
