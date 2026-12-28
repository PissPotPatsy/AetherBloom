// The rest of the world's creatures, in the round: the Bellwold's, the road's, the sea's and the Old Places'. kin.ts has
// them painted, lore.ts says who they were. The numbers are metres; f is the way it faces, y up, s toward us.

import { MAT, P3, RGB } from './gl';
import { C, Fig, Skin, Tint, joint, mix3, mixc, mul, pendulum } from './body';
import type { Act, Body } from './cast';
import { TAU, add, bez, bloom, clamp, fleck, frac, hoop, keep, lerp, moves, prof, ramp, rags, rings, rnd, sheet, smooth, tipped, wind } from './cast3';
import { barnacle, line, weed } from './cast4';

const { sin, cos, max, min, abs } = Math;
const guard = (a: Act, i: number): number => keep(i, a.pose === 'guard' ? 1 : 0, 9, 0.85);

interface Drape {
  /** The middle of the cloth at v (0 the shoulders, 1 the hem), and a point on it: q 0 is straight ahead, a quarter turn is toward us. */
  mid: (v: number) => P3;
  on: (v: number, q: number, off?: number) => P3;
}
/** A coat or a robe: stops are [v, fore and aft, side to side]; lean is how far forward the shoulders are of the hem. */
function drape(g: Fig, a: Act, o: { top: number; hem: number; lean: number; stops: number[][]; x?: number; blow?: number; rows?: number }, s: Skin): Drape {
  const H = o.top - o.hem;
  const mid = (v: number): P3 => {
    const w = v * v * (o.blow ?? 1);
    return [(o.x ?? 0) + o.lean * (1 - v) ** 1.5 - (a.wind * 0.13 + sin(a.t * 1.8 + v * 3 + a.seed) * 0.016 + sin(a.t * 5 - v * 7 + a.seed) * 0.022 * min(1.4, abs(a.wind))) * w, o.top - H * v, sin(a.t * 1.2 + a.seed) * 0.014 * w];
  };
  const n = o.rows ?? 9;
  g.tube(line(n, mid), line(n, (v) => [...prof(o.stops, v), 0] as unknown as P3).map((r) => [r[0], r[1]] as [number, number]), { seg: 22, fold: 0.11, folds: 8, ...s }, false);
  return {
    mid,
    on: (v, q, off = 0.012) => {
      const c = mid(v);
      const r = prof(o.stops, v);
      return [c[0] + cos(q) * (r[0] + off), c[1], c[2] + sin(q) * (r[1] + off)];
    },
  };
}
/** Buttons, seams and trimmings that lie down the front of a coat: from v0 to v1, at q round. */
const seam = (g: Fig, d: Drape, v0: number, v1: number, q: number, w: number, s: Skin): void => g.tube(line(6, (v) => d.on(lerp(v0, v1, v), q, 0.006)), [w], { seg: 4, ...s }, false);
/** A hand with its fingers: how far open, and which way it reaches. */
function hand(g: Fig, p: P3, to: P3, open: number, c: RGB, r = 0.04, glow = 0): void {
  const L = Math.hypot(to[0], to[1], to[2]) || 1;
  const d: P3 = [to[0] / L, to[1] / L, to[2] / L];
  g.ball(p, [r, r * 1.05, r * 0.8], { c, mat: MAT.skin, seg: 7, glow });
  for (let i = 0; i < 4; i++) {
    const q = (i - 1.5) * (0.16 + 0.3 * open);
    // The fingers spread in the plane of the way it reaches and up.
    const e: P3 = [d[0] * cos(q) - d[1] * sin(q), d[1] * cos(q) + d[0] * sin(q), d[2] + 0.12 * (i - 1.5) * open];
    g.tube([add(p, e, r * 0.6), add(p, e, r * (1.5 + 0.5 * open)), add(p, e, r * (1.7 + 1.1 * open))], [r * 0.34, r * 0.3, r * 0.16], { c, mat: MAT.skin, seg: 5, glow });
  }
}
/** Two eyes, a nose and a mouth on a head at h, r across, facing along f; mouth is how far open. */
function features(g: Fig, h: P3, r: number, o: { skin: RGB; eye?: RGB; glow?: number; mouth?: number; brow?: number }): void {
  for (const s of [-1, 1]) {
    g.ball(add(h, [r * 0.82, r * 0.16, s * r * 0.4]), [0.012, 0.014, 0.017], { c: o.eye ?? mul(C.ink, 0.6), mat: MAT.wax, seg: 5, rim: 0, glow: o.glow ?? 0 });
    if (o.brow !== undefined) g.strip([add(h, [r * 0.93, r * (0.34 - 0.14 * o.brow), s * r * 0.14]), add(h, [r * 0.8, r * (0.36 + 0.08 * o.brow), s * r * 0.66])], 0.02, [0.2, 1, 0], { c: mul(o.skin, 0.3), mat: MAT.hair, rim: 0 });
  }
  g.ball(add(h, [r * 1.0, -r * 0.1, 0]), [r * 0.24, r * 0.26, r * 0.17], { c: mul(o.skin, 0.95), mat: MAT.skin, seg: 6 });
  const m = o.mouth ?? 0.1;
  g.ball(add(h, [r * 0.8, -r * (0.55 + 0.12 * m), 0]), [r * 0.2, r * (0.05 + 0.32 * m), r * (0.32 - 0.06 * m)], { c: mul(C.plum, 0.18), mat: MAT.skin, seg: 7, rim: 0 });
}
const boots = (g: Fig, ff: number, bf: number, y0: number, w: number, leg: Skin, boot: Skin, up = 0): void => {
  for (const s of [-1, 1]) {
    const x = s > 0 ? ff : bf;
    const u = s > 0 ? up : 0;
    g.tube([[x * 0.6, y0, s * w], [x * 0.9, y0 * 0.6 + u, s * w], [x, 0.16 + u, s * w]], [0.085, 0.07, 0.06], { seg: 8, ...leg });
    g.tube([[x, 0.26 + u, s * w], [x, 0.1 + u, s * w], [x + 0.01, 0.02 + u, s * w]], [0.076, 0.068, 0.072], { seg: 8, ...boot });
    g.ball([x + 0.08, 0.045 + u, s * w], [0.13, 0.05, 0.062], { seg: 7, ...boot });
  }
};

/** Letters as strokes, on a square one high and as wide as said; for whatever is made of them. */
const o8 = (x: number, y: number, rx: number, ry: number, a0 = 0, a1 = TAU, n = 12): number[][] => Array.from({ length: n + 1 }, (_, i) => [x + cos(a0 + ((a1 - a0) * i) / n) * rx, y + sin(a0 + ((a1 - a0) * i) / n) * ry]);
const STROKES: Record<string, number[][][]> = {
  A: [[[-0.32, 0], [0, 1], [0.32, 0]], [[-0.2, 0.36], [0.2, 0.36]]],
  E: [[[0.26, 1], [-0.24, 1], [-0.24, 0], [0.28, 0]], [[-0.24, 0.52], [0.18, 0.52]]],
  F: [[[0.28, 1], [-0.22, 1], [-0.22, 0]], [[-0.22, 0.54], [0.18, 0.54]]],
  G: [[...o8(0, 0.5, 0.34, 0.5, 0.75, TAU - 0.35), [0.32, 0.46], [0.06, 0.46]]],
  I: [[[0, 1], [0, 0]], [[-0.15, 1], [0.15, 1]], [[-0.15, 0], [0.15, 0]]],
  N: [[[-0.27, 0], [-0.27, 1], [0.27, 0], [0.27, 1]]],
  O: [o8(0, 0.5, 0.34, 0.5)],
  R: [[[-0.26, 0], [-0.26, 1], ...o8(-0.02, 0.74, 0.28, 0.26, 1.5, -1.5, 8), [-0.26, 0.48]], [[-0.02, 0.48], [0.3, 0]]],
  S: [[...o8(0, 0.75, 0.26, 0.25, 0.4, 4.4, 8), ...o8(0, 0.26, 0.27, 0.26, 1.5, -2.7, 8)]],
  X: [[[-0.3, 0], [0.3, 1]], [[-0.3, 1], [0.3, 0]]],
  Y: [[[-0.3, 1], [0, 0.5], [0.3, 1]], [[0, 0.5], [0, 0]]],
};
function glyph(g: Fig, ch: string, at: (x: number, y: number) => P3, w: number, s: Skin): void {
  for (const k of STROKES[ch] ?? []) g.tube(k.map((p) => at(p[0], p[1])), [w], { seg: 5, ...s });
}

// ---------------------------------------------------------------- the Deaf

/** One of the Bellwold's own, with wax run into both ears and down the collar. It goes for whatever spoke last. */
const thedeaf: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.5 - 0.1 * m.hit);
  const lean = 0.05 - 0.07 * m.up + 0.22 * m.hit - 0.07 * m.cast + 0.01 * sin(t * 0.9);
  const wool = (u: number, v: number): RGB => {
    const lit = u > 0.55 && u < 0.72 ? 0.35 : 0;
    return mul(mixc(mixc(C.rose, C.plum, 0.25 + 0.3 * v), C.bone, lit), 0.72 + 0.09 * sin(v * 70) + 0.05 * sin(u * 50));
  };
  boots(g, 0.14 + 0.26 * m.hit - 0.1 * m.up, -0.13 - 0.12 * m.hit, 0.6, 0.1, { c: mul(C.plum, 0.6), mat: MAT.cloth }, { c: mul(C.brass, 0.45), mat: MAT.wood });
  const d = drape(g, a, { top: 1.46, hem: 0.28, lean, stops: [[0, 0.1, 0.12], [0.1, 0.15, 0.22], [0.42, 0.15, 0.185], [1, 0.27, 0.29]] }, { c: wool, mat: MAT.coat, seg: 20 });
  // The coat hangs open on its pale lining, with a row of big horn buttons nobody has done up.
  for (const s of [-1, 1]) sheet(g, (u, v) => add(d.on(lerp(0.08, 0.99, v), s * lerp(0.12, 0.6, u) + 0.12, 0.016), [0.03 * (1 - u), 0, 0.012 * s * sin(v * 6 + t * 1.2)]), 3, 9, { c: (u, v) => mul(C.bone, (0.86 - 0.3 * v) * (u < 0.3 ? 1.05 : 0.8)), mat: MAT.cloth, rim: 0.7 });
  for (let i = 0; i < 4; i++) g.ball(d.on(0.2 + i * 0.15, 0.85, 0.02), 0.021, { c: C.bone, mat: MAT.stone, seg: 5 });
  g.tube(line(10, (v) => { const q = v * TAU; return add(d.mid(0.02), [cos(q) * 0.125, 0.05 + 0.02 * cos(q), sin(q) * 0.15]); }), [0.05], { c: mul(C.plum, 0.85), mat: MAT.coat, seg: 6 }, false);
  // The head comes round to whoever said something, the wax first.
  const ask = m.up;
  const nk = d.mid(0);
  const hd = add(nk, [0.03 + 0.09 * ask + 0.05 * m.hit - 0.05 * m.cast, 0.2 + 0.02 * m.cast - 0.02 * cov, 0.03 * sin(t * 0.7) * (1 - ask) + 0.05 * ask]);
  g.tube([add(nk, [0, -0.02, 0]), add(hd, [-0.02, -0.08, 0])], [0.065, 0.06], { c: mul(C.bone, 0.72), mat: MAT.skin, seg: 8 });
  const skin = mixc(C.bone, C.rose, 0.22);
  g.ball(hd, [0.112, 0.142, 0.106], { c: (_u, v) => mul(skin, lerp(0.95, 0.76, v)), mat: MAT.skin, seg: 10 });
  features(g, hd, 0.112, { skin, brow: 0.7 + 0.5 * m.hit, mouth: 0.12 + 0.9 * m.cast + 0.3 * m.hit });
  g.ball(add(hd, [-0.025, 0.035, 0]), [0.118, 0.13, 0.112], { c: mul(mixc(C.plum, C.brass, 0.3), 0.5), mat: MAT.hair, seg: 9 }, (n) => n[1] > 0.18 - 0.5 * max(0, -n[0]));
  for (const s of [-1, 1]) {
    const e = add(hd, [-0.01, -0.005, s * 0.104]);
    // A great cold lump of it, and what ran.
    g.ball(e, [0.066, 0.078, 0.05], { c: mul(C.paper, 0.98), mat: MAT.wax, seg: 7, glow: 0.1, rim: 1.3 });
    g.ball(add(e, [0.02, 0.05, 0.004 * s]), [0.036, 0.034, 0.034], { c: C.paper, mat: MAT.wax, seg: 5, glow: 0.08 });
    for (let i = 0; i < 4; i++) {
      const L = 0.1 + 0.11 * rnd(i, 3 + s);
      const x = (i - 1.5) * 0.028;
      g.tube([add(e, [x, -0.04, s * 0.02]), add(e, [x * 1.1, -0.05 - L * 0.6, s * 0.022]), add(e, [x * 1.15, -0.05 - L, s * 0.02])], [0.017, 0.012, 0.017], { c: mul(C.paper, 0.92), mat: MAT.wax, seg: 5, glow: 0.06 });
    }
  }
  // Fists. One comes over the top; at a shout they go down and back; on guard it holds its own ears, from habit.
  const slv: Skin = { c: (u, v) => wool(u, v * 0.6 + 0.2), mat: MAT.coat };
  const near: P3 = [lerp(0.2, 0.13, cov) - 0.36 * ask + 0.58 * m.hit - 0.32 * m.cast, lerp(0.83, 1.62, cov) + 0.98 * ask + 0.24 * m.hit - 0.03 * m.cast, lerp(0.3, 0.2, cov) - 0.08 * m.hit + 0.08 * m.cast];
  const far: P3 = [lerp(0.13, 0.13, cov) + 0.3 * ask - 0.24 * m.hit - 0.3 * m.cast, lerp(0.8, 1.62, cov) + 0.44 * ask - 0.02 * m.hit, lerp(-0.29, -0.2, cov)];
  for (const [s, h] of [[1, near], [-1, far]] as Array<[number, P3]>) {
    g.arm(add(d.mid(0.1), [0, -0.01, s * 0.2]), h, slv, { r: 0.075, cuff: 0.03, skin: mul(skin, 0.95), palm: 0.066 });
    if (cov > 0.6) hand(g, h, [0, 1, 0], 0.6, skin, 0.045);
  }
  if (m.cast > 0.03) rings(g, add(hd, [0.34, -0.07, 0]), 0.05, 0.5, t * 1.4, m.cast * 0.45, C.bone, 3);
};

// ---------------------------------------------------------------- the Belfry-bat

const belfrybat: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  // It hangs still before the hour: the wings come round it like a coat, and then all of it opens.
  const shut = clamp(m.up * 0.92 + cov);
  g.turn(0.86 - 0.35 * m.hit);
  const beat = wind(5, 9.5 * (1 - 0.95 * shut) * (1 - 0.6 * m.cast) + 0.8, a);
  const flap = sin(beat) * (1 - shut) * (1 - 0.75 * m.cast);
  const O: P3 = [0.32 * m.hit - 0.06 * m.up, 0.5 - 0.04 * flap + 0.03 * sin(t * 1.3) - 0.12 * m.hit + 0.06 * m.up, 0];
  const T = tipped(O, -0.12 - 0.75 * m.hit + 0.2 * m.cast);
  const fur = (u: number, v: number): RGB => mul(mixc(mixc(C.plum, C.rose, 0.25), C.bone, v < 0.3 ? 0.2 : 0.08), 1.0 + 0.12 * sin(u * 40 + v * 30));
  g.tube([T(0.02, 0.13), T(0.03, 0.07), T(0.015, -0.05), T(-0.01, -0.17), T(-0.03, -0.23)], [0.05, 0.098, 0.105, 0.066, 0.015], { c: fur, mat: MAT.hair, seg: 11, rim: 1.3 });
  g.ball(T(0.075, 0.01), [0.055, 0.085, 0.07], { c: mul(C.bone, 0.62), mat: MAT.hair, seg: 7 });
  const h = T(0.055, 0.19);
  g.ball(h, [0.083, 0.078, 0.08], { c: (u, v) => mul(fur(u, v), 1.05), mat: MAT.hair, seg: 10, rim: 1.2 });
  g.ball(add(h, [0.075, -0.018, 0]), [0.034, 0.03, 0.038], { c: mul(C.rose, 0.8), mat: MAT.skin, seg: 6 });
  const cry = 0.012 + 0.05 * m.cast + 0.03 * m.hit;
  g.ball(add(h, [0.072, -0.052 - cry * 0.4, 0]), [0.024, cry, 0.03], { c: mul(C.rose, 0.35), mat: MAT.skin, seg: 6, rim: 0 });
  for (const s of [-1, 1]) {
    // Ears nearly as long as it is, and never still.
    const tw = 0.03 * sin(t * 6 + s) * max(0, sin(t * 0.8));
    g.tube([add(h, [-0.005, 0.05, s * 0.045]), add(h, [0.02 + tw, 0.13, s * 0.085]), add(h, [0.0 + tw, 0.235, s * 0.1])], [[0.02, 0.034], [0.022, 0.044], [0.003, 0.004]], { c: (u, v) => mixc(mul(C.bone, 0.92), C.rose, u > 0.6 && u < 0.95 ? 0.45 : 0.08 * v), mat: MAT.skin, seg: 7 });
    g.ball(add(h, [0.064, 0.02, s * 0.04]), 0.0145, { c: mul(C.rose, 1.5), mat: MAT.wax, seg: 5, glow: 0.9, rim: 0 });
    g.tube([add(h, [0.086, -0.045, s * 0.017]), add(h, [0.09, -0.085, s * 0.015])], [0.007, 0.001], { c: C.paper, mat: MAT.stone, seg: 4 });
    g.tube([T(-0.03, -0.2, s * 0.03), T(0.0, -0.275, s * 0.035), T(0.03, -0.27, s * 0.035)], [0.012, 0.009, 0.003], { c: C.bone, mat: MAT.stone, seg: 4 });
    // A wing: an arm, a wrist, and four fingers with the skin let down between them.
    const lift = 0.2 + 0.55 * flap + 0.3 * m.cast + 0.35 * m.hit;
    const sh = T(0.0, 0.08, s * 0.07);
    const open = (r: number, up: number, fwd: number): P3 => add(sh, [fwd, sin(up) * r, s * cos(up) * r]);
    const wrap = (i: number): P3 => T(0.1 - 0.03 * i, 0.16 - 0.12 * i, s * (0.135 - 0.02 * i));
    const el = mix3(open(0.17, lift + 0.35, -0.03), T(-0.02, 0.03, s * 0.15), shut);
    const wr = mix3(open(0.35, lift + 0.32 - 0.12 * flap, 0.05), T(0.1, 0.17, s * 0.13), shut);
    const tips = [0, 1, 2, 3].map((i) => mix3(open([0.68, 0.61, 0.46, 0.27][i], lift + [0.08, -0.32, -0.75, -1.25][i] - 0.22 * flap, [0.03, -0.05, -0.1, -0.12][i]), wrap(i), shut));
    const root = T(-0.03, -0.14, s * 0.05);
    const bone: Skin = { c: C.bone, mat: MAT.stone, seg: 5, rim: 1 };
    g.tube([sh, el, wr], [0.021, 0.016, 0.016], bone);
    for (const p of tips) g.tube([wr, add(mix3(wr, p, 0.5), [0, 0.02, 0]), p], [0.011, 0.009, 0.003], bone);
    g.tube([wr, add(wr, [0.02, 0.05, 0])], [0.01, 0.002], bone);
    const edge = [...tips, root];
    for (let i = 0; i < 4; i++) {
      const p = edge[i];
      const q = edge[i + 1];
      const inn = i === 3 ? mix3(sh, el, 0.4) : wr;
      // Slack between the fingers: the hem of each panel is drawn in.
      sheet(g, (u, v) => { const e = mix3(p, q, u); const o = i === 3 ? mix3(wr, inn, u) : wr; const pt = mix3(o, e, v * (1 - 0.2 * bloom(u) * v)); return [pt[0] - 0.035 * bloom(v) * bloom(u), pt[1], pt[2]]; }, 4, 4, { c: (u, v) => mul(mixc(mixc(C.dust, C.lilac, 0.4), C.plum, 0.15 + 0.45 * v * bloom(u)), 1.05), mat: MAT.skin, glow: 0.05, rim: 0.9 });
    }
  }
  if (m.cast > 0.03) rings(g, add(h, [0.12, -0.03, 0]), 0.05, 0.62, t * 1.7, m.cast, C.rose, 4);
};

