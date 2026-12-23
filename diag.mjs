import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 320, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const failed = [];
page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
await page.goto('https://naja-ten.vercel.app/quran', { waitUntil: 'domcontentloaded', timeout: 45000 });
await new Promise((r) => setTimeout(r, 1500));
const offenders = await page.evaluate((vw) => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1) out.push({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 50), right: Math.round(r.right), w: Math.round(r.width), text: (el.innerText || '').trim().slice(0, 24) });
  }
  return out.slice(0, 10);
}, 320);
await page.goto('https://naja-ten.vercel.app/azkar', { waitUntil: 'domcontentloaded', timeout: 45000 });
await new Promise((r) => setTimeout(r, 1500));
console.log(JSON.stringify({ offenders, failed: failed.slice(0, 6) }, null, 1));
await browser.close();
