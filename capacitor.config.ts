import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.naja',
  appName: 'نَجا',
  // The app ships the live site; the native layer adds local prayer notifications
  // with the adhan sound and keeps the existing home-screen widget.
  webDir: 'public',
  server: {
    url: 'https://naja-ten.vercel.app/?v=2102',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
