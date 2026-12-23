import puppeteer from 'puppeteer-core';
const PAGES = ['/', '/quran', '/azkar', '/prayer-times', '/settings', '/quran/2'];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const results = { links: [], contrast: [] };

for (const theme of ['dark', 'light']) {
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
  await page.evaluateOnNewDocument((t) => localStorage.setItem('naja-theme', t), theme);
  for (const path of PAGES) {
    await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'networkidle2', timeout: 60000 });
    await new Promise((r) => setTimeout(r, 900));
    const data = await page.evaluate((t) => {
      const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : null; };
      const lum = (rgb) => {
        const [r, g, b] = rgb.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const bgOf = (el) => {
        let node = el;
        while (node && node !== document.documentElement) {
          const cs = getComputedStyle(node);
          const c = parse(cs.backgroundColor);
          if (c && (c.length === 3 || c[3] > 0.5)) return c;
          node = node.parentElement;
        }
        return parse(getComputedStyle(document.body).backgroundColor) ?? [12, 26, 21];
      };
      const bad = [];
      const seen = new Set();
      for (const el of document.querySelectorAll('p, span, a, h1, h2, h3, li, dt, dd, button, label')) {
        const text = (el.innerText || '').trim();
        if (!text || el.children.length > 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
        const fg = parse(cs.color);
        if (!fg) continue;
        const bg = bgOf(el);
        const l1 = lum(fg), l2 = lum(bg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const size = parseFloat(cs.fontSize);
        const bold = Number(cs.fontWeight) >= 700;
        const large = size >= 24 || (size >= 18.66 && bold);
        const need = large ? 3 : 4.5;
        if (ratio < need) {
          const key = `${text.slice(0, 20)}|${ratio.toFixed(2)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          bad.push({ text: text.slice(0, 28), ratio: +ratio.toFixed(2), need, size, fg: cs.color, bg: `rgb(${bg.slice(0, 3).join(',')})` });
        }
      }
      const links = [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href'));
      return { bad: bad.slice(0, 8), links: [...new Set(links)] };
    }, theme);
    results.links.push(...data.links.map((href) => ({ href })));
    for (const item of data.bad) results.contrast.push({ theme, path, ...item });
  }
  await page.close();
}
// link check
const page = await browser.newPage();
const uniq = [...new Set(results.links.map((l) => l.href))];
const dead = [];
for (const href of uniq) {
  try {
    const res = await page.goto(`https://naja-ten.vercel.app${href}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    if (res && res.status() >= 400) dead.push({ href, status: res.status() });
  } catch (e) { dead.push({ href, error: 'failed' }); }
}
console.log(JSON.stringify({ deadLinks: dead, contrastIssues: results.contrast, checkedLinks: uniq.length }, null, 1));
await browser.close();