// ---------------------------------------------------------------- Weightglass

/** A slab of weight-glass on two short feet, with the hole in it that everything leans toward. */
const weightgolem: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(-0.5 + 0.12 * m.hit);
  const trudge = 0.022 * sin(t * 0.8);
  const x0 = 0.12 * m.hit - 0.05 * m.up;
  const T0 = tipped([x0, 0.17, 0], trudge + 0.12 * m.up - 0.42 * m.hit + 0.04 * m.cast);
  const HY = 0.93 + 0.02 * sin(t * 0.8);
  const D = 0.2;
  const hole = lerp(0.225, 0.07, cov) + 0.075 * m.up + 0.09 * m.build + 0.01 * sin(t * 1.4);
  // The slab's outline: broad at the foot, broken off at a slant on top.
  const W = (y: number): number => lerp(0.5, 0.36, y / 1.75);
  const rim = (q: number): [number, number] => {
    const c = cos(q);
    const s = sin(q);
    const ty = 1.72 + 0.1 * c;
    // Out from the hole to whichever edge is met first.
    const ky = s > 0 ? (ty - HY) / max(0.001, s) : (HY - 0.02) / max(0.001, -s);
    const kx = 0.44 / max(0.001, abs(c));
    const k = min(kx, ky);
    const y = clamp((HY + s * k) / 1.9) * 1.9;
    return [c < 0 ? max(c * k, -W(y)) : min(c * k, W(y)), y];
  };
  const glass = (x: number, y: number): RGB => {
    const band = sin((x * 1.1 + y) * 17 + 0.8 * sin(y * 5)) > 0.55 ? 1.2 : 0.86;
    return mul(x < -0.2 ? mixc(C.frost, C.paper, 0.2) : x > 0.24 ? mixc(C.plum, C.rose, 0.2) : mixc(C.lilac, C.frost, 0.12 + 0.2 * sin(y * 4)), 0.62 * band);
  };
  const N = 32;
  for (const z of [1, -1]) sheet(g, (u, v) => {
    const q = z * -u * TAU;
    const r = rim(q);
    const k = 0.08 + 0.92 * v;
    const x = lerp(cos(q) * hole, r[0], k);
    const y = lerp(HY + sin(q) * hole, r[1], k);
    // Ground a little hollow round the hole, and bevelled at the edge.
    return T0(x, y, z * (D - 0.07 * (1 - v) ** 3 - 0.05 * max(0, v - 0.8) * 5));
  }, N, 5, { c: (u, v) => { const q = z * -u * TAU; const r = rim(q); return glass(lerp(0, r[0], v), lerp(HY, r[1], v)); }, mat: MAT.glass, glow: 0.12, rim: 1.2 });
  sheet(g, (u, v) => { const r = rim(u * TAU); return T0(r[0], r[1], lerp(D - 0.05, -D + 0.05, v)); }, N, 2, { c: (u, v) => mul(mixc(C.lilac, C.frost, 0.5 + 0.5 * sin(u * 40 + v * 3)), 0.6), mat: MAT.glass, glow: 0.14, rim: 1.1 });
  sheet(g, (u, v) => T0(cos(-u * TAU) * hole * (1 - 0.15 * bloom(v)), HY + sin(-u * TAU) * hole * (1 - 0.15 * bloom(v)), lerp(D - 0.05, -D + 0.05, v)), 20, 3, { c: (_u, v) => mixc(mul(C.lilac, 0.7), mul(C.ink, 0.6), clamp(v * 2)), mat: MAT.glass, glow: 0.1, rim: 0 });
  // What is in the hole is not glass. It is only how heavy it is.
  g.ball(T0(0, HY, 0), hole * 0.72, { c: mul(C.ink, 0.12), mat: MAT.matte, seg: 12, rim: 2.2 });
  for (let i = 0; i < 2; i++) hoop(g, (q) => T0(cos(q) * hole * (1.04 + 0.1 * i), HY + sin(q) * hole * (1.04 + 0.1 * i), D - 0.045 + 0.02 * i), 24, 0.008 - 0.003 * i, { c: mul(C.frost, 1.1), mat: MAT.glass, glow: 0.55 + 0.7 * max(m.up, m.cast) });
  // Cracks run to it from every corner.
  for (let i = 0; i < 6; i++) {
    const q = i * 1.05 + 0.4;
    const r = rim(q);
    g.tube(line(4, (v) => T0(lerp(cos(q) * hole * 1.1, r[0], v) + 0.03 * sin(v * 9 + i) * bloom(v), lerp(HY + sin(q) * hole * 1.1, r[1], v) + 0.03 * cos(v * 11 + i) * bloom(v), D + 0.004 - 0.06 * max(0, v - 0.8) * 5)), [0.005, 0.0045, 0.004, 0.003, 0.002], { c: mul(C.paper, 1.0), mat: MAT.glass, seg: 4, glow: 0.45 }, false);
  }
  // Two feet of it, dragged one at a time.
  for (const s of [-1, 1]) {
    const go = max(0, sin(t * 0.8 + (s > 0 ? 0 : Math.PI))) ** 3 * 0.05;
    g.box([s * 0.27 + x0 * 0.6 + 0.12 * m.hit, 0.1 + go, 0], [0.17, 0.1, 0.24], { c: (u, v) => mul(mixc(C.plum, C.lilac, 0.4 + 0.3 * v + 0.1 * u), 0.62), mat: MAT.glass, glow: 0.1 }, [cos(trudge), sin(trudge) * s, 0]);
  }
  // Everything near it leans in: grit, letters, a straw or two, going round and never quite getting there.
  const pull = 0.35 + 0.9 * m.up + 1.1 * m.build + 0.4 * m.hit;
  const spin = wind(5, 0.5 + 1.3 * m.up + 1.6 * m.cast, a);
  for (let i = 0; i < 18; i++) {
    const life = frac(spin * (0.3 + 0.18 * rnd(i, 1)) + rnd(i, 2));
    const R = lerp(0.95 + 0.25 * rnd(i, 3), hole * 0.8, life ** 1.4);
    const q = rnd(i, 4) * TAU + life * 2.6;
    const e = bloom(life) * min(1.2, pull);
    fleck(g, T0(cos(q) * R, HY + sin(q) * R * 0.85, D + 0.12 + 0.1 * rnd(i, 5)), 0.03 * e, 0.075 * e, mixc(C.frost, C.paper, rnd(i, 6)), i % 3 ? MAT.glass : MAT.script, 0.8 * e, q + 1.57);
  }
  g.light(T0(0, HY, 0.6), 1.7, mul(mixc(C.lilac, C.frost, 0.4), 0.6 + 0.7 * max(m.up, m.cast)));
};

// ---------------------------------------------------------------- the Heron-thing

/** Too tall, in a fisherman's coat, with its hands never out of its pockets. */
const heronthing: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.36 - 0.12 * m.hit);
  const still = clamp(m.build);
  const lean = 0.04 - 0.08 * m.up + 0.2 * m.hit;
  const lift = (0.24 * max(0, sin(wind(5, 0.6 * (1 - still), a))) ** 6) * (1 - still) + 0.36 * still;
  // Wading legs, with the knee on backwards.
  for (const s of [-1, 1]) {
    const u = s > 0 ? lift * (1 - m.hit) : 0;
    const x = s > 0 ? 0.09 + 0.24 * m.hit - 0.05 * u : -0.03;
    const hip: P3 = [0, 0.72, s * 0.08];
    const an: P3 = [x + 0.04 * (u ? 1 : 0), 0.05 + u, s * 0.085];
    const kn = joint(hip, an, 0.37, 0.38, [-1, 0.1, 0]);
    const leg: Skin = { c: (_x, v) => mul(mixc(C.gold, C.dust, 0.5 + 0.2 * sin(v * 60)), 0.75), mat: MAT.skin, seg: 7 };
    g.tube([hip, mix3(hip, kn, 0.8), kn, mix3(kn, an, 0.2), an], [0.04, 0.026, 0.037, 0.023, 0.022], leg);
    for (const q of [-0.5, 0, 0.5, Math.PI]) g.tube([an, add(an, [cos(q) * 0.09, -0.03 - 0.03 * (u > 0.05 ? 1 : 0), sin(q) * 0.09]), add(an, [cos(q) * (q > 3 ? 0.1 : 0.19), -0.045 - 0.06 * (u > 0.05 ? 1 : 0), sin(q) * 0.17])], [0.02, 0.014, 0.003], leg);
  }
  const oil = (u: number, v: number): RGB => mul(mixc(mixc(C.slate, C.dust, 0.42), C.teal, 0.14 + 0.1 * sin(v * 8)), 0.86 + 0.07 * sin(v * 60) + (u > 0.6 && u < 0.8 ? 0.14 : 0));
  const d = drape(g, a, { top: 1.56, hem: 0.42, lean, stops: [[0, 0.08, 0.09], [0.09, 0.14, 0.2], [0.35, 0.165, 0.2], [1, 0.27, 0.285]], blow: 0.8 }, { c: oil, mat: MAT.coat, seg: 24, folds: 7 });
  seam(g, d, 0.06, 0.99, 0.3, 0.012, { c: mul(C.slate, 0.55), mat: MAT.cloth });
  for (let i = 0; i < 5; i++) g.ball(d.on(0.13 + i * 0.13, 0.52, 0.014), 0.022, { c: mul(C.gold, 1.05), mat: MAT.metal, seg: 6, glow: 0.12 });
  // The collar turned up, a scarf in it, and the cape of the coat over the shoulders.
  sheet(g, (u, v) => { const q = u * TAU; const r = lerp(0.1, 0.235, v); return add(d.mid(0), [cos(q) * r * 0.86, 0.02 - 0.23 * v + 0.014 * sin(q * 7), sin(q) * r * 1.1]); }, 20, 3, { c: (u, v) => mul(oil(u, v), 1.12), mat: MAT.coat, rim: 1.1 });
  hoop(g, (q) => add(d.mid(0), [cos(q) * 0.085, 0.045 + 0.015 * sin(q * 2), sin(q) * 0.095]), 12, 0.04, { c: mul(C.rose, 0.62), mat: MAT.cloth, seg: 6 });
  // Sleeves into pockets. Whatever is in them holds the coat shut on guard.
  for (const s of [-1, 1]) {
    const p = d.on(lerp(0.5, 0.36, cov), s * lerp(1.0, 0.45, cov), 0.01);
    const sh = add(d.mid(0.1), [0, -0.02, s * 0.19]);
    const el = joint(sh, p, 0.31, 0.3, [-1, 0, s * 0.6]);
    g.tube([sh, mix3(sh, el, 0.5), el, mix3(el, p, 0.55), p], [0.078, 0.074, 0.07, 0.07, 0.074], { c: oil, mat: MAT.coat, seg: 9, fold: 0.1, folds: 5 });
    g.box(add(p, [0.012, -0.015, s * 0.01]), [0.02, 0.016, 0.075], { c: mul(C.slate, 0.7), mat: MAT.coat });
  }
  // A creel on its back, with somebody's supper in it.
  const cr = add(d.mid(0.5), [-0.2, 0, 0.14]);
  g.tube([add(cr, [0, 0.12, 0]), cr, add(cr, [0, -0.13, 0])], [[0.09, 0.11], [0.11, 0.13], [0.08, 0.1]], { c: (u, v) => mul(C.brass, 0.6 + 0.22 * (sin(u * 60) * sin(v * 20) > 0 ? 1 : 0)), mat: MAT.wood, seg: 9 });
  g.strip([add(cr, [0.02, 0.1, 0.05]), add(d.mid(0.12), [0.0, 0.1, 0.17]), d.on(0.3, 0.4, 0.02)], 0.03, [0.6, 0.2, 0.8], { c: mul(C.brass, 0.55), mat: MAT.cloth });
  // The neck. It folds back on itself, and then it is straight.
  const n0 = add(d.mid(0), [0, 0.02, 0]);
  const sway = 0.02 * sin(t * 0.8) * (1 - still);
  const rest: P3[] = [add(n0, [0.12, 0.16, 0]), add(n0, [-0.13, 0.27, 0]), add(n0, [0.03 + sway, 0.45, 0])];
  const drawn: P3[] = [add(n0, [0.34, 0.04, 0]), add(n0, [-0.52, 0.12, 0]), add(n0, [-0.26, 0.36, 0])];
  const spear: P3[] = [add(n0, [0.16, 0.03, 0]), add(n0, [0.32, -0.02, 0]), add(n0, [0.5, -0.1, 0])];
  const tuck: P3[] = [add(n0, [0.16, 0.08, 0]), add(n0, [-0.2, 0.12, 0]), add(n0, [-0.02, 0.22, 0])];
  const pt = (i: number): P3 => mix3(mix3(mix3(rest[i], drawn[i], m.up), tuck[i], cov), spear[i], m.hit);
  const [p1, p2, hd] = [pt(0), pt(1), pt(2)];
  g.tube(line(12, (v) => bez(n0, p1, p2, hd, v)), [0.05, 0.045, 0.04, 0.037, 0.035, 0.034, 0.033, 0.033, 0.033, 0.034, 0.036, 0.04, 0.045], { c: (u, v) => (u > 0.35 && u < 0.6 && sin(v * 55) > 0.1 ? mul(C.slate, 0.7) : mul(mixc(C.dust, C.bone, 0.45), 0.98)), mat: MAT.hair, seg: 10, rim: 1.1 }, false);
  const nod = lerp(-0.12 + 0.05 * sin(t * 0.7), -0.2, m.hit) + 0.12 * m.up + 0.1 * still;
  const T = tipped(hd, nod);
  g.tube([T(-0.09, 0.005), T(-0.03, 0.02), T(0.05, 0.012), T(0.11, 0)], [0.012, 0.058, 0.05, 0.03], { c: (u, v) => (u > 0.3 && v > 0.35 && v < 0.6 ? mul(C.slate, 0.75) : mul(mixc(C.dust, C.bone, 0.55), 1.0)), mat: MAT.hair, seg: 10 });
  const gape = 0.02 + 0.05 * m.hit * (1 - clamp(m.hit)) + 0.012 * m.cast;
  g.tube([T(0.08, 0.012), T(0.26, 0.006 + gape * 0.5), T(0.5, -0.014 + gape)], [0.027, 0.017, 0.002], { c: (_u, v) => mixc(C.gold, C.brass, v), mat: MAT.stone, seg: 7, glow: 0.08 });
  g.tube([T(0.08, -0.01), T(0.25, -0.016 - gape * 0.5), T(0.47, -0.022 - gape)], [0.022, 0.013, 0.002], { c: (_u, v) => mul(mixc(C.gold, C.brass, v), 0.75), mat: MAT.stone, seg: 7 });
  for (const s of [-1, 1]) {
    g.ball(T(0.055, 0.022, s * 0.043), 0.0145, { c: mul(C.gold, 1.7), mat: MAT.wax, seg: 6, glow: 1.0, rim: 0 });
    g.ball(T(0.061, 0.022, s * 0.054), 0.006, { c: mul(C.ink, 0.4), mat: MAT.wax, seg: 4, rim: 0 });
    // The two long plumes, blown.
    g.strip(line(4, (v) => add(T(-0.06, 0.035, s * 0.02), [-0.3 * v - 0.06 * a.wind * v * v, -0.05 * v - 0.1 * v * v + 0.015 * sin(t * 2.4 + v * 4 + s), s * 0.03 * v])), [0.018, 0.02, 0.015, 0.01, 0.002], [0, 1, 0.3], { c: mul(C.slate, 0.9), mat: MAT.hair, rim: 0.6 });
  }
  for (let i = 0; i < 5; i++) g.strip(line(3, (v) => add(bez(n0, p1, p2, hd, 0.08), [0.05 + 0.02 * sin(i * 3), -0.2 * v, (i - 2) * 0.02 + 0.03 * v])), [0.02, 0.018, 0.012, 0.002], [0, 0, 1], { c: mul(C.bone, 0.85), mat: MAT.hair });
};

// ---------------------------------------------------------------- the Empty Boat

