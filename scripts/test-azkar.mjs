#!/usr/bin/env node
/** Daily azkar wird: per-item completion stored on the account, read back on a second device. */
import { mkdirSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const outDir = process.argv[3] ?? '/downloads/naja-azkar-wird';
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
const email = `naja.azkar.${stamp}@example.com`;
const password = 'Naja-Azkar-2026!';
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
  await page.type('input[name="display_name"]', `ورد ${stamp}`, { delay: 4 });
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
const readWird = (page) =>
  page.evaluate(() => ({
    badge: [...document.querySelectorAll('span')].map((s) => s.textContent.trim()).find((t) => t.includes('محفوظ')) ?? '',
    progress: document.querySelector('[role="progressbar"]')?.parentElement?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    percent: document.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow') ?? '',
    doneBadges: [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'تم').length,
  }));

const pageA = await device();
await signUp(pageA);
await pageA.goto(`${base}/azkar`, { waitUntil: 'networkidle0' });
await pageA.waitForSelector('[role="progressbar"]');
await pageA.waitForNetworkIdle({ idleTime: 600 }).catch(() => {});
const initial = await readWird(pageA);
results.push({ step: 'initial', ...initial });

// tap the first unfinished item until the wird records it
const tapped = await pageA.evaluate(async () => {
  const button = [...document.querySelectorAll('button[aria-label="اضغط للعدّ"]')][0];
  if (!button) return { found: false };
  for (let i = 0; i < 60; i += 1) {
    const current = [...document.querySelectorAll('button[aria-label="اضغط للعدّ"]')][0];
    if (!current) break;
    current.click();
    await new Promise((r) => setTimeout(r, 120));
  }
  return { found: true };
});
await pageA.waitForNetworkIdle({ idleTime: 800 }).catch(() => {});
const afterTap = await readWird(pageA);
await pageA.screenshot({ path: `${outDir}/01-wird-account.png`, fullPage: false });
results.push({ step: 'after-tap', tapped, ...afterTap });

await pageA.reload({ waitUntil: 'networkidle0' });
await pageA.waitForSelector('[role="progressbar"]');
await pageA.waitForNetworkIdle({ idleTime: 600 }).catch(() => {});
results.push({ step: 'after-reload', ...(await readWird(pageA)) });

const rows = await rest('azkar_progress?select=user_id,item_id,log_date');
results.push({ step: 'db-rows', rows });

const pageB = await device();
await signIn(pageB);
await pageB.goto(`${base}/azkar`, { waitUntil: 'networkidle0' });
await pageB.waitForSelector('[role="progressbar"]');
await pageB.waitForNetworkIdle({ idleTime: 600 }).catch(() => {});
results.push({ step: 'device-b', ...(await readWird(pageB)) });
await pageB.screenshot({ path: `${outDir}/02-wird-device-b.png`, fullPage: false });

const pageC = await device();
await pageC.goto(`${base}/azkar`, { waitUntil: 'networkidle0' });
await pageC.waitForSelector('[role="progressbar"]');
await pageC.waitForNetworkIdle({ idleTime: 600 }).catch(() => {});
results.push({ step: 'signed-out', ...(await readWird(pageC)) });
await pageC.screenshot({ path: `${outDir}/03-wird-signed-out.png`, fullPage: false });

await browser.close();
console.log(JSON.stringify({ base, outDir, email, results }, null, 2));
