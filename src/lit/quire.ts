// Quire and the Bellwold, built: Ledger Canal under its glass roof, the Registry, the Stacks below it (dry, and under
// the sea), and a street of the bell towns with a bell hung in every tower. The painted sheet is only the sky here.
// The walk says how things stand in `town`; the shape of what this hands back is land.ts's.

import { Shelf } from './shelf';
import { CAM, MAT, Mesh, P3, PointLight, RGB, metre, toPage } from './gl';
import { C, Fig, mixc, mul } from './body';
import { GROUND } from './ground';
import { sheet } from './cast3';
import { hull, quay } from './fronts';
import type { Land } from './land';

const { sin, cos, abs, max, min, PI, floor } = Math;

export const town = {
  /** This frame's street is one of these, and the lit look is taking it. */
  on: false,
  /** Under the sea (Chapter 17). */
  drowned: false,
  /** The scribes' desks are still out on the quay. */
  desks: true,
  /** Linnet's ring is on the Registrar's desk. */
  ring: false,
  /** Ilm's book in the drowned hall: 0 not there, 1 open in the air, 2 shut on the water; and how far he has come back. */
  book: 0,
  back: 0,
  /** Linnet's desk, down there. */
  linnet: false,
  /** How hard the bells are ringing. */
  peal: 0,
};
const HERE = new Set(['canal', 'registry', 'stacks', 'belltown']);
export const isTown = (street: string): boolean => HERE.has(street);

type Live = Land['live'];
const NONE: PointLight[] = [];
const at = (cell: number): number => (cell * 6 - 480) * metre(0);
const letters = (z: number): number => (0.066 * (CAM.d - z)) / CAM.d;
const UP: P3 = [0, 1, 0];
const OUT: P3 = [0, 0, 1];
const OAK = mul(C.brass, 0.42);
const IRON = mul(C.slate, 0.55);
const STONE = mul(mixc(C.dust, C.slate, 0.45), 0.72);

class Yard {
  readonly lamps: Land['lamps'] = [];
  private s: number;
  constructor(readonly m: Mesh, seed: number, readonly light: string) {
    this.s = seed >>> 0 || 1;
  }
  r = (): number => {
    let s = this.s;
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    this.s = s >>>= 0;
    return s / 4294967296;
  };
  fig(x: number, z: number, y = 0, yaw = 0, k = 1): Fig {
    return new Fig(this.m, NONE, [x, y, z], k, 1, yaw, letters(z) / k);
  }
  lamp(p: P3, r: number, c: RGB): void {
    this.lamps.push({ p, r, c, seed: this.r() * 9 });
  }
  /** Four corners, seen from the side they are given in order round (against the clock). */
  quad(p: P3[], n: P3, c: RGB, mat: number, glow = 0, rim = 0.2): void {
    const gs = letters(p[0][2]);
    const q = p.map((v) => this.m.vert(v, n, n[0] ? v[2] : v[0], n[1] ? v[2] * 0.4 : -v[1], c, glow, mat, gs, 1, rim));
    this.m.tri(q[0], q[1], q[2]);
    this.m.tri(q[0], q[2], q[3]);
  }
  wall(x0: number, x1: number, y0: number, y1: number, z: number, c: RGB, mat: number, glow = 0): void {
    this.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], OUT, c, mat, glow, 0);
  }
  /** A lamp on a chain: green-black iron, a bell of glass, and what light there is in it. */
  hung(x: number, y: number, z: number, top: number, on: boolean): void {
    const g = this.fig(x, z);
    g.hang = top;
    g.give = 0.35;
    g.rod([[0, top, 0], [0, y + 0.26, 0]], 0.009, { c: IRON, mat: MAT.metal });
    g.tube([[0, y + 0.27, 0], [0, y + 0.2, 0], [0, y + 0.1, 0], [0, y + 0.07, 0]], [0.03, 0.06, 0.17, 0.18], { c: mul(C.brass, 0.75), mat: MAT.metal, seg: 12 });
    g.ball([0, y + 0.05, 0], [0.065, 0.085, 0.065], { c: on ? mul(C.gold, 1.7) : mul(C.frost, 0.2), mat: on ? MAT.wax : MAT.glass, glow: on ? 1.7 : 0, seg: 8, rim: 0 });
    if (on) this.lamp([x, y - 0.05, z + 0.35], 3.1, [1.8, 1.08, 0.46]);
  }
  /**
   * A row of registers on a shelf: every spine its own height, colour and depth, a few leaning gaps between. `pale`
   * is how much of the row the damp has got to.
   */
  row(x0: number, x1: number, y: number, h: number, z: number, k: number, pale = 0): void {
    const r = this.r;
    for (let x = x0; x < x1 - 0.04; ) {
      const w = min(x1 - x, 0.065 + r() * 0.075);
      if (r() < 0.055) {
        x += w * 1.3;
        continue;
      }
      const t = h * (0.66 + r() * 0.3);
      const d = z - r() * 0.05;
      const e = r();
      const run = r() < pale;
      const c = run ? mul(mixc(C.bone, C.dust, r() * 0.6), k * 0.9) : mul(e > 0.86 ? C.brass : e > 0.7 ? mixc(C.rose, C.plum, 0.5) : e > 0.5 ? C.plum : e > 0.3 ? mixc(C.teal, C.slate, 0.4) : mixc(C.dust, C.slate, 0.4), k * (0.6 + r() * 0.5));
      this.quad([[x + 0.004, y, d], [x + w - 0.004, y, d], [x + w - 0.004, y + t, d], [x + 0.004, y + t, d]], OUT, c, MAT.cloth);
      // The label, and the light on the tops of the pages.
      if (w > 0.09 && !run && y < 3.6) this.quad([[x + 0.018, y + t * 0.62, d + 0.004], [x + w - 0.018, y + t * 0.62, d + 0.004], [x + w - 0.018, y + t * 0.8, d + 0.004], [x + 0.018, y + t * 0.8, d + 0.004]], OUT, mul(e > 0.6 ? C.gold : C.bone, k * 0.8), MAT.paper);
      // (Over the height of the eye there are no tops to see.)
      if (y + t < CAM.h) this.quad([[x + 0.004, y + t, d], [x + w - 0.004, y + t, d], [x + w - 0.004, y + t, d - 0.2], [x + 0.004, y + t, d - 0.2]], UP, mul(C.bone, k * 0.7), MAT.paper);
      x += w;
    }
  }
  /** A press of shelves against the wall: two uprights, its boards, and a row on each. */
  press(x0: number, x1: number, y0: number, hs: number[], z: number, k: number, pale: (row: number) => number = () => 0): void {
    const top = y0 + hs.reduce((a, b) => a + b, 0);
    this.wall(x0, x1, y0, top, z - 0.3, mul(C.panel, 0.35), MAT.wood);
    const g = this.fig(0, z);
    for (const x of [x0, x1]) g.box([x, (y0 + top) / 2, -0.12], [0.05, (top - y0) / 2, 0.19], { c: mul(OAK, k * 1.05), mat: MAT.wood, rim: 0.4 });
    let y = y0;
    hs.forEach((h, i) => {
      g.box([(x0 + x1) / 2, y + 0.02, -0.12], [(x1 - x0) / 2, 0.022, 0.175], { c: mul(OAK, k * 1.25), mat: MAT.wood, rim: 0.4 });
      this.row(x0 + 0.06, x1 - 0.06, y + 0.045, h - 0.06, z - 0.01, k, pale(i));
      y += h;
    });
    g.box([(x0 + x1) / 2, top + 0.03, -0.1], [(x1 - x0) / 2 + 0.06, 0.05, 0.22], { c: mul(OAK, k * 1.3), mat: MAT.wood, rim: 0.4 });
  }
  /** The same, but for where a doorway comes through the wall. */
  pressBy(x0: number, x1: number, doors: Array<[number, number]>, y0: number, hs: number[], z: number, k: number, pale?: (row: number) => number): void {
    let a = x0;
    for (const [d0, d1] of doors) {
      if (d1 <= a || d0 >= x1) continue;
      if (d0 - a > 0.14) this.press(a, d0, y0, hs, z, k, pale);
      a = d1;
    }
    if (x1 - a > 0.14) this.press(a, x1, y0, hs, z, k, pale);
  }
  ladder(x: number, z: number, h: number): void {
    const g = this.fig(x, z);
    for (const s of [-0.2, 0.2]) g.rod([[s, 0.02, 0.5], [s, h, 0.02]], 0.02, { c: mul(OAK, 1.35), mat: MAT.wood });
    for (let y = 0.25; y < h; y += 0.27) g.rod([[-0.2, y, 0.5 - (0.48 * y) / h], [0.2, y, 0.5 - (0.48 * y) / h]], 0.014, { c: mul(OAK, 1.5), mat: MAT.wood });
    g.rod([[-0.34, h - 0.06, 0.03], [0.34, h - 0.06, 0.03]], 0.014, { c: C.brass, mat: MAT.metal });
  }
  /** An iron walk along the front of the shelves, with its rail. */
  gallery(x0: number, x1: number, y: number, z: number, deep: number): void {
    const g = this.fig(0, z);
    g.box([(x0 + x1) / 2, y, deep / 2], [(x1 - x0) / 2, 0.035, deep / 2], { c: IRON, mat: MAT.metal });
    g.box([(x0 + x1) / 2, y - 0.02, deep], [(x1 - x0) / 2, 0.075, 0.02], { c: mul(IRON, 1.5), mat: MAT.metal });
    for (const h of [0.42, 0.8]) g.rod([[x0, y + h, deep], [x1, y + h, deep]], h > 0.5 ? 0.02 : 0.011, { c: h > 0.5 ? mul(C.brass, 0.8) : IRON, mat: MAT.metal });
    for (let x = x0; x <= x1; x += 0.5) g.rod([[x, y, deep], [x, y + 0.8, deep]], 0.011, { c: IRON, mat: MAT.metal });
  }
  book(g: Fig, p: P3, w: number, h: number, d: number, c: RGB, turn = 0): void {
    g.box(p, [w, h, d], { c, mat: MAT.cloth }, [cos(turn), 0, sin(turn)]);
    g.box([p[0] + 0.012, p[1], p[2] + 0.004], [w - 0.004, h * 0.72, d - 0.002], { c: mul(mixc(C.bone, C.brass, 0.2), 0.42), mat: MAT.paper }, [cos(turn), 0, sin(turn)]);
  }
  /** A pile of registers, squared up by somebody who squares things up. */
  pile(g: Fig, x: number, y: number, z: number, n: number, k = 0.85): number {
    const r = this.r;
    for (let i = 0; i < n; i++) {
      const h = 0.03 + r() * 0.022;
      this.book(g, [x + (r() - 0.5) * 0.04, y + h, z], 0.17 + r() * 0.03, h, 0.12, mul([C.plum, C.teal, C.brass, mixc(C.rose, C.plum, 0.4), C.dust][floor(r() * 5)], k * (0.7 + r() * 0.4)), (r() - 0.5) * 0.14);
      y += h * 2;
    }
    return y;
  }
  /** A table on turned legs. */
  desk(g: Fig, w: number, h: number, d: number, c: RGB): void {
    g.box([0, h, 0], [w, 0.03, d], { c: mul(c, 1.3), mat: MAT.wood });
    g.box([0, h - 0.09, d - 0.04], [w - 0.06, 0.06, 0.015], { c, mat: MAT.wood });
    for (const s of [-1, 1]) for (const q of [-1, 1]) g.tube([[s * (w - 0.07), 0, q * (d - 0.07)], [s * (w - 0.07), h * 0.3, q * (d - 0.07)], [s * (w - 0.07), h * 0.5, q * (d - 0.07)], [s * (w - 0.07), h, q * (d - 0.07)]], [0.028, 0.042, 0.03, 0.04], { c: mul(c, 1.1), mat: MAT.wood, seg: 7 });
  }
  /** A doorway in a wall of shelves: dressed posts, a head, and the dark behind it. */
  door(x: number, z: number, w: number, h: number): Fig {
    const g = this.fig(x, z);
    this.wall(x - w, x + w, 0, h, z - 0.28, [0.006, 0.008, 0.015], MAT.stone);
    for (const s of [-1, 1]) {
      g.box([s * (w + 0.1), h / 2, 0], [0.11, h / 2, 0.24], { c: mul(OAK, 1.35), mat: MAT.wood });
      g.box([s * (w + 0.1), 0.12, 0.02], [0.14, 0.12, 0.27], { c: mul(OAK, 1.1), mat: MAT.wood });
    }
    g.box([0, h + 0.1, 0.02], [w + 0.3, 0.12, 0.28], { c: mul(OAK, 1.5), mat: MAT.wood });
    g.box([0, h + 0.25, 0.04], [w + 0.4, 0.04, 0.33], { c: mul(C.brass, 0.6), mat: MAT.metal });
    return g;
  }
}

