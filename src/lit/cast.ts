// The company, and whoever has been given a body on the lit page. Each is one function: a figure, a moment, a
// pose, and what to put where. The numbers are metres.

import type { FolkStyle } from '../fine';
import { MAT, P3, RGB } from './gl';
import { C, Fig, LitPose, POSE as P, PoseRow, mix3, mixc, mul, posed, wound, pendulum } from './body';
import { keep } from './cast3';

export interface Act {
  t: number;
  pose: LitPose;
  from: LitPose | null;
  k: number;
  wind: number;
  /** The lantern, 0 to 1. */
  flame: number;
  /** Ilm's hands: 0 on the book, 1 one palm out, 2 both, -1 just let go of it. */
  palms: number;
  weapon: string;
  seed: number;
  /** In stride, 0 to 1, and where in it. */
  going: number;
  phase: number;
  /** In a fight: what is worn at the belt on the road is in the hand. */
  armed?: boolean;
  /** What a boss's fight has done to it (layers left, names on it, chimes counted), and how much of it is left. */
  state?: Record<string, number>;
  hp?: number;
  /** Townsfolk: what they wear and carry. */
  style?: FolkStyle;
}

export type Poses = Partial<Record<LitPose, PoseRow>> & { idle: PoseRow };
export type Body = (g: Fig, a: Act) => void;

const dir = (deg: number, s = 0): P3 => {
  const r = (deg * Math.PI) / 180;
  const c = Math.sqrt(1 - s * s);
  return [Math.cos(r) * c, Math.sin(r) * c, s];
};
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Where the chest is once the body has leaned and dropped. */
const chest = (r: PoseRow, y: number): P3 => [r[P.lean] * (y / 1.4) ** 1.5, y - r[P.drop] * Math.min(1, y), 0];
const breath = (a: Act, d = 0): number => Math.sin(a.t * 1.7 + a.seed) * 0.008 + d;
/** How far into a pose the body is, 0 to 1: coming on as it is taken up, and going off again as it is left. */
const into = (a: Act, p: LitPose): number => (a.pose === p ? a.k : a.from === p ? 1 - a.k : 0);

/** A long garment from the shoulders to the hem, leaning with the body and blown by the wind. */
function robe(g: Fig, a: Act, r: PoseRow, o: { top: number; hem: number; sh: [number, number]; waist: [number, number]; foot: [number, number]; c: Parameters<Fig['tube']>[2]['c']; mat: number; fold?: number; folds?: number; sway?: number; belt?: number }): void {
  const pts: P3[] = [];
  const rad: Array<[number, number]> = [];
  const n = 9;
  const step = (r[P.ff] + r[P.bf]) * 0.5;
  for (let i = 0; i <= n; i++) {
    const v = i / n;
    const y = o.top + (o.hem - o.top) * v;
    const c = chest(r, y);
    const w = v * v;
    pts.push([c[0] + step * w - (a.wind * 0.16 + Math.sin(a.t * 1.9 + v * 3 + a.seed) * 0.018 + Math.sin(a.t * 5.2 - v * 7 + a.seed) * 0.024 * Math.min(1.4, Math.abs(a.wind))) * w * (o.sway ?? 1), Math.max(o.hem * 0.6, c[1]), Math.sin(a.t * 1.3 + a.seed) * 0.012 * w]);
    const b = o.belt ?? 0.38;
    const k = v < b ? v / b : (v - b) / (1 - b);
    const e = k * k * (3 - 2 * k);
    const A = v < b ? o.sh : o.waist;
    const B = v < b ? o.waist : o.foot;
    const stride = Math.abs(r[P.ff] - r[P.bf]) * 0.35 * w;
    rad.push([A[0] + (B[0] - A[0]) * e + stride, A[1] + (B[1] - A[1]) * e]);
  }
  // Close over the shoulders so it hangs from a neck and not a pipe.
  const top = pts[0];
  pts.unshift([top[0], top[1] + 0.055, 0]);
  rad.unshift([o.sh[0] * 0.55, o.sh[1] * 0.5]);
  g.tube(pts, rad, { c: o.c, mat: o.mat, fold: o.fold ?? 0.13, folds: o.folds ?? 9, seg: 30 }, false);
}

export function face(g: Fig, h: P3, o: { c?: RGB; eye?: RGB; r?: number; glow?: number } = {}): void {
  const r = o.r ?? 0.1;
  g.ball(h, [r * 0.95, r * 1.22, r * 0.9], { c: o.c ?? C.bone, mat: MAT.skin, g: 0.75 });
  for (const s of [-1, 1]) g.ball([h[0] + r * 0.82, h[1] + r * 0.12, h[2] + s * r * 0.38], [0.012, 0.016, 0.014], { c: o.eye ?? C.ink, mat: MAT.skin, glow: o.glow ?? 0, seg: 5, rim: 0 });
  g.ball([h[0] + r * 0.98, h[1] - r * 0.18, h[2]], [0.018, 0.026, 0.014], { c: o.c ?? C.bone, mat: MAT.skin, seg: 5, g: 0.7 });
}

/** A hood: a ball open at the front, drawn to a point at the crown, dark inside. */
function hood(g: Fig, h: P3, c: Parameters<Fig['tube']>[2]['c'], mat: number, eyes: RGB, o: { point?: number; r?: number } = {}): void {
  const R = o.r ?? 0.155;
  const pt = o.point ?? 0.55;
  g.ball(h, [R * 1.02, R * 1.28, R], { c, mat, seg: 16 }, (n) => !(n[0] > 0.62 && n[1] < 0.62 && n[1] > -0.8), (n) => {
    // A soft crown that falls back and down behind the head, never a peak.
    const up = Math.max(0, n[1]);
    const back = Math.max(0, -n[0]);
    return [n[0] - back * (0.35 + pt * 0.5) - up * up * 0.12, n[1] * (1 - up * up * 0.14) - back * back * 0.22, n[2]];
  });
  g.ball([h[0] + 0.01, h[1] - 0.01, h[2]], [R * 0.82, R * 1.02, R * 0.84], { c: C.black, mat: MAT.cloth, seg: 9, rim: 0 });
  for (const s of [-1, 1]) g.ball([h[0] + R * 0.86, h[1] + 0.012, h[2] + s * 0.042], [0.013, 0.017, 0.016], { c: mul(eyes, 2.2), mat: MAT.skin, glow: 1.9, seg: 6, rim: 0 });
}

function sword(g: Fig, hand: P3, d: P3, side: P3, a: Act): void {
  const lit = a.weapon === 'sera1' || a.weapon === 'sera2';
  g.rod([add(hand, d, -0.11), add(hand, d, 0.05)], 0.014, { c: C.brass, mat: MAT.wood });
  g.ball(add(hand, d, -0.13), 0.022, { c: C.gold, mat: MAT.metal, seg: 6 });
  g.rod([add(add(hand, d, 0.06), side, -0.1), add(add(hand, d, 0.06), side, 0.1)], 0.014, { c: C.brass, mat: MAT.metal });
  const pts: P3[] = [];
  const w: number[] = [];
  for (let i = 0; i <= 8; i++) {
    pts.push(add(hand, d, 0.08 + (i / 8) * 1.02));
    w.push(i === 8 ? 0.004 : 0.052 - i * 0.002);
  }
  g.strip(pts, w, side, { c: (_u, v) => mixc(C.frost, lit ? C.gold : C.paper, v), mat: MAT.metal, glow: lit ? 0.5 : 0.22, g: 0.8 });
}

