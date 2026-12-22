import { serviceClient } from '../supabase-server';
import { pushApi } from './vapid';

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

export type SendResult = { sent: number; removed: number; failed: number };

/** Sends one notification to every device the user registered. */
export async function sendToUser(userId: string, payload: PushPayload): Promise<SendResult> {
  const supabase = serviceClient();
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('id,endpoint,p256dh,auth')
    .eq('user_id', userId);

  const result: SendResult = { sent: 0, removed: 0, failed: 0 };
  if (!subs?.length) return result;

  const api = await pushApi();
  const body = JSON.stringify(payload);

  for (const sub of subs) {
    try {
      await api.sendNotification(
        { endpoint: sub.endpoint as string, keys: { p256dh: sub.p256dh as string, auth: sub.auth as string } },
        body,
        { TTL: 900, urgency: 'normal' },
      );
      result.sent += 1;
      await supabase
        .from('push_subscriptions')
        .update({ last_seen_at: new Date().toISOString(), failed_count: 0 })
        .eq('id', sub.id);
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      // 404/410 mean the browser dropped this subscription for good.
      if (status === 404 || status === 410) {
        await supabase.from('push_subscriptions').delete().eq('id', sub.id);
        result.removed += 1;
      } else {
        result.failed += 1;
      }
    }
  }

  return result;
}
