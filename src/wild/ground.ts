// Where there is something to stand on. A street is measured once, out of its own triangles, as it goes to the graphics
// chip: what is solid, how high the floor is, and every ridge, sill, post and step a small thing could land on. Nothing is
// guessed, so nothing floats or sinks, and a street built differently is measured differently.
//
// It is done a little at a time, over the first second or so somebody is there. (Nobody comes before that.)

import { MAT, Mesh, STRIDE } from '../lit/gl';

const DX = 0.05;
const DZ = 0.1;
/** The slices of height that are either solid or not (m), and how many. */
const DY = 0.1;
const LAYERS = 64;
const LOW = -0.2;
/** No higher than this is anything measured; and no deeper than FLOOR is it a floor. */
const FLOOR = -0.3;
/** How close together a wide face is felt: along the street, and up and back. (No spot is missed.) */
const STEP = 0.048;
const STEEP = 0.085;
const MOST = 2400;

export class Ground {
  readonly x1: number;
  private readonly nx: number;
  private readonly nz: number;
  /** Two words of thirty-two slices for each spot. */
  private readonly bits: Uint32Array;
  /** The lowest thing there that faces up, if it is a floor. */
  private readonly low: Float32Array;
  /** The highest thing there, exactly where it was felt, and whether it holds still. */
  private top: Float32Array | null;
  private topX: Float32Array | null;
  private topZ: Float32Array | null;
  private firm: Uint8Array | null;
  /** Flat places under something else: a sill, a step in a doorway, a beam. */
  private flat = new Float32Array(3 * 6000);
  private flats = 0;
  /** Everywhere a bird could stand: x, y, z of each. */
  readonly perch = new Float32Array(3 * MOST);
  perches = 0;
  done = false;
  private v: Float32Array | null;
  private i: Uint32Array | null;
  private readonly ni: number;
  private k = 0;
  private seed = 9731;

  constructor(m: Mesh, readonly x0: number, x1: number, readonly z0 = -7, readonly z1 = 0.5) {
    this.v = m.v;
    this.i = m.i;
    this.ni = m.ni;
    this.nx = Math.ceil((x1 - x0) / DX);
    this.nz = Math.ceil((z1 - z0) / DZ);
    this.x1 = x0 + this.nx * DX;
    const n = this.nx * this.nz;
    this.bits = new Uint32Array(n * 2);
    this.low = new Float32Array(n).fill(9);
    this.top = new Float32Array(n).fill(-9);
    this.topX = new Float32Array(n);
    this.topZ = new Float32Array(n);
    this.firm = new Uint8Array(n);
  }

