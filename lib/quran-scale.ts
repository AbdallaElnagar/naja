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
  document.documentElement.style.setProperty('--quran-scale', String(STEP_PERCENT[step] / 100));
  try {
    window.localStorage.setItem(QURAN_SCALE_KEY, String(step));
  } catch {
    /* storage can be unavailable in private mode */
  }
}

export function storedQuranScale(): number {
  const percent = storedQuranPercent();
  let best = 3;
  for (const [step, value] of Object.entries(STEP_PERCENT)) {
    if (Math.abs(value - percent) < Math.abs(STEP_PERCENT[best] - percent)) best = Number(step);
  }
  return best;
}

/** Font size as a percentage (70-200), the drawer's control. 100% is the
 * 32px reader default; the old 1-6 steps map onto the same storage. */
const STEP_PERCENT: Record<number, number> = { 1: 75, 2: 90, 3: 100, 4: 120, 5: 140, 6: 160 };

export function storedQuranPercent(): number {
  try {
    const stored = Number(window.localStorage.getItem(QURAN_SCALE_KEY) ?? '100');
    if (stored >= 1 && stored <= 6) return STEP_PERCENT[stored];
    return Math.min(200, Math.max(70, Math.round(stored / 10) * 10 || 100));
  } catch {
    return 100;
  }
}

export function applyQuranPercent(percent: number) {
  const clamped = Math.min(200, Math.max(70, percent));
  document.documentElement.style.setProperty('--quran-font-size', `${(32 * clamped) / 100}px`);
  document.documentElement.style.setProperty('--quran-line-height', `${(54 * clamped) / 100}px`);
  // The 15-line mushaf page scales from this (then fits itself to the frame).
  document.documentElement.style.setProperty('--quran-scale', String(clamped / 100));
  try {
    window.localStorage.setItem(QURAN_SCALE_KEY, String(clamped));
  } catch {
    /* storage can be unavailable in private mode */
  }
}
