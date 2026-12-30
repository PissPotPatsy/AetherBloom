// Faces met once: see bustfolk.ts for how a head is described. Saltmere, the Glass Orchard, and three who are only heard of.

import { MAT, P3, RGB } from './gl';
import type { Sculpt, Who } from './bust';
import type { FarFolk } from './cue';
import { BONE, FAIR, bun, crossed, edge, parted } from './bustkit';
import { C, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd } from './cast3';

const { sin, cos, abs, max, min, hypot, PI } = Math;

const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: P3): P3 => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const icy = (u: number, v: number): RGB => mixc(C.frost, C.lilac, 0.3 + 0.3 * sin(u * 9 + v * 7));

/** A hand on the end of a sleeve. `up` is where the fingers point, `out` the way the palm looks; `glass` how much of each finger has gone. */
function hand(s: Sculpt, at: P3, o: { up: P3; out: P3; thumb: number; skin: RGB; k?: number; curl?: number; glass?: number; elbow: P3; sleeve: RGB; cuff?: RGB }): void {
  const k = o.k ?? 1;
  const y = unit(o.up);
  const x = unit(cross(y, o.out));
  const z = cross(x, y);
  const p = (a: number, b: number, c: number): P3 => add(add(add(at, x, a * k), y, b * k), z, c * k);
  const sk = { c: (u: number, v: number): RGB => mul(o.skin, 0.84 + 0.08 * sin(u * 9 + v * 5)), mat: MAT.skin };
  const ice = { c: icy, mat: MAT.glass, glow: 0.22, rim: 2.2 };
  const wrist = p(0, -0.2, -0.01);
  const mid = add(wrist, [o.elbow[0] - wrist[0], o.elbow[1] - wrist[1], o.elbow[2] - wrist[2]], 0.28);
  s.body.tube([mid, wrist, p(0, -0.05, 0)], [0.13 * k, 0.1 * k, 0.11 * k], { ...sk, seg: 10 }, false);
  s.body.tube([o.elbow, add(mid, [0, 0, 0]), add(mid, [wrist[0] - mid[0], wrist[1] - mid[1], wrist[2] - mid[2]], 0.3)], [0.3 * k, 0.2 * k, 0.185 * k], { c: (u, v) => (v > 0.86 && o.cuff ? o.cuff : mul(o.sleeve, 0.8 + 0.12 * sin(u * 23 + v * 9))), mat: MAT.coat, seg: 13 }, false);
  s.body.ball(p(0, 0.0, 0), [0.155 * k, 0.18 * k, 0.1 * k], { ...sk, seg: 10 });
  const g = o.glass ?? 0;
  for (let i = 0; i < 5; i++) {
    const th = i === 4;
    const l = [0.31, 0.37, 0.35, 0.27, 0.25][i];
    const r = [0.043, 0.045, 0.043, 0.037, 0.047][i] * k;
    let a = 0.25 * (o.curl ?? 0.2);
    let b = th ? -0.03 : 0.12;
    let c = th ? 0.03 : 0.0;
    const side = th ? o.thumb * 0.11 : (i - 1.5) * 0.079 * -o.thumb;
    const pts: P3[] = [p(side, b, c)];
    for (let j = 0; j < 4; j++) {
      const w = l / 4;
      a += (o.curl ?? 0.2) * (th ? 0.35 : 0.72);
      b += cos(a) * w * (th ? 0.75 : 1);
      c += sin(a) * w;
      pts.push(p(side + (th ? o.thumb * 0.035 * (j + 1) * (1 - j * 0.18) : -o.thumb * (i - 1.5) * 0.007 * (j + 1)), b, c));
    }
    const n = Math.round(4 * (1 - g));
    if (n > 0) s.body.tube(pts.slice(0, n + 1), [r, r * 0.98, r * 0.9, r * 0.8, r * 0.5].slice(0, n + 1), { ...sk, seg: 7 });
    if (n < 4) s.body.tube(pts.slice(n), [r, r * 0.98, r * 0.9, r * 0.78, r * 0.45].slice(n), { ...ice, seg: 7 });
  }
}
/** Salt, as it grows: small square crystals, each its own way up. */
function crust(s: Sculpt, on: 'head' | 'body', n: number, seed: number, spot: (i: number) => P3, r = 0.03): void {
  for (let i = 0; i < n; i++) {
    const q = r * (0.35 + 0.95 * rnd(i, seed) ** 3);
    s[on].box(spot(i), [q, q, q], { c: mul(i % 4 ? C.paper : C.frost, 0.7 + 0.25 * rnd(i, seed + 3)), mat: 17, glow: 0.14, rim: 0.6 }, [1, rnd(i, seed + 1), 0.4], [0.1, 1, rnd(i, seed + 2)]);
  }
}
/** Nothing dries on a mouth: what would lie there lies on the chin. */
const dry = (x: number, y: number): [number, number] => (abs(x) < 0.38 && abs(y + 0.6) < 0.15 ? [x, y - 0.24] : [x, y]);
/** A plait, one lump over another, along a line. */
function plait(s: Sculpt, n: number, at: (v: number) => P3, r: (v: number) => number, c: RGB): void {
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1);
    const q = r(v);
    const p = at(v);
    s.head.ball([p[0], p[1] + (i % 2 ? 0.2 : -0.2) * q, p[2] + (i % 2 ? 0.18 : -0.1) * q], [q, q * 0.98, q * 0.9], { c: (u, w) => mul(c, 0.68 + 0.35 * sin(u * 16 + w * 12 + i * 2)), mat: MAT.hair, seg: 8, g: 0.8 });
  }
}

/** Black hair, as it is by lamplight: brown at the bottom of it. */
const JET = mixc(mul(C.brass, 0.13), C.plum, 0.07);

