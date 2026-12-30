// The country streets, built: the Reedways on its stilts, the Tollhouse hall, the Kilnhold, the high moor, the Blank
// Parish and the Scattering Ring. On these the painted sheet is only the sky, hung a long way off. The hills, houses,
// stones and kilns stand on the ground (or in the water) at their own size, and go by at their own speed.
//
// The walk says where it is and what hour (`land`); while `land.on`, its painters leave out whatever is built here.

import { Shelf } from './shelf';
import { CAM, MAT, Mesh, P3, PointLight, RGB, metre, toPage } from './gl';
import { C, Fig, mixc, mul } from './body';
import { GROUND } from './ground';
import { GILT, PALE, written } from './letters';

export const land = {
  /** This frame's street is one of ours, and the lit look is taking it. */
  on: false,
  /** A testimony: the place as it was. */
  past: false,
  /** What else has changed about it: the kiln-boats in, the river at the bottom of the moor. */
  more: false,
  /** Sera is close enough to the old stone for its hollow to show. */
  near: false,
  /** Which of the Tollhouse's walls: the papered hall, the hall with Wren's seedling in it, or the back wall that the water writes on. */
  hall: '' as '' | 'seed' | 'salt',
};
const HERE = new Set(['reedways', 'tollhouse', 'kilnhold', 'moor', 'parish', 'ring']);
export const isLand = (street: string): boolean => HERE.has(street);

type Lamp = PointLight & { seed: number };
type Letter = (x: number, y: number, size: number, ch: string, c: RGB, turn?: number, solid?: number) => void;
type Disc = (x: number, y: number, size: number, c: RGB) => void;
export type Live = (o: { m: Mesh; lights: PointLight[]; t: number; wind: number; letter: Letter; disc: Disc }) => void;
export interface Land {
  key: string;
  mesh: Mesh;
  grass: Float32Array;
  lamps: Lamp[];
  /** How far off the painted sky hangs. */
  z: number;
  /** The grass comes round again after this many metres. */
  wrap: number;
  ground?: { kind: number; a: RGB; b: RGB; wet: number };
  live: Live;
}

const M0 = metre(0);
/** Where a cell of the old painted street is, in metres along the built one. */
const at = (cell: number): number => (cell * 6 - 480) * M0;
const NONE: PointLight[] = [];
/** Letters a little bigger the further off a thing is, so that far walls don't turn to noise. */
const letters = (z: number): number => (0.066 * (CAM.d - z)) / CAM.d;

type Rand = () => number;
function dice(seed: number): Rand {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
const smooth = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** One street being built. */
export class Site {
  readonly mesh: Mesh;
  readonly lamps: Lamp[] = [];
  readonly grass: number[] = [];
  readonly r: Rand;
  constructor(mesh: Mesh, seed: number, public night: boolean) {
    this.mesh = mesh;
    this.r = dice(seed);
  }
  fig(x: number, z: number, yaw = 0, k = 1, y = 0): Fig {
    return new Fig(this.mesh, NONE, [x, y, z], k, 1, yaw, letters(z) / k);
  }
  lamp(p: P3, r: number, c: RGB): void {
    this.lamps.push({ p, r, c, seed: this.r() * 9 });
  }
  blade(x: number, z: number, h: number, c: RGB, reed = 0): void {
    this.grass.push(((x % WRAP) + WRAP) % WRAP, z, h, this.r(), c[0], c[1], c[2], reed);
  }

  /**
   * Rising ground: `h(x, z)` metres of it, from x0 to x1, in bands going back through `zs`. Each band has letters of
   * its own, sized to how far off it is.
   */
  rise(x0: number, x1: number, zs: number[], step: number, h: (x: number, z: number) => number, c: (x: number, z: number, y: number) => RGB, mat: number): void {
    const m = this.mesh;
    const n = Math.ceil((x1 - x0) / step);
    for (let q = 0; q + 1 < zs.length; q++) {
      const w = CAM.d - (zs[q] + zs[q + 1]) / 2;
      const gs = (0.075 * w) / CAM.d;
      const rows: number[][] = [[], []];
      for (let e = 0; e < 2; e++) {
        const z = zs[q + e];
        for (let i = 0; i <= n; i++) {
          const x = x0 + i * step;
          const y = h(x, z);
          const dx = (h(x + 0.3, z) - h(x - 0.3, z)) / 0.6;
          const dz = (h(x, z + 0.3) - h(x, z - 0.3)) / 0.6;
          const l = Math.hypot(dx, 1, dz);
          // Down the page, not down the slope: a hill seen edge on would stretch its letters into streaks.
          rows[e].push(m.vert([x, y, z], [-dx / l, 1 / l, -dz / l], x, ((CAM.h - y) / (CAM.d - z)) * w, c(x, z, y), 0, mat, gs, 1, 0));
        }
      }
      for (let i = 0; i < n; i++) {
        m.tri(rows[0][i], rows[0][i + 1], rows[1][i]);
        m.tri(rows[1][i], rows[0][i + 1], rows[1][i + 1]);
      }
    }
  }

  /** A flat patch lying on the ground: a path, a plank, still water. */
  patch(x0: number, x1: number, z0: number, z1: number, y: number, c: RGB, mat: number, glow = 0): void {
    const m = this.mesh;
    const gs = letters((z0 + z1) / 2);
    const q = ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as Array<[number, number]>).map(([x, z]) => m.vert([x, y, z], [0, 1, 0], x, -z * 0.35, c, glow, mat, gs, 1, 0));
    m.tri(q[0], q[1], q[2]);
    m.tri(q[0], q[2], q[3]);
  }

  /** The end wall under a pitched roof. */
  gable(g: Fig, w: number, y: number, rise: number, z: number, c: RGB, mat: number, gs: number): void {
    const m = this.mesh;
    const t = ([[-w, y], [w, y], [0, y + rise]] as Array<[number, number]>).map(([x, yy]) => m.vert(g.out([x, yy, z]), [0, 0, 1], x, -yy, c, 0, mat, gs, 1, 0));
    m.tri(t[0], t[1], t[2]);
  }

  /** A window, four panes in a frame: lit or dark. */
  window(g: Fig, x: number, y: number, z: number, w: number, h: number, lit: boolean, frame: RGB): void {
    g.box([x, y, z], [w, h, 0.02], { c: lit ? mul(mixc(C.gold, C.ember, this.r() * 0.35), 0.95) : [0.035, 0.045, 0.075], mat: lit ? MAT.paper : MAT.glass, glow: lit ? 0.85 : 0 });
    for (const s of [-1, 0, 1]) g.box([x + s * w, y, z + 0.03], [0.022, h + 0.03, 0.018], { c: frame, mat: MAT.wood });
    for (const s of [-1, 0, 1]) g.box([x, y + s * h, z + 0.03], [w + 0.03, 0.022, 0.018], { c: frame, mat: MAT.wood });
  }

  /** A standing stone: a slab split from the hill, one shoulder higher than the other, let into the turf. `names`: pressed with them as high as a woman can reach ('lettered': somebody else writes on it, letters.ts). */
  stone(x: number, z: number, h: number, w: number, o: { names?: boolean | 'lettered'; c?: RGB; lean?: number; yaw?: number; y?: number } = {}): Fig {
    const r = this.r;
    const g = this.fig(x, z, o.yaw ?? (r() - 0.5) * 0.5, 1, o.y ?? 0);
    const ln = o.lean ?? (r() - 0.5) * 0.14 * h;
    const c = o.c ?? mul(mixc(C.dust, C.bone, 0.3 + r() * 0.3), this.night ? 0.95 : 0.85);
    const d = w * (0.4 + r() * 0.12);
    const [q0, q1, q2] = [r() * 6, r() * 6, r() * 6];
    const tilt = (r() > 0.5 ? 1 : -1) * (0.05 + r() * 0.09);
    // How high the top is across it, how wide it is on the way up, and how far its face stands out.
    const top = (u: number): number => h * (1 - tilt * u - 0.1 * Math.abs(u) ** 2.4 - 0.05 * Math.abs(u) ** 9 + 0.012 * Math.sin(u * 5 + q0));
    const wide = (v: number): number => w * (1.06 - 0.14 * v - 0.2 * v ** 7 + 0.045 * Math.sin(v * 5.3 + q1) + 0.02 * Math.sin(v * 13 + q2));
    const face = (u: number, v: number): number => d * (1 - Math.abs(u) ** 3.2) * (1 - 0.72 * v ** 9) * (1 + 0.09 * Math.sin(u * 3.1 + v * 4 + q1) + 0.06 * Math.sin(v * 9 - u * 5 + q0));
    const p = (u: number, v: number): P3 => [ln * v + u * wide(v), -0.2 + v * (top(u) + 0.2), face(u, v)];
    const NX = 8;
    const NY = 9;
    const m = this.mesh;
    const gs = letters(z);
    const first = m.nv;
    for (let b = 0; b <= NY; b++)
      for (let a = 0; a <= NX; a++) {
        const u = (a / NX) * 2 - 1;
        const v = b / NY;
        const e = 0.04;
        const fx = (face(Math.min(1, u + e), v) - face(Math.max(-1, u - e), v)) / ((Math.min(1, u + e) - Math.max(-1, u - e)) * w);
        const fy = (face(u, Math.min(1, v + e)) - face(u, Math.max(0, v - e))) / ((Math.min(1, v + e) - Math.max(0, v - e)) * h);
        const l = Math.hypot(fx, fy, 1);
        const cy = Math.cos(o.yaw ?? 0);
        const at0 = p(u, v);
        // Damp and moss at the foot, weather down the face.
        const k = 0.72 + 0.34 * v + 0.1 * Math.sin(u * 4 + v * 7 + q2) + 0.09 * Math.sin(u * 11 - v * 3 + q0);
        m.vert(g.out(at0), [(-fx / l) * cy, -fy / l, 1 / l], at0[0], -at0[1], mixc(mul(c, k), this.turf, Math.max(0, 0.45 - v * 3)), 0, MAT.stone, gs, 1, 0.3);
      }
    const W = NX + 1;
    for (let b = 0; b < NY; b++) for (let a = 0; a < NX; a++) {
      const q = first + b * W + a;
      m.tri(q, q + 1, q + W);
      m.tri(q + W, q + 1, q + W + 1);
    }
    // The turf comes up round its foot.
    g.tube([[0, 0.1, 0], [0, 0.035, 0], [0, -0.05, 0]], [[w * 1.0, d * 0.9], [w * 1.3, d * 1.45], [w * 1.6, d * 2]], { c: mul(this.turf, 0.95), mat: MAT.earth, seg: 11, rim: 0 }, false);
    for (let i = 0; i < 9; i++) {
      const f = ((i + r()) / 9) * 2 - 1;
      const t0: P3 = [f * w * 1.15, -0.02, d * (1.15 - 0.55 * f * f) + r() * 0.12];
      g.strip([t0, [t0[0] + (r() - 0.5) * 0.16, 0.16 + r() * 0.16, t0[2] + 0.03]], [0.05, 0.008], [1, 0, 0], { c: mul(this.turf, 1.3 + r() * 0.9), mat: MAT.leaf, rim: 0 });
    }
    if (o.names) {
      const reach = Math.min(h * 0.82, 1.75);
      for (let y = 0.34; y < reach; y += 0.172) {
        // Pressed in while the ash was warm: a name to a line, or two short ones.
        let u = -0.78 + r() * 0.06;
        while (u < 0.62) {
          const l = Math.min(0.78 - u, 0.22 + r() * 0.42);
          const a = p(u, (y + 0.2) / (h + 0.2));
          const b = p(u + l, (y + 0.2) / (h + 0.2));
          const dip = (r() - 0.5) * 0.012;
          if (o.names !== 'lettered') g.strip([[a[0], y, a[2] + 0.014], [(a[0] + b[0]) / 2, y, face(u + l / 2, y / h) + 0.018], [b[0], y + dip, b[2] + 0.014]], 0.098, [0, 1, 0], { c: mul(mixc(C.bone, C.ember, 0.1), this.night ? 0.62 : 0.8), mat: MAT.script, glow: this.night ? 0.05 : 0.02, g: 1.35, rim: 0 });
          u += l + 0.1 + r() * 0.1;
        }
      }
    }
    this.onStone = (u, y) => g.out(p(u, (y + 0.2) / (h + 0.2)));
    return g;
  }
  /** A spot on the face of the last stone put up: how far across it (-1 to 1), how far up (m). */
  onStone: (u: number, y: number) => P3 = () => [0, 0, 0];
  turf: RGB = mul(C.dust, 0.4);

  /** A door: by day standing open on the dark, by night shut, with the light inside showing round the edge of it. */
  door(g: Fig, x: number, y: number, z: number, w: number, h: number, wood: RGB, dark: RGB): void {
    if (!this.night) {
      g.box([x, y + h, z], [w, h, 0.015], { c: dark, mat: MAT.wood });
      return;
    }
    g.box([x, y + h, z - 0.005], [w, h, 0.012], { c: mul(C.gold, 0.8), mat: MAT.wax, glow: 0.7, rim: 0 });
    for (let i = 0; i < 4; i++) g.box([x + (i - 1.5) * w * 0.485, y + h + 0.012, z + 0.02], [w * 0.236, h - 0.03, 0.014], { c: mul(wood, 0.75 + this.r() * 0.35), mat: MAT.wood });
    for (const q of [0.45, 1.5]) g.box([x, y + h * q, z + 0.04], [w * 0.92, 0.045, 0.01], { c: mul(wood, 1.2), mat: MAT.wood });
    g.ball([x + w * 0.72, y + h * 0.95, z + 0.06], 0.028, { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 5 });
  }

  /** A dry wall of loose stones, tumbled where `gap` says. */
  wall(x0: number, x1: number, z0: number, z1: number, h: number, c: RGB, gap = 0.15): void {
    const r = this.r;
    const L = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(z1 - z0, x1 - x0);
    const g = this.fig(x0, z0, yaw);
    const rows = Math.max(1, Math.round(h / 0.19));
    for (let j = 0; j < rows; j++)
      for (let f = (j % 2) * 0.14; f < L; ) {
        const l = 0.15 + r() * 0.13;
        if (j < 1 || r() > gap * (0.4 + j / rows)) g.box([f + l, 0.09 + j * 0.185, (r() - 0.5) * 0.05], [l * 0.96, 0.088, 0.17 - j * 0.008], { c: mul(c, 0.68 + r() * 0.5), mat: MAT.stone }, [1, (r() - 0.5) * 0.05, 0]);
        f += l * 2;
      }
  }

  /** A post with a lamp hung on it. */
  lampPost(x: number, z: number, h: number, on: boolean): void {
    const g = this.fig(x, z);
    const wood = mul(C.brass, 0.42);
    g.tube([[0, -0.4, 0], [0.02, h, 0], [0.02, h + 0.04, 0]], [0.062, 0.05, 0.03], { c: wood, mat: MAT.wood, seg: 7 });
    g.rod([[0, h - 0.12, 0], [0.32, h - 0.02, 0.02]], 0.022, { c: wood, mat: MAT.wood });
    const q = this.fig(x + 0.32, z + 0.02);
    q.hang = h - 0.02;
    q.give = 0.55;
    q.rod([[0, h - 0.02, 0], [0, h - 0.2, 0]], 0.008, { c: C.slate, mat: MAT.metal });
    q.tube([[0, h - 0.18, 0], [0, h - 0.26, 0]], [0.03, 0.1], { c: mul(C.slate, 0.8), mat: MAT.metal, seg: 8 });
    q.tube([[0, h - 0.26, 0], [0, h - 0.46, 0]], [0.07, 0.07], on ? { c: mul(C.gold, 1.4), mat: MAT.wax, glow: 1.5, seg: 8, rim: 0 } : { c: mul(C.frost, 0.18), mat: MAT.glass, seg: 8 });
    q.tube([[0, h - 0.46, 0], [0, h - 0.49, 0]], [0.09, 0.09], { c: mul(C.slate, 0.8), mat: MAT.metal, seg: 8 });
    if (on) this.lamp([x + 0.32, h - 0.36, z + 0.25], 2.7, [1.9, 1.1, 0.46]);
  }
}
const WRAP = 24;

