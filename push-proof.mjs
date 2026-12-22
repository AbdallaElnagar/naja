import puppeteer from 'puppeteer-core';
import * as webpushNS from 'web-push';
const webpush = webpushNS.default ?? webpushNS;

const BASE = process.env.BASE || 'http://localhost:3100';
const keys = webpush.generateVAPIDKeys();
webpush.setVapidDetails('mailto:test@naja.app', keys.publicKey, keys.privateKey);

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
const origin = new URL(BASE).origin;
await browser.defaultBrowserContext().overridePermissions(origin, ['notifications']);

await page.goto(`${BASE}/offline`, { waitUntil: 'domcontentloaded', timeout: 120000 });
console.log('page loaded');

const subscription = await page.evaluate(async (publicKey) => {
  const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const t = (s + p).replace(/-/g, '+').replace(/_/g, '/'); const raw = atob(t); const out = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out; };
  const reg = await Promise.race([navigator.serviceWorker.register('/sw.js'), new Promise((_, rej) => setTimeout(() => rej(new Error('register timeout')), 20000))]);
  console.log('sw registered');
  await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('ready timeout')), 20000))]);
  console.log('sw ready');
  const sub = await Promise.race([reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) }), new Promise((_, rej) => setTimeout(() => rej(new Error('subscribe timeout')), 30000))]);
  return sub.toJSON();
}, keys.publicKey);

console.log('subscribed endpoint host:', new URL(subscription.endpoint).host);

const result = await webpush.sendNotification(
  { endpoint: subscription.endpoint, keys: subscription.keys },
  JSON.stringify({ title: 'نَجا', body: 'إشعار تجربة من الخادم', url: '/azkar/azkar-morning', tag: 'proof' }),
);
console.log('push service status:', result.statusCode);

await new Promise((r) => setTimeout(r, 2500));
const seen = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration('/sw.js');
  const list = await reg.getNotifications({ tag: 'proof' });
  return list.map((n) => ({ title: n.title, body: n.body, data: n.data }));
});
console.log('notifications seen by the page:', JSON.stringify(seen));
await browser.close();
