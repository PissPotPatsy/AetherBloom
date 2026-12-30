// Faces met once, on the river and in the Row: see bustfolk.ts for how a head is described.

import { MAT, P3, RGB } from './gl';
import type { Sculpt, Who } from './bust';
import type { RiverFolk } from './cue';
import { BONE, FAIR, combed, crossed, edge, parted } from './bustkit';
import { C, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd, smooth } from './cast3';

const { sin, cos, abs, max, min, sqrt, PI } = Math;

// Skins the river is made of, besides the pale ones.
const TAN: RGB = [0.50, 0.32, 0.21];
const BROWN: RGB = [0.33, 0.185, 0.115];
const DEEP: RGB = [0.205, 0.112, 0.074];
/** A clerk's green eyeshade. */
const EYESHADE: RGB = [0.07, 0.26, 0.13];
/** Black hair, and warmer than ink. */
const JET: RGB = [0.030, 0.023, 0.026];

/** What teeth there are: hung behind the upper lip, seen when the mouth opens. Each is where, how wide, how long, and how yellow. */
function teeth(s: Sculpt, list: Array<[number, number, number, number]>): void {
  for (const [x, w, h, old] of list) {
    const from = s.m.nv;
    s.web(2, 2, (u, v) => { const q = x + (u - 0.5) * w * (1 - 0.15 * v); return [q, s.my + 0.012 - v * h, s.over(q, s.my) - 0.03 - 0.01 * abs(u - 0.5)]; }, { c: mul(mixc(C.paper, C.brass, old), 0.62 - 0.25 * old), mat: 17, g: 1, rim: 0 });
    s.cling(from, 0);
  }
}
/** The skin at the outer corner of a deep-set eye, brought out over the white: on dark skin the white would show past it. */
function corners(s: Sculpt): void {
  const hw = 0.176 * (s.w.big ?? 1), ex = 0.292, ey = 0.03, R = 0.27;
  const c = mul(mixc(s.w.skin, mul(C.plum, 0.6), 0.25), 1 - 0.6 * (s.w.shade ?? 0));
  const zc = s.over(ex, ey) + 0.088 - R;
  for (const q of [-1, 1]) {
    const from = s.m.nv;
    s.web(5, 6, (u, v) => {
      const x = ex + hw * lerp(0.97, 1.34, u), y = ey + lerp(0.13, -0.10, v);
      const ball = zc + sqrt(max(0.0001, R * R - (x - ex) ** 2 - (y - ey) ** 2));
      const rim = min(1, u * 4) * min(1, (1 - u) * 3) * min(1, min(v, 1 - v) * 5);
      return [q * x, y, max(s.over(q * x, y) + 0.004 * rim - 0.004, u < 0.5 ? ball + 0.008 : -9)];
    }, { c, mat: MAT.skin, g: 0.86 }, q < 0);
    s.cling(from, 0);
  }
}
/** A close cap, over the skull from `y0` up, `off` clear of it, its top at `top`. */
function closeCap(s: Sculpt, c: (u: number, v: number) => RGB, o: { y0: number; back?: number; off: number; top: number; mat?: number; rows?: number }): void {
  s.web(44, o.rows ?? 9, (u, v) => {
    const a = (u - 0.5) * TAU;
    const y1 = lerp(o.y0, o.back ?? o.y0, 0.5 - 0.5 * cos(a));
    const p = s.skull(a, y1, o.off);
    const e = v * PI * 0.5;
    const k = sin(e) ** 0.72;
    return [p[0] * k, y1 + (o.top - y1) * cos(e), (p[2] + 0.12) * k - 0.12];
  }, { c, mat: o.mat ?? MAT.cloth, rim: 1 }, true);
}
/** A cloth wound round the throat, and knotted. */
function kerchief(s: Sculpt, c: RGB, o: { r?: number; fat?: number; y?: number; ends?: number } = {}): void {
  const { r = 0.55, fat = 0.11, y = -1.25, ends = 0.5 } = o;
  const pts: P3[] = [];
  for (let i = 0; i <= 22; i++) { const e = (i / 22) * TAU; pts.push([sin(e) * r, y - 0.08 * cos(e) + 0.02 * sin(e * 4), -0.12 + cos(e) * r * 0.9]); }
  s.body.tube(pts, [fat], { c: (u, v) => mul(c, 0.8 + 0.17 * sin(u * 17 + v * 26)), mat: MAT.cloth, seg: 9, g: 0.9 }, false);
  if (!ends) return;
  const z = -0.12 + r * 0.9;
  s.body.ball([0.02, y - 0.12, z + 0.08], [0.11, 0.1, 0.08], { c: mul(c, 0.9), mat: MAT.cloth, seg: 8 });
  for (const [x, l] of [[-0.1, ends], [0.13, ends * 0.8]]) s.body.strip([[x * 0.4, y - 0.14, z + 0.08], [x, y - 0.34, z + 0.2], [x * 1.8, y - 0.36 - l, z + 0.32]], [0.09, 0.19, 0.06], [1, 0, 0], { c: (_u, v) => mul(c, 0.86 - 0.16 * v), mat: MAT.cloth });
}
/** A moth, settled on something round: `at` is where, `out` which way is away from it, `turn` which way it has crept. */
function moth(s: Sculpt, on: 'head' | 'body', at: P3, out: P3, k: number, turn: number): void {
  const l = Math.hypot(...out) || 1;
  const n: P3 = [out[0] / l, out[1] / l, out[2] / l];
  const r0 = Math.hypot(n[2], n[0]) || 1;
  const R: P3 = [n[2] / r0, 0, -n[0] / r0];
  const U: P3 = [n[1] * R[2] - n[2] * R[1], n[2] * R[0] - n[0] * R[2], n[0] * R[1] - n[1] * R[0]];
  const to = (x: number, y: number, z: number): P3 => {
    const a = (x * cos(turn) + y * sin(turn)) * k, b = (y * cos(turn) - x * sin(turn)) * k;
    return [0, 1, 2].map((d) => at[d] + R[d] * a + U[d] * b + n[d] * z * k) as P3;
  };
  // Behind, the small wing; over it the long one, its edge scalloped and an eye in it.
  for (const q of [-1, 1]) for (const [a0, a1, len, z] of [[1.7, 2.9, 0.15, 0.02], [0.75, 2.0, 0.23, 0.035]]) s.web(6, 3, (u, v) => {
    const e = lerp(a0, a1, u);
    const d = v * len * (0.75 + 0.35 * sin(u * PI) ** 0.6 + 0.04 * sin(u * 18)) * (a0 < 1 ? 1.15 - 0.35 * u : 1);
    return to(q * sin(e) * d, 0.03 + cos(e) * d, z + 0.05 * v);
  }, { c: (u, v) => (v > 0.5 && v < 0.8 ? mul(mixc(C.dust, C.brass, 0.45), 0.8) : mul(mixc(C.paper, C.brass, 0.12), 0.95 - 0.15 * sin(u * 9))), mat: MAT.cloth, g: 0.45, glow: 0.14, rim: 0.4, here: on === 'body' ? () => 0 : undefined }, q > 0);
  s[on].tube([to(0, 0.09, 0.05), to(0, 0.05, 0.07), to(0, -0.05, 0.065), to(0, -0.13, 0.05)], [0.02 * k, 0.035 * k, 0.035 * k, 0.012 * k], { c: C.bone, mat: MAT.hair, seg: 7, g: 0.5 });
  for (const q of [-1, 1]) s[on].rod([to(q * 0.01, 0.09, 0.06), to(q * 0.07, 0.17, 0.08)], 0.006 * k, { c: C.bone, mat: MAT.hair });
}
/** A fish on a string, head up. */
function fish(s: Sculpt, at: P3, l: number, c: RGB): void {
  s.body.tube([[at[0], at[1], at[2]], [at[0], at[1] - 0.12 * l, at[2] + 0.02], [at[0] + 0.01, at[1] - 0.45 * l, at[2] + 0.03], [at[0], at[1] - 0.85 * l, at[2] + 0.02], [at[0], at[1] - 0.95 * l, at[2]]], [[0.02 * l, 0.02 * l], [0.13 * l, 0.07 * l], [0.17 * l, 0.09 * l], [0.05 * l, 0.03 * l], [0.03 * l, 0.02 * l]], { c: (u, v) => mixc(mul(c, 0.6 + 0.25 * sin(v * 60)), C.paper, 0.35 * ramp(0.2, 0.9, sin(u * TAU))), mat: MAT.glass, seg: 11, g: 0.6, rim: 1.4 });
  s.body.strip([[at[0], at[1] - 0.9 * l, at[2]], [at[0], at[1] - 1.18 * l, at[2] + 0.02]], [0.05 * l, 0.28 * l], [1, 0, 0], { c: mul(c, 0.6), mat: MAT.glass, g: 0.6 });
  s.body.ball([at[0] + 0.05 * l, at[1] - 0.14 * l, at[2] + 0.075 * l], 0.022 * l, { c: C.black, mat: MAT.glass, seg: 5, g: 0.5 });
}

