import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';

const times = [
  ['الفجر', '05:15'], ['الشروق', '06:48'], ['الظهر', '11:55'],
  ['العصر', '14:42'], ['المغرب', '17:00'], ['العشاء', '18:24'],
];
const nextName = 'الظهر', countdown = '1:23', label = 'الصلاة الجاية · 11:55', city = 'القاهرة';

const full = (w, h) => `
<div class="w" style="width:${w}dp;height:${h}dp">
  <div class="city">${city}</div>
  <div class="big"><div class="name">${nextName}</div><div class="cd">${countdown}</div></div>
  <div class="lbl">${label}</div>
  <div class="hr"></div>
  <div class="rows">${times.map(([n, t], i) => `<div class="row ${n === nextName ? 'on' : ''} ${n === 'الشروق' ? 'dim' : ''}"><span>${n}</span><span>${t}</span></div>`).join('')}</div>
</div>`;

const small = (w, h) => `
<div class="w small" style="width:${w}dp;height:${h}dp">
  <div class="city">${city}</div>
  <div class="name">${nextName}</div>
  <div class="cd">${countdown}</div>
  <div class="lbl">${label}</div>
</div>`;

const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<style>
  @font-face { font-family: 'Naja'; src: local('Noto Naskh Arabic'), local('DejaVu Sans'); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #2b2b2b; font-family: 'Naja', 'Noto Naskh Arabic', sans-serif; padding: 20px; display: flex; gap: 24px; align-items: flex-start; }
  .w { background: #0C1A15; border: 1px solid #1F3A31; border-radius: 22px; padding: 14px; color: #F4FAF7; display: flex; flex-direction: column; }
  .small { padding: 12px; justify-content: center; }
  .city { color: #9FB8AE; font-size: 12px; line-height: 1.3; }
  .small .city { font-size: 11px; }
  .big { display: flex; align-items: center; justify-content: space-between; margin-top: 2px; }
  .name { color: #86EFAC; font-size: 26px; font-weight: 700; line-height: 1.2; }
  .small .name { font-size: 24px; margin-top: 2px; }
  .cd { color: #86EFAC; font-size: 26px; font-weight: 700; }
  .small .cd { font-size: 24px; }
  .lbl { color: #9FB8AE; font-size: 11px; }
  .small .lbl { font-size: 10px; }
  .hr { height: 1px; background: #12241D; margin-top: 8px; }
  .rows { margin-top: 6px; display: flex; flex-direction: column; }
  .row { display: flex; justify-content: space-between; padding: 4px 6px; font-size: 14px; }
  .row.on { background: #14312A; border-radius: 10px; color: #86EFAC; }
  .row.dim { color: #9FB8AE; }
</style></head><body>
  <div><div style="color:#ccc;font:12px sans-serif;margin-bottom:6px">2x2 (180x180dp)</div>${small(180, 180)}</div>
  <div><div style="color:#ccc;font:12px sans-serif;margin-bottom:6px">4x2 (360x180dp)</div>${full(360, 180)}</div>
  <div><div style="color:#ccc;font:12px sans-serif;margin-bottom:6px">4x4 (360x360dp)</div>${full(360, 360)}</div>
</body></html>`;
writeFileSync('/tmp/preview.html', html);

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1300, height: 620, deviceScaleFactor: 2 });
await page.goto('file:///tmp/preview.html', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: '/downloads/naja-widget/01-widget-preview.png', fullPage: true });
await browser.close();
console.log('shot');
