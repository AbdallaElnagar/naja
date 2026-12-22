import puppeteer from 'puppeteer-core';
const OUT = '/downloads/naja-review';
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 3 });
await page.goto(`${BASE}/quran/page/1`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => {
  document.cookie = 'naja-locale=ar; path=/; max-age=31536000; samesite=lax';
  localStorage.setItem('naja-quran-scale', '1');
});
await page.reload({ waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1500));
console.log('flow font-size:', await page.evaluate(() => getComputedStyle(document.querySelector('.mushaf-flow')).fontSize));
const box = await page.evaluate(() => {
  const marks = [...document.querySelectorAll('.ayah-mark')].slice(0, 3);
  if (!marks.length) return null;
  const r = marks[0].getBoundingClientRect();
  return { x: Math.max(0, r.x - 24), y: Math.max(0, r.y - 16), width: 130, height: 54 };
});
if (box) await page.screenshot({ path: `${OUT}/after-mark-small-zoom.png`, clip: box });
await page.screenshot({ path: `${OUT}/after-mushaf-small.png` });
await b.close();