/** A ferry with nobody in it. The oar goes by itself, and the lamp lights when it wants its fare. */
const ferryghost: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.34 - 0.1 * m.hit + 0.03 * sin(t * 0.5) + 0.5 * cov);
  const roll = 0.03 * sin(t * 0.9);
  const O: P3 = [0.3 * m.hit - 0.14 * m.up, 0.3 + 0.035 * sin(t * 1.2) + 0.03 * m.up, 0];
  const T = tipped(O, 0.03 * sin(t * 0.8 + 1) + 0.16 * m.up - 0.1 * m.hit);
  // Ribs of a hull: x along it, how high its side, how wide.
  const L = 0.98;
  const top = (x: number): number => 0.3 + 0.2 * abs(x) ** 3 * (x > 0 ? 1.15 : 0.9);
  const beam = (x: number): number => 0.31 * (1 - abs(x) ** 2.6) + 0.018;
  const keelY = (x: number): number => 0.02 + 0.2 * abs(x) ** 4;
  const side = (s: number, x: number, v: number): P3 => {
    const k = sin(v * 1.57);
    const y = lerp(keelY(x), top(x), 1 - cos(v * 1.57));
    return T(x * L, y + roll * s * beam(x) * k, s * beam(x) * (0.18 + 0.82 * k));
  };
  const plank = (u: number, v: number): RGB => mul(mixc(mixc(C.slate, C.dust, 0.6 + 0.2 * sin(u * 31 + Math.floor(v * 5) * 2.3)), C.frost, 0.1), (frac(v * 5) < 0.18 ? 0.55 : 0.95));
  for (const s of [-1, 1]) {
    sheet(g, (u, v) => side(s, s > 0 ? lerp(1, -1, u) : lerp(-1, 1, u), 1 - v), 18, 6, { c: (u, v) => plank(u, 1 - v), mat: MAT.wood, glow: 0.05, rim: 1.2 });
    sheet(g, (u, v) => add(side(s, s > 0 ? lerp(-0.97, 0.97, u) : lerp(0.97, -0.97, u), 1 - v), [0, 0.012, -s * 0.03]), 12, 4, { c: (u, v) => mul(plank(u, 1 - v), 0.55), mat: MAT.wood, rim: 0 });
    g.tube(line(16, (v) => add(side(s, lerp(-1, 1, v), 1), [0, 0.01, 0])), [0.021], { c: mixc(C.dust, C.frost, 0.35), mat: MAT.wood, seg: 6 }, false);
  }
  for (const x of [1, -1]) g.tube([side(1, x, 0), T(x * (L + 0.03), 0.3, 0), T(x * (L + 0.06), top(x) + 0.07, 0)], [0.02, 0.026, 0.02], { c: mul(C.dust, 0.95), mat: MAT.wood, seg: 7 });
  for (const x of [-0.42, 0.05, 0.5]) g.box(T(x * L, 0.24, 0), [0.055, 0.014, beam(x) * 0.92], { c: mul(C.dust, 0.85), mat: MAT.wood });
  // The ferryman's coat is still folded on the seat, and his cap on that.
  g.tube([T(0.03, 0.27, -0.1), T(0.05, 0.31, 0), T(0.03, 0.27, 0.12)], [[0.08, 0.05], [0.1, 0.055], [0.08, 0.05]], { c: (u) => mul(mixc(C.plum, C.slate, 0.4 + 0.2 * sin(u * 20)), 0.75), mat: MAT.cloth, seg: 9, fold: 0.1, folds: 5 });
  g.ball(T(0.05, 0.38, 0.02), [0.07, 0.04, 0.065], { c: mul(C.brass, 0.55), mat: MAT.cloth, seg: 7 });
  // The pole at the stern, and the line off it, left coiled.
  g.tube([T(-0.74, 0.12, 0.02), T(-0.8, 0.6, 0.02), T(-0.88, 1.02, 0.02)], [0.024, 0.021, 0.017], { c: (_u, v) => mul(C.brass, 0.85 + 0.2 * sin(v * 40)), mat: MAT.wood, seg: 7 });
  g.ball(T(-0.885, 1.04, 0.02), 0.032, { c: C.brass, mat: MAT.metal, seg: 6 });
  g.tube(line(8, (v) => add(mix3(T(-0.86, 0.93, 0.02), T(-0.3, 0.32, 0.24), v), [0, -0.16 * bloom(v) + 0.01 * sin(t * 1.6 + v * 5), 0])), [0.008], { c: mul(C.brass, 0.9), mat: MAT.cloth, seg: 4 }, false);
  // The oar. Nobody is rowing it.
  const st = wind(5, 1.5 + 2.5 * m.hit, a);
  const ask = m.cast;
  const lock = side(1, -0.12, 1);
  const bl: P3 = add(lock, [lerp(-0.3 + 0.24 * cos(st), 0.5, ask), lerp(-0.3 + 0.09 * sin(st), 0.16, ask) + 0.28 * cov, lerp(0.38, 0.32, ask)]);
  const hn = add(lock, [(lock[0] - bl[0]) * 0.55, (lock[1] - bl[1]) * 0.55, (lock[2] - bl[2]) * 0.55]);
  g.tube([hn, lock, mix3(lock, bl, 0.7)], [0.013], { c: mul(C.dust, 1.05), mat: MAT.wood, seg: 6 });
  g.tube([mix3(lock, bl, 0.66), mix3(lock, bl, 0.86), mix3(lock, bl, 1.16)], [[0.014, 0.014], [0.014, 0.05], [0.008, 0.042]], { c: C.dust, mat: MAT.wood, seg: 7 });
  // Held out flat, there are two coins on it already.
  if (ask > 0.1) for (let i = 0; i < 2; i++) g.ball(add(mix3(lock, bl, 0.95 + 0.12 * i), [0, 0.03, 0]), [0.028 * ask, 0.007, 0.028 * ask], { c: mul(C.gold, 1.2), mat: MAT.metal, seg: 7, glow: 0.5 * ask });
  // The lamp on its crook at the prow, unlit until it asks.
  const cr0 = T(0.9, top(0.92) - 0.02, 0);
  const cr2 = T(1.0, top(0.92) + 0.38, 0);
  g.tube([cr0, T(0.84, top(0.92) + 0.22, 0), T(0.9, top(0.92) + 0.4, 0), cr2], [0.017, 0.014, 0.012, 0.01], { c: C.brass, mat: MAT.metal, seg: 6 });
  const sw = pendulum(0, g, cr2, a, 0.24) + 0.1 * sin(t * 1.7);
  const down = (q: number, f = 0): P3 => [cr2[0] + sin(sw) * q + cos(sw) * f, cr2[1] - cos(sw) * q + sin(sw) * f, cr2[2]];
  const on = clamp(0.22 + 0.06 * sin(t * 2.3) + m.up + 0.95 * m.cast + 0.5 * m.hit - 0.15 * cov);
  g.rod([cr2, down(0.05)], 0.006, { c: C.dust, mat: MAT.metal });
  g.tube([down(0.04), down(0.11)], [0.02, 0.078], { c: C.brass, mat: MAT.metal, seg: 8 });
  g.tube([down(0.29), down(0.325)], [0.072, 0.08], { c: C.brass, mat: MAT.metal, seg: 8 });
  for (let i = 0; i < 4; i++) g.rod([add(down(0.11), [cos(i * 1.57 + 0.6) * 0.068, 0, sin(i * 1.57 + 0.6) * 0.068]), add(down(0.29), [cos(i * 1.57 + 0.6) * 0.068, 0, sin(i * 1.57 + 0.6) * 0.068])], 0.006, { c: C.brass, mat: MAT.metal });
  g.ball(down(0.2), [0.045, 0.075, 0.045], { c: mixc(mul(C.slate, 0.9), mul(C.frost, 1.9), on), mat: MAT.wax, glow: 1.5 * on, seg: 7, rim: 0 });
  g.light(add(down(0.2), [0, 0, 0.12]), 2.0, mul(C.frost, 1.7 * on));
  // It is not in the water; the water is only remembered under it.
  for (let i = 0; i < 4; i++) {
    const x = lerp(-0.95, 0.95, i / 3);
    const w = 0.2 + 0.05 * sin(t * 1.3 + i * 2);
    g.strip(line(4, (v) => [O[0] + x + (v - 0.5) * w * 1.6, 0.12 + 0.02 * sin(v * 9 + t * 2 + i) - 0.03 * (i % 2), 0.2 + 0.05 * i]), [0.002, 0.016, 0.02, 0.016, 0.002], [0, 1, 0.4], { c: mul(C.frost, 0.9), mat: MAT.water, glow: 0.5, rim: 0 });
  }
  for (let i = 0; i < 6; i++) weed(g, a, side(1, lerp(-0.8, 0.8, i / 5), 0.35), 0.12 + 0.12 * rnd(i, 2), i, mul(C.teal, 0.6));
  if (m.cast > 0.04) rings(g, down(0.2), 0.08, 0.7, t * 0.8, m.cast * 0.8, C.frost, 2);
};

// ---------------------------------------------------------------- the Hedge-mimic

const WORD = ['A', 'G', 'A', 'I', 'N'];
/** A round of clipped hedge with somebody's last words caught in it. */
const hedgeecho: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.62);
  // It draws breath: the whole hedge swells, and the gap in it opens.
  const swell = 1 + 0.03 * sin(t * 1.5) + 0.13 * m.up - 0.05 * m.hit - 0.1 * cov;
  const O: P3 = [0.13 * m.hit - 0.07 * m.up, 0.5 + 0.02 * sin(t * 1.5), 0];
  const R = 0.46 * swell;
  const mouth = clamp(0.25 + 0.1 * sin(t * 2.1) * sin(t * 0.9) + 0.75 * m.up + 0.8 * m.cast + 0.6 * m.hit - 0.4 * cov);
  // Which way out of the middle the mouth is: ahead, and a little up.
  const at = (f: number, y: number, z: number, k = 1): P3 => add(O, [f * R * k, y * R * k * 0.96, z * R * k]);
  const inMouth = (n: P3): boolean => n[0] > 0.3 && ((n[1] - 0.12) / (0.16 + 0.26 * mouth)) ** 2 + (n[2] / 0.6) ** 2 < 1;
  const leaf = (u: number, v: number): RGB => mul(mixc(C.teal, C.sage, 0.35 + 0.35 * sin(u * 41 + v * 17) + 0.3 * (1 - v)), 0.72 + 0.16 * sin(u * 90) * sin(v * 60));
  g.ball(O, [R, R * 0.96, R], { c: leaf, mat: MAT.leaf, seg: 18, rim: 1 }, (n) => !inMouth(n), (n) => { const b = 1 + 0.055 * sin(n[0] * 9 + 1) * sin(n[1] * 11 + n[2] * 8) + 0.03 * sin(n[2] * 21 + n[1] * 15); return [n[0] * b, n[1] * b, n[2] * b]; });
  g.ball(add(O, [0.06, 0.03, 0]), [R * 0.78, R * 0.7, R * 0.76], { c: mul(mixc(C.plum, C.panel, 0.5), 0.35), mat: MAT.leaf, seg: 9, rim: 0 });
  // The gap has a lip of twigs and leaves, like any gap in a hedge.
  for (let i = 0; i < 26; i++) {
    const q = (i / 26) * TAU;
    const hy = 0.12 + sin(q) * (0.17 + 0.27 * mouth);
    const hz = cos(q) * 0.58;
    const hx = Math.sqrt(max(0.05, 1 - hy * hy - hz * hz));
    const b = at(hx, hy, hz, 1.0);
    const L = 0.07 + 0.05 * rnd(i, 9);
    const w = 0.02 * sin(t * 2.4 + i);
    g.strip([b, add(b, [0.03, -sin(q) * L * 0.5 + w * 0.5, -cos(q) * L * 0.6]), add(b, [0.02 + w, -sin(q) * L, -cos(q) * L * 1.1])], [0.09, 0.08, 0.004], [0.1, cos(q), -sin(q)], { c: mul(mixc(C.sage, C.teal, rnd(i, 8)), 0.85), mat: MAT.leaf, rim: 0.4 });
  }
  // Sprays that the shears have missed.
  for (let i = 0; i < 26; i++) {
    const q = rnd(i, 1) * TAU;
    const y = lerp(-0.75, 0.96, rnd(i, 2));
    const r = Math.sqrt(max(0, 1 - y * y));
    const n: P3 = [cos(q) * r, y, sin(q) * r];
    if (inMouth(n) || n[2] < -0.45) continue;
    const w = 0.025 * sin(t * 2.2 + i) - a.wind * 0.05;
    const b = at(n[0], n[1], n[2], 0.97);
    const L = 0.08 + 0.07 * rnd(i, 3);
    g.strip([b, add(b, [n[0] * L * 0.6 + w * 0.4, n[1] * L * 0.6 + 0.02, n[2] * L * 0.6]), add(b, [n[0] * L + w, n[1] * L + 0.02, n[2] * L])], [0.02, 0.06, 0.003], [n[2] + 0.2, 0.5, -n[0] + 0.3], { c: mul(mixc(C.sage, C.teal, rnd(i, 4) * 0.7), 1.0), mat: MAT.leaf, rim: 0.5 });
  }
  for (let i = 0; i < 9; i++) {
    const q = 0.35 + rnd(i, 5) * 2.3;
    const y = lerp(-0.5, 0.75, rnd(i, 6));
    const r = Math.sqrt(1 - y * y);
    if (!inMouth([cos(q) * r, y, sin(q) * r])) g.ball(at(cos(q) * r, y, sin(q) * r, 1.02), 0.02, { c: mul(C.rose, 1.0), mat: MAT.wax, seg: 5, glow: 0.12 });
  }
  // A wren's nest near the top, and the trunk it stands on, which it is only now learning to use.
  const ns = at(-0.35, 0.86, 0.32);
  g.tube([add(ns, [0, -0.03, 0]), add(ns, [0, 0.03, 0])], [0.05, 0.085], { c: mul(C.brass, 0.75), mat: MAT.hair, seg: 9 });
  for (let i = 0; i < 2; i++) g.ball(add(ns, [0.028 * (i ? 1 : -1), 0.045, 0.01]), [0.02, 0.026, 0.02], { c: C.frost, mat: MAT.stone, seg: 5 });
  const step = wind(5, 1.4 + 2 * m.up, a);
  for (let i = 0; i < 5; i++) {
    const q = (i / 5) * TAU + 0.4;
    const f = 0.03 * max(0, sin(step + i * 2.1));
    g.tube([add(O, [cos(q) * 0.12, -R * 0.7, sin(q) * 0.12]), [O[0] * 0.6 + cos(q) * 0.2, 0.09 + f, sin(q) * 0.18], [O[0] * 0.4 + cos(q) * 0.32, 0.01 + f, sin(q) * 0.28]], [0.045, 0.03, 0.008], { c: mul(C.brass, 0.55), mat: MAT.wood, seg: 6 });
  }
  // The voice. It is somebody else's, and it has only the one word of it left.
  const say = (i: number, k: number, sz: number, off: P3): void => {
    if (k < 0.04) return;
    glyph(g, WORD[i], (x, y) => add(off, [0.02 * x * sz, (y - 0.5) * sz, -x * sz * 0.95]), 0.018 * sz * 5 * (0.5 + 0.5 * k), { c: mul(mixc(C.lilac, C.paper, 0.35), 1.3 * k), mat: MAT.wax, glow: 1.0 * k, rim: 0 });
  };
  for (let i = 0; i < 5; i++) say(i, 0.4 + 0.3 * sin(t * 2.6 - i * 0.8) + 0.4 * mouth, 0.12 + 0.05 * mouth, at(0.86, 0.12 + 0.05 * sin(t * 1.9 - i), (2 - i) * 0.2));
  const out = max(m.cast, m.hit * 0.9);
  if (out > 0.05) for (let i = 0; i < 10; i++) {
    const life = frac(t * 0.75 + i / 10);
    say(i % 5, bloom(life) * out, 0.13 + 0.12 * life, at(0.95 + 1.5 * life, 0.14 + 0.35 * sin(life * 3 + i) * life + 0.2 * life, 0.35 * cos(i * 2.4) * (0.3 + life)));
  }
  g.light(at(1.15, 0.15, 0.25), 1.4, mul(C.lilac, 0.35 + 0.95 * mouth));
};

// ---------------------------------------------------------------- the Toll-bandit

