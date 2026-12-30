// The whole river country as a carved table: 64 by 36 cells seen from the south and well above, uprights upright.
// Every cell stands on the page exactly where the printed map puts it (before its own height lifts it), so the page's
// marks and the land agree. Built once for before the Flood and once for after; what moves is a handful of corners.
//
// Lengths here are in cells: x east, y south (toward us), h up. One cell is twelve pixels across and nine deep.

import { atOnce, type Steps } from './shelf';
import { COLS, ROWS } from '../render';
import { Cell, HAMLETS, PLACES, Terrain, WORLD_H, WORLD_W, cellAt, landHeight, riverC, riverHalf } from '../world';
import { Air, CAM, LitGL, MAT, Mesh, PointLight, RGB, VIEW_W } from './gl';
import { C, mixc, mul } from './body';
import { AIR, GROUND } from './place';
import type { Model } from './index';

const { sin, cos, max, min, abs, floor, hypot, sqrt, exp, PI } = Math;

/** The eye: a long way over the page. */
const EYE = 10.5;
const HZ = -668;
/** Where cell 0,0 starts on the page (px). */
const PX = 12;
const PY = 50;

const h2 = (x: number, y: number, z = 0): number => {
  const q = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return q - floor(q);
};
const ease = (a: number, b: number, v: number): number => {
  const k = max(0, min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Rolling noise off a sheet of random points: thousands of looks at it, and none of them dear. */
const SHEET = Float32Array.from({ length: 4096 }, (_, i) => h2(i & 63, i >> 6, 7));
function grain(x: number, y: number, z: number): number {
  const x0 = floor(x);
  const y0 = floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const o = x0 + z * 13 + (y0 + z * 29) * 64;
  const a = SHEET[o & 4095];
  const c = SHEET[(o + 64) & 4095];
  const b = SHEET[(o + 1) & 4095];
  return a + (b - a) * u + (c - a) * v + (a - b - c + SHEET[(o + 65) & 4095]) * u * v;
}

/** How far from the eye row y (cells) is, over the lens: metres to a pixel there. */
const perPx = (y: number): number => EYE / (PY + y * 9 - HZ);

// ---------------------------------------------------------------- the land

/** Grid corners to a cell, and how many cells of land go on past the edge of the map. */
const SUB = 3;
const PAD = 3;
const GW = (WORLD_W + PAD * 2) * SUB + 1;
const GH = (WORLD_H + PAD * 2) * SUB + 1;

/** Colour of the bare ground, and its letters. */
const EARTH: Record<Terrain, [RGB, number]> = {
  street: [mixc(C.slate, C.panel, 0.2), MAT.stone],
  quay: [mixc(C.dust, C.slate, 0.3), MAT.stone],
  canal: [mixc(C.slate, C.dust, 0.3), MAT.stone],
  cathedral: [mixc(C.lilac, C.slate, 0.5), MAT.stone],
  tower: [mixc(C.dust, C.slate, 0.3), MAT.stone],
  river: [mixc(C.sage, C.slate, 0.5), MAT.earth],
  marsh: [mixc(C.sage, C.slate, 0.42), MAT.leaf],
  stilts: [mixc(C.sage, C.slate, 0.5), MAT.leaf],
  moor: [mixc(C.plum, C.rose, 0.35), MAT.leaf],
  stones: [mixc(C.plum, C.dust, 0.35), MAT.leaf],
  kiln: [mixc(C.plum, C.ember, 0.4), MAT.earth],
  saltpan: [mixc(C.bone, C.frost, 0.25), MAT.earth],
  brine: [mixc(C.bone, C.frost, 0.4), MAT.earth],
  orchard: [mixc(C.lilac, C.plum, 0.42), MAT.leaf],
  glasscanal: [mixc(C.teal, C.dust, 0.4), MAT.stone],
  stacks: [mixc(C.brass, C.dust, 0.35), MAT.stone],
  hill: [mixc(C.teal, C.sage, 0.45), MAT.leaf],
  belltower: [mixc(C.teal, C.sage, 0.6), MAT.leaf],
  fields: [mixc(C.sage, C.brass, 0.36), MAT.leaf],
  woods: [mul(mixc(C.teal, C.sage, 0.3), 0.55), MAT.leaf],
  road: [mixc(C.sage, C.brass, 0.36), MAT.leaf],
  hamlet: [mixc(C.sage, C.brass, 0.5), MAT.leaf],
  shore: [mixc(C.brass, C.bone, 0.3), MAT.earth],
  sea: [mixc(C.slate, C.teal, 0.3), MAT.earth],
  shallows: [mixc(C.teal, C.dust, 0.4), MAT.earth],
  island: [mixc(C.sage, C.brass, 0.3), MAT.leaf],
  reef: [mixc(C.lilac, C.frost, 0.4), MAT.earth],
  inksea: [mixc(C.plum, C.ink, 0.6), MAT.earth],
  edge: [C.paper, MAT.paper],
};

/** How far the ground stands over the water, in cells. */
function lift(c: Cell, act: number): number {
  const L = landHeight(c.x + 0.5, c.y + 0.5);
  if (act >= 3) {
    switch (c.terrain) {
      case 'island': return c.landmark === 'tollhouse' ? 0.1 : 0.55 + max(0, L - 0.4) * 2.3;
      case 'edge': return 0.5;
      case 'cathedral': return 0.34;
      default: return -0.7;
    }
  }
  switch (c.terrain) {
    case 'sea': case 'inksea': return -0.8;
    case 'edge': return 0.5;
    case 'shore': return 0.12 + L * 0.8;
    case 'marsh': return 0.1;
    case 'stilts': return 0.02;
    case 'canal': return c.region === 'vell' ? 0.12 : 0.1;
    case 'street': case 'tower': case 'cathedral': case 'quay': return 0.24 + L * 1.1;
    case 'saltpan': return 0.24;
    case 'brine': return 0.12;
    case 'glasscanal': return 0.2 + L * 0.5;
    default: return 0.2 + L * 3.5;
  }
}

interface Land {
  h: Float32Array;
  /** The height at any point, off the grid as it was cut. */
  at: (x: number, y: number) => number;
}
const LANDS = new Map<number, Land>();

/** Cells past the map's edge go on as the last one did. */
const cellOf = (x: number, y: number, act: number): Cell => cellAt(max(0, min(WORLD_W - 1, x)), max(0, min(WORLD_H - 1, y)), act);

const TINT = new Float32Array(GW * GH * 3);
const KIND = new Uint8Array(GW * GH);

const survey = (act: number, tints: boolean): Land => atOnce(surveying(act, tints));
function* surveying(act: number, tints: boolean): Steps<Land> {
  const was = LANDS.get(act);
  if (was && !tints) return was;
  const CW = WORLD_W + PAD * 2 + 2;
  const CH = WORLD_H + PAD * 2 + 2;
  const lifts = new Float32Array(CW * CH);
  const cells: Cell[] = [];
  const earths: Array<[RGB, number]> = [];
  for (let y = 0; y < CH; y++)
    for (let x = 0; x < CW; x++) {
      const c = cellOf(x - PAD - 1, y - PAD - 1, act);
      cells.push(c);
      earths.push(EARTH[c.terrain]);
      lifts[y * CW + x] = lift(c, act);
      if (x === CW - 1 && y % 4 === 3) yield;
    }
  const h = new Float32Array(GW * GH);
  for (let gy = 0; gy < GH; gy++)
    for (let gx = 0; gx < GW; gx++) {
      if (!gx && gy % 4 === 3) yield;
      const x = gx / SUB - PAD;
      const y = gy / SUB - PAD;
      // Borders wander a little, so a cell never shows its corners.
      const wx = x + (grain(x * 1.1, y * 1.1, 31) - 0.5) * 1.1;
      const wy = y + (grain(x * 1.1, y * 1.1, 32) - 0.5) * 1.1;
      const cx = wx + PAD + 0.5;
      const cy = wy + PAD + 0.5;
      const ix = floor(cx);
      const iy = floor(cy);
      let sum = 0;
      let hh = 0;
      let r = 0;
      let g = 0;
      let b = 0;
      let best = 0;
      let kind = 0;
      for (let q = -1; q <= 1; q++)
        for (let p = -1; p <= 1; p++) {
          const X = max(0, min(CW - 1, ix + p));
          const Y = max(0, min(CH - 1, iy + q));
          const dx = X + 0.5 - cx;
          const dy = Y + 0.5 - cy;
          const n1 = 1.45 - sqrt(dx * dx + dy * dy);
          if (n1 <= 0) continue;
          const v = n1 * n1;
          const i = Y * CW + X;
          sum += v;
          hh += lifts[i] * v;
          if (tints) {
            const e = earths[i];
            // Colour keeps closer to its own cell than height does.
            const v2 = v * v;
            r += e[0][0] * v2;
            g += e[0][1] * v2;
            b += e[0][2] * v2;
            if (v > best) {
              best = v;
              kind = i;
            }
          }
        }
      hh /= sum;
      const n = grain(x * 1.7, y * 1.7, 41) * 0.6 + grain(x * 4.1, y * 4.1, 42) * 0.4;
      if (hh > 0.05) hh += (n - 0.5) * min(0.34, hh * 0.45);
      if (act < 3) {
        // The Lethe-Vell, cut as one bed from the city to the sea rather than a cell at a time.
        const d = abs(wy * 0.35 + y * 0.65 - riverC(x)) - riverHalf(max(0, x)) * 1.12;
        const bed = -0.4;
        const bank = ease(-0.12, 0.85, d);
        hh += (bed + (max(hh, d > 0.2 ? 0.07 : hh) - bed) * bank - hh) * ease(60, 56, x);
      }
      const o = gy * GW + gx;
      h[o] = hh;
      if (tints) {
        const c = cells[kind];
        KIND[o] = EARTH[c.terrain][1];
        const l = sqrt(r * r + g * g + b * b) || 1;
        const e = EARTH[c.terrain][0];
        const k = sqrt(e[0] ** 2 + e[1] ** 2 + e[2] ** 2) / l;
        // Mixed by weight, kept as bright as the ground here is.
        let m = 0.72 + 0.5 * n;
        const t = c.terrain;
        if (t === 'fields' || t === 'road' || t === 'hamlet') {
          // Strips, each patch ploughed its own way.
          const px = floor(wx / 2.6);
          const py = floor(wy / 2.1);
          const a = h2(px, py, 3) * PI;
          const row = sin((x * cos(a) + y * sin(a)) * 6.2) > 0;
          m *= (row ? 1.12 : 0.66) * (0.72 + 0.4 * h2(px, py, 5));
          // Barley, pasture, plough.
          const crop = h2(px, py, 8);
          r *= crop > 0.6 ? 1.2 : 0.9;
          b *= crop > 0.6 ? 0.7 : crop < 0.25 ? 1.15 : 0.9;
        } else if (t === 'saltpan' || t === 'brine') m = 0.92 + 0.16 * n;
        else if (t === 'moor') m = 0.55 + 0.9 * n;
        // Wet at the water's edge.
        const wet = ease(0.0, 0.12, hh);
        m *= 0.45 + 0.55 * wet;
        TINT[o * 3] = r * k * m;
        TINT[o * 3 + 1] = g * k * m;
        TINT[o * 3 + 2] = b * k * m;
      }
    }
  const at = (x: number, y: number): number => {
    const fx = max(0, min(GW - 1.001, (x + PAD) * SUB));
    const fy = max(0, min(GH - 1.001, (y + PAD) * SUB));
    const ix = floor(fx);
    const iy = floor(fy);
    const u = fx - ix;
    const v = fy - iy;
    const o = iy * GW + ix;
    return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + GW] * (1 - u) + h[o + GW + 1] * u) * v;
  };
  const land = { h, at };
  LANDS.set(act, land);
  return land;
}

