import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';
const OUT = '/downloads/naja-notify';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
const email = readFileSync('/tmp/test-email.txt', 'utf8').trim();
const password = 'NajaTest!2026xyz';
const BASE = 'https://naja-ten.vercel.app';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await browser.defaultBrowserContext().overridePermissions(BASE, ['notifications']);

await page.goto(`${BASE}/auth/sign-in`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.type('input[type=email]', email);
await page.type('input[type=password]', password);
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {}), page.click('form button[type=submit]')]);
console.log('after sign-in url:', page.url());

await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: `${OUT}/01-before.png` });
console.log('before:', JSON.stringify(await page.evaluate(() => ({
  permission: Notification.permission,
  body: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 220),
}))));

const clicked = await page.evaluate(() => {
  const buttons = [...document.querySelectorAll('button')];
  const enable = buttons.find((b) => b.textContent.includes('شغّل الإشعارات'));
  if (!enable) return false;
  enable.click();
  return true;
});
console.log('enable clicked:', clicked);
await new Promise((r) => setTimeout(r, 5000));
await page.screenshot({ path: `${OUT}/02-after.png` });
console.log('after:', JSON.stringify(await page.evaluate(() => ({
  permission: Notification.permission,
  body: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 300),
}))));

const sub = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration('/sw.js');
  const s = await reg?.pushManager.getSubscription();
  return s ? { endpoint: new URL(s.endpoint).host } : null;
});
console.log('subscription:', JSON.stringify(sub));

const test = await page.evaluate(async () => {
  const buttons = [...document.querySelectorAll('button')];
  const send = buttons.find((b) => b.textContent.includes('جرّب إشعار'));
  if (!send) return { clicked: false };
  send.click();
  await new Promise((r) => setTimeout(r, 4000));
  const reg = await navigator.serviceWorker.getRegistration('/sw.js');
  const list = await reg.getNotifications();
  return { clicked: true, shown: list.map((n) => ({ title: n.title, body: n.body, url: n.data?.url })) };
});
console.log('test push:', JSON.stringify(test));
await page.screenshot({ path: `${OUT}/03-after-test.png` });
await browser.close();
