// What more than one head in Vell wears or is made of: skins, ways hair grows and is put up, shawls, caps, beards. The people
// themselves are in bustfolk.ts (everyone the story knows by name) and in crowd*.ts (everyone it meets once).

import { MAT, P3, RGB } from './gl';
import { C, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd } from './cast3';
import type { Sculpt } from './bust';

const { sin, cos, abs, max, min, exp, PI } = Math;

export const BONE = mul(C.bone, 0.94);
export const FAIR = mixc(BONE, C.rose, 0.10);
export const WARM = mixc(BONE, C.brass, 0.24);
export const CLOAK: RGB = [0.20, 0.27, 0.56];
/** Where hair stops: low at the back, over the ears, and up at the brow. */
export const edge = (brow: number, side: number, nape: number, sideAt = 1.35) => (a: number): number => {
  const q = abs(a);
  return q < sideAt ? lerp(brow, side, ramp(0.55, sideAt, q)) : lerp(side, nape, ramp(sideAt, 2.5, q));
};
/** Parted in the middle, and drawn to either side. */
export const parted = (mid: number, side: number, nape: number) => (a: number): number => {
  const q = abs(a);
  return q < 1.45 ? lerp(mid, side, (q / 1.45) ** 1.35) : lerp(side, nape, ramp(1.45, 2.5, q));
};
/** A wound knot of hair: rings of it, one on another. */
export function bun(s: Sculpt, at: P3, r: number, c: RGB): void {
  s.head.ball(at, [r, r * 0.92, r * 0.9], { c: (u, v) => mul(c, 0.7 + 0.35 * sin(u * 26 + v * 13)), mat: MAT.hair, seg: 13, g: 0.85 });
  for (let i = 0; i < 3; i++) {
    const pts: P3[] = [];
    for (let k = 0; k <= 16; k++) {
      const e = (k / 16) * TAU;
      const t = 0.35 + i * 0.95;
      pts.push([at[0] + cos(e) * r * 0.98, at[1] + sin(e) * r * 0.9 * cos(t) + 0.02, at[2] + sin(e) * r * 0.92 * sin(t) + 0.03]);
    }
    s.head.tube(pts, [r * 0.2], { c: (u, v) => mul(c, 0.72 + 0.4 * sin(v * 44 + u * 6)), mat: MAT.hair, seg: 6, g: 0.85 }, false);
  }
}
/** Hair combed straight back from the brow. */
export const combed = (y: number, side = 0.02) => ({ edge: edge(y, side, -0.72), lift: (a: number, v: number): number => 0.075 + 0.05 * v * abs(sin(a)) });
export function buttons(s: Sculpt, x: number, y0: number, n: number, c: RGB, r = 0.045): void {
  for (let i = 0; i < n; i++) s.body.ball([x, y0 - i * 0.42, 0.62 + 0.02 * i], r, { c, mat: MAT.metal, seg: 7, g: 0.7 });
}
/** A shawl or scarf crossed on the breast. */
export function crossed(s: Sculpt, c: RGB, edgeC: RGB, o: { y?: number; mat?: number; pin?: RGB } = {}): void {
  const y0 = o.y ?? -1.22;
  for (const q of [1, -1]) s.web(14, 8, (u, v) => {
    // From behind the shoulder, over it, and down to the other side.
    const e = lerp(2.5, -0.55, u) * q;
    const r = lerp(0.52, 1.02 + 0.42 * abs(sin(e)), v);
    const d = clamp((0.9 - abs(e)) / 1.4);
    const yy = y0 - v * (0.44 + 0.14 * sin(e * 3)) - 0.95 * d * d - 0.05 * sin(u * 23 + v * 6);
    return [sin(e) * r * 1.12, yy, -0.17 + cos(e) * (r * 0.72 + 0.10) + (q > 0 ? 0.06 : 0.02) + 0.03 * sin(v * 12 + u * 9)];
  }, { c: (u, v) => (v > 0.9 ? edgeC : mul(c, 0.82 + 0.16 * sin(v * 15 + u * 8))), mat: o.mat ?? MAT.cloth, here: () => 0.04, rim: 1 }, q > 0);
  if (o.pin) {
    s.body.ball([0.03, y0 - 0.86, 0.74], [0.085, 0.085, 0.04], { c: o.pin, mat: MAT.metal, seg: 9, g: 0.6, glow: 0.15 });
    s.body.rod([[-0.13, y0 - 0.93, 0.75], [0.19, y0 - 0.77, 0.75]], 0.014, { c: o.pin, mat: MAT.metal });
  }
}
/** A hand and forearm made of glass, fingers up. */
export function glassHand(s: Sculpt, at: P3, k: number, side: number): void {
  const sk = { c: (u: number, v: number): RGB => mixc(C.frost, C.lilac, 0.3 + 0.3 * sin(u * 9 + v * 7)), mat: MAT.glass, glow: 0.1, rim: 2.2 };
  s.body.tube([[at[0] - side * 0.22 * k, at[1] - 1.35 * k, at[2] - 0.08], [at[0] - side * 0.1 * k, at[1] - 0.6 * k, at[2]], [at[0], at[1] - 0.18 * k, at[2]]], [0.2 * k, 0.16 * k, 0.105 * k], { ...sk, seg: 12 }, false);
  s.body.ball([at[0] + side * 0.01, at[1], at[2]], [0.15 * k, 0.2 * k, 0.085 * k], { ...sk, seg: 11 });
  for (let i = 0; i < 4; i++) {
    const x = at[0] + (i - 1.5) * 0.083 * k;
    const h = [0.30, 0.37, 0.35, 0.26][i] * k;
    const bend = 0.05 + 0.03 * i;
    s.body.tube([[x, at[1] + 0.12 * k, at[2]], [x + side * 0.01, at[1] + 0.12 * k + h * 0.55, at[2] + 0.03], [x + side * 0.03, at[1] + 0.12 * k + h, at[2] + bend + 0.03]], [0.042 * k, 0.037 * k, 0.018 * k], { ...sk, seg: 7 });
  }
  s.body.tube([[at[0] + side * 0.12 * k, at[1] - 0.06 * k, at[2] + 0.02], [at[0] + side * 0.22 * k, at[1] + 0.08 * k, at[2] + 0.07], [at[0] + side * 0.23 * k, at[1] + 0.21 * k, at[2] + 0.1]], [0.05 * k, 0.043 * k, 0.02 * k], { ...sk, seg: 7 });
}