// ---------------------------------------------------------------- where things are on the page

/** Where a cell's middle prints (px), `up` cells over its own ground. */
export function countryAt(x: number, y: number, act: number, up = 0): [number, number] {
  const cx = x + 0.5;
  const cy = y + 0.5;
  return [PX + cx * 12, PY + cy * 9 - (max(0, survey(act >= 3 ? 3 : 1, false).at(cx, cy)) + up) * 12];
}
/** The same, as a cell of the page. */
export function countryCell(x: number, y: number, act: number, up = 0): [number, number] {
  const [px, py] = countryAt(x, y, act, up);
  return [max(0, min(COLS - 1, floor(px / 6))), max(3, min(ROWS - 1, floor(py / 9)))];
}
const PRINTED = new Map<number, Float32Array>();
/** The other way about: the cell of the country that is printed nearest a place on the page (in its cells), if one is. */
export function countryUnder(at: { x: number; y: number }, act: number): [number, number] | null {
  const k = act >= 3 ? 3 : 1;
  let all = PRINTED.get(k);
  if (!all) {
    all = new Float32Array(WORLD_W * WORLD_H * 2);
    for (let i = 0; i < WORLD_W * WORLD_H; i++) all.set(countryAt(i % WORLD_W, floor(i / WORLD_W), k), i * 2);
    PRINTED.set(k, all);
  }
  let best = -1;
  let near = 1;
  for (let i = 0; i < WORLD_W * WORLD_H; i++) {
    const d = ((at.x * 6 - all[i * 2]) / 14) ** 2 + ((at.y * 9 - all[i * 2 + 1]) / 14) ** 2;
    if (d < near) {
      near = d;
      best = i;
    }
  }
  return best < 0 ? null : [best % WORLD_W, floor(best / WORLD_W)];
}

// ---------------------------------------------------------------- the chisel

type V3 = [number, number, number];
/** Small solids, put down in cells and handed on in metres. */
class Bench {
  constructor(readonly m: Mesh, readonly act: number, readonly land: Land, readonly offset = 0) {}
  /** What it is made of, until changed. */
  c: RGB = C.dust;
  mat: number = MAT.stone;
  glow = 0;
  rim = 0.5;
  here = 1;
  px = 3.5;
  put(x: number, h: number, y: number, nx: number, ny: number, nz: number, u: number, w: number, c: RGB = this.c, k = 1): number {
    const mm = perPx(y);
    return this.m.put((PX + this.offset + x * 12 - VIEW_W / 2) * mm, h * 12 * mm, CAM.d - mm * CAM.f, nx, ny, nz, u * 0.145, w * 0.145, c[0] * k, c[1] * k, c[2] * k, this.glow, this.mat, this.px * mm, this.here, this.rim);
  }
  /** A flat face through three or four corners (x, h, y), seen from outside anticlockwise or not: both sides show. */
  face(p: V3[], out: V3, c?: RGB): void {
    const [a, b, d] = [p[0], p[1], p[p.length - 1]];
    const e1: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2: V3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
    const s = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 / l : 1 / l;
    n = [n[0] * s, n[1] * s, n[2] * s];
    const side = abs(n[0]) > 0.75;
    const ix = p.map((q) => this.put(q[0], q[1], q[2], n[0], n[1], n[2], side ? q[2] : q[0], abs(n[1]) > 0.8 ? q[2] : -q[1], c));
    this.m.tri(ix[0], ix[1], ix[2]);
    if (ix.length > 3) this.m.tri(ix[0], ix[2], ix[3]);
  }
  /** A box standing on h: its front and top. (Uprights stand upright and rows are rows from here, so a side is always edge on.) */
  box(x: number, y: number, h: number, w: number, d: number, tall: number, top = true): void {
    const [a, b, f, k, t] = [x - w / 2, x + w / 2, y + d / 2, y - d / 2, h + tall];
    this.face([[a, h, f], [b, h, f], [b, t, f], [a, t, f]], [0, 0, 1]);
    if (top) this.face([[a, t, f], [b, t, f], [b, t, k], [a, t, k]], [0, 1, 0]);
  }
  /** Something round standing up: rings of (height, radius). */
  turned(x: number, y: number, h: number, rings: Array<[number, number]>, n = 6, lean = 0): void {
    const first = this.m.nv;
    for (let i = 0; i < rings.length; i++) {
      const [hh, r] = rings[i];
      const a = rings[max(0, i - 1)];
      const b = rings[min(rings.length - 1, i + 1)];
      const sl = (a[1] - b[1]) / max(0.02, abs(b[0] - a[0]));
      const l = sqrt(1 + sl * sl);
      for (let j = 0; j <= n; j++) {
        const e = (j / n) * PI * 2 + 0.3;
        this.put(x + cos(e) * r + lean * hh, h + hh, y + sin(e) * r, cos(e) / l, sl / l, sin(e) / l, (j / n) * r * 6.3, -hh);
      }
    }
    for (let i = 0; i + 1 < rings.length; i++)
      for (let j = 0; j < n; j++) {
        const a = first + i * (n + 1) + j;
        this.m.tri(a, a + n + 1, a + 1);
        this.m.tri(a + 1, a + n + 1, a + n + 2);
      }
  }
  /** A house: its front, its roof toward us, and a window if someone is home. */
  house(x: number, y: number, h: number, w: number, d: number, tall: number, wall: RGB, roof: RGB, lit: number): void {
    const [a, b, f] = [x - w / 2, x + w / 2, y + d / 2];
    const t = h + tall;
    const r = t + d * 0.62;
    this.mat = MAT.stone;
    this.c = wall;
    this.face([[a, h - 0.1, f], [b, h - 0.1, f], [b, t, f], [a, t, f]], [0, 0, 1]);
    this.mat = MAT.wood;
    const o = 0.05;
    this.face([[a - o, t - 0.04, f + o], [b + o, t - 0.04, f + o], [b + o, r, y], [a - o, r, y]], [0, 0.6, 0.8], roof);
    if (lit > 0) {
      const wx = x + (lit - 0.5) * w * 0.4;
      this.window(wx, f, h + tall * 0.45, 0.13, 0.17);
    }
  }
  window(x: number, y: number, h: number, w: number, tall: number, c: RGB = C.gold, glow = 1.5): void {
    const [m, g, cc] = [this.mat, this.glow, this.c];
    this.mat = MAT.wax;
    this.glow = glow;
    this.c = c;
    this.face([[x - w / 2, h, y + 0.012], [x + w / 2, h, y + 0.012], [x + w / 2, h + tall, y + 0.012], [x - w / 2, h + tall, y + 0.012]], [0, 0, 1]);
    this.mat = m;
    this.glow = g;
    this.c = cc;
  }
  /** A leafy crown: a low round thing, darker under. */
  crown(x: number, y: number, h: number, r: number, tall: number, c: RGB): void {
    this.mat = MAT.leaf;
    this.c = c;
    this.turned(x, y, h, [[0, r * 0.45], [tall * 0.3, r], [tall * 0.72, r * 0.68], [tall, 0.02]], 5);
  }
  /** A splinter of glass, leaning. */
  shard(x: number, y: number, h: number, r: number, tall: number, lean: number, c: RGB, glow = 0): void {
    this.mat = MAT.glass;
    this.c = c;
    this.glow = glow;
    this.turned(x, y, h, [[-0.1, r * 0.6], [tall * 0.5, r], [tall, 0.01]], 4, lean);
    this.glow = 0;
  }
}

// ---------------------------------------------------------------- what stands on it

