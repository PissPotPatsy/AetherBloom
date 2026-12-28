// The stone of the two carved halls under the world, for the lit page: walls, pillars, standing stones, terraces, the
// overlook, the bridge, the round door, and Lethe hanging in the dark behind them. All of it is cut once when the hall
// is first seen. The carvings are not here: they move, and the chisel at the end of this file cuts them as they go.
//
// A hall is laid out in the page's own cells. The wall stands where a cell of it falls on that cell of the page, so
// what is lit, what is read and where the company stops are the places the gallery's own rules say they are.

import { MAT, Mesh, P3, PointLight, RGB, STRIDE, metre } from './gl';
import { C, Fig, mixc, mul } from './body';

const { sin, cos, floor, max, min, abs, PI, hypot, round } = Math;
const TAU = PI * 2;
/** Where the wall's face is, where the backs of its panels are, and the line the company walks. */
export const WALL = -2.4;
export const DEEP = -2.56;
export const WAY = -1.512;
const M = metre(WALL);
/** A cell along the hall, in metres; a row of the page, as a height on the wall; rows of rise, where people walk. */
export const alongAt = (cell: number): number => (cell * 6 - 480) * M;
export const cellAt = (x: number): number => (x / M + 480) / 6;
export const highAt = (row: number): number => 2.3 - (row * 9 - 204) * M;
export const riseOf = (rows: number): number => rows * 9 * metre(WAY);
export const CELL = 6 * M;

export interface HallPlan {
  id: string;
  grand: boolean;
  length: number;
  panels: Array<{ x: number; w: number }>;
  wells: number[];
  bowls: Array<{ x: number; y: number }>;
  lens?: number;
  /** Rows above the gallery floor. */
  floorAt: (cell: number) => number;
  tiers?: [number, number];
  overlook?: [number, number];
  bridge?: [number, number];
  upfall?: number;
  door?: number;
}
/** A lit window: where, how big, and its own seed. */
export interface Pane {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  s: number;
}
export interface HallStone {
  mesh: Mesh;
  grass: Float32Array;
  panes: Pane[];
  /** Where there is no floor: between these, and past this far edge. */
  gap?: P3;
  /** The round stone that shuts the door, about its own middle. */
  disc?: { mesh: Mesh; at: P3; r: number };
}

export const rnd = (a: number, b: number): number => {
  const h = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - floor(h);
};
/** Soft bumps: the same everywhere they are asked for. */
function lump(x: number, y: number): number {
  const i = floor(x);
  const j = floor(y);
  const f = x - i;
  const g = y - j;
  const u = f * f * (3 - 2 * f);
  const v = g * g * (3 - 2 * g);
  return (rnd(i, j) * (1 - u) + rnd(i + 1, j) * u) * (1 - v) + (rnd(i, j + 1) * (1 - u) + rnd(i + 1, j + 1) * u) * v;
}

const STONE: RGB = [0.43, 0.45, 0.56];
const PALE: RGB = [0.66, 0.64, 0.66];
const DARK: RGB = [0.15, 0.17, 0.24];
const GS = 0.066;
const shadeOf = (a: number, b: number): RGB => mul(mixc(STONE, PALE, rnd(a, b)), 0.72 + 0.4 * rnd(b, a + 3));

/** A face of rough stone, z toward us, with its own hollows: `amp` metres deep. */
function rough(m: Mesh, x0: number, x1: number, y0: number, y1: number, z: number, step: number, amp: number, c: RGB, boost = 5): void {
  const nx = max(1, round((x1 - x0) / step));
  const ny = max(1, round((y1 - y0) / step));
  const h = (x: number, y: number): number => (lump(x * 2.3, y * 2.3) * 0.65 + lump(x * 6.1 + 9, y * 6.1) * 0.35) * amp;
  const first = m.nv;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx;
      const y = y0 + ((y1 - y0) * j) / ny;
      const a = h(x, y);
      const dx = (h(x + 0.07, y) - a) / 0.07;
      const dy = (h(x, y + 0.07) - a) / 0.07;
      const l = hypot(dx * boost, dy * boost, 1);
      const k = 0.75 + 0.5 * lump(x * 1.1 + 40, y * 1.7);
      m.put(x, y, z - amp + a, (-dx * boost) / l, (-dy * boost) / l, 1 / l, x, y, c[0] * k, c[1] * k, c[2] * k, 0, MAT.stone, GS, 1, 0.1);
    }
  const W = nx + 1;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = first + j * W + i;
      m.tri(a, a + 1, a + W);
      m.tri(a + 1, a + W + 1, a + W);
    }
}

/** A dressed block, standing out `d` from z, its edges cut back: each one leans its own way a little. */
function block(m: Mesh, x0: number, x1: number, y0: number, y1: number, z: number, d: number, c: RGB, bevel = 0.03, gs = GS): void {
  const b = min(bevel, (x1 - x0) * 0.3, (y1 - y0) * 0.3);
  const tx = (rnd(x0 * 7.1, y0 * 3.3) - 0.5) * 0.16;
  const ty = (rnd(x0 * 3.7, y0 * 9.1) - 0.5) * 0.16;
  const zf = z + d;
  const X = [x0, x1, x1, x0];
  const Y = [y0, y0, y1, y1];
  const XX = [x0 + b, x1 - b, x1 - b, x0 + b];
  const YY = [y0 + b, y0 + b, y1 - b, y1 - b];
  const v = (x: number, y: number, zz: number, nx: number, ny: number, nz: number, k: number): number => m.put(x, y, zz, nx, ny, nz, x, y, c[0] * k, c[1] * k, c[2] * k, 0, MAT.stone, gs, 1, 0.12);
  const f = [0, 1, 2, 3].map((q) => v(XX[q], YY[q], zf, tx, ty, 1, 0.9 + 0.2 * rnd(q + x0, y0)));
  m.tri(f[0], f[1], f[2]);
  m.tri(f[0], f[2], f[3]);
  const N = [[0, -0.8], [0.8, 0], [0, 0.8], [-0.8, 0]];
  for (let q = 0; q < 4; q++) {
    const r = (q + 1) % 4;
    const [nx, ny] = N[q];
    const e = [v(X[q], Y[q], z, nx, ny, 0.6, 0.8), v(X[r], Y[r], z, nx, ny, 0.6, 0.8), v(XX[r], YY[r], zf, nx, ny, 0.6, 1.05), v(XX[q], YY[q], zf, nx, ny, 0.6, 1.05)];
    m.tri(e[0], e[1], e[2]);
    m.tri(e[0], e[2], e[3]);
  }
}
function quad(m: Mesh, a: P3, b: P3, c: P3, d: P3, n: P3, k: RGB, gs = GS, mat: number = MAT.stone): void {
  const flatY = abs(n[1]) > 0.7;
  const v = [a, b, c, d].map((p) => m.vert(p, n, abs(n[0]) > 0.7 ? p[2] : p[0], flatY ? p[2] : p[1], k, 0, mat, gs, 1, 0.1));
  m.tri(v[0], v[1], v[2]);
  m.tri(v[0], v[2], v[3]);
}
/** Courses of blocks over a dark bed. */
function courses(m: Mesh, x0: number, x1: number, y0: number, y1: number, z: number, bw: number, bh: number, seed: number, dim = 1, gs = GS): void {
  if (x1 - x0 < 0.02 || y1 - y0 < 0.02) return;
  quad(m, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], mul(DARK, 0.4 * dim));
  const rows = max(1, round((y1 - y0) / bh));
  const h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) {
    let x = x0;
    let i = 0;
    while (x < x1 - 0.02) {
      let w = bw * (0.75 + 0.5 * rnd(i + seed, j + seed * 3)) * (i === 0 && j % 2 ? 0.55 : 1);
      if (x1 - (x + w) < bw * 0.35) w = x1 - x;
      block(m, x + 0.006, min(x1, x + w) - 0.006, y0 + j * h + 0.006, y0 + (j + 1) * h - 0.006, z, 0.035 + 0.03 * rnd(i, j + seed), mul(shadeOf(i + seed * 5, j), dim), 0.028, gs);
      x += w;
      i++;
    }
  }
}
/** A box from its edges: top, front and ends only (nobody sees the rest). */
function slab(m: Mesh, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB, gs = GS): void {
  quad(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], c, gs);
  quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], mul(c, 1.15), gs);
  quad(m, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], mul(c, 0.8), gs);
  quad(m, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], mul(c, 0.8), gs);
}

/** A raised rib from one spot to another on a wall at z: two faces, so that light from one side finds one of them. */
function rib(m: Mesh, x0: number, y0: number, x1: number, y1: number, z: number, w: number, h: number, c: RGB, glow = 0, mat: number = MAT.stone, gs = 0.045): void {
  let dx = x1 - x0;
  let dy = y1 - y0;
  const l = hypot(dx, dy) || 1;
  dx /= l;
  dy /= l;
  const nx = -dy;
  const ny = dx;
  for (let s = 1; s >= -1; s -= 2) {
    const o = m.nv;
    m.put(x0 + nx * w * s, y0 + ny * w * s, z, nx * s * 0.86, ny * s * 0.86, 0.5, 0, s * w, c[0], c[1], c[2], glow, mat, gs, 1, 0.3);
    m.put(x1 + nx * w * s, y1 + ny * w * s, z, nx * s * 0.86, ny * s * 0.86, 0.5, l, s * w, c[0], c[1], c[2], glow, mat, gs, 1, 0.3);
    m.put(x1, y1, z + h, nx * s * 0.5, ny * s * 0.5, 0.86, l, 0, c[0], c[1], c[2], glow, mat, gs, 1, 0.3);
    m.put(x0, y0, z + h, nx * s * 0.5, ny * s * 0.5, 0.86, 0, 0, c[0], c[1], c[2], glow, mat, gs, 1, 0.3);
    m.tri(o, o + 1, o + 2);
    m.tri(o, o + 2, o + 3);
  }
}
/** A low dome on a wall. */
function boss(m: Mesh, x: number, y: number, z: number, r: number, h: number, c: RGB, glow = 0, mat: number = MAT.stone, n = 7): void {
  const mid = m.put(x, y, z + h, 0, 0, 1, x, y, c[0], c[1], c[2], glow, mat, 0.045, 1, 0.3);
  const first = m.nv;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    m.put(x + cos(a) * r, y + sin(a) * r, z, cos(a) * 0.9, sin(a) * 0.9, 0.43, x + cos(a) * r, y + sin(a) * r, c[0], c[1], c[2], glow, mat, 0.045, 1, 0.3);
  }
  for (let i = 0; i < n; i++) m.tri(mid, first + i, first + ((i + 1) % n));
}