// ---------------------------------------------------------------- the Registry

function registry(s: Yard, cells: number): Live {
  const night = s.light === 'night';
  const under = town.drowned;
  const x0 = at(-24);
  const x1 = at(cells + 24);
  const Z = -3.5;
  const k = under ? 0.8 : 1;
  const sky: RGB = under ? mul(C.teal, 0.7) : night ? mul(C.slate, 0.35) : s.light === 'dusk' ? mul(C.gold, 1.1) : mul(mixc(C.paper, C.frost, 0.6), 0.5);
  const downstair = at(20);
  const out = at(234);
  s.wall(x0 - 2, x1 + 2, 0, 7, Z - 0.5, mul(C.panel, 0.4), MAT.stone);
  const W = 2.05;
  let i = 0;
  const wins: number[] = [];
  for (let x = x0; x < x1; x += W, i++) {
    const m = x + W / 2;
    const door = abs(m - downstair) < W / 2 + 0.6 || abs(m - out) < W / 2 + 0.75;
    const win = i % 3 === 1;
    const dry = (row: number): number => (under ? 0.75 - row * 0.12 : 0.02);
    s.pressBy(x, x + W, [[downstair - 0.72, downstair + 0.72], [out - 0.86, out + 0.86]], 0.1, [0.46, 0.44, 0.42, 0.42, 0.4], Z, k, dry);
    if (!under && !win && i % 3 === 0 && !night) s.hung(m, 3.2, Z + 1.5, 7, true);
    s.fig(m, Z).box([0, 0.05, -0.05], [W / 2, 0.05, 0.2], { c: mul(OAK, 0.9 * k), mat: MAT.wood });
    if (win) {
      wins.push(m);
      // A tall window over the walk: leaded, and whatever is outside in it.
      const g = s.fig(m, Z - 0.2);
      s.wall(m - 0.62, m + 0.62, 3.0, 5.7, Z - 0.22, sky, under ? MAT.glass : MAT.paper, under ? 0.35 : night ? 0.12 : s.light === 'dusk' ? 0.4 : 0.42);
      for (const v of [-0.62, 0, 0.62]) g.box([v, 4.3, 0.02], [v ? 0.05 : 0.022, 1.4, 0.05], { c: mul(STONE, k), mat: MAT.stone });
      for (let y = 3.3; y < 5.7; y += 0.42) g.box([0, y, 0.02], [0.6, 0.012, 0.03], { c: mul(IRON, 0.6), mat: MAT.metal });
      for (const v of [-0.31, 0.31]) g.box([v, 4.3, 0.02], [0.012, 1.4, 0.03], { c: mul(IRON, 0.6), mat: MAT.metal });
      for (const v of [-1, 1]) s.press(m + v * 0.86 - 0.16, m + v * 0.86 + 0.16, 2.72, [0.46, 0.44, 0.44, 0.44, 0.5, 0.5], Z, k * 0.8);
      if (!night) s.lamp([m + 0.9, 2.2, Z + 2.3], 3.3, under ? [0.3, 0.62, 0.66] : s.light === 'dusk' ? [1.7, 1.0, 0.45] : [1.15, 1.2, 1.3]);
    } else s.press(x, x + W, 2.72, [0.46, 0.44, 0.44, 0.44, 0.5, 0.5], Z, k * 0.8);
    if (i % 4 === 2 && !door) s.ladder(m + 0.3, Z + 0.1, 2.5);
  }
  s.gallery(x0, x1, 2.62, Z + 0.06, 0.62);
  for (let x = x0 + W; x < x1; x += W * 2) if (abs(x - downstair) > 0.9 && abs(x - out) > 0.9) s.fig(x, Z + 0.62).tube([[0, 0, 0], [0, 0.12, 0], [0, 2.4, 0], [0, 2.6, 0]], [0.1, 0.05, 0.045, 0.12], { c: mul(IRON, 1.2), mat: MAT.metal, seg: 9 });
  if (!under && night) s.hung(at(150), 3.2, Z + 1.6, 7, false);

  // The stair down to the Stacks: a doorway, the first steps, a rail.
  {
    const g = s.door(downstair, Z + 0.05, 0.56, 2.05);
    for (let q = 0; q < 4; q++) g.box([0, 0.02 - q * 0.02, 0.14 - q * 0.1], [0.55, 0.02, 0.05], { c: mul(STONE, (1 - q * 0.2) * k), mat: MAT.stone });
    for (const v of [-1, 1]) {
      g.tube([[v * 0.62, 0, 0.95], [v * 0.62, 0.9, 0.95], [v * 0.62, 0.98, 0.95]], [0.05, 0.04, 0.07], { c: C.brass, mat: MAT.metal, seg: 8 });
      g.rod([[v * 0.62, 0.86, 0.95], [v * 0.62, 0.86, 0.2], [v * 0.5, 0.45, -0.25]], 0.024, { c: C.brass, mat: MAT.metal });
    }
    if (!under) s.lamp([downstair, 1.2, Z + 0.7], 1.6, [0.7, 0.42, 0.2]);
  }
  // The way out: two leaves, half glass; in the drowned hall, the way down.
  {
    const g = s.door(out, Z + 0.05, 0.7, 2.15);
    for (const v of [-1, 1]) {
      g.box([v * 0.36, 1.05, -0.1], [0.33, 1.05, 0.03], { c: mul(OAK, 1.2 * k), mat: MAT.wood });
      g.box([v * 0.36, 1.45, -0.05], [0.23, 0.5, 0.02], { c: under ? mul(C.teal, 0.3) : night ? mul(C.slate, 0.3) : mul(C.paper, 0.6), mat: MAT.glass, glow: under || night ? 0.05 : 0.16 });
      for (const y of [1.2, 1.45, 1.7]) g.box([v * 0.36, y, -0.02], [0.23, 0.012, 0.012], { c: IRON, mat: MAT.metal });
      g.box([v * 0.36, 0.45, -0.06], [0.22, 0.28, 0.015], { c: mul(OAK, 1.5 * k), mat: MAT.wood });
      g.ball([v * 0.08, 1.0, -0.03], 0.035, { c: C.brass, mat: MAT.metal, seg: 7 });
    }
  }
  // The Registrar's desk: a wall of registers with a gap in it for her to write in.
  const dx = at(151);
  if (!under) {
    const g = s.fig(dx, -1.75);
    s.desk(g, 1.15, 0.78, 0.36, mul(C.brass, 0.5));
    for (const v of [-1, 1]) {
      g.box([v * 0.82, 0.4, 0], [0.26, 0.36, 0.3], { c: mul(OAK, 1.15), mat: MAT.wood });
      for (const y of [0.22, 0.46, 0.66]) { g.box([v * 0.82, y, 0.305], [0.22, 0.085, 0.012], { c: mul(OAK, 1.6), mat: MAT.wood }); g.ball([v * 0.82, y, 0.33], 0.018, { c: C.gold, mat: MAT.metal, seg: 6 }); }
      for (const q of [0, 1]) s.pile(g, v * (0.52 + q * 0.42), 0.81, -0.06 + q * 0.05, 11 + floor(s.r() * 6), 0.95);
    }
    g.box([0, 0.835, 0.08], [0.24, 0.02, 0.17], { c: mul(C.bone, 0.95), mat: MAT.script }, [1, 0, 0]);
    g.box([0, 0.857, 0.08], [0.008, 0.004, 0.17], { c: C.plum, mat: MAT.cloth });
    g.tube([[0.31, 0.81, 0.14], [0.31, 0.88, 0.14], [0.31, 0.9, 0.14]], [0.045, 0.04, 0.02], { c: mul(C.ink, 2), mat: MAT.glass, seg: 9 });
    g.strip([[0.32, 0.88, 0.14], [0.37, 1.02, 0.12], [0.45, 1.16, 0.08]], [0.004, 0.035, 0.006], [0.7, -0.4, 0.4], { c: C.paper, mat: MAT.paper });
    if (town.ring) g.tube([[0.15, 0.862, 0.17], [0.15, 0.874, 0.17]], [0.03, 0.03], { c: mul(C.gold, 1.4), mat: MAT.metal, seg: 10, glow: 0.4 }, false);
    g.tube([[-0.3, 0.81, 0.12], [-0.3, 0.83, 0.12], [-0.3, 0.98, 0.12]], [0.06, 0.02, 0.018], { c: C.bone, mat: MAT.wax, seg: 8 });
    g.box([0, 1.0, -0.62], [0.22, 0.5, 0.03], { c: mul(C.plum, 0.7), mat: MAT.cloth });
    if (!night) s.lamp([dx - 0.3, 1.3, -1.1], 2.2, [1.2, 0.75, 0.35]);
  } else for (const v of [-0.9, 0.9]) s.pile(s.fig(dx, -1.9), v, -0.02, 0, 7, 0.6);

  return ({ m, lights, t, letter, disc }) => {
    if (!under && !night) for (const w of wins) {
      if (abs(w - CAM.x) > 9) continue;
      // The day coming in, thick with paper dust.
      for (let q = 0; q < 9; q++) {
        const p = toPage([w + q * 0.16, 4.6 - q * 0.52, Z + 0.4 + q * 0.32]);
        disc(p[0], p[1], 78 + q * 5, mul(s.light === 'dusk' ? C.gold : C.frost, 0.045));
      }
      for (let q = 0; q < 7; q++) {
        const v = (t * 0.02 + q * 0.37 + w) % 1;
        const p = toPage([w + v * 1.2 + 0.3 * sin(t * 0.3 + q * 2), 4.2 - v * 3.6, Z + 0.6 + v * 2]);
        letter(p[0], p[1], 5, '.', mul(C.paper, 0.9 * sin(v * PI)), 0, 0);
      }
    }
    if (night && !under && abs(dx - CAM.x) < 8) new Fig(m, lights, [dx, 0, -1.75], 1, 1, 0, 0.066).flame([-0.3, 0.99, 0.12], 0.13, t, 2, 4.6, 1.5);
    if (under) drownedHall(m, lights, t, letter, disc, wins);
  };
}