/** The same sword, put up: in its sheath, hung from the belt on the side she is seen from. It goes where her hips go. */
function sheathed(g: Fig, w: P3, a: Act): void {
  const d = dir(-122 + 2.5 * Math.sin(a.phase * 2) * a.going, 0.13);
  const side = dir(-122 - 90);
  const top: P3 = [w[0] + 0.075, w[1] + 0.015, 0.235];
  const leather = (_u: number, v: number): RGB => (v < 0.09 || v > 0.93 || (v > 0.24 && v < 0.29) ? C.gold : mul(mixc(C.slate, C.brass, 0.42), 1.25));
  g.tube([top, add(top, d, 0.08), add(top, d, 0.5), add(top, d, 0.92), add(top, d, 1.0)], [[0.03, 0.022], [0.032, 0.022], [0.029, 0.02], [0.024, 0.018], [0.008, 0.008]], { c: leather, mat: MAT.metal, seg: 9, g: 0.75 });
  // Two straps to the belt, and what stands out of the top of it.
  for (const k of [0.05, 0.26]) g.rod([add(top, d, k), [w[0] - 0.02 - k * 0.42, w[1], 0.19]], 0.011, { c: C.brass, mat: MAT.coat });
  g.rod([add(add(top, d, -0.02), side, -0.085), add(add(top, d, -0.02), side, 0.085)], 0.014, { c: C.brass, mat: MAT.metal });
  g.rod([add(top, d, -0.03), add(top, d, -0.17)], 0.014, { c: C.brass, mat: MAT.wood });
  g.ball(add(top, d, -0.19), 0.022, { c: C.gold, mat: MAT.metal, seg: 6 });
}

function lantern(g: Fig, p: P3, a: Act): void {
  const f = a.flame;
  // It swings from the ring in her hand: behind when she sets off, on past when she stops, and off the wind.
  const th = pendulum(0, g, p, a, 0.24);
  const sn = Math.sin(th);
  const cn = Math.cos(th);
  const at = (dy: number): P3 => [p[0] - sn * dy, p[1] + dy * cn, p[2]];
  g.rod([p, at(-0.05)], 0.006, { c: C.brass, mat: MAT.metal });
  // (Behind glass: the wind gets to it only a little.)
  const gut = Math.min(1, Math.abs(a.wind)) * (0.5 + 0.5 * Math.sin(a.t * 21) * Math.sin(a.t * 12.7 + 1));
  g.tube([at(-0.02), at(-0.05), at(-0.07)], [0.012, 0.055, 0.075], { c: C.brass, mat: MAT.metal, seg: 8, g: 0.7 });
  g.tube([at(-0.25), at(-0.27), at(-0.29)], [0.066, 0.075, 0.066], { c: C.brass, mat: MAT.metal, seg: 8, g: 0.7 });
  for (let i = 0; i < 4; i++) {
    const q = (i / 4) * Math.PI * 2 + 0.6;
    const e: P3 = [Math.cos(q) * 0.066, 0, Math.sin(q) * 0.066];
    g.rod([add(at(-0.07), e), add(at(-0.25), e)], 0.007, { c: C.brass, mat: MAT.metal });
  }
  if (f > 0) {
    const b = (0.6 + 0.4 * Math.sin(a.t * 11 + 1) * 0.12 + 0.4) * (1 - 0.2 * gut);
    g.ball(at(-0.165), [0.036, 0.066 * (0.7 + f * 0.4), 0.036], { c: mul(mixc(C.gold, C.paper, 0.3), 2.0 * b), mat: MAT.wax, glow: 2.4 * (0.4 + f * 0.6), seg: 8, rim: 0 });
    g.light(at(-0.16), 1.9 + f * 2.2, mul([1.0, 0.62, 0.26], (0.9 + 2.3 * f) * b));
  }
}

// ---------------------------------------------------------------- Sera

/** Sera's cloak: the blue of the hour the lamps are lit. */
const CLOAK: RGB = [0.20, 0.27, 0.56];
const SERA: Poses = {
  //        lean  drop  tw    ff    bf    near hand            far hand              nod  weapon
  idle:   [0.02, 0.0, 0.0,  0.06, -0.06, 0.34, 1.02, 0.17,  -0.27, 0.90, -0.10,  0.0,  88],
  guard:  [-0.03, 0.07, 0.15, 0.20, -0.16, 0.24, 1.12, 0.24,  0.34, 1.12, -0.04,  0.0,  40],
  windup: [-0.13, 0.05, -0.5, 0.18, -0.20, 0.32, 1.05, 0.22,  -0.30, 1.62, -0.05,  0.0, 128],
  strike: [0.30, 0.12, 0.45, 0.42, -0.36, -0.10, 1.12, 0.26,  0.72, 1.06, 0.02,  0.05, -14],
  cast:   [-0.04, 0.0, 0.1, 0.12, -0.10, 0.40, 1.78, 0.18,  -0.27, 0.92, -0.08,  -0.06, 86],
  walk:   [0.06, 0.0, 0.0,  0.06, -0.06, 0.34, 1.02, 0.17,  -0.20, 0.86, -0.10,  0.0,  110],
};
/** In a fight she waits with the blade up in front of her, past the lantern, where it can be seen. */
const DRAWN: Poses = { ...SERA, idle: [0.0, 0.03, 0.0,  0.16, -0.16, 0.26, 1.00, 0.20,  0.36, 1.12, -0.14,  0.0,  62] };
export const sera: Body = (g, a) => {
  const r = posed(a.armed ? DRAWN : SERA, a.pose, a.from, a.k);
  const b = breath(a);
  stride(r, a, 0.26);
  g.turn(0.62 + r[P.twist] * 0.5);
  // The robe under the cloak, trimmed in bone where it opens, and boots.
  g.boot([r[P.ff], lift(a, 0), 0.10], { c: C.dust, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth });
  g.boot([r[P.bf], lift(a, 1), -0.10], { c: C.dust, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth });
  robe(g, a, r, { top: 1.44 + b, hem: 0.16, sh: [0.125, 0.19], waist: [0.15, 0.185], foot: [0.27, 0.31], c: (u, v) => {
    // u 0.5 is straight ahead: the dark of the robe between two bone edges.
    const d = Math.abs(((u + 0.0 + 1) % 1) - 0.5) * 2;
    const front = 1 - d;
    if (front < 0.045 + v * 0.06) return mul(C.slate, 1.1);
    if (front < 0.075 + v * 0.07) return C.paper;
    return mixc(CLOAK, C.lilac, 0.18 + 0.16 * Math.sin(v * 7));
  }, mat: MAT.script, fold: 0.15, folds: 10 });
  const w = chest(r, 0.98);
  g.tube([[w[0], w[1] + 0.02, 0], [w[0], w[1] - 0.02, 0]], [[0.166, 0.202]], { c: C.gold, mat: MAT.metal, seg: 18, g: 0.7 }, false);
  // The mantle over her shoulders.
  const n = chest(r, 1.5);
  g.tube([[n[0], n[1] + 0.03, 0], [n[0], n[1] - 0.04, 0], [n[0] - 0.01, n[1] - 0.15, 0], [n[0] - 0.02, n[1] - 0.27, 0]], [[0.08, 0.085], [0.15, 0.2], [0.185, 0.25], [0.2, 0.27]], { c: (_u, v) => (v > 0.9 ? C.gold : mixc(CLOAK, C.lilac, 0.4)), mat: MAT.script, fold: 0.1, folds: 7, seg: 24 }, false);
  const h: P3 = [n[0] + 0.035 + r[P.nod], n[1] + 0.155 + b, 0];
  hood(g, h, (_u, v) => mixc(CLOAK, C.lilac, 0.25 + 0.2 * v), MAT.script, C.gold, { point: 0.5 });
  const near: P3 = [r[P.nf] + n[0] * 0.4, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + n[0] * 0.4, r[P.ay] + b, r[P.as]];
  const slv = { c: mixc(CLOAK, C.lilac, 0.35), mat: MAT.script } as const;
  g.arm([n[0], n[1] - 0.09, 0.2], near, slv, { cuff: 0.035, skin: C.bone });
  g.arm([n[0], n[1] - 0.09, -0.2], far, slv, { cuff: 0.035, skin: C.bone, hint: [-0.6, -0.8, -0.3] });
  if (a.armed || (a.pose !== 'idle' && a.pose !== 'walk')) sword(g, far, dir(r[P.wt]), dir(r[P.wt] - 90), a);
  else sheathed(g, w, a);
  lantern(g, [near[0], near[1] - 0.01, near[2]], a);
};