const noLights: PointLight[] = [];
const fig = (m: Mesh, x: number, y: number, z: number, k = 1, face = 1, yaw = 0, gs = GS): Fig => new Fig(m, noLights, [x, y, z], k, face, yaw, gs / k);

// ------------------------------------------------------------------ the wall

/** The band under the carvings: breath going out in rings, one after another, the whole length of the hall. */
function band(m: Mesh, x0: number, x1: number, y0: number, y1: number, z: number): void {
  const h = y1 - y0;
  const n = max(1, round((x1 - x0) / (h * 1.5)));
  const w = (x1 - x0) / n;
  const c = mul(PALE, 0.95);
  rib(m, x0, y0, x1, y0, z, 0.014, 0.03, c);
  rib(m, x0, y1, x1, y1, z, 0.014, 0.03, c);
  for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * w;
    for (const r of [0.86, 0.5]) {
      let px = cx - (w / 2) * r;
      let py = y0 + 0.01;
      for (let k = 1; k <= 6; k++) {
        const a = PI - (k / 6) * PI;
        const x = cx + cos(a) * (w / 2) * r;
        const y = y0 + 0.01 + sin(a) * h * r;
        rib(m, px, py, x, y, z, 0.013, 0.032, c);
        px = x;
        py = y;
      }
    }
    boss(m, cx, y0 + 0.055, z, 0.03, 0.035, c);
  }
}

/** Where a panel's stone begins and ends, in metres. */
export const panelBox = (p: { x: number; w: number }): { x0: number; x1: number; y0: number; y1: number } => ({ x0: alongAt(p.x - 0.8), x1: alongAt(p.x + p.w + 0.8), y0: highAt(33.4), y1: highAt(8.9) });

/** The frame round a carving: a deep back, a sill, slim shafts up the sides, and a tablet over it for the writing. */
function frame(m: Mesh, p: { x: number; w: number }, low: number): void {
  const { x0, x1, y0, y1 } = panelBox(p);
  rough(m, x0, x1, y0, y1, DEEP, 0.17, 0.022, mul(mixc(STONE, PALE, 0.35), 0.8), 6);
  // Under every carving, an older one: the song going out in rings, all but worn away.
  const ox = x0 + (x1 - x0) * (0.3 + 0.4 * rnd(p.x, 1));
  const old = mul(PALE, 0.52);
  // (Not behind the names: that stone was cut once.)
  if (p.w < 100) for (let k = 1; k < 18; k++) {
    const R = k * 0.31;
    const N = 5 + round(k * 2.6);
    for (let i = 0; i < N; i++) {
      if (rnd(i + k * 31, p.x) < 0.42) continue;
      const a = (i / N) * PI;
      const b = ((i + 0.93) / N) * PI;
      const [ax, ay, bx, by] = [ox + cos(a) * R, y0 + 0.1 + sin(a) * R, ox + cos(b) * R, y0 + 0.1 + sin(b) * R];
      if (min(ax, bx) < x0 + 0.03 || max(ax, bx) > x1 - 0.03 || max(ay, by) > y1 - 0.03) continue;
      rib(m, ax, ay, bx, by, DEEP - 0.008, 0.022 + 0.012 * rnd(i, k), 0.01, old, 0, MAT.stone, 0.055);
    }
  }
  // The cheeks of the hollow, cut in from the wall's face.
  const c = mul(STONE, 0.85);
  quad(m, [x0, y0, WALL], [x0, y0, DEEP - 0.03], [x0, y1, DEEP - 0.03], [x0, y1, WALL], [1, 0, 0.3], c);
  quad(m, [x1, y0, DEEP - 0.03], [x1, y0, WALL], [x1, y1, WALL], [x1, y1, DEEP - 0.03], [-1, 0, 0.3], c);
  quad(m, [x0, y0, WALL], [x1, y0, WALL], [x1, y0, DEEP - 0.03], [x0, y0, DEEP - 0.03], [0, 1, 0.2], mul(PALE, 0.8));
  quad(m, [x0, y1, DEEP - 0.03], [x1, y1, DEEP - 0.03], [x1, y1, WALL], [x0, y1, WALL], [0, -1, 0.3], mul(c, 0.7));
  // The sill, worn by hands.
  slab(m, x0 - 0.1, x1 + 0.1, y0 - 0.1, y0, WALL, WALL + 0.09, mul(PALE, 0.95));
  for (const s of [0, 1]) {
    const g = fig(m, s ? x1 + 0.075 : x0 - 0.075, 0, WALL + 0.02);
    g.tube([[0, y0, 0], [0, y0 + 0.05, 0], [0, y0 + 0.09, 0], [0, y1 - 0.2, 0], [0, y1 - 0.14, 0], [0, y1 - 0.02, 0]], [0.075, 0.08, 0.05, 0.045, 0.07, 0.085], { c: mul(PALE, 0.9), mat: MAT.stone, seg: 8 }, false);
  }
  // The tablet, of black stone so that what is written on it can be read in any light, sunk between two ribs, with a row of teeth under it.
  const t0 = y1 + 0.1;
  const t1 = 5.35;
  rough(m, x0 - 0.12, x1 + 0.12, t0, t1, WALL + 0.02, 0.3, 0.014, mul(DARK, 0.24), 3);
  rib(m, x0 - 0.14, t0 - 0.01, x1 + 0.14, t0 - 0.01, WALL, 0.035, 0.075, mul(PALE, 0.95));
  const n = round((x1 - x0) / 0.17);
  quad(m, [x0 - 0.12, y1, WALL], [x1 + 0.12, y1, WALL], [x1 + 0.12, t0, WALL], [x0 - 0.12, t0, WALL], [0, 0, 1], mul(DARK, 0.7));
  for (let i = 0; i < n; i++) block(m, x0 + (i / n) * (x1 - x0) + 0.025, x0 + ((i + 1) / n) * (x1 - x0) - 0.025, y1 + 0.004, y1 + 0.066, WALL, 0.05, mul(PALE, 0.7), 0.012);
  // Under it, the ringed band and two courses down to the floor.
  if (y0 - low > 0.5) {
    const b0 = y0 - 0.42;
    quad(m, [x0 - 0.12, b0, WALL], [x1 + 0.12, b0, WALL], [x1 + 0.12, y0 - 0.1, WALL], [x0 - 0.12, y0 - 0.1, WALL], [0, 0, 1], mul(STONE, 0.7));
    band(m, x0 - 0.05, x1 + 0.05, b0 + 0.05, y0 - 0.15, WALL);
    courses(m, x0 - 0.12, x1 + 0.12, low, b0, WALL, 0.62, 0.29, floor(p.x));
  }
  // The strip of wall beside the shafts, up past the sill.
  for (const [a, b] of [[x0 - 0.12, x0], [x1, x1 + 0.12]]) quad(m, [a, y0 - 0.1, WALL], [b, y0 - 0.1, WALL], [b, y1, WALL], [a, y1, WALL], [0, 0, 1], mul(STONE, 0.7));
}

/**
 * One of the singers of Lethe, cut out of the pillar and holding the roof up: a long robe in deep folds, a smooth face
 * with nothing on it. `bowl` is how high she holds a glass bowl, if she does.
 */
