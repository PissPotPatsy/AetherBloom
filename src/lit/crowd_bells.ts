// Faces met once, in the two places that keep names: the Bellwold, which rings them, and Quire, which writes them down.
// See bustfolk.ts for how a head is described.

import { MAT, P3, RGB } from './gl';
import type { Sculpt, Who } from './bust';
import type { BellsFolk } from './cue';
import { BONE, FAIR, WARM, bun, buttons, combed, crossed, edge, moustache, parted } from './bustkit';
import { C, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd } from './cast3';

const { sin, cos, abs, max, min, PI } = Math;

/** Ink that has been on somebody long enough to be theirs. */
const INKED = mixc(mul(C.ink, 4.2), C.plum, 0.12);
const inky = (u: number, v: number): RGB => mul(INKED, 1 + 0.4 * sin(u * 12 + v * 7));

/**
 * A hand. `u` is the way its fingers go, `n` the way its palm looks, `q` 1 for a right hand and -1 for a left; `curl` how far
 * each finger is shut, from the first. The arm comes to it from `from`, in a sleeve.
 */
function hand(s: Sculpt, at: P3, u: P3, n: P3, q: number, k: number, c: RGB | ((u: number, v: number) => RGB), curl: number[], arm: { from: P3; c: RGB; cuff?: RGB; bare?: number; thumb?: number }): void {
  const t: P3 = [q * (u[1] * n[2] - u[2] * n[1]), q * (u[2] * n[0] - u[0] * n[2]), q * (u[0] * n[1] - u[1] * n[0])];
  const p = (a: number, b: number, d: number): P3 => [0, 1, 2].map((i) => at[i] + (t[i] * a + u[i] * b + n[i] * d) * k) as P3;
  const sk = { c, mat: MAT.skin, g: 0.8, rim: 1.5 };
  const w = p(0, -0.24, 0);
  const f = arm.from;
  const b = arm.bare ?? 0.12;
  const on = (v: number): P3 => [0, 1, 2].map((i) => lerp(w[i], f[i], v)) as P3;
  s.body.tube([p(0, 0.02, 0), p(0, -0.13, 0), w, on(b + 0.04)], [0.13 * k, 0.115 * k, 0.1 * k, 0.12 * k], { ...sk, seg: 11 });
  s.body.tube([on(b), on(b + 0.02), on((b + 1) / 2), f], [0.13 * k, 0.17 * k, 0.21 * k, 0.29 * k], { c: (_u, v) => mul(arm.c, 0.85 + 0.12 * sin(v * 31)), mat: MAT.coat, seg: 14 }, false);
  if (arm.cuff) s.body.tube([on(b - 0.01), on(b), on(b + 0.14), on(b + 0.15)], [0.14 * k, 0.185 * k, 0.2 * k, 0.17 * k], { c: arm.cuff, mat: MAT.cloth, seg: 14 }, false);
  for (const [x, y, r] of [[0.075, 0.03, 0.115], [-0.075, 0.02, 0.105], [0, -0.05, 0.12]]) s.body.ball(p(x, y, 0), [r * k, r * k * 1.05, r * k * 0.95], { ...sk, seg: 9 });
  for (let i = 0; i < 4; i++) {
    const x = 0.135 - i * 0.09;
    const l = [0.36, 0.41, 0.385, 0.29][i];
    const pts: P3[] = [p(x, 0.06, 0)];
    let a = 0;
    let y = 0.12;
    let z = 0;
    pts.push(p(x, y, 0));
    for (const [g, e] of [[0.45, 0.8], [0.32, 1.25], [0.25, 0.8]]) { a += curl[i] * e; y += cos(a) * l * g; z += sin(a) * l * g; pts.push(p(x * (1 - 0.12 * curl[i]), y, z)); }
    s.body.tube(pts, [0.052, 0.054, 0.048, 0.043, 0.026].map((r) => r * k), { ...sk, seg: 7 });
  }
  const th = arm.thumb ?? 0.3;
  s.body.tube([p(0.09, -0.08, 0.02), p(0.2, 0.04, 0.05), p(0.24 - 0.13 * th, 0.17, 0.09 + 0.1 * th), p(0.23 - 0.27 * th, 0.27, 0.1 + 0.15 * th)], [0.068, 0.06, 0.05, 0.026].map((r) => r * k), { ...sk, seg: 7 });
}
/** Wax in the ear, thumbed in and left. */
function plug(s: Sculpt, q: number, r = 0.075): void {
  const x = s.wide(-0.02) + 0.075;
  s.head.ball([q * x, -0.05, -0.05], [r * 0.8, r * 1.15, r], { c: (u, v) => mul(mixc(C.gold, C.bone, 0.25), 0.8 + 0.12 * sin(u * 14 + v * 9)), mat: MAT.wax, seg: 9, glow: 0.12 });
  s.head.ball([q * (x + 0.03), -0.12, -0.01], r * 0.5, { c: mul(C.gold, 0.8), mat: MAT.wax, seg: 6, glow: 0.12 });
}
/** Cloth drawn close over the skull, down to `e`, creased back from the brow. */
function kerchief(s: Sculpt, c: RGB, hem: RGB, e: (a: number) => number, off = 0.13): void {
  s.web(52, 11, (u, v) => {
    const a = (u - 0.5) * TAU;
    const y = lerp(1.13, e(a), v ** 0.9);
    const p = s.skull(a, y, off * sin(min(1, 0.35 + v * 2.4) * PI * 0.5) + 0.02 * sin(a * 9 + v * 5) * v);
    p[1] += 0.12 * (1 - v) ** 2;
    return p;
  }, { c: (u, v) => (v > 0.93 ? hem : mul(c, 0.84 + 0.14 * sin((u - 0.5) * 50 + v * 5))), mat: MAT.cloth, rim: 1 }, true);
}
/** Wire, or a fine chain, along `pts`. */
const wire = (s: Sculpt, pts: P3[], r: number, c: RGB, own: 'head' | 'body' = 'body'): void => s[own].tube(pts, [r], { c, mat: MAT.metal, seg: 6, g: 0.7, glow: 0.08 }, false);
/** A beard kept short: it goes where the jaw goes, and no further. */
function cropped(s: Sculpt, c: RGB): void {
  const from = s.m.nv;
  s.web(34, 9, (u, v) => {
    const t = (u - 0.5) * 2;
    const a = abs(t);
    const y = lerp(lerp(s.my - 0.15, 0.05, a ** 2.6), -1.05, v ** 0.9);
    const e = t * 1.42;
    const p = s.at(e, y);
    const n = 0.012 + 0.062 * sin(min(1, v * 2.2) * PI * 0.5) * (1 - 0.35 * a) + 0.01 * sin(t * 40 + v * 9);
    return [p[0] + sin(e) * n, p[1] - 0.05 * v * (1 - a), p[2] + cos(e) * n];
  }, { c: (u, v) => mul(c, 0.72 + 0.3 * sin((u - 0.5) * 90 + v * 14)), mat: MAT.hair, rim: 0.9, g: 0.7 });
  s.cling(from, 1);
}
/** Something that has got into the skin: ink, or no sleep. It goes off into the face all round, and lies along `lean`. */
function stain(s: Sculpt, x0: number, y0: number, rx: number, ry: number, c: RGB, k: number, lean = 0, rag = 0): void {
  const from = s.m.nv;
  const at = (u: number, v: number): [number, number] => {
    const x = (u - 0.5) * 2 * rx;
    const y = (0.5 - v) * 2 * ry;
    return [x0 + x * cos(lean) - y * sin(lean), y0 + x * sin(lean) + y * cos(lean)];
  };
  s.web(12, 8, (u, v) => { const [x, y] = at(u, v); return [x, y, s.over(x, y) + 0.005]; }, { c: (u, v) => {
    const d = Math.hypot(u - 0.5, v - 0.5) * 2 * (1 + rag * sin(u * 19 + x0 * 40) * sin(v * 11 + y0 * 30));
    return mixc(s['tone'](...at(u, v)), c, k * ramp(1, 0.25, d));
  }, mat: MAT.skin, g: 0.86, rim: 0.8 });
  s.cling(from);
}
function tired(s: Sculpt, k: number): void {
  for (const q of [-1, 1]) stain(s, q * 0.29, -0.125, 0.19, 0.075, mul(mixc(s.w.skin, C.plum, 0.6), 0.5), k, q * 0.1);
}
/** A quill, its nib at `a`, its feather at `b`. */
function quill(s: Sculpt, a: P3, b: P3, c: RGB, own: 'head' | 'body' = 'body'): void {
  const at = (v: number, k = 0): P3 => [lerp(a[0], b[0], v) + k * 0.05, lerp(a[1], b[1], v), lerp(a[2], b[2], v)];
  s[own].rod([at(0), at(0.5), at(0.9, 0.6)], 0.014, { c: C.bone, mat: MAT.hair });
  s[own].strip([at(0.32), at(0.45, 0.2), at(0.7, 0.4), at(0.9, 1), at(1.04, 2)], [0.02, 0.12, 0.17, 0.14, 0.01], [0.8, 0.1, 0.5], { c: (_u, v) => mixc(c, C.paper, v * 0.7), mat: MAT.hair, glow: 0.05 });
}

