import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const out = [];
for (const width of [360, 320]) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(() => localStorage.setItem('naja-text-scale', '130'));
  for (const path of ['/', '/settings', '/azkar', '/quran/2']) {
    await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'networkidle2', timeout: 60000 });
    await new Promise((r) => setTimeout(r, 900));
    const m = await page.evaluate((vw) => ({
      overflow: document.documentElement.scrollWidth - vw,
      root: getComputedStyle(document.documentElement).fontSize,
    }), width);
    out.push({ width, path, ...m });
  }
  if (width === 360) {
    await page.goto('https://naja-ten.vercel.app/settings', { waitUntil: 'networkidle2' });
    await new Promise((r) => setTimeout(r, 700));
    await page.screenshot({ path: '/downloads/naja-settings/06-settings-130.png', fullPage: true });
  }
  await page.close();
}
console.log(JSON.stringify(out));
await browser.close();
