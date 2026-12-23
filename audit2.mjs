import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const out = [];
for (const width of [360, 320]) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1500));
  const report = await page.evaluate((vw) => {
    const rect = (el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) }; };
    const overlap = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;

    const row = [...document.querySelectorAll('div')].find((d) => d.className.includes('rounded-2xl') && d.textContent.includes('ديسمبر'));
    const dateKids = row ? [...row.querySelectorAll('span, svg')].map((k) => ({ tag: k.tagName, text: (k.textContent || '').trim().slice(0, 22), ...rect(k) })) : [];
    const dateOverlaps = [];
    for (let i = 0; i < dateKids.length; i++) for (let j = i + 1; j < dateKids.length; j++) {
      if (overlap(dateKids[i], dateKids[j])) dateOverlaps.push(`${dateKids[i].tag}:${dateKids[i].text} × ${dateKids[j].tag}:${dateKids[j].text}`);
    }

    const h1 = document.querySelector('h1');
    const p = h1?.parentElement?.querySelector('p');
    const h1Style = h1 ? getComputedStyle(h1) : null;
    const hero = h1 && p ? {
      h1: rect(h1), p: rect(p),
      gapPx: Math.round(p.getBoundingClientRect().top - h1.getBoundingClientRect().bottom),
      overlaps: overlap(rect(h1), rect(p)),
      fontSize: h1Style.fontSize, lineHeight: h1Style.lineHeight,
      ratio: h1Style.lineHeight.endsWith('px') ? +(parseFloat(h1Style.lineHeight) / parseFloat(h1Style.fontSize)).toFixed(2) : h1Style.lineHeight,
    } : null;

    const otherHeadings = [...document.querySelectorAll('h1, h2')].map((h) => {
      const s = getComputedStyle(h);
      return { text: (h.textContent || '').trim().slice(0, 20), size: s.fontSize, lh: s.lineHeight };
    }).slice(0, 8);

    return { overflow: document.documentElement.scrollWidth - vw, dateOverlaps, dateKids, hero, otherHeadings };
  }, width);
  out.push({ width, ...report });
  await page.screenshot({ path: `/downloads/naja-homefix/after-${width}.png`, fullPage: false });
  const heroEl = await page.$('header');
  if (heroEl) await heroEl.screenshot({ path: `/downloads/naja-homefix/hero-${width}.png` });
  await page.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
