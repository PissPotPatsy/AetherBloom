// What lives in the waters, in the round (kin.ts has them painted, lore.ts says who they were). The numbers are metres;
// f is the way it faces, y up, s toward us.

import { MAT, P3, RGB } from './gl';
import { C, Fig, mix3, mixc, mul, pendulum } from './body';
import type { Act, Body } from './cast';
import { TAU, add, bez, bloom, clamp, fleck, frac, hoop, keep, lerp, moves, prof, ramp, rings, rnd, sheet, smooth, tipped, wind } from './cast3';

const { sin, cos, max, min, abs } = Math;
/** Points along a line of something, from a function of how far along it is. */
export const line = (n: number, at: (v: number) => P3): P3[] => Array.from({ length: n + 1 }, (_, i) => at(i / n));
/** Weed, hanging and moving as weed does. */
export function weed(g: Fig, a: Act, p: P3, L: number, i: number, c: RGB): void {
  g.strip(line(4, (v) => [p[0] + sin(a.t * 1.1 + i * 2.1 - v * 2.4) * 0.05 * v - a.wind * 0.07 * v * v, max(0.01, p[1] - L * v), p[2] + cos(a.t * 0.9 + i * 1.3 - v * 2) * 0.03 * v]), [0.022, 0.034, 0.03, 0.02, 0.003], [1, 0, 0.2], { c: (_u, v) => mul(c, 1 - 0.4 * v), mat: MAT.leaf, rim: 0.4 });
}
export const barnacle = (g: Fig, p: P3, r: number, up: P3 = [0, 1, 0]): void => g.tube([p, add(p, up, r * 1.1)], [r, r * 0.45], { c: (_u, v) => (v > 0.9 ? mul(C.slate, 0.5) : mul(C.bone, 0.75)), mat: MAT.stone, seg: 6, rim: 0.6 });

// ---------------------------------------------------------------- the Sill-watcher

/** A window that has come away from its house with the lamp still lit in it, going along on its curtains. */
const casement: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const W = 0.5;
  const y0 = 0.62 + 0.03 * sin(t * 1.1);
  const y1 = y0 + 1.28;
  // Built facing us, and then turned a good way toward whoever it is looking at.
  g.turn(-0.62 - 0.12 * m.hit + 0.04 * sin(t * 0.6));
  const tip = 0.05 * sin(t * 0.8) - 0.1 * m.up + 0.12 * m.hit;
  const at = (x: number, y: number, z: number): P3 => [x - (y - y0) * tip * 0.5, y, z + (y - y0) * tip];
  const wood = (v: number): RGB => mixc(mul(C.brass, 0.42), mul(C.slate, 0.9), v);
  const lit = 0.75 + 0.05 * sin(t * 7.1) * sin(t * 3.3) + 0.6 * m.cast - 0.18 * m.up;
  // The room it was a window of: a back wall with the paper still on, warm where the lamp is.
  const L: P3 = at(-0.25, y0 + 0.36, -0.12);
  sheet(g, (u, v) => at(lerp(-W, W, u), lerp(y1, y0 - 0.14, v), -0.26), 14, 14, {
    c: (u, v) => {
      const d = Math.hypot((u - 0.25) * 1.0, (v - 0.68) * 1.25);
      const stripe = sin(u * 44) > 0.2 ? 1 : 0.72;
      return mul(mixc(C.gold, mixc(C.ember, C.plum, 0.55), clamp(d * 1.25)), stripe * lerp(1.15, 0.34, clamp(d * 1.1)) * lit);
    }, mat: MAT.paper, glow: 0.62 * lit, rim: 0,
  });
  for (const s of [-1, 1]) sheet(g, (u, v) => at(s * W, lerp(y1, y0 - 0.14, v), lerp(-0.26, 0.02, s > 0 ? 1 - u : u)), 2, 6, { c: mul(mixc(C.brass, C.ember, 0.4), 0.5 * lit), mat: MAT.wood, glow: 0.25 * lit, rim: 0 });
  // Whoever sat up at it. A shape against the light, with its forehead near the glass.
  const lean = 0.03 * sin(t * 0.7) + 0.05 * m.up;
  const dark = mixc(mul(C.plum, 0.32), C.panel, 0.4);
  const hd = at(0.13 + lean * 0.4, y0 + 0.84, -0.06 + lean);
  g.tube([at(0.16, y0 + 0.02, -0.13), at(0.16, y0 + 0.36, -0.12), at(0.15, y0 + 0.56, -0.1), at(0.14, y0 + 0.66, -0.09)], [[0.2, 0.11], [0.2, 0.1], [0.15, 0.08], [0.06, 0.05]], { c: dark, mat: MAT.cloth, seg: 12, rim: 0.8, fold: 0.1, folds: 6 });
  g.ball(hd, [0.105, 0.135, 0.1], { c: (_u, v) => (v < 0.45 ? mul(C.plum, 0.24) : mul(C.bone, 0.52)), mat: MAT.skin, seg: 10, rim: 0.9 });
  g.ball(add(hd, [0.02, 0.05, -0.05]), [0.125, 0.12, 0.1], { c: mul(C.plum, 0.2), mat: MAT.hair, seg: 9 });
  for (const s of [-1, 1]) g.ball(add(hd, [s * 0.04, 0.005, 0.094]), [0.015, 0.011 + 0.006 * m.up, 0.008], { c: mul(C.gold, 1.5), mat: MAT.wax, glow: 0.9, seg: 5, rim: 0 });
  // The lamp on the sill, turned low; it turns it up, and yours goes down.
  g.tube([add(L, [0, -0.32, 0]), add(L, [0, -0.28, 0]), add(L, [0, -0.2, 0]), add(L, [0, -0.12, 0])], [0.075, 0.05, 0.075, 0.035], { c: C.brass, mat: MAT.metal, seg: 10 });
  hoop(g, (q) => add(L, [cos(q) * 0.055, 0.03, sin(q) * 0.055]), 10, 0.005, { c: C.frost, mat: MAT.glass, glow: 0.4 });
  g.flame(add(L, [0, -0.1, 0]), 0.17 + 0.12 * m.cast, t, a.seed, 1.9 + 1.4 * m.cast, 0.8 + 0.7 * m.cast);
  // The frame, the bars, and the sill with things still on it.
  const bar = (c: P3, h: P3, v = 0.2): void => g.box(c, h, { c: wood(v), mat: MAT.wood, rim: 0.7 }, [1, -tip * 0.5, 0], [-tip * 0.5, 1, tip]);
  for (const s of [-1, 1]) bar(at(s * (W + 0.05), (y0 + y1) / 2, 0), [0.065, (y1 - y0) / 2 + 0.05, 0.085]);
  bar(at(0, y1 + 0.05, 0.01), [W + 0.15, 0.065, 0.12], 0.1);
  bar(at(0, y1 + 0.14, 0.02), [W + 0.2, 0.03, 0.16], 0.4);
  bar(at(0, y0 - 0.04, 0.07), [W + 0.2, 0.05, 0.19], 0.05);
  bar(at(0, y0 + 0.7, 0.035), [W, 0.022, 0.022]);
  bar(at(0, y0 + 1.0, 0.03), [0.018, 0.3, 0.018]);
  g.tube([at(0.36, y0 + 0.01, 0.13), at(0.36, y0 + 0.13, 0.13)], [0.045, 0.062], { c: mul(C.ember, 0.55), mat: MAT.stone, seg: 9 });
  for (let i = 0; i < 4; i++) weed(g, a, at(0.32 + i * 0.03, y0 + 0.14, 0.13), -0.17 - 0.05 * (i % 2), i, mul(C.sage, 0.7));
  // A shine on the panes that slides as it goes.
  for (let i = 0; i < 2; i++) {
    const x = -0.36 + 0.42 * i + 0.05 * sin(t * 0.5);
    g.strip([at(x - 0.07, y0 + 0.76, 0.03), at(x + 0.1, y0 + 1.2, 0.03)], 0.02, [1, 0, 0], { c: mul(C.frost, 0.8), mat: MAT.glass, glow: 0.35, rim: 0 });
  }
  // The curtains: half drawn inside, and out under the sill, which is what it walks on.
  const net = (u: number, v: number): RGB => mul(mixc(C.bone, C.rose, 0.18 + 0.12 * sin(u * 40)), lerp(0.85, 0.42, v));
  for (const s of [-1, 1]) sheet(g, (u, v) => at(s * lerp(W, W - 0.2 - 0.07 * cos(v * 3), u), lerp(y1, y0 + 0.12, v), 0.0 + 0.025 * sin(u * 16 + v * 2 + t * 0.9)), 8, 7, { c: (u, v) => mul(net(u, v), 0.75), mat: MAT.cloth, glow: 0.18 * lit, rim: 0.3 });
  const step = wind(4, 2.6 + 3 * m.up, a);
  for (let i = 0; i < 6; i++) {
    const q = i / 5;
    const x = lerp(-W - 0.02, W + 0.02, q);
    const go = sin(step + i * 2.2);
    const up = 0.07 * max(0, cos(step + i * 2.2));
    sheet(g, (u, v) => at(x + (u - 0.5) * lerp(0.2, 0.28, v) + (0.11 * go + 0.1 * m.hit) * v * v, lerp(y0 - 0.06, 0.02 + up, v), 0.06 + 0.05 * sin(u * 9 + i + t * 1.4 - v * 3) + 0.09 * v * sin(i * 2.4) - a.wind * 0.05 * v), 6, 7, { c: net, mat: MAT.cloth, rim: 0.9 });
  }
  // The hand on the glass. It comes through, still flat.
  const out = clamp(m.hit * 0.95) + 0.12 * m.up;
  const h0 = at(-0.06, y0 + 0.5 + 0.12 * m.up, 0.05);
  const hand: P3 = add(h0, [0.62 * out, 0.12 * out, 0.62 * out]);
  g.tube([at(0.06, y0 + 0.44, -0.08), mix3(at(0.06, y0 + 0.44, -0.08), hand, 0.55), hand], [0.05, 0.042, 0.032], { c: (_u, v) => (v < 0.5 ? dark : mul(C.bone, 0.62)), mat: MAT.cloth, seg: 8 });
  g.ball(hand, [0.055, 0.06, 0.02], { c: mul(C.bone, 0.9), mat: MAT.skin, seg: 7 });
  for (let i = 0; i < 5; i++) {
    const q = (i - 2) * 0.32 + (i === 0 ? -0.35 : 0);
    g.tube([add(hand, [sin(q) * 0.04, cos(q) * 0.045, 0.005]), add(hand, [sin(q) * 0.105, cos(q) * (i === 0 ? 0.07 : 0.125), 0.012])], [0.015, 0.009], { c: mul(C.bone, 0.9), mat: MAT.skin, seg: 5 });
  }
  if (out > 0.2) hoop(g, (q) => add(at(-0.02, y0 + 0.5, 0.05), [cos(q) * 0.13 * out, sin(q) * 0.13 * out, 0]), 18, 0.006, { c: mul(C.frost, 1.2), mat: MAT.glass, glow: 0.9 * out });
  g.light(at(0, y0 + 0.6, 0.55), 2.1, mul(C.gold, 1.15 * lit));
};

