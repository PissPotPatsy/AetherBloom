// Long work done a little at a time, so that no picture waits for it: the sound's (echoes, takes cut up, beds laid).

/** The next moment the page has nothing else to do; or soon, on a page that never has. */
export const breath = (): Promise<void> =>
  new Promise((on) => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(() => on(), { timeout: 50 });
    else setTimeout(on, 20);
  });

/** Work that stops for breath at each `yield`: so many milliseconds of it, and then the page has its turn. */
export async function inPieces<T>(work: Generator<void, T, void>, slice = 4): Promise<T> {
  for (;;) {
    await breath();
    const until = performance.now() + slice;
    do {
      const s = work.next();
      if (s.done) return s.value;
    } while (performance.now() < until);
  }
}

/** The same, all at once: on a page rendered ahead of time, where nobody is looking. */
export function atOnce<T>(work: Generator<void, T, void>): T {
  for (;;) {
    const s = work.next();
    if (s.done) return s.value;
  }
}