/** Only a man. A cudgel, a kerchief with eyes cut in it, and a string of other people's names. */
const tollbandit: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.48 - 0.12 * m.hit);
  const lean = 0.07 - 0.05 * m.up + 0.24 * m.hit + 0.26 * m.cast + 0.01 * sin(t * 1.1);
  const low = 0.1 * m.cast + 0.05 * cov;
  boots(g, 0.2 + 0.24 * m.hit + 0.1 * m.cast, -0.2 - 0.1 * m.hit, 0.72 - low, 0.11, { c: mul(C.dust, 0.62), mat: MAT.cloth }, { c: mul(C.brass, 0.42), mat: MAT.wood });
  const hide = (u: number, v: number): RGB => mul(mixc(C.brass, C.plum, clamp(0.12 + (u > 0.02 && u < 0.36 ? 0.62 : 0) + 0.18 * v)), 0.68 + 0.08 * sin(v * 50 + u * 9));
  const d = drape(g, a, { top: 1.42 - low, hem: 0.5 - low * 0.4, lean, stops: [[0, 0.1, 0.12], [0.12, 0.16, 0.235], [0.5, 0.15, 0.18], [0.54, 0.16, 0.19], [1, 0.27, 0.3]] }, { c: hide, mat: MAT.coat, fold: 0.15, folds: 7 });
  seam(g, d, 0.1, 0.98, 0.15, 0.012, { c: mul(C.plum, 0.4), mat: MAT.cloth });
  // The belt, and the tags on it that he means to sell.
  g.tube(line(16, (v) => d.on(0.52, v * TAU, 0.012)), [0.026], { c: mul(C.ember, 0.36), mat: MAT.cloth, seg: 5 }, false);
  g.box(d.on(0.52, 0.2, 0.03), [0.012, 0.034, 0.036], { c: C.gold, mat: MAT.metal, glow: 0.1 });
  for (let i = 0; i < 6; i++) {
    const q = 0.5 + i * 0.3;
    const p = d.on(0.54, q, 0.03);
    const s = 0.14 * sin(t * 2.3 + i * 1.3) - 0.2 * a.wind + 0.3 * m.hit;
    const e: P3 = [p[0] - s * 0.12, p[1] - 0.09 - 0.02 * (i % 2), p[2] + 0.01];
    g.rod([p, e], 0.004, { c: C.bone, mat: MAT.cloth });
    g.strip([e, add(e, [-s * 0.06, -0.045, 0]), add(e, [-s * 0.1, -0.09, 0])], [0.03, 0.052, 0.046], [sin(q), 0, cos(q) * -1 + 0.3], { c: mul(C.gold, 0.95), mat: MAT.script, glow: 0.15 });
  }
  // Somebody's pack, over the shoulder.
  const bag = add(d.mid(0.24), [-0.22, 0.02, 0.05]);
  g.ball(bag, [0.17, 0.2, 0.19], { c: (u, v) => mul(mixc(C.sage, C.brass, 0.5), 0.55 + 0.1 * sin(u * 30 + v * 20)), mat: MAT.cloth, seg: 7 });
  g.tube([add(bag, [0.03, 0.17, 0]), add(bag, [0.05, 0.24, 0.02])], [0.05, 0.075], { c: mul(mixc(C.sage, C.brass, 0.5), 0.65), mat: MAT.cloth, seg: 8 });
  g.strip([add(bag, [0.06, 0.17, 0.09]), add(d.mid(0.05), [0.03, 0.05, 0.14]), d.on(0.26, 0.55, 0.02), d.on(0.5, -0.1, 0.02)], 0.042, [0.5, 0.4, 0.8], { c: mul(C.ember, 0.4), mat: MAT.cloth });
  // A flat cap, a mask, and a week's beard.
  const nk = d.mid(0);
  const size = 0.06 * sin(t * 1.6) * m.up;
  const hd = add(nk, [0.05 + 0.03 * m.hit + 0.05 * m.cast, 0.18 - 0.04 * m.cast - 0.02 * cov, 0.02 + size]);
  const skin = mixc(C.brass, C.bone, 0.55);
  g.tube([add(nk, [0, -0.02, 0]), add(hd, [-0.02, -0.07, 0])], [0.066, 0.06], { c: mul(skin, 0.8), mat: MAT.skin, seg: 8 });
  g.ball(hd, [0.108, 0.132, 0.1], { c: (_u, v) => (v > 0.62 ? mul(mixc(skin, C.plum, 0.55), 0.7) : mul(skin, 0.95)), mat: MAT.skin, seg: 9 });
  features(g, hd, 0.108, { skin, eye: mul(C.gold, 1.6), glow: 0.8, mouth: 0.05 + 0.4 * m.hit });
  g.ball(add(hd, [0.006, 0.024, 0]), [0.112, 0.045, 0.107], { c: mul(C.plum, 0.38), mat: MAT.cloth, seg: 10, rim: 0.6 }, (n) => !(n[0] > 0.6 && abs(abs(n[2]) - 0.4) < 0.18 && abs(n[1]) < 0.6));
  for (const s of [0, 1]) g.strip(line(3, (v) => add(hd, [-0.11 - 0.16 * v - 0.05 * a.wind * v, 0.02 - (0.03 + 0.07 * s) * v + 0.02 * sin(t * 3 - v * 3 + s), 0.02 + 0.03 * s])), [0.035, 0.034, 0.03, 0.006], [0, 1, 0.3], { c: mul(C.plum, 0.55), mat: MAT.cloth });
  g.ball(add(hd, [-0.015, 0.1, 0]), [0.142, 0.058, 0.135], { c: (u, v) => mul(mixc(C.brass, C.ember, 0.2), 0.75 + 0.1 * sin(u * 40) * sin(v * 30)), mat: MAT.coat, seg: 11 });
  g.ball(add(hd, [0.12, 0.072, 0]), [0.062, 0.014, 0.088], { c: mul(C.brass, 0.62), mat: MAT.coat, seg: 8 });
  g.tube(line(12, (v) => add(nk, [cos(v * TAU) * 0.115 + 0.01, 0.035 + 0.02 * cos(v * TAU + 0.5), sin(v * TAU) * 0.13])), [0.048], { c: mul(C.rose, 0.72), mat: MAT.cloth, seg: 6 }, false);
  g.strip(line(4, (v) => add(nk, [-0.1 - 0.2 * v * (0.6 + 0.5 * a.wind), 0.02 - 0.2 * v + 0.02 * sin(t * 2.6 - v * 4), 0.1 + 0.02 * v])), [0.06, 0.06, 0.055, 0.05, 0.045], [0.2, 0.3, 1], { c: mul(C.rose, 0.72), mat: MAT.cloth });
  // The cudgel in the near hand. The other one is for measuring, and then for going through your things.
  const slv: Skin = { c: (u, v) => hide(u, v * 0.7), mat: MAT.coat };
  const h1: P3 = [0.3 - 0.42 * m.up + 0.4 * m.hit - 0.4 * m.cast - 0.02 * cov, 0.92 + 0.72 * m.up + 0.02 * m.hit + 0.3 * cov - 0.1 * m.cast, 0.28 - 0.1 * cov];
  const h2: P3 = [0.28 + 0.3 * m.up - 0.3 * m.hit + 0.46 * m.cast + 0.02 * cov, 0.98 + 0.44 * m.up - 0.1 * m.hit - 0.22 * m.cast + 0.38 * cov + 0.04 * m.cast * sin(t * 11), -0.2 + 0.06 * m.up + 0.26 * m.cast + 0.02 * cov];
  g.arm(add(d.mid(0.1), [0, 0, -0.21]), h2, slv, { r: 0.072, cuff: 0.024, skin: mul(skin, 0.95), palm: 0.05 });
  if (m.up + m.cast > 0.15) hand(g, h2, [1, 0.25 * m.up - 0.2 * m.cast, 0], 0.7, mul(skin, 0.95), 0.045);
  g.arm(add(d.mid(0.1), [0, 0, 0.21]), h1, slv, { r: 0.072, cuff: 0.024, skin: mul(skin, 0.95), palm: 0.056 });
  const ang = 0.95 + 1.25 * m.up - 1.5 * m.hit + 0.6 * cov - 0.9 * m.cast + 0.04 * sin(t * 1.4);
  const T = tipped(h1, ang);
  g.tube([T(-0.13, 0), T(0.05, 0), T(0.3, 0.012), T(0.5, 0), T(0.58, 0)], [0.024, 0.026, 0.044, 0.062, 0.03], { c: (_u, v) => mul(mixc(C.brass, C.bone, 0.15 * v), 0.72 + 0.12 * sin(v * 30)), mat: MAT.wood, seg: 8 });
  for (let i = 0; i < 5; i++) { const q = i * 1.3; g.tube([T(0.38 + 0.035 * i, cos(q) * 0.05, sin(q) * 0.05), T(0.385 + 0.036 * i, cos(q) * 0.09, sin(q) * 0.09)], [0.014, 0.002], { c: C.dust, mat: MAT.metal, seg: 4 }); }
};

// ---------------------------------------------------------------- the Sunken

/** Down off the sea floor by an arm's length, coming slowly, with its hair and its sleeves still going up. */
const drowned: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.5);
  const up = 0.06 * sin(t * 0.7) - 0.08 * m.cast;
  const lean = 0.12 + 0.03 * sin(t * 0.55) - 0.12 * m.up + 0.2 * m.hit;
  const shroud = (u: number, v: number): RGB => mul(mixc(mixc(C.teal, C.slate, clamp(0.25 + 0.5 * v)), C.frost, 0.1 + 0.08 * sin(u * 25 + v * 9)), 0.82);
  const d = drape(g, a, { top: 1.46 + up, hem: 0.26 + up, lean, stops: [[0, 0.08, 0.1], [0.1, 0.13, 0.19], [0.42, 0.14, 0.165], [0.8, 0.22, 0.24], [1, 0.27, 0.3]], blow: 1.7 }, { c: shroud, mat: MAT.cloth, fold: 0.2, folds: 7 });
  // Bare feet, pointed down, that have forgotten the ground.
  for (const s of [-1, 1]) { const o = add(d.mid(0.98), [0.04 + 0.05 * s, 0.05, s * 0.08]); g.tube([o, add(o, [-0.02, -0.17, 0]), add(o, [0.05, -0.27 + 0.02 * sin(t + s), 0])], [0.045, 0.036, 0.012], { c: mul(mixc(C.bone, C.teal, 0.35), 0.8), mat: MAT.skin, seg: 7 }); }
  rags(g, a, 12, (q) => d.on(0.98, q, 0), 0.08, 0.26, 0.07, { c: mul(mixc(C.teal, C.slate, 0.5), 0.72), mat: MAT.cloth, rim: 0.5 }, 3);
  // What it went down with: a rope round it, and the piece of somebody's railing on the end.
  g.tube(line(20, (v) => { const q = v * TAU * 1.6 + 0.4; return d.on(0.34 + 0.12 * v, q, 0.018); }), [0.02], { c: (_u, v) => mul(C.brass, sin(v * 160) > 0 ? 0.9 : 0.55), mat: MAT.cloth, seg: 5 }, false);
  const kn = d.on(0.46, 0.4 + TAU * 1.6, 0.03);
  g.tube(line(6, (v) => add(kn, [0.02 + 0.05 * sin(t * 0.9 - v * 3) * v, -0.42 * v, 0.03 * v])), [0.016], { c: mul(C.brass, 0.8), mat: MAT.cloth, seg: 5 });
  // The face is only where a face goes, and what is left of the breath comes out of it.
  const nk = d.mid(0);
  const hd = add(nk, [0.05 + 0.04 * m.hit, 0.18 + 0.02 * m.up, 0.02 * sin(t * 0.5)]);
  g.tube([add(nk, [0, -0.02, 0]), add(hd, [-0.02, -0.08, 0])], [0.05, 0.05], { c: mul(mixc(C.bone, C.teal, 0.3), 0.75), mat: MAT.skin, seg: 8 });
  g.ball(hd, [0.1, 0.142, 0.095], { c: (_u, v) => mul(mixc(C.bone, C.frost, 0.3), lerp(1.0, 0.72, v)), mat: MAT.wax, seg: 13, glow: 0.12, rim: 1.4 });
  for (const s of [-1, 1]) g.ball(add(hd, [0.082, 0.025, s * 0.038]), [0.012, 0.022, 0.02], { c: mul(mixc(C.bone, C.slate, 0.6), 0.7), mat: MAT.wax, seg: 6, rim: 0 });
  g.ball(add(hd, [0.086, -0.06, 0]), [0.012, 0.008 + 0.022 * max(m.up, m.cast), 0.022], { c: mul(C.slate, 0.4), mat: MAT.wax, seg: 6, rim: 0 });
  // The hair goes up. Everything else about it goes down.
  for (let i = 0; i < 15; i++) {
    const q = lerp(0.7, TAU - 0.7, i / 14);
    const o = add(hd, [cos(q) * 0.085, 0.07 + 0.03 * rnd(i, 1), sin(q) * 0.085]);
    const L = 0.22 + 0.2 * rnd(i, 2);
    g.strip(line(8, (v) => add(o, [cos(q) * 0.13 * bloom(v * 0.7) + (0.03 + 0.1 * v) * sin(t * 1.0 + i * 0.5 - v * 5.5) * v - 0.16 * a.wind * v * v - 0.22 * m.hit * v, L * v * (1 - 0.25 * m.hit), sin(q) * 0.14 * bloom(v * 0.7) + 0.06 * cos(t * 0.8 + i * 0.6 - v * 4.5) * v])), [0.042, 0.05, 0.05, 0.046, 0.04, 0.034, 0.026, 0.016, 0.002], [sin(q) + 0.2, 0, -cos(q) + 0.4], { c: mul(mixc(C.teal, C.sage, rnd(i, 3) * 0.6), 0.85), mat: MAT.hair, rim: 0.7 });
  }
  // The arms come up as if they were being lifted, and go round.
  const skin = mul(mixc(C.bone, C.teal, 0.25), 0.92);
  for (const s of [-1, 1]) {
    const h: P3 = [0.42 + 0.05 * sin(t * 0.8 + s) - 0.1 * m.up + 0.26 * m.hit - 0.12 * m.cast - 0.2 * cov, 1.12 + up + 0.05 * sin(t * 0.7 + s * 1.3) + 0.2 * m.up + 0.12 * m.hit - 0.6 * m.cast + 0.24 * cov, s * (0.2 + 0.26 * m.up - 0.16 * m.hit + 0.1 * m.cast - 0.14 * cov)];
    const sh = add(d.mid(0.09), [0, 0, s * 0.17]);
    const el = joint(sh, h, 0.3, 0.3, [-0.4, -0.7, s * 0.5]);
    g.tube([sh, mix3(sh, el, 0.6), el, mix3(el, h, 0.6)], [0.06, 0.066, 0.075, 0.125], { c: (u, v) => mul(shroud(u, v * 0.7), 1.05), mat: MAT.cloth, seg: 11, fold: 0.18, folds: 5 });
    // (A wet sleeve, trailing under the wrist.)
    const w = mix3(el, h, 0.58);
    g.strip(line(4, (v) => add(w, [-0.16 * v, -0.1 - 0.22 * v + 0.03 * sin(t * 1.3 - v * 4 + s), 0.02 * s])), [0.16, 0.15, 0.11, 0.07, 0.004], [0.9, 0.1, 0.4 * s], { c: mul(mixc(C.teal, C.slate, 0.4), 0.75), mat: MAT.cloth, rim: 0.6 });
    g.tube([el, h], [0.032, 0.024], { c: skin, mat: MAT.skin, seg: 7 });
    hand(g, h, [1 - 0.9 * m.cast, 0.1 - 0.8 * m.cast + 0.5 * cov, -s * 0.4 * m.hit], 0.5 + 0.5 * m.up, skin, 0.04);
  }
  // Bubbles from where the mouth was: a few, and then all of them.
  const go = wind(5, 0.42 + 0.6 * m.up, a);
  const many = 0.45 + 0.75 * m.up + 0.3 * m.cast;
  for (let i = 0; i < 14; i++) {
    if (rnd(i, 6) > many) continue;
    const life = frac(go * (0.8 + 0.4 * rnd(i, 4)) + rnd(i, 5));
    g.ball(add(hd, [0.11 + 0.07 * sin(t * 2.4 + i * 1.9) * life + 0.05 * rnd(i, 7), -0.05 + 0.72 * life, 0.07 * cos(t * 2 + i * 2.3) * life]), (0.013 + 0.018 * rnd(i, 8)) * bloom(life) + 0.0008, { c: mul(C.frost, 1.0), mat: MAT.glass, glow: 0.55, seg: 5, rim: 1.4 });
  }
  if (m.cast > 0.04) rings(g, [0.55, 0.04, 0.1], 0.75, 0.08, t * 0.7, m.cast, C.teal, 3, 0.7);
};

// ---------------------------------------------------------------- the Letterkin

const KIN6 = ['A', 'O', 'X', 'F', 'A', 'R'];
/** Loose letters off the Ink Sea that have found they have legs, and go about together, nearly saying something. */
const letterkin: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.24);
  const run = wind(5, 5 + 7 * m.up + 9 * m.hit, a);
  const near = clamp(m.up + 0.8 * m.cast);
  for (let i = 0; i < 6; i++) {
    const c = 2.5 - i;
    const rose = i === 0;
    // Left alone they jostle; about to speak, they stand in a line, the right way up, and it is almost a word.
    const jx = 0.045 * sin(t * 1.1 + i * 2.3);
    const tilt = lerp(0.32 * sin(i * 2.4 + 0.6) + 0.1 * sin(t * 1.7 + i * 1.8), 0, near) - 0.5 * m.hit * (i < 2 ? 1 : 0.4) + 0.5 * cov * (i % 2 ? 1 : -1);
    const hop = 0.03 * abs(sin(run * 0.5 + i * 1.3)) * (1 - near) + (0.2 + 0.05 * sin(t * 3 - i * 0.7)) * m.cast + (i < 3 ? 0.17 * (3 - i) * 0.5 * bloom(clamp(m.hit) * 0.7) : 0);
    const x = c * lerp(0.275, 0.295, near) * (1 - 0.35 * cov) + jx * (1 - near) + m.hit * [0.42, 0.26, 0.14, 0.06, 0.02, 0][i] - 0.07 * m.up;
    const z = 0.09 * sin(i * 2.9 + 0.5) * (1 - near) + 0.02;
    const y = 0.2 + hop;
    const S = 0.4 + 0.04 * sin(i * 1.9);
    const T = tipped([x, y, z], tilt);
    const ink = rose ? mul(C.rose, 1.05) : mul(mixc(C.paper, C.bone, (i % 3) * 0.4), 0.98);
    glyph(g, KIN6[i], (gx, gy) => T(gx * S * 0.92, gy * S, 0), 0.027, { c: ink, mat: MAT.paper, seg: 6, glow: 0.14 + 0.4 * m.cast + 0.15 * near, rim: 1.1 });
    // Six small legs apiece, and feelers.
    for (let k = 0; k < 6; k++) {
      const s = k % 2 ? 1 : -1;
      const n = (k >> 1) - 1;
      const st = sin(run + n * 2.1 + (s > 0 ? 0 : 3.1) + i);
      const o = T(n * 0.075, 0.015, s * 0.015);
      const f: P3 = [x + n * 0.13 + 0.035 * st * (1 - near), max(0.008, hop * 0.9 - 0.02) + 0.025 * max(0, cos(run + n * 2.1 + (s > 0 ? 0 : 3.1) + i)) * (1 - near), z + s * 0.16];
      g.tube([o, [lerp(o[0], f[0], 0.6), y + 0.07, lerp(o[2], f[2], 0.65)], f], [0.015, 0.013, 0.004], { c: mul(rose ? C.rose : C.lilac, 0.95), mat: MAT.stone, seg: 4, rim: 0.7 });
    }
    for (const s of [-1, 1]) g.tube([T(0.02, S * 0.97, s * 0.02), T(0.08, S + 0.075, s * 0.035), T(0.14, S + 0.085 + 0.02 * sin(t * 5 + i + s), s * 0.055)], [0.008, 0.006, 0.002], { c: mul(rose ? C.rose : C.dust, 1.0), mat: MAT.stone, seg: 4 });
  }
  // They leave the wet of themselves behind.
  for (let i = 0; i < 9; i++) {
    const life = frac(t * 0.2 + rnd(i, 1));
    g.ball([lerp(-0.85, 0.75, rnd(i, 2)) - 0.2 * life, 0.012, 0.2 * (rnd(i, 3) - 0.3)], [0.035 * bloom(life) + 0.001, 0.006, 0.025 * bloom(life) + 0.001], { c: mul(C.slate, 0.9), mat: MAT.wax, seg: 5, rim: 1.2 });
  }
  if (m.cast > 0.04) for (let i = 0; i < 8; i++) {
    const life = frac(t * 0.6 + i / 8);
    const e = bloom(life) * m.cast;
    fleck(g, [lerp(0.5, 1.4, life), 0.42 + 0.25 * sin(i * 2.2) + 0.12 * life, 0.15 * cos(i * 3)], 0.06 * e, 0.09 * e, mixc(C.paper, C.rose, rnd(i, 5)), MAT.script, 1.0, 0.3 * sin(i));
  }
};

// ---------------------------------------------------------------- the Bell-shard

