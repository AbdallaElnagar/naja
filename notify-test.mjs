import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync } from 'node:fs';
const OUT = '/downloads/naja-notify2';
mkdirSync(OUT, { recursive: true });
const BASE = 'https://naja-ten.vercel.app';
const svc = readFileSync('/home/sandbox/.vault/supabase-naja-service-role-key-d748cd/password', 'utf8').trim();
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

const makeUser = async () => {
  const email = `naja-notify-${Date.now()}-${Math.floor(Math.random()*1000)}@naja.test`;
  const user = await fetch('https://tugpdatobgwvxodefzmm.supabase.co/auth/v1/admin/users', {
    method: 'POST', headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'NajaTest!2026xyz', email_confirm: true }),
  }).then((r) => r.json());
  return { email, id: user.id };
};

const signIn = async (page, email) => {
  await page.goto(`${BASE}/auth/sign-in`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.type('input[type=email]', email);
  await page.type('input[type=password]', 'NajaTest!2026xyz');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {}), page.click('form button[type=submit]')]);
};

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });

// A) denied path
{
  const { email, id } = await makeUser();
  const ctx = browser.defaultBrowserContext();
  await ctx.overridePermissions(BASE, []); // notifications not granted => denied
  const page = await browser.newPage();
  await page.setUserAgent(UA);
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await signIn(page, email);
  await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1200));
  console.log('A permission before:', await page.evaluate(() => Notification.permission));
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('شغّل الإشعارات'))?.click());
  await new Promise((r) => setTimeout(r, 2500));
  const a = await page.evaluate(() => ({ text: document.querySelector('main')?.innerText.replace(/\n+/g, ' | ').slice(0, 260), permission: Notification.permission }));
  console.log('A after click:', JSON.stringify(a));
  await page.screenshot({ path: `${OUT}/01-denied.png` });
  await fetch(`https://tugpdatobgwvxodefzmm.supabase.co/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: { apikey: svc, Authorization: `Bearer ${svc}` } });
}

// B) granted path
{
  const { email, id } = await makeUser();
  const ctx = browser.defaultBrowserContext();
  await ctx.overridePermissions(BASE, ['notifications']);
  const page = await browser.newPage();
  await page.setUserAgent(UA);
  await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await signIn(page, email);
  await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle0', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: `${OUT}/02-before.png` });
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('شغّل الإشعارات'))?.click());
  await new Promise((r) => setTimeout(r, 5000));
  const b = await page.evaluate(() => ({ text: document.querySelector('main')?.innerText.replace(/\n+/g, ' | ').slice(0, 240), permission: Notification.permission }));
  console.log('B after click:', JSON.stringify(b));
  await page.screenshot({ path: `${OUT}/03-enabled.png` });
  const sub = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    const s = await reg?.pushManager.getSubscription();
    return s ? new URL(s.endpoint).host : null;
  });
  console.log('B subscription host:', sub);
  const test = await page.evaluate(async () => {
    const res = await fetch('/api/push/test', { method: 'POST' });
    const body = await res.text();
    await new Promise((r) => setTimeout(r, 4000));
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    const list = await reg.getNotifications();
    return { status: res.status, body, shown: list.map((n) => n.title) };
  });
  console.log('B test push:', JSON.stringify(test));
  await page.screenshot({ path: `${OUT}/04-after-test.png` });
  await fetch(`https://tugpdatobgwvxodefzmm.supabase.co/auth/v1/admin/users/${id}`, { method: 'DELETE', headers: { apikey: svc, Authorization: `Bearer ${svc}` } });
}

await browser.close();
