/** In the bundled native app the UI is local; account/sync APIs live on the site. */
export function apiUrl(path: string): string {
  if (typeof window !== 'undefined') {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap?.isNativePlatform?.()) return `https://naja-ten.vercel.app${path}`;
  }
  return path;
}
