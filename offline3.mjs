import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/naja-profile', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
// load twice so the new worker takes control
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 3000));
await page.reload({ waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 3000));
const swVersion = await page.evaluate(async () => { const t = await (await fetch('/sw.js', { cache: 'no-store' })).text(); return t.match(/naja-shell-[a-z0-9]+/)?.[0]; });
await page.setOfflineMode(true);
const results = {};
for (const path of ['/quran/page/3', '/quran/2', '/azkar', '/prayer-times', '/']) {
  try {
    const r = await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    const info = await page.evaluate(() => ({ chars: document.body.innerText.length, isOfflinePage: document.body.innerText.includes('أنت بدون إنترنت') && document.body.innerText.length < 200 }));
    results[path] = { status: r.status(), ...info };
  } catch (e) { results[path] = { error: String(e).slice(0, 40) }; }
}
await page.setOfflineMode(false);
console.log(JSON.stringify({ swVersion, results }));
await browser.close();
