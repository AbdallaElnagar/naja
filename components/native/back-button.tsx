'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { backAction } from '@/lib/back-navigation';
import { isNativeApp } from '@/lib/native-notifications';

/**
 * Android hardware/gesture back inside the app: walk the in-app history,
 * fall back to home for a cold-opened screen, exit only from home.
 * No-op on the web, where the browser owns the back button.
 */
export function BackButton() {
  const router = useRouter();
  const routerRef = React.useRef(router);
  routerRef.current = router;
  React.useEffect(() => {
    if (!isNativeApp()) return;
    let remove: (() => Promise<void>) | undefined;
    let cancelled = false;
    void (async () => {
      const { App } = await import('@capacitor/app');
      const handle = await App.addListener('backButton', ({ canGoBack }) => {
        const action = backAction(canGoBack, window.location.pathname);
        if (action === 'back') window.history.back();
        else if (action === 'home') routerRef.current.push('/');
        else void App.exitApp();
      });
      if (cancelled) void handle.remove();
      else remove = () => handle.remove();
    })().catch(() => {
      /* older build without the App plugin: Android keeps its default */
    });
    return () => {
      cancelled = true;
      void remove?.();
    };
  }, []);

  return null;
}