// ---------------------------------------------------------------- what moves

/** Sparks going up and away on the wind, from anywhere along the bottom of the page. */
function sparks(n: number, t: number, letter: Letter, k = 1): void {
  for (let i = 0; i < n; i++) {
    const a = frac(Math.sin(i * 12.9898 + 4) * 43758.5453);
    const b = frac(Math.sin(i * 78.233 + 1) * 24634.6345);
    const life = frac(t * (0.05 + a * 0.05) + b);
    const x = ((a * 7.3 % 1) * 1100 + life * 300 + Math.sin(t * 0.9 + i) * 14) % 1060 - 50;
    const y = 372 - life * 350 + Math.sin(t * 1.7 + i * 2.1) * 6;
    const v = Math.sin(Math.PI * Math.min(1, life * 1.1)) * (0.6 + 0.4 * Math.sin(t * 9 + i * 5)) * k;
    if (v > 0.03) letter(x, y, 5 + 4 * b, life < 0.6 ? '*' : '.', mul(life < 0.45 ? C.gold : C.ember, 1.7 * v), i, 0);
  }
}
const frac = (v: number): number => v - Math.floor(v);

/** Smoke off a chimney or a kiln: soft pale breaths, wider and fainter as they climb. */
export function smoke(p: P3, t: number, wind: number, n: number, size: number, c: RGB, disc: Disc): void {
  const [x, y] = toPage(p);
  if (x < -160 || x > 1120) return;
  const px = 1 / metre(p[2]);
  for (let i = 0; i < n; i++) {
    const k = frac(t * 0.09 + i / n);
    const v = Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - k * 0.5);
    disc(x + (k * k * (0.9 + wind * 1.6) + Math.sin(t * 0.6 + i * 1.7) * 0.10 * k) * px * 1.6, y - k * px * 1.9, (size * (0.5 + k * 1.7)) * px, mul(c, v));
  }
}

/** The moon, or a low sun: far beyond the hills, going along with whoever is walking. */
export function disk(m: Mesh, px: number, py: number, size: number, c: RGB, glow: number): void {
  const z = -37;
  const k = metre(z);
  const p: P3 = [CAM.x + (px - 480) * k, CAM.h - (py - CAM.hz) * k, z];
  new Fig(m, NONE, p, 1, 1, 0, 0.2).ball([0, 0, 0], size * k, { c: (u, v) => mul(c, 0.86 + 0.14 * Math.sin(u * 19) * Math.sin(v * 13 + 1)), mat: MAT.relief, glow, seg: 12, rim: 0 });
}

/** Stars, a few brighter than the rest: far beyond the hills, so whatever stands up hides them. */
function stars(m: Mesh, t: number): void {
  const z = -37.5;
  const k = metre(z);
  for (let i = 0; i < 64; i++) {
    const a = frac(Math.sin(i * 12.9898 + 2) * 43758.5453);
    const b = frac(Math.sin(i * 78.233 + 3) * 24634.6345);
    const big = i % 7 === 0;
    const v = (big ? 1.5 : 0.85) * (0.62 + 0.38 * Math.sin(t * (0.7 + a) + i * 2.4)) * (1 - b * 0.6);
    const h = (big ? 1.5 : 0.95) * k;
    const x = CAM.x + (a * 1000 - 500) * k;
    const y = CAM.h - (8 + b * 175 - CAM.hz) * k;
    const o = m.nv;
    for (let q = 0; q < 4; q++) m.put(x + (q === 1 || q === 2 ? h : -h), y + (q > 1 ? h : -h), z, 0, 0, 1, 0.5, 0.5, C.bone[0], C.bone[1], C.bone[2], v, MAT.wax, 9, 1, 0);
    m.tri(o, o + 1, o + 2);
    m.tri(o, o + 2, o + 3);
  }
}

// ---------------------------------------------------------------- the Reedways

const WATERS = { kind: GROUND.water, a: [0.13, 0.2, 0.3] as RGB, b: [0.2, 0.3, 0.4] as RGB, wet: 1 };

