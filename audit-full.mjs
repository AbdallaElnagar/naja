import puppeteer from 'puppeteer-core';

const PAGES = ['/', '/quran', '/quran/2', '/quran/page/3', '/azkar', '/prayer-times', '/bookmarks', '/settings', '/notifications', '/about', '/privacy', '/licenses', '/download'];
const WIDTHS = [360, 320];

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const rows = [];

for (const width of WIDTHS) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 80)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 80)); });

  for (const path of PAGES) {
    errors.length = 0;
    try {
      await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await new Promise((r) => setTimeout(r, 1200));
      const m = await page.evaluate((vw) => {
        const small = [];
        for (const el of document.querySelectorAll('button, a, [role="switch"], input')) {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0) continue;
          if (r.width < 44 || r.height < 44) {
            small.push({ tag: el.tagName, text: (el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) });
          }
        }
        const unnamed = [];
        for (const el of document.querySelectorAll('button, a')) {
          const name = (el.getAttribute('aria-label') || el.innerText || el.querySelector('svg title')?.textContent || '').trim();
          const r = el.getBoundingClientRect();
          if (!name && r.width > 0 && r.height > 0) unnamed.push(el.tagName + '.' + (el.className || '').toString().slice(0, 24));
        }
        return {
          overflow: document.documentElement.scrollWidth - vw,
          smallCount: small.length,
          smallSample: small.slice(0, 4),
          unnamedCount: unnamed.length,
          unnamedSample: unnamed.slice(0, 3),
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          title: document.title,
          emptyH1: !document.querySelector('h1'),
        };
      }, width);
      rows.push({ width, path, ...m, errors: errors.slice(0, 2) });
    } catch (e) {
      rows.push({ width, path, error: String(e).slice(0, 60) });
    }
  }
  await page.close();
}
console.log(JSON.stringify(rows, null, 0));
await browser.close();