/**
 * The legs keep time with the ground: the phase comes from how far they have walked, so a foot that is down stays
 * where it was put. The far arm swings against the legs, and the body rises over each step and leans into it.
 */
export function stride(r: PoseRow, a: Act, n: number): void {
  const g = a.going;
  if (g < 0.004) return;
  const s = Math.sin(a.phase);
  r[P.ff] += (s * n - r[P.ff]) * g;
  r[P.bf] += (-s * n - r[P.bf]) * g;
  r[P.af] += -s * n * 0.55 * g;
  r[P.ay] += Math.abs(s) * 0.03 * g;
  r[P.nf] += s * n * 0.12 * g;
  r[P.lean] += 0.05 * g;
  r[P.drop] += (0.5 - 0.5 * Math.cos(a.phase * 2)) * 0.03 * g;
}
/** A foot is lifted while it swings forward: the front one as the phase falls, the back one half a turn on. */
export const lift = (a: Act, i: number): number => Math.max(0, Math.cos(a.phase + i * Math.PI)) * 0.085 * a.going;

// ---------------------------------------------------------------- Bryn

const BRYN: Poses = {
  idle:   [0.03, 0.02, 0.0, 0.16, -0.14, 0.36, 1.08, 0.20, -0.14, 0.82, -0.28, 0.0, 88],
  guard:  [0.0, 0.10, 0.1, 0.22, -0.22, 0.34, 1.22, 0.20, 0.26, 0.92, -0.16, 0.0, 52],
  windup: [-0.16, 0.06, -0.4, 0.20, -0.24, 0.02, 1.30, 0.22, -0.26, 1.18, -0.10, 0.0, 118],
  strike: [0.34, 0.14, 0.4, 0.46, -0.34, 0.66, 1.05, 0.12, 0.26, 1.0, 0.0, 0.03, -4],
  cast:   [-0.05, 0.0, 0.0, 0.16, -0.14, 0.34, 1.08, 0.22, 0.30, 1.72, -0.22, -0.05, 88],
  walk:   [0.05, 0.0, 0.0, 0.1, -0.1, 0.30, 1.05, 0.22, -0.12, 0.82, -0.28, 0.0, 88],
};
export const bryn: Body = (g, a) => {
  const r = posed(BRYN, a.pose, a.from, a.k);
  const b = breath(a);
  stride(r, a, 0.26);
  g.turn(0.6 + r[P.twist] * 0.5);
  for (const [f, s, i] of [[r[P.ff], 1, 0], [r[P.bf], -1, 1]])
    g.leg([0, 0.78 - r[P.drop], s * 0.12], [f, lift(a, i), s * 0.14], { c: C.dust, mat: MAT.cloth }, { c: mixc(C.slate, C.brass, 0.25), mat: MAT.coat }, 0.105);
  // The oilskin: heavy, shut down the front, salt dried white along the hem.
  robe(g, a, r, { top: 1.36 + b, hem: 0.56, sh: [0.165, 0.25], waist: [0.225, 0.275], foot: [0.26, 0.32], belt: 0.55, c: (u, v) => {
    const d = Math.abs(u - 0.5);
    if (v > 0.93) return mixc(C.paper, C.brass, 0.25);
    if (d < 0.012) return mul(C.brass, 0.25);
    return mixc(C.brass, C.gold, 0.25 + 0.3 * Math.sin(u * 30 + v * 4) ** 2);
  }, mat: MAT.coat, fold: 0.05, folds: 7, sway: 0.5 });
  const n = chest(r, 1.42);
  for (let i = 0; i < 4; i++) {
    const q = chest(r, 1.26 - i * 0.14);
    g.ball([q[0] + 0.2 + i * 0.012, q[1], 0.02], 0.016, { c: C.paper, mat: MAT.skin, seg: 5 });
  }
  g.tube([[n[0], n[1] - 0.06, 0], [n[0], n[1] + 0.05, 0]], [[0.12, 0.15], [0.1, 0.115]], { c: mixc(C.brass, C.gold, 0.3), mat: MAT.coat, seg: 14 }, false);
  const h: P3 = [n[0] + 0.03 + r[P.nod], n[1] + 0.16 + b, 0];
  face(g, h, { c: mixc(C.bone, C.rose, 0.12), r: 0.112, eye: C.slate });
  g.ball([h[0] + 0.095, h[1] - 0.035, 0.05], [0.02, 0.02, 0.025], { c: C.rose, mat: MAT.skin, seg: 5 });
  // Knit cap with its folded band, hair under it.
  g.ball([h[0] - 0.015, h[1] + 0.075, 0], [0.128, 0.115, 0.125], { c: C.sage, mat: MAT.cloth, seg: 12 }, (q) => q[1] > -0.15);
  g.tube([[h[0] - 0.012, h[1] + 0.045, 0], [h[0] - 0.012, h[1] + 0.095, 0]], [0.134, 0.136], { c: C.teal, mat: MAT.cloth, seg: 16 }, false);
  g.ball([h[0] - 0.02, h[1] + 0.2, 0], 0.03, { c: C.paper, mat: MAT.cloth, seg: 6 });
  g.ball([h[0] - 0.07, h[1] - 0.04, 0], [0.07, 0.1, 0.1], { c: mixc(C.brass, C.bone, 0.3), mat: MAT.hair, seg: 9 });
  const near: P3 = [r[P.nf] + n[0] * 0.5, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + n[0] * 0.5, r[P.ay] + b, r[P.as]];
  const slv = { c: mixc(C.brass, C.gold, 0.35), mat: MAT.coat } as const;
  const skin = mixc(C.bone, C.rose, 0.15);
  g.arm([n[0], n[1] - 0.12, 0.25], near, slv, { r: 0.082, cuff: 0.012, skin, palm: 0.055 });
  g.arm([n[0], n[1] - 0.12, -0.25], far, slv, { r: 0.082, cuff: 0.012, skin, palm: 0.055, hint: [-0.6, -0.8, -0.3] });
  // The boat-hook.
  const d = dir(r[P.wt]);
  const foot = add(near, d, -1.02);
  const tip = add(near, d, 0.92);
  g.rod([foot, near, tip], 0.018, { c: mixc(C.dust, C.brass, 0.6), mat: MAT.wood });
  const q = dir(r[P.wt] + 90);
  const hk: P3[] = [];
  for (let i = 0; i <= 9; i++) {
    const e = (i / 9) * Math.PI * 1.25;
    hk.push(add(add(tip, d, 0.03 + Math.sin(e) * 0.13), q, -(1 - Math.cos(e)) * 0.085));
  }
  g.rod(hk, 0.015, { c: a.weapon === 'bryn1' ? C.paper : C.frost, mat: MAT.metal, glow: 0.15 });
};

// ---------------------------------------------------------------- Linnet

