import puppeteer from 'puppeteer-core';
import pg from 'pg';
import { readFileSync } from 'node:fs';
const BASE = 'https://naja-ten.vercel.app';
const svc = readFileSync('/home/sandbox/.vault/supabase-naja-service-role-key-d748cd/password', 'utf8').trim();
const pw = readFileSync('/home/sandbox/.vault/naja-supabase-db-d29091/password', 'utf8').trim();
const dbUser = readFileSync('/home/sandbox/.vault/naja-supabase-db-d29091/username', 'utf8').trim();
const db = new pg.Client({ connectionString: `postgresql://${encodeURIComponent(dbUser)}:${encodeURIComponent(pw)}@aws-1-eu-central-1.pooler.supabase.com:5432/postgres`, ssl: { rejectUnauthorized: false } });
await db.connect();
const cronKey = (await db.query("select value from public.app_secrets where key='cron_key'")).rows[0].value;

const email = `naja-e2e-${Date.now()}@naja.test`;
const created = await fetch('https://tugpdatobgwvxodefzmm.supabase.co/auth/v1/admin/users', {
  method: 'POST',
  headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'content-type': 'application/json' },
  body: JSON.stringify({ email, password: 'NajaTest!2026xyz', email_confirm: true }),
}).then((r) => r.json());
console.log('test user', created.id ? 'created' : JSON.stringify(created).slice(0, 120));

const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await b.defaultBrowserContext().overridePermissions(BASE, ['notifications']);
await page.goto(`${BASE}/auth/sign-in`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.type('input[type=email]', email);
await page.type('input[type=password]', 'NajaTest!2026xyz');
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 60000 }).catch(() => {}), page.click('form button[type=submit]')]);
await page.goto(`${BASE}/notifications`, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 1200));
await page.evaluate(() => { window.__pushes = []; navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.type === 'naja-push') window.__pushes.push(e.data.payload); }); });
await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.textContent.includes('شغّل الإشعارات'))?.click());
await new Promise((r) => setTimeout(r, 4000));
console.log('enabled:', await page.evaluate(() => document.body.innerText.includes('الإشعارات شغالة')));

// make the morning reminder due right now, in Cairo time
const cairo = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const [h, m] = cairo.split(':').map(Number);
const dueMinutes = h * 60 + m - 1;
const due = `${String(Math.floor(dueMinutes / 60)).padStart(2, '0')}:${String(dueMinutes % 60).padStart(2, '0')}`;
const prefs = await page.evaluate(async (time) => {
  const r = await fetch('/api/notifications/prefs', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: true, morning: true, morning_time: time, evening: false, sleep: false, adhan: false, quiet_hours: false }) });
  return r.status;
}, due);
console.log('prefs updated:', prefs, 'morning_time set to Cairo now-1min');

const cronRes = await fetch(`${BASE}/api/cron/notifications?key=${cronKey}`);
console.log('cron:', cronRes.status, JSON.stringify(await cronRes.json()));
await new Promise((r) => setTimeout(r, 6000));
const pushes = await page.evaluate(() => window.__pushes);
console.log('pushes received by the open tab:', JSON.stringify(pushes));
const logs = await db.query('select kind, dedupe_key, ok, detail from public.notification_log where user_id=$1', [created.id]);
console.log('log rows:', JSON.stringify(logs.rows));
const second = await fetch(`${BASE}/api/cron/notifications?key=${cronKey}`);
console.log('second cron run (dedupe):', JSON.stringify(await second.json()));
await page.screenshot({ path: '/downloads/naja-notify/05-e2e.png' });
await b.close();
await fetch(`https://tugpdatobgwvxodefzmm.supabase.co/auth/v1/admin/users/${created.id}`, { method: 'DELETE', headers: { apikey: svc, Authorization: `Bearer ${svc}` } });
const left = await db.query('select (select count(*) from public.push_subscriptions)::int subs, (select count(*) from public.notification_prefs)::int prefs, (select count(*) from public.notification_log)::int logs');
console.log('after cleanup:', JSON.stringify(left.rows[0]));
await db.end();
