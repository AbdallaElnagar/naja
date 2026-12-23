import puppeteer from 'puppeteer-core';
const profile = '/tmp/naja-profile';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: profile,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
let bytes = 0; let count = 0;
page.on('response', async (r) => {
  try { const len = Number(r.headers()['content-length'] || 0); bytes += len; count += 1; } catch {}
});
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 90000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 4000));
// ask the app to store the library, then wait for the flag
await page.evaluate(() => { navigator.serviceWorker.controller?.postMessage({ type: 'PRECACHE_ALL' }); });
let ready = false;
for (let i = 0; i < 40; i += 1) {
  await new Promise((r) => setTimeout(r, 3000));
  ready = await page.evaluate(async () => {
    const names = await caches.keys();
    for (const n of names) {
      const c = await caches.open(n);
      if (await c.match('/__offline-ready')) return true;
    }
    return false;
  });
  if (ready) break;
}
const state = await page.evaluate(async () => ({ caches: await caches.keys() }));
console.log(JSON.stringify({ phase: process.env.PHASE, ready, ...state, bytes, count }));
await browser.close();