const LINNET: Poses = {
  idle:   [0.02, 0.0, 0.0, 0.05, -0.05, 0.28, 1.14, 0.14, -0.10, 1.16, -0.22, 0.02, 70],
  guard:  [-0.05, 0.04, 0.1, 0.12, -0.14, 0.38, 1.36, 0.10, -0.12, 1.0, -0.20, 0.0, 60],
  windup: [-0.08, 0.02, -0.4, 0.12, -0.14, 0.26, 1.14, 0.16, -0.32, 1.52, -0.12, 0.0, 120],
  strike: [0.22, 0.05, 0.5, 0.32, -0.24, 0.10, 1.08, 0.2, 0.64, 1.34, -0.04, 0.0, 12],
  cast:   [-0.05, 0.0, 0.0, 0.10, -0.08, 0.42, 1.52, 0.10, -0.02, 1.66, -0.24, -0.04, 82],
  walk:   [0.05, 0.0, 0.0, 0.05, -0.05, 0.24, 1.1, 0.16, -0.12, 0.9, -0.2, 0.0, 70],
};
export const linnet: Body = (g, a) => {
  const r = posed(LINNET, a.pose, a.from, a.k);
  const b = breath(a);
  stride(r, a, 0.26);
  g.turn(0.66 + r[P.twist] * 0.5);
  for (const [f, s, i] of [[r[P.ff], 1, 0], [r[P.bf], -1, 1]]) g.boot([f, lift(a, i), s * 0.075], { c: C.dust, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth }, 0.06);
  robe(g, a, r, { top: 1.47 + b, hem: 0.2, sh: [0.1, 0.155], waist: [0.105, 0.125], foot: [0.2, 0.225], c: (u, v) => {
    const d = Math.abs(u - 0.5);
    if (d < 0.02 + v * 0.015) return C.frost;
    return mixc(mixc(C.slate, C.frost, 0.32), C.lilac, 0.25);
  }, mat: MAT.coat, fold: 0.1, folds: 7 });
  const w = chest(r, 1.06);
  g.tube([[w[0], w[1] + 0.015, 0], [w[0], w[1] - 0.015, 0]], [[0.122, 0.142]], { c: C.brass, mat: MAT.metal, seg: 16, g: 0.7 }, false);
  const n = chest(r, 1.5);
  g.tube([[n[0], n[1] - 0.03, 0], [n[0], n[1] + 0.045, 0]], [[0.1, 0.11], [0.062, 0.062]], { c: C.paper, mat: MAT.cloth, seg: 14 }, false);
  g.rod([[n[0], n[1], 0], [n[0] + 0.01, n[1] + 0.09, 0]], 0.04, { c: C.bone, mat: MAT.skin });
  const h: P3 = [n[0] + 0.03 + r[P.nod], n[1] + 0.175 + b, 0];
  face(g, h, { r: 0.095 });
  g.ball([h[0] - 0.03, h[1] + 0.025, 0], [0.105, 0.125, 0.105], { c: mixc(C.dust, C.lilac, 0.35), mat: MAT.hair, seg: 12 }, (q) => q[0] < 0.55 || q[1] > 0.62);
  g.ball([h[0] - 0.09, h[1] + 0.13, 0], 0.052, { c: mixc(C.dust, C.lilac, 0.35), mat: MAT.hair, seg: 8 });
  g.rod([[h[0] - 0.15, h[1] + 0.17, 0.06], [h[0] - 0.03, h[1] + 0.09, -0.06]], 0.006, { c: C.brass, mat: MAT.metal });
  for (const s of [-1, 1]) {
    const ring: P3[] = [];
    for (let i = 0; i <= 10; i++) ring.push([h[0] + 0.092, h[1] + 0.012 + Math.sin((i / 10) * Math.PI * 2) * 0.026, s * 0.038 + Math.cos((i / 10) * Math.PI * 2) * 0.028]);
    g.rod(ring, 0.0045, { c: C.gold, mat: MAT.metal, glow: 0.7 });
  }
  const near: P3 = [r[P.nf] + n[0] * 0.5, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + n[0] * 0.5, r[P.ay] + b, r[P.as]];
  const slv = { c: mixc(mixc(C.slate, C.frost, 0.35), C.lilac, 0.25), mat: MAT.coat } as const;
  g.arm([n[0], n[1] - 0.08, 0.155], near, slv, { r: 0.05, cuff: 0.012, palm: 0.038 });
  g.arm([n[0], n[1] - 0.08, -0.155], far, slv, { r: 0.05, cuff: 0.012, palm: 0.038, skin: C.dust, hint: [-0.6, -0.8, -0.3] });
  // The ledger, open when she casts, and the quill.
  const open = into(a, 'cast');
  const lb: P3 = [near[0] + 0.05, near[1] + 0.07, near[2]];
  for (const s of [-1, 1]) {
    const q = 0.12 + open * 1.0;
    g.box([lb[0] + Math.cos(q) * 0.012, lb[1], lb[2] + s * 0.02 + s * Math.sin(q) * 0.055 * open * 2], [0.012, 0.115, 0.082], { c: mul(C.brass, 0.8), mat: MAT.coat }, [Math.cos(q), 0.1, -s * Math.sin(q) * open], [0, 1, 0]);
  }
  g.box([lb[0] + 0.02, lb[1], lb[2]], [0.014, 0.105, 0.074 + open * 0.07], { c: C.paper, mat: MAT.paper, glow: 0.05 + open * 0.2, g: 0.8 });
  if (open > 0.3) g.light([lb[0] + 0.15, lb[1], lb[2]], 1.3, mul(C.frost, 0.9 * open));
  const d = dir(r[P.wt], -0.2);
  g.rod([add(far, d, -0.07), add(far, d, 0.05)], 0.005, { c: C.ink, mat: MAT.metal });
  g.strip([add(far, d, 0.05), add(far, d, 0.12), add(far, d, 0.22), add(far, d, 0.3)], [0.01, 0.045, 0.05, 0.004], dir(r[P.wt] - 90), { c: C.paper, mat: MAT.hair, glow: 0.12 });
};

// ---------------------------------------------------------------- Odalys