/** Under the sea: loose leaves on the water, the green light down through the roof, and the book where a man was. */
function drownedHall(m: Mesh, lights: PointLight[], t: number, letter: Parameters<Live>[0]['letter'], disc: Parameters<Live>[0]['disc'], wins: number[]): void {
  leaves(m, t, 16);
  for (const w of wins) if (abs(w - CAM.x) < 9) for (let q = 0; q < 8; q++) {
    const p = toPage([w + q * 0.14 + 0.1 * sin(t * 0.5 + q), 4.8 - q * 0.55, -3.2 + q * 0.3]);
    disc(p[0], p[1], 90, mul(C.teal, 0.04 + 0.012 * sin(t * 0.8 + w + q * 0.4)));
  }
  const x = at(152.5);
  if (!town.book || abs(x - CAM.x) > 8) return;
  if (town.book === 2) {
    // Shut, on the water, with frost on its cover.
    const g = new Fig(m, lights, [x, 0.02 + 0.012 * sin(t * 1.1), -0.7], 1, 1, 0.3, 0.05);
    g.box([0, 0.03, 0], [0.2, 0.035, 0.14], { c: mul(C.plum, 0.9), mat: MAT.cloth });
    for (let i = 0; i < 9; i++) g.ball([-0.17 + 0.042 * i, 0.067, 0.1 * sin(i * 2.4)], 0.016, { c: C.frost, mat: MAT.glass, glow: 0.3, seg: 5 });
    return;
  }
  const y = 1.12 + 0.035 * sin(t * 1.3);
  const g = new Fig(m, lights, [x, y, -0.35], 1, 1, 0, 0.045);
  for (const s of [-1, 1]) {
    sheet(g, (u, v) => [s * u * 0.25, 0.05 * sin(u * PI * 0.8) + 0.12 * v, 0.1 - v * 0.2], 5, 2, { c: C.paper, mat: MAT.script, glow: 0.16 });
    g.box([s * 0.13, -0.012, 0], [0.135, 0.008, 0.13], { c: mul(C.plum, 0.9), mat: MAT.cloth }, [1, s * 0.06, 0]);
  }
  g.light([0, 0.35, 0.5], 2.3, mul([0.75, 1.0, 1.25], 1));
  const n = Math.round(34 * (1 - town.back));
  for (let i = 0; i < n; i++) {
    // Frost, where the rest of him would be.
    const a = t * (0.35 + 0.02 * (i % 9)) + i * 2.4;
    const r = 0.14 + 0.02 * (i % 7);
    const p = toPage([x + cos(a) * r * 1.3, 0.3 + ((i * 0.618) % 1) * 1.55, -0.35 + sin(a) * r]);
    letter(p[0], p[1], 6 + (i % 4) * 2, i % 3 ? '.' : '*', mul(i % 2 ? C.frost : C.paper, 0.8 + 0.5 * sin(t * 2 + i)), a, 0);
  }
}
/** Pages afloat, turning a little, coming round again. */
function leaves(m: Mesh, t: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const w = 15;
    const x = CAM.x - w / 2 + ((((i * 4.77 + t * 0.045 * (1 + (i % 3) * 0.3) - CAM.x) % w) + w) % w);
    const z = -2.6 + ((i * 0.618) % 1) * 3.6;
    const g = new Fig(m, NONE, [x, 0.012 + 0.01 * sin(t * 1.2 + i), z], 1, 1, i * 1.7 + t * 0.03, 0.045);
    sheet(g, (u, v) => [(u - 0.5) * 0.26, 0.012 * sin(u * 5 + t + i), (v - 0.5) * 0.19], 3, 1, { c: mul(C.bone, 0.75), mat: MAT.script, glow: 0.03 });
  }
}

