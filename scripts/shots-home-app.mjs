import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const base = process.argv[2] ?? 'https://naja-ten.vercel.app';
const out = '/downloads/naja-home-app';
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

// Device state a real Cairo user would have: city, method, dark theme.
await page.evaluateOnNewDocument(() => {
  localStorage.setItem('naja-place', JSON.stringify({ lat: 30.0444, lon: 31.2357, label: 'القاهرة', timezone: 'Africa/Cairo' }));
  localStorage.setItem('naja-method', 'Egyptian');
  if (!localStorage.getItem('naja-theme')) localStorage.setItem('naja-theme', 'dark');
});

// Read a page of the Quran first, so the continue-reading card carries a real position.
await page.goto(`${base}/quran/2`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.evaluate(() => window.scrollTo(0, 2500));
await new Promise((r) => setTimeout(r, 1500));
const stored = await page.evaluate(() => localStorage.getItem('naja-last-read'));

await page.goto(`${base}/`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 1200));

const facts = await page.evaluate(() => {
  const text = (sel) => document.querySelector(sel)?.innerText?.replace(/\s+/g, ' ').trim() ?? null;
  const times = Array.from(document.querySelectorAll('section')).map((s) => s.innerText);
  return {
    h1: text('h1'),
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
    countdown: text('.numerals-ltr.tabular-nums.text-4xl'),
    nextPrayer: document.querySelector('section h2')?.innerText,
    strip: times.find((t) => t.includes('الفجر'))?.replace(/\n/g, ' | '),
    verse: text('.quran-text'),
    habits: text('section:nth-of-type(4)'),
    tilawa: Array.from(document.querySelectorAll('section')).map((s) => s.innerText.replace(/\n/g, ' | ')).find((t) => t.includes('سورة')),
    sections: Array.from(document.querySelectorAll('a[href^="/quran"], a[href="/azkar"], a[href="/prayer-times"], a[href="/qibla"], a[href="/bookmarks"], a[href="/account"], a[href="/licenses"]')).map((a) => a.innerText.replace(/\n/g, ' ')).slice(0, 12),
    bottomTabs: document.querySelector('nav[aria-label="التنقل السفلي"]')?.innerText.replace(/\n/g, ' | ') ?? null,
    height: document.documentElement.scrollHeight,
  };
});
console.log('DARK:', JSON.stringify(facts, null, 1));
console.log('LAST READ:', stored);

// The fixed bottom bar would be painted mid-page in a full-length capture, so it
// is hidden for that one frame; 02 shows it in place on the real viewport.
await page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="التنقل السفلي"]');
  if (nav) nav.style.display = 'none';
});
await page.screenshot({ path: `${out}/01-home-dark-full.png`, fullPage: true });
await page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="التنقل السفلي"]');
  if (nav) nav.style.display = '';
});
await page.screenshot({ path: `${out}/02-home-dark-viewport.png` });

// Light theme on the same device.
await page.evaluate(() => {
  localStorage.setItem('naja-theme', 'light');
  document.documentElement.classList.remove('dark');
});
await new Promise((r) => setTimeout(r, 600));
await page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="التنقل السفلي"]');
  if (nav) nav.style.display = 'none';
});
await page.screenshot({ path: `${out}/03-home-light-full.png`, fullPage: true });
await page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="التنقل السفلي"]');
  if (nav) nav.style.display = '';
});
await page.screenshot({ path: `${out}/04-home-light-viewport.png` });
const lightFacts = await page.evaluate(() => ({
  theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  h1: document.querySelector('h1')?.innerText,
  bg: getComputedStyle(document.body).backgroundColor,
}));
console.log('LIGHT:', JSON.stringify(lightFacts));

await browser.close();
