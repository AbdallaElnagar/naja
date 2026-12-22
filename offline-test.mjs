import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const OUT = '/downloads/naja-offline';
mkdirSync(OUT, { recursive: true });
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => { document.cookie = 'naja-locale=ar; path=/; max-age=31536000; samesite=lax'; });
await page.reload({ waitUntil: 'networkidle0' });

// wait for the service worker and the full precache
let ready = false;
for (let i = 0; i < 40; i += 1) {
  await new Promise((r) => setTimeout(r, 3000));
  ready = await page.evaluate(() => {
    try { return window.localStorage.getItem('naja-offline-ready:v2') === '1'; } catch { return false; }
  });
  if (ready) break;
}
console.log('precache ready:', ready);
const cachesInfo = await page.evaluate(async () => {
  const names = await caches.keys();
  const out = {};
  for (const name of names) out[name] = (await (await caches.open(name)).keys()).length;
  return out;
});
console.log('caches:', JSON.stringify(cachesInfo));

// airplane mode
const cdp = await page.target().createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
await new Promise((r) => setTimeout(r, 800));

const visit = async (path, label) => {
  try {
    const res = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1200));
    const info = await page.evaluate(() => ({
      title: document.title,
      text: (document.body.innerText || '').replace(/\n+/g, ' | ').slice(0, 120),
      offlineBanner: (document.body.innerText || '').includes('بدون إنترنت'),
    }));
    console.log(label, 'status', res?.status(), JSON.stringify(info));
    await page.screenshot({ path: `${OUT}/${label}.png` });
  } catch (error) {
    console.log(label, 'FAILED', String(error).slice(0, 120));
    await page.screenshot({ path: `${OUT}/${label}-fail.png` });
  }
};

await visit('/', '01-home-offline');
await visit('/quran/2', '02-surah-offline');
await visit('/quran/page/3', '03-page-offline');
await visit('/azkar', '04-azkar-offline');
await visit('/prayer-times', '05-prayer-offline');
await b.close();
