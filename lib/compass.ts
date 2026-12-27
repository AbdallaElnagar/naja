'use client';

/**
 * Compass heading for the qibla screen.
 *
 * Inside the Android app the heading comes from the native rotation-vector
 * sensor (NajaSystem.startCompass): WebView `deviceorientation` there is
 * unreliable — the absolute event may never fire and the plain event's
 * alpha is relative to wherever the device happened to point, so a dial
 * driven by it points at a made-up north. The native side also applies
 * magnetic declination, so the heading is true north like the bearing.
 *
 * On the web the caller falls back to deviceorientation (see qibla-client).
 */
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isNativeApp } from '@/lib/native-notifications';
import { withTimeout } from '@/lib/native-timeout';

export type CompassReading = {
  /** True-north heading of the top of the device, 0..360. */
  heading: number;
  /** SensorManager accuracy: 0 unreliable, 1 low, 2 medium, 3 high. */
  accuracy: number;
};

type NajaCompassPlugin = {
  startCompass: (options: { lat: number; lon: number }) => Promise<{ available: boolean; sensor: string }>;
  stopCompass: () => Promise<void>;
  addListener: (
    eventName: 'compass',
    listener: (reading: CompassReading) => void,
  ) => Promise<PluginListenerHandle>;
};

let proxy: NajaCompassPlugin | null = null;
function plugin(): NajaCompassPlugin {
  proxy ??= registerPlugin<NajaCompassPlugin>('NajaSystem');
  return proxy;
}

/**
 * Starts the native compass. Returns a stop function, or null when there is
 * no native sensor (web, or an older build without startCompass) and the
 * caller should try the web orientation events instead.
 */
export async function startNativeCompass(
  place: { lat: number; lon: number },
  onReading: (reading: CompassReading) => void,
): Promise<(() => void) | null> {
  if (!isNativeApp()) return null;
  let handle: PluginListenerHandle | undefined;
  try {
    handle = await plugin().addListener('compass', onReading);
    const result = await withTimeout(plugin().startCompass(place), 6000, 'startCompass');
    if (!result?.available) throw new Error('no compass sensor');
  } catch {
    await handle?.remove().catch(() => {});
    return null;
  }
  return () => {
    void handle?.remove().catch(() => {});
    void plugin().stopCompass().catch(() => {});
  };
}

export { headingDelta, smoothHeading, unwrapRotation } from '@/lib/compass-math';
