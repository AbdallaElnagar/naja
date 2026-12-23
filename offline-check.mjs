import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 3000));
await page.reload({ waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2500));
await page.setOfflineMode(true);
await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
await new Promise((r) => setTimeout(r, 1500));
const info = await page.evaluate(() => {
  const banner = [...document.querySelectorAll('div')].find((d) => (d.textContent || '').includes('أنت بدون إنترنت'));
  const h1 = document.querySelector('h1');
  const r = (el) => { const b = el.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), rr: Math.round(b.right) }; };
  return {
    banner: banner ? r(banner) : null,
    bannerText: banner ? banner.textContent.trim().slice(0, 40) : null,
    h1: h1 ? r(h1) : null,
    overflow: document.documentElement.scrollWidth - 360,
    overlapsBanner: banner && h1 ? !(r(banner).b <= r(h1).t || r(h1).b <= r(banner).t) : null,
  };
});
await page.screenshot({ path: '/downloads/naja-homefix/offline-360.png', fullPage: false });
await page.setOfflineMode(false);
console.log(JSON.stringify(info));
await browser.close();