export function singer(m: Mesh, x: number, z: number, tall: number, seed: number, bowl = 0, fine = 1): void {
  const c = (u: number, v: number): RGB => mul(mixc(STONE, PALE, 0.35 + 0.4 * lump(u * 9 + seed, v * 7)), 0.85 + 0.25 * v);
  const s = { c, mat: MAT.stone, rim: 0.5 } as const;
  const base = 0.42;
  const h = tall - base - 0.36;
  const k = h / 1.8;
  const seg = round(40 * fine);
  const g0 = fig(m, x, 0, z);
  g0.box([0, 0.1, 0], [0.42, 0.1, 0.34], { c: mul(STONE, 0.85), mat: MAT.stone });
  g0.box([0, 0.27, 0], [0.36, 0.09, 0.29], { c: mul(PALE, 0.85), mat: MAT.stone });
  const g = fig(m, x, base - 0.05, z, k, 1, PI / 2, GS);
  // (She faces us: her own forward is toward the page.)
  // The robe hangs from a girdle in eight great folds, each deep enough to hold its own dark.
  g.tube([[0.03, 0, 0], [0.02, 0.1, 0], [0, 0.42, 0], [-0.01, 0.8, 0], [0, 1.0, 0]], [[0.2, 0.225], [0.175, 0.2], [0.145, 0.165], [0.125, 0.145], [0.1, 0.118]], { ...s, fold: 0.34, folds: 8, seg }, false);
  g.tube([[0, 1.0, 0], [0, 0.97, 0]], [[0.112, 0.13], [0.116, 0.134]], { ...s, c: mul(PALE, 1.15), seg: 14 }, false);
  g.tube([[0, 0.98, 0], [0.01, 1.14, 0], [0.01, 1.28, 0], [0, 1.38, 0], [0, 1.44, 0], [0.01, 1.5, 0]], [[0.1, 0.12], [0.115, 0.145], [0.115, 0.165], [0.09, 0.155], [0.05, 0.08], [0.042, 0.045]], { ...s, fold: 0.16, folds: 8, seg }, false);
  g.ball([0.035, 1.615, 0], [0.082, 0.128, 0.078], { ...s, c: mul(PALE, 1.3), seg: 10 });
  // Her veil: a hood behind the face, and its two ends hanging down before the shoulders.
  g.ball([-0.03, 1.63, 0], [0.105, 0.155, 0.12], { ...s, c: mul(STONE, 0.9), seg: 10 }, (n) => n[0] < 0.42 && n[1] > -0.8);
  for (const q of [-1, 1]) g.tube([[-0.01, 1.62, q * 0.112], [0.03, 1.48, q * 0.125], [0.085, 1.34, q * 0.135], [0.095, 1.12, q * 0.13], [0.09, 0.9, q * 0.135]], [0.03, 0.036, 0.04, 0.034, 0.045], { ...s, c: mul(PALE, 0.95), fold: 0.2, folds: 3, seg: 8 });
  const hy = bowl ? (bowl - base) / k - 0.02 : 1.14;
  for (const q of [-1, 1]) {
    const hand: P3 = bowl ? [0.19, hy, q * 0.085] : [0.2, hy, q * 0.035];
    g.arm([0.02, 1.38, q * 0.17], hand, { ...s, seg: 8 }, { r: 0.048, cuff: 0.035, skin: mul(PALE, 1.2), hint: [-0.1, -1, q * 0.6], palm: 0.034 });
  }
  // What she carries on her head: rings of stone, wider and wider, up into the roof.
  const y = base - 0.05 + 1.76 * k;
  g0.tube([[0, y - 0.05, 0], [0, y + 0.03, 0], [0, y + 0.07, 0], [0, y + 0.16, 0], [0, y + 0.2, 0], [0, tall, 0], [0, tall + 1, 0]], [0.16, 0.2, 0.15, 0.27, 0.22, 0.34, 0.34], { c: mul(PALE, 0.8), mat: MAT.stone, seg: 12 }, false);
}

/** An archway cut in the wall, with what is past it left dark. */
function arch(m: Mesh, x0: number, x1: number, top: number, wall1: number, seed: number): void {
  const cx = (x0 + x1) / 2;
  const r = (x1 - x0) / 2;
  const spring = top - r;
  const N = 12;
  let px = x0;
  let py = spring;
  for (let i = 1; i <= N; i++) {
    const a = PI - (i / N) * PI;
    const x = cx + cos(a) * r;
    const y = spring + sin(a) * r;
    // The wall over it, its stones standing proud one to a step, and the soffit going back.
    quad(m, [px, py, WALL], [x, y, WALL], [x, wall1, WALL], [px, wall1, WALL], [0, 0, 1], mul(STONE, 0.6));
    const nx = cos(a + PI / N / 2);
    const ny = sin(a + PI / N / 2);
    rib(m, px + nx * 0.1, py + ny * 0.1, x + nx * 0.1, y + ny * 0.1, WALL, 0.09, 0.08, shadeOf(i, seed));
    rib(m, cx + cos(a) * (r + 0.02), spring + sin(a) * (r + 0.02), cx + cos(a) * (r + 0.2), spring + sin(a) * (r + 0.2), WALL + 0.02, 0.012, 0.075, mul(DARK, 0.5));
    quad(m, [px, py, WALL], [x, y, WALL], [x, y, WALL - 1.2], [px, py, WALL - 1.2], [-cos(a), -sin(a), 0], mul(STONE, 0.6));
    px = x;
    py = y;
  }
  for (const [x, n] of [[x0, 1], [x1, -1]]) quad(m, [x, 0, WALL], [x, spring, WALL], [x, spring, WALL - 1.2], [x, 0, WALL - 1.2], [n, 0, 0], mul(STONE, 0.6));
}

// ------------------------------------------------------------------ the first hall

function letting(p: HallPlan, m: Mesh): void {
  const ps = p.panels;
  const L = alongAt(p.length);
  // The stair they came down, in its arch, going up and away to the left.
  const a0 = alongAt(0.5);
  const a1 = alongAt(21);
  arch(m, a0, a1, 3.0, 5.35, 3);
  courses(m, alongAt(-40), a0, 0, 5.35, WALL, 0.86, 0.5, 11);
  courses(m, a1, alongAt(ps[0].x - 2.2), 0, 5.35, WALL, 0.7, 0.5, 12);
  for (let k = 0; k < 9; k++) slab(m, alongAt(-14), a1 - 0.1 - k * 0.21, k * 0.19, (k + 1) * 0.19, WALL - 2.4, WALL - 0.12 - k * 0.02, mul(shadeOf(k, 5), 0.8));
  // The wall between one panel and the next: a singer to hold it up, and dressed stone either side of her.
  ps.forEach((q, k) => {
    frame(m, q, 0);
    const n = ps[k + 1];
    if (!n) return;
    courses(m, alongAt(q.x + q.w + 2.2), alongAt(n.x - 2.2), 0, 5.35, WALL, 0.55, 0.42, 20 + k);
    const at = round((q.x + q.w + n.x) / 2);
    const bowl = p.bowls.find((b) => abs(b.x - at) < 3);
    singer(m, alongAt(at), WALL + 0.3, 4.35, k * 3 + 1, bowl ? highAt(bowl.y + 0.2) : 0);
  });
  // The stair on: as wide as a street, going down.
  const end = ps[ps.length - 1];
  const d0 = alongAt(end.x + end.w + 3.5);
  const d1 = alongAt(p.length - 3);
  courses(m, alongAt(end.x + end.w + 2.2), d0, 0, 5.35, WALL, 0.5, 0.42, 31);
  arch(m, d0, d1, 3.9, 5.35, 7);
  courses(m, d1, L + 6, 0, 5.35, WALL, 0.86, 0.5, 13);
  for (const x of [d0 - 0.02, d1 + 0.02]) singer(m, x, WALL + 0.24, 3.0, x * 3, 0, 0.8);
  // Its ribs, each lower than the last.
  const r = (d1 - d0) / 2;
  const cx = (d0 + d1) / 2;
  for (let k = 0; k < 6; k++) {
    const z = WALL - 1.0 - k * 0.8;
    const y = 2.5 - k * 0.42;
    for (let i = 0; i < 10; i++) {
      const a = PI - (i / 10) * PI;
      const b = PI - ((i + 1) / 10) * PI;
      rib(m, cx + cos(a) * r * 0.97, y + sin(a) * r * 0.97, cx + cos(b) * r * 0.97, y + sin(b) * r * 0.97, z, 0.07, 0.12, mul(PALE, 0.8 - k * 0.06));
    }
    for (const s of [-1, 1]) slab(m, cx + s * r * 0.97 - 0.07, cx + s * r * 0.97 + 0.07, -1, y, z - 0.1, z, mul(STONE, 0.9 - k * 0.08));
  }
}

// ------------------------------------------------------------------ the great hall

/** A standing stone, carved on the side we see: as thick as a cottage wall, its edges never straight. */
function standing(m: Mesh, p: { x: number; w: number }, low: number): void {
  const x0 = alongAt(p.x - 3);
  const x1 = alongAt(p.x + p.w + 3);
  const b = panelBox(p);
  const back = WALL - 0.95;
  const top = 5.45;
  const N = 14;
  const wob = (y: number, s: number): number => (lump(y * 1.7 + s * 13 + p.x, s) - 0.5) * 0.14 + (lump(y * 5 + p.x, s + 4) - 0.5) * 0.05;
  for (const s of [-1, 1]) {
    const ex = s < 0 ? x0 : x1;
    const inn = s < 0 ? b.x0 - 0.12 : b.x1 + 0.12;
    for (let i = 0; i < N; i++) {
      const y0 = low - 0.1 + ((top - low + 0.1) * i) / N;
      const y1 = low - 0.1 + ((top - low + 0.1) * (i + 1)) / N;
      const e0 = ex + wob(y0, s);
      const e1 = ex + wob(y1, s);
      const c = shadeOf(i + p.x, s + 2);
      const lean = (e1 - e0) / (y1 - y0);
      // The edge going back, and the strip of face beside it.
      const v = ([[e0, y0, WALL], [e0, y0, back], [e1, y1, back], [e1, y1, WALL]] as P3[]).map((q) => m.vert(q, [s, -lean * s, 0.15 + 0.5 * (rnd(i, s) - 0.5)], q[2], q[1], mul(c, 0.8), 0, MAT.stone, GS, 1, 0.15));
      m.tri(v[0], v[1], v[2]);
      m.tri(v[0], v[2], v[3]);
      const f = ([[e0, y0, WALL], [inn, y0, WALL], [inn, y1, WALL], [e1, y1, WALL]] as P3[]).map((q, j) => m.vert(q, [(j === 0 || j === 3 ? s * 0.5 : 0) + 0.3 * (rnd(i, j + s) - 0.5), 0.3 * (rnd(j, i) - 0.5), 1], q[0], q[1], c, 0, MAT.stone, GS, 1, 0.15));
      m.tri(f[0], f[1], f[2]);
      m.tri(f[0], f[2], f[3]);
    }
  }
  frame(m, p, low);
  // A step round the foot of it.
  slab(m, x0 - 0.16, x1 + 0.16, low, low + 0.13, back, WALL + 0.17, mul(STONE, 0.95));
}

