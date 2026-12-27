import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.naja',
  appName: 'نَجا',
  // Bundled offline app: the whole UI and core data ship inside the APK
  // (static export in out/). Internet is only for audio, radio, YouTube
  // lessons and account sync.
  webDir: 'out',
  android: {
    allowMixedContent: false,
  },
};

export default config;