export const RIVER: Record<RiverFolk, Who> = {
  // Thirteen, and quick with it. Plum hair cut straight across by herself, the glare-glasses pushed up on her cap, and what
  // she has cut out of the shades all over her.
  prentice: {
    skin: mixc(FAIR, C.brass, 0.10), temple: 1.0, cheek: 1.16, jaw: 1.0, chin: 0.78, gaunt: 0, ridge: 0.4, brow: mul(C.plum, 0.32), thick: 1.0, browY: 0.02, slope: 0.0, eye: mul(C.brass, 0.8), open: 0.95, big: 1.12, cant: 0.45,
    nose: 0.74, noseW: 1.0, tip: 1.3, mouth: 0.92, full: 0.92, blush: 0.9, small: 0.87, mood: { smile: 0.2, up: 0.1 },
    wear: (s) => {
      s.coat(mul(C.slate, 1.15), { wide: 0.82, edge: C.dust, open: mul(C.bone, 0.55), w0: 0.03 });
      s.neck(0.82);
      s.collar(C.dust, { h: 0.2, r: 0.45, flare: 0.12, open: 0.4 });
      const h = mixc(mul(C.plum, 0.6), C.rose, 0.08);
      s.hair(h, { edge: edge(0.40, -0.52, -0.72, 1.05), lift: (a, v) => 0.12 + 0.09 * v * abs(sin(a)), strands: 22, streak: mul(C.plum, 0.95), rough: 0.35, top: 0.9 });
      const cap = mul(C.slate, 1.3);
      closeCap(s, (u, v) => (v > 0.73 && v < 0.83 ? mul(C.brass, 0.5) : mul(cap, (v > 0.92 ? 1.2 : 0.8) + 0.07 * sin(u * 50))), { y0: 0.64, back: 0.34, off: 0.17, top: 1.38, mat: MAT.coat, rows: 14 });
      // The two dark rounds she looks at a flame through.
      for (const q of [-1, 1]) {
        s.head.ball([q * 0.2, 0.8, 0.86], [0.15, 0.15, 0.07], { c: mul(C.teal, 0.22), mat: MAT.glass, seg: 11, g: 0.5, rim: 1.6 });
        s.head.tube(Array.from({ length: 17 }, (_, i) => { const e = (i / 16) * TAU; return [q * 0.2 + cos(e) * 0.16, 0.8 + sin(e) * 0.16, 0.86 - 0.05 * q * cos(e)] as P3; }), [0.034], { c: C.brass, mat: MAT.metal, seg: 6, g: 0.6 }, false);
      }
      s.head.rod([[-0.06, 0.81, 0.92], [0.06, 0.81, 0.92]], 0.025, { c: C.brass, mat: MAT.metal });
      for (let i = 0; i < 22; i++) {
        const p = s.onCoat(-1.3 + 2.6 * rnd(i, 1), -1.5 - 0.7 * rnd(i, 2) ** 1.4, 0.03);
        const e = rnd(i, 3) * 3;
        const l = 0.05 + 0.06 * rnd(i, 4);
        s.body.strip([p, [p[0] + cos(e) * l, p[1] + sin(e) * l * 0.7, p[2] + 0.05]], [0.05, 0.02 + 0.05 * rnd(i, 5)], [-sin(e), cos(e), 0.3], { c: C.paper, mat: MAT.cloth, g: 0.5, glow: 0.1 });
      }
    },
    // Where the flux spat.
    marks: (s) => s.flecks(2, 17, (i) => [0.4 + 0.07 * i, -0.24 - 0.1 * i], (i) => 0.026 - 0.008 * i, mul(C.rose, 0.55)),
  },

  // Seven. Two fish, a front tooth gone, a nose that peels, and hair nobody has got a comb through since spring.
  fisherchild: {
    skin: mixc(TAN, FAIR, 0.30), temple: 1.04, cheek: 1.24, jaw: 1.1, chin: 0.70, gaunt: 0, ridge: 0.25, brow: mul(C.ember, 0.5), thick: 0.8, browY: 0.035, slope: 0.02, eye: mul(C.sage, 0.85), open: 1.0, big: 1.2, cant: 0.05,
    nose: 0.62, noseW: 1.08, tip: 1.4, mouth: 0.86, full: 0.95, blush: 1.7, small: 0.76, mood: { up: 0.18, smile: 0.1 },
    wear: (s) => {
      s.coat(mul(C.teal, 0.8), { wide: 0.74, drop: 0.02, edge: C.sage, open: mul(C.bone, 0.5), w0: 0.02 });
      s.neck(0.74);
      s.collar(C.sage, { h: 0.16, r: 0.44, flare: 0.14, open: 0.5 });
      for (const q of [-1, 1]) {
        const x = s.wide(-0.02);
        s.head.ball([q * (x + 0.07), -0.03, -0.06], [0.095, 0.19, 0.065], { c: mixc(mixc(TAN, FAIR, 0.3), C.rose, 0.3), mat: MAT.skin, g: 0.8, seg: 10 });
        s.head.ball([q * (x + 0.085), -0.01, -0.018], [0.05, 0.11, 0.032], { c: mul(TAN, 0.62), mat: MAT.skin, g: 0.8, seg: 6 });
      }
      const h = mul(C.ember, 0.62);
      s.hair(h, { edge: edge(0.60, 0.16, -0.5), lift: (a, v) => 0.12 + 0.05 * v * abs(sin(a)), strands: 15, streak: mul(C.ember, 1.0), rough: 1.6 });
      // It goes wherever it slept.
      for (let i = 0; i < 34; i++) {
        const a = (i < 13 ? -1.15 + 2.3 * (i / 12) : -2.4 + 4.8 * rnd(i, 1)) + 0.1 * rnd(i, 2);
        const y = i < 13 ? 0.86 : 0.55 + 0.6 * rnd(i, 3);
        const w = (rnd(i, 4) - 0.5) * 0.7;
        const l = 0.22 + 0.2 * rnd(i, 5);
        s.lock([s.skull(a, y, 0.09), s.skull(a + w * 0.4, y - l * 0.35 + 0.05, 0.2), s.skull(a + w, y - l * (i < 13 ? 0.78 : 0.7), 0.13 + 0.12 * rnd(i, 6))], 0.075, mul(h, 0.85 + 0.45 * rnd(i, 7)));
      }
      // The rod against his shoulder, and the string round his neck with the catch on it.
      s.body.tube([[1.0, -2.9, 0.5], [0.92, -1.3, 0.28], [0.8, 0.6, 0.0], [0.7, 1.9, -0.2]], [0.045, 0.04, 0.03, 0.02], { c: mul(C.brass, 0.6), mat: MAT.wood, seg: 7 });
      s.body.rod([[-0.34, -1.3, 0.22], [-0.42, -1.55, 0.52], [-0.40, -1.78, 0.66]], 0.014, { c: C.bone, mat: MAT.cloth });
      fish(s, [-0.46, -1.68, 0.70], 0.78, C.frost);
      s.body.rod([[-0.30, -1.32, 0.26], [-0.2, -1.52, 0.56], [-0.13, -1.66, 0.72]], 0.012, { c: C.bone, mat: MAT.cloth });
      fish(s, [-0.12, -1.62, 0.76], 0.46, mixc(C.sage, C.gold, 0.3));
    },
    marks: (s) => {
      teeth(s, [[-0.085, 0.05, 0.05, 0.05], [0.028, 0.06, 0.062, 0.02], [0.09, 0.05, 0.05, 0.05]]);
      s.flecks(6, 13, (i) => [-0.05 + 0.1 * rnd(i, 1), -0.14 - 0.13 * rnd(i, 2)], (i) => 0.014 + 0.012 * rnd(i, 3), mixc(C.rose, FAIR, 0.55));
    },
  },

  // Sixty, and as wide as her stall. Thirty years of leaning over the pot have boiled her cheeks red, and her sleeves never dry.
  eelcook: {
    skin: mixc(FAIR, C.rose, 0.14), temple: 1.0, cheek: 1.28, jaw: 1.36, chin: 0.84, gaunt: 0, ridge: 0.6, brow: mul(C.dust, 0.75), thick: 0.7, browY: 0.045, slope: 0.05, eye: mul(C.teal, 0.8), open: 0.7, big: 0.9, cant: 0.2,
    nose: 0.84, noseW: 1.42, tip: 0.8, mouth: 1.14, full: 0.95, blush: 2.4, age: 0.42, mood: { smile: 0.34, squint: 0.3 },
    wear: (s) => {
      s.coat(mul(C.brass, 0.72), { wide: 1.2, edge: C.gold, open: mul(C.bone, 0.8), w0: 0.03 });
      s.neck(1.32);
      // A second chin, and it is a good one.
      s.head.ball([0, -1.0, 0.20], [0.35, 0.21, 0.34], { c: mul(mixc(FAIR, C.rose, 0.2), 0.72), mat: MAT.skin, seg: 18, g: 0.86 });
      s.web(12, 8, (u, v) => { const x = (u - 0.5) * lerp(1.1, 1.9, v); return [x, -1.86 - 1.8 * v, 0.78 - 0.13 * x * x + 0.03]; }, { c: (u, v) => mul(C.bone, 0.74 + 0.07 * sin(u * 21 + v * 9)), mat: MAT.cloth, here: () => 0 });
      for (const q of [-1, 1]) s.body.strip([[q * 0.48, -1.32, 0.0], [q * 0.58, -1.52, 0.42], [q * 0.52, -1.9, 0.76]], 0.15, [1, 0, 0], { c: mul(C.bone, 0.8), mat: MAT.cloth });
      s.ears();
      const h = mixc(C.bone, C.dust, 0.2);
      s.hair(h, { edge: edge(0.68, 0.0, -0.6), lift: () => 0.05, top: 0.8, strands: 24 });
      // The scarf: bound tight, rolled at the brow, and tied on top where it is out of the soup.
      const g = mixc(C.gold, C.brass, 0.35);
      closeCap(s, (u, v) => mul(g, 0.66 + 0.13 * sin(u * 34 + v * 9)), { y0: 0.7, back: -0.35, off: 0.1, top: 1.32 });
      const roll: P3[] = [];
      for (let i = 0; i <= 34; i++) { const a = (i / 34 - 0.5) * TAU; roll.push(s.skull(a, 0.76 - 0.5 * (0.5 - 0.5 * cos(a)), 0.1)); }
      s.head.tube(roll, [0.12], { c: (u, v) => mul(g, 0.75 + 0.24 * sin(u * 12 + v * 80)), mat: MAT.cloth, seg: 9, g: 0.9 }, false);
      s.head.ball([0.06, 1.02, 0.70], [0.13, 0.13, 0.13], { c: (u, v) => mul(g, 0.75 + 0.2 * sin(u * 20 + v * 9)), mat: MAT.cloth, seg: 9 });
      for (const q of [-1, 1]) s.head.tube([[0.06 + q * 0.05, 1.03, 0.72], [0.06 + q * 0.2, 1.11, 0.70], [0.06 + q * 0.36, 1.10 - 0.04 * q, 0.62], [0.06 + q * 0.46, 1.0 - 0.05 * q, 0.58]], [[0.05, 0.05], [0.10, 0.07], [0.12, 0.06], [0.02, 0.02]], { c: (u, v) => mul(g, 0.8 + 0.2 * sin(u * 19 + v * 4)), mat: MAT.cloth, seg: 11 });
      // What the steam has stuck to her.
      for (const [x, k] of [[-0.42, 1], [-0.3, 0.7], [0.36, 0.85]]) s.lock([[x, 0.66, s.over(x, 0.6) + 0.03], [x * 1.12, 0.5, s.over(x, 0.5) + 0.025], [x * 1.02, 0.5 - 0.2 * k, s.over(x, 0.4) + 0.03]], 0.022, h);
      // Hot eel, on a stick.
      s.body.rod([[1.06, -2.7, 0.9], [0.98, -1.0, 0.72]], 0.026, { c: C.bone, mat: MAT.wood });
      const eel: P3[] = [];
      for (let i = 0; i <= 22; i++) { const v = i / 22; eel.push([1.0 + 0.04 * v + 0.15 * sin(v * 15) * (0.6 + 0.4 * v), -1.08 - 0.82 * v, 0.76 + 0.13 * v + 0.09 * cos(v * 15)]); }
      s.body.tube(eel, eel.map((_p, i) => 0.075 * min(1, 0.35 + i / 5) * (1 - 0.6 * ramp(17, 22, i))), { c: (u, v) => mixc(mul(C.brass, 0.4), mul(C.ember, 0.55), 0.5 + 0.5 * sin(u * TAU + v * 30)), mat: MAT.glass, seg: 9, g: 0.7, rim: 1.4 });
    },
  },

  // Forty-five, and sparing. She has her needle by her ear and her work over her shoulder, and there is something grey in it
  // that is not weed.
  netmender: {
    skin: BROWN, temple: 0.98, cheek: 1.08, jaw: 0.92, chin: 1.03, gaunt: 0.75, ridge: 0.8, brow: mul(C.ink, 1.4), thick: 0.75, browY: 0.0, slope: 0.02, eye: mul(C.brass, 0.55), open: 0.76, big: 0.98, cant: 0.55,
    nose: 0.98, noseW: 1.2, hump: 0.2, mouth: 1.02, full: 1.1, lip: mixc(mul(C.rose, 0.32), BROWN, 0.35), blush: 0.3, age: 0.42, mood: { knit: 0.2, frown: 0.2 },
    wear: (s) => {
      s.coat(mul(C.sage, 0.85), { wide: 0.9, drop: 0.04, edge: C.teal, open: mul(C.slate, 0.7), w0: 0.012 });
      s.neck(0.88);
      s.collar(mul(C.teal, 0.8), { h: 0.3, r: 0.48, flare: 0.05, open: 0.3 });
      s.ears();
      const h = mixc(mul(C.dust, 0.8), C.bone, 0.16);
      s.hair(h, { edge: edge(0.70, -0.1, -0.85), lift: () => 0.06, top: 0.85, strands: 30, streak: C.lilac });
      // A wool cap no deeper than a bowl, high on her head where it keeps nothing warm.
      const c = mul(C.teal, 0.7);
      closeCap(s, (u, v) => mul(c, 0.72 + 0.12 * sin(u * 44 * PI)), { y0: 0.90, back: 0.55, off: 0.09, top: 1.36 });
      s.web(56, 4, (u, v) => { const a = (u - 0.5) * TAU; const e = (v - 0.5) * 2; return s.skull(a, 0.88 - 0.34 * (0.5 - 0.5 * cos(a)) - 0.085 * e, 0.11 + 0.05 * (1 - e * e)); }, { c: (u, v) => mul(c, 0.95 + 0.25 * sin(u * 56 * PI)), mat: MAT.cloth, rim: 1 }, true);
      // The needle: a flat of wood with the twine on it.
      s.head.tube([[0.73, -0.12, 0.30], [0.79, 0.04, 0.22], [0.85, 0.36, 0.06], [0.87, 0.56, -0.04]], [[0.01, 0.01], [0.022, 0.065], [0.022, 0.065], [0.014, 0.03]], { c: (u, v) => (v > 0.32 && v < 0.72 ? mul(C.paper, 0.7 + 0.25 * sin(v * 90)) : mul(C.brass, 0.95)), mat: MAT.wood, seg: 9, g: 0.5 });
      // The net, over one shoulder, and the veil in it.
      const twine = { c: mixc(C.bone, C.brass, 0.4), mat: MAT.cloth, g: 0.6 };
      const at = (u: number, v: number): P3 => s.onCoat(-lerp(-1.75, -0.28, u) - 0.1 * v, lerp(-1.38 - 0.12 * u, -2.75, v) + 0.05 * sin(u * 9 + v * 6), 0.06 + 0.02 * sin(u * 8 + v * 11));
      for (let i = -5; i <= 8; i++) for (const q of [0, 1]) {
        const pts: P3[] = [];
        for (let k = 0; k <= 8; k++) { const v = k / 8; const u = (q ? 1 - (i / 8 + v * 0.7) : i / 8 + v * 0.7); if (u >= -0.01 && u <= 1.01) pts.push(at(clamp(u), v)); }
        if (pts.length > 1) s.body.rod(pts, 0.013, twine);
      }
      const e: P3[] = []; for (let i = 0; i <= 10; i++) e.push(at(1, i / 10));
      s.body.rod(e, 0.026, twine);
      s.web(9, 10, (u, v) => { const p = at(0.35 + 0.42 * u - 0.2 * v, 0.12 + 0.75 * v); const n = 0.05 + 0.06 * sin(u * 8 + v * 5); return [p[0] * (1 + n * 0.5), p[1], p[2] + n]; }, { c: (u, v) => mul(mixc(C.lilac, C.paper, 0.35), 0.5 + 0.3 * sin(u * 13 + v * 8)), mat: MAT.script, here: () => 0, rim: 1.6, glow: 0.12 }, true);
    },
    marks: (s) => corners(s),
  },

  // A thickset man off the kiln-boats, with the Downs in every line of him. One eyebrow went in a flare and has not come back.
  kilntrader: {
    skin: mixc(BROWN, TAN, 0.45), temple: 1.08, cheek: 1.06, jaw: 1.2, chin: 0.98, gaunt: 0.25, ridge: 1.45, brow: mul(JET, 1.4), thick: 1.6, browY: -0.022, slope: 0.01, eye: mul(C.ember, 0.55), open: 0.72, big: 0.92, cant: -0.2,
    nose: 1.12, noseW: 1.36, hump: 0.75, mouth: 1.06, full: 0.9, lip: mixc(mul(C.rose, 0.38), BROWN, 0.4), blush: 0.7, age: 0.48, mood: { knit: 0.3 },
    wear: (s) => {
      s.coat(mixc(C.dust, C.brass, 0.12), { wide: 1.14, edge: C.ember, open: mul(C.slate, 0.55), w0: 0.03 });
      s.neck(1.22);
      s.ears();
      s.hair(mul(JET, 1.5), { edge: edge(0.72, -0.05, -0.7), lift: () => 0.045, strands: 34, streak: C.dust });
      s.hood(mixc(C.dust, C.brass, 0.14), { deep: 0.36, wide: 1.06, high: 1.04, back: 1.2, rim: mul(C.ember, 0.85), lining: mul(C.slate, 0.4), slack: 0.045, join: 0.42, peak: 0.3 });
      // The cloth he breathes through, down round his neck.
      kerchief(s, mul(C.brass, 0.55), { r: 0.56, fat: 0.14, y: -1.2, ends: 0 });
      // Clay tablets on a cord: samples.
      for (let i = 0; i < 3; i++) {
        const x = 0.26 + i * 0.2;
        const y = -1.78 - 0.14 * i;
        s.body.rod([[x - 0.02, y + 0.32, 0.58], [x, y + 0.12, 0.78]], 0.014, { c: C.bone, mat: MAT.cloth });
        s.body.box([x, y, 0.82], [0.075, 0.115, 0.03], { c: mul(mixc(C.ember, C.brass, 0.5), 0.7), mat: MAT.stone, g: 0.45 }, [1, 0.1 * (i - 1), 0]);
      }
    },
    marks: (s) => {
      // Cropped close, for the sparks: black, and grey at the chin.
      const from = s.m.nv;
      s.web(34, 9, (u, v) => {
        const t = (u - 0.5) * 2;
        const a = abs(t);
        const y0 = lerp(s.my - 0.13, 0.02, a ** 2.2);
        const y = lerp(y0, -1.04 + 0.02 * a, v ** 0.9);
        const p = s.at(t * 1.4, y);
        const n = 0.012 + 0.055 * sin(min(1, v * 2.2) * PI * 0.5) + 0.012 * sin(t * 44 + v * 13);
        return [p[0] + sin(t * 1.4) * n, p[1] - 0.05 * v * (1 - a), p[2] + cos(t * 1.4) * n];
      }, { c: (u, v) => mixc(mul(JET, 1.5 + 0.8 * sin(u * 90 + v * 20)), C.dust, 0.75 * ramp(0.24, 0.05, abs(u - 0.5)) * (0.5 + 0.4 * sin(u * 120))), mat: MAT.hair, rim: 0.6, g: 0.7 });
      s.cling(from, 1);
      for (const q of [-1, 1]) {
        const f = s.m.nv;
        s.web(10, 3, (u, v) => { const x = lerp(0.02, s.mw + 0.1, u); const y = lerp(s.my + 0.165 - 0.12 * u * u, s.my + 0.105 - 0.16 * u ** 3, v); return [q * x, y, s.over(q * x, y) + 0.01 + 0.03 * sin(v * PI)]; }, { c: (u, v) => mul(JET, 1.5 + 0.8 * sin(u * 40 + v * 9)), mat: MAT.hair, g: 0.6, rim: 0.6 }, q < 0);
        s.cling(f, 0);
      }
      // The scar the brow left: smooth, and pinker than the rest.
      const b = s.m.nv;
      s.web(9, 3, (u, v) => { const x = lerp(0.27, 0.53, u); const y = 0.275 - 0.05 * u + (0.5 - v) * 0.17 * sin((0.1 + 0.85 * u) * PI) ** 0.6; return [x, y, s.over(x, y) + 0.028]; }, { c: mixc(mixc(BROWN, TAN, 0.75), C.rose, 0.10), mat: MAT.skin, g: 0.7, rim: 0.3 });
      s.cling(b, 0);
      s.flecks(18, 23, (i) => [-0.5 + rnd(i, 1), 0.1 + 0.5 * rnd(i, 2) - 0.45 * (i % 2)], (i) => 0.01 + 0.014 * rnd(i, 3), mul(C.slate, 0.4));
    },
  },

  // Copper Lane, forty years, the house with the good step. Everything she owns is on her, and she is carrying the lamp from
  // over her door.
  copperlane: {
    skin: mixc(BONE, C.rose, 0.07), temple: 0.97, cheek: 0.96, jaw: 0.84, chin: 0.94, gaunt: 0.6, ridge: 0.5, brow: mul(C.bone, 0.45), thick: 0.6, browY: 0.035, slope: 0.075, eye: mul(C.lilac, 0.75), open: 0.86, big: 1.1, cant: -0.55,
    nose: 0.96, noseW: 0.8, tip: 0.5, mouth: 0.82, full: 0.72, lip: mul(C.rose, 0.55), blush: 0.6, age: 0.72, mood: { grief: 0.22, up: 0.1 },
    wear: (s) => {
      s.coat(mul(C.plum, 0.95), { wide: 0.84, drop: 0.07, edge: C.lilac, open: mul(C.plum, 0.35), w0: 0.014 });
      s.neck(0.8);
      // Lace, turned twice, and pinned.
      s.collar(C.paper, { h: 0.32, r: 0.4, flare: 0.05, open: 0.0 });
      s.web(46, 3, (u, v) => { const e = u * TAU; const r = lerp(0.46, 0.76, v); return [sin(e) * r * 1.1, -1.29 - 0.16 * v - 0.1 * cos(e) * v + 0.03 * sin(u * 90) * v, -0.15 + cos(e) * r * 0.8]; }, { c: (u, v) => mul(C.paper, 0.68 + 0.2 * sin(u * 90) * v), mat: MAT.cloth, here: () => 0.05 });
      s.body.ball([0, -1.36, 0.46], [0.075, 0.06, 0.03], { c: mul(C.ember, 0.8), mat: MAT.metal, seg: 8, g: 0.5, glow: 0.12 });
      s.ears();
      for (const q of [-1, 1]) s.head.ball([q * (s.wide(-0.2) + 0.045), -0.26, -0.03], [0.03, 0.06, 0.025], { c: mul(C.ember, 0.9), mat: MAT.metal, seg: 6, g: 0.5, glow: 0.2 });
      const h = mixc(C.bone, C.paper, 0.4);
      s.hair(h, { edge: parted(0.80, 0.04, -0.7), part: true, lift: (a, v) => 0.10 + 0.05 * v * abs(sin(a)), strands: 26, streak: mul(C.dust, 1.2), rough: 0.7 });
      // One long plait, and it goes all the way round.
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU;
        const p = s.skull(a, 1.0 - 0.2 * (0.5 - 0.5 * cos(a)) + (i % 2 ? 0.035 : -0.035), 0.12);
        s.head.ball(p, [0.115, 0.095, 0.1], { c: (u, v) => mul(h, 0.7 + 0.32 * sin(u * 14 + v * 11 + i * 2)), mat: MAT.hair, seg: 7, g: 0.8 });
      }
      // What the road has pulled out of it.
      s.lock([[0.5, 0.86, 0.42], [0.7, 0.5, 0.42], [0.69, 0.05, 0.36], [0.72, -0.3, 0.32]], 0.024, h);
      s.lock([[-0.2, 0.94, 0.5], [-0.46, 0.7, 0.56], [-0.6, 0.42, 0.5]], 0.022, h);
      // The lamp.
      const x = 0.82, z = 1.0, cu = mul(mixc(C.ember, C.brass, 0.45), 0.8);
      s.body.tube([[x, -2.36, z], [x, -2.3, z], [x, -2.24, z]], [0.2, 0.22, 0.17], { c: cu, mat: MAT.metal, seg: 12, g: 0.6 });
      s.body.tube([[x, -2.24, z], [x, -2.04, z], [x, -1.84, z]], [0.13, 0.16, 0.12], { c: mixc(C.gold, C.paper, 0.3), mat: MAT.wax, seg: 12, glow: 0.7, g: 0.6, rim: 0 }, false);
      for (let i = 0; i < 4; i++) { const e = (i / 4) * TAU + 0.6; s.body.rod([[x + cos(e) * 0.18, -2.26, z + sin(e) * 0.18], [x + cos(e) * 0.18, -1.84, z + sin(e) * 0.18]], 0.016, { c: cu, mat: MAT.metal }); }
      s.body.tube([[x, -1.85, z], [x, -1.78, z], [x, -1.66, z], [x, -1.6, z]], [0.23, 0.19, 0.07, 0.03], { c: cu, mat: MAT.metal, seg: 12, g: 0.6 });
      s.body.tube(Array.from({ length: 13 }, (_, i) => { const e = (i / 12) * TAU; return [x + cos(e) * 0.085, -1.51 + sin(e) * 0.085, z] as P3; }), [0.016], { c: cu, mat: MAT.metal, seg: 5 }, false);
    },
  },

  // An old man of the Tollhouse. You would not know him again, and he would not mind. His eyes went milky long ago; it makes no
  // odds on a river he has never read aloud.
  ferryman: {
    skin: mul(mixc(TAN, C.dust, 0.28), 0.74), temple: 1.0, cheek: 1.0, jaw: 0.9, chin: 1.16, gaunt: 1, ridge: 1.3, brow: mul(C.bone, 0.7), thick: 1.0, browY: -0.02, slope: 0.09, eye: mul(mixc(C.frost, C.bone, 0.5), 0.85), shine: 0.25, open: 0.48, big: 0.92, cant: -0.7,
    nose: 1.26, noseW: 0.9, hump: 0.9, tip: -0.6, mouth: 1.08, full: 0.35, blush: 0.1, age: 1, shade: 0.45, give: 0.75, mood: { frown: 0.12 },
    wear: (s) => {
      const c = mixc(C.panel, C.slate, 0.55);
      s.coat(c, { wide: 1.0, drop: 0.1, fold: 0.1, edge: C.slate, open: mul(C.ink, 0.8), w0: 0.01 });
      s.neck(0.84);
      s.hood(mul(c, 1.05), { deep: 0.78, wide: 1.0, high: 1.0, back: 1.3, lining: mul(C.ink, 0.7), rim: mul(C.slate, 0.9), slack: 0.045, join: 0.4 });
      // A cape over the shoulders against the wet, and the pole he is never without.
      s.body.tube([[0, -1.26, -0.17], [0, -1.44, -0.17], [0, -1.64, -0.17], [0, -1.98, -0.16], [0, -2.2, -0.15]], [[0.46, 0.44], [0.9, 0.62], [1.36, 0.74], [1.72, 0.86], [1.8, 0.92]], { c: (u, v) => mul(v > 0.9 ? C.slate : c, 0.85 + 0.12 * sin(u * 60)), mat: MAT.coat, fold: 0.08, folds: 9, seg: 48, rim: 1.2 }, false);
      s.body.tube([[1.22, -3.2, 0.95], [1.16, -1.2, 0.82], [1.1, 0.6, 0.7], [1.06, 2.0, 0.62]], [0.06, 0.056, 0.052, 0.05], { c: (u, v) => mul(C.brass, 0.42 + 0.08 * sin(u * 9 + v * 60)), mat: MAT.wood, seg: 9 });
      const hand = { c: (_u: number, v: number): RGB => mul(mixc(TAN, C.dust, 0.28), 0.62 + 0.2 * v), mat: MAT.skin, g: 0.8 };
      s.body.ball([1.24, -1.62, 0.84], [0.13, 0.24, 0.13], { ...hand, seg: 11 });
      for (let i = 0; i < 4; i++) {
        const y = -1.46 - i * 0.108;
        s.body.tube([[1.31, y + 0.02, 0.88], [1.24, y + 0.015, 0.99], [1.12, y, 0.98], [1.06, y - 0.01, 0.88]], [0.05, 0.058, 0.052, 0.035], { ...hand, seg: 8 });
      }
      s.body.tube([[1.8, -2.5, 0.5], [1.5, -2.05, 0.7], [1.29, -1.8, 0.82]], [0.3, 0.24, 0.17], { c: (_u, v) => mul(v > 0.85 ? C.slate : c, 0.9), mat: MAT.coat, seg: 13 });
    },
    // White stubble, down into the creases.
    marks: (s) => { corners(s); s.flecks(80, 61, (i) => { const x = -0.38 + 0.76 * rnd(i, 1); return [x, -0.76 - 0.3 * rnd(i, 2) + 0.75 * x * x]; }, () => 0.0085, mul(C.bone, 0.45)); },
  },

  // Fifty, long in the arm, and not sleeping. She has rowed past that window every night since the house emptied. The hat is
  // tarred straw, and older than her boat.
  rower: {
    skin: mixc(DEEP, BROWN, 0.45), temple: 0.98, cheek: 1.14, jaw: 1.0, chin: 1.06, gaunt: 0.55, ridge: 0.85, brow: mul(C.dust, 0.5), thick: 0.8, browY: 0.01, slope: 0.05, eye: mul(C.brass, 0.42), open: 0.7, big: 1.08, cant: -0.15,
    nose: 0.92, noseW: 1.5, tip: 0.2, mouth: 1.14, full: 1.32, lip: mixc(mul(C.rose, 0.3), DEEP, 0.3), blush: 0.2, age: 0.5, mood: { grief: 0.25, frown: 0.1 },
    wear: (s) => {
      s.coat(mixc(mul(C.teal, 0.42), C.slate, 0.5), { wide: 1.02, open: mul(C.plum, 0.5), edge: mul(C.bone, 0.7), w0: 0.03 });
      s.neck(0.94);
      s.collar(mixc(mul(C.teal, 0.5), C.slate, 0.4), { h: 0.24, r: 0.52, flare: 0.14, open: 0.5, mat: MAT.coat });
      s.ears();
      const h = mixc(mul(JET, 1.5), C.dust, 0.3);
      s.hair(h, { edge: edge(0.66, -0.05, -0.7), lift: () => 0.05, top: 0.8, strands: 26 });
      // Thin plaits, going grey from the top, with a bead to each.
      for (const q of [-1, 1]) for (let i = 0; i < 5; i++) {
        const a = 1.05 + i * 0.27;
        const p = s.skull(q * a, 0.5, 0.08), e = s.skull(q * a, -0.1, 0.12);
        const y = -0.86 - 0.13 * rnd(i, 3);
        s.lock([p, e, [e[0] * 0.98, -0.55, e[2] + 0.05], [e[0] * 0.92, y, e[2] + 0.1]], 0.05, mul(h, 0.9 + 0.5 * rnd(i, q > 0 ? 1 : 2)), { end: 0.7, flat: 0.9 });
        s.head.ball([e[0] * 0.92, y - 0.02, e[2] + 0.1], 0.05, { c: i % 2 ? C.brass : mul(C.bone, 0.8), mat: MAT.metal, seg: 6, g: 0.5 });
      }
      const st = mul(mixc(C.brass, C.dust, 0.35), 0.55);
      closeCap(s, (u, v) => (v > 0.76 && v < 0.93 ? mul(C.teal, 0.5) : mul(st, 0.8 + 0.2 * sin(v * 70) + 0.05 * sin(u * 90))), { y0: 0.76, back: 0.5, off: 0.13, top: 1.44, mat: MAT.wood, rows: 13 });
      const brim = (u: number, v: number, under: number): P3 => {
        const a = (u - 0.5) * TAU;
        const p = s.skull(a, 0.80 - 0.26 * (0.5 - 0.5 * cos(a)), 0.1);
        const r = v * (0.62 + 0.05 * sin(a * 3 + 1));
        return [p[0] + sin(a) * r, p[1] - 0.02 * under - 0.15 * v * v - 0.12 * v * abs(sin(a)) + 0.035 * sin(a * 5) * v, p[2] + cos(a) * r * 0.85];
      };
      s.web(48, 5, (u, v) => brim(u, v, 0), { c: (u, v) => mul(st, 0.8 + 0.22 * sin(v * 46) + 0.05 * sin(u * 80)), mat: MAT.wood, rim: 1.2 });
      s.web(48, 4, (u, v) => brim(u, v, 1), { c: (_u, v) => mul(st, 0.35 + 0.35 * v), mat: MAT.wood, rim: 0.6 }, true);
      // An oar, shouldered.
      s.body.tube([[-1.3, -3.0, 0.7], [-1.12, -1.35, 0.3], [-1.0, -0.2, -0.05]], [0.07, 0.07, 0.066], { c: (u, v) => mul(C.brass, 0.5 + 0.06 * sin(u * 9 + v * 50)), mat: MAT.wood, seg: 9 });
      s.body.tube([[-1.0, -0.25, -0.04], [-0.98, 0.0, -0.1], [-0.93, 0.7, -0.28], [-0.9, 1.3, -0.42]], [[0.07, 0.07], [0.17, 0.05], [0.2, 0.04], [0.17, 0.03]], { c: (_u, v) => (v > 0.72 ? mul(C.bone, 0.7) : mul(C.brass, 0.5)), mat: MAT.wood, seg: 11 });
    },
  },

  // Tam Garrow's wife. She is not old. She went white in one place, in one night, and lays two plates.
  widow: {
    skin: mixc(mixc(BONE, C.brass, 0.16), C.dust, 0.05), temple: 0.95, cheek: 1.04, jaw: 0.94, chin: 1.1, gaunt: 0.68, ridge: 0.75, brow: mul(C.ink, 1.3), thick: 1.0, browY: 0.0, slope: 0.035, eye: mul(C.slate, 1.0), shine: 0.12, open: 0.8, big: 1.04, cant: 0.15,
    nose: 1.2, noseW: 0.86, hump: 0.85, tip: -0.3, mouth: 0.98, full: 0.9, lip: mixc(mul(C.rose, 0.42), BONE, 0.2), blush: 0.15, age: 0.24, mood: { grief: 0.26, frown: 0.18 },
    wear: (s) => {
      s.coat(mixc(C.panel, C.slate, 0.4), { wide: 1.0, drop: 0.06, w0: 0.012, open: mul(C.ink, 0.8) });
      s.neck(0.9);
      s.collar(mixc(C.panel, C.slate, 0.5), { h: 0.3, r: 0.43, flare: 0.02, open: 0.2 });
      crossed(s, mixc(mul(C.slate, 0.75), C.ink, 0.25), mul(C.frost, 0.55), { y: -1.3 });
      s.ears();
      const h = mixc(mul(JET, 1.3), C.plum, 0.08);
      const white = mul(C.paper, 0.85);
      s.hair(h, { edge: parted(0.80, -0.12, -0.8), part: true, lift: () => 0.085, strands: 26, streak: mul(C.slate, 0.7), rough: 0.5 });
      for (const q of [-1, 1]) s.lock([[q * 0.04, 0.95, 0.56], [q * 0.4, 0.74, 0.6], [q * 0.66, 0.3, 0.42], [q * 0.72, -0.14, 0.2]], 0.09, h, { flat: 0.45 });
      // There.
      s.web(9, 12, (u, v) => {
        const a = lerp(0.46, 0.70, u) + 0.12 * v * (u - 0.5);
        const y = lerp(1.13, parted(0.80, -0.12, -0.8)(a) - 0.012, v ** 0.9);
        const p = s.skull(a, y, 0.105 * sin(min(1, v * 3.2) * PI * 0.5) * (v > 0.78 ? lerp(1, 0.3, ((v - 0.78) / 0.22) ** 1.5) : 1) + 0.012 * sin(u * 20 + v * 3) + 0.03 * sin(u * PI) ** 0.5);
        p[1] += 0.09 * (1 - v) ** 2;
        return p;
      }, { c: (u, v) => mul(white, 0.72 + 0.28 * sin(u * 24 + v * 3)), mat: MAT.hair, rim: 0.9, g: 0.9 }, true);
      // The plait over her shoulder, the white running down it.
      for (let i = 0; i < 13; i++) {
        const v = i / 12;
        const x = 0.68 + 0.03 * sin(v * 5) + (i % 2 ? 0.055 : -0.055), y = -0.55 - v * 1.75, z = -0.02 + 0.98 * smooth(clamp(v * 1.7));
        s.body.ball([x, y, z], [0.15 - 0.05 * v, 0.125, 0.12], { c: (u, w) => mul(mixc(h, white, 0.7 * ramp(0.45, 0.9, sin(u * TAU + w * 3 + (i % 2 ? 0.4 : 2.2)))), 0.7 + 0.35 * sin(u * 16 + w * 12 + i * 2)), mat: MAT.hair, seg: 9, g: 0.8 });
      }
      // Two rings on one cord.
      s.body.rod([[0.3, -1.2, 0.2], [0.22, -1.5, 0.62], [0.1, -1.98, 0.93]], 0.012, { c: C.bone, mat: MAT.cloth });
      s.body.rod([[-0.2, -1.2, 0.26], [-0.08, -1.5, 0.64], [0.08, -1.98, 0.93]], 0.012, { c: C.bone, mat: MAT.cloth });
      for (const [x, r] of [[0.05, 0.085], [0.14, 0.065]]) s.body.tube(Array.from({ length: 13 }, (_, i) => { const e = (i / 12) * TAU; return [x + cos(e) * r, -2.04 + sin(e) * r, 0.97 + (x - 0.05) * 0.4] as P3; }), [0.02], { c: C.gold, mat: MAT.metal, seg: 6, g: 0.5, glow: 0.2 }, false);
    },
    // Red at the lids. She'd say it was the wind.
    marks: (s) => { for (const q of [-1, 1]) s.line(Array.from({ length: 9 }, (_, i) => { const p = (i / 8) * 2 - 1; return [q * (0.292 + p * 0.17), -0.055 - 0.05 * (1 - p * p)] as [number, number]; }), 0.034, mixc(mul(C.rose, 0.6), BONE, 0.3)); },
  },

  // Fifteen, and grown four inches since they cut the coat. He stood in Wickham Lees and looked, and some of what he looked at
  // came away with him.
  lampboy: {
    skin: mixc(BROWN, DEEP, 0.55), temple: 1.0, cheek: 1.04, jaw: 0.86, chin: 0.98, gaunt: 0.38, ridge: 0.5, brow: mul(C.ink, 1.1), thick: 1.0, browY: 0.03, slope: 0.0, eye: mul(C.brass, 0.6), shine: 0.1, open: 1.05, big: 1.1, cant: 0.1,
    nose: 0.88, noseW: 1.28, tip: 0.6, mouth: 1.04, full: 1.2, lip: mixc(mul(C.rose, 0.36), DEEP, 0.3), blush: 0.3, small: 0.94, mood: { up: 0.25 },
    wear: (s) => {
      s.coat(mixc(C.dust, C.lilac, 0.2), { wide: 0.8, drop: 0.08, edge: C.lilac, open: mul(C.slate, 0.7), w0: 0.02 });
      s.neck(0.76);
      s.ears();
      // Close and springy, and standing up off his head.
      const fuzz = (u: number, v: number): P3 => {
        const a = (u - 0.5) * TAU;
        const q = abs(a);
        const e = q < 1.2 ? lerp(0.70, 0.55, (q / 1.2) ** 2) : q < 1.5 ? lerp(0.55, 0.02, (q - 1.2) / 0.3) : lerp(0.02, -0.6, ramp(1.5, 2.4, q));
        const y = lerp(1.13, e, v ** 0.9);
        const l = 0.36 * sin(clamp((1 - v) * 1.9 + 0.12) * PI * 0.5);
        const p = s.skull(a, y, l + 0.035 * sin(a * 21 + v * 17) * sin(v * 24 + a * 5));
        p[1] += 0.32 * (1 - v) ** 1.6 + 0.02 * sin(a * 23 + v * 17);
        return p;
      };
      s.web(60, 13, fuzz, { c: (u, v) => mul(mixc(JET, BROWN, 0.12), 1.5 + 1.1 * sin(u * TAU * 21 + v * 17) * sin(v * 24 + u * TAU * 5)), mat: MAT.hair, rim: 1.1, g: 0.8 }, true);
      kerchief(s, mul(C.ember, 0.85), { r: 0.47, fat: 0.085, y: -1.24, ends: 0.45 });
      s.body.ball([0.5, -1.86, 0.68], [0.1, 0.12, 0.04], { c: C.gold, mat: MAT.metal, seg: 9, g: 0.6, glow: 0.18 });
      for (const [u, v, k, e] of [[0.55, 0.52, 1.35, 0.5], [0.40, 0.66, 1.0, -0.6], [0.68, 0.45, 1.05, 1.1], [0.47, 0.22, 1.0, 0.2]]) { const p = fuzz(u, v); moth(s, 'head', p, [p[0], p[1] - 0.35, p[2] + 0.06], k, e); }
      for (const [e, y, k, w] of [[-0.95, -1.64, 1.4, -0.5], [0.95, -1.58, 1.2, 0.8], [-0.42, -2.0, 1.1, 0.3]]) moth(s, 'body', s.onCoat(e, y, 0.05), [sin(e), y > -1.8 ? 0.7 : 0.15, cos(e)], k, w);
    },
    // The first of a moustache. He thinks nobody has noticed.
    marks: (s) => { corners(s); s.flecks(18, 81, (i) => { const x = -0.2 + 0.4 * rnd(i, 1); return [x, s.my + 0.125 + 0.04 * rnd(i, 2) - 0.6 * x * x]; }, () => 0.0065, mul(DEEP, 0.3)); },
  },

  // The Registry's, and exact, until it sang at her. She has done her coat up three times this morning and it is still wrong.
  surveyor: {
    skin: mixc(mixc(BONE, C.rose, 0.12), C.brass, 0.18), temple: 0.94, cheek: 1.0, jaw: 0.88, chin: 1.13, gaunt: 0.45, ridge: 0.7, brow: mul(C.brass, 0.42), thick: 0.8, browY: 0.03, slope: 0.0, eye: mul(C.sage, 0.9), open: 0.92, big: 0.98, cant: -0.1,
    nose: 1.2, noseW: 1.04, tip: 0.35, mouth: 1.06, full: 0.85, blush: 1.1, age: 0.3, mood: { knit: 0.28, up: 0.2 },
    wear: (s) => {
      const c = mixc(C.slate, C.frost, 0.18);
      s.coat(c, { wide: 0.94, drop: 0.03, edge: C.frost, open: mul(C.slate, 0.4), w0: 0.006 });
      s.neck(0.92);
      // One side of the collar up, and one down.
      s.collar(C.paper, { h: 0.26, r: 0.43, flare: 0.02, open: 0.2 });
      for (const [q, up] of [[-1, 0.2], [1, -0.02]]) s.web(8, 3, (u, v) => { const e = q * lerp(0.18, 1.7, u); const r = lerp(0.49, 0.72, v); return [sin(e) * r, -1.27 + up * (1 - 0.4 * u) * v - (0.26 - up) * v - 0.06 * cos(e), -0.15 + cos(e) * r * 0.86]; }, { c: (_u, v) => mul(c, v > 0.7 ? 1.25 : 0.95), mat: MAT.coat, here: () => 0.03 }, q < 0);
      // Every tab is on the button under its own, so there is one over at the top.
      s.body.ball(s.onCoat(-0.17, -1.38, 0.05), 0.05, { c: C.brass, mat: MAT.metal, seg: 8, g: 0.6 });
      for (let i = 0; i < 4; i++) {
        const y = -1.80 - i * 0.25;
        const tab = [0, 0.33, 0.66, 1].map((v) => s.onCoat(lerp(0.26, -0.20, v), y + 0.17 * v, 0.04 + 0.03 * sin(v * PI)));
        s.body.strip(tab, [0.13, 0.13, 0.13, 0.10], [0.45, 0.85, 0.1], { c: (_u, v) => mul(C.frost, v > 0.9 ? 0.4 : 0.62), mat: MAT.coat, g: 0.7 });
        const p = s.onCoat(-0.17, y + 0.155, 0.075);
        s.body.ball(p, 0.05, { c: C.brass, mat: MAT.metal, seg: 8, g: 0.6 });
      }
      s.ears();
      const h = mixc(mul(C.brass, 0.62), C.dust, 0.25);
      s.hair(h, { ...combed(0.62, 0.0), lift: () => 0.075, strands: 28, streak: mul(C.brass, 0.85) });
      for (const [q, k] of [[-1, 1], [1, 0.7]]) s.lock([[q * 0.62, 0.62, 0.38], [q * 0.76, 0.3, 0.36], [q * 0.74, -0.1 * k, 0.32], [q * 0.70, -0.52 * k, 0.38]], 0.034, h);
      // Tied at the neck with registry tape, and forward over the shoulder.
      for (let i = 0; i < 4; i++) { const w = 0.05 * (i - 1.5); s.lock([[0.5 + w, -0.5, -0.5], [0.72 + w * 0.5, -0.88, -0.14], [0.77 + w, -1.2, 0.28 - w], [0.7 + w * 2.2, -1.6, 0.62], [0.62 + w * 2.8, -1.9 - 0.1 * rnd(i, 3), 0.78]], 0.075, mul(h, 0.85 + 0.12 * i), { end: 0.1 }); }
      s.head.ball([0.73, -0.98, -0.02], [0.15, 0.08, 0.15], { c: mul(C.ember, 0.7), mat: MAT.cloth, seg: 9 });
      // The shade she reads instruments under: green, and lit through.
      s.web(44, 1, (u, v) => { const a = (u - 0.5) * TAU; return s.skull(a, 0.74 - 0.12 * (0.5 - 0.5 * cos(a)) - v * 0.09, 0.115); }, { c: mul(C.slate, 0.8), mat: MAT.cloth }, true);
      const vis = (u: number, v: number, k: number): P3 => { const a = (u - 0.5) * 2.5; const p = s.skull(a, 0.69, 0.11); const q = v * max(0, cos(a * 1.2)) ** 0.7; return [p[0] * (1 + 0.1 * q), p[1] - 0.17 * q - k, p[2] + 0.42 * q]; };
      s.web(22, 5, (u, v) => vis(u, v, 0), { c: (_u, v) => mul(EYESHADE, v > 0.85 ? 1.5 : 0.8 + 0.4 * v), mat: MAT.glass, glow: 0.12, rim: 1 });
      s.web(22, 3, (u, v) => vis(u, v, 0.012), { c: (_u, v) => mul(EYESHADE, 0.6 + 0.6 * v), mat: MAT.glass, glow: 0.2 }, true);
      // Maps in a tube on her back, and the strap of it.
      s.body.tube([[-0.72, -1.7, -0.5], [-1.0, -0.85, -0.5], [-1.28, 0.0, -0.5]], [0.17, 0.17, 0.17], { c: (_u, v) => mul(C.brass, v > 0.9 ? 0.8 : 0.42), mat: MAT.coat, seg: 12 });
      s.body.tube([[-1.27, -0.03, -0.5], [-1.345, 0.2, -0.5]], [0.125, 0.135], { c: (u, v) => mul(C.paper, 0.7 + 0.2 * sin(u * 40 + v * 9)), mat: MAT.cloth, seg: 11 });
      s.body.strip([0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => s.onCoat(lerp(-1.9, 0.55, v), lerp(-1.42, -2.9, v), 0.05)), 0.13, [-0.5, 0.85, 0], { c: mul(C.brass, 0.5), mat: MAT.coat });
    },
  },

  // The first lamplighter there was. A broad man with bad teeth, kind about the eyes, as long as somebody is saying his name.
  corin: {
    skin: mixc(mul(C.paper, 0.9), C.gold, 0.16), waxen: true, temple: 1.12, cheek: 1.16, jaw: 1.28, chin: 0.95, gaunt: 0.12, ridge: 1.1, brow: mul(mixc(C.bone, C.brass, 0.4), 0.55), thick: 1.5, browY: 0.012, slope: 0.075, eye: mul(C.gold, 0.75), shine: 0.55, open: 0.62, big: 1.0, cant: -0.75,
    nose: 1.02, noseW: 1.45, tip: 0.1, mouth: 1.18, full: 0.85, lip: mul(mixc(C.rose, C.gold, 0.45), 0.6), blush: 0.35, age: 0.5, mood: { smile: 0.12, squint: 0.25, grief: 0.12, blink: 0.12 }, give: 0.6,
    wear: (s) => {
      const wax = mixc(mul(C.paper, 0.9), C.gold, 0.16);
      const W = { c: (u: number, v: number): RGB => mul(wax, 0.84 + 0.12 * sin(u * 9 + v * 6)), mat: MAT.wax, glow: 0.12, g: 0.86 };
      s.coat(mul(mixc(C.dust, C.lilac, 0.3), 0.85), { wide: 1.16, drop: 0.1, edge: mul(C.brass, 0.8), open: mul(C.slate, 0.5), w0: 0.02 });
      s.neck(1.26);
      s.collar(mul(mixc(C.dust, C.lilac, 0.3), 0.75), { h: 0.3, r: 0.6, flare: 0.08, open: 0.45, mat: MAT.coat });
      s.ears();
      // Where his hair was it has run, and set, and run again.
      s.web(56, 10, (u, v) => {
        const a = (u - 0.5) * TAU;
        const q = abs(a);
        const run = 0.5 + 0.5 * sin(a * 6.5 + 0.8) * cos(a * 2.3 + 0.4);
        const e = lerp(q < 1.3 ? 0.86 : lerp(0.86, 0.3, ramp(1.3, 1.9, q)), q < 1.0 ? 0.52 : -0.45, run ** 2.6);
        const y = lerp(1.12, e, v);
        const p = s.skull(a, y, 0.03 + 0.05 * sin(clamp(v * 1.1) * PI) + 0.07 * run * ramp(0.4, 0.85, v) * (v > 0.97 ? 0.2 : 1));
        p[1] += 0.16 * (1 - v) ** 1.5;
        return p;
      }, W, true);
      s.head.tube([[0.03, 1.2, -0.02], [0.03, 1.34, -0.02], [0.02, 1.42, -0.01]], [0.3, 0.16, 0.1], { ...W, seg: 13 });
      // The wick, burning very low.
      s.head.rod([[0.02, 1.38, 0], [0.03, 1.5, 0.01], [0.06, 1.58, 0.02]], 0.024, { c: mul(C.brass, 0.25), mat: MAT.cloth });
      s.head.ball([0.065, 1.60, 0.03], [0.055, 0.1, 0.055], { c: mul(C.gold, 1.4), mat: MAT.wax, seg: 8, glow: 1.7, rim: 0 });
      s.head.ball([0.065, 1.57, 0.05], [0.03, 0.05, 0.03], { c: mul(C.ember, 1.2), mat: MAT.wax, seg: 6, glow: 1.6, rim: 0 });
      // Down over the collar, and on to the coat.
      const runs = [[-1.75, 0.16, 0.2], [-1.12, 0.13, 0.55], [-0.86, 0.12, 0.18], [-0.30, 0.10, 0.34], [0.24, 0.15, 0.12], [0.52, 0.11, 0.78], [1.02, 0.15, 0.28], [1.5, 0.13, 0.5]];
      const run = (e: number): number => runs.reduce((q, [a, w, l]) => max(q, l * sqrt(max(0, 1 - ((e - a) / w) ** 2)) ** 0.8), 0.07 + 0.03 * sin(e * 5));
      s.web(150, 6, (u, v) => {
        const e = lerp(-2.3, 2.3, u);
        const l = run(e);
        return s.onCoat(e + 0.03 * sin(v * l * 9), -1.31 - 0.05 * abs(sin(e)) - v * (0.09 + l), 0.035 + 0.03 * sin(v * PI) + 0.10 * l * ramp(0.55, 0.88, v) * (v > 0.98 ? -0.4 : 1));
      }, { ...W, here: () => 0 });
      s.body.ball([0.62, -1.9, 0.72], [0.12, 0.14, 0.05], { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 9, g: 0.6, glow: 0.12 });
    },
    marks: (s) => {
      teeth(s, [[-0.15, 0.055, 0.045, 0.5], [-0.085, 0.06, 0.075, 0.35], [-0.02, 0.065, 0.055, 0.3], [0.1, 0.07, 0.08, 0.45], [0.165, 0.05, 0.04, 0.6]]);
      // One run has got as far as his cheek.
      const from = s.m.nv;
      s.web(5, 14, (u, v) => { const x = 0.50 + 0.03 * sin(v * 7) + (u - 0.5) * (0.075 + 0.05 * v ** 4); const y = 0.42 - v * 0.86; return [x, y, s.over(x, y) + 0.004 + (0.022 + 0.022 * v ** 3) * sin(u * PI)]; }, { c: (u) => mul(mixc(C.paper, C.gold, 0.14), 0.85 + 0.12 * sin(u * PI)), mat: MAT.wax, glow: 0.12, g: 0.7, rim: 0.6 }, false);
      s.cling(from);
    },
  },
};