/** Somebody enormous, seated, hands on their knees, further off in the dark. */
function seated(m: Mesh, x: number, z: number, k: number, seed: number): void {
  const g = fig(m, x, 0, z, k, 1, PI / 2, 0.085);
  const c = (u: number, v: number): RGB => mul(mixc(STONE, PALE, 0.5 * lump(u * 9 + seed, v * 7)), 0.8);
  const s = { c, mat: MAT.stone, rim: 0.4 } as const;
  g.box([-0.2, 0.45, 0], [0.32, 0.45, 0.4], { ...s, c: mul(STONE, 0.7) });
  g.box([-0.5, 1.0, 0], [0.09, 1.0, 0.42], { ...s, c: mul(STONE, 0.65) });
  g.box([0.2, 0.06, 0], [0.4, 0.06, 0.46], { ...s, c: mul(STONE, 0.75) });
  g.tube([[-0.1, 0.8, 0], [-0.1, 1.2, 0], [-0.08, 1.55, 0], [-0.08, 1.7, 0]], [[0.22, 0.3], [0.18, 0.25], [0.18, 0.31], [0.07, 0.08]], { ...s, fold: 0.12, folds: 8, seg: 16 }, false);
  g.tube([[0.34, 0.1, 0], [0.33, 0.6, 0], [0.24, 0.98, 0], [-0.1, 1.0, 0]], [[0.14, 0.31], [0.13, 0.3], [0.13, 0.3], [0.13, 0.3]], { ...s, fold: 0.16, folds: 9, seg: 18 });
  g.ball([-0.05, 1.86, 0], [0.11, 0.155, 0.105], { ...s, c: mul(PALE, 0.95), seg: 10 });
  g.ball([-0.09, 1.88, 0], [0.14, 0.18, 0.145], { ...s, seg: 9 }, (n) => n[0] < 0.3 && n[1] > -0.8);
  for (const q of [-1, 1]) g.arm([-0.06, 1.55, q * 0.28], [0.3, 1.02, q * 0.2], { ...s, seg: 8 }, { r: 0.075, cuff: 0.04, skin: mul(PALE, 0.95), hint: [-0.5, -0.8, q] });
}

/** The floor where it climbs: step on step of cut stone, from the wall to the near edge. */
const NEAR = -0.5;
function steps(m: Mesh, p: HallPlan, from: number, to: number, solid: boolean): void {
  let a = from;
  for (let c = from + 1; c <= to; c++) {
    const h = p.floorAt(a);
    if (c < to && p.floorAt(c) === h) continue;
    if (h > 0) {
      const x0 = alongAt(a);
      const x1 = alongAt(c);
      const y = riseOf(h);
      const n = max(1, round((x1 - x0) / 0.8));
      for (let i = 0; i < n; i++) {
        const q0 = x0 + ((x1 - x0) * i) / n;
        const q1 = x0 + ((x1 - x0) * (i + 1)) / n;
        // Flags of the tread, in two rows, each lying its own way.
        for (const [z0, z1] of [[WALL - 0.4, -1.45], [-1.45, NEAR]]) quad(m, [q0 + 0.008, y, z1 - 0.008], [q1 - 0.008, y, z1 - 0.008], [q1 - 0.008, y, z0], [q0 + 0.008, y, z0], [(rnd(i + a, 1) - 0.5) * 0.16, 1, (rnd(i, a) - 0.5) * 0.16], mul(shadeOf(i + a, z0), 1.05));
      }
      quad(m, [x0, y - 0.004, NEAR], [x1, y - 0.004, NEAR], [x1, y - 0.004, WALL - 0.4], [x0, y - 0.004, WALL - 0.4], [0, 1, 0], mul(DARK, 0.4));
      const low = solid ? 0 : y - 0.34;
      // The nosing, and what is under it.
      slab(m, x0, x1, y - 0.075, y, NEAR - 0.05, NEAR + 0.035, mul(PALE, 0.95));
      if (solid) courses(m, x0, x1, 0, y - 0.075, NEAR - 0.03, 0.7, 0.3, a, 0.9);
      else {
        slab(m, x0, x1, low, y - 0.075, WALL - 0.4, NEAR - 0.03, mul(shadeOf(a, 3), 0.7));
        quad(m, [x0, low, NEAR - 0.03], [x1, low, NEAR - 0.03], [x1, low, WALL - 0.4], [x0, low, WALL - 0.4], [0, -1, 0], mul(STONE, 0.5));
      }
      // The risers at either end.
      for (const [x, n0, next] of [[x0, -1, p.floorAt(a - 1)], [x1, 1, p.floorAt(c)]]) {
        if (next >= h) continue;
        const foot = solid ? riseOf(next) : max(low, riseOf(next) - 0.3);
        quad(m, [x, foot, WALL - 0.4], [x, foot, NEAR], [x, y, NEAR], [x, y, WALL - 0.4], [n0, 0.2, 0], mul(PALE, 0.8));
      }
    }
    a = c;
  }
}

/** A carved rail: posts with a bud on each, a run of pointed openings between, and a top worn smooth. */
function rail(m: Mesh, floorAt: (c: number) => number, from: number, to: number, z: number, h: number, step: number): void {
  for (let c = from; c < to; c += step) {
    const x = alongAt(c);
    const x1 = alongAt(min(to, c + step));
    const y = riseOf(floorAt(c));
    const y1 = riseOf(floorAt(min(to, c + step)));
    const g = fig(m, x, y, z);
    g.tube([[0, 0, 0], [0, 0.06, 0], [0, 0.1, 0], [0, h * 0.72, 0], [0, h * 0.8, 0], [0, h * 0.98, 0]], [0.085, 0.085, 0.055, 0.045, 0.07, 0.06], { c: mul(PALE, 0.95), mat: MAT.stone, seg: 7 }, false);
    g.ball([0, h + 0.05, 0], [0.055, 0.085, 0.055], { c: mul(PALE, 1.05), mat: MAT.stone, seg: 6 });
    for (const [dy, w] of [[h * 0.86, 0.05], [h * 0.2, 0.03]]) {
      quad(m, [x, y + dy - w, z + 0.05], [x1, y1 + dy - w, z + 0.05], [x1, y1 + dy + w, z + 0.05], [x, y + dy + w, z + 0.05], [0, 0, 1], mul(PALE, 0.95), 0.05);
      quad(m, [x, y + dy + w, z + 0.05], [x1, y1 + dy + w, z + 0.05], [x1, y1 + dy + w, z - 0.05], [x, y + dy + w, z - 0.05], [0, 1, 0.2], mul(PALE, 1.1), 0.05);
    }
    const n = max(1, round((x1 - x) / 0.17));
    for (let i = 0; i < n; i++) {
      const q0 = x + ((x1 - x) * i) / n;
      const q1 = x + ((x1 - x) * (i + 1)) / n;
      const yy = y + ((y1 - y) * (i + 0.5)) / n;
      const mid = (q0 + q1) / 2;
      rib(m, q0, yy + h * 0.24, mid, yy + h * 0.8, z, 0.014, 0.04, mul(PALE, 0.85));
      rib(m, mid, yy + h * 0.8, q1, yy + h * 0.24, z, 0.014, 0.04, mul(PALE, 0.85));
    }
  }
}

/** The middle of the pit, how wide it opens, and how many streets go round it. */
export const PIT = { cell: 1044, z: -40, r: 33, rings: 10 };