function* stands(B: Bench, act: number): Steps<void> {
  const H = B.land.at;
  const slateR = mixc(C.plum, C.slate, 0.72);
  for (let y = -1; y <= WORLD_H; y++)
    for (let x = -1; x < WORLD_W; x++) {
      if (x < 0) yield;
      // (One more all round, so the country goes on under the edge of the page.)
      const c = cellOf(x, y, act);
      const r = (i: number): number => h2(x, y, i + 1);
      const mark = c.landmark && c.landmark !== 'shards' && PLACES[c.landmark === 'shoal' ? 'everbell' : c.landmark];
      if (mark && c.x === x && c.y === y) {
        landmark(B, c, act);
        continue;
      }
      const spot = (i: number): [number, number, number] => {
        const px = x + 0.12 + 0.76 * r(i * 2 + 10);
        const py = y + 0.12 + 0.76 * r(i * 2 + 11);
        return [px, py, H(px, py)];
      };
      B.glow = 0;
      B.rim = 0.5;
      B.here = 1;
      if (act >= 3) {
        after(B, c, x, y, r, spot);
        continue;
      }
      // Nothing of the land's stands in the river itself.
      const wet = abs(y + 0.5 - riverC(x + 0.5)) < riverHalf(x) + 0.25;
      switch (c.terrain) {
        case 'street': case 'quay': case 'tower': case 'cathedral': case 'canal': {
          // Two rows of fronts to a cell, a lane between.
          for (let q = 0; q < 2; q++)
            for (let p = 0; p < 2; p++) {
              const i = q * 2 + p;
              if (r(i) < (c.terrain === 'canal' ? 0.5 : 0.1)) continue;
              const hx = x + 0.26 + p * 0.5;
              const hy = y + 0.24 + q * 0.5;
              const g = H(hx, hy);
              if (g < 0.12) continue;
              const roof = mul(mixc(mixc(slateR, C.brass, r(i + 20) ** 4 * 0.8), C.lilac, r(i + 24) ** 2 * 0.5), 0.55 + 0.45 * r(i + 28));
              B.house(hx, hy, g, 0.4 + r(i + 4) * 0.08, 0.3, 0.3 + r(i + 8) * 0.42, mul(mixc(C.slate, C.lilac, 0.25 + r(i + 12) * 0.3), 0.8), roof, r(i + 16) > 0.62 ? r(i + 17) : 0);
            }
          break;
        }
        case 'river':
          if (r(1) > 0.86) boat(B, x + 0.5, riverC(x + 0.5) + (r(2) - 0.5) * 0.7, r(3) - 0.5, r(4) > 0.5);
          break;
        case 'marsh': case 'stilts': {
          if (c.terrain === 'stilts' && r(1) > 0.3) hut(B, x + 0.5, y + 0.45, max(0, H(x + 0.5, y + 0.45)), 0.5, r(2) > 0.35 ? r(3) + 0.01 : 0);
          B.mat = MAT.leaf;
          for (let i = 0; i < 9; i++) {
            const [px, py, g] = spot(i);
            B.c = mul(mixc(C.sage, C.brass, r(i + 40) * 0.8), 0.95);
            const t = 0.26 + r(i + 50) * 0.3;
            const l = (r(i + 60) - 0.5) * 0.2;
            B.face([[px - 0.035, max(-0.02, g), py], [px + 0.035, max(-0.02, g), py], [px + l, max(0, g) + t, py]], [0, 0.4, 1]);
          }
          break;
        }
        case 'moor':
          for (let i = 0; i < 5; i++) {
            const [px, py, g] = spot(i);
            B.crown(px, py, g - 0.05, 0.1 + r(i + 40) * 0.08, 0.13 + r(i + 50) * 0.1, mul(mixc(C.plum, r(i + 30) > 0.5 ? C.rose : C.sage, 0.55), 1.0));
          }
          if (r(3) > 0.86) menhir(B, x + 0.5, y + 0.5, 0.5, r(4));
          break;
        case 'stones':
          for (let i = 0; i < 5; i++) menhir(B, x + 0.5 + cos(i * 1.257 + r(1)) * 0.34, y + 0.5 + sin(i * 1.257 + r(1)) * 0.34, 0.45 + r(i + 5) * 0.3, r(i + 9));
          break;
        case 'kiln':
          kiln(B, x + 0.5, y + 0.5, 0.36, 1.0);
          break;
        case 'saltpan': case 'brine': {
          // Pans, walled low, some of them full; heaps of salt between.
          const g = H(x + 0.5, y + 0.5);
          B.mat = MAT.earth;
          B.c = mul(C.paper, 0.98);
          B.box(x + 0.5, y + 0.96, g - 0.06, 1.0, 0.07, 0.13);
          B.box(x + 0.03, y + 0.5, g - 0.06, 0.07, 0.94, 0.13);
          if (c.terrain === 'brine' || r(1) > 0.66) {
            const lv = max(0.02, g + 0.035);
            B.mat = MAT.glass;
            const teal = mul(mixc(C.teal, C.frost, r(2) * 0.5), c.terrain === 'brine' ? 0.75 : 0.95);
            B.face([[x + 0.1, lv, y + 0.9], [x + 0.95, lv, y + 0.9], [x + 0.95, lv, y + 0.1], [x + 0.1, lv, y + 0.1]], [0, 1, 0], teal);
          } else if (r(3) > 0.35) {
            const n = r(4) > 0.6 ? 2 : 1;
            for (let i = 0; i < n; i++) {
              const [px, py, gg] = spot(i);
              B.mat = MAT.wax;
              B.c = C.paper;
              B.turned(px, py, gg - 0.04, [[0, 0.22], [0.16, 0.13], [0.3 + r(i + 7) * 0.14, 0.01]], 6);
            }
          }
          break;
        }
        case 'orchard':
          for (let i = 0; i < 2; i++) {
            // Planted in rows, each a trunk and a head of panes.
            const px = x + 0.27 + i * 0.5;
            const py = y + 0.5 + (r(i) - 0.5) * 0.25;
            glassTree(B, px, py, H(px, py), 0.62 + r(i + 3) * 0.3, r(i + 5));
          }
          break;
        case 'glasscanal': {
          if (wet) break;
          const g = H(x + 0.5, y + 0.5);
          B.mat = MAT.glass;
          B.face([[x, g + 0.03, y + 0.98], [x + 1, g + 0.03, y + 0.98], [x + 1, g + 0.03, y + 0.66], [x, g + 0.03, y + 0.66]], [0, 1, 0], mul(C.teal, 0.8));
          arcade(B, x + 0.5, y + 0.36, g, 0.92, 0.36, r);
          break;
        }
        case 'stacks': {
          if (wet) break;
          for (let i = 0; i < 2; i++) {
            const px = x + 0.27 + i * 0.48;
            stack(B, px, y + 0.42 + r(i) * 0.2, H(px, y + 0.5), 0.36, 0.95 + r(i + 4) * 0.9, r(i + 6));
          }
          break;
        }
        case 'hill':
          for (let i = 0; i < 3; i++) {
            const [px, py, g] = spot(i);
            if (r(i + 30) > 0.55) B.crown(px, py, g - 0.03, 0.13, 0.26, mul(C.teal, 0.6));
          }
          if (r(5) > 0.8) belfry(B, x + 0.5, y + 0.5, H(x + 0.5, y + 0.5), 0.75);
          break;
        case 'belltower':
          if (r(5) > 0.42) belfry(B, x + 0.5, y + 0.5, H(x + 0.5, y + 0.5), 0.95 + r(6) * 0.45);
          else {
            const g = H(x + 0.4, y + 0.6);
            B.house(x + 0.35, y + 0.6, g, 0.4, 0.3, 0.26, mul(C.bone, 0.6), mul(C.brass, 0.7), r(7) > 0.4 ? r(8) + 0.01 : 0);
          }
          break;
        case 'woods':
          for (let i = 0; i < 7; i++) {
            const [px, py, g] = spot(i);
            B.crown(px, py, g - 0.02, 0.18 + r(i + 40) * 0.09, 0.42 + r(i + 50) * 0.32, mul(mixc(C.teal, C.sage, r(i + 60)), 0.42 + 0.28 * r(i + 70)));
          }
          break;
        case 'fields':
          // A hedge here and there; a rick.
          if (r(1) > 0.8) for (let i = 0; i < 4; i++) B.crown(x + 0.12 + i * 0.25, y + 0.9, H(x + 0.12 + i * 0.25, y + 0.9) - 0.03, 0.1, 0.17, mul(C.teal, 0.55));
          else if (r(1) < 0.08) {
            B.mat = MAT.hair;
            B.c = mul(C.gold, 0.75);
            B.turned(x + 0.5, y + 0.5, H(x + 0.5, y + 0.5) - 0.03, [[0, 0.15], [0.16, 0.17], [0.32, 0.02]], 6);
          }
          break;
        case 'hamlet': {
          for (let i = 0; i < 3; i++) {
            const px = x + 0.24 + (i % 2) * 0.52;
            const py = y + 0.28 + floor(i / 2) * 0.46 + r(i) * 0.1;
            if (r(i + 3) < 0.15) continue;
            B.house(px, py, H(px, py), 0.42, 0.3, 0.24, mul(C.bone, 0.62), mul(mixc(C.brass, C.ember, r(i + 6) * 0.6), 0.75), i === 0 ? 0.5 : r(i + 9) > 0.5 ? r(i + 10) + 0.01 : 0);
          }
          break;
        }
        case 'shore':
          if (r(1) > 0.96) boat(B, x + 0.5, y + 0.5, r(3) - 0.5, false, H(x + 0.5, y + 0.5));
          else if (r(1) < 0.25) {
            B.mat = MAT.leaf;
            for (let i = 0; i < 4; i++) {
              const [px, py, g] = spot(i);
              B.c = mul(mixc(C.sage, C.brass, 0.5), 0.8);
              B.face([[px - 0.05, g, py], [px + 0.05, g, py], [px + 0.04, g + 0.2, py]], [0, 0.4, 1]);
            }
          }
          break;
        case 'sea': swell(B, x, y, r, C.frost, 0.16); break;
        case 'inksea': ink(B, x, y, r); break;
        case 'edge': edge(B, x, y, r); break;
        default:
      }
    }
  roads(B, act);
}

