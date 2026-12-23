import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/naja-profile', args: ['--no-sandbox'] });
let page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 4000));
await page.close();                 // let a waiting worker activate
await new Promise((r) => setTimeout(r, 2000));
page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 2000));
const swBuild = await page.evaluate(async () => { const t = await (await fetch('/sw.js', { cache: 'no-store' })).text(); return t.match(/naja-shell-[a-z0-9]+/)?.[0]; });
const out = { swBuild };
for (const path of ['/bookmarks', '/account']) {
  try {
    const r = await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    out[path] = { status: r.status(), url: page.url().replace('https://naja-ten.vercel.app', ''), h1: await page.evaluate(() => document.querySelector('h1')?.innerText?.slice(0, 20)) };
  } catch (e) { out[path] = { error: String(e).slice(0, 50) }; }
}
console.log(JSON.stringify(out));
await browser.close();