/** A third of a bell, going round slowly in the water, still sounding. */
const bellshard: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  const hum = (0.004 + 0.012 * m.up + 0.012 * m.cast) * sin(t * 61);
  // It turns as a thing does that nobody is holding, and shows its broken edge first when it means it.
  g.turn(0.25 + 0.55 * sin(t * 0.45 + a.seed) * (1 - clamp(m.up + m.hit)) - 0.35 * m.hit + 0.9 * cov);
  const O: P3 = [0.3 * m.hit - 0.1 * m.up + hum, 0.7 + 0.045 * sin(t * 1.0) - 0.05 * m.hit, 0];
  const T = tipped(O, 0.12 + 0.08 * sin(t * 0.8) + 0.5 * m.up - 1.25 * m.hit);
  // The bell's own side: how wide it is at each height, from the lip (0) to the crown (1).
  const R = (v: number): number => prof([[0, 0.45], [0.09, 0.385], [0.26, 0.315], [0.6, 0.27], [0.8, 0.24], [0.93, 0.165], [1, 0.05]], v)[0];
  const H = 0.74;
  // Whole at the shoulder. Below that a great piece of the near side is out of it, and you see in.
  const nick = (v: number, k: number): number => 0.3 * (rnd(Math.floor(v * 15), k) - 0.5);
  const gap = (v: number): number => 1.3 * ramp(0.64, 0.4, v) * 1.0 + 0.12 * ramp(0.68, 0.6, v);
  const at = (u: number, v: number, off: number): P3 => {
    const y = clamp(v);
    const w = gap(y);
    const q = 0.62 + w + u * (TAU - 2 * w) + (w > 0.05 ? nick(y, 1) * (1 - u) ** 12 + nick(y, 2) * u ** 12 : 0);
    const r = R(y) + off;
    return T(-sin(q) * r, (y - 0.5) * H, cos(q) * r);
  };
  const metal = (u: number, v: number): RGB => {
    const band = v < 0.08 || abs(v - 0.3) < 0.02 || abs(v - 0.74) < 0.025;
    const green = clamp(sin(u * 19 + v * 6) * sin(v * 13 + u * 5) * 1.6 - 0.5);
    return mul(mixc(mixc(C.brass, C.gold, band ? 0.8 : 0.25), C.teal, green * 0.6), band ? 1.3 : 0.95);
  };
  const lit = 0.1 + 0.05 * sin(t * 3) + 0.4 * m.up + 0.5 * m.cast;
  sheet(g, (u, v) => at(1 - u, 1 - v, 0.018), 26, 13, { c: (u, v) => metal(1 - u, 1 - v), mat: MAT.metal, glow: 0.06 + 0.25 * lit, rim: 1.3 });
  sheet(g, (u, v) => at(u, 1 - v, -0.018), 18, 9, { c: (_u, v) => mul(mixc(C.plum, C.brass, 0.25 + 0.3 * v), 0.62), mat: MAT.metal, glow: 0.05, rim: 0.4 });
  // The break is bright: this is what cuts.
  const edge = (f: (v: number) => [number, number], n: number, k: number): void => sheet(g, (u, v) => { const q = f(u); return at(q[0], q[1], lerp(0.022, -0.022, v)); }, n, 1, { c: mul(mixc(C.gold, C.paper, k), 1.2), mat: MAT.metal, glow: 0.35 + 0.6 * lit, rim: 0 });
  edge((v) => [0, 0.64 * (1 - v)], 11, 0.6);
  edge((v) => [1, 0.64 * v], 11, 0.6);
  edge((v) => [1 - v, 0], 18, 0.2);
  // The loops it hung by, and the clapper, which nobody thought to take out.
  for (const k of [-1, 1]) g.tube(line(6, (v) => T(0.075 * k * sin(v * Math.PI) * 1.1 + 0.01 * k, 0.49 * H + 0.02 + 0.12 * v, 0.02 * k)), [0.024, 0.022, 0.02, 0.02, 0.02, 0.022, 0.024], { c: mul(C.gold, 0.95), mat: MAT.metal, seg: 6 });
  const cl = 0.5 * sin(t * 1.9) * 0.5 + (0.5 * m.cast + 0.35 * m.up) * sin(t * 15);
  const hk = T(0, 0.4 * H);
  const cp = (y: number): P3 => [hk[0] + sin(cl) * y, hk[1] - cos(cl) * y, hk[2] + 0.02];
  g.tube([hk, cp(0.3), cp(0.58)], [0.014, 0.014, 0.02], { c: mul(C.dust, 1.0), mat: MAT.metal, seg: 6 });
  g.ball(cp(0.6), [0.05, 0.06, 0.05], { c: mul(C.frost, 0.75), mat: MAT.metal, seg: 7 });
  // Part of what was cast round it, still legible on the shoulder: A R E, out of something longer.
  ['E', 'R', 'A'].forEach((ch, i) => glyph(g, ch, (x, y) => { const q = -0.35 - (i - 1) * -0.62; const w = q - x * 0.42; const v = 0.52 + y * 0.18; const r = R(v) + 0.024; return T(sin(w) * r * -1, (v - 0.5) * H, cos(w) * r); }, 0.0105, { c: mul(C.gold, 1.3), mat: MAT.metal, seg: 4, glow: 0.3 + 0.9 * lit, rim: 0 }));
  for (let i = 0; i < 4; i++) weed(g, a, at(0.06 + 0.07 * i, 0.03, 0.02), 0.1 + 0.12 * rnd(i, 1), i, mul(C.teal, 0.75));
  for (let i = 0; i < 4; i++) barnacle(g, at(0.8 + 0.12 * rnd(i, 2), 0.12 + 0.18 * rnd(i, 3), 0.018), 0.02 + 0.01 * rnd(i, 4), [0.3, 0.2, 0.9]);
  // Chips of it go round with it.
  for (let i = 0; i < 5; i++) {
    const q = t * (0.5 + 0.15 * i) + i * 1.3;
    fleck(g, add(O, [cos(q) * 0.62, 0.12 * sin(q * 1.3 + i), sin(q) * 0.5 + 0.1]), 0.04, 0.075, mul(C.gold, 0.95), MAT.metal, 0.25, q * 1.7);
  }
  rings(g, add(O, [0, -0.02, 0.05]), 0.5, 0.8, t * 0.55, 0.32 + 0.6 * m.up, C.frost, 2, 0.8);
  if (m.cast > 0.04) rings(g, add(O, [0, -0.2, 0.05]), 0.4, 1.35, t * 0.9, m.cast, C.frost, 3, 0.8);
};

// ---------------------------------------------------------------- the Coral-sewn

/** A branch of coral from o the way d goes, forking n times; what it ends in is open or shut. */
function coral(g: Fig, o: P3, d: P3, L: number, w: number, n: number, seed: number, c: Tint, tip: RGB, open: number): void {
  const bend: P3 = [(rnd(seed, 1) - 0.5) * 0.5, 0.25, (rnd(seed, 2) - 0.5) * 0.5];
  const m = add(o, d, L * 0.55);
  const e = add(add(o, d, L), bend, L * 0.3);
  g.tube([o, m, e], [w, w * 0.86, w * 0.7], { c, mat: MAT.stone, seg: 4, glow: 0.08, rim: 1.1 });
  if (n < 1) {
    // A polyp: a cup, and a little crown when it is feeding.
    g.ball(e, [w * 1.25, w * 1.1, w * 1.25], { c: tip, mat: MAT.wax, seg: 4, glow: 0.3 + 0.4 * open });
    if (open > 0.15) for (let i = 0; i < 4; i++) {
      const q = (i / 4) * TAU + seed;
      g.strip([e, add(e, [cos(q) * w * 1.6 + d[0] * w, d[1] * w * 2 + 0.01, sin(q) * w * 1.6]), add(e, [cos(q) * w * 3.4 * open + d[0] * w, d[1] * w * 2 + w * 1.2, sin(q) * w * 3.4 * open])], [w * 0.9, w * 0.8, 0.001], [-sin(q), 0, cos(q)], { c: mul(tip, 1.25), mat: MAT.wax, glow: 0.6, rim: 0 });
    }
    return;
  }
  for (const s of [-1, 1]) {
    const q = s * (0.42 + 0.3 * rnd(seed, 3) + 0.25 * open);
    const x = d[0] * cos(q) - d[1] * sin(q);
    const y = d[1] * cos(q) + d[0] * sin(q);
    coral(g, s > 0 ? e : mix3(m, e, 0.6), [x, y, d[2] + s * 0.35], L * 0.68, w * 0.74, n - 1, seed * 1.7 + s + 3, c, tip, open);
  }
}
const reefgrafted: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.5 - 0.1 * m.hit);
  const up = 0.05 * sin(t * 0.8) + 0.05 * m.cast;
  const lean = 0.05 - 0.08 * m.up + 0.2 * m.hit;
  const open = clamp(0.18 + 0.1 * sin(t * 1.1) + 0.8 * m.up + 0.8 * m.cast + 0.2 * m.hit);
  const crust = (u: number, v: number): RGB => {
    const pit = sin(u * 60 + v * 8) * sin(v * 48 - u * 14);
    return mul(mixc(mixc(C.rose, C.plum, clamp(0.25 + (u > 0.1 && u < 0.62 ? 0.42 : 0) + 0.2 * v)), C.bone, pit > 0.55 ? 0.3 : 0), 0.84);
  };
  const d = drape(g, a, { top: 1.44 + up, hem: 0.2 + up, lean, stops: [[0, 0.08, 0.1], [0.1, 0.14, 0.2], [0.42, 0.145, 0.17], [0.85, 0.24, 0.26], [1, 0.25, 0.28]], blow: 0.6 }, { c: crust, mat: MAT.stone, seg: 22, fold: 0.13 });
  // The leather apron, and the shears still in it. That much of the gardener is left.
  sheet(g, (u, v) => d.on(lerp(0.2, 0.82, v), lerp(-0.75, 0.75, u) * (0.7 + 0.3 * v), 0.022), 6, 7, { c: (u, v) => mul(C.brass, 0.62 + 0.08 * sin(u * 20 + v * 9)), mat: MAT.cloth, rim: 0.7 });
  for (const s of [-1, 1]) g.strip([d.on(0.5, 0.5 + 0.08 * s, 0.03), d.on(0.62, 0.5 - 0.1 * s, 0.045)], 0.022, [0, 0.3, 1], { c: C.frost, mat: MAT.metal, rim: 0 });
  // Plates of it down the skirt, like brackets on a tree, and things living on them.
  for (let i = 0; i < 7; i++) {
    const q = lerp(-0.6, 2.6, rnd(i, 1));
    const v = 0.45 + 0.5 * rnd(i, 2);
    const p = d.on(v, q, 0.0);
    g.ball(p, [0.1 + 0.03 * rnd(i, 3), 0.022, 0.1], { c: (_u, k) => mixc(mul(C.rose, 0.95), C.gold, k < 0.4 ? 0.5 : 0.1), mat: MAT.stone, seg: 5, glow: 0.07 });
  }
  for (let i = 0; i < 7; i++) barnacle(g, d.on(0.25 + 0.65 * rnd(i, 5), 1.1 + 0.9 * rnd(i, 6), 0.004), 0.022, [0, 0.4, 0.9]);
  for (let i = 0; i < 6; i++) weed(g, a, d.on(0.97, (i / 6) * TAU, 0), 0.16 + 0.1 * rnd(i, 7), i, mul(C.teal, 0.7));
  // The head has gone to brain-coral; the face is a gap in it.
  const nk = d.mid(0);
  const hd = add(nk, [0.04 + 0.03 * m.hit, 0.18, 0.015 * sin(t * 0.7)]);
  g.tube([add(nk, [0, -0.02, 0]), add(hd, [0, -0.06, 0])], [0.06, 0.07], { c: crust, mat: MAT.stone, seg: 8 });
  g.ball(hd, [0.118, 0.145, 0.115], { c: (u, v) => mul(mixc(C.rose, C.plum, sin(u * 34 + 3 * sin(v * 19)) > 0 ? 0.1 : 0.75), 0.9), mat: MAT.stone, seg: 11, rim: 1.2 }, (n) => !(n[0] > 0.72 && abs(n[2]) < 0.52));
  g.ball(add(hd, [0.02, 0, 0]), [0.09, 0.11, 0.09], { c: mul(C.plum, 0.25), mat: MAT.skin, seg: 7, rim: 0 });
  for (const s of [-1, 1]) g.ball(add(hd, [0.094, 0.02, s * 0.034]), 0.0135, { c: mul(C.gold, 1.7), mat: MAT.wax, seg: 5, glow: 1.1, rim: 0 });
  const pink = (_u: number, v: number): RGB => mixc(mul(C.rose, 0.85), C.rose, v);
  coral(g, add(hd, [-0.04, 0.1, 0.02]), [-0.12, 0.97, 0.1], 0.18, 0.032, 1, 2, pink, C.gold, open * 0.8);
  // Its far arm holds a sea-fan. On guard that comes round in front.
  const slv: Skin = { c: (u, v) => crust(u, v * 0.6), mat: MAT.stone };
  const h2: P3 = [0.24 + 0.14 * cov - 0.2 * m.hit, 0.98 + up + 0.18 * m.cast + 0.14 * cov, -0.24 + 0.34 * cov];
  g.arm(add(d.mid(0.1), [0, 0, -0.18]), h2, slv, { r: 0.062, skin: mul(C.rose, 0.8) });
  const fan = (q: number, r: number): P3 => add(h2, [cos(q) * r + 0.03, sin(q) * r * 1.05, 0.05 * sin(q * 3) + 0.04 * sin(t * 1.3 + r * 6)]);
  sheet(g, (u, v) => fan(lerp(0.25, 2.75, u), lerp(0.03, 0.34 + 0.04 * sin(u * 15), v)), 10, 3, { c: (u, v) => mul(mixc(C.plum, C.rose, v), 0.95 + 0.2 * sin(u * 60)), mat: MAT.leaf, glow: 0.1, rim: 0.6 });
  for (let i = 0; i < 6; i++) { const q = lerp(0.35, 2.65, i / 5); g.tube([h2, fan(q, 0.2), fan(q + 0.05 * sin(i * 3), 0.36)], [0.014, 0.01, 0.004], { c: C.rose, mat: MAT.stone, seg: 4, glow: 0.1 }); }
  // The near arm is not an arm past the elbow. It opens like a hand.
  const h1: P3 = [0.26 - 0.3 * m.up + 0.42 * m.hit + 0.14 * m.cast - 0.02 * cov, 0.96 + up + 0.42 * m.up + 0.1 * m.hit + 0.42 * m.cast + 0.1 * cov, 0.24];
  const sh = add(d.mid(0.1), [0, 0, 0.18]);
  const el = joint(sh, h1, 0.29, 0.28, [-0.6, -0.9, 0.4]);
  g.tube([sh, mix3(sh, el, 0.5), el], [0.072, 0.066, 0.062], { ...slv, seg: 9 });
  g.tube([el, mix3(el, h1, 0.5), h1], [0.06, 0.052, 0.056], { c: pink, mat: MAT.stone, seg: 8, glow: 0.1 });
  const ang = 0.75 + 0.75 * m.up - 0.95 * m.hit + 0.6 * m.cast + 0.4 * cov;
  for (let i = 0; i < 4; i++) {
    const q = ang + (i - 1.5) * (0.2 + 0.36 * open);
    coral(g, h1, [cos(q), sin(q), 0.16 * (i - 1.5) * open], 0.19 + 0.05 * (i % 2), 0.031, 1, i * 2.3 + 1, pink, C.gold, open);
  }
  // What it gives off.
  const many = 0.25 + 0.9 * m.cast;
  for (let i = 0; i < 20; i++) {
    if (rnd(i, 11) > many) continue;
    const life = frac(t * (0.25 + 0.12 * rnd(i, 8)) + rnd(i, 9));
    const q = rnd(i, 10) * TAU;
    g.ball(add(h1, [0.15 + (0.15 + 0.8 * m.cast) * life + 0.12 * cos(q + life * 3), 0.22 + 0.4 * life * sin(q) + 0.12 * life, 0.25 * sin(q) * life]), 0.015 * bloom(life) + 0.0006, { c: mul(i % 3 ? C.gold : C.rose, 1.4), mat: MAT.wax, glow: 1.0, seg: 4, rim: 0 });
  }
};

// ---------------------------------------------------------------- the Unwritten

/** Somebody's outline, with nobody in it. */
const unwritten: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.45);
  const lean = 0.05 - 0.07 * m.up + 0.22 * m.hit;
  // It is gone over again and again, never quite in the same place, and there are gaps.
  const wob = (i: number, k: number): number => 0.011 * sin(t * 3.1 + i * 1.7 + k * 2.3) + 0.006 * sin(t * 7.7 + i * 2.9 + k);
  const thin = clamp(0.5 + 0.5 * sin(t * 13) * sin(t * 4.7)) * clamp(m.up + 0.15);
  const body = [[0, 0.02], [0.05, 0.1], [0.12, 0.135], [0.2, 0.125], [0.245, 0.075], [0.29, 0.15], [0.34, 0.235], [0.6, 0.255], [0.85, 0.285], [1, 0.27]];
  const H = 1.36;
  const wide = (v: number): number => prof(body, v)[0] * (1 - 0.18 * cov);
  const mid = (v: number): P3 => [lean * (1 - v) ** 1.4 - a.wind * 0.05 * v * v, 0.05 + H * (1 - v), 0];
  const pen = (pts: P3[], w: number, k: number): void => {
    if (k > 0.03) g.tube(pts, [w * (0.6 + 0.4 * k)], { c: mul(mixc(C.frost, C.paper, 0.45), 1.35 * k), mat: MAT.wax, seg: 4, glow: 1.0 * k, rim: 0 }, false);
  };
  const dash = (i: number, n: number, at: (v: number) => P3, w: number, k: number): void => {
    // Runs of ink along a line, sliding a little; each comes and goes on its own.
    for (let j = 0; j < n; j++) {
      const on = clamp(0.82 + 0.5 * sin(t * 1.9 + j * 2.4 + i * 1.3) - 1.1 * thin * rnd(j + i * 7, 3));
      const v0 = (j + 0.12) / n;
      const v1 = (j + 0.84) / n;
      pen(line(2, (q) => { const p = at(lerp(v0, v1, q)); return add(p, [wob(j + q, i), wob(j + q, i + 5), wob(j + q, i + 9)]); }), w, k * on);
    }
  };
  // Inside the line there is nothing, and it is a dark nothing: not the field behind it.
  const none: Skin = { c: C.black, mat: MAT.wax, seg: 14, rim: 0 };
  g.tube(line(12, mid), line(12, (v) => [max(0.02, wide(v) * 0.9), 0, 0]).map((e): [number, number] => [e[0] * 0.86, e[0]]), none);
  // Four strokes down it, seen from wherever you are: the two sides, the front and the back.
  for (let i = 0; i < 4; i++) {
    // (The first and third are the edges of it, seen from here.)
    const q = i * 1.5708 - 0.45;
    dash(i, 11, (v) => add(mid(v), [cos(q) * wide(v) * 0.86, 0, sin(q) * wide(v)]), i % 2 ? 0.009 : 0.0175, i % 2 ? 0.42 : 1);
  }
  // Round the hood, the shoulders, the hem.
  [[0.13, 7, 0.7], [0.34, 9, 0.75], [0.62, 9, 0.4], [1, 11, 0.95]].forEach(([v, n, k], i) => dash(i + 5, n, (u) => add(mid(v), [cos(u * TAU) * wide(v) * 0.86, 0, sin(u * TAU) * wide(v)]), 0.013, k));
  // Where a face would go, a rule for the eyes to sit on. Nobody put them in.
  const f = mid(0.135);
  pen([add(f, [0.12, 0.012 + wob(1, 3), -0.075]), add(f, [0.14, 0.012 + wob(2, 3), 0]), add(f, [0.12, 0.012 + wob(3, 3), 0.075])], 0.006, 0.45);
  pen([add(f, [0.1, 0.1, 0]), add(f, [0.142, 0, 0]), add(f, [0.1, -0.1, 0])], 0.006, 0.35);
  // Arms are drawn as they are wanted. The far one stops at the wrist.
  for (const s of [-1, 1]) {
    const sh = add(mid(0.33), [0, 0, s * 0.2]);
    const h: P3 = [0.24 - 0.3 * m.up * (s > 0 ? 1 : 0.2) + 0.55 * m.hit * (s > 0 ? 1 : 0.3) + 0.24 * m.cast + 0.03 * cov, 0.72 + 0.44 * m.up * (s > 0 ? 1 : 0.2) + 0.24 * m.hit + 0.24 * m.cast + 0.26 * cov, s * (0.24 - 0.14 * cov + 0.08 * m.cast)];
    const el = joint(sh, h, 0.3, 0.3, [-0.5, -0.8, s * 0.4]);
    g.tube([sh, el, mix3(el, h, 0.96)], [0.05, 0.042, 0.03], { ...none, seg: 7 });
    for (const o of [-1, 1]) dash(12 + s * 2 + o, 6, (v) => add(v < 0.5 ? mix3(sh, el, v * 2) : mix3(el, h, v * 2 - 1), [0.02 * o, 0.045 * o * (1 - 0.4 * v), 0.012 * o]), 0.011, 0.85);
    if (s > 0) for (let i = 0; i < 4; i++) { const q = (i - 1.5) * (0.22 + 0.2 * m.up); pen([h, add(h, [cos(q) * 0.07, sin(q) * 0.07, 0]), add(h, [cos(q * 1.1) * 0.13, sin(q * 1.1) * 0.13, 0])], 0.0075, 0.9); }
  }
  // What is in it has no words in it either: a few points, a long way in.
  for (let i = 0; i < 16; i++) {
    const v = 0.1 + 0.85 * rnd(i, 1);
    const q = rnd(i, 2) * TAU;
    const r = wide(v) * 0.92;
    const k = max(0, sin(t * 0.9 + i * 2.1)) * (0.5 + 0.5 * m.up);
    g.ball(add(mid(v), [cos(q) * r * 0.86, 0.02 * sin(t * 0.6 + i), sin(q) * r]), 0.007 * k + 0.0005, { c: mul(C.paper, 1.4 * k), mat: MAT.wax, glow: 1.2 * k, seg: 4, rim: 0 });
  }
  // What it takes from you goes in at the front, letter by letter, and does not come out.
  const take = max(m.cast, m.hit * 0.8);
  if (take > 0.04) for (let i = 0; i < 11; i++) {
    const life = frac(t * 0.85 + i / 11);
    const e = bloom(life) * take;
    const p = mix3([1.5, 0.4 + 0.9 * rnd(i, 5), 0.3 * (rnd(i, 6) - 0.5)], add(mid(0.45), [0, 0, 0]), life ** 0.8);
    fleck(g, p, 0.075 * e * (1 - 0.6 * life), 0.1 * e * (1 - 0.6 * life), mixc(C.paper, C.gold, 0.4 * rnd(i, 7)), MAT.script, 1.0, sin(i) * 0.6 + life);
  }
  g.light(add(mid(0.4), [0.1, 0, 0.45]), 1.2, mul(C.frost, 0.42 * (1 - 0.5 * thin)));
};