/** After the Flood: the sea, and what is left standing in it. */
function after(B: Bench, c: Cell, x: number, y: number, r: (i: number) => number, spot: (i: number) => [number, number, number]): void {
  const H = B.land.at;
  switch (c.terrain) {
    case 'island':
      for (let i = 0; i < 5; i++) {
        const [px, py, g] = spot(i);
        if (g < 0.1) continue;
        if (c.region === 'saltmere') {
          B.mat = MAT.wax;
          B.c = C.paper;
          B.turned(px, py, g - 0.05, [[0, 0.2], [0.3, 0.01]], 5);
        } else if (r(i + 5) > 0.45) B.crown(px, py, g - 0.03, 0.14, 0.24, mul(mixc(C.teal, C.sage, r(i)), 0.7));
      }
      if (c.region === 'downs' && r(3) > 0.7) menhir(B, x + 0.5, y + 0.5, 0.5, r(4));
      if (c.landmark === 'shards') shardOfBell(B, x + 0.5, y + 0.5, H(x + 0.5, y + 0.5), r);
      break;
    case 'shallows':
      if (c.region === 'vell') {
        // Roofs, to the eaves.
        for (let i = 0; i < 2; i++) {
          if (r(i) < 0.4) continue;
          const px = x + 0.28 + i * 0.45;
          const py = y + 0.3 + r(i + 4) * 0.4;
          B.mat = MAT.wood;
          const c2 = mul(mixc(C.plum, C.slate, r(i + 7)), 0.85);
          const t = 0.05 + r(i + 9) * 0.16;
          B.face([[px - 0.24, -0.05, py + 0.18], [px + 0.24, -0.05, py + 0.18], [px + 0.24, t + 0.05, py], [px - 0.24, t + 0.05, py]], [0, 0.6, 0.8], c2);
          B.face([[px + 0.24, -0.05, py + 0.18], [px + 0.24, -0.05, py - 0.18], [px + 0.24, t + 0.05, py]], [1, 0, 0], mul(C.slate, 0.8));
        }
        shoal(B, x, y, r, mixc(C.teal, C.dust, 0.5), 0.34);
      } else if (c.landmark === 'shards') {
        shoal(B, x, y, r, mixc(C.teal, C.brass, 0.4), 0.4);
        if (r(2) > 0.45) shardOfBell(B, x + 0.5, y + 0.5, -0.05, r);
      } else shoal(B, x, y, r, mixc(C.teal, C.sage, 0.3), 0.42);
      break;
    case 'reef':
      shoal(B, x, y, r, mixc(C.lilac, C.frost, 0.4), 0.45);
      for (let i = 0; i < 4; i++) {
        const [px, py] = spot(i);
        B.shard(px, py, -0.05, 0.06 + r(i + 30) * 0.06, 0.22 + r(i + 40) * 0.55, (r(i + 50) - 0.5) * 0.7, mixc(C.frost, C.lilac, r(i + 60)), 0.12);
      }
      break;
    case 'sea': swell(B, x, y, r, C.frost, 0.2); break;
    case 'inksea': ink(B, x, y, r); break;
    case 'edge': edge(B, x, y, r); break;
    default:
  }
}

/** Letters lying on the water: what is under it, showing through. */
function shoal(B: Bench, x: number, y: number, r: (i: number) => number, c: RGB, here: number): void {
  B.here = here;
  B.mat = MAT.water;
  B.rim = 0;
  const j = (i: number): number => (r(i) - 0.5) * 0.3;
  B.face([[x + j(1), 0.012, y + 1 + j(2)], [x + 1 + j(3), 0.012, y + 1 + j(4)], [x + 1 + j(5), 0.012, y + j(6)], [x + j(7), 0.012, y + j(8)]], [0, 1, 0], mul(c, 1.25));
  B.here = 1;
  B.rim = 0.5;
}
/** A crest or two on open water. */
function swell(B: Bench, x: number, y: number, r: (i: number) => number, c: RGB, k: number): void {
  if (r(1) > k * 2) return;
  B.mat = MAT.water;
  B.rim = 0;
  B.here = 0.7;
  const w = 0.3 + r(2) * 0.35;
  B.face([[x + 0.5 - w, 0.02, y + r(3)], [x + 0.5 + w, 0.02, y + r(3)], [x + 0.5, 0.09, y + r(3) - 0.05]], [0, 0.8, 0.6], mul(c, 0.55));
  B.here = 1;
  B.rim = 0.5;
}
function ink(B: Bench, x: number, y: number, r: (i: number) => number): void {
  B.rim = 0;
  B.mat = MAT.water;
  // Its shore frays into the sea: nothing marks where it starts.
  const w = (px: number, py: number): V3 => [px + (h2(px, py, 61) - 0.5) * 0.7, 0.012, py + (h2(px, py, 62) - 0.5) * 0.7];
  const coast = x <= 60 || y <= 22;
  for (let k = 0; k < (coast ? 1 : 2); k++) {
    B.here = coast ? 0.72 : 0.97;
    B.face([w(x, y + 1), w(x + 1, y + 1), w(x + 1, y), w(x, y)], [0, 1, 0], mul(C.plum, 0.1));
  }
  B.here = 1;
  // A long slow curl of rose in the black.
  B.mat = MAT.script;
  if (r(2) > 0.3) {
    const q = (e: number): number => y + 0.5 + sin(y * 0.9 + e * 1.7) * 0.3;
    const t = 0.09 + 0.09 * r(3);
    B.glow = 0.22;
    B.face([[x, 0.03, q(x) + t], [x + 1, 0.03, q(x + 1) + t], [x + 1, 0.03, q(x + 1)], [x, 0.03, q(x)]], [0, 1, 0], mul(C.rose, 0.35 + r(1) * 0.35));
    B.glow = 0;
  }
  B.rim = 0.5;
}
/** Where the page stops: leaves of it standing on end, and light behind. */
function edge(B: Bench, x: number, y: number, r: (i: number) => number): void {
  const g = B.land.at(x + 0.5, y + 0.5);
  B.mat = MAT.paper;
  for (let i = 0; i < 2; i++) {
    const px = x + 0.25 + i * 0.5;
    const t = 0.35 + r(i) * 0.75 + (x >= 63 ? 0.35 : 0);
    B.glow = 0.05 + 0.14 * r(i + 4);
    B.face([[px - 0.24, g - 0.4, y + 0.6 + r(i + 2) * 0.3], [px + 0.24, g - 0.4, y + 0.6], [px + 0.22, g + t, y + 0.55], [px - 0.24, g + t * (0.8 + 0.3 * r(i + 3)), y + 0.6]], [0, 0, 1], mul(mixc(C.paper, C.lilac, r(i + 7) * 0.4), 0.9));
  }
  B.glow = 0;
}

function boat(B: Bench, x: number, y: number, a: number, sail: boolean, g = 0, big = 1): void {
  B.mat = MAT.wood;
  B.c = mul(C.brass, 0.8);
  const q = a * 0.5;
  B.face([[x - 0.3 * big, g + 0.02 * big, y + 0.08 * big], [x + 0.3 * big, g + 0.02 * big, y + 0.08 * big + q * 0.2], [x + 0.42 * big, g + 0.17 * big, y + q * 0.2], [x - 0.42 * big, g + 0.17 * big, y]], [0, 0.2, 1]);
  B.face([[x - 0.42 * big, g + 0.15 * big, y], [x + 0.42 * big, g + 0.15 * big, y + q * 0.2], [x + 0.2 * big, g + 0.13 * big, y - 0.1 * big], [x - 0.2 * big, g + 0.13 * big, y - 0.1 * big]], [0, 1, 0], mul(C.brass, 0.4));
  if (!sail) return;
  B.mat = MAT.cloth;
  B.face([[x - 0.02 * big, g + 0.17 * big, y], [x + 0.3 * big, g + 0.24 * big, y + 0.03 * big], [x - 0.02 * big, g + 0.85 * big, y - 0.02 * big]], [0.2, 0.2, 1], mul(C.bone, 0.85));
  B.face([[x - 0.07 * big, g + 0.17 * big, y], [x - 0.25 * big, g + 0.24 * big, y + 0.03 * big], [x - 0.05 * big, g + 0.72 * big, y - 0.02 * big]], [-0.2, 0.2, 1], mul(C.bone, 0.7));
}
function hut(B: Bench, x: number, y: number, g: number, w: number, lit: number): void {
  const f = g + 0.36;
  B.mat = MAT.wood;
  B.c = mul(C.brass, 0.5);
  for (const s of [-1, 0, 1]) B.face([[x + s * w * 0.42 - 0.025, g - 0.2, y + 0.16], [x + s * w * 0.42 + 0.025, g - 0.2, y + 0.16], [x + s * w * 0.42 + 0.025, f, y + 0.16], [x + s * w * 0.42 - 0.025, f, y + 0.16]], [0, 0, 1]);
  B.c = mul(C.brass, 0.75);
  B.box(x, y + 0.03, f - 0.04, w + 0.2, 0.42, 0.05);
  B.house(x, y, f + 0.1, w * 0.8, 0.28, 0.16, mul(C.brass, 0.62), mul(mixc(C.gold, C.brass, 0.6), 0.85), lit);
}
function menhir(B: Bench, x: number, y: number, tall: number, q: number): void {
  const g = B.land.at(x, y) - 0.05;
  B.mat = MAT.stone;
  B.c = mul(mixc(C.dust, C.lilac, 0.4 + q * 0.4), 0.95);
  B.turned(x, y, g, [[0, 0.1], [tall * 0.55, 0.095], [tall * 0.93, 0.055], [tall, 0.01]], 5, (q - 0.5) * 0.3);
}
function kiln(B: Bench, x: number, y: number, r: number, tall: number): void {
  const g = B.land.at(x, y) - 0.08;
  B.mat = MAT.stone;
  B.c = mul(mixc(C.ember, C.brass, 0.55), 0.7);
  B.turned(x, y, g, [[0, r], [tall * 0.3, r * 1.02], [tall * 0.6, r * 0.62], [tall * 0.85, r * 0.36], [tall, r * 0.42]], 9);
  B.window(x, y + r * 0.96, g + 0.1, r * 0.62, tall * 0.24, C.ember, 2.2);
  B.window(x, y + r * 0.42, g + tall * 0.99, r * 0.5, 0.05, C.gold, 1.8);
}
function glassTree(B: Bench, x: number, y: number, g: number, s: number, q: number): void {
  B.mat = MAT.glass;
  B.c = mul(C.lilac, 0.8);
  B.face([[x - 0.03, g - 0.05, y], [x + 0.03, g - 0.05, y], [x + 0.02, g + s * 0.5, y], [x - 0.02, g + s * 0.5, y]], [0, 0, 1]);
  for (let i = 0; i < 3; i++) B.shard(x + (i - 1) * 0.1, y + (i % 2) * 0.07, g + s * 0.42, 0.085 * s + 0.03, s * (0.75 - abs(i - 1) * 0.16), (i - 1) * 0.42 + (q - 0.5) * 0.2, mixc(mixc(C.frost, C.lilac, q), C.paper, 0.2 * i), 0.1);
}
function arcade(B: Bench, x: number, y: number, g: number, w: number, tall: number, r: (i: number) => number): void {
  B.mat = MAT.stone;
  B.c = mul(mixc(C.teal, C.bone, 0.5), 0.66);
  B.box(x, y, g - 0.05, w, 0.34, tall + 0.05, false);
  B.mat = MAT.glass;
  const t = g + tall;
  const hue = mul(mixc(C.frost, C.teal, 0.35), 0.9);
  B.face([[x - w / 2, t, y + 0.18], [x + w / 2, t, y + 0.18], [x + w / 2, t + 0.22, y], [x - w / 2, t + 0.22, y]], [0, 0.6, 0.8], hue);
  B.face([[x - w / 2, t, y - 0.18], [x + w / 2, t, y - 0.18], [x + w / 2, t + 0.22, y], [x - w / 2, t + 0.22, y]], [0, 0.6, -0.8], hue);
  for (let i = 0; i < 4; i++) if (r(i + 30) > 0.4) B.window(x - w / 2 + (i + 0.5) * (w / 4), y + 0.17, g + 0.08, 0.1, 0.19, C.gold, 1.1);
}
/** A tower of shelves: brass, its floors lit in lines. */
function stack(B: Bench, x: number, y: number, g: number, w: number, tall: number, q: number): void {
  B.mat = MAT.wood;
  B.c = mul(mixc(C.brass, C.gold, q * 0.3), 0.78);
  B.box(x, y, g - 0.08, w, w * 0.9, tall);
  B.mat = MAT.metal;
  B.c = mul(C.gold, 0.85);
  B.box(x, y, g - 0.08 + tall, w + 0.08, w * 0.9 + 0.08, 0.06);
  for (let k = 0; k < floor(tall / 0.27); k++) if (h2(k, q * 99, 4) > 0.22) B.window(x, y + w * 0.45, g + 0.12 + k * 0.27, w * 0.72, 0.07, C.gold, 1.0);
}
function belfry(B: Bench, x: number, y: number, g: number, tall: number): void {
  B.mat = MAT.stone;
  B.c = mul(C.bone, 0.62);
  const w = 0.3;
  B.box(x, y, g - 0.08, w, w, tall * 0.55);
  const t = g - 0.08 + tall * 0.55;
  for (const s of [-1, 1]) B.box(x + s * w * 0.41, y, t, w * 0.18, w, tall * 0.28, false);
  // The bell, hung in the open.
  B.mat = MAT.metal;
  B.c = C.gold;
  B.glow = 0.25;
  B.turned(x, y + 0.02, t + 0.02, [[0, 0.1], [0.08, 0.075], [0.17, 0.03]], 6);
  B.glow = 0;
  B.mat = MAT.wood;
  const top = t + tall * 0.28;
  B.c = mul(mixc(C.brass, C.teal, 0.25), 0.8);
  B.turned(x, y, top, [[0, w * 0.82], [tall * 0.34, 0.01]], 4);
}
function shardOfBell(B: Bench, x: number, y: number, g: number, r: (i: number) => number): void {
  B.mat = MAT.metal;
  B.c = mul(mixc(C.gold, C.brass, r(7)), 0.9);
  const a = r(8) * 2;
  const t = 0.5 + r(9) * 0.6;
  // A curved piece of the wall of it, stuck in at a lean.
  const l = (r(10) - 0.5) * 0.7;
  const p = (e: number, h: number): V3 => [x + cos(e) * 0.34 + l * h, g - 0.1 + h * (1 - 0.35 * abs(e - PI / 2) * a * 0.3), y + sin(e) * 0.16];
  for (let i = 0; i < 4; i++) {
    const e = PI * (0.1 + i * 0.2);
    const e2 = PI * (0.1 + (i + 1) * 0.2);
    B.face([p(e, 0), p(e2, 0), p(e2, t * (0.6 + 0.6 * h2(i + 1, a))), p(e, t * (0.6 + 0.6 * h2(i, a)))], [cos((e + e2) / 2), 0.1, sin((e + e2) / 2)]);
  }
}

