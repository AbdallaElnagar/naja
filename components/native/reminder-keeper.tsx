'use client';

import * as React from 'react';
import { DEFAULT_SETTINGS, ensureChannels, isNativeApp, normalizeSettings, permissionGranted, refreshWidgets, scheduleAll, syncWidgetPrefs } from '@/lib/native-notifications';
import { subscribePlace } from '@/lib/place-store';

const KEY = 'naja-native-reminders';

/**
 * Keeps the week topped up. The phone holds what was scheduled, but a week of
 * prayers runs out, and a reinstall or a cleared queue would leave nothing
 * behind. Opening the app quietly re-schedules whatever is switched on — no
 * prompt, no screen, nothing for the user to do.
 */
export function ReminderKeeper() {
  React.useEffect(() => {
    if (!isNativeApp()) return;
    // Mirror the web place/method/madhab into the native prefs the widgets
    // read — on open, and again whenever any screen changes them (city pick,
    // GPS fix, method or madhab switch). Saving redraws the widgets, which
    // also repairs a stale launcher binding after an update.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const syncWidgets = () => {
      void syncWidgetPrefs().catch(async () => {
        // Older app build without saveWidgetPrefs: at least redraw.
        try {
          await refreshWidgets();
        } catch {
          /* no widget, or no bridge: nothing to repair */
        }
      });
    };
    syncWidgets();
    const unsubscribe = subscribePlace(() => {
      // One settings change can write place, method and madhab back to back.
      clearTimeout(timer);
      timer = setTimeout(syncWidgets, 300);
    });
    void (async () => {
      // The channels come first and do not depend on permission: a channel that
      // was never created cannot receive an alert, and Android drops it silently.
      let settings = DEFAULT_SETTINGS;
      try {
        const raw = window.localStorage.getItem(KEY);
        if (raw) settings = normalizeSettings(JSON.parse(raw));
      } catch {
        /* defaults are fine */
      }
      try {
        await ensureChannels(settings);
      } catch {
        /* no bridge: the notifications screen can retry by hand */
      }
      try {
        if (!(await permissionGranted())) return;
        await scheduleAll(settings);
      } catch {
        /* the notifications screen still lets the user retry by hand */
      }
    })();
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  return null;
}
