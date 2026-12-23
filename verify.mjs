import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const out = [];
for (const width of [360, 320]) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  for (const path of ['/quran', '/']) {
    await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await new Promise((r) => setTimeout(r, 1200));
    const m = await page.evaluate((vw) => {
      const btn = [...document.querySelectorAll('header button')].map((b) => { const r = b.getBoundingClientRect(); return { label: b.getAttribute('aria-label'), w: Math.round(r.width), h: Math.round(r.height) }; });
      return { overflow: document.documentElement.scrollWidth - vw, headerButtons: btn };
    }, width);
    out.push({ width, path, ...m });
  }
  await page.close();
}
console.log(JSON.stringify(out));
await browser.close();