// ---------------------------------------------------------------- the Stacks

function stacks(s: Yard, cells: number): Live {
  const under = s.light === 'night' || town.drowned;
  const x0 = at(-24);
  const x1 = at(cells + 24);
  const Z = -4.0;
  const k = under ? 0.95 : 0.9;
  const up = at(9);
  const spiral = at(288);
  const choir = at(151);
  s.wall(x0 - 2, x1 + 2, 0, 7, Z - 0.6, mul(C.panel, 0.3), MAT.stone);
  const W = 1.8;
  let i = 0;
  for (let x = x0; x < x1; x += W, i++) {
    const damp = (row: number): number => (under ? 0.85 - row * 0.12 : row === 0 ? 0.6 : row === 1 ? 0.25 : 0.03);
    s.press(x, x + W, 0.08, [0.4, 0.38, 0.38, 0.38], Z, k, damp);
    s.press(x, x + W, 2.0, [0.4, 0.38, 0.38, 0.38], Z, k * 0.85, () => (under ? 0.3 : 0.03));
    s.press(x, x + W, 3.95, [0.4, 0.4, 0.4, 0.4], Z, k * 0.65);
    if (i % 3 === 1) s.ladder(x + W * 0.6, Z + 0.12, 1.8);
    if (i % 4 === 2) { const g = s.fig(x + W * 0.4, Z + 0.35, 1.93); for (const v of [-0.17, 0.17]) g.rod([[v, 0, 0.5], [v, 1.95, 0]], 0.017, { c: IRON, mat: MAT.metal }); for (let y = 0.2; y < 1.9; y += 0.25) g.rod([[-0.17, y, 0.5 - y * 0.256], [0.17, y, 0.5 - y * 0.256]], 0.011, { c: IRON, mat: MAT.metal }); }
    // Aisle ends: the presses go back into the dark on both sides, and these are the ends of them.
    if (i % 3 === 0 && abs(x - choir) > 1.6 && abs(x - up) > 1.7 && abs(x - spiral) > 1.5) {
      const g = s.fig(x, Z + 0.75);
      g.box([0, 0.88, 0], [0.2, 0.88, 0.34], { c: mul(OAK, 0.95 * k), mat: MAT.wood });
      g.box([0, 1.78, 0], [0.26, 0.04, 0.4], { c: mul(OAK, 1.4 * k), mat: MAT.wood });
      g.box([0, 1.3, 0.35], [0.11, 0.075, 0.012], { c: mul(C.brass, k), mat: MAT.metal });
      g.box([0, 1.3, 0.364], [0.085, 0.05, 0.004], { c: mul(C.bone, k), mat: MAT.script });
      for (const y of [0.45, 0.9]) g.box([0, y, 0.35], [0.15, 0.16, 0.01], { c: mul(OAK, 1.25 * k), mat: MAT.wood });
    }
  }
  s.gallery(x0, x1, 1.9, Z + 0.06, 0.85);
  s.gallery(x0, x1, 3.85, Z + 0.06, 0.85);
  for (let x = x0 + W; x < x1; x += W * 2) s.fig(x, Z + 0.9).tube([[0, 0, 0], [0, 0.1, 0], [0, 6, 0]], [0.09, 0.045, 0.045], { c: mul(IRON, 1.1), mat: MAT.metal, seg: 8 });
  // Below, what there is comes down the two stairs and lies along the water.
  if (under) for (let x = x0; x < x1; x += 4.2) s.lamp([x, 2.6, -1.6], 6, [0.3, 0.42, 0.66]);
  if (!under) for (const c of [40, 92, 140, 190, 240, 280]) s.hung(at(c), 2.75, Z + 1.75, 7, true);

  // The stair up, at this end: treads on two strings, a rail, the light of the hall at the top.
  {
    const g = s.fig(up, -2.45);
    for (let q = 0; q < 14; q++) g.box([0.95 - q * 0.17, 0.11 + q * 0.21, 0], [0.13, 0.022, 0.4], { c: mul(OAK, 1.5 * k), mat: MAT.wood });
    for (const z of [-0.4, 0.4]) {
      g.rod([[1.1, 0, z], [-1.35, 3.02, z]], 0.05, { c: mul(OAK, 1.1 * k), mat: MAT.wood });
      g.rod([[1.06, 0.95, z], [-1.35, 3.9, z]], 0.022, { c: mul(C.brass, k), mat: MAT.metal });
      for (let q = 0; q < 7; q++) g.rod([[1.0 - q * 0.34, 0.12 + q * 0.42, z], [1.0 - q * 0.34, 1.02 + q * 0.42, z]], 0.012, { c: IRON, mat: MAT.metal });
    }
  }
  // The clerks' stair: a narrow iron spiral going up into the dark.
  {
    const g = s.fig(spiral, -2.7);
    g.rod([[0, 0, 0], [0, 6.2, 0]], 0.065, { c: mul(C.dust, k), mat: MAT.metal });
    const rail: P3[] = [];
    for (let q = 0; q < 28; q++) {
      const a = q * 0.42 + 0.6;
      const y = 0.18 + q * 0.21;
      const d: P3 = [cos(a), 0, sin(a)];
      g.box([d[0] * 0.33, y, d[2] * 0.33], [0.32, 0.026, 0.11], { c: mul(mixc(C.dust, C.brass, 0.3), k), mat: MAT.metal }, d);
      g.rod([[d[0] * 0.63, y, d[2] * 0.63], [d[0] * 0.63, y + 0.85, d[2] * 0.63]], 0.013, { c: mul(C.dust, 0.7 * k), mat: MAT.metal });
      rail.push([d[0] * 0.63, y + 0.85, d[2] * 0.63]);
    }
    g.rod(rail, 0.019, { c: C.brass, mat: MAT.metal });
  }
  // The Choir's shelf: its end carved with a long mouth and no face.
  {
    const g = s.fig(choir, -2.5);
    const c = mul(mixc(C.plum, C.slate, 0.35), 0.8 * k);
    g.box([0, 1.15, 0], [0.42, 1.15, 0.34], { c, mat: MAT.wood });
    for (const v of [-1, 1]) g.box([v * 0.4, 1.15, 0.05], [0.05, 1.18, 0.35], { c: mul(c, 1.5), mat: MAT.wood });
    g.box([0, 2.34, 0.02], [0.52, 0.06, 0.42], { c: mul(c, 1.5), mat: MAT.wood });
    const lip: P3[] = [];
    for (let q = 0; q <= 22; q++) { const a = (q / 22) * 2 * PI; lip.push([0.15 * sin(a), 1.35 + 0.52 * cos(a), 0.37]); }
    g.rod(lip, 0.035, { c: mul(C.lilac, 0.8 * k), mat: MAT.wood });
    g.ball([0, 1.35, 0.335], [0.145, 0.51, 0.03], { c: [0.003, 0.003, 0.008], mat: MAT.wood, seg: 14, rim: 0 });
    for (const v of [-1, 1]) for (let q = 0; q < 3; q++) g.rod([[v * (0.21 + q * 0.05), 0.72 - q * 0.05, 0.35], [v * (0.24 + q * 0.05), 1.35, 0.36], [v * (0.21 + q * 0.05), 1.98 + q * 0.05, 0.35]], 0.011, { c: mul(C.lilac, 0.5 * k), mat: MAT.wood });
  }
  // The Registrar's old desk, with its drawer.
  if (!under) {
    const g = s.fig(at(231), -1.7);
    s.desk(g, 0.55, 0.76, 0.3, mul(C.plum, 0.7));
    g.box([0, 0.64, 0.29], [0.26, 0.075, 0.02], { c: mul(C.plum, 1.1), mat: MAT.wood });
    g.ball([0, 0.64, 0.325], 0.024, { c: mul(C.gold, 1.2), mat: MAT.metal, seg: 7 });
    s.pile(g, -0.32, 0.79, 0, 5);
    g.tube([[0.3, 0.79, 0.1], [0.3, 0.86, 0.1]], [0.04, 0.035], { c: mul(C.ink, 2), mat: MAT.glass, seg: 8 });
  }
  return ({ m, lights, t, letter }) => {
    if (!under) return;
    leaves(m, t, 18);
    // Ink coming off the water.
    for (let i = 0; i < 26; i++) {
      const v = (t * 0.11 + i * 0.37) % 1;
      const p = toPage([CAM.x - 6 + ((i * 0.618) % 1) * 12 + 0.2 * sin(t + i), 0.05 + v * 1.5, -2.8 + ((i * 0.37) % 1) * 3]);
      letter(p[0], p[1], 9 * (1 - v * 0.5), v < 0.5 ? '.' : ':', mul(C.plum, 1.1 * sin(v * PI)), 0, 0);
    }
    const x = at(118.5);
    if (town.linnet && abs(x - CAM.x) < 8) {
      const g = new Fig(m, lights, [x, 0.3, -0.75], 1, 1, 0, 0.055);
      g.box([0, 0.62, 0], [0.42, 0.03, 0.24], { c: mul(C.brass, 0.7), mat: MAT.wood });
      for (const v of [-1, 1]) g.box([v * 0.36, 0.1, 0], [0.03, 0.5, 0.2], { c: mul(C.brass, 0.5), mat: MAT.wood });
      g.box([0, 0.665, 0.02], [0.2, 0.015, 0.14], { c: C.paper, mat: MAT.script, glow: 0.1 });
      g.tube([[-0.32, 0.65, 0.08], [-0.32, 0.76, 0.08]], [0.03, 0.022], { c: C.bone, mat: MAT.wax, seg: 7 });
      g.flame([-0.32, 0.77, 0.08], 0.1, t, 3, 2.6, 1.1);
    }
  };
}

