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

console.log(`download ok: ${file} — ${(bytes.length / 1048576).toFixed(1)} MB — ${sha.slice(0, 12)}…`);
