import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('https://naja-ten.vercel.app/azkar/azkar-morning', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 1500));
const morning = await page.evaluate(() => {
  const text = document.body.innerText;
  const count = text.match(/(\d+)\s*ذكر/);
  return { countLabel: count ? count[1] : null, head: text.slice(0, 120).replace(/\n+/g, ' | ') };
});
await page.screenshot({ path: '/downloads/naja-settings/11-azkar-morning.png', fullPage: false });

// offline: fresh SW install, then airplane mode
const p2 = await browser.newPage();
await p2.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p2.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await p2.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 4000));
const sw = await p2.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  const names = await caches.keys();
  return { script: reg?.active?.scriptURL, names };
});
await p2.setOfflineMode(true);
await p2.reload({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
await new Promise((r) => setTimeout(r, 1500));
const offline = await p2.evaluate(() => ({
  footer: document.querySelector('footer')?.innerText.replace(/\n+/g, ' | '),
  hasOldTagline: document.body.innerText.includes('مشروع مجاني غير ربحي'),
  h1: document.querySelector('h1')?.innerText,
}));
await p2.screenshot({ path: '/downloads/naja-settings/12-offline-footer.png' });
console.log(JSON.stringify({ morning, sw, offline }, null, 1));
await browser.close();
