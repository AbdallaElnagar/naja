import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('https://naja-ten.vercel.app/settings', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: '/downloads/naja-settings/01-settings-360.png', fullPage: true });
const before = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
// bump text size twice
const plus = await page.$$('button[aria-label="أكبر"]');
await plus[0].click(); await plus[0].click();
await new Promise((r) => setTimeout(r, 400));
const after = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
const stored = await page.evaluate(() => localStorage.getItem('naja-text-scale'));
await page.screenshot({ path: '/downloads/naja-settings/02-settings-textsize.png', fullPage: true });
await page.reload({ waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 1000));
const afterReload = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
// theme toggle
await page.evaluate(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='فاتح'); b?.click(); });
await new Promise((r) => setTimeout(r, 400));
const theme = await page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), stored: localStorage.getItem('naja-theme') }));
await page.screenshot({ path: '/downloads/naja-settings/03-settings-light.png', fullPage: true });
await page.evaluate(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='داكن'); b?.click(); });
// back to 100%
await page.evaluate(() => { localStorage.setItem('naja-text-scale','100'); document.documentElement.style.fontSize=''; });
await page.goto('https://naja-ten.vercel.app/about', { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: '/downloads/naja-settings/04-about-360.png', fullPage: true });
const dev = await page.evaluate(() => {
  const s = document.querySelector('#developer');
  return s ? s.innerText.replace(/\n+/g, ' | ').slice(0, 160) : null;
});
await page.goto('https://naja-ten.vercel.app/privacy', { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: '/downloads/naja-settings/05-privacy-360.png', fullPage: true });
console.log(JSON.stringify({ before, after, stored, afterReload, theme, dev }));
await browser.close();
