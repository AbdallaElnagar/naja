#!/usr/bin/env node
/**
 * Writes public/sw.js from public/sw.template.js with the build id baked into the
 * cache names. A new deploy therefore installs into fresh caches, and activate
 * deletes the previous ones — an old page can never be served after an update.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const build =
  (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 12) ||
  process.env.NAJA_BUILD_ID ||
  Date.now().toString(36);

const template = readFileSync(path.join(root, 'public/sw.template.js'), 'utf8');
const out = template.replace(/__BUILD__/g, build);
writeFileSync(path.join(root, 'public/sw.js'), out);

// The library hash covers the text only: the Quran snapshot and the azkar
// snapshot. A deploy that changes the footer keeps the same hash, so phones
// keep the library they already stored.
const hash = createHash('sha256');
for (const file of ['data/generated/quran.snapshot.json', 'data/generated/azkar.snapshot.json']) {
  hash.update(readFileSync(path.join(root, file)));
}
const library = { hash: hash.digest('hex') };
writeFileSync(path.join(root, 'public/library-version.json'), JSON.stringify(library));
console.log(`sw.js written for build ${build}; library ${library.hash.slice(0, 12)}`);
