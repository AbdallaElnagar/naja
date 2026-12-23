import puppeteer from 'puppeteer-core';
const PAGES = ['/', '/quran', '/quran/2', '/azkar', '/prayer-times', '/settings', '/notifications', '/about', '/privacy', '/licenses', '/download'];
const ALLOW = new Set(['NAJA','نَجا','Tanzil','HadeethEnc','GitHub','LinkedIn','Supabase','Vercel','APK','PWA','Google','Apple','iOS','Chrome','Safari','API','HTML','SHA-256','v1','API 23','TWA','Android','WhatsApp','Instagram']);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
const findings = [];
for (const path of PAGES) {
  await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await new Promise((r) => setTimeout(r, 900));
  const text = await page.evaluate(() => document.body.innerText);
  const tokens = text.split(/[\s،.:؛()«»…·\-—/]+/).filter(Boolean);
  for (const token of tokens) {
    if (ALLOW.has(token)) continue;
    const arabic = /[\u0600-\u06FF]/.test(token);
    const latin = /[A-Za-z]/.test(token);
    if (arabic && latin) findings.push({ path, token, kind: 'mixed-script' });
    if (/تلوث|يى|نجا\b/.test(token) && !/نَجا/.test(token)) findings.push({ path, token, kind: 'suspicious' });
  }
}
console.log(JSON.stringify({ count: findings.length, sample: findings.slice(0, 15) }, null, 1));
await browser.close();
