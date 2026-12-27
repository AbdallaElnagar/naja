import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { serviceClient } from '@/lib/supabase-server';
import { sendToUser } from '@/lib/push/send';
import { dueFor, type Prefs } from '@/lib/notifications/schedule';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function secretEq(a:string|undefined,b:string|undefined){if(!a||!b)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
async function authorized(request: Request) {
  const match = /^Bearer\s+(\S{1,512})$/.exec(request.headers.get('authorization') ?? '');
  const bearer = match?.[1];
  if (!bearer) return false;
  if (secretEq(bearer, process.env.CRON_SECRET)) return true;
  // The stored cron_key is 64 hex chars (migration 0020). Anything else is
  // not worth a database lookup: unauthenticated callers must not be able to
  // turn every guess into a service-role query.
  if (!/^[0-9a-f]{64}$/i.test(bearer)) return false;
  const supabase = serviceClient();
  const { data } = await supabase.from('app_secrets').select('value').eq('key', 'cron_key').maybeSingle();
  return secretEq(bearer, data?.value as string|undefined);
}
export async function GET(request: Request) {
  if (!(await authorized(request))) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const supabase = serviceClient();
  const now = new Date();

  const { data: prefsRows, error } = await supabase.from('notification_prefs').select('*').eq('enabled', true);
  if (error) return NextResponse.json({ error: 'prefs_unreadable' }, { status: 500 });

  const rows = (prefsRows ?? []) as (Prefs & { user_id: string })[];
  if (!rows.length) return NextResponse.json({ checked: 0, sent: 0 });

  const ids = rows.map((row) => row.user_id);
  const { data: prayerRows } = await supabase
    .from('prayer_preferences')
    .select('user_id,latitude,longitude,manual_city,prayer_calculation_methods(key),asr_madhab')
    .in('user_id', ids);

  const prayerByUser = new Map<string, { latitude: number | null; longitude: number | null; method: string | null; madhab: 'shafi' | 'hanafi' }>();
  for (const row of (prayerRows ?? []) as unknown as {
    user_id: string;
    latitude: number | string | null;
    longitude: number | string | null;
    asr_madhab: 'shafi' | 'hanafi' | null;
    prayer_calculation_methods: { key: string } | { key: string }[] | null;
  }[]) {
    const method = Array.isArray(row.prayer_calculation_methods) ? row.prayer_calculation_methods[0] : row.prayer_calculation_methods;
    prayerByUser.set(row.user_id, {
      latitude: row.latitude == null ? null : Number(row.latitude),
      longitude: row.longitude == null ? null : Number(row.longitude),
      method: method?.key ?? null,
      madhab: row.asr_madhab === 'hanafi' ? 'hanafi' : 'shafi',
    });
  }

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
    const { user_id: userId, ...prefs } = row;
    const due = dueFor({ user_id: userId, prefs: prefs as Prefs, prayer: prayerByUser.get(userId) ?? null }, now);
    for (const item of due) {
      // The unique (user_id, dedupe_key) is the lock: a second run the same day
      // loses the insert and never sends.
      const { error: logError } = await supabase
        .from('notification_log')
        .insert({ user_id: userId, kind: item.kind, dedupe_key: item.dedupe, ok: false });
      if (logError) {
        skipped += 1;
        continue;
      }
      const result = await sendToUser(userId, { title: item.title, body: item.body, url: item.url, tag: item.dedupe });
      await supabase
        .from('notification_log')
        .update({ ok: result.sent > 0, detail: JSON.stringify(result) })
        .eq('user_id', userId)
        .eq('dedupe_key', item.dedupe);
      if (result.sent > 0) sent += 1;
      else failed += 1;
    }
  }

  return NextResponse.json({ checked: rows.length, sent, skipped, failed });
}

/** pg_net posts to this route; it runs the same check as the GET. */
export const POST = GET;
