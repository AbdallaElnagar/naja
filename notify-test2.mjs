import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const BASE = 'https://naja-ten.vercel.app';
const svc = readFileSync('/home/sandbox/.vault/supabase-naja-service-role-key-d748cd/password', 'utf8').trim();
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';
const email = `naja-nt-${Date.now()}@naja.test`;
const user = await fetch('https://tugpdatobgwvxodefzmm.supabase.co/auth/v1/admin/users', {
  method: 'POST', headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'NajaTest!2026xyz', email_confirm: true }),
}).then((r) => r.json());
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const ctx = await b.createBrowserContext();
await ctx.overridePermissions(BASE, ['notifications']);
const page = await ctx.newPage();
const logs = [];
page.on('console', (m) => logs.push(m.text()));
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await page.setUserAgent(UA);
await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/auth/sign-in`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.type('input[type=email]', email);
await page.type('input[type=password]', 'NajaTest!2026xyz');
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {}), page.click('form button[type=submit]')]);
await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 1200));
await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('شغّل الإشعارات'))?.click());
await new Promise((r) => setTimeout(r, 5000));
console.log('details:', await page.evaluate(() => document.querySelector('details p')?.textContent));
console.log('console:', JSON.stringify(logs.slice(-6)));
console.log('sw:', await page.evaluate(async () => {
  const regs = await navigator.serviceWorker.getRegistrations();
  return regs.map((r) => ({ scope: r.scope, active: Boolean(r.active), installing: Boolean(r.installing), waiting: Boolean(r.waiting) }));
}));
await b.close();
await fetch(`https://tugpdatobgwvxodefzmm.supabase.co/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: { apikey: svc, Authorization: `Bearer ${svc}` } });