// ---------------------------------------------------------------- the Leviathan's brood

/** Three of them, which is to say one of them and two more. */
const brood: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.2);
  const swim = wind(5, 2.3 + 2 * m.up + 3 * m.hit, a);
  const worm = (i: number, x: number, z: number, S: number, lead: boolean): void => {
    const u0 = lead ? m.up : m.up * 0.5;
    const h0 = lead ? m.hit : m.hit * 0.55;
    const f = swim + i * 2.1;
    const rise = (lead ? 0.3 : 0.2) + 0.03 * sin(t * 1.2 + i) + 0.13 * u0 - 0.1 * h0 + 0.08 * m.cast - 0.1 * cov;
    const head: P3 = [x + (0.42 - 0.18 * u0 + 0.48 * h0 - 0.12 * cov) * S, 0.07 + rise * S * 1.25, z + 0.03 * sin(t * 0.9 + i)];
    const n = 15;
    // The neck stands up out of loops that slide by under it.
    const p = line(n, (v) => {
      if (v < 0.3) return bez(head, add(head, [-0.16 * S, 0.02 - 0.06 * u0, 0]), [x + 0.08 * S, 0.22 * S, z], [x + 0.02 * S, 0.075 * S, z], v / 0.3);
      const w = (v - 0.3) / 0.7;
      return [x + (0.02 - 1.12 * w * (1 - 0.25 * cov)) * S, (0.075 + 0.13 * max(0, sin(w * 11 - f * 0.6)) * (1 - w * 0.6)) * S, z + 0.13 * S * sin(w * 8 - f) * min(1, w * 3)];
    });
    const r = p.map((_q, j) => { const v = j / n; return S * (v < 0.1 ? lerp(0.05, 0.062, v * 10) : 0.075 * (1 - max(0, v - 0.25) ** 1.4 * 1.35) + 0.004); });
    const scale = (u: number, v: number): RGB => mul(u > 0.3 && u < 0.72 ? mixc(C.plum, C.rose, 0.25) : mixc(C.lilac, C.frost, 0.2 * sin(v * 60)), 0.8 + 0.2 * (sin(v * 95) > 0.2 ? 1 : 0));
    g.tube(p, r, { c: scale, mat: MAT.script, seg: 10, glow: 0.12, rim: 1.2 });
    // A frill the length of its back, of the ends of words.
    for (let j = 1; j < 12; j++) {
      const q = p[j];
      const b = p[j + 1];
      const L = S * 0.095 * bloom((j + 1) / 14) + 0.01;
      g.strip([add(q, [0, r[j] * 0.75, 0]), add(q, [(b[0] - q[0]) * 0.7, r[j] + L * 0.6, 0]), add(q, [(b[0] - q[0]) * 1.2, r[j] + L, 0.01 * sin(f + j)])], [S * 0.06, S * 0.045, 0.002], [1, 0, 0.25], { c: mixc(C.rose, C.lilac, j / 12), mat: MAT.cloth, glow: 0.16, rim: 0.4 });
    }
    const tl = p[n];
    for (const s of [-1, 1]) g.strip([tl, add(tl, [-0.08 * S, 0.04 * S * s + 0.03 * S, 0]), add(tl, [-0.17 * S, 0.075 * S * s + 0.04 * S, 0.02 * sin(f)])], [0.02 * S, 0.06 * S, 0.002], [0.2, 1, 0], { c: C.rose, mat: MAT.cloth, glow: 0.12 });
    // The head is mostly mouth, and the mouth is full.
    const gape = clamp(0.12 + 0.07 * sin(t * 2.2 + i * 2) + 0.95 * u0 + 0.8 * m.cast + 0.4 * h0 * (1 - h0) - 0.1 * cov);
    const T = tipped(head, -0.12 + 0.22 * u0 - 0.18 * h0 + 0.25 * m.cast);
    const J = tipped(T(-0.03 * S, -0.015 * S), -0.12 + 0.22 * u0 - 0.18 * h0 + 0.25 * m.cast);
    const jaw = (k: number, q: number) => (x1: number, y1: number, z1 = 0): P3 => { const c = cos(q * k); const s = sin(q * k); return J(x1 * c - y1 * s, x1 * s + y1 * c, z1); };
    const U = jaw(1, 0.35 * gape);
    const D = jaw(-1, 0.62 * gape);
    g.tube([U(-0.07 * S, 0.02 * S), U(0.02 * S, 0.035 * S), U(0.12 * S, 0.022 * S), U(0.2 * S, 0.008 * S)], [[0.055 * S, 0.06 * S], [0.052 * S, 0.074 * S], [0.034 * S, 0.055 * S], [0.012 * S, 0.02 * S]], { c: scale, mat: MAT.script, seg: 9, glow: 0.12, rim: 1.1 });
    g.tube([D(-0.05 * S, -0.02 * S), D(0.04 * S, -0.026 * S), D(0.18 * S, -0.012 * S)], [[0.036 * S, 0.055 * S], [0.028 * S, 0.056 * S], [0.008 * S, 0.018 * S]], { c: mul(mixc(C.plum, C.rose, 0.4), 0.9), mat: MAT.script, seg: 8, glow: 0.08 });
    g.ball(J(0.03 * S, 0), [0.075 * S, (0.012 + 0.05 * gape) * S, 0.046 * S], { c: mul(C.rose, 0.6), mat: MAT.skin, seg: 7, glow: 0.25 * gape, rim: 0 });
    for (let k = 0; k < 6; k++) {
      const s = k % 2 ? 1 : -1;
      const q = (0.07 + 0.05 * (k >> 1)) * S;
      g.tube([U(q, 0, s * 0.034 * S), U(q + 0.006, -0.032 * S * (0.4 + gape), s * 0.032 * S)], [0.0075 * S, 0.001], { c: C.paper, mat: MAT.stone, seg: 4, glow: 0.2 });
    }
    if (gape > 0.2) for (let k = 0; k < (lead ? 5 : 3); k++) {
      const life = frac(t * 0.9 + k / 5 + i * 0.3);
      const e = bloom(life) * gape * S;
      fleck(g, J((0.08 + (0.22 + 0.6 * m.cast) * life) * S, (0.05 * sin(k * 2.3 + t) + 0.12 * m.cast * life) * S, 0.05 * S * cos(k * 3.1)), 0.05 * e, 0.075 * e, mixc(C.paper, C.rose, 0.3 * (k % 3)), MAT.script, 1.2, 0.5 * sin(k * 2 + t));
    }
    for (const s of [-1, 1]) {
      g.ball(U(0.045 * S, 0.05 * S, s * 0.05 * S), 0.0165 * S, { c: mul(C.rose, 1.7), mat: MAT.wax, seg: 5, glow: 1.1, rim: 0 });
      g.strip([U(-0.04 * S, 0.02 * S, s * 0.055 * S), U(-0.1 * S, (0.06 + 0.03 * gape) * S, s * 0.11 * S), U(-0.17 * S, 0.05 * S, s * (0.12 + 0.02 * sin(f)) * S)], [0.05 * S, 0.07 * S, 0.002], [0.1, 1, 0], { c: C.rose, mat: MAT.cloth, glow: 0.16 });
    }
  };
  worm(0, 0.28, 0.16, 1.0, true);
  worm(1, -0.1, -0.2, 0.74, false);
  worm(2, 0.02, 0.4, 0.55, false);
};

// ---------------------------------------------------------------- the Hearth-sitter

/** A family's ash, sat down on the family's hearthstone, with a glow still in it. */
const hearthsitter: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.5);
  const lean = 0.06 + 0.02 * sin(t * 0.7) + 0.15 * m.up + 0.22 * m.hit - 0.05 * m.cast - 0.05 * cov;
  const warm = clamp(0.42 + 0.12 * sin(t * 1.3) + 0.08 * sin(t * 5.1) + 0.4 * m.up + 0.5 * m.hit + 0.6 * m.cast - 0.3 * cov);
  // The hearthstone, worn in the middle, with the kerb still round it.
  g.box([0.08, 0.05, 0], [0.62, 0.05, 0.42], { c: (u, v) => mul(mixc(C.dust, C.bone, 0.3 + 0.2 * u * v), 0.62), mat: MAT.stone });
  for (let i = 0; i < 8; i++) {
    const q = lerp(-1.75, 1.75, i / 7);
    const s = 0.075 + 0.02 * rnd(i, 1);
    g.box([0.12 + cos(q) * 0.56, 0.12, sin(q) * 0.42], [s, 0.06 + 0.03 * rnd(i, 2), s * 0.9], { c: mul(mixc(C.bone, C.dust, i % 2 ? 0.75 : 0.1), 0.85), mat: MAT.stone }, [-sin(q), 0, cos(q)]);
  }
  // Heaped, and settled, into the shape of somebody bent toward the fire under a shawl.
  const ash = (u: number, v: number): RGB => {
    const hole = sin(u * 37 + v * 11) * sin(v * 43 - u * 9);
    return hole > 0.74 ? mul(mixc(C.ember, C.gold, 0.3), 0.6 + 1.3 * warm) : mul(mixc(C.slate, C.dust, clamp(0.5 + 0.4 * (1 - v) + 0.2 * sin(u * 19))), 0.92);
  };
  const spine = (v: number): P3 => [-0.2 + lerp(0, 0.24 + lean * 1.4, smooth(v)) * v, 0.1 + 0.68 * v - 0.14 * lean * v * v, 0];
  g.tube(line(11, (q) => spine(1 - q)), line(11, (q) => prof([[0, 0.05, 0.07], [0.13, 0.14, 0.18], [0.3, 0.185, 0.235], [0.6, 0.23, 0.27], [0.88, 0.32, 0.36], [1, 0.4, 0.42]], q) as unknown as P3).map((r) => [r[0], r[1]] as [number, number]), { c: ash, mat: MAT.earth, seg: 18, fold: 0.07, folds: 5, glow: 0.1 + 0.22 * warm, rim: 1.2 }, false);
  // Coals low down in it, showing where it has slipped.
  for (let i = 0; i < 7; i++) {
    const q = lerp(-0.7, 1.9, rnd(i, 3));
    const v = 0.08 + 0.5 * rnd(i, 4);
    const c = spine(v);
    const R = lerp(0.36, 0.22, v);
    g.ball([c[0] + cos(q) * R, c[1], c[2] + sin(q) * R * 1.1], 0.026 + 0.014 * rnd(i, 5), { c: mul(mixc(C.ember, C.gold, 0.5 * rnd(i, 6)), 0.9 + 1.0 * warm), mat: MAT.wax, seg: 5, glow: 0.5 + 0.9 * warm * (0.7 + 0.3 * sin(t * 3 + i * 2)), rim: 0 });
  }
  // A shawl that has gone to ash with the pattern still on it.
  const sh = spine(0.72);
  sheet(g, (u, v) => { const q = lerp(-2.7, 2.7, u) + Math.PI; const r = lerp(0.12, 0.285, v); const c = mix3(spine(0.93), spine(0.42), v); return [c[0] - cos(q + Math.PI) * -r * 0.95, c[1] + 0.03 - 0.02 * sin(u * 30 + t * 0.8) * v, sin(q + Math.PI) * r * 1.18]; }, 14, 5, { c: (u, v) => mul(mixc(mixc(C.dust, C.bone, 0.35), C.plum, sin(u * 50) * sin(v * 22) > 0.2 ? 0.4 : 0), 0.85), mat: MAT.cloth, rim: 1.0 });
  // The head hangs. There were eyes, and there is a glow.
  const hd = add(spine(1), [0.075, 0.035 - 0.05 * lean - 0.05 * cov, 0]);
  g.ball(hd, [0.115, 0.12, 0.108], { c: (u, v) => mul(ash(u, v * 0.5), 1.1), mat: MAT.earth, seg: 9, glow: 0.1 + 0.12 * warm, rim: 1.1 });
  g.ball(add(hd, [-0.03, 0.03, 0]), [0.128, 0.122, 0.126], { c: mul(mixc(C.dust, C.bone, 0.35), 0.8), mat: MAT.cloth, seg: 10 }, (n) => n[0] < 0.35);
  for (const s of [-1, 1]) g.ball(add(hd, [0.098, -0.004, s * 0.038]), [0.012, 0.012, 0.016], { c: mul(C.ember, 2.0), mat: MAT.wax, seg: 5, glow: 0.7 + 0.9 * warm, rim: 0 });
  // Both hands out to the warm.
  for (const s of [-1, 1]) {
    const h: P3 = [0.34 + 0.12 * m.up + 0.42 * m.hit - 0.16 * cov + 0.05 * m.cast, 0.4 + 0.02 * sin(t * 0.9 + s) - 0.04 * m.up + 0.14 * m.hit + 0.18 * m.cast + 0.02 * cov, s * (0.14 + 0.16 * m.cast - 0.05 * cov)];
    const o: P3 = [sh[0] + 0.03, sh[1] - 0.02, s * 0.2];
    const el = joint(o, h, 0.24, 0.24, [-0.3, -1, s * 0.4]);
    g.tube([o, el, h], [0.08, 0.064, 0.042], { c: ash, mat: MAT.earth, seg: 8, glow: 0.1 + 0.15 * warm });
    hand(g, h, [1, 0.35 + 0.5 * m.cast, 0], 0.7, mul(mixc(C.dust, C.ember, 0.35 * warm), 0.95), 0.036, 0.15 + 0.4 * warm);
  }
  // The fire is one brick high.
  const had = g.lights.length;
  for (let i = 0; i < 3; i++) g.flame([0.47 + 0.06 * (i - 1), 0.13, 0.05 * sin(i * 2.6)], (0.1 + 0.03 * (i % 2)) * (0.8 + 0.7 * warm), t + i, a.seed + i * 2, 0.001, 0.7);
  g.lights.length = had;
  for (const s of [-1, 1]) g.tube([[0.37, 0.115, 0.07 * s], [0.6, 0.125, -0.06 * s]], [0.026, 0.02], { c: (_u, v) => mixc(mul(C.brass, 0.35), C.ember, 0.6 * v), mat: MAT.wood, seg: 6, glow: 0.25 });
  g.light([0.5, 0.3, 0.28], 2.0, mul(mixc(C.ember, C.gold, 0.35), 0.9 + 1.2 * warm));
  // It gives itself off, a little at a time.
  for (let i = 0; i < 10; i++) {
    const life = frac(t * (0.25 + 0.15 * rnd(i, 7)) + rnd(i, 8));
    const e = bloom(life);
    fleck(g, [0.1 + 0.5 * rnd(i, 9) - 0.4 * a.wind * life + 0.35 * m.hit * life, 0.3 + 0.8 * life, 0.4 * (rnd(i, 10) - 0.4)], 0.02 * e, 0.03 * e, i % 2 ? mul(C.ember, 1.5) : C.dust, MAT.wax, i % 2 ? 1.1 : 0.05, t * 2 + i);
  }
  if (m.cast > 0.04) rings(g, [0.45, 0.2, 0.1], 0.2, 0.95, t * 0.7, m.cast * 0.8, C.ember, 3);
};

// ---------------------------------------------------------------- the Dusk-voice

