/**
 * What the Android back button should do inside the app.
 *
 * Without a `@capacitor/app` backButton listener Android finishes the
 * activity on the first press, wherever the user is. With one, the press
 * walks the WebView/Next history first; a screen opened cold (widget tap,
 * App Link) has no history behind it, so back goes home instead of
 * dropping the user out of the app; only home with nothing behind it exits.
 */
export type BackAction = 'back' | 'home' | 'exit';

export function backAction(canGoBack: boolean, pathname: string): BackAction {
  if (canGoBack) return 'back';
  return pathname === '/' || pathname === '' ? 'exit' : 'home';
}
