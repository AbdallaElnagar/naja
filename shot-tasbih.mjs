import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const OUT='/downloads/naja-tasbih';
const TAG=process.env.TAG||'r2';
fs.mkdirSync(OUT,{recursive:true});
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--force-device-scale-factor=2']});
const p=await b.newPage();
await p.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
const BASE=process.env.BASE||'http://localhost:3100';
await p.goto(`${BASE}/tasbih`,{waitUntil:'networkidle0',timeout:90000});
await new Promise(r=>setTimeout(r,1200));
await p.screenshot({path:`${OUT}/${TAG}-01-before.png`});
const info=await p.evaluate(()=>{
  const q=(s)=>document.querySelector(s);
  const rect=(el)=>el?(({x,y,width,height})=>({x:Math.round(x),y:Math.round(y),w:Math.round(width),h:Math.round(height)}))(el.getBoundingClientRect()):null;
  const bead=q('.tasbih-bead');
  return {
    screen: rect(q('.tasbih-screen')),
    header: rect(q('.tasbih-screen > div')),
    card: rect(q('.tasbih-screen > div:nth-child(2)')),
    bead: rect(bead), beadTransform: bead?getComputedStyle(bead).transform:null,
    tap: rect(q('.tasbih-tap')),
    pills: [...document.querySelectorAll('.tasbih-screen > div:last-child button')].map(rect),
    number: q('.numerals-ltr')?.textContent,
    sub: document.querySelectorAll('.numerals-ltr')[1]?.textContent,
    headerHidden: getComputedStyle(document.querySelector('body > header')).display,
    tabs: getComputedStyle(document.querySelector('body > nav')).display,
    scrollH: document.documentElement.scrollHeight,
  };
});
console.log(JSON.stringify(info,null,1));
for(let i=0;i<5;i++){ await p.click('.tasbih-tap'); await new Promise(r=>setTimeout(r,320)); }
await new Promise(r=>setTimeout(r,500));
await p.screenshot({path:`${OUT}/${TAG}-02-after5.png`});
console.log(JSON.stringify(await p.evaluate(()=>({
  number: document.querySelectorAll('.numerals-ltr')[0]?.textContent,
  sub: document.querySelectorAll('.numerals-ltr')[1]?.textContent,
  beadTransform: getComputedStyle(document.querySelector('.tasbih-bead')).transform,
})),null,1));
// light mode
await p.evaluate(()=>localStorage.setItem('naja-theme','light'));
await p.reload({waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,1000));
await p.screenshot({path:`${OUT}/${TAG}-03-light.png`});
// picker sheet
await p.evaluate(()=>document.querySelectorAll('.tasbih-screen > div:last-child button')[0].click());
await new Promise(r=>setTimeout(r,600));
await p.screenshot({path:`${OUT}/${TAG}-04-picker.png`});
await p.evaluate(()=>localStorage.removeItem('naja-theme'));
await p.reload({waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,900));
await p.screenshot({path:`${OUT}/${TAG}-05-dark-again.png`});
await p.evaluate(()=>document.querySelectorAll('.tasbih-screen > div:last-child button')[0].click());
await new Promise(r=>setTimeout(r,600));
await p.screenshot({path:`${OUT}/${TAG}-06-picker-dark.png`});
await b.close();
