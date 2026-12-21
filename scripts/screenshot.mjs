#!/usr/bin/env node
/** Captures real screenshots of the running app. Usage: node scripts/screenshot.mjs [baseUrl] */
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const outDir = process.argv[3] ?? '/downloads/naja-phase1';
mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function shot(name, path, { width = 1280, height = 900, dark = false, fullPage = false } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1.5 });
  if (dark) {
    await page.evaluateOnNewDocument(() => window.localStorage.setItem('naja-theme', 'dark'));
  } else {
    await page.evaluateOnNewDocument(() => window.localStorage.setItem('naja-theme', 'light'));
  }
  const response = await page.goto(`${base}${path}`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage });
  const title = await page.title();
  console.log(`${name}.png  ${response?.status()}  ${path}  "${title}"  ${width}x${height}${dark ? ' dark' : ''}${fullPage ? ' full' : ''}`);
  await page.close();
}

await shot('01-quran-1-light', '/quran/1', { width: 1280, height: 1000 });
await shot('02-quran-2-dark', '/quran/2', { width: 1280, height: 1000, dark: true });
await shot('03-quran-index', '/quran', { width: 1280, height: 1000 });
await shot('04-quran-18-mobile', '/quran/18', { width: 390, height: 844 });
await shot('05-home', '/', { width: 1280, height: 900 });

await browser.close();