/** A house on legs in the river, built to drown and be built again: boards, a reed roof, a gallery and a way across. */
function stiltHouse(s: Site, x: number, z: number, w: number, h: number, up: number, o: { toll?: boolean; plain?: boolean; gable?: boolean } = {}): void {
  const { r } = s;
  const g = s.fig(x, z, o.toll ? 0 : (r() - 0.5) * 0.12);
  const gs = letters(z);
  const d = o.toll ? 1.25 : 0.95;
  const wood = mul(mixc(C.brass, C.slate, 0.2), s.night ? 0.42 : 0.56);
  const wall = mul(mixc(C.brass, C.dust, 0.15 + r() * 0.45), s.night ? 0.46 : 0.64);
  const thatch = mul(mixc(C.sage, C.brass, 0.35 + r() * 0.35), s.night ? 0.42 : 0.62);
  // Legs, the front ones in plain sight and braced.
  const n = Math.max(3, Math.round(w / 1.05));
  for (let i = 0; i <= n; i++) {
    const f = -w / 2 + 0.1 + (i / n) * (w - 0.2);
    for (const q of o.plain ? [d + 0.4] : [d + 0.42, -d * 0.6]) g.tube([[f + (r() - 0.5) * 0.08, -0.5, q + 0.05], [f, up, q]], [0.075, 0.062], { c: wood, mat: MAT.wood, seg: 6 });
    if (i < n && i % 2 === 0) g.rod([[f, 0.04, d + 0.45], [f + (w - 0.2) / n, up - 0.05, d + 0.42]], 0.028, { c: wood, mat: MAT.wood, seg: 5 });
  }
  // The floor, and the gallery along the front of it.
  g.box([0, up, 0.24], [w / 2 + 0.22, 0.055, d + 0.32], { c: mul(wood, 1.25), mat: MAT.wood });
  // The walls: the boards stand out from each other a little, and the corner posts from them.
  g.box([0, up + h / 2, 0], [w / 2, h / 2, d], { c: wall, mat: MAT.wood });
  const boards = Math.round(w / 0.27);
  if (!o.plain) for (let i = 0; i < boards; i++) {
    const f = -w / 2 + ((i + 0.5) / boards) * w;
    g.box([f, up + h / 2, d + 0.012], [(w / boards) * 0.46, h / 2 - 0.01, 0.014], { c: mul(wall, 0.78 + r() * 0.5), mat: MAT.wood });
  }
  for (const q of [-1, 1]) g.box([q * w / 2, up + h / 2, d], [0.065, h / 2, 0.065], { c: mul(wood, 1.15), mat: MAT.wood });
  // The roof: thatch thick at the eaves, its ridge bound.
  const over = 0.3;
  const top = up + h;
  if (o.gable) {
    const rh = w * 0.42;
    s.gable(g, w / 2, top - 0.02, rh, d + 0.01, mul(wall, 0.9), MAT.wood, gs);
    for (const q of [-1, 1]) {
      g.strip([[q * (w / 2 + over), top - 0.2, 0], [q * w * 0.27, top + rh * 0.52, 0], [0, top + rh + 0.09, 0]], (d + 0.34) * 2, [0, 0, 1], { c: (_u, v) => mul(thatch, 0.75 + v * 0.45), mat: MAT.leaf });
      // The cut end of the thatch, a hand thick.
      g.strip([[q * (w / 2 + over), top - 0.24, d + 0.35], [q * w * 0.27, top + rh * 0.46, d + 0.35], [0, top + rh, d + 0.35]], 0.2, [q * 0.5, 0.86, 0], { c: mul(thatch, 1.2), mat: MAT.leaf });
    }
  } else {
    const rh = 0.85 + w * 0.09;
    const W = w + over * 2;
    g.strip([[0, top - 0.24, d + 0.42], [0, top + 0.1, d + 0.24], [0, top + rh * 0.62, d * 0.4], [0, top + rh, 0]], [W, W, W * 0.985, W * 0.95], [1, 0, 0], { c: (_u, v) => mul(thatch, 0.72 + v * 0.5), mat: MAT.leaf });
    g.strip([[0, top + rh, 0], [0, top - 0.2, -d - 0.3]], [W * 0.95, W], [1, 0, 0], { c: thatch, mat: MAT.leaf });
    g.box([0, top - 0.29, d + 0.38], [W / 2, 0.055, 0.05], { c: mul(thatch, 0.62), mat: MAT.leaf });
    g.tube([[-W * 0.475, top + rh, 0], [0, top + rh + 0.05, 0], [W * 0.475, top + rh, 0]], [0.11, 0.1, 0.11], { c: mul(thatch, 1.35), mat: MAT.leaf, seg: 7 });
    for (let i = 0; i < 5 && !o.plain; i++) {
      const f = (i / 4 - 0.5) * W * 0.86;
      g.rod([[f - 0.09, top + rh - 0.2, 0.32], [f, top + rh + 0.13, 0.02]], 0.018, { c: wood, mat: MAT.wood, seg: 4 });
      g.rod([[f + 0.09, top + rh - 0.2, 0.32], [f, top + rh + 0.13, 0.02]], 0.018, { c: wood, mat: MAT.wood, seg: 4 });
    }
  }
  const dark: RGB = [0.012, 0.014, 0.024];
  // The door: open on the dark, or on a lamp left burning.
  const dw = o.toll ? 0.46 : 0.33;
  const dh = o.toll ? 1.0 : 0.87;
  s.door(g, 0, up, d + 0.03, dw, dh, wood, dark);
  for (const q of [-1, 1]) g.box([q * (dw + 0.05), up + dh, d + 0.05], [0.055, dh + 0.06, 0.05], { c: mul(wood, 1.3), mat: MAT.wood });
  g.box([0, up + dh * 2 + 0.06, d + 0.05], [dw + 0.13, 0.06, 0.06], { c: mul(wood, 1.3), mat: MAT.wood });
  const wx = w * (o.toll ? 0.36 : 0.32);
  for (const q of [-1, 1]) {
    const lit = s.night && (o.toll || r() > 0.2);
    s.window(g, q * wx, up + h * 0.6, d + 0.03, o.toll ? 0.32 : 0.23, o.toll ? 0.34 : 0.26, lit, mul(wood, 1.2));
    if (lit && !o.plain && q > 0) s.lamp([x + q * wx, up + h * 0.55, z + d + 0.6], 2.1, [1.35, 0.75, 0.3]);
  }
  if (o.plain) return;
  // The gallery's rail, and the plank across to the boardwalk, with a hand-rope.
  for (const q of [-1, 1]) {
    const a = q * 0.52;
    const b = q * (w / 2 + 0.16);
    g.rod([[a, up + 0.62, d + 0.5], [b, up + 0.62, d + 0.5]], 0.026, { c: mul(wood, 1.2), mat: MAT.wood, seg: 5 });
    for (let i = 0; i < 3; i++) g.rod([[a + ((b - a) * i) / 2, up, d + 0.5], [a + ((b - a) * i) / 2, up + 0.64, d + 0.5]], 0.024, { c: mul(wood, 1.2), mat: MAT.wood, seg: 4 });
  }
  const reach = -2.3 - z;
  g.strip([[0, up + 0.05, d + 0.5], [0, 0.05, reach]], 0.62, [1, 0, 0], { c: mul(wood, 1.5), mat: MAT.wood });
  for (const q of [-1, 1]) {
    g.rod([[q * 0.33, 0.62, reach], [q * 0.33, up * 0.5 + 0.42, (reach + d + 0.5) / 2], [q * 0.33, up + 0.64, d + 0.5]], 0.011, { c: C.brass, mat: MAT.cloth, seg: 4 });
    g.tube([[q * 0.33, -0.3, reach], [q * 0.33, 0.68, reach]], [0.04, 0.034], { c: wood, mat: MAT.wood, seg: 6 });
  }
  if (o.toll) {
    // Its outside walls are pinned with fares too, and nobody has ever taken one down.
    for (let i = 0; i < 120; i++) {
      const f = (r() - 0.5) * (w - 0.24);
      const y = up + 0.25 + r() * (h - 0.4);
      if (Math.abs(f) < dw + 0.24 && y < up + dh * 2 + 0.3) continue;
      if (Math.abs(Math.abs(f) - wx) < 0.46 && Math.abs(y - up - h * 0.6) < 0.5) continue;
      if (Math.abs(f) < 1.25 && y > up + h - 0.62) continue;
      const tilt = (r() - 0.5) * 0.35;
      g.box([f, y, d + 0.045 + r() * 0.012], [0.085 + r() * 0.05, 0.05 + r() * 0.03, 0.004], { c: mul(C.bone, (s.night ? 0.42 : 0.55) * (0.6 + r() * 0.5)), mat: MAT.paper, g: 0.8 }, [1, tilt, 0]);
    }
    g.box([0, up + h - 0.34, d + 0.07], [1.2, 0.2, 0.03], { c: mul(C.panel, 1.6), mat: MAT.wood });
    for (const q of [-1, 1]) g.box([0, up + h - 0.34 + q * 0.2, d + 0.1], [1.24, 0.02, 0.02], { c: mul(C.brass, 0.7), mat: MAT.wood });
  }
  if (!s.night && !o.toll && r() > 0.35) {
    // Washing on the gallery, by day.
    const y = up + h - 0.42;
    const q = s.fig(x, z);
    q.hang = y;
    q.give = 0.5;
    const side = r() > 0.5 ? 1 : -1;
    q.rod([[side * 0.5, y, d + 0.52], [side * (w / 2 + 0.1), y + 0.03, d + 0.52]], 0.008, { c: C.brass, mat: MAT.cloth, seg: 4 });
    for (let i = 0; i < 3; i++) {
      const f = side * (0.62 + i * 0.3);
      if (Math.abs(f) > w / 2) break;
      q.strip([[f, y, d + 0.53], [f + 0.01, y - 0.26, d + 0.56], [f, y - 0.46 - r() * 0.12, d + 0.54]], 0.22, [1, 0, 0], { c: mul([C.rose, C.bone, C.lilac, C.teal][Math.floor(r() * 4)], 0.7), mat: MAT.cloth });
    }
  }
}

function boat(s: Site, x: number, z: number, L: number, c: RGB, yaw = 0): Fig {
  const g = s.fig(x, z, yaw);
  const H = L / 2;
  // An open hull: the skin of it from stem to stern, the gunwale, the dark inside.
  g.tube([[-H, 0.46, 0], [-H * 0.86, 0.2, 0], [-H * 0.4, 0.06, 0], [H * 0.4, 0.06, 0], [H * 0.86, 0.2, 0], [H, 0.48, 0]], [0.03, [0.2, 0.3], [0.24, 0.46], [0.24, 0.46], [0.2, 0.3], 0.03], { c: (_u, v) => mul(c, 0.8 + 0.3 * Math.sin(v * 9)), mat: MAT.wood, seg: 12 });
  g.rod([[-H, 0.5, 0], [-H * 0.8, 0.38, 0.32], [-H * 0.35, 0.31, 0.46], [H * 0.35, 0.31, 0.46], [H * 0.8, 0.38, 0.32], [H, 0.52, 0]], 0.03, { c: mul(c, 1.7), mat: MAT.wood });
  return g;
}

