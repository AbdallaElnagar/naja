#!/usr/bin/env node
/** Quran search, end to end, on a deployed URL. Values are read from the DOM. */
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const outDir = process.argv[3] ?? '/downloads/naja-search';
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

// 1) search from the surah index
await page.goto(`${base}/quran`, { waitUntil: 'networkidle0' });
await page.waitForSelector('input[name="q"]');
await page.type('input[name="q"]', 'الرحمن', { delay: 40 });
await Promise.all([
  page.waitForFunction(() => location.pathname === '/quran/search', { timeout: 30000 }),
  page.click('form[role="search"] button[type="submit"]'),
]);
await page.waitForNetworkIdle({ idleTime: 500 }).catch(() => {});
const first = await page.evaluate(() => ({
  path: location.pathname,
  query: new URLSearchParams(location.search).get('q'),
  count: document.querySelector('.numerals-ltr')?.textContent?.trim() ?? '',
  firstCard: document.querySelector('li')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 120) ?? '',
  results: document.querySelectorAll('li').length,
}));
await page.screenshot({ path: `${outDir}/01-search-results.png`, fullPage: false });
results.push({ step: 'search-from-index', ...first });

// 2) open the first result in the reader
const href = await page.evaluate(() => {
  const link = [...document.querySelectorAll('a')].find((a) => (a.getAttribute('href') ?? '').startsWith('/quran/') && a.getAttribute('href').includes('#ayah-'));
  return link?.getAttribute('href') ?? null;
});
results.push({ step: 'first-result-href', href });
if (!href) {
  await page.screenshot({ path: `${outDir}/debug-no-link.png`, fullPage: true });
  await browser.close();
  console.log(JSON.stringify({ base, outDir, results }, null, 2));
  process.exit(0);
}
await page.goto(`${base}${href}`, { waitUntil: 'networkidle0' });
const reader = await page.evaluate(() => {
  const hash = location.hash;
  const target = hash ? document.querySelector(hash) : null;
  return { path: location.pathname, hash, found: Boolean(target), text: target?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 90) ?? '' };
});
await page.screenshot({ path: `${outDir}/02-reader-from-result.png` });
results.push({ step: 'open-result', href, ...reader });

// 3) a term with no matches, and a too-short term
await page.goto(`${base}/quran/search?q=${encodeURIComponent('زنبلفق')}`, { waitUntil: 'networkidle0' });
results.push({ step: 'no-results', empty: await page.evaluate(() => document.body.textContent.includes('مفيش آية')) });
await page.screenshot({ path: `${outDir}/03-no-results.png` });

await page.goto(`${base}/quran/search?q=${encodeURIComponent('ا')}`, { waitUntil: 'networkidle0' });
results.push({ step: 'too-short', message: await page.evaluate(() => document.body.textContent.includes('حرفين على الأقل')) });

// 4) an exact-match term, read from the DOM
await page.goto(`${base}/quran/search?q=${encodeURIComponent('الصبر')}`, { waitUntil: 'networkidle0' });
results.push({
  step: 'exact-term',
  count: await page.evaluate(() => document.querySelector('.numerals-ltr')?.textContent?.trim() ?? ''),
  rows: await page.evaluate(() => document.querySelectorAll('li').length),
});
await page.screenshot({ path: `${outDir}/04-exact-term.png`, fullPage: false });

await browser.close();
console.log(JSON.stringify({ base, outDir, results }, null, 2));
