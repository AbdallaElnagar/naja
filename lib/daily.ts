/**
 * Deterministic "of the day" selection. Nothing is authored: the day only picks
 * which sourced row to show, by a stable index over the imported data.
 */
export function dayIndex(total: number, date = new Date()): number {
  if (total <= 0) return 0;
  const iso = date.toISOString().slice(0, 10);
  const days = Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86400000);
  return ((days % total) + total) % total;
}

export function todayIso(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
