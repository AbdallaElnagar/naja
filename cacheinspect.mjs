import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', userDataDir: '/tmp/naja-profile', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.goto('https://naja-ten.vercel.app/', { waitUntil: 'networkidle2', timeout: 60000 });
await page.evaluate(() => navigator.serviceWorker.ready);
await new Promise((r) => setTimeout(r, 2500));
const info = await page.evaluate(async () => {
  const out = {};
  for (const name of await caches.keys()) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    out[name] = {
      total: keys.length,
      surahs: keys.filter((k) => /\/quran\/\d+$/.test(new URL(k.url).pathname)).length,
      pages: keys.filter((k) => /\/quran\/page\/\d+$/.test(new URL(k.url).pathname)).length,
      hasQuran2: await cache.match('/quran/2', { ignoreVary: true }).then(Boolean),
      hasAzkar: await cache.match('/azkar', { ignoreVary: true }).then(Boolean),
      hasPage3: await cache.match('/quran/page/3', { ignoreVary: true }).then(Boolean),
      sample: keys.slice(0, 5).map((k) => new URL(k.url).pathname),
    };
  }
  return out;
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
