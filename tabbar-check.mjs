import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('https://naja-ten.vercel.app/settings', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 900));
const info = await page.evaluate(() => {
  const fixed = [...document.querySelectorAll('*')].filter((el) => {
    const cs = getComputedStyle(el);
    return cs.position === 'fixed' && el.getBoundingClientRect().height > 20 && el.getBoundingClientRect().bottom > window.innerHeight - 4;
  }).map((el) => ({ tag: el.tagName, cls: (el.className || '').toString().slice(0, 40), top: Math.round(el.getBoundingClientRect().top) }));
  return { fixed };
});
// scroll to the very bottom and measure the last content element against the tab bar
await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
await new Promise((r) => setTimeout(r, 600));
const atBottom = await page.evaluate(() => {
  const bar = [...document.querySelectorAll('*')].find((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.position === 'fixed' && r.height > 20 && r.bottom > window.innerHeight - 4;
  });
  const footer = document.querySelector('footer');
  const barTop = bar ? Math.round(bar.getBoundingClientRect().top) : null;
  const footerBottom = footer ? Math.round(footer.getBoundingClientRect().bottom) : null;
  return { barTop, footerBottom, clear: barTop !== null && footerBottom !== null ? footerBottom <= barTop : null, gap: barTop !== null && footerBottom !== null ? barTop - footerBottom : null };
});
await page.screenshot({ path: '/downloads/naja-settings/07-settings-bottom.png' });
console.log(JSON.stringify({ info, atBottom }));
await browser.close();