const ODALYS: Poses = {
  idle:   [0.02, 0.03, 0.0, 0.22, -0.20, 0.34, 0.98, 0.26, -0.18, 0.84, -0.26, 0.0, 0],
  guard:  [-0.02, 0.10, 0.1, 0.26, -0.24, 0.32, 1.12, 0.14, 0.20, 1.12, -0.12, 0.0, 0],
  windup: [-0.12, 0.08, -0.5, 0.24, -0.26, 0.08, 1.20, 0.24, -0.2, 1.0, -0.2, 0.0, 0],
  strike: [0.28, 0.12, 0.6, 0.46, -0.34, 0.78, 1.18, 0.06, -0.24, 0.9, -0.24, 0.0, 0],
  cast:   [-0.05, 0.0, 0.0, 0.22, -0.18, 0.46, 1.62, 0.16, -0.26, 0.98, -0.3, -0.05, 0],
  walk:   [0.06, 0.0, 0.0, 0.1, -0.1, 0.28, 0.98, 0.26, -0.18, 0.84, -0.26, 0.0, 0],
};
export const odalys: Body = (g, a) => {
  const r = posed(ODALYS, a.pose, a.from, a.k);
  const b = breath(a);
  stride(r, a, 0.26);
  g.turn(0.6 + r[P.twist] * 0.5);
  for (const [f, s, i] of [[r[P.ff], 1, 0], [r[P.bf], -1, 1]]) g.leg([0, 0.8 - r[P.drop], s * 0.1], [f, lift(a, i), s * 0.13], { c: mixc(C.slate, C.dust, 0.5), mat: MAT.cloth }, { c: mixc(C.brass, C.dust, 0.4), mat: MAT.coat }, 0.085);
  robe(g, a, r, { top: 1.32 + b, hem: 0.7, sh: [0.12, 0.195], waist: [0.135, 0.17], foot: [0.18, 0.215], belt: 0.6, c: (u) => (Math.abs(u - 0.5) < 0.012 ? mul(C.plum, 0.2) : mixc(C.plum, C.rose, 0.4)), mat: MAT.coat, fold: 0.05, folds: 6, sway: 0.5 });
  const w = chest(r, 0.84);
  g.tube([[w[0], w[1] + 0.02, 0], [w[0], w[1] - 0.02, 0]], [[0.165, 0.2]], { c: C.brass, mat: MAT.metal, seg: 16, g: 0.7 }, false);
  const n = chest(r, 1.36);
  const h: P3 = [n[0] + 0.03 + r[P.nod], n[1] + 0.165 + b, 0];
  face(g, h, { r: 0.1, c: mixc(C.bone, C.brass, 0.25), eye: mul(C.ember, 1.6), glow: 0.8 });
  g.ball([h[0] - 0.03, h[1] + 0.03, 0], [0.12, 0.135, 0.12], { c: mixc(C.plum, C.rose, 0.35), mat: MAT.hair, seg: 12 }, (q) => q[0] < 0.55 || q[1] > 0.6);
  g.tube([[h[0] - 0.07, h[1], 0], [h[0] - 0.09, h[1] - 0.12, 0], [h[0] - 0.08, h[1] - 0.2, 0]], [[0.08, 0.11], [0.07, 0.1], [0.03, 0.06]], { c: mixc(C.plum, C.rose, 0.3), mat: MAT.hair, seg: 10 });
  // The scarf: twice round the throat, and away on the wind.
  for (const [y, q] of [[0.03, 0.125], [0.075, 0.11]]) g.tube([[n[0], n[1] + y - 0.03, 0], [n[0] + 0.005, n[1] + y, 0], [n[0], n[1] + y + 0.03, 0]], [q * 0.85, q, q * 0.82], { c: C.ember, mat: MAT.cloth, seg: 16 }, false);
  const hot = into(a, 'cast');
  const hit = into(a, 'strike');
  const wild = 1 + a.wind + 0.7 * (hit + hot);
  // (Stepping back can still the air altogether: then it hangs, and no longer than it is.)
  const sag = 0.34 / Math.max(0.5, wild);
  const flap = wound(1, 3.1 * wild, a);
  const sc: P3[] = [];
  for (let i = 0; i <= 14; i++) {
    const v = i / 14;
    sc.push([n[0] - 0.1 - v * (0.75 + 0.35 * wild), n[1] + 0.05 - v * sag + Math.sin(flap - v * 6) * 0.075 * v * wild, -0.03 + Math.sin(a.t * 2.3 - v * 5) * 0.07 * v]);
  }
  g.strip(sc, [0.1, 0.12, 0.13, 0.13, 0.13, 0.12, 0.12, 0.11, 0.09], [0, 1, 0.25], { c: (_u, v) => mixc(C.ember, C.rose, v), mat: MAT.cloth, glow: 0.12 });
  const near: P3 = [r[P.nf] + n[0] * 0.5, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + n[0] * 0.5, r[P.ay] + b, r[P.as]];
  const slv = { c: mixc(C.plum, C.rose, 0.4), mat: MAT.coat } as const;
  // The burned arm is bandaged from the elbow, and the binding glows at the seams.
  g.arm([n[0], n[1] - 0.09, 0.19], near, { c: (_u, v) => (v > 0.5 ? (Math.sin(v * 70) > 0.55 ? mul(C.ember, 1.5) : C.paper) : mixc(C.plum, C.rose, 0.45)), mat: MAT.cloth }, { r: 0.062, skin: C.paper });
  g.arm([n[0], n[1] - 0.09, -0.19], far, slv, { r: 0.06, skin: mixc(C.bone, C.brass, 0.25), hint: [-0.6, -0.8, -0.3] });
  const big = 0.17 + 0.13 * hot + 0.07 * (hit + into(a, 'windup'));
  g.flame([near[0] + 0.02, near[1] + 0.04, near[2]], big, a.t, 3, 1.6 + big * 4, 0.75 + big, C.gold, C.ember);
};

// ---------------------------------------------------------------- Ilm

const ILM: Poses = {
  idle:   [0.10, 0.02, 0.0, 0.05, -0.05, 0.27, 1.06, 0.13, 0.24, 1.04, -0.12, 0.02, 0],
  guard:  [0.05, 0.05, 0.1, 0.08, -0.08, 0.25, 1.2, 0.1, 0.22, 1.18, -0.1, 0.0, 0],
  windup: [0.02, 0.02, -0.3, 0.08, -0.08, 0.18, 1.12, 0.16, 0.15, 1.1, -0.12, 0.0, 0],
  strike: [0.24, 0.04, 0.4, 0.16, -0.12, 0.5, 1.2, 0.1, 0.44, 1.18, -0.1, 0.05, 0],
  cast:   [0.02, 0.0, 0.0, 0.08, -0.08, 0.40, 1.02, 0.18, 0.38, 1.0, -0.18, -0.03, 0],
  walk:   [0.12, 0.02, 0.0, 0.05, -0.05, 0.27, 1.06, 0.13, 0.24, 1.04, -0.12, 0.02, 0],
};
export const ilm: Body = (g, a) => {
  const r = posed(ILM, a.pose, a.from, a.k);
  const b = breath(a);
  // Letting go of the book, one hand out, and the other: each takes a moment.
  const away = Math.max(0, keep(0, a.palms !== 0 ? 1 : 0, 13));
  const out = Math.max(0, keep(1, a.palms > 0 ? 1 : 0, 16));
  const both = Math.max(0, keep(2, a.palms > 1 ? 1 : 0, 16));
  for (const [i, to, k] of [[P.nf, 0.58, out], [P.ny, 1.34, out], [P.ns, 0.16, out], [P.af, 0.56, both], [P.ay, 1.36, both], [P.as, -0.16, both]]) r[i] += (to - r[i]) * k;
  g.turn(0.6 + r[P.twist] * 0.4);
  robe(g, a, r, { top: 1.42 + b, hem: 0.05, sh: [0.12, 0.17], waist: [0.135, 0.165], foot: [0.25, 0.27], c: (u, v) => {
    const d = u - 0.5 + (v - 0.18) * 0.9;
    if (Math.abs(d) < 0.035 && v < 0.42) return C.frost;
    return mixc(C.teal, C.sage, 0.5 + 0.3 * Math.sin(u * 12));
  }, mat: MAT.script, fold: 0.13, folds: 9 });
  const w = chest(r, 0.96);
  g.tube([[w[0], w[1] + 0.012, 0], [w[0], w[1] - 0.012, 0]], [[0.152, 0.182]], { c: C.brass, mat: MAT.metal, seg: 16, g: 0.7 }, false);
  g.rod([[w[0] + 0.15, w[1], 0.04], [w[0] + 0.17, w[1] - 0.14, 0.05], [w[0] + 0.16, w[1] - 0.26, 0.05]], 0.009, { c: C.brass, mat: MAT.cloth });
  const n = chest(r, 1.46);
  const h: P3 = [n[0] + 0.055 + r[P.nod], n[1] + 0.15 + b, 0];
  hood(g, h, mixc(C.teal, C.sage, 0.55), MAT.script, C.frost, { point: 0.35 });
  g.tube([[h[0] + 0.12, h[1] - 0.09, 0], [h[0] + 0.12, h[1] - 0.18, 0], [h[0] + 0.09, h[1] - 0.3, 0], [h[0] + 0.07, h[1] - 0.38, 0]], [[0.03, 0.055], [0.035, 0.06], [0.022, 0.04], 0.006], { c: C.paper, mat: MAT.hair, seg: 9 });
  const near: P3 = [r[P.nf] + n[0] * 0.3, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + n[0] * 0.3, r[P.ay] + b, r[P.as]];
  const slv = { c: mixc(C.teal, C.sage, 0.6), mat: MAT.script } as const;
  g.arm([n[0], n[1] - 0.09, 0.17], near, slv, { cuff: 0.055 });
  g.arm([n[0], n[1] - 0.09, -0.17], far, slv, { cuff: 0.055, hint: [-0.6, -0.8, -0.3] });
  // The staff stands where he leans on it.
  g.rod([[-0.22, 0, -0.3], [-0.17, 1.0, -0.26], [-0.13, 1.92, -0.22]], 0.016, { c: mixc(C.brass, C.dust, 0.4), mat: MAT.wood });
  for (let i = 0; i < 7; i++) {
    const q = (i / 7) * Math.PI * 2 + a.t * 0.8;
    g.ball([-0.13 + Math.cos(q) * 0.11, 1.98 + Math.sin(q * 2) * 0.02, -0.22 + Math.sin(q) * 0.11], 0.012, { c: mul(C.frost, 1.6), mat: MAT.wax, glow: 1.5, seg: 5, rim: 0 });
  }
  // The book: against his chest, or open on the air in front of him while the spell is found.
  const held = mix3(near, far, 0.5);
  const bk: P3 = [held[0] + 0.02, held[1] + 0.06, held[2]];
  if (away < 0.02) {
    g.box(bk, [0.035, 0.12, 0.095], { c: mixc(C.plum, C.rose, 0.25), mat: MAT.coat });
    g.box(bk, [0.026, 0.125, 0.09], { c: C.paper, mat: MAT.paper, g: 0.7 });
  } else {
    // It opens as it goes: shut, its two halves lie one on the other.
    const shut = 1 - away;
    const hov = mix3(bk, [0.62, 1.38 + Math.sin(a.t * 3) * 0.015, 0.06], away);
    for (const s of [-1, 1]) {
      const X: P3 = [1, 0.35 * away, s * 0.35 * away];
      g.box([hov[0] + 0.012 * away + s * 0.018 * shut, hov[1] - 0.012 * away, hov[2] + s * 0.085 * away], [0.008 + 0.009 * shut, 0.115 + 0.005 * shut, 0.085 + 0.01 * shut], { c: mixc(C.plum, C.rose, 0.3), mat: MAT.coat }, X);
      g.box([hov[0] - 0.008 * away + s * 0.013 * shut, hov[1], hov[2] + s * 0.08 * away], [0.01 + 0.003 * shut, 0.105 + 0.02 * shut, 0.078 + 0.012 * shut], { c: C.paper, mat: MAT.paper, glow: 0.45 * away, g: 0.75 }, X);
    }
    g.light([hov[0] - 0.12, hov[1], hov[2]], 1.6, mul(C.frost, 1.8 * away));
  }
  for (const [p, k] of [[near, out], [far, both]] as Array<[P3, number]>) {
    if (k < 0.02) continue;
    g.ball([p[0] + 0.12, p[1], p[2]], (0.045 + 0.01 * Math.sin(a.t * 20)) * Math.min(1, k), { c: mul(C.frost, 2), mat: MAT.wax, glow: 2.2, seg: 8, rim: 0 });
    g.light([p[0] + 0.2, p[1], p[2]], 2.4, mul(C.frost, 2.6 * k));
  }
};

