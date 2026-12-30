// The heads beside a conversation, built: a skull with a face pushed out of it, lids over real eyes, a mouth that opens,
// hair, hoods and collars. Each is made once and kept. What a face does (a brow, a lid, the jaw) is worked out once as
// well, as how far each corner goes, so an expression is a few sums and never a new head. bustpass.ts lights them.
//
// A head's own space: x across, y up, z toward us. One unit is half a head; the eyes are at nought.

import { atOnce, type Steps } from './shelf';
import { MAT, Mesh, P3, PointLight, RGB, STRIDE } from './gl';
import { C, Fig, Skin, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd, smooth } from './cast3';
import type { Expr, PortraitKey } from './cue';

const { sin, cos, abs, max, min, sqrt, exp, PI } = Math;

/** Stuff only a head is made of: an eye (wet, and never printed in letters), and a tear. */
export const EYE = 17;
export const TEAR = 18;

/** Everything a face can do. */
export const MOVES = ['jaw', 'smile', 'frown', 'round', 'up', 'grief', 'knit', 'blink', 'wide', 'squint', 'lookx', 'looky'] as const;
export type Move = (typeof MOVES)[number];
export type Mood = Partial<Record<Move, number>>;

export interface Bust {
  v: Float32Array;
  i: Uint32Array;
  nv: number;
  /** Corners of triangles: the solid ones, and then the tears. */
  solid: number;
  tears: number;
  /** The corners that ever move, and where they are when nothing is felt. */
  from: number;
  to: number;
  rest: Float32Array;
  moves: Partial<Record<Move, { at: Uint32Array; d: Float32Array }>>;
  /** How this one looks when they feel nothing in particular. */
  mood: Mood;
  /** What of them moves by itself: a bell rocks, a mask doesn't blink. */
  kind: 'face' | 'bell' | 'mask' | 'hood' | 'gone';
  /** How far the head turns and bows, of what another's would. */
  give: number;
}

// ---------------------------------------------------------------- who they are

interface Who {
  skin: RGB;
  /** How much wider than most, at the temples, the cheeks and the jaw; how long in the chin. */
  temple?: number;
  cheek?: number;
  jaw?: number;
  chin?: number;
  /** 0 round-cheeked, 1 hollow. */
  gaunt?: number;
  ridge?: number;
  brow: RGB;
  thick?: number;
  /** How high the brows sit, and how much they slope down outward. */
  browY?: number;
  slope?: number;
  eye: RGB;
  /** A light of its own in the eye. */
  shine?: number;
  open?: number;
  big?: number;
  /** The outer corner up (or down). */
  cant?: number;
  nose?: number;
  noseW?: number;
  hump?: number;
  tip?: number;
  lip?: RGB;
  mouth?: number;
  full?: number;
  blush?: number;
  age?: number;
  mood?: Mood;
  /** How deep the face is in the shade of what is over it. */
  shade?: number;
  gone?: 'blank' | 'mouth';
  /** What the face itself is made of, when it isn't skin. */
  waxen?: boolean;
  give?: number;
  /** A child: how big beside a grown head. They sit lower at the page. */
  small?: number;
  kind?: Bust['kind'];
  bare?: boolean;
  /** Hair, clothes and what is carried: none of it moves with the face. */
  wear: (s: Sculpt) => void;
  /** What lies on the skin, and moves with it: freckles, ash, a beard. */
  marks?: (s: Sculpt) => void;
  /** Someone without a face: what of them moves all the same, built for how things are with them. */
  live?: (s: Sculpt, st: Mood) => void;
}

// ---------------------------------------------------------------- the skull

/** Down the middle of the face: height, half as wide as it is, and how far out the front of it is. */
const ROWS: Array<[number, number, number]> = [
  [1.16, 0.02, 0.0], [1.10, 0.27, 0.33], [0.98, 0.45, 0.53], [0.80, 0.585, 0.67], [0.56, 0.68, 0.765], [0.30, 0.715, 0.80], [0.10, 0.705, 0.785],
  [-0.12, 0.70, 0.775], [-0.35, 0.67, 0.775], [-0.58, 0.63, 0.775], [-0.78, 0.60, 0.765], [-0.95, 0.565, 0.745], [-1.06, 0.53, 0.69],
];
const BACK: Array<[number, number]> = [[1.16, 0.02], [1.08, 0.42], [0.9, 0.72], [0.6, 0.92], [0.3, 1.0], [0.0, 0.96], [-0.3, 0.82], [-0.6, 0.62], [-0.9, 0.5], [-1.2, 0.46]];
function along(t: Array<[number, number, number]> | Array<[number, number]>, y: number, k: number): number {
  const n = t.length;
  if (y >= t[0][0]) return t[0][k as 1];
  for (let i = 0; i + 1 < n; i++) if (y >= t[i + 1][0]) {
    // A smooth way through the points, so no row shows as a ring.
    const p0 = t[max(0, i - 1)], p1 = t[i], p2 = t[i + 1], p3 = t[min(n - 1, i + 2)];
    const h = p1[0] - p2[0];
    const q = (p1[0] - y) / h;
    const a = p1[k as 1], b = p2[k as 1];
    const m1 = ((b - p0[k as 1]) / ((p0[0] - p2[0]) || 1)) * h;
    const m2 = ((p3[k as 1] - a) / ((p1[0] - p3[0]) || 1)) * h;
    const q2 = q * q, q3 = q2 * q;
    return (2 * q3 - 3 * q2 + 1) * a + (q3 - 2 * q2 + q) * m1 + (-2 * q3 + 3 * q2) * b + (q3 - q2) * m2;
  }
  return t[n - 1][k as 1];
}
const bump = (x: number, y: number, a: number, b: number): number => {
  const q = (x * x) / (a * a) + (y * y) / (b * b);
  return q > 9 ? 0 : exp(-q);
};
/** From above, a brow is round and a jaw comes to a point. */
const bow = (y: number): number => 0.95 + 0.3 * ramp(-0.5, -1.06, y);
const ZC = -0.06;
const EX = 0.292;
const EY = 0.03;

export class Sculpt {
  readonly m: Mesh;
  private lights: PointLight[] = [];
  readonly head: Fig;
  readonly body: Fig;
  /** For each corner that moves: which side of the mouth it is on (0 over it, 1 under), and whether it goes with the skin. */
  skin: Array<[number, number, 0 | 1]> = [];
  readonly mw: number;
  readonly my: number;
  constructor(readonly w: Who, readonly gs = 0.074, corners = 12000) {
    this.m = new Mesh(corners, corners * 5);
    this.head = new Fig(this.m, this.lights, [0, 0, 0], 1, 1, 0, gs, 1);
    this.body = new Fig(this.m, this.lights, [0, 0, 0], 1, 1, 0, gs, 0);
    this.mw = 0.232 * (w.mouth ?? 1);
    this.my = -0.60 - 0.03 * ((w.chin ?? 1) - 1) * 4;
  }

  /** Half as wide as the head is, at a height. */
  wide(y: number): number {
    const { temple = 1, cheek = 1, jaw = 1, chin = 1 } = this.w;
    const y0 = y < -0.6 ? -0.6 + (y + 0.6) / chin : y;
    const k = lerp(lerp(jaw, cheek, ramp(-0.75, -0.25, y0)), temple, ramp(-0.05, 0.4, y0));
    return along(ROWS, y0, 1) * k;
  }
  front(y: number): number {
    const chin = this.w.chin ?? 1;
    return along(ROWS, y < -0.6 ? -0.6 + (y + 0.6) / chin : y, 2);
  }

