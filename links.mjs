import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
const hrefs = new Set();
for (const path of ['/', '/quran', '/azkar', '/prayer-times', '/settings', '/notifications', '/about', '/privacy', '/licenses', '/download', '/quran/2']) {
  await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await new Promise((r) => setTimeout(r, 700));
  const list = await page.evaluate(() => [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')));
  list.forEach((h) => hrefs.add(h.split('#')[0]));
}
const dead = [];
for (const href of [...hrefs]) {
  try {
    const res = await page.goto(`https://naja-ten.vercel.app${href}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    const status = res ? res.status() : 0;
    if (status >= 400) dead.push({ href, status });
  } catch (e) { dead.push({ href, error: String(e).slice(0, 40) }); }
}
console.log(JSON.stringify({ checked: hrefs.size, dead }));
await browser.close();
