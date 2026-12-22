import puppeteer from 'puppeteer-core';
const OUT = '/downloads/naja-offline';
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage();
await page.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/quran/1`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => { document.cookie = 'naja-locale=ar; path=/; max-age=31536000; samesite=lax'; });
await page.reload({ waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1500));
// download the surah
await page.evaluate(() => document.querySelector('button[aria-label="تحميل السورة للاستخدام أوفلاين"]')?.click());
let done = false;
for (let i = 0; i < 25; i += 1) {
  await new Promise((r) => setTimeout(r, 1000));
  done = await page.evaluate(() => Boolean(document.querySelector('button[aria-label="امسح التحميل"]')));
  if (done) break;
}
const stored = await page.evaluate(async () => {
  const cache = await caches.open('naja-media');
  const keys = await cache.keys();
  return { files: keys.length, sample: keys.slice(0, 2).map((k) => new URL(k.url).pathname) };
});
console.log('download done:', done, JSON.stringify(stored));
await page.screenshot({ path: `${OUT}/07-downloaded.png` });
// offline playback
const cdp = await page.target().createCDPSession();
await cdp.send('Network.enable');
await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
await new Promise((r) => setTimeout(r, 1500));
await page.evaluate(() => document.querySelector('button[aria-label="تشغيل التلاوة"]')?.click());
await new Promise((r) => setTimeout(r, 4000));
console.log('offline audio:', JSON.stringify(await page.evaluate(() => {
  const a = document.querySelector('audio');
  return a ? { src: a.currentSrc.replace(location.origin, ''), paused: a.paused, t: Number((a.currentTime || 0).toFixed(1)), ready: a.readyState, error: a.error?.code ?? null } : null;
})));
await page.screenshot({ path: `${OUT}/08-offline-audio.png` });
await b.close();
