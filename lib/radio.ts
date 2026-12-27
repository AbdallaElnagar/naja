'use client';

import { Capacitor, registerPlugin } from '@capacitor/core';

type RadioPlugin = {
  radioPlay(options: { stationId: string; title: string; urls: string[] }): Promise<void>;
  radioStop(): Promise<void>;
  radioStatus(): Promise<{ stationId?: string | null; title?: string | null; playing: boolean; loading: boolean; error?: string | null }>;
};

let proxy: RadioPlugin | null = null;
function plugin(): RadioPlugin {
  proxy ??= registerPlugin<RadioPlugin>('NajaSystem');
  return proxy;
}

export type RadioState = { stationId: string | null; playing: boolean; loading: boolean; error: boolean };

// Web fallback: one module-level element, so leaving the radio page (client
// navigation) does not stop the stream; Media Session gives OS controls.
let webAudio: HTMLAudioElement | null = null;
let webState: RadioState = { stationId: null, playing: false, loading: false, error: false };
const listeners = new Set<(state: RadioState) => void>();
function emit() { listeners.forEach((fn) => fn(webState)); }

export function onWebRadioState(fn: (state: RadioState) => void): () => void {
  listeners.add(fn);
  fn(webState);
  return () => listeners.delete(fn);
}

export async function playRadio(stationId: string, title: string, urls: string[]): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await plugin().radioPlay({ stationId, title, urls });
    return;
  }
  webAudio?.pause();
  webState = { stationId, playing: false, loading: true, error: false };
  emit();
  for (const url of urls) {
    const element = new Audio(url);
    webAudio = element;
    try {
      await element.play();
      webState = { stationId, playing: true, loading: false, error: false };
      emit();
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'نَجا' });
        navigator.mediaSession.setActionHandler('pause', () => void stopRadio());
        navigator.mediaSession.setActionHandler('stop', () => void stopRadio());
      }
      return;
    } catch { element.pause(); }
  }
  webState = { stationId: null, playing: false, loading: false, error: true };
  emit();
  throw new Error('stream unavailable');
}

export async function stopRadio(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await plugin().radioStop();
    return;
  }
  if (webAudio) {
    webAudio.pause();
    webAudio.removeAttribute('src');
    webAudio.load();
    webAudio = null;
  }
  webState = { stationId: null, playing: false, loading: false, error: false };
  emit();
}

export async function radioState(): Promise<RadioState> {
  if (Capacitor.isNativePlatform()) {
    const status = await plugin().radioStatus();
    return {
      stationId: status.stationId ?? null,
      playing: Boolean(status.playing),
      loading: Boolean(status.loading),
      error: Boolean(status.error),
    };
  }
  return webState;
}