/** A knitted cap, its band turned up. */
export function knit(s: Sculpt, c: RGB, band: RGB, y0: number): void {
  s.web(48, 9, (u, v) => {
    const a = (u - 0.5) * TAU;
    const y1 = y0 + 0.06 - 0.06 * abs(a) / PI;
    const p = s.skull(a, y1, 0.13);
    const e = v * PI * 0.5;
    const slump = 0.05 * sin(v * 9 + a) * sin(v * PI);
    return [p[0] * sin(e) ** 0.8 * (1 + slump), y1 + (1.50 - y1) * cos(e) + 0.02 * sin(a * 3) * (1 - v), (p[2] + 0.12) * sin(e) ** 0.8 * (1 + slump) - 0.12 - 0.1 * (1 - v)];
  }, { c: (u, v) => mul(c, 0.78 + 0.18 * sin(u * 48 * PI) + 0.05 * sin(v * 40)), mat: MAT.cloth, rim: 1 }, true);
  s.web(56, 5, (u, v) => {
    const a = (u - 0.5) * TAU;
    const e = (v - 0.5) * 2;
    return s.skull(a, y0 + 0.13 + 0.15 * -e + 0.05 * cos(a), 0.135 + 0.055 * (1 - e * e));
  }, { c: (u, v) => mul(band, 0.7 + 0.28 * sin(u * 56 * PI) * (0.6 + 0.4 * sin(v * PI))), mat: MAT.cloth, rim: 1 }, true);
}

