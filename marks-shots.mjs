import puppeteer from 'puppeteer-core';
const OUT = '/downloads/naja-review';
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 900, height: 900, deviceScaleFactor: 2 });
await page.goto(`${BASE}/quran/page/1`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => { document.cookie = 'naja-locale=ar; path=/; max-age=31536000; samesite=lax'; });
await page.goto(`${BASE}/quran/page/1`, { waitUntil: 'networkidle0', timeout: 90000 });
await new Promise((r) => setTimeout(r, 1200));
// smallest reading size
const zoom = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '').includes('حجم') || x.textContent.includes('−'));
  return btn ? btn.getAttribute('aria-label') : null;
});
console.log('zoom control:', zoom);
for (let i = 0; i < 5; i += 1) {
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '').includes('أصغر') || (x.textContent || '').trim() === '−');
    btn?.click();
  });
  await new Promise((r) => setTimeout(r, 250));
}
await page.screenshot({ path: `${OUT}/after-marks-small.png` });
console.log('font-size at smallest:', await page.evaluate(() => {
  const el = document.querySelector('.mushaf-flow');
  return el ? getComputedStyle(el).fontSize : null;
}));
// crop a zoom of one ayah mark
const box = await page.evaluate(() => {
  const m = document.querySelector('.ayah-mark');
  if (!m) return null;
  const r = m.getBoundingClientRect();
  return { x: Math.max(0, r.x - 40), y: Math.max(0, r.y - 20), width: 160, height: 70 };
});
if (box) await page.screenshot({ path: `${OUT}/after-mark-zoom.png`, clip: box });
await b.close();
