// People a street's painter puts into the scenery itself: Pell at his boat, an elder in a tank, a Warden in the air.
// The scenery becomes one flat sheet behind the lit scene, so nobody may be painted on it: whoever is asked for while
// `open` is held here, and stood up with everyone else once the street has been handed over.

const held: Array<() => void> = [];
export const early = {
  open: false,
  start(want: boolean): void {
    held.length = 0;
    this.open = want;
  },
  /** True if they were held, and the caller should not draw them. */
  hold(again: () => void): boolean {
    if (!this.open) return false;
    held.push(again);
    return true;
  },
  /** The street is handed over: bring them on. */
  release(): void {
    this.open = false;
    for (const f of held) f();
    held.length = 0;
  },
};
