import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/naja-profile', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 2500));
await page.reload({ waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2500));
const out = {};
for (const path of ['/bookmarks', '/account', '/download/']) {
  try {
    const r = await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    out[path] = { status: r.status(), url: page.url().replace('https://naja-ten.vercel.app', ''), h1: await page.evaluate(() => document.querySelector('h1')?.innerText?.slice(0, 30)) };
  } catch (e) { out[path] = { error: String(e).slice(0, 60) }; }
}
console.log(JSON.stringify(out));
await browser.close();
