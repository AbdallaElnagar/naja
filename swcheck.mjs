import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 2 });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 3000));
await page.reload({ waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 3000));
const cacheInfo = await page.evaluate(async () => {
  const names = await caches.keys();
  const shell = names.find((n) => n.includes('-shell'));
  const keys = shell ? (await (await caches.open(shell)).keys()).map((r) => new URL(r.url).pathname) : [];
  return { names, shell, hasDownload: keys.includes('/download'), keyCount: keys.length };
});
const online = await page.goto('https://naja-ten.vercel.app/download', { waitUntil: 'networkidle2', timeout: 60000 });
await page.screenshot({ path: '/downloads/naja-apk/02-download-online.png', fullPage: true });
const onlineH1 = await page.evaluate(() => document.querySelector('h1')?.textContent);

await page.setOfflineMode(true);
let offline = { status: 'err', h1: null };
try {
  const r = await page.goto('https://naja-ten.vercel.app/download', { waitUntil: 'domcontentloaded', timeout: 30000 });
  offline = { status: r.status(), h1: await page.evaluate(() => document.querySelector('h1')?.textContent) };
} catch (e) { offline = { status: 'threw: ' + e.message.slice(0, 60), h1: null }; }
await page.screenshot({ path: '/downloads/naja-apk/03-download-offline.png', fullPage: true });
await page.setOfflineMode(false);
console.log(JSON.stringify({ cacheInfo, online: { status: online.status(), h1: onlineH1 }, offline }, null, 1));
await browser.close();