// ---------------------------------------------------------------- the Mooring-wife

/** A post, and a woman round it; most of her is rope. */
const mooringwife: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.42);
  const pull = -0.1 * m.up + 0.2 * m.hit - 0.05 * m.cast + 0.02 * sin(t * 0.8);
  const post = (y: number): P3 => [-0.2 - 0.05 * y, y, -0.05];
  const rope = (k: number) => (u: number, v: number): RGB => mul(mixc(C.brass, C.bone, 0.42), (sin((u * 2 + v * k) * TAU) > 0 ? 0.95 : 0.55));
  // The post: tarred below, grey above, with an iron band and what grows on such things.
  g.tube([post(0), post(0.6), post(1.3), post(2.02), post(2.06)], [0.15, 0.14, 0.13, 0.125, 0.09], { c: (u, v) => mul(mixc(C.brass, C.dust, ramp(0.2, 0.8, v)), (0.36 + 0.16 * sin(u * 25) * sin(u * 57)) * lerp(0.7, 1.15, v)), mat: MAT.wood, seg: 14, rim: 1 });
  hoop(g, (q) => add(post(1.86), [cos(q) * 0.135, 0, sin(q) * 0.135]), 16, 0.02, { c: C.slate, mat: MAT.metal });
  for (let i = 0; i < 9; i++) {
    const q = rnd(i, 1) * 2.6 + 0.2;
    barnacle(g, add(post(0.1 + rnd(i, 2) * 0.5), [cos(q) * 0.13, 0, sin(q) * 0.13]), 0.022 + 0.016 * rnd(i, 3), [cos(q), 0.2, sin(q)]);
  }
  // Her: a skirt and a body wound round and round, leaning back on the line she holds.
  const spine = (v: number): P3 => [lerp(0.04, 0.05, v) + pull * v ** 1.6, 0.04 + 1.36 * v, 0.07 + 0.02 * sin(t * 1.2) * v];
  const wide = (v: number): [number, number] => {
    const q = v < 0.55 ? lerp(0.27, 0.145, smooth(v / 0.55)) : v < 0.86 ? lerp(0.145, 0.185, smooth((v - 0.55) / 0.31)) : lerp(0.185, 0.06, smooth((v - 0.86) / 0.14));
    return [q * 0.92, q];
  };
  g.tube(line(12, spine), line(12, (v) => [...wide(v), 0]).map((w) => [w[0], w[1]] as [number, number]), { c: (u, v) => mul(mixc(C.slate, C.teal, 0.35), 0.62 + 0.2 * sin(u * 30 + v * 8)), mat: MAT.cloth, seg: 18, fold: 0.12, folds: 9 });
  const N = 9;
  const creep = 0.12 * sin(t * 0.5) + 0.5 * m.build;
  g.tube(line(120, (v) => {
    const y = lerp(0.03, 0.88, v);
    const q = v * TAU * N + creep;
    const c = spine(y);
    const w = wide(y);
    // Every third turn goes round the post as well.
    const both = smooth(clamp(sin((v * N * TAU) / 3) * 2 - 0.9));
    const p: P3 = [c[0] + cos(q) * (w[0] + 0.02), c[1] + 0.012 * sin(q * 0.5), c[2] + sin(q) * (w[1] + 0.02)];
    const o = post(c[1]);
    const far: P3 = [o[0] + cos(q) * 0.16, c[1], o[2] + sin(q) * 0.16];
    return cos(q) < 0 ? mix3(p, far, both * min(1, -cos(q) * 1.6)) : p;
  }), [0.031], { c: rope(170), mat: MAT.cloth, seg: 6, rim: 0.9 }, false);
  for (let i = 0; i < 7; i++) {
    const q = (i / 7) * TAU + 0.3;
    weed(g, a, add(spine(0.12 + 0.35 * rnd(i, 5)), [cos(q) * 0.27, 0, sin(q) * 0.27]), 0.2 + 0.16 * rnd(i, 6), i, mul(C.teal, 0.5));
  }
  // Her head, bowed to the work, with a scarf tied over it and the wet hair out of it.
  const nk = spine(0.99);
  const nod = 0.05 + 0.1 * m.up - 0.1 * m.hit + 0.02 * sin(t * 0.9);
  const hd = add(nk, [0.05 + nod * 0.6, 0.15 - nod * 0.3, 0.01]);
  g.tube([add(nk, [0, -0.03, 0]), add(hd, [-0.02, -0.06, 0])], [0.05, 0.045], { c: mul(C.bone, 0.7), mat: MAT.skin, seg: 8 });
  g.ball(hd, [0.098, 0.125, 0.09], { c: (_u, v) => mul(mixc(C.bone, C.frost, 0.35), lerp(0.95, 0.7, v)), mat: MAT.skin, seg: 11 });
  g.ball(add(hd, [0.098, -0.012, 0]), [0.024, 0.026, 0.018], { c: mul(C.bone, 0.85), mat: MAT.skin, seg: 6 });
  for (const s of [-1, 1]) {
    g.ball(add(hd, [0.076, 0.02, s * 0.043]), [0.018, 0.012, 0.02], { c: mul(C.ink, 0.5), mat: MAT.skin, seg: 6, rim: 0 });
    g.ball(add(hd, [0.092, 0.019, s * 0.043]), 0.006, { c: mul(C.frost, 1.4), mat: MAT.wax, glow: 1, seg: 4, rim: 0 });
  }
  g.strip([add(hd, [0.095, -0.062, -0.022]), add(hd, [0.1, -0.066, 0.004]), add(hd, [0.093, -0.064, 0.03])], 0.009, [0, 1, 0], { c: mul(C.plum, 0.5), mat: MAT.skin });
  g.ball(add(hd, [-0.022, 0.02, 0]), [0.118, 0.14, 0.112], { c: (u, v) => mul(mixc(C.rose, C.plum, 0.35), 0.62 + 0.22 * (sin(u * 50) > 0.6 || sin(v * 40) > 0.6 ? 1 : 0)), mat: MAT.cloth, seg: 12 }, (n) => n[0] < 0.42 - 0.3 * max(0, -n[1]));
  for (let i = 0; i < 6; i++) weed(g, a, add(hd, [0.045 - 0.03 * (i % 3), -0.03, (i < 3 ? 1 : -1) * 0.098]), 0.3 + 0.08 * (i % 3), i + 9, mul(C.plum, 0.42));
  // Two arms and the line. It is still taut.
  const far = clamp(m.hit);
  const h1: P3 = [0.42 + pull + 0.3 * far - 0.2 * m.up, 1.02 + 0.22 * m.up + 0.1 * far + 0.12 * m.cast, 0.16];
  const h2: P3 = [0.24 + pull - 0.12 * m.up + 0.2 * far, 0.86 + 0.1 * m.cast, 0.24];
  const slv = { c: (u: number, v: number): RGB => mul(mixc(C.slate, C.teal, 0.35), 0.7 + 0.15 * sin(u * 30 + v * 9)), mat: MAT.cloth };
  g.arm(add(spine(0.86), [0.02, 0.02, -0.17]), h1, slv, { skin: mul(C.bone, 0.85), cuff: 0.02 });
  g.arm(add(spine(0.86), [0.02, 0.02, 0.18]), h2, slv, { skin: mul(C.bone, 0.85), cuff: 0.02 });
  // From one hand to the other, and out over the water with a loop in the end; at rest it only goes down into it.
  const end: P3 = [lerp(1.0, 1.95, far) - 0.1 * m.up, lerp(0.03, 0.72, far) + 0.55 * m.up, 0.2];
  const sag = lerp(0.18, -0.12, far) - 0.1 * m.up;
  g.tube([h2, mix3(h2, h1, 0.5), h1, ...line(12, (v) => add(mix3(h1, end, v), [0, -sag * bloom(v) + 0.012 * sin(v * 14 - t * 6) * (1 - far), 0.05 * sin(v * 9 - t * 7) * far * v])).slice(1)], [0.026], { c: rope(26), mat: MAT.cloth, seg: 6 }, false);
  const k = max(far, m.up);
  if (k > 0.05) hoop(g, (q) => add(end, [(0.5 + 0.5 * cos(q + Math.PI)) * 0.42 * k, sin(q) * 0.14 * k + 0.02 * sin(q * 3 + t * 9), sin(q) * 0.16 * k]), 20, 0.025, { c: rope(20), mat: MAT.cloth, seg: 6 });
  else rings(g, [1.0, 0.03, 0.2], 0.03, 0.24, t * 0.4, 0.35, C.frost, 2, 0.7);
  // The coil she has not used yet, over her shoulder.
  for (let i = 0; i < 3; i++) hoop(g, (q) => add(spine(0.76), [cos(q) * 0.16 + 0.03 + i * 0.012, sin(q) * 0.22 - 0.04 * i, 0.2 + 0.018 * i - 0.08 * sin(q)]), 20, 0.022, { c: rope(18), mat: MAT.cloth, seg: 5 });
  if (m.cast > 0.04) for (let i = 0; i < 3; i++) hoop(g, (q) => [0.5 + 0.35 * i + cos(q) * 0.2 * m.build, 0.04, sin(q) * 0.2 * m.build + 0.1], 18, 0.014 * m.cast + 0.001, { c: mul(C.frost, 0.9), mat: MAT.cloth, glow: 0.5 * m.cast });
};

// ---------------------------------------------------------------- the Blotting-ray

