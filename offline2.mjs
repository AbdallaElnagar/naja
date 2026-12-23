import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/naja-profile', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 3000));
await page.setOfflineMode(true);
const results = {};
for (const path of ['/quran/page/3', '/quran/2', '/azkar']) {
  try {
    const r = await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    const body = await page.evaluate(() => document.body.innerText.length);
    results[path] = { status: r.status(), chars: body };
  } catch (e) { results[path] = { error: String(e).slice(0, 50) }; }
}
await page.setOfflineMode(false);
console.log(JSON.stringify(results));
await browser.close();