// ---------------------------------------------------------------- the wick-man

const WICK: Poses = {
  idle:   [0.05, 0.0, 0.0, 0.08, -0.07, 0.36, 1.16, 0.18, -0.10, 0.82, -0.22, 0.05, 88],
  windup: [-0.10, 0.0, -0.4, 0.14, -0.16, 0.10, 1.45, 0.20, -0.2, 1.1, -0.2, 0.10, 112],
  strike: [0.30, 0.10, 0.5, 0.38, -0.3, 0.70, 1.12, 0.12, 0.2, 1.0, -0.1, 0.0, 6],
  cast:   [-0.02, 0.0, 0.0, 0.1, -0.1, 0.36, 1.16, 0.18, 0.4, 1.5, -0.2, 0.12, 88],
};
export const wickman: Body = (g, a) => {
  const r = posed(WICK, a.pose, a.from, a.k);
  const b = breath(a);
  g.turn(0.6 + r[P.twist] * 0.4);
  for (const [f, s] of [[r[P.ff], 1], [r[P.bf], -1]]) g.boot([f, 0, s * 0.1], { c: C.dust, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth }, 0.075);
  robe(g, a, r, { top: 1.46 + b, hem: 0.18, sh: [0.12, 0.185], waist: [0.14, 0.17], foot: [0.24, 0.27], c: (u, v) => {
    // Wax down the front of the coat, in runs.
    const run = Math.sin(u * 40) * 0.5 + Math.sin(u * 23 + 1) * 0.5;
    if (v < 0.22 + run * 0.16) return C.paper;
    return mixc(C.dust, C.lilac, 0.35);
  }, mat: MAT.coat, fold: 0.1, folds: 8 });
  const w = chest(r, 1.0);
  g.tube([[w[0], w[1] + 0.02, 0], [w[0], w[1] - 0.02, 0]], [[0.158, 0.188]], { c: C.brass, mat: MAT.metal, seg: 16, g: 0.7 }, false);
  const n = chest(r, 1.5);
  const h: P3 = [n[0] + 0.03 + r[P.nod], n[1] + 0.18 + b, 0];
  // The head: running wax, no face left but the dents where one was.
  g.ball(h, [0.115, 0.185, 0.115], { c: C.paper, mat: MAT.wax, seg: 14, glow: 0.10 }, undefined, (q) => {
    const dent = Math.max(0, q[0]) * Math.max(0, 1 - Math.abs(q[1] - 0.15) * 3) * Math.max(0, 1 - Math.abs(Math.abs(q[2]) - 0.38) * 4);
    return [q[0] * (1 - dent * 0.35), q[1], q[2] * (1 + Math.sin(q[1] * 9) * 0.04)];
  });
  for (let i = 0; i < 7; i++) {
    const q = (i / 7) * Math.PI * 2;
    const L = 0.12 + 0.1 * (0.5 + 0.5 * Math.sin(a.t * 0.7 + i * 1.9));
    g.tube([[h[0] + Math.cos(q) * 0.085, h[1] - 0.08, Math.sin(q) * 0.085], [h[0] + Math.cos(q) * 0.1, h[1] - 0.12 - L * 0.5, Math.sin(q) * 0.11], [h[0] + Math.cos(q) * 0.105, h[1] - 0.12 - L, Math.sin(q) * 0.12]], [0.03, 0.02, 0.026], { c: C.paper, mat: MAT.wax, seg: 6 });
  }
  g.rod([[h[0], h[1] + 0.17, 0], [h[0] + 0.005, h[1] + 0.215, 0]], 0.009, { c: C.ink, mat: MAT.cloth });
  const low = into(a, 'windup') + into(a, 'cast');
  g.flame([h[0], h[1] + 0.19, 0], 0.24 - 0.12 * low, a.t, a.seed, 2.6 - 1.4 * low, 1 - 0.5 * low, C.gold, C.ember);
  const near: P3 = [r[P.nf] + n[0] * 0.5, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + n[0] * 0.5, r[P.ay] + b, r[P.as]];
  const slv = { c: mixc(C.dust, C.lilac, 0.35), mat: MAT.coat } as const;
  g.arm([n[0], n[1] - 0.1, 0.185], near, slv, { cuff: 0.02, skin: C.paper });
  g.arm([n[0], n[1] - 0.1, -0.185], far, slv, { cuff: 0.02, skin: C.paper, hint: [-0.6, -0.8, -0.3] });
  // The lamplighter's pole.
  const d = dir(r[P.wt]);
  const q = dir(r[P.wt] + 90);
  const tip = add(near, d, 0.9);
  g.rod([add(near, d, -1.1), tip], 0.015, { c: C.brass, mat: MAT.wood });
  g.rod([tip, add(add(tip, d, 0.09), q, -0.04), add(add(tip, d, 0.08), q, -0.13), add(add(tip, d, -0.01), q, -0.15)], 0.012, { c: C.brass, mat: MAT.metal });
};