/** Forty or fifty leaves of the register, stuck together wet, swimming as a ray swims. */
const pageray: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.98 - 0.35 * m.hit + 0.08 * sin(t * 0.5));
  const beat = wind(4, 1.9 + 1.6 * m.up + 1.2 * m.cast, a);
  // Tipped toward us, so its back can be read; over it goes when it lies down on somebody.
  const roll = 0.42 + 0.1 * sin(t * 0.7) - 0.2 * m.up + 0.4 * m.hit;
  const pitch = -0.42 + 0.05 * sin(t * 0.9) + 0.45 * m.up - 0.35 * m.hit + 0.2 * m.cast;
  const O: P3 = [-0.05 + 0.4 * m.hit - 0.15 * m.up, 0.72 + 0.06 * sin(t * 1.1) + 0.2 * m.up - 0.02 * m.hit, 0];
  const cr = cos(roll), sr = sin(roll), cp = cos(pitch), sp = sin(pitch);
  const put = (f: number, y: number, s: number): P3 => {
    const y2 = y * cr - s * sr;
    return [O[0] + f * cp - y2 * sp, O[1] + f * sp + y2 * cp, O[2] + y * sr + s * cr];
  };
  /** u from tip to tip, v from its nose to its tail edge, off how far above its back. */
  const wing = (u: number, v: number, off = 0): P3 => {
    const x = u * 2 - 1;
    const e = abs(x);
    const nose = 0.56 - 0.86 * e ** 1.5;
    const chord = 1.02 * (1 - e ** 1.8) + 0.05;
    const flap = (0.33 + 0.1 * m.up) * e ** 1.5 * sin(beat - e * 1.7 - v * 0.7) + 0.16 * e * e + 0.28 * m.hit * -e * e;
    const back = 0.09 * (1 - e) ** 1.2 * bloom(v * 0.9 + 0.05);
    return put(nose - v * chord, flap + back + off, x * 1.12);
  };
  const ruled = (u: number, v: number): RGB => {
    const e = abs(u * 2 - 1);
    const text = sin(v * 58) > 0.1 && sin(u * 140 + Math.floor(v * 9.2) * 5) > -0.35 && e < 0.86;
    const stain = sin(u * 13 + 2) * sin(v * 9 + u * 5);
    const c = mixc(mixc(C.paper, C.bone, 0.4), C.lilac, clamp(e * 0.7 + 0.2 * stain));
    return mul(text ? mixc(c, C.slate, 0.62) : c, 1.12 - 0.22 * v);
  };
  // Three thicknesses of it: the loose top leaf, the mass, and the inky underside.
  sheet(g, (u, v) => wing(u, v, 0.012), 30, 14, { c: ruled, mat: MAT.script, glow: 0.26, rim: 1.1 });
  sheet(g, (u, v) => wing(1 - u, v * 1.04 - 0.02, -0.022), 24, 8, { c: (u, v) => mul(mixc(C.dust, C.plum, 0.4 + 0.3 * sin(u * 30) * sin(v * 24)), 0.6), mat: MAT.script, glow: 0.06, rim: 0.6 });
  // The leaves it is made of, each lifting a little at its loose edge: further, when it is about to turn.
  for (let i = 0; i < 26; i++) {
    const u = 0.1 + 0.8 * rnd(i, 1);
    const v = 0.12 + 0.72 * rnd(i, 2);
    const w = 0.055 + 0.03 * rnd(i, 3);
    const lift = (0.02 + 0.05 * (0.5 + 0.5 * sin(t * 1.7 + i * 1.9)) + 0.14 * m.up) * (0.5 + 0.5 * rnd(i, 4));
    const tw = (rnd(i, 5) - 0.5) * 0.12;
    sheet(g, (p, q) => wing(clamp(u + (p - 0.5) * w * 1.7 + tw * q), clamp(v + q * 0.17), 0.02 + lift * q * q), 2, 3, { c: (p, q) => (sin(q * 17) > 0.2 && p > 0.1 && p < 0.9 ? mixc(C.bone, C.slate, 0.5) : mul(C.paper, 1.1)), mat: MAT.paper, glow: 0.34, rim: 0.4 });
  }
  // The rim, thumbed grey.
  g.tube(line(34, (v) => wing(v, 0, 0)), [0.014], { c: mixc(C.lilac, C.paper, 0.4), mat: MAT.paper, seg: 5, glow: 0.2 }, false);
  // Two horns of rolled page, and two blots that will do for eyes.
  for (const s of [-1, 1]) {
    const o = wing(0.5 + s * 0.095, 0.03, 0.02);
    const tip = put(0.8 + 0.05 * m.hit, 0.02 + 0.04 * sin(t * 1.6 + s), s * (0.15 - 0.09 * m.hit));
    g.tube([o, mix3(o, tip, 0.5), tip], [0.055, 0.045, 0.012], { c: (_u, v) => (sin(v * 22) > 0 ? C.bone : mixc(C.bone, C.slate, 0.5)), mat: MAT.paper, seg: 8, glow: 0.1 });
    const e = wing(0.5 + s * 0.085, 0.17, 0.035);
    g.ball(e, [0.05, 0.035, 0.042], { c: mul(C.ink, 0.35), mat: MAT.wax, seg: 8, rim: 1.4 });
    g.ball(add(e, [0.022, 0.022, 0.022]), 0.01, { c: mul(C.lilac, 1.8), mat: MAT.wax, glow: 1.2, seg: 4, rim: 0 });
  }
  // The tail is the marker ribbon, still sewn in.
  const root = wing(0.5, 1, 0.01);
  g.strip(line(16, (v) => add(root, [-1.05 * v * cp, -0.2 * v + 0.16 * sin(v * 6 - beat * 1.1) * v, 0.12 * cos(v * 5 - beat) * v])), [0.05, 0.05, 0.045, 0.045, 0.04, 0.04, 0.04, 0.04, 0.035, 0.035, 0.035, 0.03, 0.03, 0.03, 0.04, 0.06, 0.002], [0, 0.6, 0.8], { c: (_u, v) => mul(mixc(C.rose, C.plum, v * 0.6), 1.05), mat: MAT.cloth, glow: 0.14 });
  // Ink off its edges, falling back into the water; and, cast, whole words of it.
  for (let i = 0; i < 12; i++) {
    const life = frac(t * (0.35 + 0.2 * rnd(i, 6)) + rnd(i, 7));
    const o = wing(rnd(i, 8), 0.98, -0.02);
    const z = bloom(life);
    g.ball([o[0], max(0.0, o[1] - life * life * 0.8), o[2]], [0.009 * z, 0.018 * z, 0.009 * z], { c: mul(C.plum, 0.7), mat: MAT.wax, seg: 4 });
  }
  if (m.cast > 0.03 || m.hit > 0.05) for (let i = 0; i < 14; i++) {
    const life = frac(t * 0.8 + rnd(i, 9));
    const k = max(m.cast, m.hit * 0.8) * bloom(life);
    fleck(g, add(wing(rnd(i, 10), 0.1), [0.8 * life, 0.1 * sin(i) - 0.15 * life, 0.2 * (rnd(i, 11) - 0.5)]), 0.05 * k, 0.07 * k, mixc(C.lilac, C.paper, rnd(i, 12)), MAT.script, 1.1, life * 4 + i);
  }
  g.light(add(O, [0.2, 0.35, 0.6]), 1.5, mul(C.lilac, 0.7 + 0.5 * m.cast));
};

// ---------------------------------------------------------------- the Sitting

