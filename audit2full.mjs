import puppeteer from 'puppeteer-core';
const PAGES = ['/', '/quran', '/quran/2', '/quran/page/3', '/azkar', '/prayer-times', '/bookmarks', '/settings', '/notifications', '/about', '/privacy', '/licenses', '/download'];
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const overflow = [];
const contrast = [];

for (const theme of ['dark', 'light']) {
  for (const scale of [100, 130]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 1, isMobile: true });
    await page.evaluateOnNewDocument((t, s) => {
      localStorage.setItem('naja-theme', t);
      localStorage.setItem('naja-text-scale', String(s));
      if (s !== 100) document.documentElement.style.fontSize = s + '%';
    }, theme, scale);
    for (const path of PAGES) {
      await page.goto(`https://naja-ten.vercel.app${path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await new Promise((r) => setTimeout(r, 700));
      const m = await page.evaluate((vw) => {
        const px = (color) => {
          const c = document.createElement('canvas');
          c.width = c.height = 1;
          const g = c.getContext('2d');
          g.fillStyle = '#000000'; g.fillRect(0, 0, 1, 1);
          g.fillStyle = color; g.fillRect(0, 0, 1, 1);
          const d = g.getImageData(0, 0, 1, 1).data;
          return [d[0], d[1], d[2], d[3] / 255];
        };
        const lum = (rgb) => {
          const [r, g, b] = rgb.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const bgOf = (el) => {
          const stack = [];
          let node = el;
          while (node) {
            const cs = getComputedStyle(node);
            const c = px(cs.backgroundColor);
            if (c[3] > 0.05) stack.push(c);
            if (c[3] >= 0.99) break;
            node = node.parentElement;
          }
          let base = stack.length ? stack[stack.length - 1].slice(0, 3) : [12, 26, 21];
          for (let i = stack.length - 2; i >= 0; i -= 1) {
            const [r, g, b, a] = stack[i];
            base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), b * a + base[2] * (1 - a)];
          }
          return base;
        };
        const bad = [];
        const seen = new Set();
        for (const el of document.querySelectorAll('p, span, a, h1, h2, h3, li, dt, dd, button, label')) {
          const text = (el.innerText || '').trim();
          if (!text || el.children.length > 0) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
          const fg = px(cs.color);
          if (fg[3] < 0.5) continue;
          const bg = bgOf(el);
          const l1 = lum(fg), l2 = lum(bg);
          const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          const size = parseFloat(cs.fontSize);
          const bold = Number(cs.fontWeight) >= 700;
          const large = size >= 24 || (size >= 18.66 && bold);
          const need = large ? 3 : 4.5;
          if (ratio < need) {
            const key = `${text.slice(0, 18)}|${ratio.toFixed(2)}|${cs.color}`;
            if (seen.has(key)) continue;
            seen.add(key);
            bad.push({ text: text.slice(0, 26), ratio: +ratio.toFixed(2), need, size: +size.toFixed(1), color: cs.color });
          }
        }
        return { overflow: document.documentElement.scrollWidth - vw, bad: bad.slice(0, 6) };
      }, 360);
      overflow.push({ theme, scale, path, overflow: m.overflow });
      if (scale === 100) for (const b of m.bad) contrast.push({ theme, path, ...b });
    }
    await page.close();
  }
}
console.log(JSON.stringify({ overflow, contrast }, null, 1));
await browser.close();
