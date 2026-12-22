#!/usr/bin/env node
/** Renders the app icons from the same mark and tokens as the site header. */
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const out = path.join(process.cwd(), 'public', 'icons');
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();

// The mark, inline so the icon cannot drift from the header.
const mark = readFileSync(path.join(process.cwd(), 'components', 'layout', 'logo.tsx'), 'utf8');
const paths = mark.slice(mark.indexOf('<svg'), mark.lastIndexOf('</svg>') + 6)
  .replace(/width=\{size\}/, 'width="100%"')
  .replace(/height=\{size\}/, 'height="100%"')
  .replace(/\{size\}/g, '')
  .replace(/className=\{className\}/, '')
  .replace(/role="img"/, '')
  .replace(/aria-label="[^"]*"/, '')
  .replace(/fill="none"/, 'fill="none"');

async function render(size, file, padding) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(`<html><head><style>
    html,body { margin:0; height:100%; background:#0b0b0c; }
    body { display:grid; place-items:center; }
    .wrap { width:${Math.round(size * (1 - padding * 2))}px; height:${Math.round(size * (1 - padding * 2))}px; color:#3ddc84; }
    svg { width:100%; height:100%; display:block; }
  </style></head><body><div class="wrap">${paths}</div></body></html>`, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(out, file) });
  console.log(`${file} ${size}x${size}`);
}

await render(192, 'icon-192.png', 0.16);
await render(512, 'icon-512.png', 0.16);
await render(512, 'icon-maskable-512.png', 0.24);
await browser.close();