/** Somebody from the Still, on a kitchen chair on the sea floor, with a cup of tea. */
const sitter: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.5);
  // Gets up. Nothing on the Still has got up for years.
  const rise = clamp(m.hit);
  const lean = 0.03 * sin(t * 0.6) - 0.06 * m.up + 0.2 * m.hit;
  const wood = (u: number, v: number): RGB => mul(mixc(C.brass, C.sage, 0.35 + 0.2 * sin(v * 9 + u * 4)), 0.62);
  const ch: { c: typeof wood; mat: number; seg: number } = { c: wood, mat: MAT.wood, seg: 7 };
  const back = -0.05 * rise;
  for (const s of [-1, 1]) {
    g.tube([[0.2 + back, 0, s * 0.21], [0.18 + back, 0.44, s * 0.2]], [0.022, 0.028], ch);
    g.tube([[-0.25 + back, 0, s * 0.21], [-0.21 + back, 0.45, s * 0.2], [-0.25 + back, 0.8, s * 0.2], [-0.3 + back, 1.1, s * 0.19]], [0.024, 0.028, 0.026, 0.02], ch);
    g.rod([[-0.23 + back, 0.2, s * 0.205], [0.19 + back, 0.2, s * 0.205]], 0.013, ch);
    g.ball([-0.3 + back, 1.12, s * 0.19], 0.03, { c: mul(C.brass, 0.7), mat: MAT.wood, seg: 6 });
  }
  g.box([-0.02 + back, 0.46, 0], [0.25, 0.022, 0.24], { c: wood, mat: MAT.wood });
  for (const y of [0.72, 0.88, 1.03]) g.box([-0.24 - 0.09 * (y - 0.6) + back, y, 0], [0.012, 0.032, 0.19], { c: wood, mat: MAT.wood });
  for (let i = 0; i < 6; i++) weed(g, a, [-0.3 + 0.02 * i + back, 1.08 - 0.12 * (i % 3), (i - 2.5) * 0.08], 0.3 + 0.12 * rnd(i, 1), i, mul(C.sage, 0.65));
  // The person: a cardigan and a long skirt, gone the green of everything else down here.
  const hip: P3 = [-0.08 + 0.26 * rise, 0.55 + 0.32 * rise, 0];
  const sh: P3 = [hip[0] - 0.02 + lean, hip[1] + 0.52, 0];
  const cloth = (u: number, v: number): RGB => mul(mixc(mixc(C.teal, C.sage, 0.4 + 0.3 * sin(u * 19)), C.slate, v * 0.35), 0.78);
  const knit = (u: number, v: number): RGB => mul(mixc(C.rose, C.plum, 0.4), 0.62 + 0.14 * (sin(v * 60) > 0 ? 1 : 0) + 0.06 * sin(u * 40));
  for (const s of [-1, 1]) {
    const kn: P3 = [hip[0] + lerp(0.42, 0.12, rise), lerp(0.55, 0.46, rise), s * 0.115];
    const ft: P3 = [lerp(0.38, 0.3 + s * 0.12, rise), 0.03, s * 0.12];
    g.tube([add(hip, [0, -0.01, s * 0.09]), mix3(hip, kn, 0.6), kn, mix3(kn, ft, 0.45), [ft[0] - 0.01, 0.17, ft[2]]], [0.135, 0.125, 0.12, 0.135, 0.15], { c: cloth, mat: MAT.cloth, seg: 11, fold: 0.13, folds: 6 });
    g.ball([ft[0] + 0.06, 0.045, ft[2]], [0.12, 0.048, 0.055], { c: mul(C.rose, 0.55), mat: MAT.cloth, seg: 7 });
  }
  g.tube([hip, mix3(hip, sh, 0.35), mix3(hip, sh, 0.75), sh, add(sh, [0.01, 0.07, 0])], [[0.15, 0.17], [0.135, 0.155], [0.13, 0.175], [0.09, 0.15], [0.05, 0.055]], { c: knit, mat: MAT.cloth, seg: 15, fold: 0.05, folds: 6 });
  for (let i = 0; i < 4; i++) g.ball(add(mix3(hip, sh, 0.15 + 0.22 * i), [0.137, 0, 0.02]), 0.013, { c: mul(C.bone, 0.9), mat: MAT.stone, seg: 5 });
  // Barnacles have come up over the lap, and round one shoulder.
  for (let i = 0; i < 20; i++) {
    const x = hip[0] + lerp(0.02, 0.4, rnd(i, 2)) * lerp(1, 0.35, rise);
    barnacle(g, [x, lerp(hip[1] + 0.1, hip[1] - 0.25 * rnd(i, 2), rise), (rnd(i, 3) - 0.5) * 0.36], 0.02 + 0.024 * rnd(i, 4), [0.35 * rise, 1, 0.3]);
  }
  for (let i = 0; i < 7; i++) barnacle(g, add(sh, [0.06 - 0.12 * rnd(i, 5), 0.01 - 0.08 * rnd(i, 6), 0.13 + 0.03 * rnd(i, 7)]), 0.018 + 0.012 * rnd(i, 8), [0, 0.6, 0.8]);
  // The cup. It shakes in the saucer, and stops.
  const shake = 0.006 * sin(t * 31) * (1 - clamp(m.up + m.hit)) * (0.4 + 0.6 * max(0, sin(t * 0.8)));
  const cup: P3 = [hip[0] + 0.36 + 0.14 * m.hit + 0.12 * m.cast, hip[1] + 0.3 + 0.08 * m.cast + shake, 0.13];
  g.arm(add(sh, [0, -0.02, 0.15]), add(cup, [-0.05, -0.02, 0.02]), { c: knit, mat: MAT.cloth }, { skin: mul(mixc(C.bone, C.sage, 0.3), 0.85) });
  g.arm(add(sh, [0, -0.02, -0.15]), [hip[0] + 0.28 + 0.5 * m.hit + 0.24 * m.cast, hip[1] + 0.14 + 0.42 * m.hit + 0.24 * m.cast, -0.12], { c: knit, mat: MAT.cloth }, { skin: mul(mixc(C.bone, C.sage, 0.3), 0.85) });
  g.tube([add(cup, [0, -0.012, 0]), add(cup, [0, 0, 0])], [0.05, 0.088], { c: C.bone, mat: MAT.glass, seg: 12 });
  g.tube([add(cup, [0, 0.0, 0]), add(cup, [0, 0.035, 0]), add(cup, [0, 0.085, 0])], [0.028, 0.05, 0.056], { c: (_u, v) => (abs(v - 0.7) < 0.1 ? C.rose : C.paper), mat: MAT.glass, seg: 12, glow: 0.12 }, false);
  hoop(g, (q) => add(cup, [0.058 + cos(q) * 0.024, 0.045 + sin(q) * 0.024, 0]), 9, 0.006, { c: C.paper, mat: MAT.glass });
  // It is still sending up bubbles, as if it were hot.
  for (let i = 0; i < 6; i++) {
    const life = frac(t * 0.35 + i / 6);
    g.ball(add(cup, [0.03 * sin(t * 2 + i * 2), 0.1 + 0.6 * life, 0.03 * cos(t * 1.7 + i)]), 0.016 * bloom(life) + 0.001, { c: mul(C.frost, 0.8), mat: MAT.glass, glow: 0.35, seg: 6 });
  }
  // Where the face was. It opens when you speak.
  const open = clamp(0.42 + 0.1 * sin(t * 0.9) + 0.65 * m.cast + 0.5 * m.hit - 0.3 * m.up);
  const hd: P3 = add(sh, [0.045 + lean * 0.3, 0.2, 0]);
  g.ball(add(hd, [-0.035, 0.01, 0]), [0.105, 0.128, 0.105], { c: (_u, v) => mul(mixc(C.dust, C.bone, 0.45), lerp(0.75, 0.6, v)), mat: MAT.hair, seg: 11 });
  g.ball(add(hd, [-0.13, 0.08, 0]), 0.058, { c: mul(mixc(C.dust, C.bone, 0.45), 0.6), mat: MAT.hair, seg: 7 });
  g.tube([add(hd, [-0.02, 0, 0]), add(hd, [0.06, 0, 0]), add(hd, [0.095, 0, 0])], [0.095, 0.1, 0.085], { c: (u, v) => mixc(mul(C.rose, 0.8), C.ember, 0.25 + 0.2 * sin(u * 40) + v * 0.2), mat: MAT.wax, seg: 14, glow: 0.12 });
  g.ball(add(hd, [0.098, 0, 0]), [0.012, 0.03, 0.03], { c: mul(C.plum, 0.3), mat: MAT.wax, seg: 6, rim: 0 });
  for (let i = 0; i < 26; i++) {
    const ringR = i % 2 ? 0.078 : 0.05;
    const q = (i / 26) * TAU;
    const L = (i % 2 ? 0.17 : 0.13) * lerp(0.55, 1.1, open);
    const sway = sin(t * 1.6 + i * 0.9) * 0.03;
    const spread = lerp(0.12, 1.25, open) * (i % 2 ? 1 : 0.65);
    const o = add(hd, [0.09, cos(q) * ringR, sin(q) * ringR]);
    const e = add(o, [L * cos(spread), cos(q + sway * 4) * L * sin(spread) + sway, sin(q + sway * 4) * L * sin(spread) + sway * 0.6]);
    const mid = add(mix3(o, e, 0.5), [0.03, 0, 0]);
    g.tube([o, mid, e], [0.014, 0.012, 0.009], { c: (_u, v) => mixc(C.rose, v > 0.8 ? C.paper : C.gold, v * 0.75), mat: MAT.wax, seg: 5, glow: 0.25 + 0.2 * open, rim: 0.7 });
  }
  g.light(add(hd, [0.35, 0.05, 0.3]), 1.5, mul(mixc(C.rose, C.gold, 0.4), 0.85 + 0.7 * open));
};

// ---------------------------------------------------------------- the Lowing