/** The roads, as world.ts lays them: along the north bank, and up and down off it. */
const bankRoad = (x: number): V3 => [x, 0, riverC(x) - 3.6];
const WAYS: V3[][] = [
  Array.from({ length: 34 }, (_, i) => bankRoad(13 + i * 1.33)),
  [bankRoad(22.5), [22.5, 0, 13], [22.5, 0, 11], [22.5, 0, 8.5], [21, 0, 5]],
  [bankRoad(25), [25.2, 0, 17], [25.5, 0, 21], [26.5, 0, 26]],
  [bankRoad(45), [46.5, 0, 13], [46.5, 0, 9.5]],
  [bankRoad(33), [32.7, 0, 11.5], [32.5, 0, 9]],
];
/** Worn pale, lying on whatever they cross. */
function roads(B: Bench, act: number): void {
  if (act >= 3) return;
  B.mat = MAT.earth;
  B.rim = 0;
  B.c = mul(mixc(C.brass, C.bone, 0.5), 1.05);
  const H = B.land.at;
  for (const way of WAYS) {
    let was: [V3, V3] | null = null;
    for (let i = 0; i + 1 < way.length; i++) {
      const [ax, , ay] = way[i];
      const [bx, , by] = way[i + 1];
      const l = hypot(bx - ax, by - ay);
      const n = max(1, floor(l * 3));
      const nx = -(by - ay) / l;
      const ny = (bx - ax) / l;
      for (let k = i ? 1 : 0; k <= n; k++) {
        const px = ax + ((bx - ax) * k) / n;
        const py = ay + ((by - ay) * k) / n;
        const wob = (grain(px * 0.9, py * 0.9, 55) - 0.5) * 0.9;
        const w = 0.12;
        const side = (e: number): V3 => {
          const qx = px + nx * (wob + e);
          const qy = py + ny * (wob + e);
          return [qx, max(0, H(qx, qy)) + 0.07, qy];
        };
        const now: [V3, V3] = [side(-w), side(w)];
        // Over the river it is a ferry's road: nothing to see.
        if (was && H(px, py) > 0.02) B.face([was[0], was[1], now[1], now[0]], [0, 1, 0]);
        was = now;
      }
    }
  }
  B.rim = 0.5;
}

// ---------------------------------------------------------------- the story's places

