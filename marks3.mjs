import puppeteer from 'puppeteer-core';
const OUT = '/downloads/naja-review';
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 3 });
await page.goto(`${BASE}/quran/page/49`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => {
  document.cookie = 'naja-locale=ar; path=/; max-age=31536000; samesite=lax';
  localStorage.setItem('naja-quran-scale', '1');
});
await page.reload({ waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1500));
const box = await page.evaluate(() => {
  const marks = [...document.querySelectorAll('.ayah-mark')];
  const target = marks.find((m) => (m.textContent || '').includes('286')) ?? marks[marks.length - 1];
  if (!target) return null;
  const r = target.getBoundingClientRect();
  return { x: Math.max(0, r.x - 30), y: Math.max(0, r.y - 18), width: 150, height: 56 };
});
console.log('box', JSON.stringify(box));
if (box) await page.screenshot({ path: `${OUT}/after-mark-286.png`, clip: box });
await b.close();
