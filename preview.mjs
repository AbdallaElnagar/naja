import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';

const times = [['الفجر','05:15'],['الشروق','06:48'],['الظهر','11:55'],['العصر','14:42'],['المغرب','17:00'],['العشاء','18:24']];
const nextName = 'الظهر', countdown = '1:23', label = 'الصلاة الجاية · 11:55', city = 'القاهرة';
const strip = times.map((t) => t[1]).join('  ·  ');

const head = (w, h) => `
  <div class="city">${city}</div>
  <div class="big"><div class="name">${nextName}</div><div class="cd">${countdown}</div></div>
  <div class="lbl">${label}</div>`;

const full = (w, h) => `<div class="w" style="width:${w}px;height:${h}px">${head()}
  <div class="hr"></div>
  <div class="rows">${times.map(([n,t]) => `<div class="row ${n===nextName?'on':''} ${n==='الشروق'?'dim':''}"><span>${n}</span><span>${t}</span></div>`).join('')}</div></div>`;

const medium = (w, h) => `<div class="w" style="width:${w}px;height:${h}px">${head()}
  <div class="strip">${strip}</div></div>`;

const small = (w, h) => `<div class="w small" style="width:${w}px;height:${h}px">${head()}</div>`;

const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #2b2b2b; font-family: 'Noto Naskh Arabic', 'DejaVu Sans', sans-serif; padding: 20px; display: flex; gap: 26px; align-items: flex-start; }
  .cap { color: #bbb; font: 12px sans-serif; margin-bottom: 8px; direction: ltr; }
  .w { background: #0C1A15; border: 1px solid #1F3A31; border-radius: 22px; padding: 14px; color: #F4FAF7; display: flex; flex-direction: column; overflow: hidden; }
  .small { padding: 12px; justify-content: center; }
  .city { color: #9FB8AE; font-size: 12px; }
  .small .city { font-size: 11px; }
  .big { display: flex; align-items: center; justify-content: space-between; margin-top: 2px; }
  .name { color: #86EFAC; font-size: 26px; font-weight: 700; }
  .small .name { font-size: 24px; }
  .cd { color: #86EFAC; font-size: 26px; font-weight: 700; }
  .small .cd { font-size: 24px; }
  .lbl { color: #9FB8AE; font-size: 11px; }
  .small .lbl { font-size: 10px; }
  .hr { height: 1px; background: #12241D; margin-top: 8px; }
  .rows { margin-top: 6px; }
  .row { display: flex; justify-content: space-between; padding: 4px 6px; font-size: 14px; }
  .row.on { background: #14312A; border-radius: 10px; color: #86EFAC; }
  .row.dim { color: #9FB8AE; }
  .strip { margin-top: 8px; font-size: 12px; color: #F4FAF7; }
</style></head><body>
  <div><div class="cap">2x2 · 180x180dp</div>${small(180,180)}</div>
  <div><div class="cap">4x2 · 360x180dp</div>${medium(360,180)}</div>
  <div><div class="cap">4x4 · 360x360dp</div>${full(360,360)}</div>
</body></html>`;
writeFileSync('/tmp/preview.html', html);

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1000, height: 460, deviceScaleFactor: 2 });
await page.goto('file:///tmp/preview.html', { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 700));
await page.screenshot({ path: '/downloads/naja-widget/02-widget-sizes.png', fullPage: true });
await browser.close();
console.log('shot');