function reedways(s: Site, cells: number): Live {
  const { r, night } = s;
  const x0 = at(0) - 6;
  const x1 = at(cells) + 6;
  // The boardwalk: a plank at a time, with the river in the cracks.
  for (let x = x0; x < x1; ) {
    const w = 0.21 + r() * 0.06;
    s.patch(x, x + w - 0.018, 2.4, -2.28 - r() * 0.09, 0.012 + r() * 0.006, mul(mixc(C.brass, C.dust, 0.25 + r() * 0.45), (night ? 0.42 : 0.5) * (0.72 + r() * 0.5)), MAT.wood);
    x += w;
  }
  const homes: Array<[number, number, number, boolean]> = [[10, 2.4, 2.2, false], [50, 2.2, 2.1, true], [90, 2.5, 2.35, false], [146, 2.4, 2.1, true], [192, 2.6, 2.3, false], [222, 2.0, 2.05, true]];
  homes.forEach(([cell, w, h, gable], i) => stiltHouse(s, at(cell), i === 5 ? -8.9 : -5.5 - (i % 2) * 0.4, w, h, 0.62 + (i % 3) * 0.08, { gable }));
  stiltHouse(s, at(263), -6.2, 5.0, 2.95, 0.72, { toll: true });
  // The rest of the town, further out in the channel.
  for (let i = 0; i < 13; i++) {
    const z = -10.5 - (i % 3) * 3.4 - r();
    stiltHouse(s, at(-30 + i * 32 + r() * 9), z, 2.2 + r() * 0.8, 1.95 + r() * 0.4, 0.75 + r() * 0.3, { gable: r() > 0.45, plain: true });
  }
  // The edge of the walk: posts and rope, open where a plank goes across.
  const ways = [...homes.map(([cell]) => at(cell)), at(263)];
  let was: P3 | null = null;
  for (let x = x0; x < x1; x += 1.18 + r() * 0.2) {
    const open = ways.some((q) => Math.abs(q - x) < 0.62) || Math.abs(x - at(120)) < 1.1;
    if (open) {
      was = null;
      continue;
    }
    const h = 0.6 + r() * 0.12;
    const g = s.fig(x, -2.3);
    g.tube([[0, -0.4, 0], [0, h, 0], [0, h + 0.03, 0]], [0.06, 0.052, 0.02], { c: mul(C.brass, 0.42), mat: MAT.wood, seg: 7 });
    const p: P3 = [x, h - 0.09, -2.28];
    if (was) s.fig(0, 0).rod([was, [(was[0] + x) / 2, Math.min(was[1], p[1]) - 0.13, -2.27], p], 0.014, { c: mul(C.brass, 0.9), mat: MAT.cloth, seg: 5 });
    was = p;
  }
  for (let i = 0; i < 13; i++) s.lampPost(at(i * 30 + 24), -2.2, 2.15 + (i % 3) * 0.1, night);
  // The Ferrymen's post: a red box on a pole, and a bell to ring for the boat.
  {
    const g = s.fig(at(172), -1.75);
    g.tube([[0, -0.2, 0], [0, 1.72, 0]], [0.055, 0.048], { c: mul(C.brass, 0.5), mat: MAT.wood, seg: 8 });
    g.box([0, 1.34, 0.12], [0.24, 0.19, 0.13], { c: mul(mixc(C.ember, C.rose, 0.35), 0.62), mat: MAT.wood });
    g.box([0, 1.4, 0.257], [0.14, 0.022, 0.006], { c: [0.01, 0.01, 0.02], mat: MAT.wood });
    g.strip([[0, 1.5, 0.3], [0, 1.6, 0.1], [0, 1.52, -0.06]], 0.58, [1, 0, 0], { c: mul(C.rose, 0.45), mat: MAT.wood });
    g.rod([[0, 1.68, 0], [0.42, 1.72, 0.02]], 0.022, { c: mul(C.brass, 0.6), mat: MAT.wood });
    const b = s.fig(at(172) + 0.38, -1.73);
    b.hang = 1.7;
    b.give = 0.5;
    b.rod([[0, 1.7, 0], [0, 1.6, 0]], 0.009, { c: C.slate, mat: MAT.metal });
    b.tube([[0, 1.62, 0], [0, 1.58, 0], [0, 1.46, 0], [0, 1.38, 0]], [0.03, 0.075, 0.09, 0.14], { c: mixc(C.brass, C.gold, 0.4), mat: MAT.metal, seg: 12 });
    b.rod([[0, 1.4, 0], [0, 1.12, 0.02]], 0.01, { c: C.bone, mat: MAT.cloth, seg: 4 });
  }
  // Tamsin's boat, tied up behind the walk: a striped awning over a bench of stoppered jars.
  {
    const x = at(120);
    const z = -3.15;
    boat(s, x, z, 3.5, mul(C.plum, 0.5));
    const g = s.fig(x, z);
    for (const q of [-1.15, 1.15]) for (const e of [-0.32, 0.36]) g.rod([[q, 0.3, e], [q, e > 0 ? 1.62 : 1.86, e]], 0.022, { c: mul(C.brass, 0.7), mat: MAT.wood, seg: 5 });
    for (let i = 0; i < 9; i++) {
      const c = mul(i % 2 ? C.plum : C.lilac, i % 2 ? 0.75 : 0.6);
      const f = (i - 4) * 0.28;
      g.strip([[f, 1.9, -0.42], [f, 1.8, 0.1], [f, 1.6, 0.46]], 0.28, [1, 0, 0], { c, mat: MAT.cloth });
      const v = s.fig(x, z);
      v.hang = 1.6;
      v.give = 0.4;
      v.strip([[f, 1.61, 0.462], [f, 1.5, 0.475], [f, 1.43, 0.47]], [0.28, 0.27, 0.05], [1, 0, 0], { c: mul(c, 1.1), mat: MAT.cloth });
    }
    g.box([0, 0.62, 0.2], [1.1, 0.035, 0.2], { c: mul(C.brass, 0.55), mat: MAT.wood });
    g.box([0, 0.45, 0.36], [1.1, 0.15, 0.015], { c: mul(C.plum, 0.5), mat: MAT.wood });
    for (let i = 0; i < 9; i++) {
      const f = -0.96 + i * 0.24;
      const h = 0.15 + r() * 0.08;
      const c = [C.lilac, C.rose, C.gold, C.frost, C.sage][i % 5];
      g.tube([[f, 0.655, 0.22], [f, 0.655 + h, 0.22], [f, 0.7 + h, 0.22], [f, 0.74 + h, 0.22]], [0.066, 0.07, 0.036, 0.036], { c: mul(c, 0.55), mat: MAT.glass, seg: 8, glow: night ? 0.5 : 0.22 });
      g.ball([f, 0.765 + h, 0.22], 0.036, { c: mul(C.brass, 0.8), mat: MAT.wood, seg: 5 });
    }
    if (night) s.lamp([x, 1.0, z + 0.8], 1.9, [0.75, 0.6, 0.85]);
  }
  // Small boats on the water between the houses.
  for (const [cell, z, L] of [[32, -4.1, 1.9], [70, -7.6, 2.2], [168, -4.3, 2.0], [212, -8.2, 2.4], [304, -9.2, 2.3]]) boat(s, at(cell), z, L, mul(mixc(C.brass, C.slate, r() * 0.6), 0.42), (r() - 0.5) * 0.4);
  if (land.more) {
    // The kiln-boats at the far landing: low black hulls, a brick stack amidships with the fire still in it.
    [[293, -3.7], [317, -5.0], [337, -6.6]].forEach(([cell, z]) => {
      const x = at(cell);
      const g = boat(s, x, z, 3.7, mul(C.ink, 2.2));
      g.box([-0.9, 0.55, 0], [0.5, 0.24, 0.3], { c: mul(C.slate, 0.35), mat: MAT.wood });
      const brick = mul(mixc(C.rose, C.brass, 0.5), 0.34);
      for (let j = 0; j < 9; j++) g.tube([[0.25, 0.3 + j * 0.17, 0], [0.25, 0.3 + j * 0.17 + 0.155, 0]], [0.27 - j * 0.013, 0.262 - j * 0.013], { c: mul(brick, 0.75 + r() * 0.5), mat: MAT.stone, seg: 12 });
      g.tube([[0.25, 1.8, 0], [0.25, 1.9, 0]], [0.21, 0.23], { c: mul(brick, 1.2), mat: MAT.stone, seg: 12 }, false);
      g.ball([0.25, 1.85, 0], [0.17, 0.09, 0.17], { c: mul(C.ember, 1.3), mat: MAT.wax, glow: 1.4, seg: 7, rim: 0 });
      g.box([0.25, 0.55, 0.27], [0.1, 0.12, 0.02], { c: mul(C.gold, 1.2), mat: MAT.wax, glow: 1.3, rim: 0 });
      s.lamp([x + 0.25, 1.9, z + 0.5], 2.6, [1.9, 0.75, 0.28]);
    });
  }
  // The far bank: low ground and a sea of reeds, and somebody's lamp in it.
  s.rise(x0 - 22, x1 + 22, [-23, -26, -31, -37], 1.1, (x, z) => -0.1 + smooth(-22.5, -29, z) * (0.75 + 0.35 * Math.sin(x * 0.31) + 0.22 * Math.sin(x * 0.83 + 2)), (x) => mul(mixc(C.teal, C.sage, 0.5 + 0.5 * Math.sin(x * 0.9)), night ? 0.16 : 0.3), MAT.leaf);
  for (let i = 0; i < 9; i++) stiltHouse(s, at(-90 + i * 66 + r() * 26), -22.4 - r() * 2, 2.4 + r(), 1.8, 0.8, { gable: r() > 0.5, plain: true });
  // Reeds, in beds, standing in the river: never on the walk.
  const beds: Array<[number, number, number]> = [];
  for (let i = 0; i < 17; i++) beds.push([r() * WRAP, -3.0 - r() * 2.4 - (i % 3) * 2.4, 0.4 + r() * 1.1]);
  for (let i = 0; i < 1500; i++) {
    const [bx, bz, bw] = beds[Math.floor(r() * beds.length)];
    const e = (r() + r() + r()) / 1.5 - 1;
    const z = Math.min(-2.75, bz + (r() - 0.5) * 0.8);
    const reed = r() > 0.8;
    s.blade(bx + e * bw, z, (reed ? 0.95 : 0.6) + r() * 0.5, mul(mixc(C.teal, C.sage, r()), 0.4 + r() * 0.65), reed ? 1 : 0);
  }
  return ({ m, t, wind, letter, disc }) => {
    if (night) stars(m, t);
    if (night) disk(m, 250, 74, 19, mul(C.bone, 1.1), 1.35);
    // The name over the Tollhouse door, in Vellish until she is near it.
    written('tollhouse', 'TOLLHOUSE', at(263), 0.72 + 2.95 - 0.34, -4.88, 0.235);
    if (land.more) for (const [cell, z] of [[293, -3.7], [317, -5.0], [337, -6.6]]) smoke([at(cell) + 0.25, 1.95, z], t, wind, 7, 0.55, mul(C.dust, 0.16), disc);
    else smoke([at(90) + 0.6, 3.9, -5.5], t, wind, 5, 0.4, mul(C.bone, night ? 0.05 : 0.1), disc);
  };
}

// ---------------------------------------------------------------- the Tollhouse, inside

