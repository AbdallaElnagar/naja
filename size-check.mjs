import puppeteer from 'puppeteer-core';
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.goto(BASE, { waitUntil: 'networkidle0', timeout: 90000 });
// sample a few real page sizes
const sizes = await page.evaluate(async () => {
  const urls = ['/', '/quran/2', '/quran/page/3', '/quran/page/50', '/azkar', '/duas'];
  const out = {};
  for (const u of urls) {
    const r = await fetch(u, { cache: 'no-store' });
    const t = await r.text();
    out[u] = Math.round(t.length / 1024);
  }
  return out;
});
console.log('page sizes KB:', JSON.stringify(sizes));
await b.close();
