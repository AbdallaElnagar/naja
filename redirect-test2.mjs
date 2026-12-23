import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
const out = {};
try {
  const r = await page.goto('https://naja-ten.vercel.app/bookmarks', { waitUntil: 'domcontentloaded', timeout: 25000 });
  out.fresh = { status: r.status(), url: page.url(), h1: await page.evaluate(() => document.querySelector('h1')?.innerText?.slice(0, 30)) };
} catch (e) { out.fresh = { error: String(e).slice(0, 60) }; }
console.log(JSON.stringify(out));
await browser.close();
