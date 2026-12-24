'use client';

import * as React from 'react';
import { DEFAULT_SETTINGS, ensureChannels, isNativeApp, permissionGranted, refreshWidgets, scheduleAll, type NativeSettings } from '@/lib/native-notifications';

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
    void (async () => {
      // A launcher keeps the old widget binding after an update; redrawing here
      // is what turns the empty box back into the prayer times.
      try {
        await refreshWidgets();
      } catch {
        /* no widget, or no bridge: nothing to repair */
      }
      // The channels come first and do not depend on permission: a channel that
      // was never created cannot receive an alert, and Android drops it silently.
      try {
        await ensureChannels();
      } catch {
        /* no bridge: the notifications screen can retry by hand */
      }
      try {
        if (!(await permissionGranted())) return;
        let settings = DEFAULT_SETTINGS;
        try {
          const raw = window.localStorage.getItem(KEY);
          if (raw) settings = { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<NativeSettings>) };
        } catch {
          /* defaults are fine */
        }
        await scheduleAll(settings);
      } catch {
        /* the notifications screen still lets the user retry by hand */
      }
    })();
  }, []);

  return null;
}
