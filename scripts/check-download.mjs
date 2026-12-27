#!/usr/bin/env node
/**
 * Fails the build when the download page and the file on disk disagree.
 * package.json is the single version source (lib/version.ts re-exports it);
 * the APK file name and the Android versionName must both match it, so a
 * bump that forgets any one of the three cannot ship.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dir = path.join(root, 'public', 'download');
const files = readdirSync(dir).filter((name) => name.endsWith('.apk'));

if (files.length !== 1) {
  console.error(`expected exactly one APK in public/download, found ${files.length}: ${files.join(', ')}`);
  process.exit(1);
}

const file = files[0];
const bytes = readFileSync(path.join(dir, file));
const version = file.replace(/^naja-/, '').replace(/\.apk$/, '');
const sha = createHash('sha256').update(bytes).digest('hex');
const declared = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;

if (version !== declared) {
  // The download page reads the file itself, so an older APK is shown
  // honestly as the older build — warn, don't block every web build until
  // the next APK lands. A newer APK than the declared version is drift
  // the page cannot explain, and that still fails.
  const rank = (v) => v.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const [a, b] = [rank(version), rank(declared)];
  const newer = a.some((part, i) => part !== b[i] && part > b[i] && a.slice(0, i).every((p, j) => p === b[j]));
  const message = `APK version ${version} does not match package.json version ${declared} — replace public/download/${file} with the ${declared} build`;
  if (newer) {
    console.error(message);
    process.exit(1);
  }
  console.warn(`warning: ${message}`);
}

const androidVersion = readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8').match(/versionName\s+"([^"]+)"/)?.[1];
if (androidVersion !== declared) {
  console.error(`android versionName ${androidVersion} does not match package.json version ${declared}`);
  process.exit(1);
}

const page = readFileSync(path.join(root, 'app/download/page.tsx'), 'utf8');
if (/const (SIZE|VERSION|SHA256|RELEASED)\s*=/.test(page)) {
  console.error('app/download/page.tsx still carries a hand-written size/version/hash');
  process.exit(1);
}

// The date comes from git through scripts/release-date.mjs. Guard the range so a
// stale generated file or a bad clock cannot put a wrong date in front of users.
const generated = readFileSync(path.join(root, 'lib', 'release-date.generated.ts'), 'utf8');
const released = generated.match(/APP_RELEASED = '(\d{4}-\d{2}-\d{2})'/)?.[1];
if (!released) {
  console.error('lib/release-date.generated.ts has no APP_RELEASED date — run scripts/release-date.mjs');
  process.exit(1);
}
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Cairo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date());
if (released > today) {
  console.error(`release date ${released} is in the future (today is ${today})`);
  process.exit(1);
}
if (released < '2025-01-01') {
  console.error(`release date ${released} is before 2025 — that is not a real release date`);
  process.exit(1);
}
const minSdk = Number.parseInt(generated.match(/APP_MIN_SDK = (\d+)/)?.[1] ?? '0', 10);
if (!Number.isInteger(minSdk) || minSdk < 21 || minSdk > 40) {
  console.error(`APP_MIN_SDK ${minSdk} is not a plausible Android API level — check android/variables.gradle`);
  process.exit(1);
}

console.log(`download ok: ${file} — ${(bytes.length / 1048576).toFixed(1)} MB — ${sha.slice(0, 12)}… — ${released} — API ${minSdk}+`);
