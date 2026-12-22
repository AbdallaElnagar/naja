#!/usr/bin/env node
/**
 * Offline check with the network actually switched off (CDP offline mode, not
 * the devtools checkbox): the service worker must serve the Quran and azkar from
 * the device, and fall back to /offline for a page never visited.
 */
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const outDir = process.argv[3] ?? '/downloads/naja-offline';
mkdirSync(outDir, { recursive: true });
const results = [];

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1.5 });
await page.evaluateOnNewDocument(() => window.localStorage.setItem('naja-theme', 'light'));

await page.goto(`${base}/`, { waitUntil: 'networkidle0' });
const swReady = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return { supported: false };
  const registration = await navigator.serviceWorker.ready;
  return { supported: true, scope: registration.scope, active: Boolean(registration.active) };
});
results.push({ step: 'service-worker', ...swReady });

// ask the worker to store the mushaf and the azkar
await page.evaluate(() => {
  const worker = navigator.serviceWorker.controller ?? null;
  worker?.postMessage({ type: 'PRECACHE_QURAN' });
});
const precache = await page
  .waitForFunction(() => window.localStorage.getItem('naja-offline-ready') === '1', { timeout: 180000, polling: 1000 })
  .then(() => true)
  .catch(() => false);
results.push({ step: 'precache', finished: precache });

const cached = await page.evaluate(async () => {
  const names = await caches.keys();
  const pageCache = await caches.open(names.find((name) => name.includes('pages')) ?? names[0]);
  const keys = await pageCache.keys();
  return { caches: names, cachedPages: keys.length };
});
results.push({ step: 'cache-contents', ...cached });

// network off, for real
await page.setOfflineMode(true);
await new Promise((r) => setTimeout(r, 800));

await page.goto(`${base}/quran/2`, { waitUntil: 'domcontentloaded' }).catch((error) => results.push({ step: 'nav-error', error: String(error.message) }));
const surah = await page.evaluate(() => ({
  path: location.pathname,
  title: document.querySelector('h1')?.textContent?.trim() ?? '',
  ayahs: document.querySelectorAll('[data-ayah]').length,
  banner: [...document.querySelectorAll('[role="status"]')].map((n) => n.textContent.replace(/\s+/g, ' ').trim()).join(' | '),
}));
await page.screenshot({ path: `${outDir}/01-offline-quran.png`, fullPage: false });
results.push({ step: 'offline-quran', ...surah });

await page.goto(`${base}/azkar`, { waitUntil: 'domcontentloaded' }).catch(() => {});
const azkar = await page.evaluate(() => ({
  path: location.pathname,
  heading: document.querySelector('h1')?.textContent?.trim() ?? '',
  items: document.querySelectorAll('button[aria-label="اضغط للعدّ"]').length,
}));
await page.screenshot({ path: `${outDir}/02-offline-azkar.png`, fullPage: false });
results.push({ step: 'offline-azkar', ...azkar });

await page.goto(`${base}/licenses`, { waitUntil: 'domcontentloaded' }).catch(() => {});
const fallback = await page.evaluate(() => ({ path: location.pathname, heading: document.querySelector('h1')?.textContent?.trim() ?? '' }));
await page.screenshot({ path: `${outDir}/03-offline-fallback.png`, fullPage: false });
results.push({ step: 'offline-unvisited-page', ...fallback });

await page.setOfflineMode(false);
await browser.close();
console.log(JSON.stringify({ base, outDir, results }, null, 2));