/** The boy Tam Ivers, fifteen: all ears and wrists. `up` once somebody has read him his name. */
const boy = (up: boolean): Who => ({
  skin: mixc(BONE, C.lilac, up ? 0.04 : 0.1), temple: 0.97, cheek: 0.95, jaw: 0.84, chin: 0.94, gaunt: 0.5, ridge: 0.6, brow: mul(C.brass, 0.5), thick: 0.95, browY: up ? 0.03 : 0.0, slope: 0.03, eye: mul(C.sage, 1.05), open: up ? 1.0 : 0.7, big: 1.12, cant: -0.2,
  nose: 0.95, noseW: 0.96, tip: 0.6, mouth: 0.95, full: 0.85, blush: up ? 0.7 : 0.2, small: 0.9, mood: up ? { grief: 0.35, up: 0.15 } : { looky: -0.85, blink: 0.22, knit: 0.12 },
  wear: (s) => {
    s.coat(mixc(C.slate, C.dust, 0.3), { wide: 0.76, drop: 0.08, edge: C.frost, open: C.bone, w0: 0.015 });
    s.neck(0.78);
    s.collar(C.frost, { h: 0.24, r: 0.47, flare: 0.05, open: 0.3 });
    s.ears();
    for (const q of [-1, 1]) s.head.ball([q * (s.wide(-0.02) + 0.06), 0.0, -0.12], [0.1, 0.2, 0.05], { c: mixc(mixc(BONE, C.rose, 0.3), C.brass, 0.1), mat: MAT.skin, g: 0.8, seg: 10 });
    const h = mixc(C.brass, C.bone, 0.12);
    s.hair(h, { edge: edge(up ? 0.74 : 0.6, 0.2, -0.62), lift: () => 0.075, strands: 17, rough: 1.4, streak: mul(C.brass, 0.7) });
    // Over his eyes while he writes; pushed back with a wet hand when he stops.
    if (up) for (let i = 0; i < 7; i++) { const x = -0.34 + i * 0.115; s.lock([[x, 0.76, 0.56], [x * 1.1 + 0.05, 1.0, 0.56], [x * 1.1 + 0.08, 1.12, 0.3], [x * 1.1 + 0.1, 1.1, -0.02], [x + 0.1, 0.98, -0.3]], 0.085, i % 2 ? h : mul(h, 0.85)); }
    else for (let i = 0; i < 6; i++) { const x = -0.4 + i * 0.15; s.lock([[x * 0.6, 1.08, 0.36], [x * 0.9, 0.88, 0.66], [x + 0.05, 0.56, 0.78], [x + 0.09, 0.32 + 0.09 * rnd(i, 4), 0.8]], 0.075, i % 2 ? h : mul(h, 0.85)); }
    // Ink to the elbow. The cuff is turned toward us only when he is asked.
    const slv = mixc(C.slate, C.dust, 0.3);
    if (up) {
      hand(s, [0.86, -1.28, 0.86], [-0.12, 0.98, 0.14], [-0.5, 0, 0.87], -1, 1.15, inky, [0.35, 0.2, 0.25, 0.4], { from: [1.12, -2.9, 0.62], c: slv, cuff: mul(C.paper, 0.9), bare: 0.1 });
      // Sewn in, the way every clerk's is.
      for (let i = 0; i < 8; i++) if (i !== 3) s.body.box([0.755 + i * 0.043, -1.82 + 0.012 * (i % 2), 1.04 - 0.35 * abs(i - 3.5) ** 2 * 0.014], [0.008, 0.036 + 0.018 * (i % 3 ? 0 : 1), 0.02], { c: mul(C.ember, 0.75), mat: MAT.cloth, g: 0.5 }, [1, 0.03 * (i % 3), 0]);
    } else {
      hand(s, [0.3, -1.95, 1.12], [-0.86, 0.1, 0.5], [0, -0.98, 0.2], -1, 1.0, inky, [0.7, 0.8, 0.9, 1], { from: [1.2, -2.8, 0.7], c: INKED, bare: 0.3, thumb: 0.9 });
      quill(s, [0.04, -2.2, 1.24], [0.46, -1.0, 1.02], C.dust);
    }
  },
  marks: (s) => {
    // Where he has rubbed his nose, and his cheek, and pushed his hair up.
    for (const [x, y, k] of [[0.36, -0.25, 0.7], [0.41, -0.33, 0.8], [0.44, -0.42, 0.55]]) stain(s, x, y, 0.15, 0.035, INKED, k, 0.35, 0.2);
    stain(s, 0.05, -0.2, 0.04, 0.085, INKED, 0.6, -0.1, 0.15);
    if (up) for (let i = 0; i < 3; i++) stain(s, 0.06 + i * 0.11, 0.55 + 0.02 * i, 0.03, 0.15, INKED, 0.7 - 0.12 * i, -0.3, 0.1);
    tired(s, 0.5);
  },
});