/** Lethe: houses hung from the roof on chains, streets going down in rings, and a light at the bottom. */
function city(m: Mesh, panes: Pane[], from: number, to: number): void {
  const X0 = alongAt(from);
  const X1 = alongAt(to);
  const px = alongAt(PIT.cell);
  let was: P3 | null = null;
  const n = round((X1 - X0) / 1.05);
  for (let i = 0; i < n; i++) {
    const near = i % 7 === 0;
    const z = near ? -17 - rnd(i, 2) * 6 : -26 - rnd(i, 2) * 32;
    const w = 14 - z;
    const x = X0 + ((i + rnd(i, 1)) / n) * (X1 - X0);
    const y = 2.3 + w * (near ? 0.055 + rnd(i, 3) * 0.09 : -0.075 + rnd(i, 3) * 0.21);
    // (Over the pit only what hangs high or far: the streets going round it have to be seen.)
    if (abs(x - px) < 27 && (near || y < 2.3 + w * 0.075)) continue;
    const r = (0.75 + rnd(i, 4) * 0.7) * (near ? 0.7 : 0.8 + w * 0.008);
    const h = r * (1.6 + rnd(i, 5) * 2.4);
    const gs = 0.0046 * w;
    const c = mul(mixc(STONE, i % 3 ? C.slate : C.plum, 0.35), near ? 0.75 : 0.9);
    const g = fig(m, x, y, z, 1, 1, rnd(i, 6) * 3, gs);
    const s = { c, mat: MAT.stone, seg: near ? 8 : 6, rim: 0.5 } as const;
    g.tube([[0, h + r * 1.5, 0], [0, h + r * 0.5, 0], [0, h + r * 0.1, 0], [0, h, 0], [0, h * 0.5, 0], [0, 0, 0], [0, -r * 0.5, 0], [0, -r * 1.5, 0]], [0.05 * r, r * 0.55, r * 1.12, r * 0.86, r * 0.82, r * 0.92, r * 0.5, 0.03], s, false);
    g.tube([[0, 0.12 * r, 0], [0, 0, 0]], [r * 1.22, r * 1.18], { ...s, c: mul(PALE, 0.7) }, false);
    g.tube([[0, h + r * 1.4, 0], [0, 16 + w * 0.05, 0]], [0.02 + 0.0009 * w], { c: mul(C.dust, 0.5), mat: MAT.metal, seg: 4 }, false);
    const fl = max(1, floor(h / (r * 0.75)));
    for (let f = 0; f < fl; f++)
      for (let q = -1; q <= 1; q++) {
        if (rnd(i * 7 + f, q + 5) < 0.18) continue;
        const a = q * 0.62 + (f % 2 ? 0.2 : -0.1);
        panes.push({ x: x + sin(a) * r * 0.9, y: y + (f + 0.55) * (h / fl), z: z + cos(a) * r * 0.93 + 0.03, w: r * 0.085 * cos(a), h: r * 0.15, s: rnd(i + f * 3, q) });
      }
    if (was && rnd(i, 8) < 0.5 && hypot(was[0] - x, was[2] - z) < 13) {
      // A bridge strung to the next, sagging.
      const pts: P3[] = [];
      for (let k = 0; k <= 6; k++) {
        const e = k / 6;
        pts.push([was[0] + (x - was[0]) * e, was[1] + (y - was[1]) * e - sin(e * PI) * 0.7, was[2] + (z - was[2]) * e]);
      }
      new Fig(m, noLights, [0, 0, 0], 1, 1, 0, gs).strip(pts, 0.16 + 0.004 * w, [0, 1, 0], { c: mul(C.dust, 0.5), mat: MAT.wood, rim: 0 });
    }
    was = [x, y + h * 0.4, z];
  }
  // The far slopes: street over street, each on its own wall, the whole length of the place.
  for (let k = 0; k < 6; k++) {
    const y = -7 + k * 2.3;
    const z = -56 - k * 2.4;
    const gs = 0.0046 * (14 - z);
    for (let x = X0 - 20, i = 0; x < X1 + 20; i++) {
      const w = 2.4 + rnd(i, k + 90) * 3.4;
      const h = 1.1 + rnd(i, k + 91) * 2.2;
      // (Not where the pit is.)
      if (hypot(x + w / 2 - px, z - PIT.z) > PIT.r + 3) {
        const c = mul(mixc(STONE, rnd(i, k) > 0.7 ? C.plum : C.slate, 0.35), 0.75 + 0.35 * rnd(i, k + 92));
        quad(m, [x, y - 2.4, z], [x + w, y - 2.4, z], [x + w, y + h, z], [x, y + h, z], [0, 0.1, 1], c, gs);
        const q = m.nv;
        m.vert([x - 0.15, y + h, z + 0.1], [0, 0.6, 0.8], x, 0, mul(c, 0.7), 0, MAT.stone, gs, 1, 0.3);
        m.vert([x + w + 0.15, y + h, z + 0.1], [0, 0.6, 0.8], x + w, 0, mul(c, 0.7), 0, MAT.stone, gs, 1, 0.3);
        m.vert([x + w / 2, y + h + w * 0.3, z - 0.4], [0, 0.6, 0.8], x + w / 2, w * 0.3, mul(c, 0.7), 0, MAT.stone, gs, 1, 0.3);
        m.tri(q, q + 1, q + 2);
        for (let u = 0; u < 3; u++) if (rnd(i * 3 + u, k + 93) < 0.6) panes.push({ x: x + w * (0.2 + 0.3 * u), y: y + 0.3 + h * 0.5 * rnd(u, i), z: z + 0.1, w: 0.11, h: 0.2, s: rnd(i + u, k + 94) });
      }
      x += w;
    }
  }
  // The rings, from the rim down. The far side of each stands on its own wall; the near side is only a street in the air.
  for (let k = 0; k < PIT.rings; k++) {
    const f = k / (PIT.rings - 1);
    const R = PIT.r * (1 - f) ** 0.9 + 4.5;
    const y = 8.4 - 19 * f;
    const drop = 19 / (PIT.rings - 1);
    const wide = 1.7 - f * 0.7;
    const N = 44;
    const near = y < -0.5;
    for (let i = 0; i < N; i++) {
      const a0 = near ? (i / N) * TAU : PI + (i / N) * PI;
      const a1 = near ? ((i + 1) / N) * TAU : PI + ((i + 1) / N) * PI;
      const am = (a0 + a1) / 2;
      const far = sin(am) < 0;
      const at = (a: number, r: number, yy: number): P3 => [px + cos(a) * r, yy, PIT.z + sin(a) * r];
      const z = PIT.z + sin(am) * R;
      const gs = 0.0046 * (14 - z);
      const c = mul(mixc(mixc(STONE, C.slate, 0.3), PALE, f * 0.6), 0.8 + 0.3 * rnd(i, k));
      quad(m, at(a0, R, y), at(a1, R, y), at(a1, R + wide, y), at(a0, R + wide, y), [0, 1, 0], mul(PALE, 0.8), gs);
      const nn: P3 = far ? [-cos(am), 0, -sin(am)] : [cos(am), 0, sin(am)];
      const rf = far ? R : R + wide;
      quad(m, at(a0, rf, y - (far ? drop : 0.5)), at(a1, rf, y - (far ? drop : 0.5)), at(a1, rf, y), at(a0, rf, y), nn, c, gs);
      // The street's own lamps, all the way round its edge.
      const lr = far ? R + 0.1 : R + wide - 0.1;
      for (const e of [0.25, 0.75]) {
        const la = a0 + (a1 - a0) * e;
        panes.push({ x: px + cos(la) * lr, y: y + 0.42, z: PIT.z + sin(la) * lr + 0.12, w: 0.055, h: 0.07, s: 0.2 + 0.4 * rnd(i, e + k) });
      }
      // Arches in the wall under the street: every other one somebody's.
      if (far && i % 2) panes.push({ x: px + cos(am) * (R - 0.05), y: y - drop * 0.55, z: z + 0.08, w: 0.17 + 0.005 * R, h: 0.32, s: rnd(i, k + 20) });
      // Houses along it.
      const q = rnd(i * 3 + 1, k);
      if (q < 0.7) {
        const hw = 0.5 + q * 0.7;
        const hh = 0.8 + rnd(i, k + 7) * 1.5;
        const hr = R + wide * 0.6;
        const hx = px + cos(am) * hr;
        const hz = PIT.z + sin(am) * hr;
        const g = fig(m, hx, y, hz, 1, 1, 0, gs);
        g.box([0, hh / 2, 0], [hw / 2, hh / 2, hw / 2], { c: mul(c, 0.85), mat: MAT.stone });
        g.tube([[0, hh, 0], [0, hh + hw * 0.7, 0]], [hw * 0.8, 0.03], { c: mul(mixc(C.plum, C.slate, rnd(k, i)), 0.7), mat: MAT.stone, seg: 4 }, false);
        for (let u = 0; u < (hh > 1.4 ? 2 : 1); u++) panes.push({ x: hx + (rnd(i, u) - 0.5) * hw * 0.4, y: y + hh * (u ? 0.75 : 0.42), z: hz + hw / 2 + 0.05, w: 0.09 + 0.05 * q, h: 0.16, s: rnd(i * 5, k + u) });
      }
    }
  }
}

/** The wall the round door is in, and the round stone itself, about its own middle. */
function doorway(m: Mesh, cell: number): { mesh: Mesh; at: P3; r: number } {
  const x = alongAt(cell);
  const y = 1.46;
  const r = 1.42;
  const x0 = alongAt(1316);
  const x1 = alongAt(1394);
  const top = 5.45;
  // (As many sides as put one on each corner of the square.)
  const N = 40;
  // The wall is cut in blocks to the edge of a square round the door, and the square is one stone.
  const S = 1.85;
  courses(m, x0, x - S, 0, top, WALL, 0.78, 0.46, 51);
  courses(m, x + S, x1, 0, top, WALL, 0.78, 0.46, 52);
  courses(m, x - S, x + S, y + S, top, WALL, 0.78, 0.46, 53);
  const edge = (a: number, R: number): [number, number] => {
    const k = min(R / max(abs(cos(a)), 1e-4), R / max(abs(sin(a)), 1e-4));
    return [x + cos(a) * k, max(0, y + sin(a) * k)];
  };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const b = ((i + 1) / N) * TAU;
    const p0: P3 = [x + cos(a) * r, max(0, y + sin(a) * r), WALL];
    const p1: P3 = [x + cos(b) * r, max(0, y + sin(b) * r), WALL];
    const e0 = edge(a, S);
    const e1 = edge(b, S);
    quad(m, p0, p1, [e1[0], e1[1], WALL], [e0[0], e0[1], WALL], [0, 0, 1], mul(shadeOf(i >> 1, 54), 0.8));
    // The passage behind, ring after ring, into the dark.
    for (let k = 0; k < 4; k++) {
      const z0 = WALL - 0.42 - k * 0.7;
      quad(m, [p0[0], p0[1], z0], [p1[0], p1[1], z0], [p1[0], p1[1], z0 - 0.7], [p0[0], p0[1], z0 - 0.7], [-cos(a), -sin(a), 0], mul(STONE, 0.7 - k * 0.14));
      if (i % 2) rib(m, x + cos(a) * (r - 0.05), y + sin(a) * (r - 0.05), x + cos(b) * (r - 0.05), y + sin(b) * (r - 0.05), z0 - 0.35, 0.05, 0.08, mul(PALE, 0.7 - k * 0.12));
    }
    quad(m, p0, p1, [p1[0], p1[1], WALL - 0.42], [p0[0], p0[1], WALL - 0.42], [-cos(a), -sin(a), 0.2], mul(PALE, 0.6));
    // Three rings cut round it, standing out of the wall one past the other.
    if (y + min(sin(a), sin(b)) * (r + 0.33) > 0.1) for (const [q, w, h] of [[0.06, 0.05, 0.09], [0.19, 0.035, 0.06], [0.33, 0.045, 0.08]]) rib(m, x + cos(a) * (r + q), y + sin(a) * (r + q), x + cos(b) * (r + q), y + sin(b) * (r + q), WALL, w, h, mul(PALE, 0.95));
    if (i % 2 === 0 && y + sin(a) * r > 0.2) boss(m, x + cos(a) * (r + 0.26), y + sin(a) * (r + 0.26), WALL, 0.035, 0.05, mul(PALE, 1.0));
  }
  slab(m, x0, x1, 0, 0.12, WALL - 0.3, WALL + 0.12, mul(STONE, 0.9));
  singer(m, alongAt(1323), WALL + 0.2, 4.35, 71, 0, 0.9);
  singer(m, alongAt(1388), WALL + 0.2, 4.35, 72, 0, 0.9);
  for (const [a, b] of [[x1, x1 + 0.2], [x0 - 0.34, x0]]) slab(m, a, b, 0, top, WALL - 1, WALL + 0.3, mul(STONE, 0.85));
  // The stone: rays cut in it from a boss in the middle, a sunk channel for the letters, a rim.
  const d = new Mesh();
  d.v = new Float32Array(STRIDE * 1400);
  d.i = new Uint32Array(6000);
  const R = r + 0.09;
  const rings: Array<[number, number, number]> = [[0, 0.02, 0], [0.9, 0, 0.05], [0.95, 0.06, 0.6], [1.0, 0.06, 0], [1.03, 0, -0.6], [1.25, 0, 0], [1.28, 0.06, 0.6], [R, 0.05, 0]];
  const W = N + 1;
  for (const [rr, z, nr] of rings)
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      const k = 0.75 + 0.35 * lump(cos(a) * rr * 2 + 9, sin(a) * rr * 2 + 9);
      const c = mul(rr > 1.01 && rr < 1.27 ? DARK : mixc(STONE, PALE, 0.4), k);
      d.put(cos(a) * rr, sin(a) * rr, z, -cos(a) * nr + (rnd(i, rr * 9) - 0.5) * 0.2, -sin(a) * nr + (rnd(rr * 9, i) - 0.5) * 0.2, 1, cos(a) * rr, sin(a) * rr, c[0], c[1], c[2], 0, MAT.stone, GS, 1, 0.15);
    }
  for (let j = 0; j + 1 < rings.length; j++)
    for (let i = 0; i < N; i++) {
      const a = j * W + i;
      d.tri(a, a + 1, a + W);
      d.tri(a + 1, a + W + 1, a + W);
    }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const o = i % 2 ? 0.86 : 0.62;
    rib(d, cos(a) * 0.3, sin(a) * 0.3, cos(a) * o, sin(a) * o, 0.012, 0.026, 0.05, mul(PALE, 0.95));
    if (i % 2 === 0) boss(d, cos(a) * 0.75, sin(a) * 0.75, 0.01, 0.04, 0.05, mul(PALE, 1));
  }
  boss(d, 0, 0, 0.02, 0.22, 0.13, mul(PALE, 1), 0, MAT.stone, 14);
  return { mesh: d, at: [x, y, WALL - 0.2], r: R };
}

