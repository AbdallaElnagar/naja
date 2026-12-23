import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: { typedRoutes: false },
  async headers() {
    return [
      {
        // The app file must download, not open as a page in the in-app browser.
        source: '/download/:file*.apk',
        headers: [{ key: 'Content-Disposition', value: 'attachment' }],
      },
    ];
  },
};

export default nextConfig;
