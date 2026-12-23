import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const out = [];
for (const width of [360, 320]) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 1500));
  const report = await page.evaluate((vw) => {
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - vw;
    const offenders = [];
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > vw + 1 || r.left < -1) {
        const cls = (el.className || '').toString().slice(0, 60);
        offenders.push({ tag: el.tagName, cls, left: Math.round(r.left), right: Math.round(r.right) });
      }
    }
    // The date row: do the icon and the two texts overlap each other?
    const row = [...document.querySelectorAll('div')].find((d) => d.className.includes('rounded-2xl') && d.textContent.includes('ديسمبر'));
    let dateRow = null;
    if (row) {
      const kids = [...row.querySelectorAll('span, svg')].map((k) => {
        const r = k.getBoundingClientRect();
        return { tag: k.tagName, text: (k.textContent || '').trim().slice(0, 24), left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) };
      });
      const overlaps = [];
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i], b = kids[j];
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) {
          overlaps.push(`${a.tag}:${a.text} × ${b.tag}:${b.text}`);
        }
      }
      const r = row.getBoundingClientRect();
      dateRow = { height: Math.round(r.height), width: Math.round(r.width), kids, overlaps };
    }
    return { overflow, offenderCount: offenders.length, offenders: offenders.slice(0, 6), dateRow };
  }, width);
  out.push({ width, ...report });
  await page.screenshot({ path: `/downloads/naja-homefix/before-${width}.png`, fullPage: false });
  await page.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