export const BELLS: Record<BellsFolk, Who> = {
  // Stout, fifty, and hoarse with it. She has shouted over bells so long that this is only how she talks.
  waxears: {
    skin: mixc(WARM, C.rose, 0.14), temple: 1.0, cheek: 1.14, jaw: 1.16, chin: 0.96, gaunt: 0.1, ridge: 0.9, brow: mul(C.dust, 0.7), thick: 1.1, browY: 0.035, slope: 0.0, eye: mul(C.brass, 0.9), open: 0.88, big: 0.98, cant: -0.2, nose: 0.98, noseW: 1.24, tip: 0.5,
    mouth: 1.16, full: 0.98, blush: 1.5, age: 0.6, mood: { knit: 0.35, squint: 0.3, jaw: 0.12, up: 0.15 },
    wear: (s) => {
      s.coat(mixc(C.plum, C.lilac, 0.12), { wide: 1.08, open: mul(C.bone, 0.8), w0: 0.09, edge: C.plum });
      s.neck(1.16);
      s.ears();
      s.hair(mul(C.dust, 1.1), { edge: edge(0.62, 0.16, -0.7), lift: () => 0.05, strands: 24, streak: mul(C.bone, 0.7) });
      // Tied behind, so that her ears are out: there is no use in covering them now.
      kerchief(s, mul(C.rose, 0.8), C.rose, edge(0.7, 0.3, -0.5));
      s.head.ball([0.3, -0.5, -0.78], [0.2, 0.15, 0.14], { c: mul(C.rose, 0.7), mat: MAT.cloth, seg: 9 });
      for (const q of [-1, 1]) { plug(s, q, 0.095); s.lock([[q * 0.5, 0.66, 0.5], [q * 0.71, 0.4, 0.38], [q * 0.76, 0.14, 0.28], [q * 0.74, -0.08, 0.3]], 0.035, mul(C.dust, 1.1)); }
      crossed(s, mul(C.rose, 0.72), mul(C.rose, 1.05));
      // A hand behind the ear, from habit.
      const from = s.m.nv;
      hand(s, [1.12, -0.12, -0.16], [-0.1, 0.99, 0], [-0.35, 0, 0.94], -1, 1.25, mixc(WARM, C.rose, 0.2), [0.35, 0.3, 0.3, 0.35], { from: [1.5, -2.0, 0.1], c: mixc(C.plum, C.lilac, 0.12), cuff: C.rose, bare: 0.12, thumb: 0.1 });
      s.root(from, -1.9, -0.4);
    },
  },
  // Eight, on a doorstep, with the wax out of the one ear. She is waiting for the end of the second street.
  bellgirl: {
    skin: mixc(FAIR, C.brass, 0.06), temple: 1.02, cheek: 1.17, jaw: 1.02, chin: 0.8, gaunt: 0, ridge: 0.3, brow: mul(C.brass, 0.6), thick: 0.7, browY: 0.045, slope: 0.02, eye: mul(C.teal, 1.0), open: 1.2, big: 1.3, cant: 0.0, nose: 0.62, noseW: 1.0, tip: 1.4,
    mouth: 0.8, full: 0.9, lip: mixc(mul(C.rose, 0.7), FAIR, 0.45), blush: 1.2, small: 0.8, mood: { looky: 0.4, lookx: 0.7, up: 0.3, wide: 0.35, smile: 0.1 },
    wear: (s) => {
      s.coat(mixc(C.sage, C.lilac, 0.1), { wide: 0.62, drop: -0.16, edge: C.bone, open: mul(C.sage, 0.6), w0: 0.012 });
      s.neck(0.74);
      s.collar(C.bone, { y: -1.2, h: 0.12, r: 0.42, flare: 0.2, open: 0.25 });
      buttons(s, 0.0, -1.7, 3, C.bone, 0.04);
      s.ears();
      const h = mixc(C.brass, C.gold, 0.2);
      // Cut round a bowl, and put behind her ears to listen.
      s.hair(h, { edge: (a) => { const q = abs(a); return q < 1.0 ? 0.47 : q < 1.45 ? lerp(0.47, 0.18, (q - 1.0) / 0.45) : lerp(0.18, -0.55, ramp(1.45, 1.75, q)); }, lift: (a, v) => 0.10 + 0.13 * sin(min(1, v * 1.3) * PI * 0.5) * ramp(1.3, 1.9, abs(a)), strands: 22, rough: 0.5, streak: mul(C.brass, 0.75) });
      for (const q of [-1, 1]) for (let i = 0; i < 7; i++) {
        const a = q * (1.62 + i * 0.13);
        s.lock([s.skull(a - q * 0.1, 0.42, 0.1), s.skull(a, 0.05, 0.2), s.skull(a, -0.36, 0.25), s.skull(a - q * 0.06, -0.68 - 0.05 * rnd(i, 3), 0.17)], 0.11, i % 2 ? h : mul(h, 0.86), { end: 0.5, flat: 0.5 });
      }
      plug(s, -1, 0.085);
      // The other one, warm, between finger and thumb.
      hand(s, [0.62, -1.68, 0.92], [-0.2, 0.94, 0.28], [-0.75, -0.1, 0.65], -1, 0.86, mixc(FAIR, C.rose, 0.12), [0.62, 0.95, 1.1, 1.2], { from: [1.05, -3.0, 0.6], c: mixc(C.sage, C.lilac, 0.1), cuff: C.bone, thumb: 0.62 });
      s.body.ball([0.46, -1.33, 1.14], [0.095, 0.115, 0.095], { c: (u, v) => mul(mixc(C.gold, C.bone, 0.2), 0.85 + 0.12 * sin(u * 14 + v * 9)), mat: MAT.wax, seg: 10, glow: 0.2 });
    },
    marks: (s) => s.flecks(12, 82, (i) => [(i % 2 ? 1 : -1) * (0.05 + 0.3 * rnd(i, 1)), -0.12 - 0.1 * rnd(i, 2)], (i) => 0.011 + 0.006 * rnd(i, 3), mul(mixc(C.brass, C.rose, 0.4), 0.55)),
  },
  // He reads the glass each morning and writes down how far it has come up. A heavy man, and not a hopeful one.
  warden: {
    skin: mixc(mul(C.brass, 0.52), C.plum, 0.16), temple: 1.04, cheek: 1.06, jaw: 1.12, chin: 1.08, gaunt: 0.55, ridge: 1.5, brow: mul(C.bone, 0.6), thick: 1.5, browY: -0.028, slope: 0.07, eye: mul(C.brass, 0.75), open: 0.66, big: 0.94, cant: -0.5, nose: 1.14, noseW: 1.5, hump: 0.15,
    mouth: 1.12, full: 1.05, lip: mixc(mul(C.brass, 0.4), C.rose, 0.22), blush: 0.1, age: 0.75, mood: { knit: 0.25, frown: 0.2 }, shade: 0.12,
    wear: (s) => {
      const coat = mixc(C.slate, C.dust, 0.35);
      s.coat(coat, { wide: 1.1, edge: C.brass, open: mul(C.slate, 0.4), w0: 0.02 });
      s.neck(1.16);
      s.hair(mul(C.bone, 0.55), { edge: edge(0.8, 0.1, -0.7), lift: () => 0.04, strands: 34, rough: 1.6 });
      s.hood(mixc(coat, C.brass, 0.12), { deep: 0.42, wide: 1.07, high: 1.06, back: 1.2, rim: C.brass, lining: mul(C.slate, 0.5), slack: 0.035, join: 0.4, mat: MAT.coat });
      for (const q of [-1, 1]) plug(s, q, 0.09);
      crossed(s, coat, C.brass, { mat: MAT.coat });
      // The small glass, on its chain: brimful. The brass ring is where it stood when he was given it.
      const y = -1.84;
      for (const q of [-1, 1]) wire(s, [0, 0.35, 0.7, 1].map((v): P3 => [q * lerp(0.62, 0.05, v), lerp(-1.36, y + 0.42, v) - 0.05 * sin(v * PI), lerp(0.42, 1.0, v ** 0.6)]), 0.018, C.brass);
      s.body.tube([[0, y - 0.36, 1.02], [0, y + 0.27, 1.02]], [0.105, 0.105], { c: mul(C.ink, 0.9), mat: MAT.glass, seg: 14, rim: 2.4 });
      s.body.tube([[0, y + 0.27, 1.02], [0, y + 0.34, 1.02]], [0.107, 0.107], { c: C.frost, mat: MAT.glass, seg: 14, rim: 2, glow: 0.15 }, false);
      for (const [yy, r, h] of [[y + 0.37, 0.13, 0.05], [y - 0.39, 0.135, 0.06], [y - 0.2, 0.115, 0.016]]) s.body.tube([[0, yy - h, 1.02], [0, yy + h, 1.02]], [r, r], { c: C.gold, mat: MAT.metal, seg: 14, glow: 0.1 });
    },
    marks: (s) => { cropped(s, mul(C.bone, 0.6)); moustache(s, mul(C.bone, 0.6), 0.55); },
  },
  // Her father rang at Thornbury. She has the end of his rope round her neck, and she has not slept since the bell went in.
  ringdaughter: {
    skin: mixc(mixc(WARM, C.brass, 0.3), C.plum, 0.1), temple: 0.98, cheek: 1.08, jaw: 0.92, chin: 1.04, gaunt: 0.6, ridge: 0.8, brow: mul(C.ink, 1.3), thick: 1.05, browY: -0.005, slope: 0.03, eye: mul(C.plum, 0.75), open: 0.78, big: 1.08, cant: 0.3, nose: 1.06, noseW: 1.0, hump: 0.55,
    mouth: 1.0, full: 1.12, lip: mixc(mul(C.rose, 0.55), C.brass, 0.25), blush: 0.3, age: 0.12, mood: { grief: 0.42, blink: 0.08, frown: 0.12 },
    wear: (s) => {
      s.coat(mixc(C.dust, C.brass, 0.25), { wide: 1.06, drop: 0.04, open: mul(C.bone, 0.55), w0: 0.03, edge: mul(C.brass, 0.5) });
      s.neck(0.88);
      s.ears();
      const h = mixc(mul(C.ink, 2.4), C.plum, 0.14);
      s.hair(h, { edge: parted(0.74, 0.02, -0.72), part: true, lift: () => 0.1, strands: 26, streak: mul(C.slate, 0.7) });
      // One plait, done in the dark.
      for (let i = 0; i < 12; i++) {
        const v = i / 11;
        const p: P3 = [lerp(0.5, 0.78, ramp(0, 0.3, v)) - 0.12 * v + (i % 2 ? 0.05 : -0.05), -0.46 - v * 1.95, lerp(-0.5, 0.84, ramp(0, 0.6, v))];
        s.head.ball(p, [0.17 - 0.05 * v, 0.15, 0.15 - 0.04 * v], { c: (u, w) => mul(h, 0.75 + 0.45 * sin(u * 18 + w * 12 + i * 2)), mat: MAT.hair, seg: 9, g: 0.8 });
      }
      for (const q of [-1, 1]) { s.lock([[q * 0.05, 0.9, 0.62], [q * 0.38, 0.72, 0.68], [q * 0.63, 0.3, 0.52], [q * 0.67, -0.18, 0.42], [q * 0.6, -0.5, 0.48]], 0.034, h); s.lock([[q * 0.5, 0.7, 0.5], [q * 0.74, 0.36, 0.36], [q * 0.78, -0.1, 0.28], [q * 0.84, -0.42, 0.26]], 0.03, h); }
      // The sally: wool worked into the rope where the hands go, in the tower's three colours.
      const rope: P3[] = [];
      for (let i = 0; i <= 34; i++) {
        const v = i / 34;
        const e = lerp(-1, 1, v);
        const a = abs(e);
        rope.push(a < 0.42 ? [sin((e / 0.42) * 2.2) * 0.62, -1.24 - 0.12 * cos((e / 0.42) * 2.2) * -1, -0.16 - cos((e / 0.42) * 2.2) * -0.0 + (a / 0.42) * 0.5 - 0.42 * (1 - a / 0.42)] : [Math.sign(e) * lerp(0.5, 0.34, (a - 0.42) / 0.58), lerp(-1.32, -3.0, (a - 0.42) / 0.58), lerp(0.36, 0.98, ramp(0.42, 0.68, a))]);
      }
      s.body.tube(rope, rope.map((_p, i) => 0.14 + 0.012 * sin(i * 2.3)), { c: (u, v) => mul([mul(C.ember, 0.95), C.bone, mul(C.teal, 0.8)][Math.floor(v * 27 + u) % 3], 0.75 + 0.3 * sin(u * 40 + v * 90)), mat: MAT.cloth, seg: 12, g: 0.7, rim: 1.2 }, false);
    },
    marks: (s) => tired(s, 0.85),
  },
  // Tower-captain at Hollin, the day of the water. She has the tenor, and she is counting.
  jude: {
    skin: mixc(mixc(WARM, mul(C.brass, 0.6), 0.35), C.teal, 0.2), temple: 1.04, cheek: 1.02, jaw: 1.16, chin: 1.02, gaunt: 0.4, ridge: 0.95, brow: mul(C.slate, 0.55), thick: 1.0, browY: -0.02, slope: 0.02, eye: mul(C.frost, 0.9), shine: 0.2, open: 0.8, big: 0.98, cant: -0.1, nose: 1.06, noseW: 1.2, hump: 0.7,
    mouth: 1.1, full: 0.88, lip: mixc(mul(C.rose, 0.5), C.lilac, 0.25), blush: 0.1, age: 0.55, mood: { knit: 0.3, frown: 0.12, looky: 0.1 },
    wear: (s) => {
      // Shirt and waistcoat, and dark to the breast where it has got to.
      s.coat(mul(C.bone, 0.72), { wide: 1.2, mat: MAT.cloth, open: mul(C.bone, 0.45), w0: 0.004, paint: (fr, v, c) => { const q = fr > 0.045 + 0.10 * v && fr < 0.155 + 0.03 * v && v > 0.07 ? mixc(C.brass, C.slate, 0.55) : c; return v > 0.47 + 0.02 * sin(fr * 60) ? mixc(mul(q, 0.4), C.teal, 0.1) : q; } });
      s.neck(1.24);
      s.collar(mul(C.bone, 0.8), { h: 0.16, r: 0.54, flare: 0.1, open: 0.6 });
      s.ears();
      // It was pinned up this morning. The river has had it down.
      const h = mixc(mul(C.slate, 0.7), C.dust, 0.25);
      s.hair(h, { edge: parted(0.84, 0.0, -0.72), part: true, lift: () => 0.04, strands: 20, rough: 1.4, streak: mul(C.bone, 0.55) });
      for (const q of [-1, 1]) {
        s.lock([[q * 0.05, 0.98, 0.52], [q * 0.4, 0.74, 0.62], [q * 0.63, 0.34, 0.46], [q * 0.68, -0.14, 0.36], [q * 0.62, -0.6, 0.42], [q * 0.5, -1.05, 0.42], [q * 0.52, -1.42, 0.5]], 0.075, h, { flat: 0.35, end: 0.25 });
        s.lock([[q * 0.4, 0.86, 0.4], [q * 0.68, 0.46, 0.3], [q * 0.79, 0.0, 0.18], [q * 0.72, -0.6, 0.2], [q * 0.66, -1.2, 0.22], [q * 0.74, -1.62, 0.42]], 0.09, mul(h, 0.85), { flat: 0.35, end: 0.25 });
      }
      for (const [x, l] of [[0.2, 0.0], [-0.16, 0.12]]) s.lock([[x * 0.3, 1.0, 0.46], [x * 1.1, 0.86, 0.64], [x * 1.9, 0.6, s.over(x * 1.9, 0.6) + 0.025], [x * 2.35, 0.36 + l, s.over(x * 2.35, 0.36 + l) + 0.02]], 0.036, mul(C.bone, 0.4), { flat: 0.4 });
      // The tenor's rope, tied up a foot, and tied again.
      const X = 0.98;
      s.body.tube([[X + 0.06, 4.0, 0.6], [X + 0.04, 2.3, 0.72], [X + 0.02, 0.9, 0.86], [X, -0.4, 0.96], [X, -1.5, 1.02], [X - 0.03, -2.4, 1.04], [X + 0.02, -3.4, 1.04]], [0.062], { c: (u, v) => mul(mixc(C.brass, C.bone, 0.5), 0.6 + 0.3 * sin(u * TAU * 2 + v * 190)), mat: MAT.cloth, seg: 9, g: 0.7 }, false);
      for (const y of [0.1, -0.62]) for (let i = 0; i < 3; i++) {
        const r: P3[] = [];
        for (let k = 0; k <= 10; k++) { const e = (k / 10) * TAU; r.push([X + 0.01 + cos(e) * 0.1, y + (i - 1) * 0.085 + sin(e) * (i - 1) * 0.06, 0.95 + sin(e) * 0.1]); }
        s.body.tube(r, [0.062], { c: (u, v) => mul(mixc(C.brass, C.bone, 0.5), 0.55 + 0.25 * sin(u * TAU * 2 + v * 40)), mat: MAT.cloth, seg: 8, g: 0.7 }, false);
      }
      const sk = mixc(mixc(mixc(WARM, mul(C.brass, 0.6), 0.35), C.teal, 0.16), C.rose, 0.1);
      hand(s, [X + 0.17, -1.12, 1.02], [-0.2, 0.1, 0.97], [-0.97, 0, -0.2], -1, 1.15, sk, [0.75, 0.85, 0.9, 0.95], { from: [1.55, -2.5, 0.35], c: mul(C.bone, 0.7), bare: 0.45, thumb: 0.6 });
      hand(s, [X - 0.17, -1.66, 1.02], [0.2, 0.1, 0.97], [0.97, 0, -0.2], 1, 1.15, sk, [0.75, 0.85, 0.9, 0.95], { from: [-0.5, -3.0, 0.8], c: mul(C.bone, 0.5), bare: 0.5, thumb: 0.6 });
    },
    marks: (s) => {
      // Water, still running off her.
      for (const [x, y] of [[-0.2, 0.52], [0.1, 0.44], [-0.44, -0.3], [0.36, -0.42], [0.5, -0.2], [0.06, -0.9], [-0.24, -0.8], [-0.36, 0.36]]) s.flecks(1, 83, () => [x, y], () => 0.016, mixc(C.frost, C.teal, 0.2), 0.12);
    },
  },
  // Name, parish, lamp. Next. Nobody in the line has ever seen what colour her eyes are.
  scribe: {
    skin: mixc(BONE, C.dust, 0.06), temple: 0.94, cheek: 0.9, jaw: 0.86, chin: 1.14, gaunt: 0.85, ridge: 0.6, brow: mul(C.dust, 0.65), thick: 0.6, browY: 0.03, slope: 0.075, eye: mul(C.slate, 1.3), open: 0.72, big: 0.98, cant: -0.5, nose: 1.24, noseW: 0.84, hump: 0.1, tip: -0.8,
    mouth: 0.84, full: 0.5, blush: 0.2, age: 0.7, mood: { looky: -1, blink: 0.26, frown: 0.25 }, shade: 0.15,
    wear: (s) => {
      const coat = mixc(C.slate, C.dust, 0.3);
      s.coat(coat, { wide: 0.84, drop: 0.1, edge: C.frost, open: mul(C.bone, 0.75), w0: 0.05 });
      s.neck(0.8);
      s.collar(C.frost, { h: 0.3, r: 0.42, flare: 0.02, open: 0.16 });
      s.ears();
      const h = mul(C.dust, 1.15);
      s.hair(h, { ...combed(0.7), lift: () => 0.05, strands: 34, streak: mul(C.bone, 0.65) });
      bun(s, [0.34, -0.1, -0.86], 0.33, h);
      // An eyeshade: the roof is glass, and the light comes straight down on the page.
      const green = mixc(C.teal, C.sage, 0.3);
      s.web(34, 2, (u, v) => { const a = (u - 0.5) * 4.6; return s.skull(a, 0.60 - 0.13 * v - 0.04 * a * a * 0.5 + 0.03, 0.065); }, { c: mul(green, 0.55), mat: MAT.coat });
      s.web(26, 6, (u, v) => { const a = (u - 0.5) * 2.5; const p = s.skull(a, 0.50 - 0.03 * a * a, 0.06); const k = v * max(0, cos(a * 1.1)) ** 0.6; return [p[0] * (1 + 0.16 * k), p[1] - 0.24 * k, p[2] + 0.36 * k]; }, { c: (_u, v) => mul(green, v > 0.84 ? 0.95 : 0.42 + 0.2 * v), mat: MAT.coat, glow: 0.12 });
      hand(s, [0.36, -1.86, 1.1], [-0.84, 0.2, 0.5], [-0.2, -0.95, 0.22], -1, 1.08, inky, [0.62, 0.8, 0.95, 1.05], { from: [1.25, -2.9, 0.62], c: coat, cuff: C.frost, bare: 0.14, thumb: 0.9 });
      quill(s, [0.02, -2.2, 1.26], [0.66, -0.82, 0.98], C.frost);
    },
  },
  // On the Registry's step in all weathers, glad of anyone he knows. The cap is the best thing he has ever been given.
  doorclerk: {
    skin: mixc(WARM, mul(C.brass, 0.7), 0.4), temple: 1.02, cheek: 1.24, jaw: 1.06, chin: 0.86, gaunt: 0, ridge: 0.8, brow: mul(C.plum, 0.3), thick: 1.25, browY: 0.04, slope: 0.0, eye: mul(C.brass, 0.7), open: 0.96, big: 1.04, cant: 0.1, nose: 0.86, noseW: 1.3, tip: 0.8,
    mouth: 1.16, full: 1.1, blush: 0.7, mood: { up: 0.3, smile: 0.16 },
    wear: (s) => {
      s.coat(mixc(C.slate, C.lilac, 0.12), { wide: 1.02, edge: C.gold, open: mul(C.slate, 0.6), w0: 0.0 });
      s.neck(1.04);
      s.collar(mixc(C.slate, C.lilac, 0.1), { h: 0.24, r: 0.52, flare: 0.05, open: 0.18, mat: MAT.coat });
      s.collar(C.gold, { y: -1.12, h: 0.05, r: 0.585, flare: 0.0, open: 0.18, mat: MAT.metal });
      for (const q of [-1, 1]) buttons(s, q * 0.24, -1.78, 3, C.gold, 0.055);
      s.ears();
      for (const q of [-1, 1]) s.head.ball([q * (s.wide(-0.02) + 0.06), -0.02, -0.1], [0.11, 0.19, 0.05], { c: mixc(mixc(WARM, mul(C.brass, 0.7), 0.4), C.rose, 0.2), mat: MAT.skin, g: 0.8, seg: 10 });
      const h = mixc(mul(C.plum, 0.4), C.ink, 0.35);
      s.hair(h, { edge: edge(0.62, 0.14, -0.62), lift: () => 0.05, top: 0.84, strands: 30, rough: 1.8, streak: mul(C.plum, 0.6) });
      for (let i = 0; i < 26; i++) { const a = (i % 2 ? 1 : -1) * lerp(1.3, 2.6, rnd(i, 1)); s.head.ball(s.skull(a, abs(a) < 1.8 ? lerp(0.24, 0.5, rnd(i, 2)) : lerp(-0.4, 0.5, rnd(i, 2)), 0.07), 0.085 + 0.03 * rnd(i, 3), { c: (u, v) => mul(h, 0.8 + 0.5 * sin(u * 16 + v * 13 + i)), mat: MAT.hair, seg: 6, g: 0.7 }); }
      // A drum of a cap, dead level, with a badge.
      const cap = mixc(C.gold, C.brass, 0.45);
      s.web(44, 7, (u, v) => { const a = (u - 0.5) * TAU; const y = lerp(1.24, 0.6, clamp((v - 0.3) / 0.7)); const p = s.skull(a, 0.62, 0.12 + 0.05 * clamp((1 - v) / 0.7)); const k = min(1, v / 0.3); return [p[0] * k, y + 0.03 * (1 - k), (p[2] + 0.1) * k - 0.1]; }, { c: (u, v) => (v > 0.7 ? mixc(C.slate, C.lilac, 0.1) : mul(cap, 0.72 + 0.1 * sin(u * 80))), mat: MAT.cloth, rim: 1.1 });
      s.web(22, 4, (u, v) => { const a = (u - 0.5) * 2.2; const p = s.skull(a, 0.6, 0.13); const k = v * max(0, cos(a * 1.3)); return [p[0], 0.62 - 0.09 * k, p[2] + 0.26 * k]; }, { c: mul(C.slate, 0.45), mat: MAT.glass });
      s.head.ball([0, 0.93, s.skull(0, 0.62, 0.17)[2] + 0.02], [0.1, 0.12, 0.035], { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 11, g: 0.6 });
    },
  },
  // The nearest desk. He doesn't look up.
  juniorclerk: boy(false),
  // The same boy, on his feet. It won't come out right any more.
  tam: boy(true),
  // What was built to know every name, with her collar on. A page for a face, blotted twice, and the ink going up into the dark.
  register: {
    skin: C.ink, brow: C.ink, eye: C.ink, bare: true, kind: 'mask', give: 0.55,
    wear: (s) => register(s),
    live: (s, st) => {
      // Two eyes, drawn, wiped away with a wet thumb and drawn again, and none of it dry; and a line where a mouth would go.
      const shut = 1 + 0.6 * (st.wide ?? 0) - 0.85 * (st.blink ?? 0) - 0.3 * (st.squint ?? 0);
      const lx = 0.05 * (st.lookx ?? 0);
      const ly = 0.05 * (st.up ?? 0) + 0.04 * (st.looky ?? 0);
      for (const q of [-1, 1]) {
        for (const [k, off, c, to] of [[1.8, 0.018, mul(C.slate, 0.35), mul(LEAF, 0.3)], [1, 0.024, mul(C.ink, 0.4), mul(C.slate, 0.4)]] as Array<[number, number, RGB, RGB]>) s.web(18, 3, (u, v) => {
          const e = u * TAU;
          const r = (1 - v) * k * (1 + 0.12 * sin(e * 2 + q) + 0.07 * sin(e * 5 + q * 2));
          return page(q * 0.225 + cos(e) * 0.092 * r + lx, 0.05 + sin(e) * 0.052 * r * shut + ly + q * 0.008, off);
        }, { c: (_u, v) => mixc(to, c, ramp(0, 0.7, v)), mat: 17, g: 1.2, rim: 0 });
        s.web(2, 7, (u, v) => page(q * 0.235 + lx * (1 - v) + (u - 0.5) * 0.04 * (1 - v) ** 0.5 + 0.008 * sin(v * 8 + q), lerp(0.02 + ly, -0.3 - 0.12 * (q > 0 ? 1 : 0) - 0.2 * (st.grief ?? 0), v), 0.021), { c: (_u, v) => mixc(mul(C.ink, 0.7), mul(LEAF, 0.35), v), mat: 17, g: 1.2, rim: 0 });
        s.web(8, 1, (u, v) => page(q * lerp(0.1, 0.37, u) + lx * 0.5, 0.2 + 0.05 * sin(u * 2.6) + (0.5 - v) * 0.024 * (1 - u * 0.7) + ly + (1 - u) * (0.07 * (st.grief ?? 0) - 0.05 * (st.knit ?? 0)), 0.02), { c: mul(C.slate, 0.35), mat: 17, g: 1.2, rim: 0 });
      }
      const open = 0.009 + 0.075 * (st.jaw ?? 0) + 0.04 * (st.round ?? 0);
      const w = 0.12 * (1 - 0.45 * (st.round ?? 0));
      s.web(18, 2, (u, v) => { const x = (u - 0.5) * 2; return page(x * w, -0.55 + (0.5 - v) * 2 * open * (0.25 + 0.75 * sqrtish(1 - x * x)) + (0.05 * (st.smile ?? 0) - 0.035 * (st.frown ?? 0)) * x * x, 0.02); }, { c: mul(C.slate, 0.16), mat: 17, g: 1.2, rim: 0 });
    },
  },
  // Counting the windows. Three hundred, and she has walked out of Quire with one of them under her arm.
  roadclerk: {
    skin: mixc(mul(C.brass, 0.42), C.plum, 0.2), temple: 0.97, cheek: 1.1, jaw: 0.94, chin: 0.98, gaunt: 0.4, ridge: 0.7, brow: mul(C.ink, 1.1), thick: 0.95, browY: 0.018, slope: -0.01, eye: mul(C.brass, 0.38), open: 0.9, big: 1.08, cant: 0.5, nose: 0.9, noseW: 1.34, tip: 0.2,
    mouth: 1.08, full: 1.35, lip: mixc(mul(C.brass, 0.3), C.rose, 0.26), blush: 0.15, age: 0.2, mood: { knit: 0.4, up: 0.12 }, shade: 0.2,
    wear: (s) => {
      const cape = mixc(C.dust, C.sage, 0.35);
      s.coat(mixc(C.slate, C.dust, 0.3), { wide: 0.94, edge: C.frost, open: C.slate, w0: 0.02 });
      s.neck(0.9);
      s.collar(C.frost, { h: 0.26, r: 0.46, flare: 0.03, open: 0.2 });
      s.body.tube([[0, -1.3, -0.17], [0, -1.44, -0.17], [0, -1.62, -0.17], [0, -1.92, -0.16], [0, -2.2, -0.14]], [[0.55, 0.47], [0.86, 0.62], [1.22, 0.73], [1.55, 0.84], [1.68, 0.9]], { c: (u, v) => mul(cape, v > 0.93 ? 1.05 : 0.8 + 0.1 * sin(u * 47)), mat: MAT.coat, fold: 0.05, folds: 9, seg: 50 }, false);
      s.ears();
      const h = mul(C.ink, 1.5);
      s.hair(h, { edge: edge(0.7, 0.02, -0.66), lift: () => 0.09, strands: 40, rough: 2, streak: mul(C.slate, 0.5) });
      // A walker's hat, rained on, with the brim gone soft.
      const felt = mixc(C.brass, C.dust, 0.45);
      s.web(56, 12, (u, v) => {
        const a = (u - 0.5) * TAU;
        const p = s.skull(a, 0.66, 0.1);
        if (v < 0.5) { const k = sin((v / 0.5) * PI * 0.5) ** 0.7; return [p[0] * k * 0.98, 0.68 + 0.68 * cos((v / 0.5) * PI * 0.5) ** 0.8 - 0.09 * (1 - k) * 2 * (abs(a) < 9 ? 1 : 0), (p[2] + 0.1) * k * 0.98 - 0.1]; }
        const k = (v - 0.5) / 0.5;
        return [p[0] * (1 + 0.74 * k), 0.68 - 0.05 * k - 0.16 * k * k + 0.05 * sin(a * 2 + 0.7) * k + 0.03 * sin(a * 5) * k, (p[2] + 0.1) * (1 + 0.62 * k) - 0.1];
      }, { c: (u, v) => mul(felt, v > 0.42 && v < 0.5 ? 0.3 : v > 0.95 ? 0.95 : 0.66 + 0.07 * sin(u * 60 + v * 20)), mat: MAT.coat, rim: 1.1 });
      for (const q of [-1, 1]) wire(s, [[q * 0.8, 0.55, 0.05], [q * 0.76, -0.2, 0.12], [q * 0.56, -0.9, 0.22], [q * 0.12, -1.24, 0.42]], 0.014, mul(C.brass, 0.4), 'head');
      // The page. The names are cut out so neatly that the lines on either side still read.
      const at = (x: number, y: number, z = 0): P3 => [0.84 + x * 0.98 + y * 0.10, -1.98 + y - x * 0.10, 1.06 - 0.16 * x * x + 0.03 * sin(y * 5) + z];
      const cut = (i: number, j: number): boolean => (j % 2 === 1 && i >= [1, 4, 2, 5, 1][j >> 1] && i < [4, 7, 5, 7, 3][j >> 1]);
      for (let j = 0; j < 11; j++) for (let i = 0; i < 8; i++) if (!cut(i, j)) s.web(1, 1, (u, v) => at(((i + u) / 8 - 0.5) * 0.92, (0.5 - (j + v) / 11) * 1.18), { c: C.paper, mat: MAT.matte, glow: 0.05, here: () => 0, rim: 0.4 });
      for (let j = 0; j < 11; j++) for (let i = 1; i < 7; i++) if (!cut(i, j) && j % 2) s.web(2, 1, (u, v) => at(((i + 0.08 + u * (0.6 + 0.3 * rnd(i, j))) / 8 - 0.5) * 0.92, (0.5 - (j + 0.36 + 0.26 * v) / 11) * 1.18, 0.012), { c: mul(C.slate, 0.3), mat: 17, g: 1.2, here: () => 0, rim: 0 });
      hand(s, [1.36, -2.16, 0.98], [-0.9, 0.36, 0.1], [-0.05, 0.1, 0.99], -1, 1.0, mixc(mul(C.brass, 0.42), C.plum, 0.2), [0.12, 0.1, 0.15, 0.2], { from: [1.7, -3.2, 0.5], c: mixc(C.slate, C.dust, 0.3), cuff: C.frost, thumb: 1.1 });
    },
  },
  // Third desk. It was one letter. He has sharpened the same pen every night until there is only the nib of it.
  bertram: {
    skin: mixc(FAIR, C.dust, 0.12), temple: 1.06, cheek: 0.94, jaw: 0.84, chin: 0.84, gaunt: 0.95, ridge: 0.9, brow: mul(C.bone, 0.6), thick: 0.95, browY: 0.02, slope: 0.12, eye: mul(C.frost, 0.7), open: 0.7, big: 1.04, cant: -1, nose: 1.2, noseW: 1.02, hump: 0.45, tip: -0.6,
    mouth: 0.88, full: 0.56, blush: 0.65, age: 0.9, mood: { grief: 0.5, frown: 0.15 },
    wear: (s) => {
      const coat = mixc(C.slate, C.brass, 0.22);
      s.coat(coat, { wide: 0.8, drop: 0.14, edge: mul(C.frost, 0.8), open: mul(C.bone, 0.6), w0: 0.02 });
      s.neck(0.78);
      s.ears();
      // Not much of it, and all of it at the sides.
      const h = mixc(C.bone, C.brass, 0.22);
      for (let i = 0; i < 40; i++) {
        const q = i % 2 ? 1 : -1;
        const a = q * lerp(1.22, 2.9, (i >> 1) / 19);
        const o = 0.06 + 0.2 * rnd(i, 2) ** 2;
        s.lock([s.skull(a, 0.52 + 0.08 * rnd(i, 1), 0.0), s.skull(a + q * 0.08, 0.4, 0.1), s.skull(a + q * 0.16, 0.16 + 0.12 * rnd(i, 3), 0.12 + o * 0.6), s.skull(a + q * (0.1 + 0.3 * rnd(i, 6)), 0.02 - 0.32 * rnd(i, 4), 0.08 + o)], 0.08, mul(h, 0.72 + 0.25 * rnd(i, 5)), { end: 0.25 });
      }
      for (let i = 0; i < 6; i++) s.lock([s.skull(-1.3, 0.62 + 0.05 * i, 0.02), s.skull(-0.75, 0.86 + 0.035 * i, 0.035), s.skull(0.1, 1.0 + 0.02 * i, 0.03), s.skull(0.95, 0.88 + 0.03 * i, 0.03)], 0.022, mul(h, 0.85), { flat: 0.4 });
      // His spectacles, up where he can't find them.
      const rim = (q: number): P3[] => Array.from({ length: 19 }, (_, i) => { const e = (i / 18) * TAU; const x = q * 0.24 + cos(e) * 0.16; const y = 0.6 + sin(e) * 0.12; return [x, y, s.over(x, y) + 0.05]; });
      for (const q of [-1, 1]) { wire(s, rim(q), 0.017, C.brass, 'head'); wire(s, [[q * 0.4, 0.6, s.over(0.4, 0.6) + 0.05], s.skull(q * 1.2, 0.5, 0.06), s.skull(q * 1.6, 0.3, 0.07)], 0.013, C.brass, 'head'); }
      wire(s, [[-0.08, 0.61, s.over(0.08, 0.61) + 0.05], [0, 0.63, s.over(0, 0.63) + 0.06], [0.08, 0.61, s.over(0.08, 0.61) + 0.05]], 0.014, C.brass, 'head');
      // It was cold at the third desk.
      for (const [y, r, t] of [[-1.36, 0.55, 0.3], [-1.17, 0.48, -0.2]]) {
        const pts: P3[] = [];
        for (let i = 0; i <= 24; i++) { const e = (i / 24) * TAU + t; pts.push([sin(e) * r, y - 0.07 * cos(e) + 0.025 * sin(e * 3 + y), -0.14 + cos(e) * r * 0.86]); }
        s.body.tube(pts, [0.125], { c: (u, v) => mul(mixc(C.sage, C.dust, 0.5), 0.6 + 0.2 * sin(v * 130) + 0.08 * sin(u * 19)), mat: MAT.cloth, seg: 10, g: 0.9 }, false);
      }
      hand(s, [0.62, -1.9, 1.02], [-0.5, 0.78, 0.36], [-0.7, -0.4, 0.55], -1, 1.12, (u, v) => (v > 0.5 ? inky(u, v) : mixc(FAIR, C.dust, 0.16)), [0.6, 0.72, 0.95, 1.1], { from: [1.16, -3.2, 0.62], c: coat, cuff: mul(C.frost, 0.8), thumb: 0.75 });
      // The pen, what is left.
      s.body.tube([[0.3, -1.42, 1.32], [0.35, -1.5, 1.3], [0.5, -1.66, 1.24]], [0.008, 0.03, 0.034], { c: (_u, v) => (v < 0.45 ? C.gold : mul(C.ember, 0.8)), mat: MAT.metal, seg: 8, glow: 0.12 });
    },
    marks: (s) => {
      // He wets the nib on his lip.
      stain(s, 0.09, s.my - 0.07, 0.06, 0.05, INKED, 0.9, 0.2, 0.2);
      tired(s, 0.6);
    },
  },
};

