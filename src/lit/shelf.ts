// Places that were built and may be come back to: a street left and entered again, the same street at another hour. The
// chip holds them (gl.ts) and decides how many there is room for; this remembers which is which, and what can no
// longer be had is built again.

import type { Mesh } from './gl';

/** Work that can be put down between any two of its steps. */
export type Steps<T> = Generator<void, T, void>;
/** All of it at once, for whoever can't wait. */
export function atOnce<T>(g: Steps<T>): T {
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

export class Shelf<T extends { key: string; mesh: Mesh }> {
  private all = new Map<string, T>();
  private last: T | null = null;
  get(key: string): T | null {
    // (Asked for every frame, and nearly always for the same one.)
    if (this.last?.key === key && !this.last.mesh.gone) return this.last;
    const it = this.all.get(key);
    if (!it) return null;
    this.all.delete(key);
    if (it.mesh.gone) return null;
    this.all.set(key, it);
    return (this.last = it);
  }
  put(it: T): T {
    for (const [k, v] of this.all) if (v.mesh.gone) this.all.delete(k);
    this.all.set(it.key, it);
    return (this.last = it);
  }
}