  /** How far the face stands out from the plain skull, at a spot on the front of it. */
  private form(x: number, y: number): number {
    const w = this.w;
    const a = abs(x);
    const age = w.age ?? 0;
    const gone = w.gone;
    const my = this.my;
    if (gone === 'blank') return 0.03 * bump(a - 0.3, y - 0.3, 0.3, 0.12) - 0.025 * bump(a - 0.28, y - 0.02, 0.2, 0.12) + 0.05 * bump(x, y + 0.2, 0.12, 0.24);
    const big = w.big ?? 1;
    let q = 0;
    const f = gone ? 0 : 1;
    // Brow, and the hollows the eyes are in.
    q += (0.05 * (w.ridge ?? 1) * bump(a - 0.27, y - 0.245 - 0.02 * sin(a * 6), 0.22, 0.085) - 0.028 * bump(x, y - 0.17, 0.09, 0.07)) * (f || 0.4);
    q -= (0.105 * bump(a - EX, y - EY, 0.2 * big, 0.125) + 0.075 * bump(a - EX, y - EY, 0.15 * big, 0.062) * f) * (f || 0.3);
    q -= 0.045 * bump(a - 0.11, y - 0.03, 0.06, 0.1) * f;
    // The nose: a bridge, a tip, and a wing each side of it.
    const nl = w.nose ?? 1;
    const nw = w.noseW ?? 1;
    const ty = -0.31 + 0.03 * (w.tip ?? 0) - 0.03 * (nl - 1);
    const dn = y > ty ? clamp(1 - (y - ty) / (0.2 - ty)) : 0;
    const out = y > ty ? 0.055 + (0.225 * nl - 0.055) * dn ** 1.15 + (w.hump ?? 0) * 0.07 * bump(y + 0.03, 0, 0.11, 1) : 0.225 * nl * smooth(clamp(1 - (ty - y) / 0.125));
    const wn = (y > ty ? lerp(0.052, 0.088, dn * dn) : 0.092) * nw;
    if (y < 0.3) q += out * exp(-((a / wn) ** 2.2)) * ramp(0.32, 0.12, y) * (f || 0.35);
    q += 0.078 * nw * bump(a - 0.112 * nw, y - ty + 0.045, 0.047, 0.055) * f - 0.05 * bump(a - 0.052 * nw, y - ty + 0.118, 0.03, 0.028) * f;
    // Cheekbones, and what is under them.
    q += 0.05 * (w.cheek ?? 1) * bump(a - 0.43, y + 0.17, 0.17, 0.13) * (f || 0.6);
    q -= 0.075 * (w.gaunt ?? 0.3) * bump(a - 0.46, y + 0.5, 0.14, 0.17);
    q += 0.03 * (1 - (w.gaunt ?? 0.3)) * bump(a - 0.4, y + 0.42, 0.18, 0.18);
    // From the nose to the corner of the mouth.
    const t = clamp((-0.36 - y) / 0.34);
    if (y < -0.3 && y > my - 0.2) q -= (0.012 + 0.03 * age) * exp(-(((a - lerp(0.155, this.mw + 0.085, t)) / 0.034) ** 2)) * sin(clamp((-0.3 - y) / 0.5) * PI) * f;
    q += 0.045 * bump(x, y - my, 0.27, 0.2);
    // The mouth.
    const full = w.full ?? 1;
    const l = max(0, 1 - (x / this.mw) ** 2);
    const L = sqrt(l);
    q -= 0.014 * bump(x, y - my - 0.13, 0.032, 0.05);
    q += 0.052 * full * L * exp(-(((y - my - 0.042 * full) / (0.045 * full)) ** 2)) * (1 - 0.18 * bump(x, 0, 0.03, 1));
    q += 0.066 * full * L * exp(-(((y - my + 0.055 * full) / (0.05 * full)) ** 2));
    q -= 0.045 * exp(-(((y - my) / 0.017) ** 2)) * max(L, 0.45 * bump(a - this.mw, 0, 0.05, 1));
    q -= 0.032 * bump(x, y - my + 0.165, 0.17, 0.05);
    // The chin.
    const cy = -0.6 + (-0.93 + 0.6) * (w.chin ?? 1);
    q += 0.075 * bump(x, y - cy, 0.17 * (w.jaw ?? 1), 0.12);
    // What years do: bags, jowls, a line across the brow.
    if (age > 0) {
      q += age * (0.022 * bump(a - EX, y + 0.125, 0.12, 0.03) - 0.024 * bump(a - EX + 0.02, y + 0.175, 0.15, 0.022));
      q += age * (0.055 * bump(a - 0.4, y - my + 0.17, 0.1, 0.11) - 0.03 * bump(a - 0.27, y - my + 0.13, 0.03, 0.13));
      if (y > 0.36 && y < 0.78) q -= 0.011 * age * (0.5 + 0.5 * cos((y - 0.4 - 0.03 * cos(x * 5)) * 52)) * ramp(0.55, 0.2, a);
      q -= 0.016 * age * bump(a - 0.05, y - 0.2, 0.016, 0.07);
    }
    return q;
  }

  /** A spot on the skin: `e` round from the middle of the face, at a height. */
  at(e: number, y: number): P3 {
    const s = sin(e);
    const c = cos(e);
    const w = this.wide(y);
    const z0 = this.front(y);
    const x = w * Math.sign(s) * abs(s) ** bow(y);
    const z = c > 0 ? ZC + (z0 - ZC) * c ** 0.86 : ZC + c * 0.5;
    // The jaw climbs to the ear.
    const up = 0.44 * ramp(-0.35, -1.06, y) * abs(s) ** 2.8;
    return [x, y + up, z + this.form(x, y) * clamp(c * 1.8)];
  }
  /** How far out the skin is over a spot seen from the front. */
  over(x: number, y: number): number {
    let s = 0;
    let q = y;
    for (let i = 0; i < 4; i++) {
      s = clamp(abs(x) / this.wide(q)) ** (1 / bow(q));
      if (y > -0.35) break;
      q = max(-1.06, y - 0.44 * ramp(-0.35, -1.06, q) * s ** 2.8);
    }
    const c = sqrt(max(0, 1 - s * s));
    return ZC + (this.front(q) - ZC) * c ** 0.86 + this.form(x, q) * clamp(c * 1.8);
  }

  private tone(x: number, y: number): RGB {
    const w = this.w;
    const a = abs(x);
    const age = w.age ?? 0;
    let c = w.skin;
    const gone = w.gone;
    const blush = w.blush ?? 0.5;
    if (gone !== 'blank') {
      c = mixc(c, C.rose, 0.26 * blush * bump(a - 0.42, y + 0.2, 0.2, 0.16) + 0.16 * blush * bump(x, y + 0.31, 0.1, 0.07));
      c = mixc(c, mul(C.plum, 0.6), (0.32 + 0.25 * age) * bump(a - EX, y - 0.05, 0.2, 0.11) * (gone ? 0.2 : 1));
      c = mixc(c, mul(C.plum, 0.4), 0.7 * bump(a - 0.055, y + 0.425, 0.03, 0.02) * (gone ? 0 : 1));
      const full = w.full ?? 1;
      const my = this.my;
      const L = sqrt(max(0, 1 - (x / this.mw) ** 2));
      const lip = w.lip ?? mixc(mul(C.rose, 0.62), w.skin, 0.28);
      const bow = 0.092 * full * (1 - 0.22 * bump(x, 0, 0.035, 1)) * L ** 0.8;
      if (y > my && y < my + bow + 0.02) c = mixc(c, mul(lip, 0.8), 0.9 * smooth(clamp((my + bow + 0.018 - y) / 0.03)));
      if (y <= my && y > my - 0.115 * full * L) c = mixc(c, lip, 0.88 * smooth(clamp((y - my + 0.115 * full * L) / 0.03)));
      c = mixc(c, mul(C.plum, 0.13), 0.92 * exp(-(((y - my) / 0.014) ** 2)) * clamp((this.mw * 1.1 - a) * 14));
      // Under the lip, and beside the nose: where a thumb would leave a shadow.
      c = mixc(c, mul(w.skin, 0.55), 0.35 * bump(x, y - my + 0.165, 0.14, 0.035));
      if (age > 0) {
        const t = clamp((-0.36 - y) / 0.34);
        if (y < -0.3 && y > my - 0.12) c = mixc(c, mul(w.skin, 0.45), 0.8 * age * exp(-(((a - lerp(0.155, this.mw + 0.085, t)) / 0.024) ** 2)) * sin(clamp((-0.3 - y) / 0.42) * PI));
        c = mixc(c, mul(w.skin, 0.55), 0.7 * age * bump(a - EX, y + 0.165, 0.13, 0.02) + 0.5 * age * exp(-(((y - 0.045 + 0.34 * (a - 0.5)) / 0.016) ** 2)) * ramp(0.47, 0.52, a) * ramp(0.68, 0.6, a) + 0.5 * age * exp(-(((y + 0.03 + 0.1 * (a - 0.5)) / 0.016) ** 2)) * ramp(0.47, 0.52, a) * ramp(0.66, 0.58, a));
        if (y > 0.36 && y < 0.8) c = mixc(c, mul(w.skin, 0.6), 0.62 * age * (0.5 + 0.5 * cos((y - 0.4 - 0.03 * cos(x * 5)) * 52)) ** 3 * ramp(0.5, 0.2, a));
      }
    }
    // Shade under a hood or a hat: deepest at the brow.
    const sh = w.shade ?? 0;
    if (sh) c = mul(c, 1 - sh * ramp(-0.62, 0.32, y));
    return mul(c, 1 - 0.45 * ramp(-0.92, -1.12, y));
  }

