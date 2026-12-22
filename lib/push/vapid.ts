import webpush from 'web-push';
import { serviceClient } from '../supabase-server';

type Keys = { publicKey: string; privateKey: string };

let cached: Keys | null = null;

async function fromDatabase(): Promise<Keys | null> {
  const supabase = serviceClient();
  const { data } = await supabase.from('app_secrets').select('key,value').in('key', ['vapid_public', 'vapid_private']);
  const publicKey = data?.find((row) => row.key === 'vapid_public')?.value;
  const privateKey = data?.find((row) => row.key === 'vapid_private')?.value;
  return publicKey && privateKey ? { publicKey, privateKey } : null;
}

/**
 * The VAPID pair. Environment first (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY), and
 * when the deployment has none the server generates one pair once and keeps it
 * in `app_secrets`, a table only the service role can read. The private key
 * never leaves the server; the public half is handed to the browser because the
 * push protocol needs it to create a subscription.
 */
export async function vapidKeys(): Promise<Keys> {
  if (cached) return cached;

  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPublic && envPrivate) {
    cached = { publicKey: envPublic, privateKey: envPrivate };
    return cached;
  }

  const stored = await fromDatabase();
  if (stored) {
    cached = stored;
    return cached;
  }

  const generated = webpush.generateVAPIDKeys();
  const supabase = serviceClient();
  await supabase.from('app_secrets').upsert([
    { key: 'vapid_public', value: generated.publicKey },
    { key: 'vapid_private', value: generated.privateKey },
  ]);
  cached = generated as Keys;
  return cached;
}

export async function pushApi() {
  const keys = await vapidKeys();
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:hello@naja.app', keys.publicKey, keys.privateKey);
  return webpush;
}