export const FAR: Record<FarFolk, Who> = {
  // Thirty years of white ground. His eyes have shut down to slits against it, and the creases are the only part of him it hasn't burnt.
  raker: {
    skin: mixc(mul(mixc(C.brass, C.rose, 0.18), 0.62), C.bone, 0.17), temple: 0.98, cheek: 1.06, jaw: 1.1, chin: 1.07, gaunt: 0.85, ridge: 1.55, brow: mixc(C.slate, C.bone, 0.35), thick: 1.5, browY: -0.035, slope: 0.03, eye: mul(C.slate, 1.6), open: 0.52, big: 0.92, cant: -0.3,
    nose: 1.12, noseW: 1.16, hump: 0.85, mouth: 1.12, full: 0.6, blush: 0.9, age: 0.75, mood: { squint: 0.6, frown: 0.2 }, shade: 0.12,
    wear: (s) => {
      s.coat(mixc(C.dust, C.bone, 0.1), { wide: 1.03, edge: C.bone, open: mul(C.bone, 0.6), w0: 0.03, paint: (fr, v, c) => mixc(c, C.paper, 0.5 * ramp(0.45, 0.1, v) * max(0, sin(fr * 70 + v * 30))) });
      s.neck(1.05);
      s.collar(mixc(C.dust, C.bone, 0.45), { h: 0.24, r: 0.53, flare: 0.1, open: 0.5 });
      s.ears();
      s.hair(mixc(mul(C.slate, 0.8), C.bone, 0.18), { edge: edge(0.62, -0.1, -0.7), lift: () => 0.05, top: 0.7, strands: 22 });
      // A close cap with a long peak to it, and a cloth sewn on behind to keep the sun off his neck.
      const cloth = mixc(C.bone, C.dust, 0.3);
      s.web(40, 8, (u, v) => {
        const a = (u - 0.5) * TAU;
        const e = v * PI * 0.5;
        const y = 0.58 - 0.1 * abs(a) / PI;
        const p = s.skull(a, y, 0.1);
        // It has lost what shape it had, and goes over to one side.
        const slump = sin(v * PI) * (0.1 + 0.05 * sin(a * 2 + 1)) + 0.035 * sin(a * 5 + v * 7) * sin(v * PI);
        return [(p[0] * (1 + slump)) * sin(e) ** 0.75 - 0.14 * cos(e), y + (1.2 - y) * cos(e) + 0.05 * sin(a * 3 + 2) * sin(v * PI), (p[2] + 0.1) * (1 + slump) * sin(e) ** 0.75 - 0.1 - 0.1 * cos(e)];
      }, { c: (u, v) => mul(cloth, (v > 0.86 ? 0.55 : 0.8) + 0.12 * sin(u * 23 + v * 8) + (v > 0.7 && v < 0.86 ? 0.14 * sin(u * 60) : 0)), mat: MAT.cloth, rim: 1 }, true);
      for (const f of [false, true]) s.web(18, 4, (u, v) => {
        const a = (u - 0.5) * 2.5;
        const p = s.skull(a, 0.6, 0.11);
        const o = 0.42 * v * max(0.12, cos(a * 0.92)) ** 0.7;
        return [p[0] * (1 + 0.1 * v), 0.6 - 0.2 * v - 0.06 * a * a + 0.02 * sin(a * 5) * v - (f ? 0.02 : 0), p[2] + o];
      }, { c: (_u, v) => mul(cloth, f ? 0.3 : v > 0.8 ? 1 : 0.8), mat: MAT.cloth, rim: 1 }, f);
      for (const f of [false, true]) s.web(26, 7, (u, v) => {
        const a = lerp(1.22, TAU - 1.22, u);
        const p = s.skull(a > PI ? a - TAU : a, lerp(0.56, 0.1, v), 0.12 + 0.1 * v + 0.03 * sin(u * 34) * v - (f ? 0.02 : 0));
        return [p[0], lerp(0.56, -1.08, v), p[2] + 0.1 * v * v];
      }, { c: (u, v) => mul(cloth, (f ? 0.35 : 0.8) + 0.1 * sin(u * 34) * v), mat: MAT.cloth, rim: 1, here: (p) => ramp(-1.4, -0.4, p[1]) }, !f);
      // The rake on his shoulder.
      const wood = (u: number, v: number): RGB => mul(mixc(C.bone, C.brass, 0.35), 0.55 + 0.1 * sin(v * 70 + u * 4));
      const top: P3 = [1.3, 1.02, 0.1];
      s.body.tube([[1.0, -3.6, 0.85], [1.14, -1.4, 0.5], top], [0.055, 0.052, 0.045], { c: wood, mat: MAT.wood, seg: 8 });
      s.body.tube([[0.88, 1.09, 0.32], [1.72, 0.95, -0.12]], [0.06], { c: wood, mat: MAT.wood, seg: 8 });
      for (let i = 0; i < 7; i++) { const b: P3 = [0.92 + i * 0.125, 1.08 - i * 0.021, 0.3 - i * 0.066]; s.body.tube([b, add(b, [0.02, 0.24, 0.08])], [0.026, 0.014], { c: wood, mat: MAT.wood, seg: 5 }); }
      crust(s, 'body', 26, 3, (i) => add([0.86 + 0.85 * rnd(i, 1), 0, 0.33 - 0.45 * rnd(i, 1)], [0, 1.11 - 0.15 * rnd(i, 1) + 0.1 * rnd(i, 2), 0.03]), 0.036);
    },
    marks: (s) => {
      // Where he has screwed his eyes up, the skin stayed pale.
      const pale = mixc(s.w.skin, C.bone, 0.1);
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) s.line([[q * 0.49, 0.045 - i * 0.045], [q * 0.53, 0.06 - i * 0.06], [q * 0.57, 0.08 - i * 0.075]], 0.026, pale, { off: 0.008 });
      s.flecks(80, 7, (i) => { const x = -0.54 + 1.08 * rnd(i, 1); return dry(x, -0.76 - 0.22 * rnd(i, 2) + 0.7 * x * x); }, (i) => 0.008 + 0.006 * rnd(i, 3), (i) => (i % 2 ? mul(C.bone, 0.9) : mul(C.slate, 0.6)));
      s.flecks(16, 9, (i) => [(i % 2 ? 1 : -1) * (0.16 + 0.36 * rnd(i, 1)), 0.24 + 0.05 * rnd(i, 2)], (i) => 0.007 + 0.006 * rnd(i, 3), C.paper, 0.05);
      s.flecks(12, 8, (i) => [(i % 2 ? 1 : -1) * (0.3 + 0.24 * rnd(i, 1)), -0.12 - 0.22 * rnd(i, 2)], (i) => 0.008 + 0.012 * rnd(i, 3), C.paper, 0.08);
    },
  },
  // Out of the tank and mortified about it. All politeness: brows up, hand up, the burial shirt sticking to her, the salt drying white.
  brined: {
    skin: mixc(mixc(C.bone, C.sage, 0.4), C.frost, 0.12), temple: 0.97, cheek: 0.96, jaw: 0.8, chin: 0.94, gaunt: 1.1, ridge: 0.6, brow: mul(C.paper, 0.7), thick: 0.7, browY: 0.045, slope: 0.09, eye: mul(C.sage, 1.2), shine: 0.12, open: 0.94, big: 1.1, cant: -0.9,
    nose: 1.16, noseW: 0.84, hump: 0.1, tip: -0.6, mouth: 0.86, full: 0.55, lip: mixc(C.lilac, C.sage, 0.4), blush: 0, age: 0.95, mood: { grief: 0.6, up: 0.3, smile: 0.04 },
    wear: (s) => {
      const wet = mixc(mixc(C.sage, C.teal, 0.55), C.frost, 0.12);
      s.coat(mul(wet, 0.8), { wide: 0.8, drop: 0.1, fold: 0.13, folds: 12, mat: MAT.cloth, edge: C.paper, open: mul(C.sage, 0.45), w0: 0.022 });
      s.neck(0.78);
      // A little gathered frill, gone flat.
      s.web(40, 3, (u, v) => { const e = lerp(0.2, TAU - 0.2, u); const q = 0.45 + 0.2 * v; return [sin(e) * q, -1.18 - 0.16 * v - 0.05 * cos(e) + 0.03 * sin(u * 90) * v, -0.17 + cos(e) * q * 0.95]; }, { c: (u, v) => mul(C.bone, 0.62 + 0.2 * v + 0.14 * sin(u * 90)), mat: MAT.cloth, here: () => 0.1 }, true);
      s.ears();
      const h = mixc(mixc(C.paper, C.sage, 0.35), C.dust, 0.12);
      s.hair(h, { edge: parted(0.84, 0.06, -0.8), part: true, lift: () => 0.035, strands: 30, streak: mul(C.sage, 0.7), rough: 0.9 });
      // It has come down with the wet, and stays wherever it stuck.
      for (const q of [-1, 1]) for (let i = 0; i < 6; i++) s.lock([[q * (0.08 + 0.09 * i), 0.93 - 0.03 * i, 0.56 - 0.07 * i], [q * (0.5 + 0.04 * i), 0.6, 0.52 - 0.1 * i], [q * (0.68 + 0.02 * i), 0.05, 0.36 - 0.11 * i], [q * (0.6 + 0.05 * i), -0.62, 0.34 - 0.09 * i], [q * (0.42 + 0.13 * i), -1.36, 0.42 - 0.09 * i], [q * (0.4 + 0.16 * i), -1.9 - 0.3 * rnd(i, q + 3), 0.62 - 0.07 * i]], 0.088, mul(h, 0.85 + 0.2 * rnd(i, q + 2)), { flat: 0.5, end: 0.3 });
      s.lock([[-0.04, 0.95, 0.58], [0.16, 0.72, 0.74], [0.21, 0.4, 0.81], [0.17, 0.24, 0.84]], 0.022, h, { flat: 0.4 });
      crust(s, 'body', 80, 11, (i) => { const e = (i % 2 ? 1 : -1) * (0.75 + 0.95 * rnd(i, 1)); return s.onCoat(e, -1.5 - 0.42 * rnd(i, 2) ** 1.6, 0.03); }, 0.034);
      hand(s, [-0.86, -1.5, 1.0], { up: [0.3, 1, 0.12], out: [0.25, 0, 1], thumb: 1, skin: mixc(C.bone, C.sage, 0.4), k: 1.05, curl: 0.24, elbow: [-1.24, -3.1, 0.5], sleeve: wet, cuff: C.paper });
    },
    marks: (s) => {
      s.flecks(22, 13, (i) => dry(-0.5 + rnd(i, 1), i % 2 ? 0.42 + 0.4 * rnd(i, 2) : -0.8 + 0.5 * rnd(i, 2)), (i) => 0.009 + 0.013 * rnd(i, 3), C.paper, 0.12);
    },
  },
  // Nan Corra, in her tank. Small and round and nearly asleep, the brine up to her breast and her lashes white with crystal.
  elder: {
    skin: mixc(C.paper, C.frost, 0.22), temple: 1.0, cheek: 1.14, jaw: 1.0, chin: 0.84, gaunt: 0.45, ridge: 0.6, brow: C.paper, thick: 0.9, browY: 0.02, slope: 0.07, eye: mul(C.frost, 1.1), shine: 0.35, open: 0.42, big: 1.0, cant: -0.7,
    nose: 0.84, noseW: 1.2, tip: 0.5, mouth: 0.84, full: 0.52, lip: mixc(C.lilac, C.paper, 0.45), blush: 0.1, age: 1, mood: { up: 0.35, looky: 0.3, jaw: 0.03 }, give: 0.3, small: 0.94,
    wear: (s) => {
      s.coat(mul(C.bone, 0.85), { edge: C.frost, w0: 0.02 });
      s.neck(0.9);
      const h = mul(C.paper, 0.9);
      s.hair(h, { edge: parted(0.78, 0.0, -0.72), part: true, lift: () => 0.07, strands: 22 });
      const rim = s.hood(mul(C.bone, 0.85), { deep: 0.36, wide: 1.03, high: 0.98, back: 1.1, slack: 0.03, rim: C.frost, lining: mul(C.teal, 0.4), join: 0.32 });
      // It has grown along the edge of her shawl, most where the damp climbs.
      crust(s, 'head', 84, 21, (i) => { const q = i % 2 ? 1 : -1; const p = rim(0.5 + q * 0.4 * rnd(i, 1) ** 0.75); return add(p, [0.05 * (rnd(i, 2) - 0.5), 0.05 * (rnd(i, 3) - 0.3), 0.03 * rnd(i, 4)]); }, 0.036);
      crossed(s, mul(C.bone, 0.8), C.frost, { y: -1.22 });
      // The tank: green glass to her breast, the brine a little under the lip of it, and salt all round the edge.
      const R = (e: number): P3 => [sin(e) * 1.72, 0, -0.1 + cos(e) * 1.05];
      s.web(36, 6, (u, v) => { const p = R((u - 0.5) * 3.3); return [p[0], -1.78 - 2.0 * v, p[2]]; }, { c: (u, v) => mul(mixc(C.teal, C.sage, 0.4 + 0.3 * sin(u * 13 + v * 4)), v < 0.1 ? 0.8 : lerp(0.42, 0.2, v) + (abs(sin(u * 11 + 0.6)) > 0.97 ? 0.35 : 0)), mat: MAT.glass, glow: 0.07, here: () => 0, rim: 1.6 });
      s.web(36, 5, (u, v) => { const p = R((u - 0.5) * 3.3); const k = lerp(1, 0.55, v); return [p[0] * k, -1.86 + 0.012 * sin(u * 40 + v * 9), -0.1 + (p[2] + 0.1) * k]; }, { c: (_u, v) => mul(C.teal, lerp(0.75, 0.4, v)), mat: MAT.glass, glow: 0.05, here: () => 0, rim: 1.4 }, true);
      const lip: P3[] = []; for (let i = 0; i <= 30; i++) { const p = R((i / 30 - 0.5) * 3.3); lip.push([p[0], -1.76, p[2]]); }
      s.body.tube(lip, [0.05], { c: mul(C.brass, 0.75), mat: MAT.metal, seg: 7 }, false);
      crust(s, 'body', 74, 29, (i) => { const p = R((rnd(i, 1) - 0.5) * 3); return [p[0], -1.73 + 0.06 * rnd(i, 2) - 0.2 * rnd(i, 3) ** 3, p[2] + 0.05]; }, 0.046);
    },
    marks: (s) => {
      // The lashes.
      const from = s.m.nv;
      for (const q of [-1, 1]) {
        const zc = s.over(q * 0.292, 0.03) + 0.088 - 0.27;
        for (let i = 0; i < 19; i++) {
          const top = i < 11;
          const p = top ? (i / 10) * 2 - 1 : ((i - 11) / 7) * 2 - 1;
          const x = p * (top ? 0.185 : 0.15);
          const y = top ? 0.066 + 0.024 * (1 - p * p) - 0.02 * p : -0.036 - 0.034 * (1 - p * p) - 0.02 * p;
          const l = top ? 0.015 + 0.018 * rnd(i, 3) : 0.009 + 0.008 * rnd(i, 3);
          const z = zc + Math.sqrt(0.0729 - min(0.05, x * x + (y - 0.03) ** 2)) + 0.045;
          s.head.box([q * (0.292 + x), y - l * 0.5, z], [0.011, l, 0.011], { c: mul(C.paper, 0.9), mat: 17, glow: 0.12 }, [1, 0.5 * p * q + 0.5 * rnd(i, 4), 0.4]);
        }
      }
      s.cling(from, 0);
      s.flecks(26, 26, (i) => dry(-0.5 + rnd(i, 1), i % 2 ? 0.35 + 0.35 * rnd(i, 2) : -0.8 + 0.6 * rnd(i, 2)), (i) => 0.010 + 0.014 * rnd(i, 3), C.paper, 0.12);
    },
  },
  // Twenty. He went to see her twice, and he knows it. He has taken his cap off to ask, and doesn't know where to put it.
  grandson: {
    skin: mixc(mul(C.brass, 0.72), C.bone, 0.2), temple: 0.95, cheek: 0.96, jaw: 0.94, chin: 1.1, gaunt: 0.42, ridge: 0.9, brow: JET, thick: 1.15, browY: 0.0, slope: 0.05, eye: mul(C.brass, 0.34), open: 0.86, big: 1.04, cant: -0.35,
    nose: 1.14, noseW: 0.96, hump: 0.25, tip: -0.5, mouth: 0.94, full: 1.0, blush: 0.7, mood: { grief: 0.35, looky: -0.3, frown: 0.15 },
    wear: (s) => {
      // A Saltmere jersey, knitted thick, rolled at the neck.
      const wool = mixc(C.slate, C.teal, 0.35);
      s.coat(wool, { wide: 0.92, fold: 0.02, mat: MAT.cloth, paint: (fr, v, c) => mul(abs(v - 0.36) < 0.05 ? mixc(c, C.bone, 0.7) : c, 0.84 + 0.2 * sin(fr * 230)) });
      s.neck(0.86);
      s.body.tube([[0, -1.44, -0.15], [0, -1.38, -0.15], [0, -1.22, -0.15], [0, -1.1, -0.16], [0, -1.12, -0.16]], [[0.5, 0.52], [0.53, 0.55], [0.51, 0.53], [0.47, 0.49], [0.4, 0.42]], { c: (u, v) => mul(wool, (0.95 + 0.25 * sin(u * 210)) * (v > 0.9 ? 0.4 : 1)), mat: MAT.cloth, seg: 40, rim: 1.1 }, false);
      // His ears stick out.
      for (const q of [-1, 1]) {
        const x = s.wide(-0.02);
        s.head.ball([q * (x + 0.075), -0.03, -0.06], [0.11, 0.2, 0.06], { c: mixc(s.w.skin, C.rose, 0.3), mat: MAT.skin, g: 0.8, seg: 10 });
        s.head.ball([q * (x + 0.08), -0.02, -0.01], [0.06, 0.12, 0.03], { c: mul(mixc(s.w.skin, C.plum, 0.4), 0.45), mat: MAT.skin, g: 0.8, seg: 7 });
      }
      const h = JET;
      s.hair(h, { edge: edge(0.72, 0.18, -0.6), lift: (a, v) => 0.07 + 0.03 * v * abs(sin(a)), strands: 26, streak: mul(JET, 1.7), rough: 0.8 });
      // Flat where the cap was, and standing up where it wasn't.
      for (let i = 0; i < 6; i++) { const x = -0.34 + i * 0.13; const d = 0.24 * rnd(i, 5); s.lock([[x * 0.7 - 0.06, 1.04, 0.42], [x - 0.02, 0.93, 0.68], [x + 0.08, 0.76, 0.78], [x + 0.2, 0.7 - d * 0.6, 0.78], [x + 0.27, 0.68 - d, 0.75]], 0.085, mul(h, 0.9 + 0.5 * rnd(i, 6)), { flat: 0.45 }); }
      for (let i = 0; i < 7; i++) { const a = 1.3 + 0.9 * rnd(i, 2); const q = i % 2 ? 1 : -1; s.lock([s.skull(q * a, 0.75, 0.05), s.skull(q * a, 0.72, 0.14), s.skull(q * a * 1.04, 0.62 - 0.1 * rnd(i, 3), 0.24)], 0.045, h); }
      // The cap, wrung round in both hands.
      const cloth = mixc(C.dust, C.bone, 0.3);
      s.body.ball([0, -2.0, 1.1], [0.42, 0.25, 0.2], { c: (u, v) => mul(cloth, 0.62 + 0.2 * sin(u * 21 + v * 9)), mat: MAT.cloth, seg: 16 }, undefined, (n) => [n[0], n[1] + 0.1 * sin(n[0] * 5 + 1), n[2]]);
      for (const q of [-1, 1]) hand(s, [q * 0.4, -1.98, 1.16], { up: [-q, 0.35, 0.1], out: [0, -0.35, -1], thumb: q, skin: s.w.skin, k: 0.92, curl: 1.1, elbow: [q * 1.45, -2.9, 0.6], sleeve: wool, cuff: mul(wool, 1.3) });
    },
  },
  // Broad, brown-freckled, brisk. The knife is tied to her wrist for when she drops it; she tells it like the weather.
  grafter: {
    skin: mixc(mixc(FAIR, C.brass, 0.3), C.rose, 0.06), temple: 1.03, cheek: 1.14, jaw: 1.09, chin: 0.94, gaunt: 0.25, ridge: 0.85, brow: mul(C.dust, 0.42), thick: 0.95, browY: 0.012, slope: -0.015, eye: mul(C.sage, 0.62), open: 0.76, big: 0.98, cant: 0.45,
    nose: 0.94, noseW: 1.24, hump: 0.75, mouth: 1.16, full: 0.8, blush: 0.8, age: 0.5, mood: { smile: 0.08, knit: 0.12 },
    wear: (s) => {
      const coat = mixc(C.plum, C.lilac, 0.06);
      s.coat(coat, { wide: 1.02, edge: C.lilac, open: mul(C.plum, 0.4), w0: 0.02 });
      s.neck(1.04);
      s.collar(C.lilac, { h: 0.18, r: 0.52, flare: 0.07, open: 0.3 });
      const ap = mul(C.sage, 0.78);
      s.web(12, 8, (u, v) => { const x = (u - 0.5) * lerp(1.0, 1.7, v); return [x, -1.86 - 1.8 * v, 0.76 - 0.15 * x * x + 0.03]; }, { c: (u, v) => mul(ap, (v < 0.08 || abs(u - 0.5) > 0.46 ? 1.1 : 0.78) + 0.07 * sin(u * 30 + v * 17)), mat: MAT.cloth, here: () => 0 });
      for (const q of [-1, 1]) s.body.strip([[q * 0.44, -1.29, -0.05], [q * 0.5, -1.46, 0.34], [q * 0.46, -1.88, 0.74]], 0.14, [1, 0, 0], { c: ap, mat: MAT.cloth });
      s.ears();
      const h = mixc(C.dust, C.slate, 0.12);
      s.hair(h, { edge: edge(0.76, 0.05, -0.72), lift: (a, v) => 0.1 + 0.05 * v * abs(sin(a)), strands: 22, streak: mul(C.bone, 0.7), rough: 1 });
      // The bun has slid, and a cloth is tied up over the front of her hair to keep the splinters out.
      bun(s, [-0.66, 0.92, -0.42], 0.36, h);
      s.web(44, 5, (u, v) => { const a = (u - 0.5) * 2 * 2.1; return s.skull(a, lerp(1.0, 0.72, v) - 0.17 * abs(a) ** 1.3 * 0.7, 0.15 + 0.035 * sin(v * PI)); }, { c: (u, v) => mul(mixc(C.lilac, C.bone, 0.3), 0.72 + 0.12 * sin(v * 17 + u * 9) + (Math.floor(u * 44) % 6 === 0 ? 0.2 : 0)), mat: MAT.cloth, rim: 1 }, true);
      const kn = s.skull(0.42, 0.84, 0.21);
      s.head.ball(kn, [0.1, 0.085, 0.07], { c: mul(C.lilac, 0.85), mat: MAT.cloth, seg: 8 });
      for (const [x, y] of [[0.27, 0.12], [0.02, 0.29], [0.2, -0.13]]) s.head.strip([kn, add(kn, [x * 0.6, y * 0.7, 0.05]), add(kn, [x, y, -0.05])], [0.05, 0.16, 0.05], y > 0.2 ? [1, 0, 0.2] : [-0.3, 1, 0.1], { c: mul(C.lilac, 0.8), mat: MAT.cloth });
      for (const [q, k] of [[-1, 0.8], [1, 1]]) s.lock([[q * 0.6, 0.6, 0.42], [q * 0.78, 0.34, 0.36], [q * 0.78, -0.02, 0.3], [q * 0.72, -0.3 * k, 0.36]], 0.034, h);
      // Her hand up, glass to the second knuckle, and the knife on its twine.
      hand(s, [-1.02, -1.36, 0.98], { up: [-0.08, 1, 0.06], out: [0.2, 0, 1], thumb: 1, skin: s.w.skin, k: 1.12, curl: 0.3, glass: 0.75, elbow: [-1.3, -3.2, 0.5], sleeve: coat, cuff: C.lilac });
      const tw = mixc(C.brass, C.bone, 0.45);
      for (let i = 0; i < 3; i++) { const r: P3[] = []; for (let j = 0; j <= 12; j++) { const e = (j / 12) * TAU; r.push([-1.03 + cos(e) * 0.145, -1.62 - 0.035 * i + 0.02 * sin(e), 0.95 + sin(e) * 0.14]); } s.body.tube(r, [0.016], { c: tw, mat: MAT.cloth, seg: 5 }, false); }
      s.body.tube([[-0.93, -1.68, 1.08], [-0.81, -1.72, 1.14], [-0.77, -1.76, 1.14]], [0.014], { c: tw, mat: MAT.cloth, seg: 5 });
      s.body.tube([[-0.77, -1.73, 1.14], [-0.74, -1.95, 1.15]], [0.04, 0.048], { c: mul(C.brass, 0.5), mat: MAT.wood, seg: 8 });
      s.body.tube([[-0.74, -1.94, 1.15], [-0.72, -2.08, 1.15], [-0.66, -2.22, 1.15]], [[0.012, 0.05], [0.012, 0.05], [0.004, 0.01]], { c: C.frost, mat: MAT.metal, seg: 6 });
    },
    marks: (s) => {
      // Bark, more than once.
      s.line([[0.3, -0.24], [0.38, -0.33], [0.43, -0.44]], 0.02, mixc(s.w.skin, C.paper, 0.6), { off: 0.01 });
      s.line([[-0.42, -0.3], [-0.36, -0.37]], 0.016, mixc(s.w.skin, C.paper, 0.6), { off: 0.01 });
      s.flecks(24, 34, (i) => [(i % 2 ? 1 : -1) * (0.13 + 0.38 * rnd(i, 1)), -0.08 - 0.2 * rnd(i, 2)], (i) => 0.012 + 0.009 * rnd(i, 3), mul(mixc(C.brass, C.rose, 0.3), 0.55));
    },
  },
  // Somebody's father. A big quiet man who has not slept, and round his neck, not nearly going round, a small boy's scarf.
  glassgardener: {
    skin: mixc(mul(C.brass, 0.33), C.plum, 0.16), temple: 1.04, cheek: 1.04, jaw: 1.12, chin: 1.08, gaunt: 0.5, ridge: 1.2, brow: JET, thick: 1.2, browY: 0.0, slope: 0.075, eye: mul(C.brass, 0.3), open: 0.7, big: 1.0, cant: -0.65,
    nose: 1.02, noseW: 1.42, mouth: 1.12, full: 1.3, lip: mixc(mul(C.rose, 0.3), mul(C.brass, 0.25), 0.4), blush: 0.2, age: 0.5, mood: { grief: 0.4, frown: 0.1 },
    wear: (s) => {
      const coat = mixc(C.teal, C.slate, 0.4);
      s.coat(coat, { wide: 1.12, edge: C.frost, open: mul(C.bone, 0.55), w0: 0.035 });
      s.neck(1.2);
      s.ears();
      // Cropped close, gone back at the temples, and grey over the ears.
      const n = (a: number): number => { const q = abs(a); return lerp(lerp(1.0, 0.94, ramp(0.0, 0.7, q)), 0.1, ramp(0.7, 1.35, q)) - 0.75 * ramp(1.4, 2.4, q); };
      s.hair(mixc(JET, C.dust, 0.16), { edge: n, lift: () => 0.02, strands: 29, rough: 0, streak: mixc(JET, C.bone, 0.2) });
      // The scarf: gold and red, dropped stitches, tied once because that is as far as it goes.
      const wool = (u: number, v: number): RGB => mul(Math.floor(v * 9) % 2 ? C.gold : C.ember, 0.7 + 0.18 * sin(u * 20 + v * 60));
      const pts: P3[] = [];
      for (let i = 0; i <= 24; i++) { const e = (i / 24) * TAU; pts.push([sin(e) * 0.53, -1.22 - 0.12 * cos(e), -0.12 + cos(e) * 0.52]); }
      s.body.tube(pts, [0.085], { c: wool, mat: MAT.cloth, seg: 9, g: 0.85 }, false);
      s.body.ball([0.02, -1.36, 0.48], [0.12, 0.11, 0.09], { c: mul(C.ember, 0.8), mat: MAT.cloth, seg: 9 });
      for (const [x, l] of [[-0.12, 0.42], [0.15, 0.34]]) s.body.strip([[x * 0.4, -1.4, 0.52], [x, -1.6, 0.68], [x * 1.4, -1.6 - l, 0.78]], [0.1, 0.19, 0.2], [1, 0, 0], { c: (u, v) => wool(u, v * 0.6), mat: MAT.cloth });
      // He has hold of the end of it, with what he has to hold it with.
      hand(s, [-0.36, -2.02, 1.12], { up: [0.42, 1, 0], out: [0.25, 0, -1], thumb: 1, skin: s.w.skin, k: 1.15, curl: 0.16, glass: 0.75, elbow: [-1.5, -3.3, 0.6], sleeve: coat, cuff: C.frost });
    },
    marks: (s) => {
      // A beard kept short, with grey in it.
      const from = s.m.nv;
      s.web(30, 9, (u, v) => {
        const t = (u - 0.5) * 2;
        const a = abs(t);
        const y = lerp(lerp(s.my - 0.15, -0.16, a ** 2.6), -1.12, v ** 0.9);
        const p = s.at(t * 1.36, max(y, -1.05));
        const n = 0.045 * sin(clamp(v * 2.4) * PI * 0.5) * (1 - 0.5 * a) + 0.01 * sin(t * 40 + v * 13);
        return [p[0] + sin(t * 1.36) * n, p[1] - max(0, -1.05 - y), p[2] + cos(t * 1.36) * n];
      }, { c: (u, v) => mul(mixc(JET, C.bone, 0.05 + 0.3 * max(0, sin(u * 61 + v * 23)) * (1 - 0.6 * abs(u - 0.5))), 0.9), mat: MAT.hair, g: 0.7, rim: 0.5 });
      s.cling(from, 1);
    },
  },
  // Nineteen, with a wide mouth and a long throat. Her hair is up in a crown and it is crooked: she did it herself, for once.
  ysel: {
    skin: mixc(mixc(BONE, C.gold, 0.18), C.rose, 0.05), temple: 1.02, cheek: 1.1, jaw: 0.9, chin: 0.9, gaunt: 0.12, ridge: 0.45, brow: mul(C.brass, 0.42), thick: 0.95, browY: 0.03, slope: 0.03, eye: mixc(mul(C.slate, 1.5), C.lilac, 0.25), shine: 0.15, open: 0.92, big: 1.12, cant: 0.45,
    nose: 0.84, noseW: 1.12, tip: 0.3, mouth: 1.16, full: 1.12, blush: 0.9, mood: { grief: 0.28 },
    wear: (s) => {
      // Woven, not cut: a straight neck and a border worked by hand, from before there were collars.
      const cloth = mixc(C.plum, C.rose, 0.12);
      s.coat(mul(cloth, 0.95), { wide: 0.86, drop: 0.04, fold: 0.09, folds: 10, mat: MAT.cloth });
      s.web(120, 4, (u, v) => s.onCoat((u - 0.5) * 3.6, -1.34 - 0.2 * v, 0.02), { c: (u, v) => (abs(((u * 24) % 1) - 0.5) * 2 > abs(v - 0.5) * 2.2 ? mul(C.rose, 0.9) : mul(C.bone, 0.7)), mat: MAT.cloth, here: () => 0.03 });
      s.neck(0.8);
      s.ears();
      const h = mixc(C.brass, C.gold, 0.32);
      s.hair(h, { edge: parted(0.80, 0.02, -0.7), part: true, lift: (a, v) => 0.09 + 0.04 * v * abs(sin(a)), strands: 22, streak: mul(C.brass, 0.75), rough: 0.9 });
      plait(s, 21, (v) => { const e = lerp(-1.75, 1.6, v); return [sin(e) * 0.83, 0.4 + cos(e) * 0.83 + 0.13 * sin(e), 0.2 - 0.08 * cos(e)]; }, (v) => 0.135 + 0.02 * sin(v * PI), h);
      // What it has let go of.
      for (const [q, k] of [[-1, 1], [1, 0.7]]) s.lock([[q * 0.14, 0.88, 0.6], [q * 0.46, 0.68, 0.62], [q * 0.65, 0.22, 0.48], [q * 0.66, -0.3 * k, 0.44], [q * 0.6, -0.66 * k, 0.48]], 0.036, h);
      s.lock([[0.7, 0.3, 0.1], [0.84, 0.0, 0.14], [0.8, -0.5, 0.16], [0.88, -0.95, 0.2]], 0.05, h);
      // Her shawl is off her head, for the singing.
      for (const q of [-1, 1]) s.web(12, 8, (u, v) => { const e = lerp(2.7, 0.75, u) * q; return s.onCoat(e, -1.5 - 0.08 * abs(sin(e)) - (0.55 + 0.75 * u * u) * v, 0.09 + 0.08 * sin(v * PI) + 0.03 * sin(u * 17 + v * 6)); }, { c: (u, v) => (v > 0.86 || u > 0.95 ? mul(C.rose, 0.9) : mul(mixc(C.dust, C.plum, 0.3), 0.8 + 0.12 * sin(v * 17 + u * 8))), mat: MAT.cloth, here: () => 0.03, rim: 1 }, q > 0);
    },
    marks: (s) => s.flecks(9, 43, (i) => [(i % 2 ? 1 : -1) * (0.08 + 0.3 * rnd(i, 1)), -0.1 - 0.12 * rnd(i, 2)], (i) => 0.010 + 0.006 * rnd(i, 3), mul(mixc(C.brass, C.rose, 0.4), 0.6)),
  },
  // Fifteen. One plait still has its ribbon. The other came undone when she took the ribbon out to tie back the gate.
  bess: {
    skin: mixc(mixc(FAIR, C.rose, 0.1), C.brass, 0.06), temple: 1.05, cheek: 1.12, jaw: 1.1, chin: 0.86, gaunt: 0, ridge: 0.7, brow: mul(C.brass, 0.2), thick: 1.35, browY: -0.01, slope: 0.0, eye: mul(C.sage, 0.7), open: 0.98, big: 1.16, cant: -0.1, nose: 0.8, noseW: 1.2, tip: 0.8, mouth: 0.96, full: 1.05, blush: 1.5, mood: { grief: 0.3 }, small: 0.9,
    wear: (s) => {
      // The smock is dry to the breast, and dark from there down.
      const linen = mixc(C.bone, C.brass, 0.15);
      s.coat(linen, { wide: 0.86, fold: 0.08, folds: 13, mat: MAT.cloth, paint: (fr, v, c) => (v > 0.4 + 0.02 * sin(fr * 40) ? mul(mixc(C.teal, C.slate, 0.5), 0.55) : v > 0.36 ? mul(c, 0.55) : abs(v - 0.2) < 0.03 ? mul(c, 0.7 + 0.35 * sin(fr * 150)) : mul(c, 0.8)) });
      s.neck(0.88);
      s.collar(linen, { h: 0.15, r: 0.5, flare: 0.04, open: 0.14 });
      s.ears();
      const h = mixc(mul(C.brass, 0.32), C.plum, 0.12);
      s.hair(h, { edge: parted(0.72, -0.04, -0.72), part: true, lift: () => 0.085, strands: 22, streak: mul(C.brass, 0.5) });
      for (const q of [-1, 1]) s.lock([[q * 0.04, 0.92, 0.6], [q * 0.4, 0.7, 0.62], [q * 0.68, 0.24, 0.4], [q * 0.74, -0.2, 0.22]], 0.09, h);
      plait(s, 9, (v) => [-0.8 - 0.05 * sin(v * 3), -0.3 - v * 1.35, 0.2 + 0.4 * v], (v) => 0.125 - 0.035 * v, h);
      const rib = mul(C.rose, 1.05);
      s.head.ball([-0.8, -1.72, 0.62], [0.08, 0.06, 0.08], { c: rib, mat: MAT.cloth, seg: 7 });
      for (const [x, y] of [[-0.22, 0.06], [0.2, 0.08], [-0.1, -0.34], [0.09, -0.3]]) s.head.strip([[-0.8, -1.72, 0.66], [-0.8 + x * 0.6, -1.72 + y * 0.8 + 0.04, 0.72], [-0.8 + x, -1.72 + y, 0.68]], [0.03, 0.1, 0.06], [0.2, 1, 0], { c: rib, mat: MAT.cloth });
      for (let i = 0; i < 8; i++) s.lock([[0.7 + 0.02 * i, 0.1, 0.26 - 0.05 * i], [0.8 + 0.03 * i, -0.4, 0.26 - 0.04 * i], [0.72 + 0.06 * i, -0.85, 0.34 - 0.05 * i], [0.82 + 0.05 * i + 0.1 * rnd(i, 1), -1.25, 0.42 - 0.05 * i], [0.6 + 0.11 * i, -1.75 - 0.25 * rnd(i, 2), 0.72 - 0.08 * i]], 0.088, mul(h, 0.85 + 0.35 * rnd(i, 3)), { flat: 0.5, end: 0.3 });
      s.lock([[0.06, 0.88, 0.62], [0.24, 0.68, 0.76], [0.4, 0.4, 0.72], [0.44, 0.24, 0.7]], 0.026, h);
      // A halter over her shoulder. It was for the first of them; the rest would follow.
      for (let i = 0; i < 3; i++) { const r: P3[] = []; for (let j = 0; j <= 14; j++) { const e = lerp(-2.4, 0.9 + 0.12 * i, j / 14); const y = -1.5 - 0.06 * i - 1.1 * ramp(-0.9, 0.9, e) ** 1.2 - 0.12 * ramp(-1.4, -0.6, e); r.push(s.onCoat(e, y, 0.05 + 0.02 * i)); } s.body.tube(r, [0.036], { c: (u, v) => mul(mixc(C.brass, C.bone, 0.35), 0.55 + 0.25 * sin(v * 150 + u * 6)), mat: MAT.cloth, seg: 6 }, false); }
    },
  },
  // From before anyone was called anything. Thirty, five nights awake, and the sling still tied on her with nothing in it.
  rivermother: {
    skin: mixc(mul(C.brass, 0.46), C.plum, 0.2), temple: 1.0, cheek: 1.22, jaw: 0.98, chin: 0.96, gaunt: 0.55, ridge: 0.85, brow: JET, thick: 1.0, browY: 0.012, slope: 0.045, eye: mul(C.brass, 0.36), open: 0.66, big: 1.06, cant: 0.55,
    nose: 0.96, noseW: 1.32, hump: 0.2, mouth: 1.06, full: 1.34, lip: mixc(mul(C.rose, 0.34), mul(C.brass, 0.3), 0.5), blush: 0.3, age: 0.36, mood: { grief: 0.35 },
    wear: (s) => {
      const skin = s.w.skin;
      s.coat(mul(skin, 0.85), { wide: 0.92, fold: 0, mat: MAT.skin });
      s.neck(0.92);
      s.ears();
      // Bark cloth, beaten soft, wound under one arm and over the other.
      const bark = mixc(mul(C.brass, 0.7), C.dust, 0.35);
      s.web(40, 8, (u, v) => { const e = (u - 0.5) * 4.6; const top = -1.92 + 0.5 * clamp((sin(e) + 0.1) * 1.05); return s.onCoat(e, lerp(top, -3.8, v), 0.05 + 0.02 * sin(u * 40 + v * 9)); }, { c: (u, v) => mul(v < 0.08 ? mul(C.bone, 0.75) : bark, 0.68 + 0.14 * sin(v * 60 + u * 7) * sin(u * 31)), mat: MAT.cloth, here: () => 0.02, rim: 1 }, false);
      // The sling, from the shoulder to the hip. It hangs the way it hung.
      for (const f of [0, 1]) s.web(26, 6, (u, v) => { const e = lerp(1.35, -1.0, u); const y = lerp(-1.42, -2.55, u ** 0.8); const w = lerp(0.3, 0.75, sin(u * PI)); return s.onCoat(e, y - w * (v - 0.35), 0.1 + 0.34 * sin(u * PI) * v * (1 - 0.4 * v) - 0.02 * f + 0.02 * sin(v * 19 + u * 5)); }, { c: (u, v) => mul(mixc(C.bone, C.ember, 0.12), (f ? 0.35 : 0.68) + 0.12 * sin(v * 26 + u * 6) + (v < 0.06 ? 0.12 : 0)), mat: MAT.cloth, here: () => 0.02, rim: 1 }, f > 0);
      const h = mul(JET, 1.15);
      s.hair(h, { edge: parted(0.80, -0.05, -0.8), part: true, lift: () => 0.075, strands: 16, streak: mul(JET, 2.1) });
      // Many small cords of hair, bound at the ends with reed.
      for (const q of [-1, 1]) for (let i = 0; i < 9; i++) {
        const o = 0.12 * (rnd(i, q + 4) - 0.5);
        const end: P3 = [q * (0.52 + 0.075 * i) + o, -1.0 - 0.6 * rnd(i, q + 6), 0.52 - 0.09 * i];
        s.lock([[q * (0.1 + 0.05 * i), 0.98 - 0.02 * i, 0.54 - 0.09 * i], [q * (0.5 + 0.035 * i), 0.7, 0.54 - 0.11 * i], [q * (0.74 + 0.01 * i), 0.1, 0.38 - 0.1 * i], [q * (0.68 + 0.045 * i), -0.5, 0.4 - 0.09 * i], end], 0.047, mul(h, 1.1 + 0.8 * rnd(i, q + 8)), { flat: 0.9, end: 0.6 });
        s.head.tube([add(end, [0, 0.1, 0]), add(end, [0, -0.03, 0])], [0.042, 0.036], { c: (_u, v) => mul(C.brass, v * 5 % 1 > 0.5 ? 0.9 : 0.55), mat: MAT.cloth, seg: 7 });
      }
      // Five beads of river clay, one to a note.
      const cord: P3[] = []; for (let i = 0; i <= 18; i++) { const e = (i / 18 - 0.5) * 3.6; cord.push([sin(e) * 0.5, -1.3 - 0.22 * cos(e) ** 2 * (cos(e) > 0 ? 1 : 0), -0.14 + cos(e) * 0.6]); }
      s.body.tube(cord, [0.014], { c: mul(C.bone, 0.5), mat: MAT.cloth, seg: 5 }, false);
      for (let i = 0; i < 5; i++) { const e = (i - 2) * 0.24; s.body.ball([sin(e) * 0.52, -1.32 - 0.22 * cos(e) ** 2, -0.12 + cos(e) * 0.63], [0.058, 0.066, 0.05], { c: mul(mixc(C.bone, C.ember, 0.15 * i), 0.85), mat: MAT.stone, seg: 8 }); }
    },
    marks: (s) => {
      // The river clay everyone wore on the chin, nearly washed off.
      const clay = mixc(s.w.skin, C.bone, 0.3);
      s.line([[0.008, -0.765], [0.004, -0.8], [0, -0.84], [-0.004, -0.88], [-0.004, -0.92], [0, -0.96]], 0.045, clay, { off: 0.007, even: true });
      for (const q of [-1, 1]) s.flecks(3, 77, (i) => [q * (0.075 + 0.02 * i), -0.8 - 0.065 * i], () => 0.018, clay);
    },
  },
};