function sounding(p: HallPlan, m: Mesh, panes: Pane[], o: HallStone): void {
  const E = p.length;
  const [t0, t1] = p.tiers ?? [0, 0];
  const [k0] = p.overlook ?? [0, 0];
  const [g0, g1] = p.bridge ?? [0, 0];
  void t1;
  // The great stair, coming down out of the dark on the left.
  for (let k = 0; k < 16; k++) slab(m, alongAt(-60), alongAt(19) - k * 0.24, k * 0.17, (k + 1) * 0.17, -6.5 - k * 0.1, WALL - 0.1 - k * 0.03, shadeOf(k, 41));
  singer(m, alongAt(21.5), WALL - 0.1, 4.6, 5, 0, 0.9);
  p.panels.forEach((q) => standing(m, q, 0));
  // The far edge of the floor, broken, with what is left of a wall along it; and the great seated ones between the stones.
  const EDGE = -6.6;
  const b0 = k0 - 6;
  const b1 = g1 + 4;
  o.gap = [alongAt(b0), alongAt(b1), EDGE];
  for (let x = alongAt(-20), i = 0; x < alongAt(E + 60); i++) {
    const w = 0.9 + rnd(i, 71) * 1.3;
    if (x + w <= alongAt(b0) || x >= alongAt(b1)) {
      const h = 0.16 + rnd(i, 72) * 0.5;
      block(m, x, x + w - 0.05, -0.5, h, EDGE - 0.2, 0.35 + rnd(i, 73) * 0.3, mul(shadeOf(i, 9), 0.85), 0.09, 0.085);
      quad(m, [x, h, EDGE + 0.2], [x + w - 0.05, h, EDGE + 0.2], [x + w - 0.05, h, EDGE - 0.3], [x, h, EDGE - 0.3], [0, 1, 0], mul(PALE, 0.8), 0.085);
    }
    x += w;
  }
  for (const [c, z, k] of [[278, -5.2, 1.9], [402, -5.4, 2.05], [489, -5.5, 1.7], [650, -5.2, 1.9], [748, -5.4, 2.1]]) seated(m, alongAt(c), z, k, c);
  // The Lens: a ring of glass in the floor, as wide as a room.
  if (p.lens !== undefined) {
    const x = alongAt(p.lens);
    const z = LENS.z;
    const R = LENS.r;
    const N = 40;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const b = ((i + 1) / N) * TAU;
      const at = (q: number, r: number, y: number): P3 => [x + cos(q) * r, y, z + sin(q) * r];
      const c = i % 4 ? mul(C.teal, 0.55) : mul(C.frost, 0.7);
      quad(m, at(a + 0.012, R - 0.26, 0.045), at(b - 0.012, R - 0.26, 0.045), at(b - 0.012, R, 0.03), at(a + 0.012, R, 0.03), [cos(a) * 0.12, 1, sin(a) * 0.12], c, 0.05, MAT.glass);
      quad(m, at(a, R - 0.3, 0.05), at(b, R - 0.3, 0.05), at(b, R - 0.26, 0.05), at(a, R - 0.26, 0.05), [0, 1, 0], mul(C.brass, 0.7), 0.05, MAT.metal);
      quad(m, at(a, R, 0.05), at(b, R, 0.05), at(b, R + 0.14, 0.02), at(a, R + 0.14, 0.02), [cos(a) * 0.4, 1, sin(a) * 0.4], mul(PALE, 0.9));
      quad(m, at(a, 0, 0.014), at(b, 0, 0.014), at(b, R - 0.3, 0.014), at(a, R - 0.3, 0.014), [cos(a) * 0.06, 1, sin(a) * 0.06], mul(mixc(C.slate, C.teal, 0.3), 0.35), 0.05, MAT.glass);
    }
  }
  // The choir's terraces: the floor climbs, and behind it the seats go up and back, row on row, where ten thousand sat.
  steps(m, p, t0, b0, true);
  for (let r = 0; r < 7; r++) {
    const z = WALL - 0.4 - r * 0.62;
    for (let c = t0 - 6; c < b0 - 1; c += 11) {
      const c1 = min(b0 - 1, c + 11);
      const y = riseOf(p.floorAt(min(c + 6, b0 - 8))) + 0.34 + r * 0.42;
      const x0 = alongAt(c);
      const x1 = alongAt(c1);
      slab(m, x0, x1, 0, y, z - 0.62, z, mul(shadeOf(c, r), 0.85));
      const n = max(1, round((x1 - x0) / 0.46));
      for (let i = 0; i < n; i++) {
        if (rnd(c + i, r + 60) < 0.09) continue;
        // A stall: a round back and two arms.
        const g = fig(m, x0 + ((x1 - x0) * (i + 0.5)) / n, y, z - 0.3);
        g.tube([[0, 0, 0], [0, 0.2, 0], [0, 0.33, -0.02], [0, 0.4, -0.03]], [[0.19, 0.07], [0.19, 0.06], [0.14, 0.05], [0.04, 0.03]], { c: mul(PALE, 0.75 + 0.3 * rnd(i, c)), mat: MAT.stone, seg: 7 }, false);
        for (const s of [-1, 1]) g.box([s * 0.19, 0.08, 0.12], [0.025, 0.08, 0.13], { c: mul(STONE, 0.9), mat: MAT.stone });
      }
    }
  }
  // The overlook, out over the dark on its brackets, and the stair down from it to the bridge.
  steps(m, p, b0, g0, false);
  rail(m, p.floorAt, k0, g0 - 4, WALL + 0.02, 0.66, 8);
  for (let c = b0 + 4; c < g0; c += 19) {
    const g = fig(m, alongAt(c), riseOf(p.floorAt(c)) - 0.34, NEAR - 0.35);
    g.tube([[0, 0.02, 0.1], [0, -0.16, 0.05], [0, -0.42, -0.25], [0, -0.85, -0.7], [0, -1.6, -1.1]], [[0.15, 0.13], [0.17, 0.16], [0.14, 0.17], [0.11, 0.15], [0.09, 0.12]], { c: mul(STONE, 0.95), mat: MAT.stone, seg: 9 });
  }
  quad(m, [alongAt(b0), -7, EDGE], [alongAt(b0), -7, 1.8], [alongAt(b0), 0, 1.8], [alongAt(b0), 0, EDGE], [1, 0, 0], mul(STONE, 0.7));
  // The bridge.
  steps(m, p, g0, b1, false);
  rail(m, p.floorAt, g0, g1, WALL + 0.02, 0.44, 6);
  for (let c = g0 + 6; c < g1; c += 24) {
    const x = alongAt(c);
    const y = riseOf(p.floorAt(c)) - 0.32;
    for (const s of [-1, 1]) {
      let qx = x + s * 0.16;
      let qy = y - 0.9;
      for (let k = 1; k <= 5; k++) {
        const a = (k / 5) * (PI / 2);
        const ex = x + s * (1.02 - 0.86 * cos(a));
        const ey = y - 0.9 + sin(a) * 0.9;
        rib(m, qx, qy, ex, ey, NEAR - 0.05, 0.075, 0.09, mul(PALE, 0.85));
        qx = ex;
        qy = ey;
      }
    }
    slab(m, x - 0.2, x + 0.2, -9, y, WALL, NEAR - 0.08, mul(STONE, 0.8));
  }
  quad(m, [alongAt(b1), -7, EDGE], [alongAt(b1), -7, 1.8], [alongAt(b1), 0, 1.8], [alongAt(b1), 0, EDGE], [-1, 0, 0], mul(STONE, 0.7));
  if (p.door !== undefined) o.disc = doorway(m, p.door);
  // A last singer where the hall opens onto the city, and a rail to stop at.
  singer(m, alongAt(E - 26), WALL - 0.1, 4.6, 8, 0, 0.9);
  rail(m, () => 0, E - 20, E + 60, WALL - 0.3, 0.6, 8);
  city(m, panes, -60, E + 120);
}
/** Where the Lens lies across the floor, and its size. */
export const LENS = { z: -0.62, r: 1.5 };