/** A red cow of Low Sedge with the sides gone out of her, and a storm lamp hung up inside, still lit. */
const lowing: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.24);
  const walk = wind(4, 1.5, a);
  const push = 0.24 * m.hit - 0.12 * m.up;
  const br = 0.012 * sin(t * 1.4);
  const hide = (u: number, v: number): RGB => {
    const patch = sin(u * 9 + v * 5 + 1) * sin(v * 13 + u * 4);
    return patch > 0.52 ? mul(C.bone, 0.72) : mul(mixc(C.rose, C.ember, 0.35), 0.46 + 0.08 * sin(u * 60 + v * 20));
  };
  const back = (v: number): P3 => [lerp(-0.78, 0.55, v) + push * (0.4 + 0.6 * v), 1.2 - 0.05 * sin(v * Math.PI) + br - 0.08 * m.up * v + 0.05 * m.hit * v, 0];
  // Hindquarters, and the deep front of her. Between them there are only the ribs.
  g.tube([[-0.86 + push * 0.4, 1.0, 0], [-0.74 + push * 0.4, 0.98, 0], [-0.52 + push * 0.5, 0.95, 0], [-0.36 + push * 0.5, 0.97, 0]], [[0.12, 0.13], [0.25, 0.23], [0.29, 0.27], [0.23, 0.22]], { c: hide, mat: MAT.hair, seg: 16, rim: 1 });
  g.tube([[0.2 + push * 0.8, 0.95, 0], [0.36 + push * 0.9, 0.93, 0], [0.54 + push, 0.98, 0], [0.72 + push, 1.06 - 0.1 * m.up, 0]], [[0.25, 0.22], [0.31, 0.25], [0.28, 0.22], [0.17, 0.14]], { c: (u, v) => hide(u + 0.3, v + 0.4), mat: MAT.hair, seg: 16, rim: 1 });
  g.tube(line(10, back), [0.05, 0.06, 0.055, 0.05, 0.05, 0.05, 0.05, 0.055, 0.06, 0.07, 0.07], { c: hide, mat: MAT.hair, seg: 8 });
  for (let i = 0; i < 13; i++) g.ball(add(back(0.05 + i * 0.072), [0, 0.055, 0]), [0.018, 0.026, 0.014], { c: mul(C.bone, 0.8), mat: MAT.stone, seg: 5 });
  for (let i = 0; i < 6; i++) {
    const v = 0.34 + i * 0.078;
    const o = back(v);
    const R = 0.25 + 0.02 * sin(i) + br;
    for (const s of [-1, 1]) g.tube(line(9, (k) => {
      const q = k * (s > 0 ? 2.5 - 0.35 * (i % 2) : 2.75);
      return [o[0] + 0.05 * sin(q), o[1] - 0.28 + cos(q) * 0.29, s * sin(q) * R];
    }), [0.026, 0.024, 0.022, 0.02, 0.018, 0.016, 0.014, 0.012, 0.01, 0.005], { c: (_u, k) => mul(C.bone, lerp(0.95, 0.7, k)), mat: MAT.stone, seg: 6, rim: 1.1 });
  }
  g.tube([[-0.36 + push * 0.5, 0.72, 0], [0.2 + push * 0.8, 0.69, 0]], [0.04, 0.05], { c: hide, mat: MAT.hair, seg: 7 });
  // The lamp somebody hung there to find her by.
  const hook = add(back(0.55), [0, -0.05, 0]);
  const sw = pendulum(0, g, hook, a, 0.24) + 0.35 * m.up * sin(t * 5);
  const down = (d: number, f = 0): P3 => [hook[0] + sin(sw) * d + cos(sw) * f, hook[1] - cos(sw) * d + sin(sw) * f, 0.0];
  const lit = 1 + 0.12 * sin(t * 6.3) * sin(t * 2.9) + 0.8 * m.cast;
  g.rod([hook, down(0.1)], 0.006, { c: C.slate, mat: MAT.metal });
  hoop(g, (q) => add(down(0.14), [sin(q) * 0.05, cos(q) * 0.05, 0]), 12, 0.005, { c: C.dust, mat: MAT.metal });
  g.tube([down(0.15), down(0.19)], [0.025, 0.055], { c: C.brass, mat: MAT.metal, seg: 10 });
  g.tube([down(0.38), down(0.43)], [0.055, 0.062], { c: C.brass, mat: MAT.metal, seg: 10 });
  for (let i = 0; i < 4; i++) g.rod([add(down(0.19), [cos(i * 1.57 + 0.6) * 0.05, 0, sin(i * 1.57 + 0.6) * 0.05]), add(down(0.38), [cos(i * 1.57 + 0.6) * 0.055, 0, sin(i * 1.57 + 0.6) * 0.055])], 0.005, { c: C.brass, mat: MAT.metal });
  g.ball(down(0.29), [0.04, 0.075, 0.04], { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.3 * lit, seg: 8, rim: 0 });
  const had = g.lights.length;
  g.flame(down(0.36), 0.12, t, a.seed, 0.001, 0.9);
  g.lights.length = had;
  g.light(add(down(0.3), [0, 0, 0.14]), 2.3 + m.cast, mul(mixc(C.gold, C.ember, 0.35), 2.1 * lit));
  // Four legs, and she shifts from one to another as they do.
  for (let i = 0; i < 4; i++) {
    const front = i > 1;
    const s = i % 2 ? -1 : 1;
    const go = max(0, sin(walk * 0.7 + i * 1.57)) ** 8 * 0.07 + (front ? 0.13 * m.up * (s > 0 ? 1 : 0) : 0);
    const x = front ? 0.4 + push * 0.9 : -0.6 + push * 0.45;
    const hipP: P3 = [x, 0.86, s * 0.16];
    const kn: P3 = [x + (front ? 0.04 : -0.1) + go * 0.5, 0.44 + go * 0.6, s * 0.165];
    const an: P3 = [x + (front ? 0.0 : -0.02) + 0.1 * (front ? m.hit : -m.hit), 0.13 + go, s * 0.165];
    g.tube([hipP, mix3(hipP, kn, 0.6), kn, mix3(kn, an, 0.6), an, [an[0] + 0.02, go + 0.01, an[2]]], [front ? 0.13 : 0.155, 0.09, 0.066, 0.046, 0.05, 0.066], { c: (u, v) => (v > 0.86 ? mul(C.slate, 0.55) : v > 0.62 ? mul(C.bone, 0.75) : hide(u + i * 0.2, v)), mat: MAT.hair, seg: 9, rim: 0.9 });
  }
  g.ball([-0.4 + push * 0.5, 0.66, 0.03], [0.14, 0.1, 0.12], { c: mul(mixc(C.rose, C.bone, 0.5), 0.8), mat: MAT.skin, seg: 9 });
  // The tail, with a wet end.
  const tl = line(8, (v) => [-0.87 + push * 0.4 - 0.1 * bloom(v * 0.7) - 0.06 * sin(t * 1.3 - v * 2.4) * v, 1.08 - 0.72 * v, 0.02 + 0.1 * sin(t * 1.1 - v * 2) * v] as P3);
  g.tube(tl, [0.032, 0.025, 0.02, 0.018, 0.016, 0.018, 0.036, 0.034, 0.006], { c: hide, mat: MAT.hair, seg: 6 });
  // Her head. She drops it before she leans; she lifts it to call.
  const call = m.cast;
  const hd: P3 = [0.99 + push * 1.1 - 0.02 * m.up, 1.2 - 0.34 * m.up - 0.12 * m.hit + 0.17 * call + 0.02 * sin(t * 0.8), 0.04 + 0.02 * sin(t * 0.5)];
  const T = tipped(hd, -0.62 - 0.35 * m.up - 0.15 * m.hit + 0.85 * call + 0.04 * sin(t * 0.7));
  const nk0: P3 = [0.62 + push, 1.05, 0];
  g.tube([nk0, mix3(nk0, hd, 0.5), T(-0.05, -0.02)], [[0.2, 0.15], [0.15, 0.115], [0.115, 0.1]], { c: (u, v) => hide(u + 0.1, v * 0.7 + 0.2), mat: MAT.hair, seg: 13 });
  g.tube([T(-0.1, 0.02), T(0.0, 0.03), T(0.12, 0.01), T(0.25, -0.015), T(0.33, -0.02)], [[0.1, 0.085], [0.12, 0.105], [0.1, 0.083], [0.078, 0.07], [0.066, 0.064]], { c: (u, v) => (v > 0.8 ? mul(mixc(C.rose, C.bone, 0.45), 0.85) : v > 0.25 && abs(u - 0.5) < 0.13 ? mul(C.bone, 0.85) : hide(u, v * 0.4)), mat: MAT.hair, seg: 13 });
  const jaw = 0.02 + 0.09 * call;
  g.tube([T(0.06, -0.08), T(0.2, -0.1 - jaw * 0.6), T(0.3, -0.095 - jaw)], [0.055, 0.045, 0.035], { c: mul(mixc(C.rose, C.bone, 0.35), 0.6), mat: MAT.hair, seg: 8 });
  for (const s of [-1, 1]) {
    g.ball(T(0.335, 0.0, s * 0.033), [0.012, 0.016, 0.013], { c: mul(C.ink, 0.5), mat: MAT.skin, seg: 5, rim: 0 });
    g.ball(T(0.06, 0.05, s * 0.092), [0.024, 0.021, 0.014], { c: mul(C.ink, 0.5), mat: MAT.wax, seg: 7, rim: 1 });
    g.ball(T(0.07, 0.058, s * 0.105), 0.0065, { c: mul(C.gold, 1.6), mat: MAT.wax, glow: 1.1, seg: 4, rim: 0 });
    const flick = 0.05 * max(0, sin(t * 0.9 + s)) ** 12;
    g.tube([T(-0.04, 0.05, s * 0.09), T(-0.08, 0.04 + flick, s * 0.18), T(-0.09, 0.0 + flick, s * 0.27)], [[0.02, 0.03], [0.022, 0.048], [0.005, 0.008]], { c: hide, mat: MAT.hair, seg: 7 });
    g.tube([T(-0.05, 0.1, s * 0.05), T(-0.06, 0.17, s * 0.13), T(-0.0, 0.25, s * 0.16), T(0.05, 0.31, s * 0.12)], [0.03, 0.026, 0.017, 0.004], { c: (_u, v) => mul(mixc(C.bone, C.slate, v * 0.7), 0.95), mat: MAT.stone, seg: 7 });
  }
  g.box(T(-0.1, -0.02, 0.21), [0.022, 0.028, 0.005], { c: mul(C.gold, 0.9), mat: MAT.metal, glow: 0.12 });
  for (let i = 0; i < 9; i++) weed(g, a, [lerp(-0.72, 0.5, i / 8) + push * 0.6, i > 2 && i < 6 ? 0.72 : 0.78, 0.17 + 0.05 * rnd(i, 1)], 0.16 + 0.22 * rnd(i, 2), i, mul(C.teal, 0.5));
  if (call > 0.04) rings(g, T(0.42, -0.06), 0.05, 0.6, t * 0.9, call * 0.9, C.frost, 3);
};

// ---------------------------------------------------------------- the Steeple-back

