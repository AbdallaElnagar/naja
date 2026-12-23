import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

// 1) privacy bullet text
await page.goto('https://naja-ten.vercel.app/privacy', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 600));
const privacy = await page.evaluate(() => {
  const sections = [...document.querySelectorAll('section')];
  const who = sections.find((s) => s.textContent.includes('مين بيشوف البيانات'));
  const items = who ? [...who.querySelectorAll('li')].map((li) => li.innerText) : [];
  return items;
});

// 2) developer hint at 130%
await page.evaluateOnNewDocument(() => localStorage.setItem('naja-text-scale', '130'));
await page.goto('https://naja-ten.vercel.app/settings', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 900));
const dev = await page.evaluate(() => {
  const rows = [...document.querySelectorAll('div')].filter((d) => d.textContent.trim().startsWith('التعريف بالمطور'));
  const row = rows[rows.length - 1];
  if (!row) return null;
  const hint = [...row.querySelectorAll('span')].find((s) => s.className.includes('text-xs') && s.textContent.trim().length > 2);
  if (!hint) return null;
  const cs = getComputedStyle(hint);
  return {
    text: hint.innerText,
    letterSpacing: cs.letterSpacing, wordSpacing: cs.wordSpacing, fontFamily: cs.fontFamily,
    fontFeatureSettings: cs.fontFeatureSettings, textRendering: cs.textRendering,
    fontSize: cs.fontSize, transform: cs.transform, webkitTextStroke: cs.webkitTextStrokeWidth,
  };
});

// 3) bottom padding vs tab bar
await page.evaluate(() => localStorage.setItem('naja-text-scale', '100'));
await page.goto('https://naja-ten.vercel.app/settings', { waitUntil: 'networkidle2', timeout: 60000 });
await new Promise((r) => setTimeout(r, 900));
const bottom = await page.evaluate(() => {
  const nav = document.querySelector('nav');
  const footer = document.querySelector('footer');
  const main = document.querySelector('main');
  const navTop = nav ? nav.getBoundingClientRect().top : null;
  const footerRect = footer ? footer.getBoundingClientRect() : null;
  return {
    navTop,
    mainPaddingBottom: main ? getComputedStyle(main).paddingBottom : null,
    mainBottom: main ? main.getBoundingClientRect().bottom : null,
    docScroll: document.documentElement.scrollHeight,
    viewport: window.innerHeight,
    lastRowHidden: footerRect && navTop ? footerRect.bottom > navTop && footerRect.top < navTop : null,
  };
});
console.log(JSON.stringify({ privacy, dev, bottom }, null, 1));
await browser.close();