function landmark(B: Bench, c: Cell, act: number): void {
  const x = c.x + 0.5;
  const y = c.y + 0.5;
  const g = max(act >= 3 ? 0 : -0.05, B.land.at(x, y));
  const r = (i: number): number => h2(c.x, c.y, i + 1);
  const id = c.landmark!;
  const low = act >= 3 ? 0.55 : 0;
  B.glow = 0;
  B.here = 1;
  B.rim = 0.7;
  const towers = (s: number, wall: RGB, down: number): void => {
    // A great church: a nave, two spires, a rose window.
    B.mat = MAT.stone;
    B.c = wall;
    B.box(x, y - 0.1, g - 0.1 - down, 0.9 * s, 0.7 * s, 0.75 * s);
    B.mat = MAT.wood;
    const t = g - 0.1 - down + 0.75 * s;
    B.face([[x - 0.48 * s, t, y - 0.1 + 0.38 * s], [x + 0.48 * s, t, y - 0.1 + 0.38 * s], [x + 0.48 * s, t + 0.42 * s, y - 0.1], [x - 0.48 * s, t + 0.42 * s, y - 0.1]], [0, 0.6, 0.8], mul(C.plum, 0.8));
    for (const e of [-1, 1]) {
      B.mat = MAT.stone;
      B.c = mul(wall, 1.12);
      B.box(x + e * 0.55 * s, y + 0.2 * s, g - 0.1 - down, 0.32 * s, 0.32 * s, 1.35 * s, false);
      B.mat = MAT.wood;
      B.c = mul(C.lilac, 0.75);
      B.turned(x + e * 0.55 * s, y + 0.2 * s, g - 0.1 - down + 1.35 * s, [[0, 0.25 * s], [0.7 * s, 0.01]], 4);
      B.window(x + e * 0.55 * s, y + 0.36 * s, g - down + 0.85 * s, 0.09, 0.22, C.gold, 1.4);
    }
    B.window(x, y - 0.1 + 0.36 * s, g - down + 0.32 * s, 0.32 * s, 0.32 * s, C.lilac, 1.7);
  };
  switch (id) {
    case 'court': towers(1.25, mul(mixc(C.slate, C.lilac, 0.5), 0.8), low); break;
    case 'choir': towers(1.4, mul(mixc(C.teal, C.lilac, 0.5), 0.75), 0.5); break;
    case 'clock': {
      const t = 2.1 - low;
      B.mat = MAT.stone;
      B.c = mul(mixc(C.dust, C.bone, 0.35), 0.85);
      B.box(x, y, g - 0.1, 0.5, 0.45, t);
      B.box(x, y, g - 0.1 + t, 0.6, 0.55, 0.08);
      B.mat = MAT.wood;
      B.c = mul(C.plum, 0.9);
      B.turned(x, y, g - 0.02 + t, [[0, 0.42], [0.75, 0.01]], 4);
      B.window(x, y + 0.23, g + t - 0.62, 0.36, 0.38, C.gold, 1.7);
      break;
    }
    case 'hall': case 'row': case 'market': case 'steps': case 'bridge': {
      if (act >= 3) {
        B.mat = MAT.wood;
        B.face([[x - 0.45, -0.05, y + 0.3], [x + 0.45, -0.05, y + 0.3], [x + 0.4, 0.3, y], [x - 0.4, 0.3, y]], [0, 0.6, 0.8], mul(C.plum, 0.9));
        break;
      }
      if (id === 'bridge') {
        B.mat = MAT.stone;
        const ry = riverC(x);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * PI;
          const b = ((i + 1) / 6) * PI;
          const q = (e: number): [number, number] => [ry - 1.5 * cos(e), 0.18 + 0.42 * sin(e)];
          const [y0, h0] = q(a);
          const [y1, h1] = q(b);
          B.face([[x - 0.18, h0, y0], [x + 0.18, h0, y0], [x + 0.18, h1, y1], [x - 0.18, h1, y1]], [0, 1, 0], C.dust);
          B.face([[x - 0.18, h0 - 0.18, y0], [x - 0.18, h0, y0], [x - 0.18, h1, y1], [x - 0.18, h1 - 0.18, y1]], [-1, 0, 0], mul(C.dust, 0.8));
        }
        pin(B, x, riverC(x), 0.62, 0.45);
        break;
      }
      if (id === 'steps') {
        B.mat = MAT.stone;
        B.c = mul(C.dust, 1.05);
        for (let i = 0; i < 4; i++) B.box(x, y - 0.32 + i * 0.2, -0.1, 1.0, 0.2, 0.52 - i * 0.12);
        pin(B, x - 0.35, y - 0.3, 0.42, 0.8);
        break;
      }
      const roof = id === 'market' ? mul(C.teal, 0.9) : id === 'hall' ? mul(C.brass, 0.95) : mul(C.plum, 1.1);
      B.house(x, y, g, 0.95, 0.55, id === 'row' ? 0.62 : 0.5, mul(mixc(C.slate, C.bone, 0.35), 0.85), roof, 0);
      for (let i = 0; i < 3; i++) B.window(x - 0.3 + i * 0.3, y + 0.275, g + 0.14, 0.13, 0.24, C.gold, 1.6);
      if (id === 'market') for (const e of [-0.32, 0, 0.32]) {
        // Oil vats, with their lids.
        B.mat = MAT.metal;
        B.c = C.brass;
        B.turned(x + e, y + 0.5, g - 0.05, [[0, 0.13], [0.24, 0.13], [0.3, 0.02]], 7);
      } else pin(B, x + 0.4, y + 0.35, g, 0.75);
      break;
    }
    case 'tollhouse': hut(B, x, y, max(0, g), 0.85, 0.5); pin(B, x + 0.5, y + 0.2, max(0, g), 0.9); break;
    case 'reedways':
      if (act >= 3) break;
      hut(B, x - 0.2, y, max(0, g), 0.6, 0.6);
      boat(B, x + 0.55, y + 0.55, 0.2, true, 0);
      break;
    case 'greatkiln': kiln(B, x, y, 0.62, 1.9); break;
    case 'kilnhold':
      kiln(B, x + 0.2, y, 0.3, 0.8);
      for (let i = 0; i < 3; i++) menhir(B, x - 0.4 + i * 0.12, y + 0.35 - i * 0.3, 0.6, r(i));
      break;
    case 'watchtower':
      if (act >= 3 && c.terrain !== 'island') break;
      B.mat = MAT.stone;
      B.c = mul(C.dust, 0.95);
      B.turned(x, y, g - 0.1, [[0, 0.24], [0.9, 0.18], [1.2, 0.17], [1.24, 0.25], [1.42, 0.25]], 8);
      B.window(x, y + 0.2, g + 1.12, 0.2, 0.17, C.ember, 2);
      break;
    case 'cinder':
      if (act >= 3 && c.terrain !== 'island') break;
      B.mat = MAT.cloth;
      for (const e of [-0.28, 0.3]) {
        B.c = mul(e < 0 ? C.brass : C.rose, 0.8);
        B.turned(x + e, y - 0.05, g - 0.03, [[0, 0.24], [0.42, 0.02]], 4);
      }
      B.window(x, y + 0.3, g, 0.14, 0.18, C.ember, 2.4);
      break;
    case 'parish': case 'ring': {
      if (act >= 3 && c.terrain !== 'island') { swell(B, c.x, c.y, r, C.frost, 0.5); break; }
      const n = id === 'ring' ? 8 : 6;
      for (let i = 0; i < n; i++) {
        const e = (i / n) * PI * 2;
        menhir(B, x + cos(e) * 0.55, y + sin(e) * 0.5, id === 'ring' ? 0.75 : 0.5, 0.5);
      }
      if (id === 'parish') B.house(x, y, g, 0.4, 0.28, 0.3, mul(C.bone, 0.8), mul(C.dust, 0.9), 0);
      else pin(B, x, y, g, 0.3);
      break;
    }
    case 'brinehouses':
      for (let i = 0; i < 3; i++) B.house(x - 0.45 + i * 0.45, y + (i % 2) * 0.2, g, 0.36, 0.3, 0.42, mul(C.bone, 0.85), mul(C.teal, 0.85), i === 1 ? 0.5 : 0);
      break;
    case 'saltmere':
      B.mat = MAT.wax;
      B.c = C.paper;
      B.turned(x, y, g - 0.05, [[0, 0.6], [0.5, 0.36], [1.05, 0.02]], 9);
      B.house(x + 0.7, y + 0.3, B.land.at(x + 0.7, y + 0.3), 0.4, 0.3, 0.3, mul(C.bone, 0.8), mul(C.brass, 0.8), 0.6);
      break;
    case 'motherpane':
      // One sheet of glass, taller than anything grown.
      B.glow = 0.12;
      B.mat = MAT.glass;
      B.face([[x - 0.42, g - 0.1, y + 0.1], [x + 0.42, g - 0.1, y], [x + 0.36, g + 1.7, y - 0.05], [x - 0.1, g + 2.1, y]], [0, 0.1, 1], mul(C.frost, 0.7));
      B.face([[x + 0.42, g - 0.1, y], [x + 0.5, g - 0.1, y - 0.2], [x + 0.4, g + 1.6, y - 0.2], [x + 0.36, g + 1.7, y - 0.05]], [1, 0, 0], C.lilac);
      B.glow = 0;
      for (const e of [-1, 1]) B.shard(x + e * 0.55, y + 0.2, g, 0.1, 0.8, e * 0.25, C.lilac, 0.15);
      break;
    case 'orchard':
      for (let i = 0; i < 3; i++) glassTree(B, x - 0.4 + i * 0.4, y + (i % 2) * 0.2, g, 1.15, r(i));
      break;
    case 'quire': case 'stacks': case 'lanternroom': {
      const down = act >= 3 ? 1.0 : 0;
      if (id === 'quire' && !down) {
        arcade(B, x, y - 0.1, g, 1.05, 0.62, () => 1);
        stack(B, x, y - 0.35, g, 0.36, 1.5, 0.5);
        break;
      }
      const tall = id === 'stacks' ? 2.3 : 1.75;
      stack(B, x - 0.28, y, g - down, 0.42, tall, 0.3);
      stack(B, x + 0.24, y + 0.12, g - down, 0.46, tall * 0.78, 0.7);
      if (id === 'lanternroom') {
        B.mat = MAT.wax;
        B.c = C.gold;
        B.glow = 2.2;
        B.turned(x - 0.28, y, g - down + tall, [[0, 0.17], [0.2, 0.2], [0.36, 0.03]], 8);
        B.glow = 0;
      }
      break;
    }
    case 'bellwold': case 'everbell': case 'shoal': {
      if (id === 'shoal' || act >= 3) {
        if (id === 'bellwold' && c.terrain !== 'island') { shoal(B, c.x, c.y, r, mixc(C.teal, C.brass, 0.4), 0.4); break; }
        for (let i = 0; i < 3; i++) shardOfBell(B, x - 0.6 + i * 0.6, y + (i % 2) * 0.4 - 0.1, B.land.at(x - 0.6 + i * 0.6, y), (k) => h2(k, i, 9));
        break;
      }
      if (id === 'bellwold') {
        belfry(B, x, y, g, 1.7);
        belfry(B, x - 0.55, y + 0.25, B.land.at(x - 0.55, y + 0.25), 1.0);
        break;
      }
      // The Ever-Bell in its frame.
      B.mat = MAT.wood;
      B.c = mul(C.brass, 0.6);
      for (const e of [-1, 1]) B.face([[x + e * 0.8 - 0.07, g - 0.2, y], [x + e * 0.8 + 0.07, g - 0.2, y], [x + e * 0.5 + 0.06, g + 1.75, y], [x + e * 0.5 - 0.06, g + 1.75, y]], [0, 0, 1]);
      B.box(x, y, g + 1.7, 1.35, 0.2, 0.14);
      B.mat = MAT.metal;
      B.c = C.gold;
      B.glow = 0.12;
      B.turned(x, y, g + 0.38, [[0, 0.6], [0.1, 0.54], [0.45, 0.4], [0.9, 0.34], [1.15, 0.26], [1.3, 0.05]], 14);
      B.glow = 0;
      break;
    }
    case 'still':
      // Whitewashed, by the sea; a lamp on the wall.
      B.house(x - 0.15, y, g, 0.55, 0.36, 0.3, C.paper, mul(C.teal, 0.8), 0.4);
      B.crown(x + 0.45, y - 0.05, g, 0.22, 0.5, mul(C.sage, 0.8));
      pin(B, x + 0.35, y + 0.3, g, 0.5);
      break;
    case 'inksea':
      ink(B, c.x, c.y, r);
      boat(B, x, y, 0, true, 0);
      break;
    case 'edge': edge(B, c.x, c.y, r); pin(B, x, y + 0.5, g, 1.1); break;
    default: pin(B, x, y, g, 0.8);
  }
  B.rim = 0.5;
}
/** A lamp on a post: here is a place. */
function pin(B: Bench, x: number, y: number, g: number, tall: number): void {
  B.mat = MAT.metal;
  B.glow = 0;
  B.face([[x - 0.028, g - 0.05, y], [x + 0.028, g - 0.05, y], [x + 0.028, g + tall, y], [x - 0.028, g + tall, y]], [0, 0, 1], mul(C.brass, 0.8));
  B.mat = MAT.wax;
  B.c = C.gold;
  B.glow = 2.2;
  B.turned(x, y, g + tall, [[-0.02, 0.04], [0.08, 0.09], [0.18, 0.01]], 6);
  B.glow = 0;
}