  /** Any cloth of corners, `nu` by `nv`, its letters laid by how long it is. `flip` turns it to face the other way. */
  web(nu: number, nv: number, at: (u: number, v: number) => P3, s: Skin & { here?: (p: P3) => number }, flip = false): number {
    const m = this.m;
    const first = m.nv;
    const P: P3[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(at(i / nu, j / nv));
    const W = nu + 1;
    const mid = nu >> 1;
    let wide = 0;
    for (let i = 1; i <= nu; i++) wide += Math.hypot(...sub(P[(nv >> 1) * W + i], P[(nv >> 1) * W + i - 1]));
    let down = 0;
    const gs = this.gs * (s.g ?? 1);
    for (let j = 0; j <= nv; j++) {
      if (j) down += Math.hypot(...sub(P[j * W + mid], P[(j - 1) * W + mid]));
      for (let i = 0; i <= nu; i++) {
        const p = P[j * W + i];
        const c = typeof s.c === 'function' ? s.c(i / nu, j / nv) : s.c;
        m.vert(p, [0, 0, 1], (i / nu - 0.5) * wide, down, c, s.glow ?? 0, s.mat, gs, s.here ? s.here(p) : 1, s.rim ?? 0.8);
      }
    }
    const ni = m.ni;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = first + j * W + i;
      if (flip) { m.tri(a, a + 1, a + W); m.tri(a + 1, a + W + 1, a + W); }
      else { m.tri(a, a + W, a + 1); m.tri(a + 1, a + W, a + W + 1); }
    }
    this.face(first, m.nv, ni, m.ni);
    return first;
  }
  /** Which way each corner looks, from the triangles round it. */
  face(v0: number, v1: number, i0: number, i1: number): void {
    normals(this.m.v, this.m.i, v0, v1, i0, i1);
  }

  /** The ways the face has been cut into: rows of the skin over the mouth, and under it. */
  skinAt: Array<{ v0: number; v1: number; i0: number; i1: number }> = [];
  seam: Array<[number, number, number]> = [];

  /** The face itself, from the crown to under the chin, open along the mouth. */
  mask(): void {
    const { m, w } = this;
    const my = this.my;
    const chinY = -0.6 + (-1.06 + 0.6) * (w.chin ?? 1);
    const NU = 40;
    const es: number[] = [];
    for (let i = 0; i <= NU; i++) {
      const t = (i / NU) * 2 - 1;
      es.push(Math.sign(t) * (0.62 * abs(t) + 0.38 * abs(t) ** 2.2) * 1.9);
    }
    const upper = [1.1, 0.98, 0.86, 0.75, 0.66, 0.58, 0.5, 0.43, 0.37, 0.32, 0.275, 0.235, 0.2, 0.165, 0.13, 0.095, 0.06, 0.025, -0.01, -0.045, -0.08, -0.115, -0.15, -0.19, -0.23, -0.265, -0.295, -0.325, -0.355, -0.385, -0.415, -0.445, -0.475]
      // (A short chin lifts the mouth: the rows above it are kept above it, or they cross.)
      .map((y, i, all) => max(y, my + 0.115 + 0.004 * (all.length - i))).concat([0.115, 0.095, 0.078, 0.062, 0.046, 0.032, 0.02, 0.01, 0].map((d) => my + d));
    const lower = [0, 0.01, 0.022, 0.036, 0.052, 0.07, 0.09, 0.11, 0.135, 0.165, 0.2].map((d) => my - d);
    for (let k = 1; k <= 6; k++) lower.push(lerp(my - 0.2, chinY, k / 6));
    const make = (ys: number[], low: 0 | 1, tail: number): number => {
      const v0 = m.nv;
      const i0 = m.ni;
      const W = NU + 1;
      const rows = ys.length + tail;
      for (let j = 0; j < rows; j++) for (let i = 0; i <= NU; i++) {
        const e = es[i];
        let p: P3;
        let y = ys[min(j, ys.length - 1)];
        if (j < ys.length) p = this.at(e, y);
        else {
          // Under the chin, and back to the throat.
          const k = (j - ys.length + 1) / tail;
          const q = this.at(e, y);
          p = [q[0] * lerp(1, 0.62, k), q[1] - 0.035 * sin(k * PI) + 0.05 * k, lerp(q[2], min(q[2], 0.1), k)];
          y -= 0.1 * k;
        }
        const c = this.tone(p[0], y);
        m.vert(p, [0, 0, 1], e * 0.7, -p[1] + (j >= ys.length ? 0.1 * (j - ys.length + 1) : 0), c, 0, w.gone || w.waxen ? MAT.wax : MAT.skin, this.gs * 0.86, 1, 0.8);
        this.skin.push([p[0], y, low]);
      }
      for (let j = 0; j + 1 < rows; j++) for (let i = 0; i < NU; i++) {
        const a = v0 + j * W + i;
        m.tri(a, a + W, a + 1);
        m.tri(a + 1, a + W, a + W + 1);
      }
      this.skinAt.push({ v0, v1: m.nv, i0, i1: m.ni });
      return v0;
    };
    const u0 = make(upper, 0, 0);
    const l0 = make(lower, 1, 4);
    const W = NU + 1;
    const last = u0 + (upper.length - 1) * W;
    for (let i = 0; i <= NU; i++) this.seam.push([last + i, l0 + i, abs(m.v[(l0 + i) * STRIDE]) > this.mw * 0.96 ? 1 : 0]);
    this.settle();
  }
  /** Which way the skin looks, both halves of it, and as one where they meet beside the mouth. */
  settle(v = this.m.v): void {
    for (const s of this.skinAt) normals(v, this.m.i, s.v0, s.v1, s.i0, s.i1);
    for (const [a, b, one] of this.seam) if (one) {
      const n: P3 = [0, 0, 0];
      for (let k = 0; k < 3; k++) n[k] = v[a * STRIDE + 3 + k] + v[b * STRIDE + 3 + k];
      const l = Math.hypot(...n) || 1;
      for (const q of [a, b]) for (let k = 0; k < 3; k++) v[q * STRIDE + 3 + k] = n[k] / l;
    }
  }
  /** Everything built since `from` goes with the skin it lies on. */
  cling(from: number, low: 0 | 1 | null = null): void {
    const v = this.m.v;
    for (let k = from; k < this.m.nv; k++) {
      const y = v[k * STRIDE + 1];
      this.skin.push([v[k * STRIDE], y, low ?? (y < this.my ? 1 : 0)]);
    }
  }