/** Every fare ever paid, pinned to the walls; the ledgers of them on shelves; one lamp. */
function tollhouse(s: Site, cells: number): Live {
  const { r } = s;
  const x0 = at(0) - 2.6;
  const x1 = at(cells) + 2.6;
  const Z = -3.3;
  const plank = mul(mixc(C.brass, C.slate, 0.35), 0.2);
  const beam = mul(mixc(C.brass, C.slate, 0.25), 0.34);
  for (let x = x0; x < x1; ) {
    const w = 0.34 + r() * 0.12;
    s.fig(x + w / 2, Z).box([0, 2.7, 0], [w / 2 - 0.012, 2.8, 0.05], { c: mul(plank, 0.75 + r() * 0.5), mat: MAT.wood });
    x += w;
  }
  const g = s.fig(0, Z);
  // Posts, and the rafters they carry.
  const posts = [-5.6, -2.85, 2.85, 5.6];
  for (const x of posts) {
    s.fig(x, Z + 0.28).box([0, 2.6, 0], [0.13, 2.7, 0.13], { c: beam, mat: MAT.wood });
    for (const q of [-1, 1]) s.fig(x, Z + 0.28).tube([[q * 0.1, 3.1, 0], [q * 0.85, 3.9, 0]], [0.07, 0.07], { c: beam, mat: MAT.wood, seg: 6 });
  }
  s.fig(0, Z + 0.3).box([0, 4.0, 0], [x1 - x0, 0.13, 0.14], { c: mul(beam, 1.1), mat: MAT.wood });
  for (let i = 0; i < 9; i++) s.fig(-7 + i * 1.75, -1.7).box([0, 4.22, 0], [0.09, 0.12, 1.8], { c: mul(beam, 0.8 + r() * 0.4), mat: MAT.wood });
  if (land.hall === 'salt') return saltWall(s, x0, x1, Z);
  // The shelves: ledgers standing spine out, leaning where one has been taken, lying flat where there was no more room.
  const bays: Array<[number, number]> = [[-8.3, -5.8], [-5.4, -3.02], [-2.68, -0.75], [0.75, 2.68], [3.02, 5.4], [5.8, 8.3]];
  const LEVELS = [0.16, 0.62, 1.08];
  for (const [a, b] of bays) {
    const mid = (a + b) / 2;
    const half = (b - a) / 2;
    g.box([mid, 0.82, 0.08], [half, 0.72, 0.02], { c: [0.012, 0.014, 0.024], mat: MAT.wood });
    for (const q of [a, b]) g.box([q, 0.8, 0.27], [0.035, 0.8, 0.22], { c: mul(beam, 1.15), mat: MAT.wood });
    for (const y of [...LEVELS, 1.56]) g.box([mid, y - 0.03, 0.27], [half, 0.026, 0.22], { c: mul(beam, 1.35), mat: MAT.wood });
    for (const y of LEVELS) {
      for (let x = a + 0.06; x < b - 0.1; ) {
        const pick = r();
        if (pick > 0.94) {
          // A gap, and the next one leaning into it.
          x += 0.09;
          continue;
        }
        const c = mul(mixc([C.plum, C.brass, C.teal, C.rose, C.dust, C.slate][Math.floor(r() * 6)], C.brass, 0.3), 0.36 + r() * 0.26);
        if (pick > 0.87 && x < b - 0.42) {
          let yy = y;
          for (let k = 0; k < 3 + Math.floor(r() * 3); k++) {
            const h = 0.022 + r() * 0.016;
            g.box([x + 0.16, yy + h, 0.27 + (r() - 0.5) * 0.03], [0.14 + r() * 0.02, h, 0.13], { c: mul(mixc(c, C.bone, r() * 0.3), 0.9 + r() * 0.3), mat: MAT.paper });
            yy += h * 2;
          }
          x += 0.35;
          continue;
        }
        const w = 0.028 + r() * 0.022;
        const h = 0.14 + r() * 0.045;
        const lean = pick > 0.8 ? 0.2 : 0;
        const deep = 0.12 + r() * 0.03;
        g.box([x + w + lean * 0.12, y + h, 0.25 + deep * 0.3], [w * 0.93, h, deep], { c, mat: MAT.cloth, g: 0.75 }, [1, -lean, 0]);
        // The bands on the spine, and a paper label with a year on it.
        if (!lean) {
          g.box([x + w, y + h * 1.45, 0.252 + deep * 1.3], [w * 0.95, 0.012, 0.004], { c: mul(C.gold, 0.5), mat: MAT.metal });
          if (r() > 0.4) g.box([x + w, y + h * 0.8, 0.252 + deep * 1.3], [w * 0.66, 0.036, 0.004], { c: mul(C.bone, 0.55), mat: MAT.paper, g: 0.6 });
        }
        x += w * 2 + 0.006 + lean * 0.3;
      }
    }
  }
  // The fares: slips of every age, in no order, from the shelves to the rafters and on up into them.
  for (let row = 0; row < 14; row++)
    for (let x = x0 + r() * 0.2; x < x1; ) {
      const w = 0.075 + r() * 0.075;
      const y = 1.76 + row * 0.168 + (r() - 0.5) * 0.05;
      if (r() > 0.1 && !posts.some((q) => Math.abs(q - x - w) < 0.16) && Math.abs(y - 4.0) > 0.16) {
        const old = r();
        g.box([x + w, y, 0.062 + r() * 0.03], [w, 0.055 + r() * 0.022, 0.003], { c: mul(mixc(C.bone, C.brass, old * 0.45), 0.34 + (1 - old) * 0.3), mat: MAT.paper, g: 0.8, rim: 0 }, [1, (r() - 0.5) * 0.28, 0]);
      }
      x += w * 2 + 0.03 + r() * 0.05;
    }
  for (let i = 0; i < 34; i++) {
    const x = x0 + ((i + r()) / 34) * (x1 - x0);
    const q = s.fig(x, Z + 0.47);
    q.hang = 3.9;
    q.give = 0.35;
    q.strip([[0, 3.9, 0], [0.01, 3.7, 0.01]], 0.13, [1, 0, 0], { c: mul(C.bone, 0.3 + r() * 0.25), mat: MAT.paper, g: 0.8 });
  }
  // The clerk's desk under the lamp, a book open on it, and slips that have come down off the walls.
  {
    const d = s.fig(at(80), -2.25);
    d.box([0, 0.86, 0], [0.62, 0.035, 0.32], { c: mul(beam, 1.5), mat: MAT.wood }, [1, 0, 0]);
    d.box([0, 0.72, 0.28], [0.58, 0.1, 0.02], { c: mul(beam, 1.2), mat: MAT.wood });
    for (const a of [-1, 1]) for (const b of [-1, 1]) d.box([a * 0.55, 0.42, b * 0.26], [0.04, 0.42, 0.04], { c: beam, mat: MAT.wood });
    d.strip([[-0.26, 0.925, 0.02], [-0.13, 0.955, 0.02], [0, 0.915, 0.02], [0.13, 0.955, 0.02], [0.26, 0.925, 0.02]], 0.34, [0, 0.3, 1], { c: mul(C.bone, 0.8), mat: MAT.paper });
    for (const [x, n] of [[-0.45, 4], [0.45, 6]]) for (let k = 0; k < n; k++) d.box([x + (r() - 0.5) * 0.04, 0.915 + k * 0.045, -0.04], [0.12, 0.02, 0.1], { c: mul([C.plum, C.brass, C.teal][k % 3], 0.4), mat: MAT.paper });
  }
  for (let i = 0; i < 46; i++) {
    const g2 = s.fig(x0 + r() * (x1 - x0), -2.9 + r() * r() * 4.2, r() * 3);
    g2.box([0, 0.008, 0], [0.1, 0.003, 0.055], { c: mul(C.bone, 0.3 + r() * 0.25), mat: MAT.paper });
  }
  if (land.hall === 'seed') {
    // The sill by the door, where the newest fares are: the bailing-tin with the seedling in it, and a fare-box moved up to make room.
    const x = at(107);
    const g3 = s.fig(x, -2.5);
    g3.box([0, 1.0, 0], [0.72, 0.035, 0.2], { c: mul(beam, 1.7), mat: MAT.wood });
    for (const q of [-0.6, 0.6]) g3.box([q, 0.49, 0], [0.045, 0.49, 0.14], { c: beam, mat: MAT.wood });
    g3.box([0.42, 1.16, 0], [0.2, 0.125, 0.13], { c: mul(mixc(C.ember, C.rose, 0.4), 0.42), mat: MAT.wood });
    g3.box([0.42, 1.29, 0.02], [0.12, 0.008, 0.02], { c: [0.01, 0.01, 0.016], mat: MAT.wood });
    g3.tube([[-0.22, 1.035, 0.02], [-0.22, 1.2, 0.02], [-0.22, 1.18, 0.02]], [0.12, 0.14, 0.12], { c: mul(mixc(C.slate, C.bone, 0.35), 0.8), mat: MAT.metal, seg: 14 });
    g3.ball([-0.22, 1.18, 0.02], [0.115, 0.025, 0.115], { c: mul(C.slate, 0.3), mat: MAT.earth, seg: 7 });
    const leaf = { c: C.frost, mat: MAT.glass, glow: 0.4 };
    g3.rod([[-0.22, 1.18, 0.02], [-0.21, 1.34, 0.03], [-0.225, 1.5, 0.02]], 0.011, leaf);
    for (const [q, y, l] of [[-1, 1.32, 0.13], [1, 1.38, 0.15], [-1, 1.46, 0.1], [1, 1.49, 0.07]]) g3.strip([[-0.22, y, 0.03], [-0.22 + q * l * 0.55, y + l * 0.62, 0.05], [-0.22 + q * l, y + l * 0.5, 0.07]], [0.01, 0.07, 0.004], [0, 0.5, 1], leaf);
    s.lamp([x - 0.22, 1.45, -2.05], 1.0, [0.55, 0.8, 1.0]);
  }
  // One lamp on a chain in the middle of the hall, the only warm thing in it.
  const L = s.fig(at(80), -1.75);
  L.hang = 4.2;
  L.give = 0.22;
  L.rod([[0, 4.2, 0], [0, 2.86, 0]], 0.011, { c: C.slate, mat: MAT.metal });
  L.tube([[0, 2.88, 0], [0, 2.72, 0], [0, 2.69, 0]], [0.04, 0.27, 0.28], { c: mul(C.brass, 0.7), mat: MAT.metal, seg: 14 });
  L.ball([0, 2.62, 0], [0.085, 0.11, 0.085], { c: mul(C.gold, 1.8), mat: MAT.wax, glow: 2.0, seg: 8, rim: 0 });
  s.lamp([at(80), 2.45, -1.3], 4.4, [2.9, 1.75, 0.8]);
  s.lamp([at(80) - 3.9, 2.1, -1.2], 2.6, [0.5, 0.36, 0.26]);
  s.lamp([at(80) + 3.9, 2.1, -1.2], 2.6, [0.5, 0.36, 0.26]);
  return () => undefined;
}

/** The Tollhouse's back wall: bare plank, and every name the water ever took on it in tide-mark, in order, a line to each. */
function saltWall(s: Site, x0: number, x1: number, Z: number): Live {
  const { r } = s;
  const lines = 19;
  for (let i = 0; i < lines; i++) {
    const y = 3.62 - i * 0.175;
    // The river has been up it: a rule of salt under every line, a little out of true, as water leaves it.
    const g = s.fig(0, Z);
    const p: P3[] = [];
    for (let k = 0; k <= 24; k++) p.push([x0 + (k / 24) * (x1 - x0), y - 0.066 + 0.008 * Math.sin(k * 1.7 + i), 0.066]);
    g.strip(p, 0.011, [0, 1, 0], { c: mul(C.bone, 0.3), mat: MAT.paper, rim: 0 });
    for (let x = x0 + 0.2 + r() * 0.15; x < x1 - 0.2; ) {
      const w = 0.34 + r() * 0.62;
      const old = i / lines;
      g.strip([[x, y, 0.07], [x + w, y, 0.07]], 0.098, [0, 1, 0], { c: mul(mixc(C.bone, C.frost, 0.35), 0.62 - old * 0.22 + r() * 0.16), mat: MAT.script, g: 1.4, glow: 0.06, rim: 0 });
      x += w + 0.05 + r() * 0.05;
    }
  }
  // Salt in drifts along the foot of it.
  for (let i = 0; i < 16; i++) s.fig(x0 + ((i + r()) / 16) * (x1 - x0), Z + 0.2 + r() * 0.2).tube([[0, 0.1 + r() * 0.1, 0], [0, 0.05, 0], [0, -0.02, 0]], [0.05, [0.3, 0.12], [0.55, 0.2]], { c: mul(C.bone, 0.45), mat: MAT.earth, seg: 9, rim: 0 });
  for (const x of [-4.2, 0, 4.2]) s.lamp([x, 2.3, -1.0], 3.4, x ? [0.55, 0.5, 0.5] : [1.5, 1.05, 0.6]);
  return () => undefined;
}

// ---------------------------------------------------------------- the Downs

/** A low house of field stone, its roof the same turf as the hill. */
function turfHouse(s: Site, x: number, z: number, w: number, h: number, far = false, y0 = 0): void {
  const { r, night } = s;
  const g = s.fig(x, z, (r() - 0.5) * 0.1, 1, y0);
  const stone = mul(mixc(C.dust, C.bone, 0.3), night ? 0.6 : 0.66);
  const d = 1.05;
  g.box([0, h / 2 - 0.35, 0], [w / 2, h / 2 + 0.45, d], { c: mul(stone, 0.7), mat: MAT.stone });
  if (!far) for (let y = 0.1; y < h; y += 0.21) for (let f = -w / 2 - 0.05 + ((y * 10) % 2) * 0.09; f < w / 2; ) {
    const l = 0.15 + r() * 0.16;
    const m = Math.min(f + l * 2, w / 2 + 0.05);
    g.box([(f + m) / 2, y, d + 0.02 + r() * 0.025], [(m - f) / 2 - 0.012, 0.096, 0.03], { c: mul(stone, 0.72 + r() * 0.55), mat: MAT.stone });
    f = m;
  }
  // Turf, thick and rounded, grass standing on it, coming low over the wall.
  const turf = mul(mixc(C.sage, C.brass, 0.45), night ? 0.42 : 0.62);
  const W = w + 0.55;
  const rh = 0.85;
  g.strip([[0, h - 0.2, d + 0.36], [0, h + 0.02, d + 0.34], [0, h + rh * 0.55, d * 0.55], [0, h + rh * 0.95, d * 0.12], [0, h + rh, -0.1], [0, h, -d - 0.2]], [W, W, W * 0.97, W * 0.92, W * 0.9, W], [1, 0, 0], { c: (_u, v) => mul(turf, 0.62 + 0.75 * Math.sin(Math.min(1, v * 1.35) * 1.9)), mat: MAT.leaf });
  g.box([0, h - 0.23, d + 0.2], [W / 2, 0.045, 0.16], { c: mul(C.brass, 0.25), mat: MAT.earth });
  for (const q of [-1, 1]) s.gable(g, w / 2, h - 0.02, rh * 0.9, q * 0.01, stone, MAT.stone, letters(z));
  const dark: RGB = [0.012, 0.014, 0.024];
  const dh = h / 2 - 0.08;
  s.door(g, 0, 0, d + 0.055, 0.36, dh, mul(mixc(C.brass, C.dust, 0.2), night ? 0.42 : 0.56), dark);
  for (const q of [-1, 1]) g.box([q * 0.44, dh, d + 0.08], [0.085, dh, 0.08], { c: mul(stone, 1.35), mat: MAT.stone });
  g.box([0, dh * 2 + 0.03, d + 0.07], [0.58, 0.08, 0.09], { c: mul(stone, 1.45), mat: MAT.stone });
  for (const q of [-1, 1]) s.window(g, q * w * 0.33, h * 0.56, d + 0.05, 0.17, 0.17, night, mul(C.brass, 0.35));
  if (night && !far) s.lamp([x + w * 0.33, 1.0, z + d + 0.6], 1.9, [1.3, 0.72, 0.3]);
  // The chimney.
  g.box([w * 0.36, h + rh + 0.12, -0.05], [0.17, 0.42, 0.17], { c: mul(stone, 1.0), mat: MAT.stone });
}

