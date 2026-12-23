#!/usr/bin/env node
/**
 * Fails the build when the download page and the file on disk disagree.
 * The page reads the file, so the only things that can drift are the file set
 * and the version recorded in lib/version.ts.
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
const declared = readFileSync(path.join(root, 'lib/version.ts'), 'utf8').match(/APP_VERSION = '([^']+)'/)?.[1];

if (version !== declared) {
  console.error(`APK version ${version} does not match APP_VERSION ${declared}`);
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