/** The black water let into the floor, and its kerbs: only where the hall is level. */
export const CHANNEL: [number, number] = [-0.4, -0.02];
export const wetAt = (p: HallPlan, c: number): boolean => p.floorAt(max(0, min(p.length, c))) === 0 && !(p.lens !== undefined && abs(c - p.lens) < 21);
function channel(m: Mesh, p: HallPlan): void {
  let from = -40;
  const last = p.length + 60;
  for (let c = -40; c <= last; c++) {
    if (wetAt(p, c) && c < last) continue;
    if (c - from > 3)
      for (const z of CHANNEL)
        for (let x = alongAt(from), i = 0; x < alongAt(c) - 0.05; i++) {
          const w = min(alongAt(c) - x, 0.8 + rnd(i, z) * 0.7);
          slab(m, x + 0.008, x + w - 0.008, 0, 0.035 + rnd(i, 4) * 0.02, z - 0.06, z + 0.06, mul(shadeOf(i, 3), 0.95));
          x += w;
        }
    from = c + 1;
  }
}

/** Where the aether comes up: a kerb of stones round a hole. */
export const WELL_Z = -0.93;
function well(m: Mesh, cell: number): void {
  fig(m, alongAt(cell), 0, WELL_Z).tube([[0, 0, 0], [0, 0.1, 0], [0, 0.17, 0], [0, 0.17, 0], [0, 0.04, 0]], [0.31, 0.32, 0.29, 0.21, 0.19], { c: (u) => mul(mixc(STONE, PALE, rnd(floor(u * 9), cell)), 0.95), mat: MAT.stone, seg: 14, fold: 0.05, folds: 9 }, false);
}

const built = new Map<string, HallStone>();
/** All of a hall's stone. */
export function hallStone(p: HallPlan): HallStone {
  const have = built.get(p.id);
  if (have) return have;
  const m = new Mesh();
  const o: HallStone = { mesh: m, grass: new Float32Array(0), panes: [] };
  if (p.grand) sounding(p, m, o.panes, o);
  else letting(p, m);
  for (const w of p.wells) well(m, w);
  channel(m, p);
  if (p.grand) {
    // Pale things growing at the back, between the stones and the edge.
    const out: number[] = [];
    for (let i = 0; i < 2200; i++) {
      const x = alongAt(-10) + rnd(i, 81) * (alongAt(p.length) - alongAt(-10));
      if (o.gap && x > o.gap[0] - 11 && x < o.gap[1]) continue;
      const patch = lump(x * 0.7, 3);
      if (patch < 0.42) continue;
      const c = mul(mixc(rnd(i, 83) > 0.6 ? C.lilac : C.teal, C.bone, 0.3 * rnd(i, 84)), 0.8);
      out.push(x, -3.5 - rnd(i, 82) * 2.6, 0.1 + 0.26 * patch * rnd(i, 85), rnd(i, 86), ...c, i % 3 ? 1 : 0);
    }
    o.grass = new Float32Array(out);
  }
  // (Kept no longer than it is.)
  m.v = m.v.slice(0, m.nv * STRIDE);
  m.i = m.i.slice(0, m.ni);
  built.set(p.id, o);
  return o;
}

/** How far the hall is set back behind the line people fight on. */
export const BACKED = -0.9;
/** As much of a hall as can be seen, or throw a shadow into sight, from within `slack` metres either side of a spot. */
export function hallNear(from: Mesh, eye: number, slack: number): Mesh {
  const seen = new Uint8Array(from.ni / 3);
  const name = new Int32Array(from.nv).fill(-1);
  const { v, i } = from;
  let n = 0;
  let nv = 0;
  for (let k = 0; k < from.ni; k += 3) {
    let lo = Infinity;
    let hi = -Infinity;
    let z = Infinity;
    for (let q = 0; q < 3; q++) {
      const o = i[k + q] * STRIDE;
      lo = min(lo, v[o]);
      hi = max(hi, v[o]);
      z = min(z, v[o + 2]);
    }
    const half = metre(z) * 500 + slack + 2;
    if (hi < eye - half || lo > eye + half) continue;
    seen[k / 3] = 1;
    n += 3;
    for (let q = 0; q < 3; q++) if (name[i[k + q]] < 0) name[i[k + q]] = nv++;
  }
  const m = new Mesh();
  m.v = new Float32Array(nv * STRIDE);
  m.i = new Uint32Array(n);
  for (let k = 0; k < from.nv; k++) if (name[k] >= 0) m.v.set(v.subarray(k * STRIDE, k * STRIDE + STRIDE), name[k] * STRIDE);
  for (let k = 0; k < from.ni; k++) if (seen[floor(k / 3)]) m.i[m.ni++] = name[i[k]];
  m.nv = nv;
  return m;
}

let fought: { key: string; stone: HallStone } | null = null;
/** The same stone for a fight fought in it, with the floor of that place brought level with the fighters' feet. */
export function hallFight(p: HallPlan, cell: number): HallStone {
  const deck = p.floorAt(cell);
  const key = `${p.id}:${cell}`;
  if (fought?.key === key) return fought.stone;
  const s = hallStone(p);
  const m = hallNear(s.mesh, alongAt(cell), 1.5);
  m.keep = true;
  // (A little lower than level: the floor they fight on is laid over it.)
  const down = deck ? riseOf(deck) + 0.02 : 0;
  const nearer = deck > 0;
  for (let o = 0; o < m.nv * STRIDE; o += STRIDE) {
    m.v[o + 1] -= down;
    m.v[o + 2] += BACKED;
  }
  const stone: HallStone = {
    mesh: m, grass: new Float32Array(0), panes: s.panes.map((q) => ({ ...q, y: q.y - down, z: q.z + BACKED })),
    gap: nearer ? [1, 0, WALL + BACKED - 0.08] : s.gap ? [s.gap[0], s.gap[1], s.gap[2] + BACKED] : undefined,
    disc: s.disc ? { ...s.disc, at: [s.disc.at[0], s.disc.at[1] - down, s.disc.at[2] + BACKED] } : undefined,
  };
  fought = { key, stone };
  return stone;
}

// ------------------------------------------------------------------ the chisel

/** How the carvers held their people. */
export type CutPose = 'stand' | 'sing' | 'kneel' | 'lie' | 'step' | 'hold' | 'faint';
export interface Letter {
  /** Cells, within the panel. */
  x: number;
  y: number;
  ch: string;
}
const GOLD = mixc(C.gold, C.brass, 0.35);
const WORN: RGB = [0.76, 0.73, 0.72];
/** Traces of the paint they had. */
const COATS = [C.teal, C.plum, C.brass, C.lilac, C.sage, C.rose];
const inBox = (y: number): boolean => y < highAt(9) && y > highAt(33);

/**
 * The gallery's drawings, cut in stone. A drawing asks for people, lines, rings and stairs, and for the odd mark on a
 * cell; the chisel cuts each as a shape standing out of the back of its panel, on the cell it was asked for on.
 */