/** Where the water meets the land: a pale line, broken like foam. */
function strand(B: Bench, h: Float32Array): void {
  B.mat = MAT.water;
  B.rim = 0;
  B.here = 0.85;
  const L = 0.015;
  for (let gy = 0; gy + 1 < GH; gy++)
    for (let gx = 0; gx + 1 < GW; gx++) {
      const o = gy * GW + gx;
      const q = [h[o], h[o + 1], h[o + GW + 1], h[o + GW]];
      const wet = (q[0] < L ? 1 : 0) + (q[1] < L ? 1 : 0) + (q[2] < L ? 1 : 0) + (q[3] < L ? 1 : 0);
      if (!wet || wet === 4) continue;
      const P: Array<[number, number]> = [[gx, gy], [gx + 1, gy], [gx + 1, gy + 1], [gx, gy + 1]];
      const hit: Array<[number, number]> = [];
      let mx = 0;
      let my = 0;
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) & 3;
        if (q[k] < L) {
          mx += P[k][0] / wet;
          my += P[k][1] / wet;
        }
        if (q[k] < L === q[n] < L) continue;
        const u = (L - q[k]) / (q[n] - q[k]);
        hit.push([P[k][0] + (P[n][0] - P[k][0]) * u, P[k][1] + (P[n][1] - P[k][1]) * u]);
      }
      if (hit.length < 2) continue;
      const [a, b] = hit;
      // Drawn on the water's side of the line.
      let nx = -(b[1] - a[1]);
      let ny = b[0] - a[0];
      const l = hypot(nx, ny);
      if (l < 0.05) continue;
      const s = (mx - a[0]) * nx + (my - a[1]) * ny < 0 ? -1 / l : 1 / l;
      const w = 0.42 + 0.3 * h2(gx, gy, 9);
      nx *= s * w;
      ny *= s * w;
      const v = (x: number, y: number): V3 => [x / SUB - PAD, 0.02, y / SUB - PAD];
      B.glow = 0.06;
      B.face([v(a[0], a[1]), v(b[0], b[1]), v(b[0] + nx, b[1] + ny), v(a[0] + nx, a[1] + ny)], [0, 1, 0], mul(C.frost, 0.4 + 0.25 * h2(gx >> 1, gy >> 1, 10)));
    }
  B.glow = 0;
  B.here = 1;
  B.rim = 0.5;
}
/** The Lethe-Vell's own colour, lying in the water from the city to the sea: a road of pale letters going one way. */
function river(B: Bench): void {
  B.mat = MAT.water;
  B.rim = 0;
  const X = 60;
  B.glow = 0.1;
  for (const [a, b, here, k] of [[-0.97, 0.97, 0.66, 0.5], [-0.42, 0.06, 0.6, 1.0]]) {
    let was: [V3, V3] | null = null;
    for (let i = 0; i <= (X + PAD) * 2; i++) {
      const x = i / 2 - PAD;
      const y = riverC(x);
      const w = riverHalf(max(0, x)) * 1.08;
      B.here = here * ease(60, 54, x);
      const now: [V3, V3] = [[x, 0.014, y + a * w], [x, 0.014, y + b * w]];
      if (was) B.face([was[0], was[1], now[1], now[0]], [0, 1, 0], mul(mixc(C.frost, C.slate, 0.35), k));
      was = now;
    }
  }
  B.glow = 0;
  B.here = 1;
  B.rim = 0.5;
}

// ---------------------------------------------------------------- the table

export const COUNTRY_CORNERS = { land: 0, all: 0, ms: 0, survey: 0 };
function* build(act: number, offset: number): Steps<{ mesh: Mesh; lamps: Array<PointLight & { seed: number }> }> {
  const t0 = performance.now();
  const mesh = new Mesh();
  // (As much as each takes, and a little over: outgrown, an array doubles, and it is kept.)
  mesh.v = new Float32Array(16 * (act >= 3 ? 48000 : 160000));
  mesh.i = new Uint32Array(act >= 3 ? 160000 : 580000);
  const land = yield* surveying(act, true);
  const t1 = performance.now();
  const { h } = land;
  const ix = new Int32Array(GW * GH).fill(-1);
  const corner = (gx: number, gy: number): number => {
    const o = gy * GW + gx;
    if (ix[o] >= 0) return ix[o];
    const x = gx / SUB - PAD;
    const y = gy / SUB - PAD;
    const dx = (h[gy * GW + min(GW - 1, gx + 1)] - h[gy * GW + max(0, gx - 1)]) * SUB * 0.5;
    const dy = (h[min(GH - 1, gy + 1) * GW + gx] - h[max(0, gy - 1) * GW + gx]) * SUB * 0.5;
    const l = sqrt(dx * dx + 1 + dy * dy);
    const mm = perPx(y);
    ix[o] = mesh.put((PX + offset + x * 12 - VIEW_W / 2) * mm, h[o] * 12 * mm, CAM.d - mm * CAM.f, -dx / l, 1 / l, -dy / l, x * 0.145, y * 0.115, TINT[o * 3], TINT[o * 3 + 1], TINT[o * 3 + 2], KIND[o] === MAT.paper ? 0.12 : 0, KIND[o], 3.9 * mm, 1, 0.25);
    return ix[o];
  };
  for (let gy = 0; gy + 1 < GH; gy++)
    for (let gx = 0; gx + 1 < GW; gx++) {
      if (!gx && gy % 24 === 23) yield;
      const o = gy * GW + gx;
      // Under the water nobody sees it.
      if (h[o] < -0.05 && h[o + 1] < -0.05 && h[o + GW] < -0.05 && h[o + GW + 1] < -0.05) continue;
      const a = corner(gx, gy);
      const b = corner(gx + 1, gy);
      const c = corner(gx, gy + 1);
      const d = corner(gx + 1, gy + 1);
      mesh.tri(a, c, b);
      mesh.tri(b, c, d);
    }
  COUNTRY_CORNERS.land = mesh.nv;
  const B = new Bench(mesh, act, land, offset);
  strand(B, h);
  yield;
  if (act < 3) river(B);
  yield* stands(B, act);
  COUNTRY_CORNERS.all = mesh.nv;
  const lamps: Array<PointLight & { seed: number }> = [];
  const lamp = (id: string, up: number, r: number, c: RGB): void => {
    const p = PLACES[id];
    const mm = perPx(p.y + 0.5);
    lamps.push({ p: [(PX + offset + (p.x + 0.5) * 12 - VIEW_W / 2) * mm, (max(0, land.at(p.x + 0.5, p.y + 0.5)) + up) * 12 * mm, CAM.d - mm * CAM.f + 0.1], r, c, seed: h2(p.x, p.y) * 9 });
  };
  const gold: RGB = [2.6, 1.5, 0.6];
  if (act < 3) {
    lamp('market', 1, 0.42, gold);
    lamp('court', 1.6, 0.5, [1.2, 1.1, 2.2]);
    lamp('row', 1, 0.4, gold);
    lamp('greatkiln', 0.5, 0.55, [2.6, 0.9, 0.3]);
    lamp('everbell', 0.6, 0.5, mul(gold, 0.8));
    lamp('stacks', 1.6, 0.6, gold);
    lamp('motherpane', 0.6, 0.45, [0.7, 1.0, 1.5]);
  } else {
    lamp('greatkiln', 0.5, 0.55, [2.6, 0.9, 0.3]);
    lamp('everbell', 1.0, 0.6, gold);
    lamp('still', 1.0, 0.45, gold);
    lamp('motherpane', 1.4, 0.6, [1.1, 1.5, 2.2]);
  }
  lamp('edge', 1, 0.7, [0.5, 0.5, 0.8]);
  COUNTRY_CORNERS.survey = t1 - t0;
  COUNTRY_CORNERS.ms = performance.now() - t0;
  return { mesh, lamps };
}

/** The light a map is read by: clear enough to tell every country by its colour. */
const READING: Air = { sunDir: [-0.52, 0.66, 0.54], sun: [1.75, 1.72, 1.8], amb: [0.2, 0.23, 0.36], fog: [0.1, 0.145, 0.27], fogK: 0, matteK: 0, tint: [1, 1, 1.02] };
/** On the road it is whatever time it is, a little lifted: a map has to be read at midnight too. */
function byHour(light: string): Air {
  const a = AIR[light] ?? AIR.night;
  const k = { night: [1.15, 1.75], dusk: [0.95, 1.6], dawn: [1.0, 1.4], day: [0.95, 0.95] }[light] ?? [1, 1];
  return { ...a, sunDir: light === 'dusk' ? [0.62, 0.55, 0.55] : light === 'dawn' ? [-0.6, 0.55, 0.55] : a.sunDir, sun: mul(a.sun, k[0]), amb: mul(a.amb, k[1]), fogK: 0 };
}

/** Where the light is, following whoever carries it: it never jumps unless it has to go a long way. */
const lantern = { x: -1, y: -1, t: 0, who: '' };
function follow(who: string, x: number, y: number, t: number): void {
  const dt = max(0, min(0.1, t - lantern.t));
  lantern.t = t;
  if (lantern.who !== who || abs(lantern.x - x) + abs(lantern.y - y) > 9) {
    lantern.who = who;
    lantern.x = x;
    lantern.y = y;
    return;
  }
  const k = 1 - exp(-dt * 11);
  lantern.x += (x - lantern.x) * k;
  lantern.y += (y - lantern.y) * k;
}

export interface CountryIn {
  t: number;
  act: number;
  wind: number;
  /** Which map: the atlas's cursor is a ring of light, the company a lantern on foot or a boat. */
  who: 'atlas' | 'foot' | 'boat' | 'flood';
  /** The cell the light is over. */
  at?: [number, number];
  /** The hour, on the road. */
  light?: string;
  /** A storm over the company, 0 to 1 (storms.ts). */
  storm?: number;
  /** The Flood, going out from the Ever-Bell: 0 to 1. */
  flood?: number;
  /** Moves the whole table along the page (px). */
  offset?: number;
  /** Somebody is talking over it. */
  heads?: boolean;
}

export function countryModel(f: CountryIn): Model {
  const act = f.act >= 3 ? 3 : 1;
  const offset = f.offset ?? 0;
  if (f.at) follow(f.who, f.at[0], f.at[1], f.t);
  const calm = f.light ? byHour(f.light) : READING;
  const s = f.storm ?? 0;
  const air = s ? { ...calm, sun: mul(calm.sun, 1 - 0.45 * s), amb: mul(calm.amb, 1 - 0.25 * s) } : calm;
  return {
    key: `country:${act}:${offset}`,
    hz: HZ,
    h: EYE,
    build: () => atOnce(build(act, offset)),
    steps: () => build(act, offset),
    live: (g, lights) => moving(g, lights, f, act, offset),
    air,
    ground: { kind: GROUND.water, a: act >= 3 ? [0.05, 0.1, 0.19] : [0.05, 0.12, 0.24], b: [0.2, 0.3, 0.4], wet: 1 },
    t: f.t,
    wind: f.wind,
    rain: 0.9 * s,
    cloud: 0.25 + 0.5 * s,
    heads: f.heads,
  };
}

