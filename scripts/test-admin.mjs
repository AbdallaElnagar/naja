#!/usr/bin/env node
/**
 * Admin panel check on a deployed URL:
 * a normal account is refused, a role-granted account gets the panel,
 * and publication changes go through the database review gate.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const outDir = process.argv[3] ?? '/downloads/naja-admin';
mkdirSync(outDir, { recursive: true });

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
const rest = (path, init = {}) =>
  fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init.headers ?? {}),
    },
  }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

const stamp = Date.now().toString(36);
const email = `naja.admin.${stamp}@example.com`;
const password = 'Naja-Admin-2026!';
const results = [];

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 1000, deviceScaleFactor: 1.5 });
await page.evaluateOnNewDocument(() => window.localStorage.setItem('naja-theme', 'light'));

await page.goto(`${base}/auth/sign-up`, { waitUntil: 'networkidle0' });
await page.waitForSelector('input[name="display_name"]');
await page.type('input[name="display_name"]', `إدارة ${stamp}`, { delay: 4 });
await page.type('input[name="email"]', email, { delay: 4 });
await page.type('input[name="password"]', password, { delay: 4 });
await Promise.all([
  page.waitForFunction(() => location.pathname === '/account', { timeout: 45000 }),
  page.click('button[type="submit"]'),
]);

// 1) a normal account is refused
await page.goto(`${base}/admin`, { waitUntil: 'networkidle0' });
const refused = await page.evaluate(() => ({
  path: location.pathname,
  search: location.search,
  message: [...document.querySelectorAll('[role="alert"]')].map((n) => n.textContent.trim()),
}));
await page.screenshot({ path: `${outDir}/01-admin-refused.png`, fullPage: true });
results.push({ step: 'normal-account-refused', ...refused });

// 2) grant the editor role in the database
const profiles = await rest(`profiles?select=id,display_name&order=created_at.desc&limit=1`);
const userId = profiles.body?.[0]?.id;
const grant = await rest('user_roles', {
  method: 'POST',
  body: JSON.stringify({ user_id: userId, role: 'editor' }),
});
results.push({ step: 'grant-role', status: grant.status, userId });

const before = await rest('azkar_items?select=id,text_ar,status&status=eq.published&order=updated_at.desc&limit=1');
const target = before.body?.[0];
const eventsBefore = await rest('content_review_events?select=id&action=eq.publisher_review');
results.push({ step: 'db-before', targetId: target?.id, publisherEvents: eventsBefore.body?.length ?? null });

// 3) the panel opens for a staff account
await page.goto(`${base}/admin`, { waitUntil: 'networkidle0' });
const dashboard = await page.evaluate(() => ({
  path: location.pathname,
  title: document.querySelector('h1')?.textContent?.trim() ?? '',
  roles: [...document.querySelectorAll('span')].map((n) => n.textContent.trim()).filter((t) => ['editor', 'owner', 'admin'].includes(t)),
  numbers: [...document.querySelectorAll('.numerals-ltr')].map((n) => n.textContent.trim()).slice(0, 6),
}));
await page.screenshot({ path: `${outDir}/02-admin-dashboard.png`, fullPage: true });
results.push({ step: 'staff-dashboard', ...dashboard });

// 4) unpublish the most recent item from the review page
await page.goto(`${base}/admin/review`, { waitUntil: 'networkidle0' });
const queueBefore = await page.evaluate(() => document.querySelectorAll('form').length);
const unpublishClicked = await page.evaluate((id) => {
  const form = [...document.querySelectorAll('form')].find((f) => f.querySelector('input[name="id"]')?.value === id);
  const button = form?.querySelector('button[type="submit"]');
  if (!button) return false;
  button.click();
  return true;
}, target.id);
await page.waitForFunction(() => location.search.includes('saved='), { timeout: 30000 }).catch(() => {});
await page.waitForNetworkIdle({ idleTime: 500 }).catch(() => {});
const afterUnpublish = await page.evaluate(() => ({
  path: location.pathname,
  search: location.search,
  banner: [...document.querySelectorAll('p')].map((p) => p.textContent.trim()).find((t) => t.includes('اتشال') || t.includes('اتنشر')) ?? '',
  queueForms: document.querySelectorAll('form').length,
}));
await page.screenshot({ path: `${outDir}/03-admin-unpublished.png`, fullPage: true });
results.push({ step: 'unpublish', unpublishClicked, queueBefore, ...afterUnpublish });

const draftRow = await rest(`azkar_items?select=id,status,text_ar&id=eq.${target.id}`);
results.push({ step: 'db-after-unpublish', status: draftRow.body?.[0]?.status, textUnchanged: draftRow.body?.[0]?.text_ar === target.text_ar });

// 5) publish it back through the gate
const publishClicked = await page.evaluate((id) => {
  const form = [...document.querySelectorAll('form')].find((f) => f.querySelector('input[name="id"]')?.value === id);
  const button = form?.querySelector('button[type="submit"]');
  if (!button) return false;
  button.click();
  return true;
}, target.id);
await page.waitForFunction(() => location.search.includes('saved=published'), { timeout: 30000 }).catch(() => {});
await page.waitForNetworkIdle({ idleTime: 500 }).catch(() => {});
const afterPublish = await page.evaluate(() => ({
  search: location.search,
  banner: [...document.querySelectorAll('p')].map((p) => p.textContent.trim()).find((t) => t.includes('اتنشر')) ?? '',
}));
await page.screenshot({ path: `${outDir}/04-admin-published.png`, fullPage: true });
results.push({ step: 'publish', publishClicked, ...afterPublish });

const finalRow = await rest(`azkar_items?select=id,status,text_ar&id=eq.${target.id}`);
const eventsAfter = await rest('content_review_events?select=id,action,note&action=eq.publisher_review&order=id.desc&limit=1');
const publishedCount = await rest('azkar_items?select=id&status=eq.published');
results.push({
  step: 'db-after-publish',
  status: finalRow.body?.[0]?.status,
  textUnchanged: finalRow.body?.[0]?.text_ar === target.text_ar,
  publisherEventsBefore: eventsBefore.body?.length ?? null,
  publisherEventsAfter: eventsAfter.body?.length ?? null,
  latestEvent: eventsAfter.body?.[0] ?? null,
  publishedAzkar: publishedCount.body?.length ?? null,
});

await browser.close();
console.log(JSON.stringify({ base, outDir, email, userId, results }, null, 2));