/** A hooded singer the colour of the hour after sunset, a hand's breadth off the ground. */
const duskvoice: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.44);
  const br = sin(wind(5, 1.1, a));
  const up = 0.04 * br + 0.07 * m.up + 0.05 * m.cast;
  const lean = 0.04 - 0.09 * m.up + 0.16 * m.hit;
  // Sunset at the shoulder, and night by the time you reach the hem.
  const dusk = (u: number, v: number): RGB => {
    const k = clamp(v + 0.05 * sin(u * 13));
    const c = k < 0.35 ? mixc(mixc(C.rose, C.ember, 0.35), C.rose, k / 0.35) : k < 0.7 ? mixc(C.rose, C.lilac, (k - 0.35) / 0.35) : mixc(C.lilac, C.slate, (k - 0.7) / 0.3);
    return mul(c, 0.9);
  };
  const lit = 0.07 + 0.05 * br + 0.2 * m.up + 0.3 * m.cast;
  const d = drape(g, a, { top: 1.46 + up, hem: 0.16 + up, lean, stops: [[0, 0.09, 0.11], [0.1, 0.14, 0.2], [0.36, 0.14, 0.16], [0.75, 0.24, 0.26], [1, 0.36, 0.39]], blow: 1.5 }, { c: dusk, mat: MAT.cloth, seg: 22, fold: 0.18, folds: 9, glow: lit });
  // First stars, near the hem.
  for (let i = 0; i < 12; i++) { const k = 0.4 + 0.6 * max(0, sin(t * 1.7 + i * 2.2)); g.ball(d.on(0.68 + 0.3 * rnd(i, 1), rnd(i, 2) * 3.4 - 0.4, 0.016), 0.0085 * k + 0.001, { c: mul(C.paper, 1.5 * k), mat: MAT.wax, glow: 1.2 * k, seg: 4, rim: 0 }); }
  // A stole with the song on it, both ends hanging.
  for (const s of [-1, 1]) g.strip(line(7, (v) => add(d.on(lerp(0.05, 0.86, v), s * lerp(0.75, 0.28, v), 0.022 + 0.02 * v), [0.02 * sin(t * 1.8 - v * 4 + s) * v - 0.05 * a.wind * v, 0, 0])), [0.07, 0.066, 0.062, 0.06, 0.06, 0.06, 0.064, 0.064], [0.1, 0, 1], { c: (_u, v) => mul(mixc(C.gold, C.paper, 0.3), 0.75 + (sin(v * 44) > 0.2 ? 0.25 : 0)), mat: MAT.script, glow: 0.16 + lit });
  // The hood, and in it hardly a face: a mouth with a light behind it.
  const nk = d.mid(0);
  const hd = add(nk, [0.035 - 0.03 * m.up + 0.03 * m.hit, 0.175 + 0.02 * m.up + 0.02 * m.cast, 0]);
  const tip = -0.1 + 0.32 * m.up + 0.24 * m.cast + 0.05 * br - 0.35 * cov;
  const T = tipped(hd, tip);
  const sing = clamp(0.45 + 0.2 * br + 0.45 * m.up + 0.6 * m.cast + 0.5 * m.hit - 0.4 * cov);
  g.ball(hd, [0.105, 0.135, 0.1], { c: (_u, v) => mul(mixc(C.plum, C.rose, 0.35), lerp(0.42, 0.62, v)), mat: MAT.skin, seg: 11, glow: 0.05 });
  g.ball(T(0.082, -0.045), [0.028, 0.018 + 0.036 * sing, 0.03], { c: mul(mixc(C.gold, C.paper, 0.2), 0.8 + 1.1 * sing), mat: MAT.wax, glow: 0.5 + 0.9 * sing, seg: 8, rim: 0 });
  for (const s of [-1, 1]) g.strip([T(0.092, 0.03, s * 0.016), T(0.095, 0.018, s * 0.036), T(0.08, 0.026, s * 0.058)], 0.009, [0, 1, 0], { c: mul(C.gold, 1.0), mat: MAT.hair, glow: 0.5, rim: 0 });
  g.ball(T(-0.015, 0.018), [0.158, 0.182, 0.15], { c: (_u, v) => mul(mixc(C.ember, C.rose, 0.35 + 0.65 * v), 0.92), mat: MAT.cloth, seg: 13, glow: lit }, (n) => !(n[0] > 0.42 && abs(n[2]) < 0.74 && n[1] < 0.8));
  g.tube([T(-0.1, 0.12), T(-0.19, 0.12), add(T(-0.27, 0.02), [-0.05 * a.wind, 0.02 * sin(t * 1.9), 0])], [0.075, 0.04, 0.004], { c: mul(C.rose, 0.95), mat: MAT.cloth, seg: 8, glow: lit });
  // Sleeves to the knee. Folded, held out, let go.
  for (const s of [-1, 1]) {
    const h: P3 = [lerp(0.2, 0.17, cov) - 0.04 * m.up + 0.34 * m.hit + 0.12 * m.cast, 1.0 + up + 0.02 * br + 0.14 * m.up + 0.2 * m.hit + 0.36 * m.cast + 0.22 * cov, s * (0.075 + 0.1 * m.up + 0.1 * m.hit + 0.44 * m.cast - 0.02 * cov)];
    const o = add(d.mid(0.09), [0, 0, s * 0.18]);
    const el = joint(o, h, 0.29, 0.3, [-0.3, -0.8, s * 0.9]);
    const w = mix3(el, h, 0.75);
    g.tube([o, mix3(o, el, 0.6), el, w], [0.066, 0.07, 0.085, 0.12], { c: (u, v) => dusk(u, v * 0.42), mat: MAT.cloth, seg: 11, fold: 0.16, folds: 5, glow: lit });
    sheet(g, (u, v) => add(w, [lerp(-0.1, 0.05, u) - 0.16 * v * (0.3 + a.wind * 0.5), -0.04 - (0.42 - 0.22 * abs(u - 0.4)) * v, s * 0.03 + 0.03 * sin(t * 1.7 - v * 4 + u * 3 + s)]), 3, 5, { c: (u, v) => dusk(u, 0.38 + 0.6 * v), mat: MAT.cloth, glow: lit, rim: 0.7 });
    hand(g, h, [0.6 + 0.4 * m.hit, 0.5 + 0.5 * m.cast, s * 0.5 * m.cast], 0.4 + 0.5 * m.cast, mul(mixc(C.bone, C.rose, 0.3), 0.92), 0.034);
  }
  // The song, which goes up and does not come back.
  const many = 0.4 + 0.6 * max(m.cast, m.hit);
  for (let i = 0; i < 12; i++) {
    if (rnd(i, 6) > many) continue;
    const life = frac(t * 0.28 + rnd(i, 3));
    const e = bloom(life) * (0.7 + 0.5 * m.cast);
    const p = add(T(0.14, -0.04), [(0.3 + 0.8 * m.hit + 0.5 * m.cast) * life + 0.05 * sin(t + i), 0.75 * life * (1 - 0.5 * m.hit) + 0.05 * sin(i * 2 + life * 7), 0.25 * sin(i * 2.7) * life]);
    // Small dark-headed notes with their tails up.
    g.ball(p, [0.02 * e, 0.015 * e, 0.016 * e], { c: mul(C.gold, 1.5), mat: MAT.wax, glow: 1.1, seg: 5, rim: 0 });
    g.strip([add(p, [0.016 * e, 0, 0]), add(p, [0.016 * e, 0.075 * e, 0]), add(p, [0.05 * e, 0.055 * e, 0])], 0.008 * e + 0.0005, [1, 0.2, 0], { c: mul(C.gold, 1.5), mat: MAT.wax, glow: 1.1, rim: 0 });
  }
  if (m.cast > 0.04) rings(g, d.mid(0.35), 0.3, 1.3, t * 0.6, m.cast * 0.8, mixc(C.rose, C.gold, 0.4), 3);
  g.light(T(0.3, -0.02, 0.2), 1.5, mul(mixc(C.gold, C.rose, 0.45), 0.7 + 0.9 * sing * max(0.35, m.cast)));
};

// ---------------------------------------------------------------- the Footing

/** What a house stood on, got up. Courses, a hearth, and the bottom three steps, going nowhere. */
const footing: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(-0.42 + 0.1 * m.hit);
  // The stones settle all at once: every course drops into the one below, and then it comes.
  const settle = 0.05 * m.up + 0.045 * cov;
  const plod = wind(5, 1.3 * (1 - cov) + 1.5 * m.up, a);
  const O: P3 = [0.24 * m.hit - 0.05 * m.up, 0.24 + 0.012 * abs(sin(plod)) - 0.5 * settle, 0];
  const q0 = 0.025 * sin(plod) + 0.06 * m.up - 0.3 * m.hit;
  const T = tipped(O, q0);
  const X: P3 = [cos(q0), sin(q0), 0];
  const Y: P3 = [-sin(q0), cos(q0), 0];
  const rock = (i: number): RGB => mul(mixc(mixc(C.dust, C.brass, 0.1 + 0.16 * rnd(i, 1)), C.bone, rnd(i, 2) > 0.66 ? 0.66 : 0.2 + 0.16 * rnd(i, 8)), 0.72 + 0.16 * rnd(i, 3));
  const block = (x: number, y: number, z: number, hx: number, hy: number, hz: number, i: number, gap = 0): void => {
    const j = 0.012 * sin(t * 1.3 + i * 2.1) * (1 - cov) + gap;
    const c = rock(i);
    g.box(T(x + j, y, z), [hx - 0.008, hy - 0.006, hz], { c: (u, v) => mul(c, 0.88 + 0.16 * u * v), mat: MAT.stone, rim: 0.6 }, X, Y);
  };
  // The two footings it walks on.
  for (const s of [-1, 1]) {
    const lift = 0.07 * max(0, sin(plod + (s > 0 ? 0 : Math.PI))) * (1 - cov);
    g.box([s * 0.4 + O[0] * (s > 0 ? 1.1 : 0.4), 0.1 + lift, 0.02], [0.17, 0.1, 0.25], { c: mul(mixc(C.dust, C.slate, 0.4), 0.8), mat: MAT.stone });
    g.box([s * 0.4 + O[0] * (s > 0 ? 1 : 0.5), 0.23 + lift * 0.6, 0.02], [0.12, 0.05, 0.19], { c: mul(C.dust, 0.62), mat: MAT.stone });
  }
  // Courses, each broken where the one below is not; the hearth is the gap in the middle of them, and it is cold.
  const rows: number[][] = [[0.14, 0.72, 5], [0.135, 0.69, 6], [0.125, 0.62, 5], [0.12, 0.5, 4]];
  let y = 0.04;
  let id = 1;
  rows.forEach(([h, w, n], r) => {
    let x = -w;
    for (let k = 0; k < n; k++) {
      const bw = ((2 * w) / n) * (0.8 + 0.4 * rnd(id, 4)) * (k === n - 1 ? 0 : 1);
      const x1 = k === n - 1 ? w : min(w - 0.1, x + bw);
      const mx = (x + x1) / 2;
      // Leave the hearth's mouth open on the near side.
      const inHearth = r < 2 && abs(mx - 0.12) < 0.2;
      block(mx, y + h, inHearth ? -0.14 : 0, (x1 - x) / 2, h, inHearth ? 0.16 : 0.3 - 0.015 * r + 0.02 * rnd(id, 5), id);
      x = x1;
      id++;
    }
    y += h * 2 - settle * (0.5 + r * 0.25);
  });
  block(0.12, 0.6 - settle, 0.24, 0.34, 0.05, 0.12, 41);
  g.box(T(0.12, 0.26, 0.03), [0.2, 0.2, 0.02], { c: mul(C.plum, 0.16), mat: MAT.stone, rim: 0 }, X, Y);
  g.box(T(0.12, 0.07, 0.2), [0.24, 0.03, 0.17], { c: mul(C.bone, 0.75), mat: MAT.stone }, X, Y);
  // One stub of the door-post, and one of the chimney.
  block(-0.26, y + 0.12, -0.02, 0.14, 0.13, 0.16, 50);
  block(-0.25, y + 0.33 - settle, -0.02, 0.115, 0.09, 0.14, 53);
  g.tube([T(0.36, y - 0.02, 0.05), T(0.37, y + 0.2, 0.05), T(0.35, y + 0.34, 0.06)], [[0.05, 0.05], [0.05, 0.05], [0.012, 0.03]], { c: (_u, v) => mul(C.brass, 0.6 + 0.1 * sin(v * 30)), mat: MAT.wood, seg: 6 });
  // Three steps, on its leading side, held out before it on guard like something to stand behind.
  for (let i = 0; i < 3; i++) {
    const sx = lerp(0.86 + 0.13 * i, 0.72 + 0.03 * i, cov);
    block(sx - 0.1, 0.52 - 0.17 * i + (0.1 + 0.2 * (2 - i) * 0.5) * cov, 0.06, 0.16 + 0.05 * (1 - cov) * i, 0.085, 0.28 + 0.04 * cov, 60 + i, 0);
    // Worn hollow, where they were trodden.
    g.ball(T(sx - 0.06, 0.612 - 0.17 * i + (0.1 + 0.2 * (2 - i) * 0.5) * cov, 0.1), [0.09, 0.012, 0.12], { c: mul(C.bone, 0.85), mat: MAT.stone, seg: 6, rim: 0 });
  }
  // The hearthstone, which it throws.
  if (m.hit > 0.05) g.box(T(0.95 + 0.35 * m.hit, 0.42, 0.12), [0.17, 0.05, 0.22], { c: mul(C.bone, 0.85), mat: MAT.stone }, [cos(q0 + 0.6), sin(q0 + 0.6), 0], [-sin(q0 + 0.6), cos(q0 + 0.6), 0]);
  // Moss in the cracks, and a fern that has done well.
  for (let i = 0; i < 9; i++) {
    const mx = lerp(-0.62, 0.6, rnd(i, 6));
    const my = [0.31, 0.58, 0.83, 1.05][i % 4] - settle;
    g.ball(T(mx, my, 0.285), [0.07 + 0.05 * rnd(i, 7), 0.022, 0.03], { c: mul(mixc(C.sage, C.teal, rnd(i, 8)), 0.85), mat: MAT.leaf, seg: 5 });
  }
  for (let i = 0; i < 5; i++) {
    const q = 0.4 + i * 0.55;
    const w = 0.02 * sin(t * 1.7 + i) - 0.05 * a.wind;
    const o = T(-0.45, y - 0.03, 0.2);
    g.strip([o, add(o, [cos(q) * 0.1 + w * 0.5, 0.12, 0.04]), add(o, [cos(q) * 0.24 + w, 0.13 + 0.03 * sin(q), 0.07])], [0.02, 0.045, 0.003], [sin(q), 0.2, 0.6], { c: C.sage, mat: MAT.leaf, rim: 0.4 });
  }
  // What the settling lets go of; and, cast, the floor going under whoever is on it.
  const dust = clamp(0.15 + m.up + m.hit + m.cast);
  for (let i = 0; i < 10; i++) {
    const life = frac(t * 0.7 + rnd(i, 9));
    const e = bloom(life) * dust;
    g.ball(T(lerp(-0.7, 0.8, rnd(i, 10)), 0.35 + 0.5 * rnd(i, 11) - 0.5 * life * life, 0.33), 0.018 * e + 0.0005, { c: C.bone, mat: MAT.earth, seg: 4 });
  }
  if (m.cast > 0.03) for (let i = 0; i < 6; i++) {
    const z = 0.12 + 0.3 * (rnd(i, 12) - 0.4);
    const x = 0.95 + 0.24 * i;
    const k = clamp(m.build * 1.8 - i * 0.12);
    g.box([x, 0.02 - 0.05 * k + 0.12 * bloom(k), z], [0.12, 0.022, 0.12], { c: mul(C.dust, 0.85), mat: MAT.stone }, [cos(0.7 * k), sin(0.7 * k) * (i % 2 ? 1 : -1), 0]);
  }
};

// ---------------------------------------------------------------- the Windborne

/** Ash that was given to the wind and never let settle: a column of it, going round, with something like a face. */
const ashwind: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  g.turn(0.1);
  // It draws in, and then it is everywhere.
  const thin = 1 - 0.42 * m.up + 0.3 * m.cast - 0.3 * cov;
  const spin = wind(5, 2.6 + 3.2 * m.up + 2.4 * m.hit + 1.6 * m.cast + 1.5 * cov, a);
  const H = 1.62 * (1 + 0.1 * m.up);
  const core = (v: number): P3 => [
    0.09 * sin(t * 0.9 + v * 3.2) * (0.3 + v) + 0.62 * m.hit * v * v - 0.12 * m.up * v - 0.14 * a.wind * v * v,
    0.02 + H * v * (1 - 0.14 * m.hit * v),
    0.07 * cos(t * 0.7 + v * 2.6) * v,
  ];
  const wide = (v: number): number => (0.1 + 0.4 * v ** 1.25 - 0.1 * max(0, v - 0.86) * 6 * (v - 0.86)) * thin;
  // The body of it: thin ribbons of ash wound round nothing, each its own height and its own hurry.
  for (let i = 0; i < 10; i++) {
    const v0 = lerp(0.0, 0.7, i / 9);
    const span = 0.16 + 0.12 * rnd(i, 1);
    const turns = 0.75 + 0.45 * rnd(i, 2);
    const dir = spin * (1.1 - 0.35 * v0) + i * 2.4;
    const R = (v: number): number => wide(v) * (0.6 + 0.62 * rnd(i, 3) + 0.05 * sin(t * 2 + i + v * 9));
    sheet(g, (u, w) => {
      const v = v0 + span * u + 0.085 * (w - 0.5) * (0.6 + v0) * bloom(u * 0.94 + 0.03) * 1.6;
      const c = core(clamp(v));
      const q = -dir + u * turns * TAU;
      const r = R(clamp(v));
      return [c[0] + cos(q) * r, c[1], c[2] + sin(q) * r];
    }, 20, 1, { c: (u, w) => mul(mixc(mixc(C.slate, C.dust, 0.65), C.bone, 0.45 * rnd(i, 4) + 0.18 * w), 0.4 + 0.7 * bloom(u)), mat: MAT.earth, glow: 0.12, rim: 1.2 });
  }
  // Grit, going round faster, and the coals that were in it.
  for (let i = 0; i < 74; i++) {
    const hot = i % 6 === 0;
    const v = frac(rnd(i, 5) + t * 0.09 * (0.5 + rnd(i, 6)));
    const c = core(v);
    const fling = (0.25 * m.cast + 0.2 * m.hit) * rnd(i, 9);
    const r = wide(v) * (0.85 + 0.6 * rnd(i, 7)) + fling;
    const q = -spin * (1.25 - 0.3 * v) - i * 2.4;
    const e = bloom(v * 0.96 + 0.02) ** 0.5;
    const p: P3 = [c[0] + cos(q) * r, c[1] + 0.04 * sin(t * 2 + i), c[2] + sin(q) * r];
    if (hot) g.ball(p, 0.024 * e + 0.0005, { c: mul(C.ember, 1.9), mat: MAT.wax, glow: 1.2 + 0.4 * sin(t * 7 + i), seg: 4, rim: 0 });
    else fleck(g, p, (0.05 + 0.05 * rnd(i, 13)) * e, (0.06 + 0.05 * rnd(i, 13)) * e, mul(mixc(C.dust, C.bone, rnd(i, 8)), 1.05), MAT.earth, 0.16, q);
  }
  // Something like a face, where it is thickest. It is not turning with the rest.
  const f = core(0.74);
  const R = wide(0.74) * 0.98;
  const fc = add(f, [R * 0.55, 0, R * 0.8]);
  const n: P3 = [0.56, 0, 0.83];
  const s: P3 = [0.83, 0, -0.56];
  const at = (x: number, y: number, off = 0): P3 => [fc[0] + s[0] * x + n[0] * off, fc[1] + y, fc[2] + s[2] * x + n[2] * off];
  sheet(g, (u, v) => { const x = (u - 0.5) * 2; const y = (0.5 - v) * 2; return at(x * 0.165 * Math.sqrt(max(0.04, 1 - y * y * 0.75)), y * 0.235, 0.07 * (1 - x * x) * (1 - y * y * 0.6)); }, 8, 9, { c: (u, v) => mul(mixc(C.bone, C.dust, 0.2 + 0.6 * max(abs(u - 0.5), abs(v - 0.5)) * 1.6 + 0.12 * sin(v * 30 + t)), 0.9), mat: MAT.earth, glow: 0.16, rim: 0.4 });
  const mth = clamp(0.25 + 0.08 * sin(t * 1.4) + 0.6 * m.cast + 0.7 * m.hit - 0.15 * m.up);
  for (const k of [-1, 1]) {
    g.ball(at(0.075 * k, 0.065, 0.062), [0.044, 0.032 + 0.01 * m.up, 0.022], { c: mul(C.plum, 0.2), mat: MAT.earth, seg: 6, rim: 0 });
    g.ball(at(0.075 * k, 0.06, 0.08), 0.0135, { c: mul(C.ember, 1.9), mat: MAT.wax, glow: 1.2, seg: 4, rim: 0 });
  }
  g.ball(at(0, -0.115, 0.05), [0.042, 0.02 + 0.055 * mth, 0.022], { c: mul(C.plum, 0.2), mat: MAT.earth, seg: 7, rim: 0 });
  // What it blows in your eyes.
  const out = max(m.cast, m.hit);
  if (out > 0.04) for (let i = 0; i < 16; i++) {
    const life = frac(t * 1.3 + rnd(i, 10));
    const e = bloom(life) * out;
    const p = add(at(0, -0.09, 0.05), [1.15 * life, 0.3 * (rnd(i, 11) - 0.5) * life - 0.1 * life, 0.35 * (rnd(i, 12) - 0.5) * life]);
    if (i % 5 === 0) g.ball(p, 0.016 * e + 0.0005, { c: mul(C.ember, 1.9), mat: MAT.wax, glow: 1.3, seg: 4, rim: 0 });
    else fleck(g, p, 0.06 * e, 0.035 * e, C.bone, MAT.earth, 0.18, 1.57 + 0.4 * sin(i));
  }
  // It leaves a ring where it stands.
  rings(g, [0, 0.03, 0], 0.12, 0.62, t * 0.5, 0.3 + 0.4 * m.up, C.dust, 2, 0.8);
  g.light(add(core(0.55), [0.15, 0, 0.5]), 1.6, mul(mixc(C.ember, C.bone, 0.35), 0.75 + 0.4 * out));
};