/** A beehive kiln, course on course of brick, with the fire showing in its mouth. */
export function beehive(s: Site, x: number, z: number, R: number, H: number, hot: number): void {
  const { r, night } = s;
  const g = s.fig(x, z);
  const brick = mul(mixc(mixc(C.rose, C.brass, 0.55), C.dust, 0.3), night ? 0.36 : 0.46);
  const n = Math.max(7, Math.round(H / 0.2));
  const mh = H * 0.36;
  const mw = R * 0.34;
  const wide = (v: number): number => R * Math.sqrt(Math.max(0.02, 1 - (v * 0.965) ** 2.3));
  for (let j = 0; j < n; j++) {
    const a = j / n;
    const b = (j + 0.9) / n;
    g.tube([[0, a * H, 0], [0, b * H, 0], [0, ((j + 1) / n) * H, 0]], [wide(a), wide(b), wide((j + 1) / n) * 0.985], { c: ((k) => (u: number) => mul(brick, k + 0.14 * Math.sin(u * 60 + j * 2.4)))(0.7 + r() * 0.42), mat: MAT.stone, seg: 20 }, false);
  }
  g.tube([[0, H * 0.98, 0], [0, H * 1.1, 0]], [R * 0.26, R * 0.22], { c: mul(brick, 1.1), mat: MAT.stone, seg: 12 }, false);
  g.ball([0, H * 1.06, 0], [R * 0.19, 0.05, R * 0.19], { c: mul(C.ember, 0.9), mat: MAT.wax, glow: 0.9 * hot, seg: 6, rim: 0 });
  // The mouth: a porch of bigger stones, and the fire behind it.
  const zf = R * 1.0;
  g.ball([0, mh * 0.2, zf - 0.03], [mw, mh * 0.8, 0.12], { c: (_u, v) => mixc(mul(C.ember, 0.9), mul(C.gold, 1.7), smooth(0.35, 0.75, v)), mat: MAT.wax, glow: 1.35 * hot, seg: 10, rim: 0 }, (q) => q[1] > -0.6);
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const q = Math.PI * (i / N);
    g.box([Math.cos(q) * (mw + 0.09 * R), Math.max(0.05, Math.sin(q) * (mh + 0.07 * R)), zf + 0.05], [0.1 * R + 0.03, 0.085 * R + 0.02, 0.15 * R + 0.05], { c: mul(brick, 1.05 + r() * 0.4), mat: MAT.stone }, [Math.cos(q), Math.sin(q), 0]);
  }
  // Raked ash, and embers in it.
  g.tube([[0, 0.1, zf + 0.45], [0, 0.05, zf + 0.45], [0, -0.02, zf + 0.45]], [[0.1, 0.1], [mw * 0.9, 0.3], [mw * 1.7, 0.55]], { c: mul(C.dust, 0.4), mat: MAT.earth, seg: 10, rim: 0 });
  for (let i = 0; i < 6; i++) g.ball([(r() - 0.5) * mw * 1.6, 0.07, zf + 0.3 + r() * 0.4], 0.03, { c: C.ember, mat: MAT.wax, glow: 1.1 * hot, seg: 4, rim: 0 });
  s.lamp([x, mh * 0.55, z + zf + 0.75], 1.6 + R * 0.9, mul([2.3, 1.05, 0.36], hot * (0.7 + R * 0.35)));
}

/** The Downs behind the street: long backs of heather, one past another, the furthest nearly sky. */
function downs(s: Site, cells: number, o: { from: number; near: number; far: number; a: RGB; b: RGB; pale: RGB; seed: number }): (x: number, z: number) => number {
  const h = (x: number, z: number): number => {
    const u = -z;
    const roll = 0.5 + 0.5 * Math.sin(x * 0.17 + o.seed + u * 0.11);
    const small = 0.5 + 0.5 * Math.sin(x * 0.41 - u * 0.23 + o.seed * 2.3);
    // Three backs with a dip behind each.
    const one = smooth(o.from, o.from + 4, u) * (1 - 0.55 * smooth(o.from + 4, o.from + 7, u));
    const two = smooth(o.from + 6, o.from + 13, u) * (1 - 0.4 * smooth(o.from + 13, o.from + 16, u));
    const three = smooth(o.from + 15, 35, u);
    return -0.05 + o.near * one * (0.35 + 0.65 * roll) + (o.near + (o.far - o.near) * 0.45) * two * (0.45 + 0.55 * Math.sin(x * 0.13 + o.seed * 1.7) ** 2 + 0.12 * small) + o.far * three * (0.6 + 0.4 * Math.sin(x * 0.085 + o.seed * 0.6)) + 0.1 * small * smooth(o.from, o.from + 2, u);
  };
  const f = o.from;
  s.rise(at(0) - 22, at(cells) + 22, [-f, -f - 1.4, -f - 2.8, -f - 4.2, -f - 6, -f - 8.5, -f - 11, -f - 13, -f - 15.5, -f - 19, Math.min(-f - 22, -36)], 0.9, h, (x, z, y) => {
    const n = 0.5 + 0.5 * Math.sin(x * 1.3 + z * 0.9 + Math.sin(x * 0.37) * 3);
    const k = smooth(f, 36, -z);
    void y;
    return mixc(mul(mixc(o.a, o.b, n), 0.85 + 0.3 * Math.sin(x * 0.7 - z)), o.pale, k * 0.75);
  }, MAT.earth);
  return h;
}

/** Turf and heather in tufts along the back of the path and up the first slope, and a little at our feet. */
function heather(s: Site, n: number, tall: number, a: RGB, b: RGB, h?: (x: number, z: number) => number): void {
  const { r } = s;
  for (let i = 0; i < n; i++) {
    const v = r();
    const z = v < 0.86 ? -1.75 - r() ** 1.5 * 7 : 1.0 + r() * 0.9;
    // (Grass grows on the flat: past where the ground begins to rise it would be under the hill.)
    if (h && z < -8.4) continue;
    s.blade(r() * WRAP, z, tall * (0.45 + r()) * (v < 0.86 ? 1 : 0.7), mul(mixc(a, b, r()), 0.5 + r() * 0.8), 0);
  }
}

const FENNS = ['fenn 1', 'fenn 2', 'fenn 3', 'fenn 4', 'fenn 5'];
function kilnhold(s: Site, cells: number): Live {
  const fenn: P3[] = [];
  const { r, night } = s;
  s.turf = mul(mixc(C.dust, C.sage, 0.3), night ? 0.3 : 0.34);
  const hill = downs(s, cells, { from: 8.5, near: 0.9, far: 4.4, a: mul(mixc(C.plum, C.dust, 0.4), night ? 0.27 : 0.46), b: mul(mixc(C.sage, C.brass, 0.5), night ? 0.25 : 0.42), pale: night ? mul(C.panel, 0.9) : mul(C.lilac, 0.55), seed: 1 });
  turfHouse(s, at(18), -5.6, 3.3, 1.75);
  turfHouse(s, at(160), -5.7, 3.5, 1.8);
  turfHouse(s, at(224), -6.0, 3.2, 1.7);
  // The rest of the town, further off among more stones.
  const back = [[62, -9.6], [116, -11], [200, -10.4], [262, -12], [330, -9.4], [-30, -10.5]];
  for (const [cell, z] of back) turfHouse(s, at(cell), z, 3.0 + r() * 0.6, 1.7, true, Math.max(0, hill(at(cell), z + 1) - 0.12));
  beehive(s, at(44), -3.7, 0.8, 1.45, 1);
  beehive(s, at(186), -3.9, 0.85, 1.5, 1);
  beehive(s, at(132), -7.2, 0.9, 1.6, 0.8);
  for (const [cell, h, w] of [[32, 2.3, 0.47], [68, 1.95, 0.42], [103, 2.6, 0.58], [128, 2.0, 0.42], [177, 2.45, 0.52], [206, 1.95, 0.43], [242, 2.35, 0.48]]) {
    const fenns = cell === 103;
    s.stone(at(cell), -2.75 - r() * 0.35, h, w, { names: fenns ? 'lettered' : true, yaw: (r() - 0.5) * 0.24 });
    // Fenn after Fenn after Fenn, down the face of it, and a space left at the bottom.
    if (fenns) for (let i = 0; i < 5; i++) fenn.push(s.onStone(0, 2.0 - i * 0.24));
  }
  for (let i = 0; i < 15; i++) {
    const x = at(-20 + i * 25 + r() * 16);
    const z = -7.2 - r() * 5;
    // (Not in anybody's house, nor behind it with only its head over the roof.)
    if (back.some(([cell, hz]) => Math.abs(at(cell) - x) < 2.4 && z < hz + 1.6)) continue;
    s.stone(x, z, 1.6 + r() * 1.1, 0.38 + r() * 0.14, { names: i % 2 === 0, y: Math.max(0, hill(x, z) - 0.05) });
  }
  // The watchtower at the far end, a brazier burning on top.
  const tx = at(278);
  const tz = -6.4;
  {
    const g = s.fig(tx, tz);
    const stone = mul(mixc(C.dust, C.bone, 0.26), night ? 0.58 : 0.64);
    const H = 4.35;
    for (let j = 0; j < 17; j++) {
      const y = (j / 17) * H;
      const R = 1.28 - 0.3 * (j / 17);
      g.tube([[0, y, 0], [0, y + H / 17 - 0.02, 0], [0, y + H / 17, 0]], [R, R - 0.012, R - 0.04], { c: ((k) => (u: number) => mul(stone, k + 0.16 * Math.sin(u * 46 + j * 3.1)))(0.72 + r() * 0.36), mat: MAT.stone, seg: 20 }, false);
    }
    g.tube([[0, H - 0.02, 0], [0, H + 0.12, 0], [0, H + 0.16, 0]], [1.0, 1.16, 1.14], { c: mul(stone, 1.15), mat: MAT.stone, seg: 20 });
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * Math.PI * 2;
      g.box([Math.cos(q) * 1.04, H + 0.3, Math.sin(q) * 1.04], [0.15, 0.16, 0.1], { c: mul(stone, 0.9 + r() * 0.4), mat: MAT.stone }, [-Math.sin(q), 0, Math.cos(q)]);
    }
    g.box([0, 0.95, 1.22], [0.42, 0.95, 0.1], { c: [0.012, 0.014, 0.024], mat: MAT.wood });
    for (const q of [-1, 1]) g.box([q * 0.5, 0.97, 1.26], [0.1, 1.0, 0.12], { c: mul(stone, 1.4), mat: MAT.stone });
    g.box([0, 2.02, 1.26], [0.66, 0.11, 0.13], { c: mul(stone, 1.5), mat: MAT.stone });
    for (const y of [2.75, 3.7]) g.box([0, y, 1.13 - (y - 2.75) * 0.07], [0.07, 0.24, 0.03], { c: night ? mul(C.gold, 0.9) : [0.012, 0.014, 0.024], mat: night ? MAT.paper : MAT.wood, glow: night ? 0.9 : 0 });
    // The brazier's basket.
    for (let i = 0; i < 7; i++) {
      const q = (i / 7) * Math.PI * 2;
      g.rod([[Math.cos(q) * 0.14, H + 0.35, Math.sin(q) * 0.14], [Math.cos(q) * 0.3, H + 0.75, Math.sin(q) * 0.3]], 0.02, { c: mul(C.slate, 0.7), mat: MAT.metal, seg: 4 });
    }
  }
  heather(s, 1500, 0.26, mixc(C.dust, C.plum, 0.4), mixc(C.brass, C.sage, 0.4), () => 0);
  // Ash off the kilns, drifted against things.
  for (let i = 0; i < 9; i++) s.fig(at(i * 40 + r() * 20), -1.9 - r()).tube([[0, 0.13, 0], [0, 0.07, 0], [0, -0.03, 0]], [0.1, [0.5, 0.26], [0.95, 0.42]], { c: mul(C.bone, night ? 0.24 : 0.36), mat: MAT.earth, seg: 11, rim: 0 });
  return ({ m, lights, t, wind, letter, disc }) => {
    if (night) stars(m, t);
    if (night) disk(m, 730, 70, 17, mul(C.bone, 1.0), 1.3);
    fenn.forEach((p, i) => written(FENNS[i], 'FENN', p[0], p[1], p[2] + 0.03, 0.17, PALE, GILT, 0.95, i * 5));
    const w = Math.max(-0.7, Math.min(0.7, wind));
    if (Math.abs(tx - CAM.x) < 9.5) {
      const g = new Fig(m, lights, [tx, 0, tz], 1, 1, 0, 0.09);
      g.air = -w;
      g.flame([0, 4.9, 0], 0.62, t, 3, night ? 4 : 2, night ? 1 : 0.6);
      g.flame([0.14, 4.88, 0.05], 0.42, t, 5, 0.1, night ? 0.9 : 0.5);
    }
    smoke([at(44), 1.6, -3.7], t, w, 6, 0.42, mul(C.bone, night ? 0.045 : 0.1), disc);
    smoke([at(186), 1.65, -3.9], t, w, 6, 0.42, mul(C.bone, night ? 0.045 : 0.1), disc);
    sparks(night ? 20 : 12, t, letter, night ? 1 : 0.8);
  };
}

