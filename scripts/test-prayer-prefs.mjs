#!/usr/bin/env node
/** Prayer settings on the account: saved, then read back on a second device. */
import { mkdirSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const outDir = process.argv[3] ?? '/downloads/naja-prayer-prefs';
mkdirSync(outDir, { recursive: true });

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
const rest = (path) =>
  fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
  }).then((r) => r.json());

const stamp = Date.now().toString(36);
const email = `naja.prayer.${stamp}@example.com`;
const password = 'Naja-Prayer-2026!';
const results = [];

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function device() {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1.5 });
  await page.evaluateOnNewDocument(() => window.localStorage.setItem('naja-theme', 'light'));
  return page;
}
async function signUp(page) {
  await page.goto(`${base}/auth/sign-up`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('input[name="display_name"]');
  await page.type('input[name="display_name"]', `مواقيت ${stamp}`, { delay: 4 });
  await page.type('input[name="email"]', email, { delay: 4 });
  await page.type('input[name="password"]', password, { delay: 4 });
  await Promise.all([
    page.waitForFunction(() => location.pathname === '/account', { timeout: 45000 }),
    page.click('button[type="submit"]'),
  ]);
}
async function signIn(page) {
  await page.goto(`${base}/auth/sign-in`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('input[name="email"]');
  await page.type('input[name="email"]', email, { delay: 4 });
  await page.type('input[name="password"]', password, { delay: 4 });
  await Promise.all([
    page.waitForFunction(() => location.pathname === '/account', { timeout: 45000 }),
    page.click('button[type="submit"]'),
  ]);
}
const readPanel = (page) =>
  page.evaluate(() => {
    const selects = [...document.querySelectorAll('select')];
    return {
      badge: [...document.querySelectorAll('span')].map((s) => s.textContent.trim()).find((t) => t.includes('محفوظ')) ?? '',
      method: selects[0]?.value ?? '',
      madhab: selects[1]?.value ?? '',
      place: document.querySelector('span.font-medium')?.textContent?.trim() ?? '',
    };
  });

const pageA = await device();
await signUp(pageA);

await pageA.goto(`${base}/prayer-times`, { waitUntil: 'networkidle0' });
await pageA.waitForSelector('select');
const initial = await readPanel(pageA);
results.push({ step: 'initial', ...initial });

// change method + madhab
await pageA.select('select', 'UmmAlQura');
await pageA.evaluate(() => {
  const selects = [...document.querySelectorAll('select')];
  selects[1].value = 'hanafi';
  selects[1].dispatchEvent(new Event('change', { bubbles: true }));
});
// choose a city
await pageA.type('#city', 'Riyadh', { delay: 30 });
await pageA.waitForSelector('ul button', { timeout: 15000 });
await pageA.click('ul button');
await pageA.waitForNetworkIdle({ idleTime: 800 }).catch(() => {});
const afterEdit = await readPanel(pageA);
await pageA.screenshot({ path: `${outDir}/01-prayer-prefs-edited.png`, fullPage: false });
results.push({ step: 'after-edit', ...afterEdit });

await new Promise((r) => setTimeout(r, 1500));
const profiles = await rest('profiles?select=id&order=created_at.desc&limit=1');
const userId = profiles?.[0]?.id ?? null;
const rows = await rest(
  `prayer_preferences?select=asr_madhab,timezone,latitude,longitude,manual_city,use_device_location,prayer_calculation_methods(key)&user_id=eq.${userId}`,
);
results.push({ step: 'db-row', userId, row: rows?.[0] ?? null });

// second device: sign in, the settings must already be there
const pageB = await device();
await signIn(pageB);
await pageB.goto(`${base}/prayer-times`, { waitUntil: 'networkidle0' });
await pageB.waitForSelector('select');
const onB = await readPanel(pageB);
await pageB.screenshot({ path: `${outDir}/02-prayer-prefs-device-b.png`, fullPage: false });
results.push({ step: 'device-b', ...onB });

// signed out: local behaviour
const pageC = await device();
await pageC.goto(`${base}/prayer-times`, { waitUntil: 'networkidle0' });
await pageC.waitForSelector('select');
results.push({ step: 'signed-out', ...(await readPanel(pageC)) });
await pageC.screenshot({ path: `${outDir}/03-prayer-prefs-signed-out.png`, fullPage: false });

await browser.close();
console.log(JSON.stringify({ base, outDir, email, results }, null, 2));
