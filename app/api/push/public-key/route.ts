import { NextResponse } from 'next/server';
import { vapidKeys } from '@/lib/push/vapid';

export const dynamic = 'force-dynamic';

/** The public half of the VAPID pair. The private half never leaves the server. */
export async function GET() {
  try {
    const { publicKey } = await vapidKeys();
    return NextResponse.json({ key: publicKey });
  } catch {
    return NextResponse.json({ error: 'push_unavailable' }, { status: 503 });
  }
}