// ---------------------------------------------------------------- Ledger Canal

function canal(s: Yard, cells: number): Live {
  const night = s.light === 'night';
  const r = s.r;
  const x0 = at(-24);
  const x1 = at(cells + 26);
  quay(s.m, x0, x1);
  const FAR = -8.4;
  // The far bank: a footing of green stone, and the houses standing in it with their feet wet.
  s.fig((x0 + x1) / 2, FAR + 0.1).box([0, 0.08, 0], [(x1 - x0) / 2 + 2, 0.22, 0.2], { c: mul(mixc(C.teal, STONE, 0.6), 0.5), mat: MAT.stone });
  const lit: Array<[number, number]> = [];
  let q = 0;
  for (let x = x0 - 1.5; x < x1 + 1; q++) {
    const w = 2.5 + r() * 0.9;
    const h = 3.0 + r() * 0.75;
    const z = FAR - r() * 0.35;
    const g = s.fig(x + w / 2, z);
    const wall = mul(mixc(C.bone, C.brass, r() * 0.25), night ? 0.34 : 0.8);
    s.wall(x, x + w, 0, h, z, mul(wall, 0.6), MAT.stone);
    s.quad([[x + w, 0, z], [x + w, 0, z - 1.2], [x + w, h, z - 1.2], [x + w, h, z]], [1, 0, 0], mul(wall, 0.5), MAT.stone);
    s.quad([[x, 0, z - 1.2], [x, 0, z], [x, h, z], [x, h, z - 1.2]], [-1, 0, 0], mul(wall, 0.5), MAT.stone);
    // Papered from the water to the eaves in census pages: each its own white, lapped, some lifting at a corner.
    const n = 5 + floor(r() * 2);
    const pw = (w - 0.12) / n;
    for (let a = 0; a < n; a++) for (let y = 0.42 + r() * 0.05; y < h - 0.1; y += 0.42) {
      if (r() < 0.05) continue;
      const p = x + 0.06 + a * pw;
      const lift = r() < 0.12 ? 0.05 : 0.012;
      const c = mul(mixc(C.paper, r() < 0.3 ? C.brass : C.dust, 0.1 + r() * 0.3), (night ? 0.42 : 0.62) * (0.75 + r() * 0.35));
      s.quad([[p + 0.012, y + 0.01, z + lift], [p + pw - 0.012, y + 0.01 + (r() - 0.5) * 0.02, z + 0.015], [p + pw - 0.012, min(h, y + 0.41), z + 0.012], [p + 0.012, min(h, y + 0.41), z + 0.012]], [0, 0.06, 1], c, MAT.script, night ? 0.04 : 0.8);
    }
    // Windows, set into the paper; at night most of the scribes are still up.
    const cols = w > 2.9 ? 3 : 2;
    for (let f = 0; f < 3; f++) for (let a = 0; a < cols; a++) {
      const wx = ((a + 0.5) / cols - 0.5) * (w - 0.3);
      const wy = 0.95 + f * 0.95;
      if (wy > h - 0.4 || (f === 0 && a === q % cols)) continue;
      const on = night ? r() < 0.6 : false;
      g.box([wx, wy, 0.02], [0.2, 0.28, 0.02], { c: on ? mul(mixc(C.gold, C.ember, r() * 0.3), 1.0) : [0.03, 0.04, 0.07], mat: on ? MAT.paper : MAT.glass, glow: on ? 0.9 : 0 });
      for (const v of [-0.21, 0, 0.21]) g.box([wx + v, wy, 0.05], [0.018, 0.3, 0.018], { c: OAK, mat: MAT.wood });
      for (const v of [-0.29, 0, 0.29]) g.box([wx, wy + v, 0.05], [0.23, 0.018, v < 0 ? 0.06 : 0.018], { c: OAK, mat: MAT.wood });
      if (on) lit.push([x + w / 2 + wx, wy]);
    }
    // A water door, its step and its ring.
    const dx = ((q % cols) + 0.5) / cols - 0.5;
    g.box([dx * (w - 0.3), 0.85, 0.02], [0.27, 0.6, 0.03], { c: mul([C.teal, C.plum, C.rose, C.slate][q % 4], 0.32), mat: MAT.wood });
    g.box([dx * (w - 0.3), 1.48, 0.05], [0.33, 0.045, 0.06], { c: STONE, mat: MAT.stone });
    g.box([dx * (w - 0.3), 0.2, 0.32], [0.36, 0.06, 0.22], { c: mul(STONE, 0.8), mat: MAT.stone });
    // Eaves, tiles, a dormer or a chimney.
    const tile = mul([C.plum, mixc(C.plum, C.slate, 0.5), mixc(C.rose, C.plum, 0.6)][q % 3], night ? 0.4 : 0.62);
    s.quad([[x - 0.12, h - 0.06, z + 0.25], [x + w + 0.12, h - 0.06, z + 0.25], [x + w - 0.1, h + 0.62, z - 0.7], [x + 0.1, h + 0.62, z - 0.7]], [0, 0.7, 0.7], tile, MAT.wood);
    g.box([0, h - 0.08, 0.22], [w / 2 + 0.13, 0.04, 0.045], { c: mul(OAK, 1.2), mat: MAT.wood });
    if (r() > 0.4) g.box([(r() - 0.5) * w * 0.6, h + 0.6, -0.4], [0.13, 0.42, 0.13], { c: mul(mixc(C.rose, C.brass, 0.5), 0.35), mat: MAT.stone });
    x += w + (r() < 0.25 ? 0.5 : 0.04);
  }
  for (let i = 0; i < lit.length; i += 5) s.lamp([lit[i][0], lit[i][1], FAR + 1.0], 2.5, [1.25, 0.72, 0.3]);

  // The glass roof: a vault springing from behind the houses and coming over, iron ribs, and the day beyond it.
  const V: P3[] = [[0, 2.4, -10.4], [0, 4.3, -9.9], [0, 5.35, -8.9], [0, 6.1, -7.3], [0, 6.5, -5.2]];
  const pane: RGB = night ? mul(C.slate, 0.16) : s.light === 'dusk' ? mul(C.rose, 0.7) : mul(mixc(C.frost, C.paper, 0.4), 0.9);
  for (let x = x0 - 3; x < x1 + 3; x += 1.35) {
    for (let v = 0; v + 1 < V.length; v++) {
      const [a, b] = [V[v], V[v + 1]];
      const c = mul(pane, 0.75 + r() * 0.4);
      s.quad([[x, a[1], a[2]], [x + 1.35, a[1], a[2]], [x + 1.35, b[1], b[2]], [x, b[1], b[2]]], [0, -0.35, 0.94], c, night ? MAT.glass : MAT.paper, night ? 0.05 : 0.62);
    }
    s.fig(x, 0).rod(V, 0.05, { c: mul(IRON, night ? 1 : 0.8), mat: MAT.metal, rim: 0 });
  }
  s.wall(x0 - 4, x1 + 4, 0, 2.5, -10.4, mul(pane, 0.6), MAT.stone, night ? 0.02 : 0.25);
  for (const v of V.slice(1)) s.fig(0, 0).rod([[x0 - 3, v[1], v[2]], [x1 + 3, v[1], v[2]]], 0.035, { c: IRON, mat: MAT.metal, rim: 0 });
  for (let x = x0 + 2; x < x1; x += 5.4) s.hung(x, 3.35, -5.4, 7, night);

  // Two footbridges, over to the scribes' doors: humpbacked, one arch each, going away aslant so the arch shows.
  for (const [c, dir] of [[82, 1], [206, -1]]) {
    const turn = dir * 0.82;
    const g = s.fig(at(c), -3.0);
    const L = 5.3 / cos(turn);
    const A: P3 = [sin(turn), 0, -cos(turn)];
    const S: P3 = [cos(turn), 0, sin(turn)];
    const p = (v: number, e: number, y: number): P3 => [A[0] * v * L + S[0] * e, y, A[2] * v * L + S[2] * e];
    const Y = (v: number): number => 0.1 + 0.98 * sin(v * PI) ** 0.9;
    const stone = mul(mixc(C.bone, C.dust, 0.5), night ? 0.34 : 0.62);
    sheet(g, (u, v) => p(u, (v - 0.5) * 1.1, Y(u) + 0.02), 16, 1, { c: (u) => mul(stone, 0.85 + 0.25 * sin(u * 60)), mat: MAT.stone });
    for (const e of [-0.56, 0.56]) {
      const arch = (u: number): number => (u < 0.13 || u > 0.87 ? -0.05 : 0.8 * sin(((u - 0.13) / 0.74) * PI) ** 0.8);
      sheet(g, (u, v) => p(u, e, arch(u) * v + (Y(u) + 0.07) * (1 - v)), 30, 2, { c: (u, v) => mul(stone, (e * dir > 0 ? 0.8 : 1) * (v > 0.9 ? 1.25 : 0.72 + 0.2 * sin(u * 90 + v * 7))), mat: MAT.stone });
      const rail: P3[] = [];
      for (let i = 0; i <= 14; i++) {
        rail.push(p(i / 14, e, Y(i / 14) + 0.62));
        if (i % 2 === 0) g.rod([p(i / 14, e, Y(i / 14)), p(i / 14, e, Y(i / 14) + 0.62)], 0.018, { c: IRON, mat: MAT.metal });
      }
      g.rod(rail, 0.026, { c: mul(C.brass, 0.85), mat: MAT.metal });
      for (const v of [0, 1]) {
        g.box(p(v, e, 0.45), [0.1, 0.48, 0.1], { c: mul(stone, 1.1), mat: MAT.stone });
        g.ball(p(v, e, 1.03), 0.095, { c: night ? mul(C.gold, 1.4) : mul(C.bone, 0.7), mat: night ? MAT.wax : MAT.stone, glow: night ? 1.2 : 0, seg: 9 });
      }
    }
    if (night) s.lamp([at(c), 1.1, -2.4], 2.4, [1.5, 0.9, 0.4]);
  }
  // Barges along the far side: the Registry's, loaded with it; at night with their lamps lit.
  for (const c of [44, 150, 262]) {
    const g = s.fig(at(c), -6.9);
    hull(g, 1.5, 0.4, mul(C.plum, 0.5));
    g.box([-0.35, 0.55, -0.1], [0.62, 0.2, 0.24], { c: mul(C.plum, 0.4), mat: MAT.wood });
    g.box([-0.35, 0.78, -0.1], [0.7, 0.03, 0.3], { c: mul(C.brass, 0.5), mat: MAT.wood });
    for (let i = 0; i < 3; i++) s.pile(g, 0.5 + i * 0.36, 0.34, -0.05, 4 + floor(r() * 3), night ? 0.5 : 0.7);
    g.rod([[1.36, 0.4, -0.1], [1.4, 1.35, -0.1]], 0.022, { c: OAK, mat: MAT.wood });
    g.ball([1.4, 1.4, -0.1], [0.07, 0.09, 0.07], { c: night ? mul(C.gold, 1.8) : mul(C.frost, 0.2), mat: night ? MAT.wax : MAT.glass, glow: night ? 1.8 : 0, seg: 8 });
    if (night) s.lamp([at(c) + 1.4, 1.35, -6.3], 2.8, [1.8, 1.05, 0.42]);
  }
  // The scribes' desks along the quay.
  if (town.desks) for (const c of [52, 116]) {
    const g = s.fig(at(c), -1.55);
    s.desk(g, 0.5, 0.8, 0.27, mul(C.brass, 0.62));
    sheet(g, (u, v) => [-0.28 + u * 0.44, 0.835 + (1 - v) * 0.09, -0.16 + v * 0.34], 2, 2, { c: C.paper, mat: MAT.script, glow: 0.05 });
    g.box([-0.06, 0.86, -0.12], [0.25, 0.05, 0.06], { c: mul(OAK, 1.2), mat: MAT.wood });
    g.tube([[0.27, 0.83, 0.02], [0.27, 0.91, 0.02], [0.27, 0.93, 0.02]], [0.045, 0.04, 0.02], { c: mul(C.ink, 2), mat: MAT.glass, seg: 8 });
    g.strip([[0.28, 0.9, 0.02], [0.33, 1.03, 0], [0.4, 1.15, -0.03]], [0.004, 0.032, 0.005], [0.7, -0.4, 0.4], { c: C.paper, mat: MAT.paper });
    s.pile(g, 0.36, 0, 0.05, 6);
    g.tube([[-0.75, 0.46, 0.1], [-0.75, 0.5, 0.1]], [0.17, 0.17], { c: mul(OAK, 1.4), mat: MAT.wood, seg: 12 });
    for (let i = 0; i < 3; i++) g.rod([[-0.75 + 0.1 * cos(i * 2.1), 0.46, 0.1 + 0.1 * sin(i * 2.1)], [-0.75 + 0.18 * cos(i * 2.1), 0, 0.1 + 0.18 * sin(i * 2.1)]], 0.018, { c: OAK, mat: MAT.wood });
  }
  // The Registry's door, at the end of the quay: steps, columns, the word over the lintel.
  {
    const X = at(306);
    const g = s.fig(X, -2.35);
    const white = mul(C.bone, night ? 0.4 : 0.78);
    for (let i = 0; i < 3; i++) g.box([0, 0.06 + i * 0.12, 0.72 - i * 0.2], [2.05 - i * 0.1, 0.06, 0.55 - i * 0.02], { c: mul(STONE, 0.95 + i * 0.1), mat: MAT.stone });
    g.box([0, 2.1, -0.75], [1.9, 2.1, 0.25], { c: mul(white, 0.75), mat: MAT.script });
    g.box([3.4, 2.4, -0.95], [1.9, 2.4, 0.25], { c: mul(white, 0.55), mat: MAT.script });
    for (const v of [-1.6, -0.98, 0.98, 1.6]) {
      g.box([v, 0.44, 0.1], [0.22, 0.08, 0.22], { c: white, mat: MAT.stone });
      g.tube([[v, 0.5, 0.1], [v, 0.6, 0.1], [v, 1.8, 0.1], [v, 2.85, 0.1], [v, 2.92, 0.1], [v, 3.02, 0.1]], [0.2, 0.165, 0.16, 0.14, 0.2, 0.22], { c: white, mat: MAT.stone, seg: 14, fold: 0.05, folds: 10 });
    }
    g.box([0, 3.2, 0.02], [1.95, 0.19, 0.36], { c: mul(white, 1.1), mat: MAT.stone });
    g.box([0, 3.2, 0.375], [1.75, 0.145, 0.015], { c: mul(C.plum, 0.16), mat: MAT.stone, rim: 0 });
    g.box([0, 3.42, 0.04], [2.08, 0.045, 0.42], { c: mul(C.brass, 0.8), mat: MAT.metal });
    // Its gable, a book open in it.
    const t = [[-2.0, 3.46], [2.0, 3.46], [0, 4.25]].map(([a, b]) => s.m.vert([X + a, b, -2.1], OUT, a, -b, mul(white, 0.85), 0, MAT.stone, 0.07, 1, 0));
    s.m.tri(t[0], t[1], t[2]);
    for (const v of [-1, 1]) {
      g.rod([[v * 2.08, 3.46, 0.32], [0, 4.3, 0.32]], 0.055, { c: white, mat: MAT.stone });
      sheet(g, (u, w) => [v * u * 0.42, 3.62 + 0.26 * w + 0.05 * sin(u * 3), 0.33 + 0.05 * sin(u * 3)], 4, 1, { c: mul(C.gold, 0.8), mat: MAT.metal });
    }
    // Two leaves of bronze, standing a hand apart, with the hall's light between them.
    s.wall(X - 0.1, X + 0.1, 0.36, 2.65, -2.84, night ? mul(C.gold, 0.5) : mul(C.gold, 0.9), MAT.paper, night ? 0.3 : 0.8);
    for (const v of [-1, 1]) {
      g.box([v * 0.38, 1.5, -0.42], [0.31, 1.14, 0.04], { c: mul(C.brass, 0.55), mat: MAT.metal }, [1, 0, v * 0.18]);
      for (const y of [0.75, 1.5, 2.25]) g.box([v * 0.38, y, -0.375], [0.22, 0.28, 0.015], { c: mul(C.brass, 0.95), mat: MAT.metal }, [1, 0, v * 0.18]);
      g.ball([v * 0.13, 1.45, -0.32], 0.045, { c: C.gold, mat: MAT.metal, seg: 8 });
      g.tube([[v * 1.28, 2.1, -0.4], [v * 1.28, 2.2, -0.4], [v * 1.28, 2.42, -0.4]], [0.05, 0.1, 0.07], { c: night ? mul(C.gold, 1.6) : mul(C.frost, 0.3), mat: night ? MAT.wax : MAT.glass, glow: night ? 1.5 : 0, seg: 9 });
    }
    s.lamp([X, 1.7, -1.3], 2.8, night ? [1.6, 0.95, 0.4] : [0.7, 0.55, 0.35]);
  }
  return ({ m, t, letter }) => {
    // Their own boat, at the near end of the quay, moving on the water.
    const bx = at(12);
    if (abs(bx - CAM.x) < 9) {
      const g = new Fig(m, NONE, [bx, -0.04 + 0.03 * sin(t * 1.5), -3.35], 1, 1, 0.02 * sin(t * 0.9), 0.066);
      hull(g, 1.35, 0.46, mul(C.ember, 0.5));
      g.box([0, 0.42, -0.05], [1.05, 0.025, 0.2], { c: mul(C.brass, 0.6), mat: MAT.wood });
      g.rod([[-0.9, 0.4, 0], [-0.98, 2.3, 0.1]], 0.022, { c: mul(C.brass, 0.9), mat: MAT.wood });
      g.rod([[0.95, 0.5, 0.15], [1.2, 0.25, 0.5], [1.45, 0.4, 0.62]], 0.014, { c: C.brass, mat: MAT.cloth });
    }
    word('REGISTRY', at(306), 3.2, -1.94, 0.33, 19, mul(C.gold, night ? 1.3 : 1.7), letter);
  };
}
/** A word cut into something, letter by letter. */
function word(w: string, x: number, y: number, z: number, gap: number, size: number, c: RGB, letter: Parameters<Live>[0]['letter']): void {
  if (abs(x - CAM.x) > 9) return;
  for (let i = 0; i < w.length; i++) {
    const p = toPage([x + (i - (w.length - 1) / 2) * gap, y, z]);
    letter(p[0], p[1], size, w[i], c, 0, 1);
  }
}