/** The Wick-mother: a hill of poured wax in an apron, nine flames on a face that has run smooth. */
export const wickmother: Body = (g, a) => {
  const b = breath(a) * 2;
  const up = into(a, 'windup');
  const hit = into(a, 'strike');
  const lean = 0.22 * hit - 0.08 * up;
  g.turn(0.92);
  // Her apron is still on, still white, gone into the wax.
  const wax = (u: number, v: number): RGB => {
    const d = Math.abs(u - 0.5);
    if (v > 0.3 && v < 0.94 && d < 0.09 + v * 0.05) return v < 0.34 || d > 0.075 + v * 0.05 ? mul(C.brass, 0.7) : mul(C.frost, 0.85);
    return waxy(u, v);
  };
  const waxy = (u: number, v: number): RGB => mixc(C.paper, mixc(C.bone, C.brass, 0.35), 0.25 + 0.3 * Math.sin(u * 34 + Math.sin(v * 5) * 2) ** 2);
  const pts: P3[] = [];
  const rad: Array<[number, number]> = [];
  for (let i = 0; i <= 12; i++) {
    const v = i / 12;
    const y = 1.72 * (1 - v) + 0.02;
    pts.push([lean * (1 - v) ** 1.5, y + b * (1 - v), 0]);
    const w = 0.27 + 0.45 * v ** 1.5 - 0.05 * Math.sin(v * Math.PI) + (v > 0.9 ? (v - 0.9) * 2.6 : 0);
    rad.push([w * 0.92, w]);
  }
  pts.unshift([lean, 1.8 + b, 0]);
  rad.unshift([0.09, 0.1]);
  g.tube(pts, rad, { c: wax, mat: MAT.wax, fold: 0.07, folds: 13, seg: 34 }, false);
  // Runs of wax over everything.
  for (let i = 0; i < 16; i++) {
    const q = (i / 16) * Math.PI * 2 + 0.2;
    const y = 1.3 - (i % 4) * 0.16;
    const vv = 1 - (y - 0.02) / 1.72;
    const R = 0.235 + 0.45 * vv ** 1.5;
    const L = 0.28 + 0.16 * Math.sin(a.t * 0.5 + i * 2.1);
    g.tube([[Math.cos(q) * R * 0.92 + lean * 0.6, y, Math.sin(q) * R], [Math.cos(q) * (R + 0.04) * 0.92 + lean * 0.4, y - L * 0.5, Math.sin(q) * (R + 0.04)], [Math.cos(q) * (R + 0.09) * 0.92 + lean * 0.3, y - L, Math.sin(q) * (R + 0.09)]], [0.045, 0.028, 0.04], { c: C.paper, mat: MAT.wax, seg: 6 });
  }
  // No neck: the head has sunk into the shoulders, and the face has run. Two hollows, and a mouth that is only a sag.
  const h: P3 = [lean + 0.10, 1.98 + b, 0];
  const RH = 0.205;
  g.tube([[lean + 0.08, 1.9 + b, 0], [lean + 0.03, 1.72 + b, 0], [lean, 1.56 + b, 0]], [[0.2, 0.21], [0.27, 0.3], [0.31, 0.36]], { c: waxy, mat: MAT.wax, fold: 0.05, folds: 9, seg: 22 });
  g.ball(h, [RH, 0.33, RH], { c: (u, v) => mixc(C.paper, mixc(C.bone, C.brass, 0.3), 0.2 + 0.3 * Math.sin(u * 40 + v * 6) ** 2), mat: MAT.wax, seg: 20, glow: 0.04 });
  const hollow = (y: number, z: number, ry: number, rz: number): void => {
    const x = h[0] + RH * Math.sqrt(Math.max(0, 1 - (y / 0.33) ** 2 - (z / RH) ** 2)) - 0.012;
    g.ball([x, h[1] + y, z], [0.03, ry, rz], { c: [0.05, 0.025, 0.015], mat: MAT.wax, seg: 9, rim: 0 });
    g.tube([[x + 0.02, h[1] + y - ry * 0.7, z], [x + 0.045, h[1] + y - ry - 0.07, z * 1.05], [x + 0.035, h[1] + y - ry - 0.17, z * 1.08]], [0.016, 0.012, 0.018], { c: C.paper, mat: MAT.wax, seg: 5 });
  };
  hollow(0.07, 0.085, 0.078, 0.04);
  hollow(0.07, -0.085, 0.078, 0.04);
  hollow(-0.165, 0, 0.1, 0.046);
  // Her hair, gone to wax with the rest: long runs down both sides of the face.
  for (const z of [-0.2, -0.165, 0.165, 0.2, -0.1, 0.1])
    g.tube([[h[0] - 0.02 - Math.abs(z) * 0.2, h[1] + 0.2, z * 0.8], [h[0] + 0.02, h[1] - 0.02, z * 1.12], [h[0] + 0.03, h[1] - 0.28, z * 1.25], [h[0] + 0.04, h[1] - 0.5 - Math.abs(z), z * 1.35]], Math.abs(z) < 0.15 ? [0.001] : [0.035, 0.036, 0.03, 0.02], { c: waxy, mat: MAT.wax, seg: 6 });
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * Math.PI * 2;
    const R = i === 0 ? 0 : 0.14;
    const p: P3 = [h[0] + Math.cos(q) * R, h[1] + (i === 0 ? 0.32 : 0.24), Math.sin(q) * R];
    g.tube([[p[0], p[1] - 0.05, p[2]], [p[0], p[1] + 0.06 + (i % 3) * 0.03, p[2]]], [0.03, 0.022], { c: C.paper, mat: MAT.wax, seg: 7 });
    g.flame([p[0], p[1] + 0.07 + (i % 3) * 0.03, p[2]], 0.13 + 0.05 * up, a.t, i * 1.7, i === 0 ? 4.6 : 0.001, i === 0 ? 1.15 : 0.9);
  }
  for (const s of [1, -1]) {
    const hand: P3 = [0.34 - up * 0.1 + hit * 0.66, 1.05 + up * 1.05 + hit * 0.2, s * (0.52 + up * 0.1 - hit * 0.22)];
    const sh: P3 = [lean, 1.62, s * 0.24];
    g.arm(sh, hand, { c: wax, mat: MAT.wax }, { up: 0.42, lo: 0.42, r: 0.1, skin: C.paper, palm: 0.085 });
    for (let i = 0; i < 4; i++) g.tube([[hand[0] + 0.05, hand[1] - 0.02, hand[2] + (i - 1.5) * 0.04], [hand[0] + 0.1, hand[1] - 0.1, hand[2] + (i - 1.5) * 0.05], [hand[0] + 0.1, hand[1] - 0.2 - 0.05 * Math.sin(a.t + i), hand[2] + (i - 1.5) * 0.05]], [0.024, 0.018, 0.022], { c: C.paper, mat: MAT.wax, seg: 5 });
  }
};

// ---------------------------------------------------------------- anyone else in Vell