/** What it is written on. */
const LEAF = mul(mixc(C.bone, C.lilac, 0.2), 0.7);
const sqrtish = (x: number): number => Math.sqrt(max(0, x));
/** The sheet her face is on: a leaf of the register, bowed as a face is, with the least of a nose under it. */
function page(x: number, y: number, off = 0): P3 {
  const z = 0.74 - 0.55 * x * x - 0.14 * (y + 0.1) ** 2 + 0.02 * sin(y * 5 + x * 3);
  return [x, y, z + 0.085 * Math.exp(-((x / 0.085) ** 2) - ((y + 0.15) / 0.2) ** 2) + off];
}

function register(s: Sculpt): void {
  // Wet black, with whatever light there is running down it.
  const ink = (u: number, v: number): RGB => {
    const wet = max(0, sin(u * TAU * 5 + sin(v * 7) + 0.4)) ** 5;
    return mixc(mixc(mul(C.panel, 1.7), C.plum, 0.16 + 0.12 * sin(u * 33 + v * 21)), mixc(C.lilac, C.frost, 0.4), 0.3 * wet);
  };
  const sk = { mat: MAT.script, rim: 2.4 };
  s.coat(mul(C.panel, 1.7), { mat: MAT.script, wide: 0.98, fold: 0.13, folds: 10, paint: (fr, v) => (fr < 0.008 ? mul(C.dust, 0.9) : ink(fr * 2, v)) });
  // The neck of it, and all that goes up from there to the ceiling.
  s.head.tube([[0, -0.6, -0.15], [0, -1.0, -0.17], [0, -1.6, -0.17]], [0.5, 0.36, 0.44], { c: ink, ...sk, seg: 20 }, false);
  s.head.tube([[0, -0.98, 0.0], [0, -0.8, -0.02], [0, -0.4, -0.06], [0, 0.1, -0.12], [0, 0.6, -0.27], [0.02, 1.05, -0.3], [0.06, 1.5, -0.24], [0.02, 2.1, -0.28], [-0.04, 2.9, -0.32], [0, 3.8, -0.36]], [0.3, 0.5, 0.72, 0.84, 0.86, 0.74, 0.62, 0.66, 0.82, 1.1], { c: (u, v) => ink(u, v * 2), ...sk, seg: 34, fold: 0.1, folds: 9 }, false);
  for (let i = 0; i < 18; i++) {
    // It runs, and it runs upward.
    const e = lerp(-1.9, 1.9, (i + 0.6 * rnd(i, 1)) / 18);
    const y = lerp(-0.5, 0.95, rnd(i, 2)) + 0.5 * cos(e);
    const l = 1.4 + 1.5 * rnd(i, 3);
    const pts: P3[] = [];
    for (let k = 0; k <= 8; k++) { const v = k / 8; const yy = y + l * v; const r = lerp(0.85, 0.62, ramp(0.7, 1.5, yy)) + 0.02; const w = 0.05 * sin(v * 4 + i); pts.push([sin(e + w) * r, yy, lerp(-0.13, -0.25, ramp(0.2, 1.6, yy)) + cos(e + w) * r]); }
    s.head.tube(pts, [0.012, 0.035, 0.026, 0.022, 0.03, 0.02, 0.024, 0.034, 0.01], { c: mixc(mul(C.panel, 2), C.lilac, 0.18), mat: MAT.wax, seg: 6, rim: 2.6 });
  }
  // The leaf, and the one name written all down it. The ink has the edges already, and is coming in over the brow.
  const half = (y: number): number => 0.56 * sqrtish(1 - ((y + 0.07) / 0.87) ** 2) * (y < -0.25 ? 1 - 0.34 * (-0.25 - y) : 1);
  s.web(36, 34, (u, v) => { const y = -0.07 + 0.86 * cos(v * PI); const x = (u - 0.5) * 2 * half(y); return page(x, y + 0.012 * sin(x * 21) * sin(v * PI), 0.01); }, { c: (u, v) => {
    const y = -0.07 + 0.86 * cos(v * PI);
    const a = abs(u - 0.5) * 2;
    const brow = ramp(0.46 + 0.05 * sin(u * 33) + 0.1 * sin(u * 13 + 1), 0.74, y);
    return mixc(LEAF, INKED, max(brow, ramp(0.74, 0.99, a), ramp(-0.72, -0.9, y)));
  }, mat: MAT.paper, rim: 0.4, g: 0.8 });
  for (let j = 0; j < 12; j++) {
    const y = 0.4 - j * 0.1;
    const h = 0.78 * half(y);
    let x = -h;
    for (let i = 0; i < 9 && x < h - 0.05; i++) {
      const w = min(h - x, 0.05 + 0.09 * rnd(i, j));
      const x0 = x;
      s.web(3, 1, (u, v) => page(x0 + u * w, y + 0.007 * sin(u * 9 + i * 2) + (0.5 - v) * 0.013, 0.015), { c: mixc(LEAF, C.slate, 0.55), mat: 17, g: 1.2, rim: 0 });
      x += w + 0.035;
    }
  }
  // Her collar. It is the only thing here that was ever somebody's.
  s.collar(C.paper, { h: 0.42, r: 0.47, flare: 0.05, open: 0.14 });
  s.collar(C.gold, { y: -0.955, h: 0.05, r: 0.53, flare: 0.0, open: 0.14, mat: MAT.metal });
  s.web(46, 5, (u, v) => { const e = lerp(0.16, TAU - 0.16, u); const r = lerp(0.5, 0.98, v); return [sin(e) * r * 1.12, -1.26 - 0.34 * v ** 1.3 - 0.04 * sin(u * 60) * v, -0.17 + cos(e) * r * 0.8 + 0.03]; }, { c: (u, v) => (v > 0.88 ? mul(C.bone, 0.75) : mixc(C.paper, C.bone, 0.3 + 0.3 * sin(u * 60))), mat: MAT.cloth, glow: 0.08, here: () => 0.05 });
  for (const q of [-1, 1]) s.body.strip([[q * 0.07, -1.3, 0.38], [q * 0.12, -1.6, 0.72], [q * 0.15, -2.0, 0.84], [q * 0.17, -2.3, 0.88]], [0.13, 0.18, 0.21, 0.22], [1, 0, 0], { c: C.paper, mat: MAT.cloth, glow: 0.08 });
  // Two quills it was never asked to give back.
  quill(s, [0.5, 0.66, 0.0], [1.12, 1.78, -0.1], C.dust, 'head');
  quill(s, [0.52, 0.4, 0.05], [1.42, 1.2, 0.0], C.dust, 'head');
}