// ---------------------------------------------------------------- the bell towns

interface Hung { x: number; y: number; z: number; r: number; seed: number }
/** A bell on its headstock, mouth down, thrown over by `a`. */
function bell(m: Mesh, b: Hung, a: number, dark: number, far = false): void {
  const S = sin(a);
  const K = cos(a);
  const R = b.r;
  const g = new Fig(m, NONE, [b.x, b.y, b.z], 1, 1, 0, letters(b.z));
  const p = (d: number): P3 => [S * d, -K * d, 0];
  const c = mul(mixc(C.brass, C.gold, 0.3), dark);
  g.tube([p(0.12 * R), p(0.2 * R), p(0.42 * R), p(1.0 * R), p(1.45 * R), p(1.7 * R), p(1.78 * R)], [0.12 * R, 0.42 * R, 0.56 * R, 0.66 * R, 0.8 * R, 1.02 * R, 1.0 * R], { c: (_u, v) => mul(c, v > 0.86 ? 1.5 : 0.75 + 0.3 * sin(v * 40)), mat: MAT.metal, seg: far ? 8 : 16 });
  if (far) return;
  // The clapper goes over late.
  const q = a * 0.5;
  g.rod([p(0.3 * R), [S * 0.3 * R + sin(q) * 1.55 * R, -K * 0.3 * R - cos(q) * 1.55 * R, 0]], 0.022, { c: IRON, mat: MAT.metal });
  g.ball([S * 0.3 * R + sin(q) * 1.6 * R, -K * 0.3 * R - cos(q) * 1.6 * R, 0], 0.14 * R, { c: IRON, mat: MAT.metal, seg: 7 });
}