  /** Inside the mouth: the dark, and a tongue in it. */
  mouth(): void {
    const m = this.m;
    const dark = mul(C.plum, 0.05);
    const N = 14;
    const rows: Array<[number, number, 0 | 1]> = [[0, -0.012, 0], [0.03, -0.16, 0], [-0.03, -0.16, 1], [0, -0.012, 1]];
    const v0 = m.nv;
    const i0 = m.ni;
    for (const [dy, dz, low] of rows) for (let i = 0; i <= N; i++) {
      const x = ((i / N) * 2 - 1) * this.mw * 1.0;
      m.vert([x, this.my + dy, this.over(x, this.my) + dz], [0, 0, 1], 0, 0, low && dz < -0.1 ? mul(C.rose, 0.2) : dark, 0, EYE, 1, 1, 0);
      this.skin.push([x, this.my, low]);
    }
    for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) {
      const a = v0 + j * (N + 1) + i;
      m.tri(a, a + N + 1, a + 1);
      m.tri(a + 1, a + N + 1, a + N + 2);
    }
    this.face(v0, m.nv, i0, m.ni);
  }

  // The eyes are built for a state of them (how open, how screwed up, where they look), always of the same corners.
  /** Where the eyes begin among the corners, and how many there are. */
  eyesAt = 0;
  eyes(st: { blink: number; wide: number; squint: number; grief: number; knit: number; lookx: number; looky: number; smile: number; up: number }): void {
    const { w } = this;
    const big = w.big ?? 1;
    const hw = 0.176 * big;
    const R = 0.27;
    const lidTone = mixc(w.skin, mul(C.plum, 0.7), 0.2);
    const sh = 1 - (w.shade ?? 0) * 0.78;
    const line = mul(mixc(w.brow, C.plum, 0.4), 0.12);
    for (const s of [-1, 1]) {
      const zs = this.over(s * EX, EY);
      const zc = zs + 0.088 - R;
      const ball = (x: number, y: number): number => zc + sqrt(max(0.0001, R * R - (x - EX) ** 2 - (y - EY) ** 2));
      const pt = (x: number, y: number, z: number): P3 => [s * x, y, z];
      const quad = (nu: number, nv: number, at: (u: number, v: number) => P3, c: (u: number, v: number) => RGB, mat: number, gs: number, glow = 0): void => {
        this.web(nu, nv, at, { c, mat, g: gs, glow, rim: 0.15 }, s < 0);
      };
      // The white, a little of the ball.
      quad(10, 6, (u, v) => {
        const x = EX + (u * 2 - 1) * hw * 1.12;
        const y = EY + (0.5 - v) * 0.27;
        return pt(x, y, ball(x, y));
      }, (u, v) => mul(mixc(mixc(C.bone, C.frost, 0.25), C.rose, 0.3 * abs(u * 2 - 1) ** 3), 0.62 * sh * (0.55 + 0.45 * smooth(v))), EYE, 1);
      // What they look with: its rim dark, its lower half lit through.
      const ix = EX + 0.001 + s * st.lookx * 0.055 - 0.008;
      const iy = EY + 0.012 + st.looky * 0.045;
      const ir = 0.093 * (0.5 + 0.5 * big);
      const disc = (r0: number, r1: number, dz: number, c: (u: number, v: number) => RGB, glow = 0): void => quad(18, 1, (u, v) => {
        const r = lerp(r1, r0, v);
        const e = u * TAU;
        const x = ix + cos(e) * r;
        const y = iy + sin(e) * r;
        return pt(x, y, ball(x, y) + dz);
      }, c, EYE, 1, glow);
      const shine = w.shine ?? 0;
      disc(ir * 0.42, ir, 0.006, (u, v) => {
        const low = 0.5 - 0.5 * sin(u * TAU);
        return mul(w.eye, (v > 0.5 ? 0.55 + 0.75 * low : 0.10 + 0.1 * low) * max(sh, 0.45) * (1 + 0.12 * sin(u * 80)));
      }, shine);
      disc(0, ir * 0.46, 0.009, () => C.black);
      // The lids. Calm, the upper one covers the top of the iris.
      const open = max(0, ((w.open ?? 0.86) * (1 - 0.22 * st.smile) + 0.42 * st.wide - 0.1 * st.grief) * (1 - st.blink));
      const hU = 0.098 * open;
      const hL = 0.066 * (1 + 0.15 * st.wide - 0.55 * st.squint - 0.3 * st.blink);
      const arch = (p: number): number => max(0, 1 - p * p) ** 0.72;
      const cant = (p: number): number => (w.cant ?? 0) * p * 0.05 - st.grief * 0.02 * p + st.knit * 0.018 * p;
      const up = (p: number): number => EY + cant(p) + arch(p) * (hU * (1 + 0.16 * p - 0.05 * st.knit * (1 - p)) - (1 - min(1, open * 1.6)) * hL * 0.95) + (1 - abs(p)) * 0;
      const lo = (p: number): number => EY + cant(p) - arch(p * 0.96) * hL;
      const lid = (p: number, q: number, top: boolean): P3 => {
        const x = EX + p * hw;
        const e = top ? up(p) : lo(p);
        const age = w.age ?? 0;
        const out = top ? max(e + 0.03, EY + cant(p) * 0.6 + 0.02 + arch(p) * 0.14 + 0.012 * st.wide * arch(p) - 0.02 * age * (0.5 + p)) : EY + cant(p) - 0.03 - arch(p) * 0.105;
        const y = lerp(e, out, q);
        const zb = ball(x, y) + 0.02;
        const zf = this.over(s * x, y) + 0.004;
        const k = smooth(q);
        return pt(x, y, max(lerp(zb, zf, k), zf) + (top ? 0.016 : 0.008) * sin(q * PI) * arch(p));
      };
      quad(12, 5, (u, v) => lid(u * 2 - 1, 1 - v, true), (_u, v) => mul(mixc(lidTone, mul(lidTone, 0.5), v < 0.25 ? 0.75 : v > 0.9 ? 0.35 : 0), sh), MAT.skin, 0.62);
      quad(12, 3, (u, v) => lid(u * 2 - 1, v, false), (_u, v) => mul(mixc(w.skin, v < 0.2 ? mixc(C.rose, w.skin, 0.45) : mul(C.plum, 0.8), v < 0.2 ? 0.55 : 0.18), sh), MAT.skin, 0.62);
      // The lashes: a dark line, thicker outward.
      quad(12, 1, (u, v) => {
        const p = (u * 2 - 1) * 1.03;
        const q = lid(clamp((p + 1) / 2) * 2 - 1, 0, true);
        const th = 0.017 + 0.016 * clamp(p * 0.6 + 0.4);
        return [q[0] + s * (p - clamp((p + 1) / 2) * 2 + 1) * hw, q[1] + (v < 0.5 ? th : -0.007) + (p > 0.85 ? (p - 0.85) * 0.12 : 0), q[2] + 0.014];
      }, () => line, EYE, 1);
    }
  }

  /** Brows, lying on the skin. */
  brows(): void {
    const { m, w } = this;
    const from = m.nv;
    const th = 0.036 * (w.thick ?? 1);
    const y0 = w.browY ?? 0;
    for (const s of [-1, 1]) this.web(9, 2, (u, v) => {
      const x = lerp(0.115, 0.485, u);
      const y = 0.215 + y0 + 0.062 * sin(clamp(u * 1.25) * PI * 0.86) - (w.slope ?? 0.03) * u;
      const t = th * (0.55 + 0.75 * sin(clamp(u * 0.9 + 0.12) * PI)) * (1 - 0.6 * u * u);
      const yy = y + (0.5 - v) * 2 * t;
      return [s * x, yy, this.over(s * x, yy) + 0.02 - 0.012 * abs(v - 0.5)];
    }, { c: (u, v) => mul(w.brow, (0.75 + 0.35 * sin(u * 40 + v * 9)) * (1 - (w.shade ?? 0) * 0.7)), mat: MAT.hair, g: 0.6, rim: 0.2 }, s < 0);
    this.cling(from, 0);
  }

  /** A line drawn on the skin along `pts`: a crease, a crack. */
  line(pts: Array<[number, number]>, w: number, c: RGB, o: { glow?: number; off?: number; even?: boolean } = {}): void {
    const from = this.m.nv;
    const n = pts.length - 1;
    this.web(n, 1, (u, v) => {
      const i = Math.round(u * n);
      const p = pts[i];
      const q = pts[min(n, i + 1)];
      const r = pts[max(0, i - 1)];
      const l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1;
      const k = w * (1 - (o.even ? 0.3 : 0.92) * abs(u * 2 - 1) ** 2) * (v - 0.5);
      const x = p[0] - ((q[1] - r[1]) / l) * k;
      const y = p[1] + ((q[0] - r[0]) / l) * k;
      return [x, y, this.over(x, y) + (o.off ?? 0.006)];
    }, { c, mat: EYE, glow: o.glow ?? 0, g: 1.2, rim: 0 });
    this.cling(from);
  }
  /** What years have written there. */
  years(): void {
    const k = this.w.age ?? 0;
    if (k < 0.25) return;
    const c = mixc(mul(this.w.skin, 0.42), C.plum, 0.12);
    const c2 = mixc(mul(this.w.skin, 0.52), C.plum, 0.1);
    const arc = (a: [number, number], b: [number, number], bend: number, n = 8): Array<[number, number]> => Array.from({ length: n + 1 }, (_, i) => {
      const v = i / n;
      return [lerp(a[0], b[0], v) + (b[1] - a[1]) * bend * sin(v * PI), lerp(a[1], b[1], v) - (b[0] - a[0]) * bend * sin(v * PI)] as [number, number];
    });
    const sh = 1 - (this.w.shade ?? 0) * 0.6;
    const d1 = mul(c, sh);
    const d2 = mul(c2, sh);
    for (const s of [-1, 1]) {
      this.line(arc([s * 0.165, -0.33], [s * (this.mw + 0.10), this.my - 0.02 - 0.08 * k], s * -0.10), 0.012 + 0.020 * k, d1);
      if (k > 0.35) {
        this.line(arc([s * 0.15, -0.115], [s * 0.43, -0.13], s * 0.16), 0.016 + 0.012 * k, d1);
        for (let i = 0; i < 3; i++) this.line(arc([s * 0.488, 0.05 - i * 0.045], [s * (0.60 + 0.02 * i), 0.13 - i * 0.095], s * 0.06, 5), 0.009 + 0.011 * k, d2);
        this.line(arc([s * 0.05, 0.15], [s * 0.075, 0.30], 0.1 * s, 5), 0.012 + 0.010 * k, d2);
      }
      if (k > 0.7) {
        this.line(arc([s * 0.2, -0.17], [s * 0.42, -0.21], s * 0.18), 0.018, d2);
        this.line(arc([s * (this.mw + 0.02), this.my - 0.03], [s * (this.mw + 0.045), this.my - 0.24], s * 0.12), 0.018, d2);
        for (let i = 0; i < 3; i++) this.line([[s * (0.045 + i * 0.05), this.my + 0.105], [s * (0.048 + i * 0.053), this.my + 0.14], [s * (0.05 + i * 0.056), this.my + 0.175]], 0.011, d2);
      }
    }
    if (k > 0.35) for (let i = 0; i < 3; i++) this.line(arc([-0.34 + 0.05 * i, 0.44 + i * 0.105], [0.32 - 0.03 * i, 0.45 + i * 0.105], 0.035 * (i % 2 ? 1 : -0.6), 12), 0.010 + 0.012 * k, d2);
  }

  /** Small flat marks on the skin: freckles, ash, salt. */
  flecks(n: number, seed: number, spot: (i: number) => [number, number], r: (i: number) => number, c: RGB | ((i: number) => RGB), glow = 0): void {
    const m = this.m;
    const from = m.nv;
    for (let i = 0; i < n; i++) {
      const [x, y] = spot(i);
      const q = r(i);
      const z = this.over(x, y) + 0.008;
      const zx = (this.over(x + 0.02, y) - this.over(x - 0.02, y)) / 0.04;
      const zy = (this.over(x, y + 0.02) - this.over(x, y - 0.02)) / 0.04;
      const l = Math.hypot(zx, zy, 1);
      const v0 = m.nv;
      const col = typeof c === 'function' ? c(i) : c;
      const a = rnd(i, seed) * 3;
      for (let k = 0; k < 5; k++) {
        const e = (k / 5) * TAU + a;
        const dx = cos(e) * q;
        const dy = sin(e) * q * 0.85;
        m.vert([x + dx, y + dy, z + zx * dx + zy * dy], [-zx / l, -zy / l, 1 / l], 0, 0, col, glow, EYE, 0.9, 1, 0);
      }
      for (let k = 1; k < 4; k++) m.tri(v0, v0 + k, v0 + k + 1);
    }
    this.cling(from);
  }

  ears(): void {
    for (const s of [-1, 1]) {
      const x = this.wide(-0.02);
      this.head.ball([s * (x + 0.02), -0.05, -0.1], [0.055, 0.175, 0.1], { c: mixc(this.w.skin, C.rose, 0.16), mat: MAT.skin, g: 0.8, seg: 9 });
      this.head.ball([s * (x + 0.062), -0.03, -0.08], [0.02, 0.1, 0.05], { c: mul(mixc(this.w.skin, C.plum, 0.5), 0.35), mat: MAT.skin, g: 0.8, seg: 6 });
    }
  }
  neck(r = 1): void {
    const v0 = this.m.nv;
    this.head.tube([[0, -0.62, -0.2], [0, -0.95, -0.2], [0, -1.2, -0.17], [0, -1.42, -0.16], [0, -1.62, -0.2]], [[0.42 * r, 0.44 * r], [0.36 * r, 0.385 * r], [0.36 * r, 0.385 * r], [0.40 * r, 0.45 * r], [0.40, 0.44]], { c: (_u, v) => mul(mixc(this.w.skin, C.plum, 0.12), lerp(0.55, 0.8, v)), mat: this.w.gone ? MAT.wax : MAT.skin, seg: 20, g: 0.86 }, false);
    this.root(v0, -1.35, -0.95);
  }
  /** What was built since `from` belongs to the shoulders below y0, to the head above y1, and gives between them. */
  root(from: number, y0: number, y1: number): void {
    const v = this.m.v;
    for (let k = from; k < this.m.nv; k++) v[k * STRIDE + 14] = ramp(y0, y1, v[k * STRIDE + 1]);
  }

  /** A robe or a coat: shoulders and what falls from them. */
  coat(c: RGB, o: { mat?: number; wide?: number; drop?: number; fold?: number; folds?: number; open?: RGB | null; edge?: RGB; w0?: number; paint?: (u: number, v: number, c: RGB) => RGB } = {}): void {
    const k = o.wide ?? 1;
    const d = o.drop ?? 0;
    const pts: P3[] = [];
    const rr: Array<[number, number]> = [];
    for (const [y, a, b] of [[-1.24, 0.42, 0.40], [-1.36, 0.60, 0.47], [-1.5, 0.93, 0.56], [-1.64, 1.24, 0.63], [-1.82, 1.47, 0.68], [-2.08, 1.60, 0.72], [-2.5, 1.66, 0.77], [-3.1, 1.68, 0.80], [-3.9, 1.72, 0.84]] as Array<[number, number, number]>) {
      pts.push([0, y - d * clamp((a - 0.42) / 0.9), -0.17]);
      rr.push([(0.42 + (a - 0.42) * k), b]);
    }
    const open = o.open;
    this.shoulders = pts.map((p, i) => [p[1], rr[i][0], rr[i][1]]);
    this.body.tube(pts, rr, { c: (u, v) => {
      // Round from the side: a quarter of the way is the back or the front.
      const fr = abs(((u + 0.25) % 1) - 0.5);
      let q = mul(c, 0.92 + 0.1 * sin(u * 61) * sin(v * 23));
      if (open && fr < (o.w0 ?? 0.02) + v * 0.05) q = open;
      else if (o.edge && fr < (o.w0 ?? 0.02) + 0.014 + v * 0.055) q = o.edge;
      return o.paint ? o.paint(fr, v, q) : q;
    }, mat: o.mat ?? MAT.coat, fold: o.fold ?? 0.07, folds: o.folds ?? 9, seg: 56, rim: 0.9 }, false);
  }
  private shoulders: Array<[number, number, number]> = [];
  /** A spot on the coat, round from the front, at a height, and that far off it. */
  onCoat(e: number, y: number, off: number): P3 {
    const t = this.shoulders;
    let i = 0;
    while (i + 2 < t.length && y < t[i + 1][0]) i++;
    const k = clamp((t[i][0] - y) / (t[i][0] - t[i + 1][0]));
    return [sin(e) * (lerp(t[i][1], t[i + 1][1], k) + off), y, -0.17 + cos(e) * (lerp(t[i][2], t[i + 1][2], k) + off)];
  }
  /** A band standing round the throat. */
  collar(c: RGB, o: { y?: number; h?: number; r?: number; flare?: number; mat?: number; open?: number } = {}): void {
    const y = o.y ?? -1.32;
    const h = o.h ?? 0.24;
    const r = o.r ?? 0.47;
    const fl = o.flare ?? 0.04;
    const gap = o.open ?? 0;
    for (const inn of [0, 1]) this.web(34, 4, (u, v) => {
      const e = lerp(gap, TAU - gap, u);
      const q = r + fl * (1 - v) + 0.04 * v - inn * 0.03;
      const dip = gap ? 0.1 * exp(-min(u, 1 - u) * 14) : 0;
      return [sin(e) * q, y + h * (1 - v) - 0.05 * cos(e) - dip * (1 - v), -0.17 + cos(e) * q * 0.88];
    }, { c: inn ? mul(c, 0.4) : (_u, v) => mul(c, v < 0.2 ? 1.1 : 0.9), mat: o.mat ?? MAT.cloth, here: (p) => ramp(-1.5, -0.7, p[1]) * 0.7 }, !inn);
  }

  /** Round the skull: `a` from the front (0) round to the back (PI), at a height, that far off it. */
  skull(a: number, y: number, off: number): P3 {
    const s = sin(a);
    const c = cos(a);
    const w = this.wide(min(1.15, y)) + off;
    const f = this.front(min(1.15, y)) + off;
    const b = along(BACK, y, 1) + off;
    return [w * Math.sign(s) * abs(s) ** 0.95, y, c > 0 ? ZC + (f - ZC) * c ** 0.86 : ZC + (b + ZC * 0) * c];
  }
  /**
   * Hair combed over the skull: `edge` says how far down it comes at each way round, `lift` how full it is there, and
   * `part` where on the brow it is parted. Strands are ridges in it, running back from the brow.
   */
  hair(c: RGB, o: { edge: (a: number) => number; lift?: (a: number, v: number) => number; strands?: number; streak?: RGB; part?: boolean; rough?: number; top?: number; here?: (p: P3) => number }): void {
    const n = o.strands ?? 26;
    const rough = o.rough ?? 0.5;
    this.web(60, 10, (u, v) => {
      const a = (u - 0.5) * TAU;
      const top = o.top ?? 1.14;
      const e = o.edge(a) + 0.010 * sin(a * n * 0.9 + 1) + 0.008 * sin(a * n * 2.1);
      const y = lerp(top, e, v ** 0.9);
      const l = (o.lift?.(a, v) ?? 0.1) * sin(min(1, v * 3.2) * PI * 0.5) * (v > 0.78 ? lerp(1, abs(a) < 1.5 ? 0.12 : 0.4, ((v - 0.78) / 0.22) ** 1.5) : 1);
      const st = 0.017 * sin(a * n + sin(v * 5 + a * 3) * 1.6 * rough) + 0.01 * sin(a * n * 2.3 + v * 3);
      const p = this.skull(a, y, l + st * min(1, v * 3));
      if (!o.top) p[1] += (o.lift?.(a, 0) ?? 0.1) * (1 - v) ** 2;
      return p;
    }, { c: (u, v) => {
      const a = (u - 0.5) * TAU;
      const st = sin(a * n + sin(v * 5 + a * 3) * 1.6 * rough);
      const k = 0.72 + 0.3 * st + 0.1 * sin(a * n * 3.1 + v * 8);
      const q = mul(o.streak && st > 0.4 ? mixc(c, o.streak, 0.6) : c, k);
      // It thins into the skin at the brow, and is dark where it is parted.
      const thin = abs(a) < 1.2 ? ramp(0.86, 1, v) * (0.35 + 0.3 * st) : 0;
      return mul(mixc(q, mul(this.w.skin, 0.6), thin), 1 - (o.part ? 0.75 * exp(-((a / (0.02 + 0.03 * v)) ** 2)) : 0));
    }, mat: MAT.hair, rim: 0.9, g: 0.9, here: o.here }, true);
  }
  /** A lock: from one place to another by way of the rest, thinning out. */
  lock(pts: P3[], r: number, c: RGB, o: { flat?: number; end?: number } = {}): void {
    const P: P3[] = [];
    const rr: Array<[number, number]> = [];
    const N = 9;
    for (let i = 0; i <= N; i++) {
      const v = (i / N) * (pts.length - 1);
      const k = min(pts.length - 2, Math.floor(v));
      const q = v - k;
      const p0 = pts[max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[min(pts.length - 1, k + 2)];
      P.push([0, 1, 2].map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * q + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * q * q + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * q ** 3)) as P3);
      const w = r * (0.75 + 0.5 * sin(clamp(i / N + 0.15) * PI)) * (1 - (1 - (o.end ?? 0.12)) * (i / N) ** 2.4);
      rr.push([w * (o.flat ?? 0.62), w]);
    }
    this.head.tube(P, rr, { c: (u, v) => mul(c, 0.72 + 0.32 * sin(u * 38 + v * 3) * (0.7 + 0.3 * v)), mat: MAT.hair, seg: 9, g: 0.85 });
  }
  /** Loose cloth over the head, open at the face: a hood, or a shawl. */
  hood(c: RGB, o: { mat?: number; deep?: number; wide?: number; high?: number; lining?: RGB; rim?: RGB; back?: number; low?: number; slack?: number; peak?: number; join?: number } = {}): (u: number, off?: number) => P3 {
    const { deep = 0.62, wide = 1, high = 1, back = 1.2, low = -1.52, slack = 0.04, peak = 0, join = 0.45 } = o;
    // Round the opening from the left collar over the crown to the right one, and from the rim to the back.
    const shape = (u: number, v: number, inn: number): P3 => {
      const t = (u - 0.5) * 2;
      const a = abs(t);
      const s = Math.sign(t);
      // The rim: over the brow, down beside the cheeks, and in under the chin.
      const e = min(1, a / 0.66) * 2.05;
      const under = clamp((a - 0.66) / 0.34);
      const rx = (sin(min(e, PI / 2)) * 0.9 - 0.1 * ramp(PI / 2, 2.05, e)) * wide;
      let x = lerp(rx, join, smooth(under));
      let y = a < 0.66 ? 0.16 + cos(e) * 1.13 * high + peak * exp(-a * a * 90) : lerp(0.16 + cos(2.05) * 1.13 * high, low, under);
      let z = lerp(deep - 0.22 * ramp(0.2, 1.4, e), 0.24, smooth(under));
      // Back from it: fuller at once, then round behind the skull.
      const k = smooth(clamp(v * 1.05));
      const full = 1 + 0.19 * sin(clamp(v * 1.6) * PI * 0.5) - 0.02;
      const round = sqrt(max(0, 1 - k ** 2.6));
      x = x * full * lerp(1, 0, 1 - max(round, under * 0.9 + 0.1 * round)) + 0;
      y = lerp(y + 0.05 * sin(v * PI) * (1 - under), lerp(0.12, y, under * 0.8 + 0.2), 1 - round);
      z = lerp(z, -back + 0.25 * under, k);
      // Folds, deeper where it is gathered at the throat.
      const f = slack * (sin(t * 17 + v * 7) + 0.6 * sin(t * 31 - v * 5)) * (0.35 + under + v * 0.5);
      const n = 1 - inn * 0.05;
      return [s * (x + f) * n, (y - 0.1) * n + 0.1 + f * 0.5 * (1 - under), z + (v < 0.04 ? 0.05 : 0) - inn * 0.012];
    };
    const mat = o.mat ?? MAT.cloth;
    const here = (p: P3): number => ramp(-1.55, -0.55, p[1]);
    this.web(54, 12, (u, v) => shape(u, v, 0), { c: (u, v) => {
      const t = abs(u - 0.5) * 2;
      if (o.rim && v < 0.07) return o.rim;
      return mul(c, 0.86 + 0.16 * sin((u - 0.5) * 34 + v * 7) - 0.12 * ramp(0.7, 1, t));
    }, mat, rim: 1.1, here });
    this.web(54, 6, (u, v) => shape(u, v * v * 0.8, 1), { c: (_u, v) => (v < 0.1 ? mul(o.rim ?? c, 0.75) : mul(o.lining ?? mul(c, 0.5), lerp(0.85, 0.12, clamp(v * 1.7)))), mat, rim: 0.5, here }, true);
    // Its hem, rolled: the edge of it can be seen from either side.
    const v0 = this.m.nv;
    this.head.tube(Array.from({ length: 41 }, (_, i) => shape(0.06 + 0.88 * (i / 40), 0.01, 0)), [0.026], { c: mul(o.rim ?? c, 1.05), mat, seg: 6, g: 0.8, rim: 1.2 }, false);
    this.root(v0, -1.55, -0.55);
    return (u, off = 0) => { const p = shape(u, 0.02, 0); return [p[0] * (1 + off), p[1], p[2] + off]; };
  }
  /** Round rims, a bridge, and arms to the ears. */
  glasses(c: RGB, r = 0.175): void {
    const v0 = this.m.nv;
    for (const s of [-1, 1]) {
      const x0 = s * (EX + 0.008);
      const z = max(this.over(x0, EY - r), this.over(x0 - s * r * 0.6, EY - r * 0.7), this.over(x0, EY + r)) + 0.035;
      const ring: P3[] = [];
      for (let i = 0; i <= 24; i++) {
        const e = (i / 24) * TAU;
        const x = x0 + cos(e) * r;
        ring.push([x, EY + 0.0 + sin(e) * r * 0.94, z - 0.3 * max(0, abs(x) - 0.3)]);
      }
      this.head.tube(ring, [0.0145], { c, mat: MAT.metal, seg: 6, g: 0.7, glow: 0.12 }, false);
      this.head.rod([[x0 + s * r, EY + 0.04, z - 0.3 * max(0, abs(x0 + s * r) - 0.3)], [s * (this.wide(0) + 0.05), 0.07, 0.1], [s * (this.wide(0) + 0.05), 0.05, -0.15]], 0.0125, { c, mat: MAT.metal });
    }
    const zb = this.over(0, 0.06) + 0.03;
    this.head.rod([[-EX + r, EY + 0.03, zb + 0.02], [0, EY + 0.075, zb + 0.05], [EX - r, EY + 0.03, zb + 0.02]], 0.014, { c, mat: MAT.metal });
    void v0;
  }
  /** Where a tear goes: from the lid, round the cheek, to the jaw. */
  tears(): void {
    const { m } = this;
    for (const s of [-1, 1]) {
      const v0 = m.nv;
      const N = 26;
      for (let i = 0; i <= N; i++) {
        const v = i / N;
        const y = lerp(-0.045, -0.99, v);
        const x = s * (EX + 0.05 + 0.075 * sin(v * 2.4) - 0.13 * v * v);
        const z = this.over(x, y) + 0.012;
        for (const e of [-1, 1]) {
          const xx = x + e * 0.066;
          m.vert([xx, y, this.over(xx, y) * 0.5 + z * 0.5 + 0.004], [e * 0.5, 0.1, 0.86], e, v, mixc(C.frost, C.paper, 0.5), 0, TEAR, 0, 1, s);
          this.skin.push([x, y, y < this.my ? 1 : 0]);
        }
      }
      for (let i = 0; i < N; i++) { const a = v0 + i * 2; m.tri(a, a + 2, a + 1); m.tri(a + 1, a + 2, a + 3); }
    }
  }
  /** Where each corner of the skin goes, for each thing a face does. */
  static move(k: Move, x: number, y: number, low: 0 | 1, mw: number, my: number, out: P3): P3 {
    const a = abs(x);
    const s = Math.sign(x);
    out[0] = out[1] = out[2] = 0;
    if (k === 'jaw') {
      if (low) {
        const on = max(0, 1 - (x / (mw * 0.98)) ** 2) ** 0.55;
        const d = clamp((my - y) / 0.13);
        const broad = exp(-((a / (0.36 + 0.55 * clamp((my - y) / 0.5))) ** 2.6));
        const j = lerp(on, max(broad, on * 0.4), smooth(d));
        out[1] = -0.235 * j;
        out[2] = -0.05 * j;
        out[1] -= 0.062 * bump(a - mw, y - my, 0.1, 0.1) * (1 - 0.6 * smooth(d));
      } else {
        out[1] = 0.026 * max(0, 1 - (x / mw) ** 2) * clamp(1 - (y - my) / 0.2) - 0.062 * bump(a - mw, y - my, 0.1, 0.1);
        out[0] = -s * 0.012 * bump(a - 0.4, y - my - 0.1, 0.2, 0.25);
      }
    } else if (k === 'smile') {
      const c = bump(a - mw * 1.05, y - my, 0.13, 0.13);
      const mid = bump(x, y - my, 0.13, 0.07);
      const ch = bump(a - 0.4, y + 0.21, 0.17, 0.14);
      out[0] = s * 0.064 * c;
      out[1] = 0.070 * c - 0.012 * mid + 0.035 * ch;
      out[2] = -0.022 * c + 0.05 * ch - 0.012 * mid;
    } else if (k === 'frown') {
      const c = bump(a - mw * 1.05, y - my, 0.12, 0.12);
      out[1] = -0.062 * c + 0.016 * bump(x, y - my, 0.12, 0.08);
      out[0] = -s * 0.012 * c;
      out[2] = 0.02 * bump(x, y - my + 0.07, 0.15, 0.05) + 0.02 * bump(x, y - my + 0.3, 0.12, 0.08);
    } else if (k === 'round') {
      const c = bump(x, y - my, 0.29, 0.15);
      out[0] = -x * 0.5 * c;
      out[2] = 0.075 * bump(x, y - my, 0.2, 0.13);
      if (low) out[1] = -0.035 * max(0, 1 - (x / mw) ** 2) * clamp(1 - (my - y) / 0.25);
      else out[1] = 0.03 * max(0, 1 - (x / mw) ** 2) * clamp(1 - (y - my) / 0.2);
    } else if (k === 'up') {
      out[1] = 0.085 * bump(a - 0.27, y - 0.3, 0.34, 0.2);
    } else if (k === 'grief') {
      // The inner ends go up, the outer ones down: the oldest sign there is.
      out[1] = 0.10 * bump(a - 0.09, y - 0.27, 0.115, 0.16) - 0.045 * bump(a - 0.45, y - 0.24, 0.14, 0.13);
      out[0] = -s * 0.016 * bump(a - 0.12, y - 0.25, 0.1, 0.1);
      out[2] = 0.018 * bump(x, y - 0.33, 0.1, 0.07);
    } else if (k === 'knit') {
      out[1] = -0.062 * bump(a - 0.12, y - 0.23, 0.13, 0.11);
      out[0] = -s * 0.03 * bump(a - 0.13, y - 0.23, 0.12, 0.1);
      out[2] = 0.014 * bump(x, y - 0.2, 0.09, 0.07);
    } else if (k === 'squint') {
      out[1] = 0.022 * bump(a - 0.32, y + 0.12, 0.16, 0.07);
      out[2] = 0.022 * bump(a - 0.32, y + 0.12, 0.16, 0.06);
    }
    return out;
  }
}
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

