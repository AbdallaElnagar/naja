/** Reading sizes 1-6: the CSS variables the reader and the mushaf both use. */
export const QURAN_SCALE: Record<number, { size: string; lineHeight: string }> = {
  1: { size: '24px', lineHeight: '40px' },
  2: { size: '28px', lineHeight: '46px' },
  3: { size: '32px', lineHeight: '54px' },
  4: { size: '38px', lineHeight: '64px' },
  5: { size: '44px', lineHeight: '74px' },
  6: { size: '52px', lineHeight: '88px' },
};

export const QURAN_SCALE_KEY = 'naja-quran-scale';

/** Writes one step of the scale to the document and remembers it on the device. */
export function applyQuranScale(step: number) {
  const entry = QURAN_SCALE[step];
  if (!entry) return;
  document.documentElement.style.setProperty('--quran-font-size', entry.size);
  document.documentElement.style.setProperty('--quran-line-height', entry.lineHeight);
  try {
    window.localStorage.setItem(QURAN_SCALE_KEY, String(step));
  } catch {
    /* storage can be unavailable in private mode */
  }
}

export function storedQuranScale(): number {
  try {
    const stored = Number(window.localStorage.getItem(QURAN_SCALE_KEY) ?? '3');
    return stored >= 1 && stored <= 6 ? stored : 3;
  } catch {
    return 3;
  }
}
