import puppeteer from 'puppeteer-core';
const OUT = '/downloads/naja-audio';
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/quran/1`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => { document.cookie = 'naja-locale=ar; path=/; max-age=31536000; samesite=lax'; });
await page.reload({ waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1000));
await page.click('button[aria-label="تشغيل التلاوة"]');
const samples = [];
for (let i = 0; i < 4; i += 1) {
  await new Promise((r) => setTimeout(r, 3500));
  samples.push(await page.evaluate(() => {
    const a = document.querySelector('audio');
    const label = document.querySelector('.fixed p.numerals-ltr')?.textContent;
    return { label, src: a?.currentSrc.split('/').pop(), paused: a?.paused, t: Number((a?.currentTime || 0).toFixed(1)) };
  }));
}
console.log(JSON.stringify(samples, null, 0));
// tap the rosette of ayah 5 to jump
await page.evaluate(() => {
  const mark = [...document.querySelectorAll('.ayah-mark')][4];
  mark?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
});
await new Promise((r) => setTimeout(r, 1500));
console.log('after rosette tap:', JSON.stringify(await page.evaluate(() => {
  const a = document.querySelector('audio');
  return { label: document.querySelector('.fixed p.numerals-ltr')?.textContent, src: a?.currentSrc.split('/').pop(), paused: a?.paused };
})));
await page.screenshot({ path: `${OUT}/04-jump.png` });
await b.close();
