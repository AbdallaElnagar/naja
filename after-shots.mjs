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
  localStorage.setItem('naja-place', JSON.stringify({ lat: 30.0444, lon: 31.2357, label: 'موقفي الحالي', timezone: 'Africa/Cairo' }));
  localStorage.setItem('naja-method', 'Egyptian');
});
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${OUT}/after-home-ar.png` });
console.log('home ar:', JSON.stringify(await page.evaluate(() => {
  const h2 = document.querySelector('h2');
  const times = [...document.querySelectorAll('.grid.grid-cols-6 > div')].map((d) => d.innerText.replace(/\n/g, ' '));
  return { next: h2?.textContent, times, dir: document.documentElement.dir };
})));
await page.goto(`${BASE}/prayer-times`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${OUT}/after-prayer-ar.png` });
console.log('prayer page:', JSON.stringify(await page.evaluate(() => document.querySelector('main')?.innerText.replace(/\n+/g, ' | ').slice(0, 240))));
// english
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => { document.cookie = 'naja-locale=en; path=/'; });
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button, a')].find((x) => (x.textContent || '').trim() === 'English');
  btn?.click();
});
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: `${OUT}/after-home-en.png` });
console.log('home en:', JSON.stringify(await page.evaluate(() => ({ dir: document.documentElement.dir, text: document.body.innerText.replace(/\n+/g, ' | ').slice(0, 260) }))));
// short surah + ayah marks at the smallest size
await page.goto(`${BASE}/quran/108`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${OUT}/after-surah-short.png` });
await page.evaluate(() => { localStorage.setItem('naja-quran-scale', '1'); });
await page.goto(`${BASE}/quran/2`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${OUT}/after-marks.png` });
console.log('marks:', JSON.stringify(await page.evaluate(() => {
  const m = document.querySelector('.ayah-mark');
  const cs = m ? getComputedStyle(m) : null;
  return { text: m?.textContent, fontSize: cs?.fontSize, gap: cs?.gap, count: document.querySelectorAll('.ayah-mark').length };
})));
await b.close();