// ---------------------------------------------------------------- the Ring-stone

/** One stone out of the ring, smooth, walking from corner to corner. Somebody's hand is still in it. */
const ringstone: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  // As you shift a wardrobe: tip it on one corner, bring the other round.
  const step = wind(5, 1.5 * (1 - cov) * (1 - 0.8 * m.up), a);
  const rock = 0.035 * sin(step) * (1 - 0.9 * cov);
  g.turn(-0.55 + 0.13 * cos(step) * (1 - cov) + 0.12 * m.hit);
  const tilt = rock + 0.11 * m.up - 0.44 * m.hit;
  const O: P3 = [(tilt > 0 ? -1 : 1) * -0.02 + 0.16 * m.hit - 0.06 * m.up, 0.02 + 0.34 * abs(rock) - 0.05 * cov, 0];
  const T = tipped(O, tilt);
  const H = 1.88;
  // Weathered: fat in the middle, drawn in at the foot, its head worn to a slant.
  const w = (v: number): [number, number] => prof([[0, 0.34, 0.22], [0.14, 0.4, 0.26], [0.45, 0.42, 0.27], [0.78, 0.36, 0.235], [0.93, 0.25, 0.17], [1, 0.07, 0.05]], v) as unknown as [number, number];
  const mid = (v: number): number => 0.035 * sin(v * 4 + 0.5) + 0.05 * v * v;
  const at = (v: number, q: number, off = 0): P3 => {
    const [f, s] = w(v);
    // Four-sided once, a very long time ago: the corners are only a suggestion.
    const k = 1 + 0.12 * cos(q * 4 + Math.PI) + 0.022 * sin(q * 7 + v * 11);
    return T(mid(v) + cos(q) * (f * k + off), v * H + 0.05 * cos(q) * v * v * v, sin(q) * (s * k + off));
  };
  const face = (q: number, v: number): RGB => {
    const lichen = sin(q * 5 + 1) * sin(v * 17 + q * 3) > 0.7;
    const vein = abs(sin(v * 9 + q * 1.4)) < 0.05;
    const c = mixc(mixc(C.dust, C.slate, 0.2 + 0.2 * sin(q * 3)), C.bone, ramp(0.1, 0.5, cos(q - 2.3)) * 0.6 + 0.12);
    return mul(lichen ? mixc(c, C.sage, 0.55) : vein ? mul(c, 0.72) : c, 0.86);
  };
  sheet(g, (u, v) => at(1 - v, -u * TAU), 26, 18, { c: (u, v) => face(-u * TAU, 1 - v), mat: MAT.stone, rim: 1.2 });
  g.ball(T(mid(1), H * 0.985), [0.1, 0.035, 0.07], { c: mul(C.bone, 0.8), mat: MAT.stone, seg: 7 });
  // The hollow, at shoulder height, on the side that comes first: five fingers and a palm, and it is warm in there.
  const glow = clamp(0.38 + 0.1 * sin(t * 1.2) + 0.65 * m.up + 0.75 * m.cast + 0.3 * m.hit - 0.12 * cov);
  const hq = 1.32;
  const hv = 0.68;
  const pt = (x: number, y: number, off = 0.004): P3 => at(hv + y / H, hq - x / 0.3, off);
  const gold = (k: number): RGB => mul(mixc(C.gold, C.paper, 0.35 * glow), k * (0.65 + 1.25 * glow));
  const pad = (x: number, y: number, rx: number, ry: number, n: number, k: number): void => sheet(g, (u, v) => pt(x + cos(u * TAU) * rx * v, y + sin(u * TAU) * ry * v, 0.003 + 0.002 * n), 10, 2, { c: (_u, v) => gold(k * (1.1 - 0.45 * v)), mat: MAT.wax, glow: (0.35 + 1.0 * glow) * k, rim: 0 });
  pad(0, -0.02, 0.115, 0.125, 0, 0.42);
  pad(0, -0.02, 0.078, 0.088, 1, 1);
  for (let i = 0; i < 5; i++) {
    const q = [2.55, 1.98, 1.62, 1.26, 0.92][i];
    const L = [0.125, 0.185, 0.2, 0.185, 0.15][i];
    const b0 = 0.06;
    g.tube(line(4, (v) => pt(cos(q) * lerp(b0, L, v), -0.02 + sin(q) * lerp(b0, L, v), 0.006)), [0.019, 0.021, 0.02, 0.018, 0.008], { c: (_u, v) => gold(1 - 0.25 * v), mat: MAT.wax, seg: 5, glow: 0.35 + 1.0 * glow, rim: 0 });
  }
  g.light(add(pt(0, 0, 0.3), [0, 0, 0.1]), 1.7, mul(C.gold, 0.35 + 1.5 * glow));
  // Cast, it lays the hand on you.
  if (m.cast > 0.03) for (let i = 0; i < 3; i++) {
    const life = frac(t * 0.65 + i / 3);
    const e = bloom(life) * m.cast;
    const c: P3 = add(pt(0, 0, 0.1), [0.3 + 1.0 * life, -0.12 * life, 0.1]);
    const S = 0.7 + 1.1 * life;
    for (let k = 0; k < 5; k++) {
      const q = [2.55, 1.98, 1.62, 1.26, 0.92][k];
      const L = [0.125, 0.185, 0.2, 0.185, 0.15][k] * S;
      g.tube([add(c, [0.15 * cos(q) * 0.06, 0, -cos(q) * 0.06 * S]), add(c, [0, sin(q) * L * 0.6, -cos(q) * L * 0.6]), add(c, [0, sin(q) * L, -cos(q) * L])], [0.02 * e, 0.018 * e, 0.004 * e], { c: mul(C.gold, 1.6 * e), mat: MAT.wax, seg: 5, glow: 1.2 * e, rim: 0 });
    }
    g.ball(c, [0.02 * e + 0.0005, 0.08 * S * e + 0.0005, 0.07 * S * e + 0.0005], { c: mul(C.gold, 1.4 * e), mat: MAT.wax, seg: 6, glow: 1.0 * e, rim: 0 });
  }
  // Turf still round its foot, and what it grinds up on the way.
  for (let i = 0; i < 14; i++) {
    const q = (i / 14) * TAU;
    const o = at(0.015, q, 0.02);
    const k = 0.02 * sin(t * 2.1 + i) - 0.05 * a.wind;
    g.strip([[o[0], 0, o[2]], [o[0] + cos(q) * 0.03 + k * 0.5, 0.08, o[2] + sin(q) * 0.03], [o[0] + cos(q) * 0.06 + k, 0.13 + 0.06 * rnd(i, 1), o[2] + sin(q) * 0.05]], [0.05, 0.035, 0.002], [-sin(q) + 0.3, 0, cos(q)], { c: mul(mixc(C.sage, C.teal, rnd(i, 2)), 0.85), mat: MAT.leaf, rim: 0.3 });
  }
  const grind = clamp(0.25 * abs(cos(step)) + m.hit + 0.6 * m.up);
  for (let i = 0; i < 7; i++) {
    const life = frac(t * 0.9 + rnd(i, 3));
    const q = rnd(i, 4) * TAU;
    g.ball([O[0] + cos(q) * (0.4 + 0.2 * life), 0.02 + 0.16 * bloom(life) * rnd(i, 5), sin(q) * (0.28 + 0.16 * life)], 0.018 * bloom(life) * grind + 0.0005, { c: C.dust, mat: MAT.stone, seg: 4 });
  }
};

// ---------------------------------------------------------------- the Scatterer

/** On the hilltop with its arms flung out, and ash going from both hands. */
const scatterer: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cov = guard(a, 4);
  // Broad on to us, so both arms are seen.
  g.turn(0.92 - 0.5 * m.hit - 0.3 * m.up);
  const lean = 0.0 - 0.05 * m.up + 0.2 * m.hit - 0.05 * m.cast;
  const gale = 0.35 + a.wind;
  const cloth = (u: number, v: number): RGB => mul(mixc(mixc(C.dust, C.bone, u > 0.42 && u < 0.86 ? 0.5 : 0.1), C.slate, 0.5 * v), 0.84 + 0.07 * sin(u * 44 + v * 12));
  boots(g, 0.1 + 0.2 * m.hit, -0.08, 0.5, 0.11, { c: mul(C.slate, 0.9), mat: MAT.cloth }, { c: mul(C.brass, 0.5), mat: MAT.wood });
  const d = drape(g, a, { top: 1.44, hem: 0.25, lean, stops: [[0, 0.09, 0.11], [0.1, 0.14, 0.2], [0.4, 0.145, 0.17], [0.45, 0.15, 0.175], [1, 0.28, 0.31]], blow: 1.4 }, { c: cloth, mat: MAT.cloth, seg: 22, fold: 0.16 });
  g.tube(line(14, (v) => d.on(0.43, v * TAU, 0.012)), [0.02], { c: mul(C.brass, 0.8), mat: MAT.cloth, seg: 5 }, false);
  // The urn on the cord, open. The lid is off, and has been for some time.
  const ur = d.on(0.58, 0.75, 0.07);
  g.tube([add(ur, [0, 0.12, 0]), add(ur, [0, 0.09, 0]), add(ur, [0, 0.03, 0]), add(ur, [0, -0.06, 0]), add(ur, [0, -0.1, 0])], [0.05, 0.036, 0.075, 0.062, 0.035], { c: (_u, v) => mul(mixc(C.ember, C.plum, 0.45), abs(v - 0.5) < 0.09 ? 1.0 : 0.65), mat: MAT.stone, seg: 9 });
  g.ball(add(ur, [0, 0.115, 0]), [0.04, 0.014, 0.04], { c: mul(C.ember, 1.3), mat: MAT.wax, seg: 6, glow: 0.7, rim: 0 });
  // The cloak, up off its shoulders and streaming.
  sheet(g, (u, v) => {
    const q = lerp(-2.0, 2.0, u) + Math.PI;
    const o = add(d.mid(0.02), [cos(q) * 0.11, 0.02, sin(q) * 0.2]);
    return add(o, [-(0.1 + 0.42 * gale) * v * (0.4 + v) + 0.05 * sin(t * 4.6 - v * 6 + u * 5) * v * min(1.5, gale), -0.98 * v * (1 - 0.2 * gale * v) + 0.04 * sin(t * 3.7 + u * 7 - v * 5) * v, sin(q) * 0.18 * v]);
  }, 12, 8, { c: (u, v) => mul(mixc(mixc(C.slate, C.dust, 0.55), C.ember, v > 0.93 ? 0.4 : 0), 0.85 + 0.12 * sin(u * 26)), mat: MAT.cloth, rim: 1.1 });
  // A deep hood and two coals.
  const nk = d.mid(0);
  const hd = add(nk, [0.03 + 0.03 * m.hit, 0.175 - 0.03 * m.up + 0.02 * m.cast, 0]);
  const T = tipped(hd, -0.06 - 0.25 * m.up + 0.2 * m.cast - 0.12 * cov);
  g.ball(T(0.02, -0.005), [0.095, 0.125, 0.09], { c: mul(C.plum, 0.16), mat: MAT.skin, seg: 8, rim: 0 });
  for (const s of [-1, 1]) g.ball(T(0.108, 0.012, s * 0.036), 0.0125, { c: mul(C.ember, 2.0), mat: MAT.wax, glow: 1.2, seg: 5, rim: 0 });
  g.ball(T(-0.012, 0.015), [0.152, 0.18, 0.148], { c: (u, v) => mul(cloth(u, v * 0.4), 1.08), mat: MAT.cloth, seg: 14, rim: 1.2 }, (n) => !(n[0] > 0.46 && abs(n[2]) < 0.7 && n[1] < 0.72));
  g.tube([T(-0.08, 0.13), T(-0.17, 0.15), add(T(-0.27, 0.11), [-0.05 * gale, 0.02 * sin(t * 3), 0])], [0.075, 0.04, 0.004], { c: mul(mixc(C.dust, C.bone, 0.3), 0.85), mat: MAT.cloth, seg: 8 });
  // Arms flung out. One goes back into the cloak for more, and comes out and over.
  for (const s of [-1, 1]) {
    const lead = s > 0 ? 1 : 0;
    const fetch = m.up * lead;
    const wide: P3 = [0.05 + 0.02 * sin(t * 1.1 + s), 1.5 + 0.03 * sin(t * 1.3 + s * 2) + 0.14 * m.cast, s * 0.66];
    const purse: P3 = [ur[0] + 0.02, ur[1] + 0.14, ur[2] + 0.02];
    const thrown: P3 = [0.62, 1.2, 0.18];
    const shield: P3 = [0.26, 1.2, s * 0.1];
    let h = mix3(wide, purse, fetch);
    h = mix3(h, thrown, clamp(m.hit) * lead);
    h = mix3(h, shield, cov);
    const o = add(d.mid(0.09), [0, 0.01, s * 0.18]);
    const el = joint(o, h, 0.31, 0.31, [-0.4, -0.7, s * 0.2]);
    const w = mix3(el, h, 0.72);
    g.tube([o, mix3(o, el, 0.6), el, w], [0.064, 0.068, 0.078, 0.1], { c: (u, v) => cloth(u, v * 0.5), mat: MAT.cloth, seg: 10, fold: 0.15, folds: 5 });
    // The sleeve hangs open, and the wind has it.
    g.strip(line(4, (v) => add(w, [-0.24 * gale * v * (0.4 + v), -0.05 - 0.24 * v + 0.03 * sin(t * 4.2 - v * 5 + s), -s * 0.03 * v])), [0.17, 0.17, 0.14, 0.09, 0.004], [0.35, 0, s], { c: mul(mixc(C.dust, C.slate, 0.4), 0.85), mat: MAT.cloth, rim: 0.7 });
    g.tube([el, h], [0.034, 0.025], { c: mul(C.bone, 0.65), mat: MAT.skin, seg: 6 });
    hand(g, h, s > 0 && m.hit > 0.3 ? [1, 0, 0] : [0.1, 0.35, s], 0.7 * (1 - fetch), mul(mixc(C.bone, C.dust, 0.25), 0.95), 0.038);
    // What leaves it: out, over in an arc, and gone down the wind.
    const k = (1 - fetch) * (1 - 0.8 * cov) * (0.75 + 0.6 * m.cast + (lead ? 0.6 * m.hit : 0));
    const go = lead ? m.hit : 0;
    for (let i = 0; i < 18; i++) {
      const life = frac(t * (0.55 + 0.2 * rnd(i, 1)) + rnd(i, 2 + s));
      const e = bloom(life) * k * (0.6 + 0.6 * rnd(i, 3));
      const x = -(0.32 + 0.5 * gale) * life * (0.6 + 0.6 * rnd(i, 4)) * (1 - 1.9 * go) * (1 - 1.9 * clamp(m.cast)) + 0.06 * sin(life * 9 + i);
      const p = add(h, [x, 0.03 + 0.42 * life - 0.72 * life * life + 0.12 * (rnd(i, 5) - 0.5) * life, s * (0.1 + 0.24 * life) * (1 - go)]);
      if (i % 5 === 0) g.ball(p, 0.019 * e + 0.0004, { c: mul(C.ember, 1.9), mat: MAT.wax, glow: 1.2, seg: 4, rim: 0 });
      else fleck(g, p, 0.085 * e, 0.07 * e, mul(mixc(C.bone, C.dust, rnd(i, 6)), 1.15), MAT.earth, 0.3, i + life * 4);
    }
  }
};

export const BODIES7: Record<string, { h: number; draw: Body }> = {
  thedeaf: { h: 1.98, draw: thedeaf },
  belfrybat: { h: 1.0, draw: belfrybat },
  weightgolem: { h: 2.3, draw: weightgolem },
  heronthing: { h: 2.2, draw: heronthing },
  ferryghost: { h: 1.5, draw: ferryghost },
  hedgeecho: { h: 1.2, draw: hedgeecho },
  tollbandit: { h: 1.96, draw: tollbandit },
  drowned: { h: 2.0, draw: drowned },
  letterkin: { h: 0.85, draw: letterkin },
  bellshard: { h: 1.08, draw: bellshard },
  reefgrafted: { h: 1.98, draw: reefgrafted },
  unwritten: { h: 1.55, draw: unwritten },
  brood: { h: 0.72, draw: brood },
  hearthsitter: { h: 1.1, draw: hearthsitter },
  duskvoice: { h: 2.0, draw: duskvoice },
  footing: { h: 2.35, draw: footing },
  ashwind: { h: 1.5, draw: ashwind },
  ringstone: { h: 2.2, draw: ringstone },
  scatterer: { h: 2.0, draw: scatterer },
};
