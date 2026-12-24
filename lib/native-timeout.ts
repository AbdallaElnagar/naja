/**
 * Native calls must always answer. A Capacitor plugin that is missing, or a
 * bridge that stops replying, leaves the promise pending forever — the screen
 * then shows a spinner that never ends and the user cannot tell what happened.
 * Every call goes through here so a stuck bridge becomes a visible error.
 */
export class NativeTimeout extends Error {
  constructor(label: string, ms: number) {
    super(`${label} did not answer within ${ms}ms`);
    this.name = 'NativeTimeout';
  }
}

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new NativeTimeout(label, ms)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