/** A gardener's flat cap, its peak worn shiny. */
export function flatcap(s: Sculpt, c: RGB): void {
  s.head.ball([0, 0.88, -0.1], [0.92, 0.42, 1.04], { c: (u, v) => mul(c, 0.72 + 0.08 * sin(u * 70) + 0.08 * sin(v * 50)), mat: MAT.coat, seg: 22, rim: 1.1 }, undefined, (n) => [n[0], n[1] * (n[1] < 0 ? 0.62 : 0.9) + 0.14 * max(0, n[2]) * (n[1] > 0 ? 0.5 : -0.6), n[2]]);
  s.web(20, 5, (u, v) => { const a = (u - 0.5) * 2.3; const r = 0.84 + 0.36 * v * max(0, cos(a * 0.95)); return [sin(a) * min(r, 0.86) , 0.72 - 0.16 * v - 0.05 * a * a, -0.1 + cos(a) * (r + 0.1)]; }, { c: (_u, v) => mul(c, v > 0.8 ? 0.85 : 0.55), mat: MAT.coat, rim: 1.1 });
  s.head.ball([0, 1.3, -0.12], 0.05, { c: mul(c, 0.6), mat: MAT.cloth, seg: 6 });
}

/** A moustache, lying over the lip: two sweeps of it, moving as the lip does. */
export function moustache(s: Sculpt, c: RGB, k: number): void {
  for (const q of [-1, 1]) {
    const from = s.m.nv;
    s.web(10, 4, (u, v) => {
      const x = lerp(0.0, 0.33 * (0.7 + 0.3 * k), u);
      const top = s.my + 0.155 - 0.05 * u - 0.09 * u * u;
      const y = top - v * (0.05 + 0.085 * k * sin(clamp(u * 0.9 + 0.25) * PI)) - 0.045 * u ** 3;
      return [q * x, y, s.over(q * x, y) + 0.012 + 0.075 * k * sin(v * PI) * (1 - u * 0.6)];
    }, { c: (u, v) => mul(c, 0.78 + 0.28 * sin(u * 26 - v * 6)), mat: MAT.hair, g: 0.7, rim: 0.7 }, q < 0);
    s.cling(from, 0);
  }
}

/** A beard: from ear to ear, and as long as he has been waiting. */
export function beard(s: Sculpt, c: RGB, long: number): void {
  const from = s.m.nv;
  s.web(34, 14, (u, v) => {
    const t = (u - 0.5) * 2;
    const a = abs(t);
    const e = t * 1.38;
    // Its upper edge goes down from the ear, along the cheek, and under the lip.
    const y0 = lerp(s.my - 0.125, -0.12, a ** 2.4);
    const y = y0 - v ** 0.9 * lerp(0.55 + 0.8 * long, 0.42 + 0.25 * long, a);
    const chin = -1.02;
    const p = s.at(e, max(y, chin));
    const k = max(0, chin - y);
    const n = 0.02 + 0.13 * sin(min(1, v * 1.7) * PI * 0.5) * (1 - 0.45 * a) + 0.025 * sin(t * 30 + v * 8) * (0.3 + v);
    const q = 1 - 0.75 * clamp(k / (0.35 + 0.75 * long)) ** 0.8;
    return [(p[0] + sin(e) * n) * q + 0.03 * sin(v * 9 + t * 11) * v, p[1] - k, lerp(p[2] + cos(e) * n, 0.55, clamp(k * 1.4))];
  }, { c: (u, v) => mul(c, (0.78 + 0.26 * sin((u - 0.5) * 60 + v * 9)) * (1 - 0.22 * v)), mat: MAT.hair, rim: 0.9, g: 0.85 });
  s.cling(from, 1);
}
