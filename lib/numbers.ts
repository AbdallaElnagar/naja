/** Numbers are always Latin digits in both locales, on the server and in the browser. */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