function normals(v: Float32Array, ix: Uint32Array, v0: number, v1: number, i0: number, i1: number): void {
  for (let k = v0; k < v1; k++) v[k * STRIDE + 3] = v[k * STRIDE + 4] = v[k * STRIDE + 5] = 0;
  for (let t = i0; t < i1; t += 3) {
    const a = ix[t] * STRIDE, b = ix[t + 1] * STRIDE, c = ix[t + 2] * STRIDE;
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2];
    const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const q of [a, b, c]) { v[q + 3] += nx; v[q + 4] += ny; v[q + 5] += nz; }
  }
  for (let k = v0; k < v1; k++) {
    const o = k * STRIDE + 3;
    const l = sqrt(v[o] ** 2 + v[o + 1] ** 2 + v[o + 2] ** 2) || 1;
    v[o] /= l; v[o + 1] /= l; v[o + 2] /= l;
  }
}

// ---------------------------------------------------------------- made

const STILL = { blink: 0, wide: 0, squint: 0, grief: 0, knit: 0, lookx: 0, looky: 0, smile: 0, up: 0 };

/** Build someone. (A few hundredths of a second, once.) */
export const buildBust = (w: Who): Bust => atOnce(bustSteps(w));
/** The same a piece at a time: it is long enough work to hold up a frame, or several. */
export function* bustSteps(w: Who): Steps<Bust> {
  const s = new Sculpt(w);
  const m = s.m;
  const face = !w.bare;
  w.wear(s);
  unseen(m);
  yield;
  const from = m.nv;
  let eyes0 = m.nv;
  if (face) {
    if (w.gone !== 'blank') {
      s.skin.length = 0;
      s.mask();
      yield;
      s.mouth();
      yield;
      if (!w.gone) {
        s.years();
        yield;
        s.brows();
        yield;
        w.marks?.(s);
      }
    } else s.mask();
    yield;
    eyes0 = m.nv;
    if (!w.gone) s.eyes(STILL);
  }
  if (w.live) w.live(s, {});
  const to = m.nv;
  const solid = m.ni;
  if (face && !w.gone) s.tears();
  const moves: Bust['moves'] = {};
  const rest = m.v.slice(from * STRIDE, to * STRIDE);
  if (face && w.gone !== 'blank') for (const k of MOVES) {
    yield;
    const at: number[] = [];
    const d: number[] = [];
    if (k === 'blink' || k === 'wide' || k === 'lookx' || k === 'looky') void 0;
    else {
      // The skin, moved, and which way it then looks.
      const v = m.v.slice(0, eyes0 * STRIDE);
      const q: P3 = [0, 0, 0];
      let any = false;
      for (let i = 0; i < eyes0 - from; i++) {
        const [x, y, low] = s.skin[i];
        Sculpt.move(k, x, y, low, s.mw, s.my, q);
        const o = (from + i) * STRIDE;
        if (abs(q[0]) + abs(q[1]) + abs(q[2]) > 1e-4) any = true;
        v[o] += q[0]; v[o + 1] += q[1]; v[o + 2] += q[2];
      }
      if (any) {
        s.settle(v);
        for (let i = from; i < eyes0; i++) diff(m.v, v, i, i, at, d, from);
      }
    }
    if (!w.gone && k !== 'jaw' && k !== 'frown' && k !== 'round') {
      // The eyes, built again as they would be.
      const e = new Sculpt(w, 0.074, 1500);
      e.eyes({ ...STILL, [k]: 1 });
      for (let i = 0; i < e.m.nv; i++) diff(m.v, e.m.v, eyes0 + i, i, at, d, from);
    }
    if (at.length) moves[k] = { at: new Uint32Array(at), d: new Float32Array(d) };
  }
  if (w.live) for (const k of MOVES) {
    yield;
    const at: number[] = [];
    const d: number[] = [];
    const e = new Sculpt(w, 0.074, 900);
    w.live(e, { [k]: 1 });
    for (let i = 0; i < e.m.nv; i++) diff(m.v, e.m.v, from + i, i, at, d, from);
    if (at.length) moves[k] = { at: new Uint32Array(at), d: new Float32Array(d) };
  }
  return {
    v: m.v.slice(0, m.nv * STRIDE), i: m.i.slice(0, m.ni), nv: m.nv, solid, tears: m.ni - solid, from, to, rest, moves,
    mood: w.mood ?? {}, kind: w.kind ?? (w.gone ? 'gone' : 'face'), give: w.give ?? 1,
  };
}
/** Whatever is behind the head and looks at the wall, or is turned away behind it, can never be seen: it is let go. */
function unseen(m: Mesh): void {
  const { v, i } = m;
  let n = 0;
  for (let t = 0; t < m.ni; t += 3) {
    let z = 0, y = 0, nz = 0, x = 0;
    for (let k = 0; k < 3; k++) {
      const o = i[t + k] * STRIDE;
      x = max(x, abs(v[o])); y = max(y, v[o + 1]); z += v[o + 2] / 3; nz += abs(v[o + 5]) / 3;
    }
    if (z < -0.42 && y < 0.95 && nz > 0.42 && x < (y < -1.4 ? 1.4 : 0.8)) continue;
    i[n++] = i[t]; i[n++] = i[t + 1]; i[n++] = i[t + 2];
  }
  m.ni = n;
}
function diff(a: Float32Array, b: Float32Array, i: number, j: number, at: number[], d: number[], from: number): void {
  let big = 0;
  for (let k = 0; k < 6; k++) big = max(big, abs(b[j * STRIDE + k] - a[i * STRIDE + k]) * (k < 3 ? 10 : 1));
  if (big < 0.006) return;
  at.push((i - from) * STRIDE);
  for (let k = 0; k < 6; k++) d.push(b[j * STRIDE + k] - a[i * STRIDE + k]);
}

/** What each look asks of a face. */
export const LOOK: Record<Expr, Mood & { bow?: number; roll?: number }> = {
  calm: { frown: 0.2 },
  smile: { smile: 0.85, squint: 0.55, up: 0.25, bow: 0.02, roll: 0.05 },
  sad: { grief: 1, frown: 0.85, looky: -0.55, blink: 0.12, bow: 0.13, roll: -0.045 },
  shock: { up: 1, wide: 1, jaw: 0.52, round: 0.62, frown: 0.5, grief: 0.3, bow: -0.06 },
  sing: { round: 0.8, jaw: 0.55, grief: 0.45, blink: 0.4, looky: 0.3, bow: -0.13, roll: 0.03 },
  blank: {},
};

export type { Who };
export type BustKey = PortraitKey | 'dace:gone';
