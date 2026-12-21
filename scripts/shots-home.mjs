import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage']});
const out = '/downloads/naja-phase1';

// 1. home, first visit (no location, no history)
let p = await b.newPage();
await p.setViewport({width:1280,height:1200,deviceScaleFactor:1.5});
await p.goto('http://127.0.0.1:3000/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,600));
console.log('FIRST VISIT:', JSON.stringify(await p.evaluate(() => ({
  title: document.querySelector('h1')?.innerText,
  cta: document.querySelector('main a[href="/quran"]')?.innerText.replace(/\n/g,' '),
  verseLen: document.querySelector('.quran-text')?.innerText.length,
  hadithGrade: Array.from(document.querySelectorAll('span')).find(s=>['صحيح','حسن'].includes(s.innerText))?.innerText,
  prayerCta: document.querySelector('a[href="/prayer-times"]')?.innerText.replace(/\n/g,' '),
}))));
await p.screenshot({path:`${out}/12-home-first-visit.png`});
await p.close();

// 2. after reading + setting a location
p = await b.newPage();
await p.setViewport({width:1280,height:1200,deviceScaleFactor:1.5});
await p.evaluateOnNewDocument(() => {
  localStorage.setItem('naja-place', JSON.stringify({lat:30.0444,lon:31.2357,label:'القاهرة',timezone:'Africa/Cairo'}));
  localStorage.setItem('naja-method','Egyptian');
});
await p.goto('http://127.0.0.1:3000/quran/2',{waitUntil:'networkidle0'});
await p.evaluate(() => window.scrollTo(0, 3000));
await new Promise(r=>setTimeout(r,1200));
const saved = await p.evaluate(() => localStorage.getItem('naja-last-read'));
console.log('LAST READ STORED:', saved);
await p.goto('http://127.0.0.1:3000/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,1500));
console.log('RETURN VISIT:', JSON.stringify(await p.evaluate(() => ({
  cta: document.querySelector('main a[href^="/quran/"]')?.innerText.replace(/\n/g,' '),
  ctaHref: document.querySelector('main a[href^="/quran/"]')?.getAttribute('href'),
  prayerTimes: Array.from(document.querySelectorAll('li')).map(li=>li.innerText.replace(/\n/g,' ')).slice(0,5),
}))));
await p.screenshot({path:`${out}/13-home-returning.png`});
await p.close();

// 3. English UI
p = await b.newPage();
await p.setViewport({width:1280,height:1200,deviceScaleFactor:1.5});
await p.evaluateOnNewDocument(() => { document.cookie = 'naja-locale=en; path=/'; });
await p.goto('http://127.0.0.1:3000/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,600));
console.log('EN:', JSON.stringify(await p.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, h1: document.querySelector('h1')?.innerText }))));
await p.screenshot({path:`${out}/14-home-english.png`});
await p.close();

// 4. 404
p = await b.newPage();
await p.setViewport({width:1280,height:800,deviceScaleFactor:1.5});
const r = await p.goto('http://127.0.0.1:3000/quran/999',{waitUntil:'networkidle0'});
console.log('404 status:', r.status(), '| body:', (await p.evaluate(()=>document.querySelector('main')?.innerText.replace(/\n/g,' | '))));
await p.screenshot({path:`${out}/15-not-found.png`});
await b.close();