/** Whatever has smoke coming off it. */
const FIRES: Array<[number, number, number, number]> = [
  [PLACES.greatkiln.x + 0.5, PLACES.greatkiln.y + 0.5, 1.9, 1],
  [PLACES.kilnhold.x + 0.7, PLACES.kilnhold.y + 0.5, 0.8, 0.7],
  ...HAMLETS.filter((_, i) => i % 2 === 0).map((h): [number, number, number, number] => [h.x, h.y, 0.45, 0.45]),
];

function moving(g: LitGL, lights: PointLight[], f: CountryIn, act: number, offset: number): void {
  const land = survey(act, false);
  const { t } = f;
  const B = new Bench(g.dyn, act, land, offset);
  const page = (x: number, y: number, h: number): [number, number] => [PX + offset + x * 12, PY + y * 9 - h * 12];
  if (f.at) {
    const x = lantern.x + 0.5;
    const y = lantern.y + 0.5;
    const gd = max(0, land.at(x, y));
    const mm = perPx(y);
    const gut = 1 + 0.07 * sin(t * 7.3) + 0.05 * sin(t * 13.1);
    const [px, py] = page(x, y, gd);
    if (f.who === 'atlas') {
      // A ring of light let down over the cell.
      B.mat = MAT.wax;
      B.c = C.gold;
      B.glow = 1.9;
      B.rim = 0;
      const n = 18;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + t * 0.7;
        if (i % 3 === 2) continue;
        const b = a + (PI * 2) / n;
        const R = 0.95 + 0.06 * sin(t * 4);
        const p = (e: number, r: number): V3 => {
          const qx = x + cos(e) * r;
          const qy = y + sin(e) * r;
          return [qx, max(0, land.at(qx, qy)) + 0.2, qy];
        };
        B.face([p(a, R), p(b, R), p(b, R + 0.16), p(a, R + 0.16)], [0, 1, 0]);
      }
      g.disc(px, py - 6, 46, mul(C.gold, 0.1));
      lights.push({ p: [(PX + offset + x * 12 - VIEW_W / 2) * mm, (gd + 1.9) * 12 * mm, CAM.d - mm * CAM.f], r: 0.6, c: mul([2.0, 1.35, 0.62], gut) });
    } else {
      const bob = f.who === 'boat' ? 0.03 * sin(t * 1.7) : 0;
      if (f.who === 'boat') {
        boat(B, x, y + 0.1, 0.1 * sin(t * 0.9), true, gd + bob, 1.55);
      } else {
        // The one with the lantern, and two behind.
        B.rim = 1;
        for (const [dx, dy, c] of [[-0.62, -0.1, C.brass], [-0.3, 0.12, C.lilac], [0.08, 0.05, mixc(C.slate, C.frost, 0.3)]] as Array<[number, number, RGB]>) {
          const gg = max(0, land.at(x + dx, y + dy));
          B.mat = MAT.cloth;
          B.glow = 0;
          B.c = c;
          B.turned(x + dx, y + dy, gg - 0.02, [[0, 0.25], [0.45, 0.16], [0.62, 0.08]], 8);
          B.mat = MAT.skin;
          B.c = mul(C.bone, 0.8);
          B.turned(x + dx, y + dy, gg + 0.6, [[0, 0.06], [0.1, 0.12], [0.24, 0.01]], 7);
        }
      }
      const lh = gd + bob + (f.who === 'boat' ? 0.6 : 0.5);
      const lx = x + (f.who === 'boat' ? 0.62 : 0.44);
      B.mat = MAT.wax;
      B.c = C.gold;
      B.rim = 0;
      B.glow = 2.6 * gut;
      B.turned(lx, y + 0.08, lh, [[-0.1, 0.04], [0, 0.125], [0.15, 0.01]], 7);
      const [qx, qy] = page(lx, y, lh);
      g.disc(qx, qy, 34 + 7 * sin(t * 4), mul(C.gold, 0.32 + 0.08 * sin(t * 4)));
      g.disc(px, py - 4, 90, mul(C.ember, 0.07));
      const l = f.light === 'day' ? 0.75 : 1.15;
      lights.push({ p: [(PX + offset + lx * 12 - VIEW_W / 2) * mm, (lh + 1.1) * 12 * mm, CAM.d - mm * CAM.f + 0.06], r: 0.66, c: mul([2.3, 1.4, 0.58], gut * l) });
    }
  }
  // Smoke, leaning on the wind.
  const smoke = mul(mixc(C.dust, C.bone, 0.3), f.light === 'night' ? 0.05 : 0.075);
  for (let i = 0; i < FIRES.length; i++) {
    const [x, y, up, k] = FIRES[i];
    if (act >= 3 && i > 1) break;
    const gd = max(0, land.at(x, y)) + up;
    const [px, py] = page(x, y, gd);
    const n = k > 0.6 ? 7 : 4;
    for (let j = 0; j < n; j++) {
      const life = (t * 0.22 + j / n + i * 0.37) % 1;
      g.disc(px + (f.wind * 34 + 5) * life * life + sin(t + j * 2 + i) * 1.5, py - life * 30 * k - 1, 5 + 15 * life * k, mul(smoke, sin(life * PI) * (k > 0.6 ? 1.3 : 1)));
    }
  }
  // Birds: over the mouth and the reeds, or out over the islands.
  const flock = act >= 3 ? [[34, 14], [50, 24]] : [[17, 21], [55, 20]];
  flock.forEach(([bx, by], i) => {
    for (let j = 0; j < 4; j++) {
      const a = t * (0.16 + i * 0.03) + j * 0.32 + i * 2;
      const [px, py] = page(bx + cos(a) * (4 + i), by + sin(a) * 2.6, 3.2);
      const flap = sin(t * 7 + j * 1.9) > -0.2;
      g.letter(px, py, 7, flap ? 'v' : '-', mul(C.bone, 0.62), 0, 0.5);
    }
  });
  // The sea's own slow lines, coming in.
  if (act >= 3 || f.who !== 'flood') for (let i = 0; i < 16; i++) {
    const x = act >= 3 ? 1 + h2(i, 1) * 57 : 57.6 + h2(i, 1) * 2.6;
    const y = h2(i, 2) * WORLD_H;
    if (land.at(x, y) > -0.02) continue;
    const life = (t * 0.12 + h2(i, 3)) % 1;
    const [px, py] = page(x + life * 0.8, y, 0);
    g.streak(px, py, 16 * sin(life * PI) + 2, 1.6, 0, mul(C.frost, 0.22 * sin(life * PI)));
  }
  if (f.storm && f.at) raining(g, page(lantern.x + 0.5, lantern.y + 0.5, 0), f.storm, f.wind, t);
  if (f.flood !== undefined) flooding(B, land, f.flood, t);
}

/** Rain, where the storm is: thick over the company, and thinning out to its edges. */
function raining(g: LitGL, [cx, cy]: [number, number], k: number, wind: number, t: number): void {
  const wide = 210;
  const tall = 150;
  for (let i = 0; i < 230; i++) {
    // (Each drop comes down somewhere else every time.)
    const run = t * (2.1 + 0.5 * h2(i, 21)) + h2(i, 22);
    const turn = floor(run);
    const fall = run - turn;
    const a = h2(i, 23 + (turn % 97)) * PI * 2;
    const r = sqrt(h2(i, 131 + (turn % 89)));
    const up = 70 * (1 - fall);
    const x = cx + cos(a) * r * wide + wind * -up * 0.3;
    const y = cy + sin(a) * r * tall - up;
    if (y < 24) continue;
    g.letter(x, y, 11, wind > 0.35 ? '\\' : wind < -0.35 ? '/' : '|', mul([0.3, 0.42, 0.62], k * (1 - r * 0.8) * 1.25), 0, 0);
  }
}

/** The water coming over the country: a sheet of it, as far as its front has got, and the front breaking white. */
let farBell = 0;
function flooding(B: Bench, land: Land, k: number, t: number): void {
  const bell = PLACES.everbell;
  if (!farBell) for (const [cx, cy] of [[0, 0], [WORLD_W, 0], [0, WORLD_H], [WORLD_W, WORLD_H]]) farBell = max(farBell, hypot((cx - bell.x) * 0.6, cy - bell.y));
  const X = WORLD_W + 3;
  const Y = WORLD_H + 2;
  const ids = FLOODED.fill(-1);
  B.rim = 0;
  const depth = (x: number, y: number): number => k - hypot((x - bell.x) * 0.6, y - bell.y) / farBell - (min(1, land.at(x, y) * 0.3) - 0.5) * 0.18;
  for (let y = 0; y <= Y; y++)
    for (let x = 0; x <= X; x++) {
      const d = depth(x, y);
      if (d < -0.05) continue;
      // It stands up at the front and settles behind it.
      const crest = exp(-(((d - 0.012) / 0.02) ** 2));
      const lv = ease(-0.05, 0.05, d) * 1.25 - 0.3 + ease(0.05, 0.5, d) * 1.35 + crest * (0.35 + 0.1 * sin(t * 6 + x * 1.3 + y)) + 0.03 * sin(t * 2 + x * 0.8 + y * 1.1);
      B.mat = MAT.water;
      B.glow = crest * 0.5;
      const foam = min(1, crest * 1.3);
      ids[y * (X + 1) + x] = B.put(x - 1, lv, y - 1, 0.05 * sin(t * 2 + x), 1, 0.12 * sin(t * 1.7 + y * 2 + x), x, y * 0.8 + t * 0.4, mixc(mul(mixc(C.slate, C.teal, 0.35), 0.62), C.paper, foam));
    }
  const m = B.m;
  for (let y = 0; y < Y; y++)
    for (let x = 0; x < X; x++) {
      const o = y * (X + 1) + x;
      const [a, b, c, d] = [ids[o], ids[o + 1], ids[o + X + 1], ids[o + X + 2]];
      if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      m.tri(a, c, b);
      m.tri(b, c, d);
    }
  B.glow = 0;
}
const FLOODED = new Int32Array((WORLD_W + 4) * (WORLD_H + 3));
