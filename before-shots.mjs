import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const OUT = '/downloads/naja-review';
mkdirSync(OUT, { recursive: true });
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1.5 });
await page.goto(`${BASE}/prayer-times`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => {
  localStorage.setItem('naja-place', JSON.stringify({ lat: 30.0444, lon: 31.2357, label: 'القاهرة', timezone: 'Africa/Cairo' }));
  localStorage.setItem('naja-method', 'Egyptian');
});
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${OUT}/before-home-ar.png` });
console.log('home h2:', JSON.stringify(await page.evaluate(() => {
  const h = [...document.querySelectorAll('h2')].map((n) => ({ text: n.textContent, font: getComputedStyle(n).fontFamily, size: getComputedStyle(n).fontSize }));
  return { h2: h, htmlDir: document.documentElement.dir, body: document.body.innerText.slice(0, 200) };
})));
await page.goto(`${BASE}/prayer-times`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${OUT}/before-prayer-ar.png`, fullPage: false });
console.log('prayer card:', JSON.stringify(await page.evaluate(() => {
  const card = document.querySelector('main');
  return card ? card.innerText.replace(/\n+/g, ' | ').slice(0, 300) : null;
})));
await page.goto(`${BASE}/quran/108`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${OUT}/before-surah-short.png` });
await b.close();