const INKS: RGB[] = [C.ink, C.panel, C.slate, C.dust, C.lilac, C.frost, C.teal, C.sage, C.plum, C.rose, C.ember, C.brass, C.gold, C.bone, C.paper];
const inkOf = (i: number | undefined, d: RGB): RGB => (i === undefined ? d : INKS[i % 16] ?? d);
const FOLK: Poses = {
  idle: [0.02, 0.0, 0.0, 0.06, -0.06, 0.24, 0.96, 0.2, -0.04, 0.8, -0.24, 0.0, 88],
};
/** A townsman, a gardener, a scribe: a long coat, a head by style, something carried. */
export const folk: Body = (g, a) => {
  const st = a.style;
  if (!st) return;
  const r = posed(FOLK, 'idle', null, 1);
  stride(r, a, 0.26);
  const b = breath(a);
  const coat = mixc(inkOf(st.coat, C.dust), C.lilac, 0.12);
  const trim = inkOf(st.trim, C.brass);
  const skin = inkOf(st.skin, C.bone);
  g.turn(0.62);
  for (const [f, s] of [[r[P.ff], 1], [r[P.bf], -1]]) g.boot([f, lift(a, s > 0 ? 0 : 1), s * 0.1], { c: C.dust, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth }, 0.075);
  robe(g, a, r, { top: 1.36 + b, hem: 0.28, sh: [0.13, 0.19], waist: [0.155, 0.185], foot: [0.215, 0.25], c: (u, v) => {
    const d = Math.abs(u - 0.5);
    if (st.apron !== undefined && d < 0.17 && v > 0.32) return inkOf(st.apron, C.bone);
    if (d < 0.02) return trim;
    return coat;
  }, mat: MAT.coat, fold: 0.09, folds: 8 });
  const n = chest(r, 1.4);
  g.tube([[n[0], n[1] - 0.04, 0], [n[0], n[1] + 0.045, 0]], [[0.11, 0.13], [0.072, 0.075]], { c: trim, mat: MAT.cloth, seg: 12 }, false);
  const h: P3 = [n[0] + 0.03, n[1] + 0.17 + b, 0];
  if (st.head === 'hood') hood(g, h, mixc(coat, trim, 0.15), MAT.coat, C.gold, { point: 0.3, r: 0.145 });
  else {
    if (st.smooth) g.ball(h, [0.098, 0.128, 0.094], { c: skin, mat: MAT.wax, glow: 0.05 });
    else face(g, h, { r: 0.1, c: skin });
    if (st.smooth === 'mouth') g.ball([h[0] + 0.088, h[1] - 0.05, 0], [0.018, 0.014 + 0.014 * Math.abs(Math.sin(a.t * 7)), 0.035], { c: mul(C.ember, 0.5), mat: MAT.skin, seg: 6, rim: 0 });
    const hair = inkOf(st.hair, mixc(C.brass, C.dust, 0.5));
    if (st.head === 'shawl') g.ball([h[0] - 0.01, h[1] + 0.01, 0], [0.135, 0.165, 0.135], { c: trim, mat: MAT.cloth, seg: 13 }, (q) => !(q[0] > 0.6 && q[1] < 0.7));
    else g.ball([h[0] - 0.03, h[1] + 0.03, 0], [0.108, 0.125, 0.108], { c: hair, mat: MAT.hair, seg: 11 }, (q) => (q[0] < 0.5 && q[1] > -0.65) || q[1] > 0.6);
    if (st.head === 'bun') g.ball([h[0] - 0.1, h[1] + 0.1, 0], 0.05, { c: hair, mat: MAT.hair, seg: 7 });
    if (st.head === 'cap') {
      g.ball([h[0] - 0.01, h[1] + 0.075, 0], [0.122, 0.09, 0.12], { c: trim, mat: MAT.cloth, seg: 11 }, (q) => q[1] > -0.1);
      g.ball([h[0] + 0.1, h[1] + 0.07, 0], [0.07, 0.014, 0.075], { c: trim, mat: MAT.cloth, seg: 7 });
    }
    if (st.wax) for (const s of [-1, 1]) g.ball([h[0], h[1], s * 0.098], 0.024, { c: C.gold, mat: MAT.wax, seg: 5 });
  }
  const near: P3 = st.prop === 'pole' ? [0.34, 1.08 + b, 0.18] : st.prop && st.prop !== 'none' ? [0.28, 0.98 + b, 0.16] : [0.08, 0.76 + b, 0.27];
  const far: P3 = st.prop === 'loaf' || st.prop === 'pot' || st.prop === 'shade' ? [0.27, 0.96 + b, -0.1] : st.prop === 'lamps' ? [0.0, 0.8 + b, -0.3] : [-0.02, 0.76 + b, -0.26];
  // The Orchard's gardeners go to glass from the fingers, and Quire's scribes to ink.
  const gone = st.glass ?? st.inked ?? 0;
  const to = st.glass !== undefined ? C.frost : C.ink;
  const slv = { c: (_u: number, v: number): RGB => (gone > 0 && v > 1 - gone ? to : coat), mat: st.glass ? MAT.glass : MAT.coat, glow: st.glass ? 0.12 * gone : 0 };
  const hand = gone > 0 ? to : skin;
  g.arm([n[0], n[1] - 0.1, 0.185], near, slv, { r: 0.058, skin: hand, cuff: 0.012 });
  g.arm([n[0], n[1] - 0.1, -0.185], far, slv, { r: 0.058, skin: hand, cuff: 0.012, hint: [-0.6, -0.8, -0.3] });
  if (st.prop === 'pole') {
    g.rod([[0.36, 0.05, 0.2], [0.34, 2.15, 0.17]], 0.015, { c: C.brass, mat: MAT.wood });
    g.flame([0.34, 2.15, 0.17], 0.14, a.t, a.seed, 2.2, 0.8);
  } else if (st.prop === 'lamps') {
    for (const [p, s] of [[near, 0.4], [far, 0.001]] as Array<[P3, number]>) {
      const th = pendulum(s > 0.1 ? 0 : 1, g, p, a, 0.17);
      const dx = Math.sin(th);
      const dy = Math.cos(th);
      g.rod([p, [p[0] + dx * 0.1, p[1] - dy * 0.1, p[2]]], 0.006, { c: C.brass, mat: MAT.metal });
      g.ball([p[0] + dx * 0.17, p[1] - dy * 0.17, p[2]], [0.05, 0.07, 0.05], { c: mul(C.gold, 2), mat: MAT.wax, glow: 1.9, seg: 7, rim: 0 });
      if (s > 0.1) g.light([p[0] + 0.05 + dx * 0.16, p[1] - 0.16, p[2] + 0.05], 2.0, [1.9, 1.1, 0.45]);
    }
  } else if (st.prop === 'shade') g.tube([[0.34, 1.16, 0.03], [0.34, 1.08, 0.03], [0.34, 0.98, 0.03]], [0.04, 0.09, 0.15], { c: C.brass, mat: MAT.metal, seg: 12 }, false);
  else if (st.prop === 'loaf') g.ball([0.36, 1.03, 0.03], [0.09, 0.065, 0.14], { c: mixc(C.brass, C.gold, 0.4), mat: MAT.earth, seg: 9 });
  else if (st.prop === 'pot') g.tube([[0.37, 1.18, 0.03], [0.37, 1.13, 0.03], [0.37, 1.02, 0.03], [0.37, 0.92, 0.03]], [0.07, 0.06, 0.11, 0.07], { c: mixc(C.rose, C.brass, 0.6), mat: MAT.stone, seg: 11 });
};

/** Everyone with a body of their own, by sprite key: how tall they are in metres, and how to draw them. */
export const BODIES: Record<string, { h: number; draw: Body }> = {
  sera: { h: 1.86, draw: sera },
  bryn: { h: 1.74, draw: bryn },
  linnet: { h: 1.84, draw: linnet },
  odalys: { h: 1.66, draw: odalys },
  ilm: { h: 1.80, draw: ilm },
  wickman: { h: 2.02, draw: wickman },
  folk: { h: 1.72, draw: folk },
  wickmother: { h: 2.5, draw: wickmother },
};
