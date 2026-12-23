import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 430, height: 932 });
const logs = [];
page.on('response', (r) => { if (r.url().includes('/download')) logs.push(`${r.status()} ${r.url()} fromSW=${r.fromServiceWorker?.()}`); });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker?.ready);
await new Promise((r) => setTimeout(r, 2000));
const swState = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  return { active: !!reg?.active, script: reg?.active?.scriptURL, version: reg?.active?.state };
});
const r1 = await page.goto('https://naja-ten.vercel.app/download', { waitUntil: 'networkidle2', timeout: 60000 });
const title = await page.title();
const h1 = await page.evaluate(() => document.querySelector('h1')?.textContent);
const bodyStart = await page.evaluate(() => document.body.innerText.slice(0, 80));
console.log(JSON.stringify({ swState, first: { status: r1.status(), title, h1, bodyStart }, logs }, null, 1));
await browser.close();
