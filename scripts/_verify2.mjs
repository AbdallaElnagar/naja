import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome', headless:'new', args:['--no-sandbox','--disable-dev-shm-usage']});
const out='/downloads/naja-phase1';
// EN home
let p = await b.newPage();
await p.setViewport({width:1280,height:1200,deviceScaleFactor:1.5});
await p.setCookie({name:'naja-locale', value:'en', domain:'127.0.0.1', path:'/'});
await p.goto('http://127.0.0.1:3000/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,500));
console.log('EN home:', JSON.stringify(await p.evaluate(()=>({lang:document.documentElement.lang,dir:document.documentElement.dir,h1:document.querySelector('h1')?.innerText.slice(0,60),nav:Array.from(document.querySelectorAll('header nav a')).map(a=>a.innerText).join(' / ')}))));
await p.screenshot({path:`${out}/14-home-english.png`});
await p.close();
// AR home
p = await b.newPage();
await p.setViewport({width:1280,height:1200,deviceScaleFactor:1.5});
await p.setCookie({name:'naja-locale', value:'ar', domain:'127.0.0.1', path:'/'});
await p.evaluateOnNewDocument(()=>localStorage.setItem('naja-place', JSON.stringify({lat:30.0444,lon:31.2357,label:'القاهرة',timezone:'Africa/Cairo'})));
await p.goto('http://127.0.0.1:3000/quran/2',{waitUntil:'networkidle0'});
await p.evaluate(()=>window.scrollTo(0,4000));
await new Promise(r=>setTimeout(r,1200));
await p.goto('http://127.0.0.1:3000/',{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,1500));
await p.screenshot({path:`${out}/13-home-returning.png`});
console.log('AR returning:', JSON.stringify(await p.evaluate(()=>({cta:document.querySelector('main a[href^="/quran/"]')?.innerText.replace(/\n/g,' '),href:document.querySelector('main a[href^="/quran/"]')?.getAttribute('href')}))));
await p.close();
// 404 status
p = await b.newPage();
const r = await p.goto('http://127.0.0.1:3000/quran/999',{waitUntil:'networkidle0'});
console.log('404 status:', r.status());
await p.screenshot({path:`${out}/15-not-found.png`});
await p.close();
// loading skeleton (slow the route? capture immediately after navigation)
p = await b.newPage();
await p.setViewport({width:1280,height:800,deviceScaleFactor:1.5});
await p.setRequestInterception(true);
let captured = false;
p.on('request', req => { if (!captured && req.url().includes('/quran/3')) { captured = true; setTimeout(()=>req.continue(), 1500); } else req.continue(); });
p.goto('http://127.0.0.1:3000/quran/3').catch(()=>{});
await new Promise(r=>setTimeout(r,700));
await p.screenshot({path:`${out}/16-loading-skeleton.png`});
await b.close();