export class Chisel {
  readonly mesh = new Mesh();
  readonly letters: Letter[] = [];
  private raw = new Map<number, [string, number]>();
  private x = 0;
  private folk = 0;
  constructor() {
    // (Room enough for a panel; it makes more if one wants it.)
    this.mesh.v = new Float32Array(STRIDE * 6000);
    this.mesh.i = new Uint32Array(24000);
  }
  begin(x: number): void {
    this.x = x;
    this.mesh.reset();
    this.letters.length = 0;
    this.raw.clear();
    this.folk = 0;
  }
  private px(cx: number): number {
    return alongAt(this.x + cx + 0.5);
  }
  private py(cy: number): number {
    return highAt(9 + cy + 0.5);
  }
  line(x0: number, y0: number, x1: number, y1: number, tone: number): void {
    const flat = y0 === y1 ? 0.35 : 0;
    const e = x0 === x1 ? 0 : 0.5;
    rib(this.mesh, this.px(x0 - e), this.py(y0 + flat), this.px(x1 + e), this.py(y1 + flat), DEEP, 0.032, 0.07, tone ? GOLD : WORN, tone ? 0.4 : 0);
  }
  ring(cx: number, cy: number, r: number, tone: number, ch?: string): void {
    const n = max(12, round(r * 3.4));
    const c = tone ? GOLD : WORN;
    let ax = this.px(cx + r);
    let ay = this.py(cy);
    for (let k = 1; k <= n; k++) {
      const bx = this.px(cx + cos((k / n) * TAU) * r);
      const by = this.py(cy + sin((k / n) * TAU) * r * 0.5);
      if (inBox(ay) && inBox(by)) {
        if (ch === undefined || ch === '=') rib(this.mesh, ax, ay, bx, by, DEEP, 0.03, 0.065, c, tone ? 0.4 : 0);
        else boss(this.mesh, ax, ay, DEEP, ch === '.' ? 0.022 : 0.034, 0.035, c, tone ? 0.55 : 0, MAT.stone, 5);
      }
      ax = bx;
      ay = by;
    }
  }
  /** A flight of steps, cut solid: each with the stone it stands on. */
  stair(x0: number, y0: number, n: number, run: number, up: number): void {
    for (let k = 0; k < n; k++) {
      const x = x0 + k * run;
      const y = y0 + k * up;
      const top = this.py(y + 0.4);
      const foot = up < 0 ? this.py(min(23.4, y0 + 1)) : this.py(min(23.4, y + 4.5));
      block(this.mesh, this.px(x - 0.5), this.px(x + run - 0.5), min(foot, top - 0.07), top, DEEP, 0.05, mul(WORN, 0.75 + 0.2 * rnd(k, n)), 0.012, 0.05);
      block(this.mesh, this.px(x - 0.6), this.px(x + run - 0.4), top - 0.05, top + 0.012, DEEP, 0.095, mul(WORN, 1.05), 0.014, 0.05);
    }
  }
  /** One of Lethe's people, standing half out of the stone, in the long robe they are all cut in, with no face. */
  person(x: number, y: number, pose: CutPose, tone: number): void {
    const faint = pose === 'faint' || tone > 0;
    const m = this.mesh;
    const first = m.nv;
    const i = this.folk++;
    const K = 0.62;
    const g = new Fig(m, noLights, [this.px(x), this.py(y + 0.45), DEEP + 0.01], K, pose === 'step' || i % 2 === 0 ? 1 : -1, pose === 'step' ? 0.35 : 0.95, 0.05 / K, faint ? 0.85 : 1);
    const coat = COATS[(i * 5 + round(this.x)) % COATS.length];
    const robe = faint ? mul(mixc(C.frost, C.gold, 0.4), 0.5) : mixc(WORN, coat, 0.24);
    const s = { c: robe, mat: faint ? MAT.script : MAT.stone, glow: faint ? 0.6 : 0, rim: 0.4 } as const;
    const skin = { ...s, c: faint ? mul(C.paper, 0.5) : mul(WORN, 1.2) } as const;
    const low = pose === 'kneel';
    if (pose === 'lie') {
      // On their side, asleep, the robe drawn round them.
      g.tube([[-0.5, 0.3, 0], [-0.38, 0.26, 0], [-0.1, 0.17, 0], [0.12, 0.2, 0], [0.38, 0.27, 0], [0.62, 0.1, 0]], [0.05, [0.15, 0.14], [0.13, 0.13], [0.17, 0.15], [0.14, 0.13], [0.09, 0.1]], { ...s, fold: 0.16, folds: 6, seg: 14 });
      g.ball([-0.64, 0.33, 0], [0.13, 0.11, 0.1], { ...skin, seg: 8 });
      // The head on an arm; the feet together.
      g.tube([[-0.4, 0.2, 0.05], [-0.58, 0.07, 0.06], [-0.76, 0.17, 0.05]], [0.055, 0.05, 0.045], { ...s, seg: 7 });
      g.ball([0.74, 0.07, 0], [0.1, 0.05, 0.05], { ...skin, seg: 5 });
    } else {
      const st = pose === 'step' ? 0.17 : 0;
      if (low) g.tube([[0.12, 0, 0], [0.1, 0.16, 0], [-0.02, 0.42, 0], [0, 0.66, 0], [0.03, 0.82, 0], [0.03, 0.88, 0]], [[0.36, 0.22], [0.33, 0.22], [0.2, 0.19], [0.14, 0.17], [0.12, 0.17], [0.05, 0.06]], { ...s, fold: 0.15, folds: 7, seg: 14 });
      else g.tube([[st * 0.3, 0, 0], [st * 0.2, 0.3, 0], [0, 0.78, 0], [0, 1.02, 0], [0.01, 1.3, 0], [0.02, 1.42, 0]], [[0.2 + st, 0.21], [0.17 + st * 0.7, 0.18], [0.13, 0.155], [0.125, 0.145], [0.13, 0.19], [0.05, 0.06]], { ...s, fold: 0.16, folds: 7, seg: 14 });
      if (st) for (const q of [-1, 1]) g.ball([q * 0.26 + 0.05, 0.05, q * 0.08], [0.11, 0.05, 0.05], { ...skin, seg: 5 });
      g.ball([pose === 'sing' ? -0.05 : low ? 0.07 : 0.02, low ? 0.98 : 1.6, 0], [0.105, 0.14, 0.1], { ...skin, seg: 8 });
      const sy = low ? 0.78 : 1.31;
      for (const q of [-1, 1]) {
        const hand: P3 = pose === 'sing' ? [0.16, 1.86, q * 0.34] : pose === 'hold' ? [0.24, 1.16, q * 0.05] : low ? [0.26, 0.64, q * 0.06] : [0.12 + st * q, 0.86, q * 0.2];
        const el: P3 = pose === 'sing' ? [0.12, 1.5, q * 0.33] : [(hand[0] + 0.02) * 0.4 - 0.05, (hand[1] + sy) / 2 - 0.05, q * 0.24];
        g.tube([[0.02, sy, q * 0.16], el, hand], [0.062, 0.058, pose === 'sing' ? 0.085 : 0.05], { ...s, seg: 7 });
        g.ball(hand, 0.045, { ...skin, seg: 4 });
      }
    }
    // Cut flat against the wall, as relief is, but lit as if they were round.
    for (let o = first * STRIDE; o < m.nv * STRIDE; o += STRIDE) m.v[o + 2] = max(DEEP + 0.002, DEEP + 0.03 + (m.v[o + 2] - DEEP) * 0.6);
  }
  /** One mark on one cell. What it is depends on what letter was asked for. */
  mark(x: number, y: number, ch: string, tone: number): void {
    const cy = round(y);
    if (cy >= 0 && cy < 24) this.raw.set(cy * 400 + round(x) + 100, [ch, tone]);
  }
  private has(k: number, ch: string, tone: number): boolean {
    const q = this.raw.get(k);
    return !!q && q[0] === ch && q[1] === tone;
  }
  /** The marks are all in: cut them, running those that touch into one. */
  end(): void {
    const m = this.mesh;
    const done = new Set<number>();
    for (const [k, [ch, tone]] of this.raw) {
      if (done.has(k)) continue;
      const cx = (k % 400) - 100;
      const cy = floor(k / 400);
      const X = this.px(cx);
      const Y = this.py(cy);
      const c = tone ? GOLD : WORN;
      const glow = tone ? 0.45 : 0;
      if (ch === '_' || ch === '-' || ch === '=') {
        // (Found from whichever end it was drawn from: walk back to where it starts.)
        let a = k;
        while (this.has(a - 1, ch, tone)) a--;
        let b = k;
        while (this.has(b + 1, ch, tone)) b++;
        for (let q = a; q <= b; q++) done.add(q);
        const l = this.px((a % 400) - 100 - 0.5);
        const r = this.px((b % 400) - 100 + 0.5);
        for (const e of ch === '=' ? [-0.2, 0.2] : [ch === '_' ? 0.38 : 0]) rib(m, l, this.py(cy + e), r, this.py(cy + e), DEEP, 0.026, 0.066, c, glow);
      } else if (ch === '|') {
        let a = k;
        while (this.has(a - 400, ch, tone)) a -= 400;
        let b = k;
        while (this.has(b + 400, ch, tone)) b += 400;
        for (let q = a; q <= b; q += 400) done.add(q);
        rib(m, X, this.py(floor(a / 400) - 0.5), X, this.py(floor(b / 400) + 0.5), DEEP, 0.024, 0.055, c, glow);
      } else if (ch === '~') {
        // The crest of a wave, curling over.
        rib(m, X - CELL / 2, Y - 0.02, X, Y + 0.03, DEEP, 0.024, 0.055, c, glow);
        rib(m, X, Y + 0.03, X + CELL / 2, Y - 0.02, DEEP, 0.024, 0.055, c, glow);
      } else if (ch === '/' || ch === '\\') {
        const s = ch === '/' ? 1 : -1;
        rib(m, X - CELL * 0.5, Y - s * 0.064, X + CELL * 0.5, Y + s * 0.064, DEEP, 0.024, 0.06, c, glow);
      } else if (ch === '^') {
        rib(m, X - CELL * 0.6, Y - 0.05, X, Y + 0.05, DEEP, 0.026, 0.07, c, glow);
        rib(m, X, Y + 0.05, X + CELL * 0.6, Y - 0.05, DEEP, 0.026, 0.07, c, glow);
      } else if (ch === '<' || ch === '>') {
        const s = ch === '<' ? -1 : 1;
        for (const e of [-1, 1]) rib(m, X + s * 0.05, Y, X - s * 0.04, Y + e * 0.055, DEEP, 0.02, 0.055, c, glow);
      } else if (ch === '(' || ch === ')') {
        const s = ch === '(' ? 1 : -1;
        rib(m, X + s * 0.035, Y + 0.075, X - s * 0.02, Y, DEEP, 0.028, 0.07, c, glow);
        rib(m, X - s * 0.02, Y, X + s * 0.035, Y - 0.075, DEEP, 0.028, 0.07, c, glow);
      } else if (ch === '[' || ch === ']') block(m, X - 0.03, X + 0.03, Y - 0.05, Y + 0.05, DEEP, 0.05, c, 0.01);
      else if (ch === 'o' || ch === 'O') boss(m, X, Y, DEEP, ch === 'o' ? 0.038 : 0.055, ch === 'o' ? 0.06 : 0.085, tone ? GOLD : mul(WORN, 1.1), glow);
      else if (ch === '&') boss(m, X, Y, DEEP, 0.075, 0.07, mixc(WORN, C.sage, 0.5), 0, MAT.leaf, 6);
      else if (ch === '*') boss(m, X, Y, DEEP, 0.036, 0.05, tone ? C.gold : WORN, tone ? 0.8 : 0, MAT.stone, 6);
      else if (ch === '.' || ch === ':' || ch === '\'' || ch === '+') {
        for (const e of ch === ':' ? [-0.03, 0.03] : [ch === '\'' ? 0.03 : 0]) boss(m, X, Y + e, DEEP, 0.017, 0.028, c, tone ? 0.7 : 0, MAT.stone, 5);
      } else this.letters.push({ x: cx, y: cy, ch });
    }
  }
}