  private dice(): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }

  /** Get on with it for so many milliseconds. True when it is all measured. */
  measure(ms: number): boolean {
    if (this.done) return true;
    const until = performance.now() + ms;
    const v = this.v!;
    const ix = this.i!;
    while (this.k < this.ni) {
      for (let q = 0; q < 200 && this.k < this.ni; q++, this.k += 3) this.feel(v, ix[this.k] * STRIDE, ix[this.k + 1] * STRIDE, ix[this.k + 2] * STRIDE);
      if (performance.now() > until) return false;
    }
    this.settle();
    this.v = this.i = null;
    this.top = this.topX = this.topZ = null;
    this.firm = null;
    this.flat = new Float32Array(0);
    return (this.done = true);
  }

  private feel(v: Float32Array, a: number, b: number, c: number): void {
    const { x0, x1, z0, z1 } = this;
    const ax = v[a], ay = v[a + 1], az = v[a + 2];
    const ex = v[b] - ax, ey = v[b + 1] - ay, ez = v[b + 2] - az;
    const fx = v[c] - ax, fy = v[c + 1] - ay, fz = v[c + 2] - az;
    if (Math.max(ax, ax + ex, ax + fx) < x0 || Math.min(ax, ax + ex, ax + fx) > x1 || Math.max(az, az + ez, az + fz) < z0 || Math.min(az, az + ez, az + fz) > z1) return;
    if (Math.max(ay, ay + ey, ay + fy) < FLOOR || Math.min(ay, ay + ey, ay + fy) > 6.2) return;
    // Which way it looks: how steep from its corners, up or down from how it is lit.
    const ny = ez * fx - ex * fz;
    const area = Math.hypot(ey * fz - ez * fy, ny, ex * fy - ey * fx) || 1e-9;
    const up = v[a + 4] + v[b + 4] + v[c + 4] > 0 ? Math.abs(ny) / area : 0;
    const mat = v[a + 12];
    // What sways, and what is hardly there, is in the way of being seen and no more than that.
    const firm = v[a + 14] >= 0.9 && v[a + 14] < 2 && v[b + 14] < 2 && v[c + 14] < 2 && mat !== MAT.flat && mat !== MAT.water;
    const n = Math.max(1, Math.min(120, Math.ceil(Math.max(Math.abs(ex) / STEP, Math.abs(ey) / STEEP, Math.abs(ez) / STEEP))));
    const l = Math.max(1, Math.min(120, Math.ceil(Math.max(Math.abs(fx) / STEP, Math.abs(fy) / STEEP, Math.abs(fz) / STEEP))));
    for (let p = 0; p <= n; p++) {
      const s = p / n;
      const most = Math.ceil(l * (1 - s));
      for (let q = 0; q <= most; q++) {
        const t = most ? (q / most) * (1 - s) : 0;
        this.put(ax + ex * s + fx * t, ay + ey * s + fy * t, az + ez * s + fz * t, up, firm, mat);
      }
    }
  }

  private put(x: number, y: number, z: number, up: number, firm: boolean, mat: number): void {
    if (x < this.x0 || x >= this.x1 || z < this.z0 || z >= this.z1 || y < FLOOR || y > 6.15) return;
    const at = Math.floor((x - this.x0) / DX) * this.nz + Math.floor((z - this.z0) / DZ);
    if (at >= this.low.length) return;
    const l = Math.max(0, Math.floor((y - LOW) / DY));
    this.bits[at * 2 + (l >> 5)] |= 1 << (l & 31);
    if (up > 0.7 && y < this.low[at] && (y < 0.25 || mat === MAT.earth)) this.low[at] = y;
    if (y > this.top![at]) {
      this.top![at] = y;
      this.topX![at] = x;
      this.topZ![at] = z;
      this.firm![at] = firm ? (up > 0.9 ? 2 : 1) : 0;
    }
    if (firm && up > 0.95 && y > 0.4 && y < 5.4 && this.dice() < 0.25) {
      const k = this.flats < 6000 ? this.flats++ : Math.floor(this.dice() * 6000);
      this.flat.set([x, y, z], k * 3);
    }
  }

  /** Out of all that was felt: the tops nothing beside them is higher than, and the flat places with room over them. */
  private settle(): void {
    const { nx, nz } = this;
    const top = this.top!;
    const add = (x: number, y: number, z: number): void => {
      // (Too many: any one of them makes way for it.)
      const k = this.perches < MOST ? this.perches++ : Math.floor(this.dice() * MOST);
      this.perch[k * 3] = x;
      this.perch[k * 3 + 1] = y;
      this.perch[k * 3 + 2] = z;
    };
    const room = (x: number, y: number, z: number): boolean => {
      for (let q = -1; q <= 1; q++) for (let h = y + 0.13; h < y + 0.42; h += DY) if (this.solid(x + q * DX * 1.5, h, z)) return false;
      return true;
    };
    for (let a = 2; a + 2 < nx; a++) for (let b = 1; b + 1 < nz; b++) {
      const at = a * nz + b;
      const y = top[at];
      if (y < 0.4 || y > 5.4 || !this.firm![at]) continue;
      let ok = true;
      let held = 0;
      for (let p = -1; p <= 1 && ok; p++) for (let q = -1; q <= 1; q++) {
        if (!p && !q) continue;
        const o = top[at + p * nz + q];
        if (o > y + 0.025) {
          ok = false;
          break;
        }
        if (o > y - 0.06) held++;
      }
      // (Nor climbing on to one side: the edge of a gable is no place to sit.)
      if (top[at + 2 * nz] > y + 0.03 || top[at - 2 * nz] > y + 0.03) ok = false;
      // (A point with nothing by it is a spike; a sloping side has something higher next to it.)
      if (ok && (held > 0 || this.firm![at] === 2)) add(this.topX![at], y, this.topZ![at]);
    }
    for (let k = 0; k < this.flats; k++) {
      const x = this.flat[k * 3];
      const y = this.flat[k * 3 + 1];
      const z = this.flat[k * 3 + 2];
      if (room(x, y, z)) add(x, y, z);
    }
  }

  private spot(x: number, z: number): number {
    if (x < this.x0 || x >= this.x1 || z < this.z0 || z >= this.z1) return -1;
    return Math.min(this.nx - 1, Math.floor((x - this.x0) / DX)) * this.nz + Math.min(this.nz - 1, Math.floor((z - this.z0) / DZ));
  }
  /** Whether there is something just there. */
  solid(x: number, y: number, z: number): boolean {
    const at = this.spot(x, z);
    if (at < 0 || y < LOW) return false;
    const l = Math.floor((y - LOW) / DY);
    return l < LAYERS && (this.bits[at * 2 + (l >> 5)] & (1 << (l & 31))) !== 0;
  }
  /** How high the ground is there: 0, the ground under everything, if nothing has been laid on it. */
  floor(x: number, z: number): number {
    const at = this.spot(x, z);
    return at < 0 || this.low[at] > 8 ? 0 : this.low[at];
  }
  /** Whether somebody has laid a floor there at all. (Where the ground is water, that is where it is dry.) */
  laid(x: number, z: number): boolean {
    const at = this.spot(x, z);
    return at >= 0 && this.low[at] < 8;
  }
  /** Whether something so high, going along there, would have to go through something. */
  blocked(x: number, z: number, tall: number, deep = 0.08): boolean {
    for (let q = -deep; q <= deep + 1e-6; q += deep) {
      const y = this.floor(x, z + q);
      for (let h = y + 0.16; h < y + tall + 0.1; h += DY) if (this.solid(x, h, z + q)) return true;
    }
    return false;
  }
  /** Whether it can be seen from where we stand, with the eye so far along the street. */
  seen(x: number, y: number, z: number, camX: number): boolean {
    for (let q = z + 0.14; q < this.z1; q += DZ * 0.8) {
      const k = (q - z) / (14 - z);
      const u = x + (camX - x) * k;
      const h = y + (2.3 - y) * k;
      // (The floor itself, a finger under the line, is not in the way.)
      if (this.solid(u, h, q) && h > this.floor(u, q) + 0.1) return false;
    }
    return true;
  }
}
