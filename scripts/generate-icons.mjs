#!/usr/bin/env node
/**
 * Renders every icon from the same mark the header uses, so the installed app,
 * the splash screen and the browser tab can never drift from the site.
 *
 *   node scripts/generate-icons.mjs
 *
 * - icon-192 / icon-512: transparent, for `any` (Android draws its own shape)
 * - icon-maskable-512: solid brand background with the safe-zone padding
 * - apple-touch-icon: solid brand background (iOS shows no transparency)
 * - app/icon.png: Next serves it with a content hash, which busts favicon caches
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const out = path.join(process.cwd(), 'public', 'icons');
mkdirSync(out, { recursive: true });

const INK = '#3ddc84';
const BRAND_BG = '#0c1a15';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();

const mark = readFileSync(path.join(process.cwd(), 'components', 'layout', 'logo.tsx'), 'utf8');
const paths = mark
  .slice(mark.indexOf('<svg'), mark.lastIndexOf('</svg>') + 6)
  .replace(/width=\{size\}/, 'width="100%"')
  .replace(/height=\{size\}/, 'height="100%"')
  .replace(/\{size\}/g, '')
  .replace(/className=\{className\}/, '')
  .replace(/role="img"/, '')
  .replace(/aria-label="[^"]*"/, '');

async function render(size, file, { padding, background }) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  await page.setContent(
    `<html><head><style>
      html,body { margin:0; height:100%; background:${background}; }
      body { display:grid; place-items:center; }
      .wrap { width:${Math.round(size * (1 - padding * 2))}px; height:${Math.round(size * (1 - padding * 2))}px; color:${INK}; }
      svg { width:100%; height:100%; display:block; }
      /* the mark's own soft plate is for the header, not for an icon */
      svg > rect:first-of-type { display:none; }
    </style></head><body><div class="wrap">${paths}</div></body></html>`,
    { waitUntil: 'load' },
  );
  await page.screenshot({ path: path.join(out, file), omitBackground: background === 'transparent' });
  console.log(`${file} ${size}x${size}`);
}

await render(192, 'icon-192.png', { padding: 0.12, background: 'transparent' });
await render(512, 'icon-512.png', { padding: 0.12, background: 'transparent' });
await render(512, 'icon-maskable-512.png', { padding: 0.24, background: BRAND_BG });
await render(180, 'apple-touch-icon.png', { padding: 0.16, background: BRAND_BG });
await render(512, 'icon-brand-512.png', { padding: 0.16, background: BRAND_BG });

// Next reads app/icon.png and serves it with a content hash in the URL.
await render(256, 'favicon.png', { padding: 0.12, background: 'transparent' });
writeFileSync(path.join(process.cwd(), 'app', 'icon.png'), readFileSync(path.join(out, 'favicon.png')));

await browser.close();