/** A crab the size of a cart, living in the spire of a Bellwold church. */
const steepleback: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.5);
  const inn = keep(4, a.pose === 'guard' ? 1 : 0, 6);
  const pace = wind(5, 2.2 + 4 * m.up, a);
  const y0 = 0.56 + 0.02 * sin(t * 1.3) + 0.14 * m.up - 0.16 * m.hit - 0.28 * inn;
  const shell = (_u: number, v: number): RGB => mul(mixc(mixc(C.ember, C.plum, 0.5), C.bone, v > 0.7 ? 0.5 : 0.08), 0.66);
  // The crab: a broad low body, six legs, two claws, and its eyes out on their stalks under the door.
  g.ball([0.06, y0, 0], [0.5, 0.22, 0.52], { c: shell, mat: MAT.stone, seg: 16, rim: 1.2 });
  for (let i = 0; i < 8; i++) barnacle(g, [0.42 * cos(i * 0.8 - 1), y0 + 0.02 + 0.1 * rnd(i, 1), 0.46 * sin(i * 0.8 + 0.4)], 0.025 + 0.02 * rnd(i, 2), [0.4 * cos(i), 0.6, 0.8]);
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? -1 : 1;
    const n = i >> 1;
    const q = -0.75 + n * 0.62;
    const step = sin(pace + n * 2.1 + (s > 0 ? 0 : 3.14));
    const up = 0.06 * max(0, cos(pace + n * 2.1 + (s > 0 ? 0 : 3.14)));
    const hip: P3 = [q * 0.42, y0 - 0.02, s * 0.4];
    const r = lerp(0.88, 0.6, inn);
    const foot: P3 = [q * 0.86 + 0.05 * step + 0.08 * m.hit, up + 0.01, s * r];
    const kn: P3 = [q * 0.72 + 0.03 * step, y0 + 0.24 - 0.12 * inn + up, s * r * 0.86];
    g.tube([hip, mix3(hip, kn, 0.6), kn, mix3(kn, foot, 0.5), foot], [0.075, 0.066, 0.06, 0.044, 0.01], { c: (_u, v) => shell(0, v < 0.5 ? 0.3 : v * 0.95), mat: MAT.stone, seg: 8, rim: 1.1 });
  }
  for (const s of [-1, 1]) {
    // One claw is much the bigger, as is the way with them.
    const big = s > 0 ? 1 : 0.72;
    const sh: P3 = [0.42, y0 - 0.03, s * 0.3];
    const h: P3 = [0.86 + 0.32 * m.hit - 0.12 * m.up - 0.34 * inn, y0 + 0.02 + 0.3 * m.up + 0.03 * sin(t * 1.1 + s) - 0.1 * m.hit, s * (0.4 - 0.1 * inn)];
    const el: P3 = [0.68 - 0.2 * inn, y0 + 0.2 * m.up - 0.02, s * 0.54];
    g.tube([sh, el, mix3(el, h, 0.8)], [0.085, 0.09 * big, 0.07 * big], { c: shell, mat: MAT.stone, seg: 9 });
    const gape = 0.16 + 0.1 * sin(t * 1.2 + s * 2) + 0.4 * m.up - 0.14 * m.hit;
    const M = tipped(h, 0.15 + 0.3 * m.up);
    g.ball(M(0.05, 0), [0.17 * big, 0.13 * big, 0.1 * big], { c: shell, mat: MAT.stone, seg: 11 });
    for (const j of [-1, 1]) g.tube([M(0.12 * big, j * 0.05 * big), M(0.27 * big, j * (0.07 + gape * 0.28) * big), M(0.42 * big, j * (0.015 + gape * 0.32) * big)], [0.07 * big, 0.055 * big, 0.01], { c: (_u, v) => (v > 0.7 ? mul(C.bone, 0.8) : shell(0, 0.2)), mat: MAT.stone, seg: 8 });
    const e0: P3 = [0.44 - 0.12 * inn, y0 + 0.12, s * 0.1];
    const e1: P3 = [0.54 - 0.16 * inn + 0.03 * m.hit, y0 + 0.31 + 0.03 * sin(t * 1.7 + s) - 0.14 * inn, s * 0.13];
    g.tube([e0, e1], [0.024, 0.018], { c: shell, mat: MAT.stone, seg: 6 });
    g.ball(add(e1, [0, 0.03, 0]), 0.042, { c: mul(C.ink, 0.5), mat: MAT.wax, seg: 8, rim: 1.6 });
    g.ball(add(e1, [0.032, 0.045, 0.012]), 0.011, { c: mul(C.gold, 1.8), mat: MAT.wax, glow: 1.3, seg: 4, rim: 0 });
  }
  // The church on its back. All of it goes together: rocking as it walks, tipped back, and brought down.
  const tilt = 0.05 * sin(pace * 0.5) * (1 - inn) + 0.03 - 0.42 * m.hit + 0.24 * m.up;
  const B: P3 = [-0.12, y0 + 0.1, 0];
  const T = tipped(B, tilt);
  const X: P3 = [cos(tilt), sin(tilt), 0];
  const Y: P3 = [-sin(tilt), cos(tilt), 0];
  const stone = (u: number, v: number): RGB => mul(mixc(C.dust, C.frost, 0.18 + 0.1 * sin(u * 17 + v * 11)), 0.6);
  const w = 0.31;
  g.box(T(0, 0.04), [w + 0.07, 0.07, w + 0.07], { c: stone, mat: MAT.stone }, X, Y);
  g.box(T(0, 0.38), [w, 0.32, w], { c: stone, mat: MAT.stone }, X, Y);
  for (const y of [0.11, 0.7]) g.box(T(0, y), [w + 0.035, 0.025, w + 0.035], { c: mul(C.dust, 0.75), mat: MAT.stone }, X, Y);
  for (const x of [-1, 1]) for (const s of [-1, 1]) g.box(T(x * (w + 0.01), 0.36, s * (w + 0.01)), [0.045, 0.3, 0.045], { c: mul(C.dust, 0.68), mat: MAT.stone }, X, Y);
  // The clock, stopped, on the side we see; the west door below it, which it can pull to.
  const Z = w + 0.012;
  const face = (q: number, r: number, y: number, z: number): P3 => T(sin(q) * r, y + cos(q) * r, z);
  sheet(g, (u, v) => face(-u * TAU, v * 0.15, 0.52, Z), 20, 2, { c: mul(C.bone, 0.95), mat: MAT.paper, glow: 0.32, rim: 0 });
  hoop(g, (q) => face(q, 0.158, 0.52, Z), 22, 0.014, { c: C.brass, mat: MAT.metal });
  for (let i = 0; i < 12; i++) g.strip([face((i / 12) * TAU, 0.115, 0.52, Z + 0.008), face((i / 12) * TAU, 0.142, 0.52, Z + 0.008)], 0.012, [cos((i / 12) * TAU), -sin((i / 12) * TAU), 0], { c: mul(C.ink, 0.7), mat: MAT.metal, rim: 0 });
  for (const [q, L] of [[-0.52, 0.075], [0.0, 0.115]]) g.strip([face(q, 0, 0.52, Z + 0.012), face(q, L, 0.52, Z + 0.012)], [0.02, 0.008], [cos(q), -sin(q), 0], { c: mul(C.ink, 0.6), mat: MAT.metal, rim: 0 });
  sheet(g, (u, v) => T(lerp(-0.09, 0.09, u), v < 0.5 ? 0.12 + 0.17 + 0.08 * Math.sqrt(max(0, 1 - ((u - 0.5) * 2) ** 2)) * (1 - v * 2) : lerp(0.29, 0.12, (v - 0.5) * 2), Z), 8, 4, { c: mul(C.brass, 0.4), mat: MAT.wood, rim: 0.4 });
  // The belfry: four posts and the bell between them. The clock has stopped; the bell has not.
  for (const x of [-1, 1]) for (const s of [-1, 1]) g.box(T(x * 0.24, 0.92, s * 0.24), [0.04, 0.2, 0.04], { c: stone, mat: MAT.stone }, X, Y);
  g.box(T(0, 1.12), [w + 0.02, 0.03, w + 0.02], { c: mul(C.dust, 0.75), mat: MAT.stone }, X, Y);
  const ring = 0.16 * sin(t * 1.9) + (0.75 * m.cast + 0.4 * m.hit) * sin(t * 8.5) - tilt * 0.8;
  const hang = T(0, 1.08);
  const bell = (d: number, f = 0): P3 => [hang[0] + sin(ring) * d + cos(ring) * f, hang[1] - cos(ring) * d + sin(ring) * f, 0];
  g.tube([bell(0.02), bell(0.05), bell(0.12), bell(0.22), bell(0.27)], [0.02, 0.07, 0.09, 0.115, 0.155], { c: (_u, v) => mul(mixc(C.brass, C.gold, v * 0.6), 1.05), mat: MAT.metal, seg: 14, glow: 0.1 + 0.4 * m.cast }, false);
  g.ball(bell(0.3, 0.05 * sin(t * 1.9 + 0.7)), 0.028, { c: C.brass, mat: MAT.metal, seg: 6 });
  g.light(add(bell(0.3), [0, 0, 0.32]), 1.3, mul(C.gold, 0.75 + 1.3 * m.cast));
  if (m.cast > 0.04) rings(g, bell(0.2), 0.2, 1.4, t * 0.9, m.cast * 0.9, C.gold, 3, 0.9);
  // The spire, slated, with some of them gone; and the weathercock, which turns round to look at you.
  const tip = T(0, 2.02);
  const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, s]) => T(x * (w + 0.03), 1.15, s * (w + 0.03)));
  for (let k = 0; k < 4; k++) {
    const p = base[k];
    const q = base[(k + 1) % 4];
    sheet(g, (u, v) => mix3(tip, mix3(q, p, u), 0.02 + 0.98 * v), 6, 12, { c: (u, v) => (rnd(Math.floor(u * 6.9) + k * 7, Math.floor(v * 12)) > 0.9 ? mul(C.ink, 0.8) : mul(mixc(C.slate, C.teal, 0.25 + 0.3 * rnd(Math.floor(u * 6.9), Math.floor(v * 12) + k)), 0.95 - 0.25 * (Math.floor(v * 12) % 2))), mat: MAT.stone, rim: 1.1 });
  }
  const look = 1.7 * (1 - m.up) * (1 - m.hit) * sin(t * 0.35 + a.seed);
  const ck = T(0, 2.16);
  const cy = (f: number, y: number): P3 => [ck[0] + f * cos(look), ck[1] + y, f * sin(look)];
  g.rod([tip, ck], 0.011, { c: C.brass, mat: MAT.metal });
  g.ball(T(0, 2.05), 0.028, { c: C.brass, mat: MAT.metal, seg: 7 });
  // Cut out of sheet brass: a sickle of a tail, a proud chest, a comb and a beak, on an arrow.
  const top = [[0, 0.17], [0.1, 0.29], [0.22, 0.3], [0.36, 0.17], [0.54, 0.12], [0.68, 0.2], [0.78, 0.31], [0.88, 0.3], [0.94, 0.25], [1, 0.235]];
  const low = [[0, 0.16], [0.1, 0.19], [0.22, 0.15], [0.34, 0.06], [0.52, 0.02], [0.7, 0.07], [0.8, 0.17], [0.88, 0.235], [0.94, 0.225], [1, 0.23]];
  for (const back of [0, 1]) sheet(g, (u, v) => { const x = back ? 1 - u : u; return cy(lerp(-0.25, 0.23, x), lerp(prof(top, x)[0], prof(low, x)[0], v)); }, 26, 2, { c: (_u, v) => mul(mixc(C.gold, C.brass, v), 1.05), mat: MAT.metal, glow: 0.2 });
  for (let i = 0; i < 3; i++) fleck(g, cy(0.1 + 0.03 * i, 0.325 - 0.008 * i), 0.03, 0.06, C.ember, MAT.metal, 0.3);
  g.rod([cy(-0.2, 0), cy(0.22, 0)], 0.009, { c: C.brass, mat: MAT.metal });
  g.tube([cy(0.2, 0), cy(0.29, 0)], [0.03, 0.002], { c: C.brass, mat: MAT.metal, seg: 6 });
  for (let i = 0; i < 9; i++) weed(g, a, T(lerp(-w, w, rnd(i, 3)), [0.12, 0.7, 1.12][i % 3], w + 0.05), 0.2 + 0.24 * rnd(i, 4), i, mul(C.teal, 0.55));
};

// ---------------------------------------------------------------- the Lull