function belltown(s: Yard, cells: number): Live {
  const r = s.r;
  const night = s.light === 'night';
  const dawn = s.light === 'dawn' || s.light === 'day';
  const x0 = at(-22);
  const x1 = at(cells + 22);
  const bells: Hung[] = [];
  const dim = night ? 0.75 : 1;
  const plaster = (e: number): RGB => mul(mixc(mixc(C.bone, C.rose, dawn ? 0.12 : 0.35), [C.brass, C.lilac, C.dust, C.rose][floor(e * 4)], 0.3), (dawn ? 0.95 : 0.78) * dim);
  const house = (x: number, z: number, w: number, h: number, th: number, near: boolean, inn = false): void => {
    const g = s.fig(x, z);
    const c = plaster(r());
    const d = 1.1;
    g.box([0, h / 2, -d], [w / 2, h / 2, d], { c, mat: MAT.stone, rim: 0.3 });
    // Corner posts, a stone foot, a beam at each floor.
    if (near) {
    g.box([0, 0.16, -d + 0.03], [w / 2 + 0.05, 0.2, d + 0.03], { c: mul(STONE, 0.75 * dim), mat: MAT.stone });
    for (const e of [-1, 1]) g.box([e * (w / 2 - 0.05), h / 2, 0.02], [0.055, h / 2, 0.035], { c: mul(OAK, 0.9), mat: MAT.wood });
    for (const y of [1.45, h - 0.08]) g.box([0, y, 0.03], [w / 2, 0.055, 0.045], { c: mul(OAK, 1.1), mat: MAT.wood });
    }
    // The tower, up through the roof: four posts round a bell, and a cap on them.
    const tw = min(0.52, w * 0.27);
    const tx = (r() - 0.5) * (w - tw * 2) * 0.55;
    const tz = -0.62;
    const y0 = th - 1.22;
    g.box([tx, (h - 0.3 + y0) / 2, tz], [tw, (y0 - h + 0.3) / 2 + 0.01, tw], { c: mul(c, 0.92), mat: MAT.stone, rim: 0.3 });
    g.box([tx, y0, tz], [tw + 0.08, 0.045, tw + 0.08], { c: mul(OAK, 1.3), mat: MAT.wood });
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box([tx + a * (tw - 0.05), y0 + 0.5, tz + b * (tw - 0.05)], [0.045, 0.5, 0.045], { c: mul(OAK, 1.25), mat: MAT.wood });
    if (near) for (const a of [-1, 1]) g.rod([[tx + a * (tw - 0.05), y0 + 0.62, tz + tw - 0.05], [tx + a * (tw - 0.3), y0 + 0.95, tz + tw - 0.05]], 0.026, { c: mul(OAK, 1.2), mat: MAT.wood });
    g.box([tx, y0 + 0.98, tz], [tw + 0.02, 0.05, 0.06], { c: mul(OAK, 1.6), mat: MAT.wood });
    g.box([tx, y0 + 1.04, tz], [tw + 0.13, 0.035, tw + 0.13], { c: mul(OAK, 1.1), mat: MAT.wood });
    const slate = mul(mixc(C.slate, C.plum, 0.4 + r() * 0.3), 0.85 * dim);
    g.tube([[tx, y0 + 1.06, tz], [tx, y0 + 1.2, tz], [tx, y0 + 1.62, tz], [tx, y0 + 1.72, tz]], [(tw + 0.14) * 1.35, (tw + 0.02) * 1.15, 0.06, 0.02], { c: slate, mat: MAT.wood, seg: 4 }, false);
    const b: Hung = { x: x + tx, y: y0 + 0.94, z: z + tz, r: tw * 0.52, seed: r() * 9 };
    if (near) bells.push(b);
    else bell(s.m, b, 0, 0.55, true);
    // The roof, steep, in two slopes: to us, and away.
    const e = 0.16;
    s.quad([[x - w / 2 - e, h - 0.1, z + 0.24], [x + w / 2 + e, h - 0.1, z + 0.24], [x + w / 2 + e, h + 0.85, z - d], [x - w / 2 - e, h + 0.85, z - d]], [0, 0.72, 0.69], slate, MAT.wood);
    if (near) for (const a of [-1, 1]) {
      const p = [[x + a * (w / 2), h - 0.12, z + 0.02], [x + a * (w / 2), h - 0.12, z - d], [x + a * (w / 2), h + 0.78, z - d]].map((v) => s.m.vert(v as P3, [a, 0, 0], v[2], -v[1], mul(c, 0.8), 0, MAT.stone, 0.07, 1, 0));
      s.m.tri(p[0], p[1], p[2]);
      g.rod([[a * (w / 2 + e), h - 0.1, 0.24], [a * (w / 2 + e), h + 0.87, -d]], 0.035, { c: mul(OAK, 1.3), mat: MAT.wood });
    }
    if (!near) return;
    // Shutters closed, and the seams of them stopped with wax against the ringing.
    const cols = w > 1.95 ? 3 : 2;
    const door = floor(r() * cols);
    for (let f = 0; f < 2; f++) for (let a = 0; a < cols; a++) {
      const wx = ((a + 0.5) / cols - 0.5) * (w - 0.14);
      if (f === 0 && a === door) {
        g.box([wx, 0.72, 0.03], [0.25, 0.7, 0.03], { c: mul(OAK, 0.85), mat: MAT.wood });
        for (const v of [-0.13, 0, 0.13]) g.box([wx + v, 0.72, 0.065], [0.055, 0.66, 0.01], { c: mul([C.plum, C.teal, C.brass][floor(r() * 3)], 0.4), mat: MAT.wood });
        g.box([wx, 1.42, 0.05], [0.33, 0.05, 0.07], { c: mul(STONE, dim), mat: MAT.stone });
        g.ball([wx + 0.17, 0.72, 0.09], 0.026, { c: C.brass, mat: MAT.metal, seg: 6 });
        g.box([wx, 0.03, 0.2], [0.34, 0.04, 0.16], { c: mul(STONE, 0.9 * dim), mat: MAT.stone });
        continue;
      }
      const wy = f ? 1.45 + (h - 1.5) * 0.5 : 0.9;
      const hh = min(0.3, (h - 1.6) * 0.38);
      const on = inn ? true : night && r() < 0.16;
      g.box([wx, wy, 0.015], [0.2, hh, 0.02], { c: on ? mul(mixc(C.gold, C.ember, 0.25), 0.7) : [0.02, 0.025, 0.045], mat: on ? MAT.paper : MAT.glass, glow: on ? 0.55 : 0 });
      const shut = !on && r() < 0.75;
      const paint = mul([C.teal, C.plum, C.sage, C.slate][floor(r() * 4)], 0.42 * dim);
      for (const v of [-1, 1]) {
        if (shut) g.box([wx + v * 0.1, wy, 0.055], [0.093, hh, 0.014], { c: paint, mat: MAT.wood });
        else g.box([wx + v * 0.31, wy, 0.05], [0.093, hh, 0.014], { c: paint, mat: MAT.wood }, [1, 0, -v * 0.25]);
      }
      if (shut) for (let q = 0; q < 4; q++) g.ball([wx + (r() - 0.5) * 0.04, wy + (q / 3 - 0.5) * hh * 1.7, 0.072], [0.024 + r() * 0.014, 0.04 + r() * 0.03, 0.014], { c: mul(C.bone, 0.85 * dim), mat: MAT.wax, seg: 6 });
      g.box([wx, wy - hh - 0.03, 0.06], [0.25, 0.022, 0.06], { c: mul(STONE, dim), mat: MAT.stone });
      if (on) for (const v of [-0.2, 0, 0.2]) { g.box([wx + v, wy, 0.045], [0.016, hh, 0.016], { c: OAK, mat: MAT.wood }); g.box([wx, wy + v * hh * 4.6, 0.045], [0.2, 0.016, 0.016], { c: OAK, mat: MAT.wood }); }
      if (on && f === 0) s.lamp([x + wx, wy, z + 0.6], 2.0, [1.3, 0.75, 0.32]);
    }
    // The rope of its bell, down the front to where a hand can reach it.
    const px = tx > 0 ? -w / 2 + 0.14 : w / 2 - 0.14;
    g.rod([[tx + (tx > 0 ? -tw : tw) * 0.7, y0 + 0.02, tz + tw + 0.05], [px, h + 0.02, 0.28], [px, 1.05, 0.12]], 0.012, { c: mul(C.brass, 0.9), mat: MAT.cloth });
    g.tube([[px, 1.05, 0.12], [px, 0.96, 0.12], [px, 0.86, 0.12]], [0.02, 0.034, 0.024], { c: mul(C.rose, 0.6), mat: MAT.cloth, seg: 7 });
  };
  // The next street up the hill, and the one over it; then this one.
  for (const [z, lift, k] of [[-10.5, 1.0, 3.1], [-6.6, 0.35, 2.7]] as Array<[number, number, number]>)
    for (let x = x0 - 4 + r(); x < x1 + 4; ) {
      const w = 1.6 + r() * 0.6;
      const h = 2.2 + lift + r() * 0.4;
      house(x + w / 2, z - r() * 0.4, w, h, h + 1.35 + r() * 0.25, false);
      x += w * (0.8 + k * 0.14) + r() * 0.5;
    }
  const inn = at(240);
  let i = 0;
  for (let x = x0; x < at(300); i++) {
    const w = 1.7 + r() * 0.65;
    const h = 2.2 + r() * 0.45;
    const here = abs(x + w / 2 - inn) < w / 2 + 0.05;
    house(x + w / 2, -2.55 - r() * 0.12, w, h, h + 1.42 + r() * 0.35, true, here);
    if (here) {
      const g = s.fig(x + w - 0.2, -2.4);
      g.rod([[0, 1.98, 0], [0, 1.98, 0.55]], 0.02, { c: IRON, mat: MAT.metal });
      const q = s.fig(x + w - 0.2, -1.9);
      q.hang = 1.98;
      q.give = 0.6;
      q.box([0, 1.72, 0], [0.24, 0.17, 0.018], { c: mul(C.plum, 0.8), mat: MAT.wood });
      q.ball([0, 1.74, 0.02], [0.1, 0.09, 0.02], { c: C.gold, mat: MAT.metal, seg: 9 });
    }
    x += w + (r() < 0.35 ? 0.55 + r() * 0.35 : 0.1);
  }
  // The road up: a gate of two stone piers with a bell between them, and the wall going off from it.
  {
    const g = s.fig(at(316), -2.3);
    for (const v of [-1, 1]) {
      g.box([v * 0.95, 1.35, 0], [0.26, 1.35, 0.26], { c: mul(STONE, dim), mat: MAT.stone });
      g.box([v * 0.95, 2.74, 0], [0.34, 0.06, 0.34], { c: mul(STONE, 1.3 * dim), mat: MAT.stone });
    }
    const arch: P3[] = [];
    for (let q = 0; q <= 10; q++) arch.push([-0.95 * cos((q / 10) * PI), 2.8 + 0.6 * sin((q / 10) * PI), 0]);
    g.tube(arch, [[0.13, 0.2]], { c: mul(STONE, 1.1 * dim), mat: MAT.stone, seg: 8 });
    g.box([2.9, 0.6, 0.02], [1.7, 0.6, 0.15], { c: mul(STONE, 0.8 * dim), mat: MAT.stone });
    bells.push({ x: at(316), y: 3.28, z: -2.3, r: 0.34, seed: 4 });
  }
  return ({ m, t, wind, letter }) => {
    for (const b of bells) {
      if (abs(b.x - CAM.x) > 8.6) continue;
      const ring = max(0, min(1, town.peal));
      bell(m, b, sin(t * 3.1 + b.seed) * (0.05 * min(1, abs(wind)) + 0.62 * ring) + 0.02, night ? 0.6 : 0.9);
      if (ring > 0.2) for (let k = 0; k < 3; k++) {
        const v = (t * 0.55 + k / 3 + b.seed) % 1;
        for (const d of [-1, 1]) {
          const p = toPage([b.x + d * (0.35 + v * 1.3), b.y - 0.25 + v * 0.1, b.z + 0.5]);
          letter(p[0], p[1], 11 + 7 * v, d < 0 ? '(' : ')', mul(C.bone, 0.9 * ring * (1 - v)), 0, 0);
        }
      }
    }
  };
}

// ---------------------------------------------------------------- building one

const kept = new Shelf<Land>();
export function townOf(street: string, light: string, cells: number, props: () => Mesh): Land {
  const key = `town:${street}:${light}:${town.drowned}:${street === 'canal' ? town.desks : street === 'registry' ? town.ring : ''}`;
  const had = kept.get(key);
  if (had) return had;
  const s = new Yard(street === 'canal' || street === 'belltown' ? props() : new Mesh(), [...street].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 53), light);
  const live = street === 'canal' ? canal(s, cells) : street === 'registry' ? registry(s, cells) : street === 'stacks' ? stacks(s, cells) : belltown(s, cells);
  return kept.put({ key, mesh: s.m, grass: new Float32Array(0), lamps: s.lamps, live, z: -40, wrap: 16, ground: street === 'canal' ? { kind: GROUND.water, a: light === 'night' ? [0.05, 0.08, 0.13] : [0.24, 0.42, 0.46], b: [0.2, 0.3, 0.4], wet: 1 } : undefined });
}
