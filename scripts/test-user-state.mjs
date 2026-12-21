#!/usr/bin/env node
/**
 * End-to-end check for account-linked bookmarks and reading position,
 * on a deployed URL, with two independent browser contexts ("two devices").
 * Every reported value is read from the DOM or from PostgREST.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const outDir = process.argv[3] ?? '/downloads/naja-state';
mkdirSync(outDir, { recursive: true });

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);

const stamp = Date.now().toString(36);
const email = `naja.state.${stamp}@example.com`;
const password = 'Naja-State-2026!';
const name = `حفظ ${stamp}`;
const results = [];

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function newDevice() {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1.5 });
  await page.evaluateOnNewDocument(() => window.localStorage.setItem('naja-theme', 'light'));
  return { context, page };
}

async function signUp(page) {
  await page.goto(`${base}/auth/sign-up`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('input[name="display_name"]');
  await page.type('input[name="display_name"]', name, { delay: 5 });
  await page.type('input[name="email"]', email, { delay: 5 });
  await page.type('input[name="password"]', password, { delay: 5 });
  await Promise.all([
    page.waitForFunction(() => location.pathname === '/account', { timeout: 45000 }),
    page.click('button[type="submit"]'),
  ]);
}

async function signIn(page) {
  await page.goto(`${base}/auth/sign-in`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('input[name="email"]');
  await page.type('input[name="email"]', email, { delay: 5 });
  await page.type('input[name="password"]', password, { delay: 5 });
  await Promise.all([
    page.waitForFunction(() => location.pathname === '/account', { timeout: 45000 }),
    page.click('button[type="submit"]'),
  ]);
}

const deviceA = await newDevice();
await signUp(deviceA.page);

await deviceA.page.goto(`${base}/quran/2`, { waitUntil: 'networkidle0' });
await deviceA.page.waitForFunction(() => document.querySelectorAll('[data-ayah]').length > 0, { timeout: 30000 });
await deviceA.page.waitForNetworkIdle({ idleTime: 600 }).catch(() => {});

await deviceA.page.evaluate(() => {
  document.querySelector('[data-ayah="10"]')?.scrollIntoView({ block: 'start' });
});
await new Promise((r) => setTimeout(r, 1500));

const bookmarkState = await deviceA.page.evaluate(async () => {
  const button = document.querySelector('button[aria-label="احفظ الآية"]');
  if (!button) return { found: false };
  const before = button.getAttribute('aria-pressed');
  button.click();
  await new Promise((r) => setTimeout(r, 1500));
  const after = button.getAttribute('aria-pressed');
  const ayah = button.closest('[data-ayah]');
  return { found: true, before, after, ayahId: ayah?.getAttribute('data-ayah-id'), ayahNumber: ayah?.getAttribute('data-ayah') };
});
results.push({ step: 'bookmark-click', ...bookmarkState });
await deviceA.page.screenshot({ path: `${outDir}/01-reader-bookmarked.png` });

await deviceA.page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
await new Promise((r) => setTimeout(r, 1200));

await deviceA.page.goto(`${base}/bookmarks`, { waitUntil: 'networkidle0' });
const bookmarksPage = await deviceA.page.evaluate(() => ({
  heading: document.querySelector('h1')?.textContent?.trim() ?? '',
  count: document.querySelector('.numerals-ltr')?.textContent?.trim() ?? '',
  items: [...document.querySelectorAll('li a')].map((a) => a.textContent.replace(/\s+/g, ' ').trim()),
}));
await deviceA.page.screenshot({ path: `${outDir}/02-bookmarks-page.png`, fullPage: true });
results.push({ step: 'bookmarks-page', ...bookmarksPage });

const serverState = await deviceA.page.evaluate(async () => {
  const response = await fetch('/api/me/state', { cache: 'no-store' });
  return { status: response.status, body: await response.json() };
});
results.push({ step: 'api-state', ...serverState });

const deviceB = await newDevice();
await signIn(deviceB.page);

await deviceB.page.goto(`${base}/bookmarks`, { waitUntil: 'networkidle0' });
const bookmarksOnB = await deviceB.page.evaluate(() => ({
  count: document.querySelector('.numerals-ltr')?.textContent?.trim() ?? '',
  items: [...document.querySelectorAll('li a')].map((a) => a.textContent.replace(/\s+/g, ' ').trim()),
}));
await deviceB.page.screenshot({ path: `${outDir}/03-bookmarks-device-b.png`, fullPage: true });
results.push({ step: 'bookmarks-device-b', ...bookmarksOnB });

await deviceB.page.goto(`${base}/`, { waitUntil: 'networkidle0' });
await deviceB.page.waitForNetworkIdle({ idleTime: 600 }).catch(() => {});
const continueOnB = await deviceB.page.evaluate(() => {
  const link = [...document.querySelectorAll('a')].find((a) => a.getAttribute('href')?.includes('#ayah-'));
  return { href: link?.getAttribute('href') ?? null, text: link?.textContent?.replace(/\s+/g, ' ').trim() ?? null };
});
await deviceB.page.screenshot({ path: `${outDir}/04-home-continue-device-b.png` });
results.push({ step: 'continue-reading-device-b', ...continueOnB });

const deviceC = await newDevice();
await deviceC.page.goto(`${base}/bookmarks`, { waitUntil: 'networkidle0' });
results.push({ step: 'bookmarks-signed-out', path: new URL(deviceC.page.url()).pathname, search: new URL(deviceC.page.url()).search });

const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
const profiles = await (await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/profiles?select=id,display_name`, { headers })).json();
const bm = await (await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/bookmarks?select=entity_type,entity_id,kind,user_id`, { headers })).json();
const progress = await (await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/reading_progress?select=user_id,last_surah_id,last_ayah_id`, { headers })).json();
results.push({ step: 'db-rows', profiles: profiles?.length, bookmarks: bm, reading_progress: progress });

await browser.close();
console.log(JSON.stringify({ base, outDir, email, results }, null, 2));