function moor(s: Site, cells: number, light: string): Live {
  const { r, night } = s;
  s.turf = mul(mixc(C.plum, C.sage, 0.4), night ? 0.26 : 0.34);
  const hill = downs(s, cells, { from: 8.5, near: 1.1, far: 4.6, a: mul(mixc(C.plum, C.rose, 0.25), night ? 0.28 : 0.46), b: mul(mixc(C.sage, C.brass, 0.6), night ? 0.24 : 0.34), pale: night ? mul(C.panel, 0.95) : mul(mixc(C.lilac, C.rose, 0.35), 0.5), seed: 5 });
  const kx = at(278);
  const kz = -5.9;
  beehive(s, kx, kz, 2.15, 3.55, 1);
  // The flues round its shoulders.
  for (const q of [-0.72, -0.4, 0.4, 0.72]) {
    const a = Math.PI / 2 - q * 1.5;
    const g = s.fig(kx + Math.cos(a) * 1.75, kz + Math.sin(a) * 1.75);
    g.box([0, 1.55, 0], [0.12, 0.1, 0.1], { c: mul(C.ember, 1.1), mat: MAT.wax, glow: 0.9, rim: 0 });
  }
  // Its circle of stones: the near ones either side of the way in, the rest going round behind.
  for (const [cell, z, h, w] of [[215, -2.9, 2.0, 0.38], [238, -3.6, 1.75, 0.33], [306, -3.6, 1.8, 0.34], [326, -2.9, 2.1, 0.39], [204, -5.4, 2.0, 0.36], [346, -5.2, 1.9, 0.36], [212, -8.2, 2.1, 0.38], [235, -10, 2.2, 0.4], [262, -11.2, 2.3, 0.4], [296, -11.2, 2.2, 0.4], [322, -10, 2.3, 0.4], [344, -8.2, 2.0, 0.38]]) s.stone(at(cell), z, h, w * 1.15, { names: z > -8, y: Math.max(0, hill(at(cell), z) - 0.05) });
  // Gorse, in flower where there is light to see it by; a thorn the wind has had for a hundred years; a sheepfold wall.
  for (let i = 0; i < 24; i++) {
    const x = at(-20 + i * 16 + r() * 10);
    const z = -2.7 - r() * 5.2;
    if (Math.abs(x - kx) < (z < -3.2 ? 3 : 1.7)) continue;
    const g = s.fig(x, z, r() * 3);
    const c = mixc(C.teal, C.brass, 0.3 + r() * 0.3);
    for (let j = 0; j < 3; j++) g.ball([(r() - 0.5) * 0.7, 0.16 + r() * 0.14, (r() - 0.5) * 0.4], [0.34 + r() * 0.2, 0.26 + r() * 0.14, 0.3], { c: mul(j === 2 && !night ? mixc(c, C.gold, 0.6) : c, night ? 0.3 : 0.5), mat: MAT.leaf, seg: 6 }, (n) => n[1] > -0.5);
  }
  s.wall(at(96), at(150), -6.4, -7.6, 0.75, mul(C.dust, night ? 0.36 : 0.46), 0.2);
  s.wall(at(10), at(52), -7.4, -6.8, 0.7, mul(C.dust, night ? 0.36 : 0.46), 0.3);
  {
    const g = s.fig(at(166), -5.2);
    const c = mul(mixc(C.brass, C.slate, 0.5), night ? 0.34 : 0.42);
    g.hang = 0;
    g.give = 0.03;
    g.tube([[0, -0.15, 0], [0.1, 0.6, 0], [0.32, 1.15, 0], [0.75, 1.6, 0], [1.5, 1.95, 0]], [0.15, 0.1, 0.085, 0.06, 0.02], { c, mat: MAT.wood, seg: 7 });
    for (let i = 0; i < 20; i++) {
      const k = 0.3 + r() * 0.65;
      const y = 0.75 + k * 1.15;
      const f = 0.1 + k * 1.1;
      const l = 0.7 + r() * 1.0;
      g.tube([[f, y, 0], [f + l * 0.6, y + 0.25 + r() * 0.2, (r() - 0.5) * 0.4], [f + l * 1.25, y + 0.18 + r() * 0.3, (r() - 0.5) * 0.7]], [0.04, 0.024, 0.005], { c, mat: MAT.wood, seg: 4 });
    }
  }
  if (land.more) {
    // The bottom of the moor: the river, where the Nameburnt stop.
    const shore = at(23);
    for (let z = 2.6, i = 0; z > -9; z -= 0.32, i++) s.patch(shore - 26, shore + 0.22 * Math.sin(i * 0.7) + 0.1 * Math.sin(i * 1.9), z, z - 0.32, 0.03, mul(mixc(C.teal, C.lilac, 0.35 + 0.3 * Math.sin(i * 1.3)), 0.8 + 0.25 * Math.sin(i * 2.1)), MAT.water, 0.3);
    s.patch(shore - 0.2, shore + 0.75, 2.6, -9, 0.015, mul(mixc(C.bone, C.dust, 0.4), 0.42), MAT.earth);
  }
  heather(s, 3800, 0.34, mixc(C.plum, C.rose, 0.25), mixc(C.sage, C.brass, 0.45), () => 0);
  return ({ m, t, wind, letter, disc }) => {
    if (night) stars(m, t);
    if (night) disk(m, 210, 66, 17, mul(C.bone, 1.0), 1.3);
    else if (light === 'dawn') disk(m, 690, 150, 30, mul(mixc(C.gold, C.paper, 0.45), 1.6), 3.2);
    const w = Math.max(-0.7, Math.min(0.7, wind));
    smoke([kx, 3.95, kz], t, w, 9, 0.9, mul(night ? C.dust : C.bone, night ? 0.11 : 0.09), disc);
    sparks(night ? 14 : 9, t, letter);
    if (land.more) for (let i = 0; i < 26; i++) {
      // The morning on the river, broken up small.
      const [x, y] = toPage([at(23) - 0.25 - ((i * 0.618) % 1) * 3.4, 0.04, 1.6 - ((i * 0.377) % 1) * 8]);
      const v = Math.max(0, Math.sin(t * (1.1 + (i % 5) * 0.17) + i * 2.4));
      if (x > -10 && v > 0.1) letter(x, y, 9, '~', mul(mixc(C.gold, C.bone, 0.5), 0.9 * v), 0, 0);
    }
  };
}

// ---------------------------------------------------------------- the Old Places

