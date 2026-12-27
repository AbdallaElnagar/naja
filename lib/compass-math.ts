/** Pure heading arithmetic for the qibla dial (see lib/compass.ts). */

/** Shortest signed turn from one heading to another, -180..180. */
export function headingDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

/**
 * One smoothing step toward the measured heading along the shortest arc, so
 * sensor jitter does not shake the dial and crossing north (359 -> 1) does
 * not swing it the long way round.
 */
export function smoothHeading(current: number | null, measured: number, factor = 0.25): number {
  if (current === null) return ((measured % 360) + 360) % 360;
  return (((current + headingDelta(current, measured) * factor) % 360) + 360) % 360;
}

/**
 * The dial rotation nearest the previous one that shows `target`, so a CSS
 * transition animates the short way across the 0/360 seam instead of
 * spinning almost a full turn.
 */
export function unwrapRotation(previous: number, target: number): number {
  return previous + headingDelta(previous, target);
}