/** A jelly as clear as a night-light, trailing cot-ribbons, with a child curled up asleep in the middle of it. */
const lull: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.3);
  // It rises and sinks at the speed of someone breathing.
  const br = sin(wind(4, 1.15, a));
  const O: P3 = [0.3 * m.hit - 0.1 * m.up, 1.02 + 0.09 * br + 0.1 * m.up, 0];
  const R = 0.66 * (1 - 0.055 * br + 0.05 * m.cast);
  const H = 0.62 * (1 + 0.08 * br);
  const tip = 0.05 * sin(t * 0.6) - 0.3 * m.hit + 0.14 * m.up;
  const T = tipped(O, tip);
  /** The bell: q round, v from the crown to the lip. */
  const dome = (q: number, v: number, k = 1): P3 => {
    const e = v * 1.72;
    const r = sin(e) * R * k * (1 + 0.035 * sin(q * 8) * v * v);
    return T(cos(q) * r, cos(e) * H * k + 0.02 * sin(q * 8 + t * 1.2) * v ** 4, sin(q) * r);
  };
  const lit = 0.8 + 0.12 * br + 0.8 * m.cast;
  // The far wall of it, lit from inside: seeing that, and only the ribs of the near one, it reads as clear.
  sheet(g, (u, v) => dome(Math.PI + u * Math.PI, 0.02 + 0.98 * v, 0.98), 18, 9, { c: (u, v) => mul(mixc(mixc(C.frost, C.lilac, 0.5 + 0.4 * sin(u * 9)), C.rose, clamp(v * 1.1 - 0.35)), lerp(0.62, 0.3, v) * lit), mat: MAT.glass, glow: 0.3 * lit, rim: 1.2 });
  for (let i = 0; i < 16; i++) {
    const q = (i / 16) * TAU;
    const near = sin(q) > -0.1;
    g.tube(line(9, (v) => dome(q, 0.03 + v * 0.97, 1.005)), [near ? 0.0085 : 0.005], { c: (_u, v) => mixc(C.frost, C.rose, v * 0.7), mat: MAT.glass, seg: 4, glow: 0.5 * lit, rim: 0 }, false);
  }
  for (const [v, w] of [[0.3, 0.004], [0.62, 0.005], [0.99, 0.016]]) hoop(g, (q) => dome(q, v, 1.006), 40, w, { c: v > 0.9 ? mixc(C.rose, C.paper, 0.4) : mul(C.frost, 0.9), mat: MAT.glass, glow: 0.45 * lit, seg: 5 });
  g.ball(dome(0, 0, 1), [0.11, 0.035, 0.11], { c: mul(C.frost, 0.95), mat: MAT.glass, glow: 0.5 * lit, seg: 8 });
  // A crocheted edge.
  for (let i = 0; i < 24; i++) {
    const q0 = (i / 24) * TAU;
    g.tube(line(4, (v) => add(dome(q0 + v * (TAU / 24), 1.0, 1.01), [0, -0.055 * bloom(v), 0])), [0.007], { c: C.paper, mat: MAT.cloth, seg: 4, glow: 0.25 }, false);
  }
  // Whoever is asleep in it: knees up, a thumb near the mouth, a blanket. It turns over before it does anything.
  const over = keep(5, m.up > 0.4 || m.hit > 0.4 ? 1 : 0, 4, 0.8);
  const c: P3 = T(0.0, 0.03 + 0.02 * sin(t * 1.15 + 0.5), 0.06);
  const f = lerp(1, -1, smooth(clamp(over)));
  const b = (x: number, y: number, z = 0): P3 => add(c, [x * f, y, z]);
  const skin = mul(mixc(C.bone, C.rose, 0.22), 1.0);
  const sl = 0.012 * sin(t * 1.15);
  g.tube([b(-0.21, -0.04), b(-0.13, 0.03 + sl, 0.01), b(0.0, 0.05 + sl, 0.02), b(0.1, 0.045, 0.02)], [0.075, 0.125, 0.12, 0.07], { c: (u, v) => mul(sin(v * 34) > 0.3 ? mixc(C.gold, C.paper, 0.4) : mixc(C.lilac, C.frost, 0.4), 0.85 + 0.1 * sin(u * 20)), mat: MAT.cloth, seg: 13, fold: 0.07, folds: 6, glow: 0.2 });
  g.tube([b(-0.17, -0.02, 0.09), b(0.02, -0.055, 0.14), b(-0.09, -0.115, 0.12), b(-0.15, -0.12, 0.11)], [0.06, 0.055, 0.04, 0.035], { c: mul(mixc(C.lilac, C.frost, 0.4), 0.85), mat: MAT.cloth, seg: 8, glow: 0.2 });
  const hd = b(0.19, 0.055 + sl * 0.5, 0.05);
  g.ball(hd, [0.093, 0.09, 0.086], { c: skin, mat: MAT.skin, seg: 11, glow: 0.2 });
  g.ball(add(hd, [0.012 * f, 0.03, -0.022]), [0.103, 0.088, 0.088], { c: mul(mixc(C.brass, C.ember, 0.3), 0.6), mat: MAT.hair, seg: 9 });
  for (const s of [-1, 1]) g.strip([add(hd, [(0.03 * s + 0.0) * f - 0.012, -0.004, 0.084]), add(hd, [0.03 * s * f, -0.011, 0.087]), add(hd, [(0.03 * s) * f + 0.012, -0.004, 0.084])], 0.006, [0, 1, 0], { c: mul(C.plum, 0.35), mat: MAT.hair, rim: 0 });
  g.tube([b(0.07, 0.03, 0.12), b(0.12, -0.04, 0.15), b(0.17, 0.01, 0.145)], [0.03, 0.026, 0.022], { c: mul(mixc(C.lilac, C.frost, 0.4), 0.9), mat: MAT.cloth, seg: 7, glow: 0.2 });
  g.ball(b(0.175, 0.015, 0.148), 0.024, { c: skin, mat: MAT.skin, seg: 6, glow: 0.2 });
  // Cot-ribbons, some tied in bows, long enough to lay along a cheek.
  const ink = [C.rose, C.frost, C.paper, C.lilac, C.gold];
  for (let i = 0; i < 14; i++) {
    const q = (i / 14) * TAU + 0.2;
    const o = dome(q, 1.0, 0.9);
    const L = 0.62 + 0.3 * rnd(i, 1);
    const reach = m.hit * (cos(q) > 0.1 ? 1 : 0.3) + 0.35 * m.cast * (cos(q) > 0.3 ? 1 : 0);
    g.strip(line(12, (v) => [
      o[0] + 0.08 * sin(t * 1.3 + i * 1.7 - v * 5) * v - a.wind * 0.16 * v * v + reach * 0.85 * v * v,
      max(0.02, o[1] - L * v * (1 - 0.55 * reach) + 0.05 * sin(v * 6 - t * 2 + i) * v),
      o[2] + 0.07 * cos(t * 1.1 + i - v * 4) * v,
    ]), [0.03, 0.034, 0.036, 0.036, 0.036, 0.036, 0.036, 0.034, 0.034, 0.03, 0.03, 0.04, 0.003], [cos(t * 0.4 + i), 0.15, sin(t * 0.4 + i) + 1.2], { c: (_u, v) => mul(ink[i % 5], lerp(1.0, 0.62, v)), mat: MAT.cloth, glow: 0.24, rim: 0.5 });
    if (i % 3 === 0) for (const s of [-1, 1]) hoop(g, (e) => add(o, [s * (0.045 - 0.045 * cos(e)), -0.03 + sin(e) * 0.028, 0.02]), 9, 0.009, { c: ink[i % 5], mat: MAT.cloth, glow: 0.3, seg: 4 });
  }
  // Notes of it, going up; when it sings, a good many more.
  for (let i = 0; i < 9; i++) {
    const life = frac(t * 0.22 + rnd(i, 2));
    const k = bloom(life) * (0.5 + 0.9 * m.cast);
    const q = rnd(i, 3) * TAU + life;
    g.ball([O[0] + cos(q) * R * (1.0 + 0.3 * life), O[1] + 0.2 + 0.7 * life, sin(q) * R], 0.016 * k + 0.0005, { c: mul(C.paper, 1.2), mat: MAT.wax, glow: 1.0, seg: 5, rim: 0 });
  }
  if (m.cast > 0.04) rings(g, add(O, [0, -0.1, 0]), 0.5, 1.5, t * 0.6, m.cast * 0.8, C.lilac, 3);
  g.light(add(c, [0.1, 0.12, 0.4]), 2.2, mul(mixc(C.lilac, C.paper, 0.45), 1.25 * lit));
};

// ---------------------------------------------------------------- the Not-yet