/** The Blank Parish: footings, cold hearths, steps up to nothing, a well. In the testimony, the same houses whole. */
function parish(s: Site, cells: number): Live {
  const { r } = s;
  const past = land.past;
  const stone = mul(mixc(C.dust, C.bone, 0.45), past ? 0.6 : 0.82);
  s.turf = mul(mixc(C.dust, C.sage, 0.4), 0.3);
  downs(s, cells, { from: 9.5, near: 0.5, far: 2.6, a: mul(mixc(C.sage, C.dust, 0.5), past ? 0.34 : 0.2), b: mul(mixC, past ? 0.34 : 0.2), pale: past ? mul(C.rose, 0.42) : mul(C.panel, 0.9), seed: 9 });
  for (const [c0, cw, k] of [[10, 22, 0], [46, 18, 1], [96, 24, 2], [136, 18, 0], [178, 22, 1]]) {
    const x = at(c0 + cw / 2);
    const w = past ? cw * 0.095 + 0.25 : cw * 0.11 + 0.35;
    const z = -5.2 - k * 0.3;
    if (past) {
      // Dusk, a thousand years ago, and every window lit.
      const was = s.night;
      s.night = true;
      turfHouse(s, x, z, w, 1.8);
      s.night = was;
      continue;
    }
    const d = 1.2;
    // The front footing, broken by its doorway; the side walls; what is left of the back one, with the hearth in it.
    s.wall(x - w / 2, x - 0.45, z + d, z + d, 0.34 + k * 0.06, stone, 0.5);
    s.wall(x + 0.45, x + w / 2, z + d, z + d, 0.44, stone, 0.5);
    s.wall(x - w / 2, x - w / 2 + 0.05, z + d, z - d, 0.62, stone, 0.35);
    s.wall(x + w / 2, x + w / 2 + 0.05, z + d, z - d, 0.55, stone, 0.35);
    s.wall(x - w / 2, x + w / 2, z - d, z - d, 0.95 + k * 0.22, stone, 0.42);
    const g = s.fig(x + w * 0.2, z - d + 0.35);
    for (const q of [-1, 1]) for (let j = 0; j < 4; j++) g.box([q * 0.42, 0.13 + j * 0.24, 0], [0.13, 0.115, 0.2], { c: mul(stone, 0.9 + r() * 0.4), mat: MAT.stone }, [1, (r() - 0.5) * 0.06, 0]);
    g.box([0, 1.1, 0], [0.66, 0.11, 0.22], { c: mul(stone, 1.35), mat: MAT.stone });
    g.box([0, 0.5, -0.12], [0.32, 0.5, 0.04], { c: [0.01, 0.01, 0.016], mat: MAT.stone });
    for (let i = 0; i < 5; i++) g.ball([(r() - 0.5) * 0.4, 0.05, 0.05 + r() * 0.15], [0.07, 0.04, 0.06], { c: mul(C.slate, 0.3), mat: MAT.earth, seg: 5 });
  }
  // Steps that go up to nothing.
  {
    const g = s.fig(at(87), -3.2);
    for (let i = 0; i < 6; i++) g.box([-0.95 + i * 0.32, (i + 1) * 0.12, 0], [0.18 + (i === 5 ? 0.14 : 0), (i + 1) * 0.12, 0.5], { c: mul(stone, 0.85 + r() * 0.35), mat: MAT.stone });
  }
  // The well.
  {
    const g = s.fig(at(167.5), -2.7);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) {
      const q = ((i + (j % 2) * 0.5) / 12) * Math.PI * 2;
      if (!past && j === 3 && i % 4 === 1) continue;
      g.box([Math.cos(q) * 0.55, 0.1 + j * 0.2, Math.sin(q) * 0.55], [0.14, 0.094, 0.095], { c: mul(stone, 0.8 + r() * 0.5), mat: MAT.stone }, [-Math.sin(q), 0, Math.cos(q)]);
    }
    g.tube([[0, 0.5, 0], [0, 0.52, 0]], [0.48, 0.48], { c: [0.006, 0.008, 0.016], mat: MAT.water, seg: 14, rim: 0 });
    if (past) {
      for (const q of [-1, 1]) g.rod([[q * 0.62, 0, 0], [q * 0.6, 1.6, 0]], 0.045, { c: mul(C.brass, 0.4), mat: MAT.wood });
      g.rod([[-0.68, 1.42, 0], [0.72, 1.42, 0]], 0.055, { c: mul(C.brass, 0.5), mat: MAT.wood });
      g.rod([[0.05, 1.42, 0.04], [0.05, 0.85, 0.04]], 0.013, { c: C.brass, mat: MAT.cloth });
    }
  }
  // Graves with nothing on them: a row of small stones past the last house, no mark on any.
  for (let i = 0; i < 9; i++) s.stone(at(208 + i * 5.6), -4.6 - (i % 2) * 1.5, 0.62 + r() * 0.3, 0.19 + r() * 0.05, { c: mul(stone, 0.95), lean: past ? 0 : (r() - 0.5) * 0.24 });
  // The dusk-stone: one tall stone, a hollow worn in it at shoulder height, where the hands went.
  const dx = at(266.5);
  const dz = -2.9;
  s.stone(dx, dz, 2.75, 0.56, { c: mul(mixc(C.dust, C.bone, 0.62), past ? 0.55 : 0.8), lean: 0.06, yaw: 0 });
  const hollow = s.onStone(0.02, 1.56);
  new Fig(s.mesh, NONE, hollow, 1, 1, 0, 0.05).ball([0, 0, 0], [0.13, 0.19, 0.035], { c: [0.012, 0.014, 0.024], mat: MAT.stone, seg: 9, rim: 0 });
  s.wall(at(58), at(94), -8.6, -8.2, 0.6, mul(stone, 0.8), 0.5);
  s.wall(at(200), at(256), -8.4, -8.9, 0.6, mul(stone, 0.8), 0.5);
  heather(s, 2600, 0.42, mixc(C.dust, C.sage, 0.35), mixc(C.sage, C.brass, 0.35), () => 0);
  return ({ m, lights, t, wind, letter, disc }) => {
    // A low moon, enough to see the footings by.
    if (!past) stars(m, t);
    if (!past) disk(m, 726, 92, 22, mul(C.bone, 1.1), 1.35);
    else for (const c of [21, 108, 189]) smoke([at(c) + 0.9, 3.2, -5.4], t, Math.max(-0.7, Math.min(0.7, wind)), 5, 0.4, mul(C.bone, 0.07), disc);
    if (land.near && !past) {
      // The marks in the hollow: a tune, not a name.
      const v = 0.6 + 0.4 * Math.sin(t * 2);
      const [x, y] = toPage([hollow[0], hollow[1], hollow[2] + 0.05]);
      for (let i = 0; i < 4; i++) letter(x - 6 + (i % 2) * 11, y - 12 + i * 8, 9, '~', mul(C.gold, 1.5 * v * (0.6 + 0.4 * Math.sin(t * 3 + i))), 0, 0);
      lights.push({ p: [hollow[0], hollow[1], hollow[2] + 0.5], r: 1.1, c: mul([1.6, 1.0, 0.4], v) });
    }
  };
}
const mixC: RGB = mixc(C.sage, C.brass, 0.5);

/** The Scattering Ring: a bare hilltop, and a ring of tall blank stones with the wind going round inside it. */
function ring(s: Site, cells: number): Live {
  const { r } = s;
  const past = land.past;
  s.turf = mul(mixc(C.plum, C.sage, 0.4), past ? 0.24 : 0.34);
  const brow = (x: number, z: number): number => -0.05 + (0.55 + 0.14 * Math.sin(x * 0.33 + z * 0.2)) * smooth(9, 14, -z);
  // The hill falls away behind the ring; what shows past its edge is the next hills, lower and paler.
  const pale = past ? mul(C.slate, 0.35) : mul(mixc(C.lilac, C.rose, 0.3), 0.5);
  s.rise(at(0) - 22, at(cells) + 22, [-9, -10.5, -12.5, -15, -17.5], 1.1, brow, (x, z) => mul(mixc(mixc(C.plum, C.rose, 0.2), mixc(C.sage, C.brass, 0.5), 0.5 + 0.5 * Math.sin(x * 1.1 + z)), past ? 0.18 : 0.36), MAT.earth);
  s.rise(at(0) - 26, at(cells) + 26, [-22, -25, -30, -36], 1.3, (x, z) => -0.4 + smooth(21, 34, -z) * (2.4 + 0.9 * Math.sin(x * 0.12 + 1) + 0.35 * Math.sin(x * 0.31)), (x, z) => mixc(mul(C.plum, past ? 0.16 : 0.34), pale, smooth(21, 36, -z)), MAT.earth);
  const blank = past ? mul(mixc(C.dust, C.bone, 0.45), 0.6) : mul(mixc(C.bone, C.paper, 0.4), 0.66);
  // Taller than a person, every one; the far side of the ring is only further off.
  for (const [cell, z, h, w] of [[45, -2.9, 2.2, 0.52], [102, -4.0, 2.55, 0.6], [155, -4.7, 2.35, 0.55], [210, -4.0, 2.65, 0.6], [305, -3.5, 2.45, 0.56], [28, -7.4, 2.5, 0.55], [78, -10.6, 2.6, 0.6], [130, -12, 2.8, 0.62], [184, -12.2, 2.5, 0.56], [236, -11.2, 2.8, 0.62], [290, -8.2, 2.45, 0.56]]) s.stone(at(cell), z, h, w, { c: mul(blank, 0.92 + r() * 0.14), y: Math.max(0, brow(at(cell), z) - 0.05) });
  const gx = at(263);
  const gz = -2.85;
  s.stone(gx, gz, 3.2, 0.72, { c: mul(blank, 1.08), lean: 0.05, yaw: 0 });
  // The hollow worn by every hand that came here: a palm, and four fingers over it.
  const palm = s.onStone(0.02, 1.62);
  const hand = new Fig(s.mesh, NONE, palm, 1, 1, 0, 0.045);
  const dark = { c: [0.02, 0.022, 0.034] as RGB, mat: MAT.stone, seg: 7, rim: 0 };
  hand.ball([0, 0, 0], [0.105, 0.1, 0.03], dark);
  for (const [i, h] of [[-1.5, 0.1], [-0.5, 0.135], [0.5, 0.13], [1.5, 0.095]]) hand.ball([i * 0.056, 0.115 + h * 0.4, 0], [0.024, h * 0.72, 0.024], { ...dark, seg: 5 });
  hand.ball([-0.135, 0.015, -0.004], [0.028, 0.075, 0.022], { ...dark, seg: 5 });
  heather(s, 2600, 0.3, mixc(C.plum, C.dust, 0.35), mixc(C.sage, C.brass, 0.4), () => 0);
  return ({ m, lights, t, letter }) => {
    if (past) stars(m, t);
    if (past) disk(m, 300, 70, 16, mul(C.bone, 1.0), 1.3);
    // The wind going round inside the ring, ash in it: past the near stones one way, back behind the far ones.
    for (let i = 0; i < 44; i++) {
      const a = frac(Math.sin(i * 12.9898 + 9) * 43758.5453);
      const b = frac(Math.sin(i * 78.233 + 5) * 24634.6345);
      const q = t * (0.16 + 0.1 * a) + a * 6.283;
      const p = toPage([at(160) + Math.cos(q) * 9.6 + (b - 0.5), 0.5 + b * 2.7 + 0.25 * Math.sin(t * 1.3 + i), -6.2 + Math.sin(q) * 4.6]);
      const v = 0.45 + 0.55 * Math.sin(q);
      if (p[0] > -20 && p[0] < 980) letter(p[0], p[1], 7 + 5 * Math.max(0, v), a > 0.7 ? '~' : '.', mul(b > 0.86 ? C.ember : C.bone, (past ? 0.35 : 0.6) * (0.5 + 0.5 * Math.max(0, v))), Math.sin(q), 0);
    }
    if (land.near && !past) {
      const v = 0.6 + 0.4 * Math.sin(t * 2);
      lights.push({ p: [palm[0], 1.68, palm[2] + 0.45], r: 1.2, c: mul([1.9, 1.15, 0.45], v) });
      const g = new Fig(m, NONE, [palm[0], palm[1], palm[2] + 0.012], 1, 1, 0, 0.045);
      const warm = { c: mul(C.gold, 0.9), mat: MAT.wax, seg: 6, rim: 0, glow: 0.75 * v };
      g.ball([0, 0, 0], [0.08, 0.075, 0.026], warm);
      for (const [i, h] of [[-1.5, 0.1], [-0.5, 0.135], [0.5, 0.13], [1.5, 0.095]]) g.ball([i * 0.056, 0.115 + h * 0.4, 0], [0.016, h * 0.6, 0.02], { ...warm, seg: 4 });
    }
  };
}

// ---------------------------------------------------------------- building one

const kept = new Shelf<Land>();
/** The country street the walk is on, built the first time it is asked for. `mesh` has what already stands along the road. */
export function landOf(street: string, light: string, cells: number, props: () => Mesh): Land {
  const key = `land:${street}:${light}:${land.past}:${land.more}:${street === 'tollhouse' ? land.hall : ''}`;
  const had = kept.get(key);
  if (had) return had;
  const s = new Site(props(), [...street].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 91), light === 'night');
  const live = street === 'reedways' ? reedways(s, cells) : street === 'tollhouse' ? tollhouse(s, cells) : street === 'kilnhold' ? kilnhold(s, cells) : street === 'moor' ? moor(s, cells, light) : street === 'parish' ? parish(s, cells) : ring(s, cells);
  // (Light is held in close to a lamp, so that nobody by it burns out: these reach further instead.)
  for (const q of s.lamps) q.r *= street === 'tollhouse' ? 1.7 : 1.4;
  return kept.put({
    key, mesh: s.mesh, grass: new Float32Array(s.grass), lamps: s.lamps, live, z: street === 'tollhouse' ? -5 : -40, wrap: WRAP, ground: street === 'reedways' ? WATERS : undefined,
  });
}

/** The nearest of its lamps, as many as the page has room for, each with its own flicker. */
export function landLamps(l: Land, lights: PointLight[], t: number): void {
  const near = l.lamps.filter((q) => Math.abs(q.p[0] - CAM.x) < 9.5).sort((a, b) => Math.abs(a.p[0] - CAM.x) - Math.abs(b.p[0] - CAM.x));
  for (const q of near) {
    if (lights.length >= 10) return;
    lights.push({ p: q.p, r: q.r, c: mul(q.c, 1 + 0.07 * Math.sin(t * 7.3 + q.seed * 5) + 0.05 * Math.sin(t * 13 + q.seed)) });
  }
}
