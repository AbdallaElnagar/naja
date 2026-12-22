import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const out = '/downloads/naja-morning';
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await page.evaluateOnNewDocument(() => {
  localStorage.setItem('naja-place', JSON.stringify({ lat: 30.0444, lon: 31.2357, label: 'القاهرة', timezone: 'Africa/Cairo' }));
  localStorage.setItem('naja-method', 'Egyptian');
  localStorage.setItem('naja-theme', 'dark');
});

await page.goto(`${base}/azkar`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 800));
const overview = await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('a[href="/azkar/azkar-morning"]'))[0];
  return { card: card?.innerText.replace(/\n/g, ' | ') ?? null, h1: document.querySelector('h1')?.innerText };
});
console.log('OVERVIEW:', JSON.stringify(overview));
await page.screenshot({ path: `${out}/01-azkar-overview.png`, fullPage: false });

await page.goto(`${base}/azkar/azkar-morning`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 700));
const first = await page.evaluate(() => ({
  h1: document.querySelector('h1')?.innerText,
  progress: document.querySelector('.numerals-ltr.text-xs')?.innerText,
  text: document.querySelector('.quran-text')?.innerText.slice(0, 60),
}));
console.log('READER:', JSON.stringify(first));
await page.screenshot({ path: `${out}/02-morning-open.png` });

// Walk to dhikr 18 (سبحان الله وبحمده — 100 times).
for (let i = 0; i < 17; i += 1) {
  await page.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === 'الذكر التالي');
    button?.click();
  });
  await new Promise((r) => setTimeout(r, 60));
}
await new Promise((r) => setTimeout(r, 400));
const eighteenth = await page.evaluate(() => ({
  text: document.querySelector('.quran-text')?.innerText,
  counter: Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === 'تم')?.innerText.replace(/\n/g, ' '),
}));
console.log('DHIKR 18:', JSON.stringify(eighteenth));
await page.screenshot({ path: `${out}/03-dhikr-18-before.png` });

for (let i = 0; i < 3; i += 1) {
  await page.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === 'تم');
    button?.click();
  });
  await new Promise((r) => setTimeout(r, 120));
}
const after = await page.evaluate(() => ({
  text: document.querySelector('.quran-text')?.innerText,
  counter: Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === 'تم')?.innerText.replace(/\n/g, ' '),
}));
console.log('AFTER 3 TAPS:', JSON.stringify(after));
await page.screenshot({ path: `${out}/04-dhikr-18-counter.png` });

await browser.close();