/** The front half has a brave chest and a kind eye. Behind the shoulder it is only guide lines, and three tries at a leg. */
const notyet: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.28);
  const push = 0.3 * m.hit - 0.14 * m.up;
  const br = 0.01 * sin(t * 1.7);
  // Its coat: finished at the front, thinning to nothing at the shoulder.
  const coat = (u: number, v: number): RGB => mul(mixc(mixc(C.bone, C.ember, 0.3), C.lilac, 0.18 + 0.12 * sin(u * 23 + v * 9)), 0.82);
  const spot = (u: number, v: number): RGB => (sin(u * 26 + v * 6) * sin(v * 21 + u * 5) > 0.62 ? mul(C.paper, 0.95) : coat(u, v));
  const S = (x: number, y: number, z = 0): P3 => [x + push, y + br, z];
  g.tube([S(-0.16, 1.02), S(-0.04, 1.01), S(0.12, 0.99), S(0.3, 1.03), S(0.42, 1.14)], [[0.2, 0.17], [0.235, 0.19], [0.255, 0.2], [0.21, 0.165], [0.13, 0.11]], { c: spot, mat: MAT.hair, seg: 18, rim: 1.1 }, false);
  // The torn edge, where whoever it was put the pencil down.
  for (let i = 0; i < 22; i++) {
    const q = (i / 22) * TAU;
    const L = 0.05 + 0.13 * rnd(i, 1) + 0.02 * sin(t * 2 + i);
    g.strip([S(-0.14, 1.02 + cos(q) * 0.2, sin(q) * 0.17), S(-0.16 - L, 1.02 + cos(q) * 0.2, sin(q) * 0.17)], [0.05, 0.004], [0, -sin(q), cos(q)], { c: (_u, v) => mixc(coat(0, 0), C.lilac, v), mat: MAT.hair, glow: 0.25 });
  }
  // The guide lines. They are gone over again as you look, never quite in the same place.
  const again = Math.floor(t * 1.6 + a.seed);
  const j = (i: number, k: number): number => (rnd(i + again * 3, k) - 0.5) * 0.026;
  const pen = (pts: P3[], w = 0.0085, k = 1): void => g.tube(pts, [w], { c: mul(mixc(C.lilac, C.paper, 0.3), 1.1 * k), mat: MAT.wax, seg: 4, glow: 0.85 * k, rim: 0 }, false);
  const spineY = (v: number): P3 => S(lerp(-0.12, -0.98, v), 1.19 + 0.04 * sin(v * 3) - 0.1 * v * v, 0);
  pen(line(8, (v) => add(spineY(v), [0, j(1, 1), 0])));
  pen(line(8, (v) => S(lerp(-0.12, -0.9, v), 0.82 + 0.1 * v + j(2, 1), 0)));
  for (const [x, r, k] of [[-0.34, 0.2, 0.8], [-0.56, 0.2, 0.65], [-0.8, 0.2, 0.9]]) hoop(g, (q) => S(x + j(3, 1) + 0.02 * sin(q), 1.0 + cos(q) * r, sin(q) * r * 0.85), 20, 0.0065, { c: mul(C.lilac, 1.1), mat: MAT.wax, glow: 0.75 * k, seg: 4, rim: 0 });
  // The circle for the haunch, with its cross; the long axis; the marks for where the ground is.
  hoop(g, (q) => S(-0.82 + cos(q) * (0.23 + j(4, 1)), 0.98 + sin(q) * 0.23, 0.12), 24, 0.008, { c: mul(C.paper, 1.0), mat: MAT.wax, glow: 0.8, seg: 4, rim: 0 });
  pen([S(-1.1, 0.98 + j(5, 1), 0.12), S(-0.54, 0.98, 0.12)], 0.005, 0.6);
  pen([S(-0.82, 0.7, 0.12), S(-0.82 + j(6, 1), 1.27, 0.12)], 0.005, 0.6);
  // Three tries at a leg: each is thought of in turn, and none of them is right.
  const legs = clamp(m.build + 0.6 * m.up);
  const tries: P3[][] = [
    [S(-0.8, 0.86, 0.1), S(-0.68, 0.52, 0.1), S(-0.9, 0.28, 0.1), S(-0.78, 0.02, 0.1)],
    [S(-0.86, 0.86, 0.12), S(-0.96, 0.5, 0.12), S(-0.84, 0.26, 0.12), S(-0.95, 0.02, 0.12)],
    [S(-0.76, 0.86, 0.14), S(-0.56, 0.6, 0.14), S(-0.66, 0.3, 0.14), S(-0.5, 0.02, 0.14)],
  ];
  tries.forEach((p, i) => {
    const on = clamp(max(legs, 0.28 + 0.85 * max(0, sin(t * 0.9 - i * 2.1))));
    pen(line(12, (v) => bez(p[0], p[1], p[2], p[3], v)), 0.0045 + 0.006 * on, 0.35 + 0.65 * on);
    for (const q of [p[1], p[2]]) hoop(g, (e) => add(mix3(q, bez(p[0], p[1], p[2], p[3], q === p[1] ? 0.38 : 0.7), 0.85), [cos(e) * 0.035, sin(e) * 0.035, 0.01]), 9, 0.005, { c: C.lilac, mat: MAT.wax, glow: 0.7 * on, seg: 4, rim: 0 });
    pen([add(p[3], [-0.05, 0, 0]), add(p[3], [0.07, 0, 0])], 0.006, 0.4 + 0.5 * on);
  });
  // A tail that has been started four ways.
  for (let i = 0; i < 4; i++) pen(line(6, (v) => S(-1.0 - 0.34 * v, 1.06 + (0.24 - i * 0.17) * v + 0.04 * sin(v * 5 + t * 1.6 + i), 0.02 * i)), 0.005, 0.35 + 0.2 * (i % 2));
  // The front legs. Somebody took trouble over the knees.
  const walk = wind(4, 1.3, a);
  for (const s of [-1, 1]) {
    const paw = 0.26 * m.up * (s > 0 ? 1 : 0.1) + 0.05 * max(0, sin(walk + s)) ** 10;
    const hip = S(0.17, 0.92, s * 0.115);
    const kn = S(0.2 + paw * 0.75 + 0.1 * m.hit, 0.52 + paw * 0.5, s * 0.12);
    const an = S(0.15 + paw * 0.35 + 0.17 * m.hit * (s > 0 ? 1 : 0.3), 0.14 + paw * 0.8, s * 0.12);
    g.tube([hip, mix3(hip, kn, 0.6), mix3(hip, kn, 0.92)], [0.115, 0.07, 0.05], { c: spot, mat: MAT.hair, seg: 10 });
    g.ball(kn, [0.056, 0.066, 0.052], { c: mul(mixc(C.bone, C.ember, 0.2), 0.98), mat: MAT.hair, seg: 9 });
    g.tube([kn, mix3(kn, an, 0.5), an, add(an, [0.015, -0.06, 0])], [0.044, 0.034, 0.04, 0.038], { c: coat, mat: MAT.hair, seg: 9 });
    g.tube([add(an, [0.015, -0.05, 0]), add(an, [0.045, -0.13, 0])], [0.04, 0.062], { c: mul(C.slate, 0.6), mat: MAT.stone, seg: 9 });
    for (let i = 0; i < 5; i++) g.strip([add(an, [-0.02 + 0.012 * i, -0.02, s * 0.03]), add(an, [-0.05 + 0.02 * i, -0.09, s * 0.05])], [0.02, 0.003], [1, 0, 0], { c: mul(C.paper, 0.85), mat: MAT.hair });
  }
  // The neck and the head. It looks at each of you in turn, for ideas.
  const look = sin(t * 0.55 + a.seed) * 0.5 + 0.5 * sin(t * 1.3) * 0.2;
  const nk = S(0.36, 1.12);
  const hd: P3 = [0.74 + push * 1.25 - 0.05 * m.up, 1.62 + 0.05 * look - 0.02 * m.hit * 9 + 0.06 * m.cast + br, 0.1 + 0.09 * look];
  const mid: P3 = [lerp(nk[0], hd[0], 0.55) + 0.05, lerp(nk[1], hd[1], 0.5), 0.03];
  g.tube([nk, mid, add(hd, [-0.06, -0.02, 0])], [[0.17, 0.125], [0.115, 0.09], [0.085, 0.072]], { c: spot, mat: MAT.hair, seg: 14 });
  const T = tipped(hd, -0.38 + 0.12 * look + 0.3 * m.up - 0.18 * m.hit + 0.2 * m.cast);
  g.tube([T(-0.1, 0.01), T(-0.02, 0.025), T(0.1, 0.0), T(0.22, -0.025), T(0.29, -0.03)], [[0.07, 0.065], [0.095, 0.082], [0.075, 0.062], [0.05, 0.046], [0.036, 0.036]], { c: (u, v) => (v > 0.84 ? mul(C.slate, 0.55) : v > 0.3 && abs(u - 0.5) < 0.1 ? mul(C.paper, 0.95) : coat(u, v)), mat: MAT.hair, seg: 13 });
  // It has seen teeth, and tries them.
  const teeth = clamp(m.hit * 1.1 + 0.5 * m.up);
  g.tube([T(0.04, -0.06), T(0.14, -0.075 - 0.07 * teeth), T(0.24, -0.065 - 0.12 * teeth)], [0.04, 0.03, 0.02], { c: coat, mat: MAT.hair, seg: 8 });
  if (teeth > 0.06) for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const x = 0.1 + i * 0.021;
    const L = (0.03 + 0.05 * rnd(i, s + 4)) * teeth;
    g.tube([T(x, -0.05, s * 0.028), T(x + 0.005, -0.05 - L, s * 0.03)], [0.009, 0.001], { c: C.paper, mat: MAT.stone, seg: 4, glow: 0.4 });
  }
  for (const s of [-1, 1]) {
    const shut = max(0, 1 - abs(((t * 0.31 + a.seed) % 1) - 0.5) * 60);
    g.ball(T(0.035, 0.04, s * 0.07), [0.027, 0.026 * (1 - 0.85 * shut), 0.016], { c: mul(C.ink, 0.6), mat: MAT.wax, seg: 8, rim: 1 });
    g.ball(T(0.045, 0.05, s * 0.084), 0.008 * (1 - shut) + 0.0005, { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.2, seg: 5, rim: 0 });
    g.tube([T(-0.05, 0.075, s * 0.045), T(-0.09, 0.16, s * 0.09), T(-0.11, 0.22, s * 0.1)], [[0.022, 0.028], [0.018, 0.036], [0.003, 0.004]], { c: coat, mat: MAT.hair, seg: 7 });
    // Horns: one done, the other only said where it would go.
    const horn = line(6, (v) => T(-0.03 - 0.07 * v + 0.12 * v * v, 0.1 + 0.27 * v, s * (0.035 + 0.09 * bloom(v * 0.6))));
    if (s > 0) g.tube(horn, [0.022, 0.02, 0.017, 0.014, 0.011, 0.008, 0.003], { c: (_u, v) => mul(mixc(C.brass, C.paper, v), 0.95), mat: MAT.stone, seg: 7 });
    else pen(horn, 0.007, 0.8);
  }
  // A mane, begun.
  for (let i = 0; i < 13; i++) {
    const v = i / 12;
    const o = add(mix3(nk, hd, v), [-0.12 + 0.05 * bloom(v), 0.05 + 0.02 * v, 0.02]);
    const L = 0.17 + 0.06 * sin(i * 2.3);
    g.strip(line(3, (k) => add(o, [-0.11 * k - 0.05 * a.wind * k * k + 0.015 * sin(t * 2.2 + i - k * 2), 0.03 - L * k, 0.04 + 0.05 * k])), [0.045, 0.045, 0.03, 0.003], [0.8, 0.3, 0.4], { c: mul(mixc(C.ember, C.plum, 0.35 + 0.3 * v), 0.85), mat: MAT.hair });
  }
  // What it takes of yours comes over in lines, and is tried on.
  if (m.cast > 0.03) for (let i = 0; i < 9; i++) {
    const life = frac(t * 0.8 + rnd(i, 6));
    const x = lerp(1.7, -0.75, life);
    const y = 0.5 + 0.9 * rnd(i, 7);
    pen([S(x, y, 0.2), S(x + 0.16, y + 0.03 * sin(i), 0.2)], 0.007 * bloom(life) * m.cast + 0.0005, bloom(life));
  }
  g.light(S(-0.7, 0.95, 0.45), 1.5, mul(C.lilac, 0.95 + 0.6 * legs));
  g.light(add(hd, [0.1, 0.1, 0.55]), 1.2, mul(mixc(C.paper, C.gold, 0.4), 0.55));
};

export const BODIES4: Record<string, { h: number; draw: Body }> = {
  casement: { h: 2.02, draw: casement },
  mooringwife: { h: 2.06, draw: mooringwife },
  pageray: { h: 1.45, draw: pageray },
  sitter: { h: 1.42, draw: sitter },
  lowing: { h: 1.62, draw: lowing },
  steepleback: { h: 2.75, draw: steepleback },
  lull: { h: 1.7, draw: lull },
  notyet: { h: 1.98, draw: notyet },
};
