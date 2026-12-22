import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const OUT = '/downloads/naja-audio';
mkdirSync(OUT, { recursive: true });
const BASE = 'https://naja-ten.vercel.app';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/quran/1`, { waitUntil: 'networkidle0', timeout: 90000 });
await page.evaluate(() => { document.cookie = 'naja-locale=ar; path=/; max-age=31536000; samesite=lax'; });
await page.reload({ waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: `${OUT}/01-bar.png` });
const playBtn = await page.$('button[aria-label="تشغيل التلاوة"]');
console.log('play button found:', Boolean(playBtn));
if (playBtn) await playBtn.click();
await new Promise((r) => setTimeout(r, 4000));
const state = await page.evaluate(() => {
  const a = document.querySelector('audio');
  return a ? { src: a.currentSrc, paused: a.paused, time: Number(a.currentTime.toFixed(2)), duration: Number((a.duration || 0).toFixed(1)), rate: a.playbackRate, ready: a.readyState } : null;
});
console.log('audio state:', JSON.stringify(state));
await page.screenshot({ path: `${OUT}/02-playing.png` });
// speed
await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => (x.textContent || '').includes('×'))?.click());
await new Promise((r) => setTimeout(r, 600));
console.log('after speed click:', JSON.stringify(await page.evaluate(() => { const a = document.querySelector('audio'); return a ? { rate: a.playbackRate } : null; })));
// reciter sheet
await page.evaluate(() => document.querySelector('button[aria-label="القارئ"]')?.click());
await new Promise((r) => setTimeout(r, 700));
await page.screenshot({ path: `${OUT}/03-reciter.png` });
await b.close();
