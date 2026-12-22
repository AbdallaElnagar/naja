#!/usr/bin/env node
/** Renders the app icons from the same brand colour and Quran font as the site. */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const out = path.join(process.cwd(), 'public', 'icons');
mkdirSync(out, { recursive: true });
const font = `file://${path.join(process.cwd(), 'app', 'fonts', 'AmiriQuran-Regular.ttf')}`;

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();

async function render(size, file, padding) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(`<html><head><style>
    @font-face { font-family: 'AmiriQuran'; src: url('${font}'); }
    html,body { margin:0; height:100%; background:#0f3d33; }
    body { display:grid; place-items:center; }
    span { font-family:'AmiriQuran', serif; color:#f6f1e4; font-size:${Math.round(size * (1 - padding * 2))}px; line-height:1; }
  </style></head><body><span>ن</span></body></html>`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, file) });
  console.log(`${file} ${size}x${size}`);
}

await render(192, 'icon-192.png', 0.18);
await render(512, 'icon-512.png', 0.18);
await render(512, 'icon-maskable-512.png', 0.26);
await browser.close();
