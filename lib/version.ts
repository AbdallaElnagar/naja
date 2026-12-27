import pkg from '../package.json';

/**
 * The version shown in the UI. package.json is the single source: bump it
 * there (with android/app/build.gradle versionName and the APK in
 * public/download, which scripts/check-download.mjs verifies) and every
 * screen follows. The web app and the Android build ship together.
 */
export const APP_VERSION: string = pkg.version;
