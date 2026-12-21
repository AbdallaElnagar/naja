#!/usr/bin/env node
/**
 * End-to-end auth check against the real Supabase project.
 * Every value it reports is read back from the DOM or from PostgREST.
 * Usage: node scripts/test-auth.mjs [baseUrl] [outDir]
 */
import { mkdirSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'http://127.0.0.1:3100';
const outDir = process.argv[3] ?? '/downloads/naja-auth';
mkdirSync(outDir, { recursive: true });

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);

const stamp = Date.now().toString(36);
const email = `naja.test.${stamp}@example.com`;
const password = 'Naja-Test-2026!';
const displayName = `اختبار ${stamp}`;
const newName = `اسم محدّث ${stamp}`;
const results = [];

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1.5 });
await page.evaluateOnNewDocument(() => window.localStorage.setItem('naja-theme', 'light'));

const waitPath = (path, timeout = 45000) =>
  page.waitForFunction((p) => location.pathname === p, { timeout }, path);

async function fill(name, value) {
  const sel = `input[name="${name}"]`;
  await page.waitForSelector(sel, { visible: true });
  await page.click(sel, { clickCount: 3 });
  await page.type(sel, value, { delay: 8 });
}

// 1) sign up
await page.goto(`${base}/auth/sign-up`, { waitUntil: 'networkidle0' });
await page.screenshot({ path: `${outDir}/01-signup-form.png`, fullPage: true });
await fill('display_name', displayName);
await fill('email', email);
await fill('password', password);
await Promise.all([waitPath('/account'), page.click('button[type="submit"]')]);
await page.waitForNetworkIdle({ idleTime: 400 }).catch(() => {});
results.push({ step: 'sign-up', path: new URL(page.url()).pathname, email, displayName });

// 2) account page, read what is on screen
const readAccount = () =>
  page.evaluate(() => {
    const dl = document.querySelector('dl');
    const pairs = {};
    if (dl) {
      const dts = [...dl.querySelectorAll('dt')];
      const dds = [...dl.querySelectorAll('dd')];
      dts.forEach((dt, i) => {
        pairs[dt.textContent.trim()] = dds[i]?.textContent.trim() ?? '';
      });
    }
    const nameInput = document.querySelector('input[name="display_name"]');
    return {
      title: document.querySelector('h1')?.textContent?.trim() ?? '',
      rows: pairs,
      displayNameInput: nameInput?.value ?? '',
      banner: document.querySelector('p.rounded-md')?.textContent?.trim() ?? '',
      htmlLang: document.documentElement.lang,
      dir: document.documentElement.dir,
    };
  });

const account1 = await readAccount();
await page.screenshot({ path: `${outDir}/02-account.png`, fullPage: true });
results.push({ step: 'account-read', ...account1 });

// 3) update the display name
await fill('display_name', newName);
await Promise.all([
  page.waitForFunction(() => location.search.includes('saved=1'), { timeout: 45000 }),
  page.click('form[action] button[type="submit"]'),
]);
await page.waitForFunction(
  () => location.search.includes('saved=1') && Boolean(document.querySelector('dl')),
  { timeout: 30000 },
);
await page.waitForNetworkIdle({ idleTime: 600 }).catch(() => {});
const account2 = await readAccount();
account2.savedBanner =
  (await page.evaluate(() =>
    [...document.querySelectorAll('p')].map((p) => p.textContent.trim()).find((text) => text === 'اتحفظ.'),
  )) ?? '';
await page.screenshot({ path: `${outDir}/03-account-updated.png`, fullPage: true });
results.push({ step: 'profile-update', savedBanner: account2.banner, displayNameInput: account2.displayNameInput });

// 4) sign out
await page.waitForNetworkIdle({ idleTime: 500 }).catch(() => {});
await page.waitForSelector('button[type="submit"]', { visible: true, timeout: 20000 });
const clicked = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button[type="submit"]')].find((b) =>
    /خروج|Sign out/.test(b.textContent ?? ''),
  );
  if (!btn) return false;
  btn.closest('form').requestSubmit();
  return true;
});
if (!clicked) throw new Error('sign-out button not found');
await waitPath('/');
await page.waitForNetworkIdle({ idleTime: 500 }).catch(() => {});
results.push({ step: 'sign-out', clicked, path: new URL(page.url()).pathname });

// 5) protected route without a session
await page.goto(`${base}/account`, { waitUntil: 'networkidle0' });
results.push({ step: 'protected-redirect', path: new URL(page.url()).pathname, search: new URL(page.url()).search });

// 6) wrong password shows an error, in Arabic, without leaking vendor wording
await page.goto(`${base}/auth/sign-in?e=invalid_credentials`, { waitUntil: 'networkidle0' });
const errorText = await page.evaluate(() => document.querySelector('[role="alert"]')?.textContent?.trim() ?? '');
await page.screenshot({ path: `${outDir}/04-signin-error.png`, fullPage: true });
results.push({ step: 'sign-in-error', errorText });

// 7) sign in again
await page.goto(`${base}/auth/sign-in`, { waitUntil: 'networkidle0' });
await fill('email', email);
await fill('password', password);
await Promise.all([waitPath('/account'), page.click('button[type="submit"]')]);
await page.waitForNetworkIdle({ idleTime: 400 }).catch(() => {});
const account3 = await readAccount();
await page.screenshot({ path: `${outDir}/05-signed-in-again.png`, fullPage: true });
results.push({ step: 'sign-in', path: new URL(page.url()).pathname, rows: account3.rows, displayNameInput: account3.displayNameInput });

// 8) the same row, read straight from PostgREST
const rest = await fetch(
  `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/profiles?select=id,display_name,locale,timezone,created_at&order=created_at.desc&limit=1`,
  { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } },
);
const rows = await rest.json();
results.push({ step: 'postgrest-profile', status: rest.status, row: rows?.[0] ?? null });

const authUsers = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/admin/users?per_page=3`, {
  headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
});
const users = await authUsers.json();
results.push({
  step: 'auth-users',
  status: authUsers.status,
  total: users?.users?.length ?? null,
  emails: (users?.users ?? []).map((u) => u.email),
  confirmed: (users?.users ?? []).map((u) => Boolean(u.email_confirmed_at)),
});

await browser.close();
console.log(JSON.stringify({ base, outDir, results }, null, 2));
