'use client';

import * as React from 'react';
import { isNativeApp } from '@/lib/native-notifications';
import { NativeNotifications } from '@/components/notifications/native-notifications';
import { NotificationsClient } from '@/components/notifications/notifications-client';

/**
 * Two different things share this page. Inside the Android app the phone
 * schedules the alerts itself, so the browser version — permission prompts,
 * service workers, "open this in Chrome" — is not just unhelpful, it is wrong.
 * The native screen renders instead, and nothing about a browser reaches it.
 */
export function NotificationsSwitch({
  locale,
  signedIn,
  labels,
}: {
  locale: 'ar' | 'en';
  signedIn: boolean;
  labels: Record<string, string>;
}) {
  const [native, setNative] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    setNative(isNativeApp());
  }, []);

  // Hold the screen for one frame: flashing the browser text inside the app is
  // exactly the bug this exists to remove.
  if (native === null) return <div className="min-h-40" />;

  if (native) return <NativeNotifications locale={locale} />;

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-title font-semibold">{locale === 'ar' ? 'الإشعارات' : 'Notifications'}</h1>
      </div>
      <NotificationsClient signedIn={signedIn} locale={locale} labels={labels} />
    </>
  );
}
