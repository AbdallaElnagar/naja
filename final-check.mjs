import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 1200));
const home = await page.evaluate(() => ({
  hasDownloadLink: [...document.querySelectorAll('a')].some((a) => a.getAttribute('href') === '/download'),
  footerText: document.querySelector('footer')?.innerText.replace(/\n+/g, ' | ') ?? null,
  lastBlock: [...document.querySelectorAll('p')].slice(-2).map((p) => p.innerText.replace(/\n+/g, ' | ')),
}));
await page.screenshot({ path: '/downloads/naja-settings/09-home-no-cta.png', fullPage: true });
await page.goto('https://naja-ten.vercel.app/settings', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 1000));
const settings = await page.evaluate(() => ({
  themeButtons: [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => ['تلقائي', 'فاتح', 'داكن'].includes(t)),
  contact: [...document.querySelectorAll('a')].filter((a) => a.href.startsWith('mailto:')).map((a) => a.href),
  versionBadge: [...document.querySelectorAll('span')].map((s) => s.innerText.trim()).find((t) => /^1\.\d+\.\d+$/.test(t)) ?? null,
  footer: document.querySelector('footer')?.innerText.replace(/\n+/g, ' | '),
}));
await page.screenshot({ path: '/downloads/naja-settings/10-settings-final.png', fullPage: true });
// auto theme honours the system preference
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
await page.evaluate(() => { [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'تلقائي')?.click(); });
await new Promise((r) => setTimeout(r, 500));
const autoLight = await page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), stored: localStorage.getItem('naja-theme') }));
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
await page.reload({ waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 800));
const autoDark = await page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), stored: localStorage.getItem('naja-theme') }));
await page.evaluate(() => localStorage.setItem('naja-theme', 'dark'));
console.log(JSON.stringify({ home, settings, autoLight, autoDark }, null, 1));
await browser.close();
