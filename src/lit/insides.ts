// The tall dark insides: the Clock Tower and its works, the Ever-Bell's tower, the Lantern Room, and the Drowned Choir
// from under its floor to its loft. Each is a room with a back to it and great things standing in it, built once out of
// blocks, beams and wheels, so the lantern falls on them and they slide past one another as the company goes by. What
// moves (a wheel turning, a hand on a face, a flame) is drawn fresh; everything else is kept.

import { CAM, MAT, Mesh, P3, PointLight, RGB, metre } from './gl';
import { C, Fig, Skin, mixc, mul } from './body';
import { topview, topviewMoves } from './topview';

const { sin, cos, PI, floor, abs, max, min, sqrt } = Math;
const TAU = PI * 2;
const M0 = metre(0);

/** What the walk knows about the place it is in: set before the scene is taken, read when it is built. */
export const room = {
  /** The clock is going. */
  running: false,
  /** The Hour-Keeper is still on the great bell, and whether its hands have begun to move. */
  face: true,
  hands: false,
  /** Sera is in the glass case, and her lamp under the hood. */
  caged: false,
  /** The Ever-Bell: split, and the Concordance broken under it. */
  split: false,
  wreck: false,
  /** The Choir: the song let go in the Undercroft, the last voice off the stair, the rose window gone dark. */
  releasing: false,
  echoed: false,
  dark: false,
};
export const INSIDES = new Set(['tower', 'topview', 'evertower', 'lanternroom', 'nave', 'undercroft', 'loft']);
/** Changes when the room has to be built again. */
export const roomKey = (light: string): string => `${light},${+room.running}${+room.face}${+room.caged}${+room.split}${+room.wreck}${+room.releasing}${+room.echoed}${+room.dark}`;

const rnd = (a: number, b: number): number => {
  const v = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - floor(v);
};
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: P3): P3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Where cell `c` of a street is, in metres, at the depth people walk. */
const X = (c: number): number => (c * 6 - 480) * M0;
/** Something far back that should stand behind cell `c` when the company is there. */
const far = (c: number, z: number, cells: number): number => {
  const cam = max(0, min(cells - 160, c - 80));
  return cam * 6 * M0 + (c - cam - 80) * 6 * metre(z);
};

interface Stuff {
  c: RGB;
  mat: number;
  gs?: number;
  glow?: number;
  rim?: number;
  here?: number;
}
/** A flat face, printed to its own size. */
function quad(m: Mesh, a: P3, b: P3, c: P3, d: P3, s: Stuff, lean?: P3): void {
  const e = sub(b, a);
  const f = sub(d, a);
  const n = lean ?? unit(cross(e, f));
  const u = Math.hypot(e[0], e[1], e[2]);
  const v = Math.hypot(f[0], f[1], f[2]);
  const put = (p: P3, x: number, y: number): number => m.vert(p, n, x, y, s.c, s.glow ?? 0, s.mat, s.gs ?? 0.075, s.here ?? 1, s.rim ?? 0.2);
  const i = [put(a, 0, 0), put(b, u, 0), put(c, u, -v), put(d, 0, -v)];
  m.tri(i[0], i[1], i[2]);
  m.tri(i[0], i[2], i[3]);
}

const STONE = mixc(C.slate, C.dust, 0.35);
const IRON = mul(mixc(C.slate, C.panel, 0.3), 0.9);
const TIMBER = mul(mixc(C.brass, C.panel, 0.45), 0.5);
const BRASS = mul(mixc(C.brass, C.gold, 0.2), 0.82);

/** A wall of blocks, each with its own lean and its own shade, on a dark bed. `hole` leaves blocks out; `at` bends it. */
function wall(m: Mesh, x0: number, x1: number, y0: number, y1: number, c: RGB, seed: number, at: (x: number) => number, hole?: (x: number, y: number) => boolean, w = 0.92, h = 0.42): void {
  const rows = Math.ceil((y1 - y0) / h);
  for (let r = 0; r < rows; r++) {
    let x = x0 - rnd(r, seed) * w;
    for (let i = 0; x < x1; i++) {
      const bw = w * (0.72 + 0.56 * rnd(r * 31 + i, seed + 1));
      const a = max(x, x0);
      const b = min(x + bw, x1);
      x += bw;
      if (b - a < 0.06) continue;
      const y = y0 + r * h;
      if (hole?.((a + b) / 2, y + h / 2)) continue;
      const za = at(a);
      const zb = at(b);
      const g = 0.022;
      const out = 0.05 * rnd(i, r + seed + 2);
      const sh = 0.62 + 0.5 * rnd(i + 7, r + seed + 3);
      const nx = -(zb - za) / bw;
      const lean = unit([nx + (rnd(i, r + seed + 4) - 0.5) * 0.34, (rnd(i, r + seed + 5) - 0.42) * 0.34, 1]);
      quad(m, [a, y, za], [b, y, zb], [b, y + h, zb], [a, y + h, za], { c: mul(c, 0.12), mat: MAT.stone });
      quad(m, [a + g, y + g, za + 0.03 + out], [b - g, y + g, zb + 0.03 + out], [b - g, y + h - g, zb + 0.03 + out], [a + g, y + h - g, za + 0.03 + out], { c: mul(c, sh), mat: MAT.stone, gs: 0.08 }, lean);
    }
  }
}

/** Boards underfoot, laid along the room. */
function boards(m: Mesh, x0: number, x1: number, z0: number, z1: number, y: number, c: RGB, seed: number): void {
  quad(m, [x0, y - 0.008, z1], [x1, y - 0.008, z1], [x1, y - 0.008, z0], [x0, y - 0.008, z0], { c: mul(c, 0.08), mat: MAT.wood }, [0, 1, 0]);
  const w = 0.31;
  for (let z = z1, r = 0; z > z0; z -= w, r++) {
    let x = x0 - rnd(r, seed) * 2.4;
    for (let i = 0; x < x1; i++) {
      const b = x + 2 + rnd(r, i + seed) * 1.4;
      const a = max(x, x0) + 0.008;
      const e = min(b, x1) - 0.008;
      x = b;
      if (e <= a) continue;
      quad(m, [a, y, z - 0.012], [e, y, z - 0.012], [e, y, z - w + 0.012], [a, y, z - w + 0.012], { c: mul(c, 0.7 + 0.55 * rnd(r * 7 + i, seed + 9)), mat: MAT.wood, gs: 0.07 }, unit([(rnd(r, i) - 0.5) * 0.1, 1, (rnd(i, r) - 0.5) * 0.16]));
    }
  }
}

const none: PointLight[] = [];
const fig = (m: Mesh, at: P3 = [0, 0, 0], yaw = 0, gs = 0.075): Fig => new Fig(m, none, at, 1, 1, yaw, gs);

/** Steps from (x0, y0) to (x1, y1), `deep` from front to back, with a string along the front and a rail if there is one. */
function stairs(m: Mesh, x0: number, y0: number, x1: number, y1: number, z: number, deep: number, n: number, s: Stuff, rail?: RGB): void {
  const g = fig(m);
  const dx = (x1 - x0) / n;
  const dy = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + dx * i;
    const y = y0 + dy * (i + 1);
    const c = mul(s.c, 0.8 + 0.4 * rnd(i, 5));
    quad(m, [x, y, z], [x + dx * 1.08, y, z], [x + dx * 1.08, y, z - deep], [x, y, z - deep], { ...s, c: mul(c, 1.25) }, [0, 1, 0.12]);
    quad(m, [x, y - 0.05, z], [x + dx * 1.08, y - 0.05, z], [x + dx * 1.08, y, z], [x, y, z], { ...s, c: mul(c, 1.35) }, [0, 0.2, 1]);
    // The riser, seen from the side the stair climbs away from.
    quad(m, [x, y - dy, z - deep], [x, y - dy, z], [x, y, z], [x, y, z - deep], { ...s, c: mul(c, 0.7) }, [dx > 0 ? -1 : 1, 0, 0.3]);
    // Under it, down to the string.
    quad(m, [x, y - dy * 2.1 - 0.05, z - 0.01], [x + dx * 1.02, y - dy * 1.1 - 0.05, z - 0.01], [x + dx * 1.02, y - 0.05, z - 0.01], [x, y - 0.05, z - 0.01], { ...s, c: mul(c, 0.62) }, [0, 0, 1]);
  }
  if (!rail) return;
  for (let i = 0; i <= n; i += 2) g.rod([[x0 + dx * i, y0 + dy * i, z - 0.03], [x0 + dx * i, y0 + dy * i + 0.86, z - 0.03]], 0.016, { c: rail, mat: MAT.wood, seg: 4 });
  g.rod([[x0, y0 + 0.88, z - 0.03], [x1, y1 + 0.88, z - 0.03]], 0.03, { c: mul(rail, 1.3), mat: MAT.wood, seg: 6 });
}

interface Wheel {
  at: P3;
  /** To the foot of the teeth, and how thick through. */
  R: number;
  thick: number;
  teeth: number;
  /** How long a tooth is, and how far its point is raked over. */
  tooth: number;
  rake?: number;
  spokes: number;
  turn: number;
  c: RGB;
}
/** A wheel cut out of metal: rim, teeth, spokes that thicken to the hub, and the arbor it turns on. */
function wheel(m: Mesh, w: Wheel): void {
  const [px, py, pz] = w.at;
  const P = (r: number, q: number, d: number): P3 => [px + cos(q) * r, py + sin(q) * r, pz + d];
  const h = w.thick / 2;
  const seg = max(28, Math.round(w.R * 24));
  const r0 = w.R * 0.85;
  const worn = (q: number, k = 1): RGB => mul(mixc(w.c, C.teal, 0.12 + 0.12 * sin(q * 3 + w.R * 9)), k * (0.82 + 0.3 * rnd(floor(((((q / TAU) % 1) + 1) % 1) * 40), w.teeth)));
  const S = (c: RGB): Stuff => ({ c, mat: MAT.metal, gs: 0.07, rim: 0.7 });
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU;
    const b = ((i + 1) / seg) * TAU;
    const q = (a + b) / 2;
    const c = worn(q);
    // The face, with a raised lip at the inner edge of it.
    quad(m, P(r0, a, h), P(w.R, a, h), P(w.R, b, h), P(r0, b, h), S(c), unit([cos(q) * 0.1, sin(q) * 0.1, 1]));
    quad(m, P(r0 + 0.02 * w.R, a, h + 0.012), P(r0 + 0.045 * w.R, a, h + 0.012), P(r0 + 0.045 * w.R, b, h + 0.012), P(r0 + 0.02 * w.R, b, h + 0.012), S(mul(c, 1.5)), unit([-cos(q) * 0.6, -sin(q) * 0.6, 1]));
    quad(m, P(w.R, a, -h), P(w.R, b, -h), P(w.R, b, h), P(w.R, a, h), S(mul(c, 0.7)), [cos(q), sin(q), 0]);
    quad(m, P(r0, a, -h), P(r0, b, -h), P(r0, b, h), P(r0, a, h), S(mul(c, 0.8)), [-cos(q), -sin(q), 0]);
  }
  const step = TAU / w.teeth;
  const rake = w.rake ?? 0;
  for (let i = 0; i < w.teeth; i++) {
    const q = w.turn + i * step;
    const f = 0.29 * step;
    const t = (rake ? 0.05 : 0.15) * step;
    const R1 = w.R + w.tooth;
    const a = P(w.R - 0.01, q - f, h * 0.92);
    const b = P(w.R - 0.01, q + f, h * 0.92);
    const c = P(R1, q + t + rake * step, h * 0.8);
    const d = P(R1, q - t + rake * step, h * 0.8);
    const back = (p: P3): P3 => [p[0], p[1], p[2] - w.thick * 0.86];
    const col = worn(q, 1.15);
    quad(m, a, b, c, d, S(col), [0, 0, 1]);
    quad(m, a, d, back(d), back(a), S(mul(col, 0.75)), unit([sin(q), -cos(q), 0.1]));
    quad(m, b, c, back(c), back(b), S(mul(col, 0.75)), unit([-sin(q), cos(q), 0.1]));
    if (!rake) quad(m, d, c, back(c), back(d), S(mul(col, 1.1)), unit([cos(q), sin(q), 0.1]));
  }
  for (let i = 0; i < w.spokes; i++) {
    const q = w.turn + (i / w.spokes) * TAU;
    const n = 4;
    const wd = (u: number): number => w.R * (0.085 - 0.11 * u + 0.1 * u * u);
    for (let k = 0; k < n; k++) {
      const u0 = k / n;
      const u1 = (k + 1) / n;
      const ra = w.R * (0.12 + 0.74 * u0);
      const rb = w.R * (0.12 + 0.74 * u1);
      const e = h * 0.7;
      const c = worn(q + k, 0.95);
      const m0 = P(ra, q, e * 1.5);
      const m1 = P(rb, q, e * 1.5);
      quad(m, P(ra, q - wd(u0) / ra, e), P(rb, q - wd(u1) / rb, e), m1, m0, S(c), unit([sin(q) * 0.6, -cos(q) * 0.6, 0.8]));
      quad(m, m0, m1, P(rb, q + wd(u1) / rb, e), P(ra, q + wd(u0) / ra, e), S(c), unit([-sin(q) * 0.6, cos(q) * 0.6, 0.8]));
    }
  }
  const g = fig(m);
  g.tube([[px, py, pz - h * 2.4], [px, py, pz + h * 1.7], [px, py, pz + h * 1.75]], [w.R * 0.17, w.R * 0.17, w.R * 0.13], { c: worn(1, 1.1), mat: MAT.metal, seg: 14 });
  g.tube([[px, py, pz - 1.4], [px, py, pz + h * 3.2], [px, py, pz + h * 3.4]], [w.R * 0.062, w.R * 0.062, w.R * 0.03], { c: mul(IRON, 1.5), mat: MAT.metal, seg: 9 });
  for (let i = 0; i < 6; i++) g.ball(P(w.R * 0.135, w.turn + (i / 6) * TAU, h * 1.78), w.R * 0.018 + 0.008, { c: mul(IRON, 1.8), mat: MAT.metal, seg: 5 });
}

/** A great bell hung mouth down from `y`, `h` tall and `r` at the lip. */
function bell(m: Mesh, x: number, y: number, z: number, h: number, r: number, c: RGB): void {
  const g = fig(m, [x, y, z], 0, 0.085);
  const S: Array<[number, number]> = [[0, 0.06], [-0.015, 0.36], [-0.05, 0.47], [-0.12, 0.525], [-0.3, 0.56], [-0.5, 0.61], [-0.68, 0.69], [-0.8, 0.78], [-0.9, 0.9], [-0.96, 0.985], [-1, 1]];
  const worn = (u: number, v: number): RGB => mul(mixc(c, C.teal, 0.16 + 0.16 * sin(u * 17 + v * 5) * sin(u * 7)), 0.72 + 0.24 * sin(u * 43) * sin(v * 9) + (v > 0.93 ? 0.35 : 0));
  g.tube(S.map(([q]) => [0, q * h, 0] as P3), S.map(([, k]) => k * r), { c: worn, mat: MAT.metal, seg: 36 }, false);
  // Mouldings round it, and the dark up inside.
  for (const [v, k, w] of [[-0.13, 0.535, 0.02], [-0.17, 0.545, 0.012], [-0.74, 0.745, 0.022], [-0.78, 0.775, 0.012], [-0.985, 1.0, 0.032]]) {
    const p: P3[] = [];
    for (let i = 0; i <= 36; i++) p.push([cos((i / 36) * TAU) * k * r, v * h, sin((i / 36) * TAU) * k * r]);
    g.tube(p, [w * r * 0.8], { c: mul(c, 1.35), mat: MAT.metal, seg: 5 }, false);
  }
  g.tube([[0, -h * 0.97, 0], [0, -h * 0.6, 0]], [r * 0.95, r * 0.55], { c: mul(c, 0.05), mat: MAT.metal, seg: 24, rim: 0 });
  // The crown it hangs by.
  for (let i = 0; i < 4; i++) {
    const q = (i / 4) * PI;
    g.rod([[cos(q) * r * 0.3, -0.02 * h, sin(q) * r * 0.3], [cos(q) * r * 0.24, h * 0.1, sin(q) * r * 0.24], [0, h * 0.14, 0], [-cos(q) * r * 0.24, h * 0.1, -sin(q) * r * 0.24], [-cos(q) * r * 0.3, -0.02 * h, -sin(q) * r * 0.3]], r * 0.05, { c, mat: MAT.metal });
  }
}

/** A beam from one place to another, a little darker down one side. */
const beam = (m: Mesh, a: P3, b: P3, h: number, d: number, c = TIMBER): void => {
  const e = sub(b, a);
  fig(m).box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [Math.hypot(e[0], e[1], e[2]) / 2, h, d], { c: (u, v) => mul(c, 0.8 + 0.3 * u + 0.2 * v), mat: MAT.wood }, e, abs(e[1]) > abs(e[0]) + abs(e[2]) ? [0, 0, -1] : [0, 1, 0]);
};

// ------------------------------------------------------------------ the Clock Tower

const GEAR_A: P3 = [X(34), 1.62, -3.5];
const GEAR_B: P3 = [X(34) + 3.55, 1.0, -3.5];
const SCAPE: P3 = [X(172), 2.42, -3.6];
const SWING: P3 = [X(146), 4.85, -2.75];
const GREAT: P3 = [X(284), 4.35, -3.3];
const FACE: P3 = [GREAT[0], GREAT[1] - 1.72, GREAT[2] + 1.16];

/** The wheels, the anchor and the pendulum: `t` turns them when the clock is going. */
function works(m: Mesh, t: number, going: boolean): void {
  const a = going ? t * 0.35 : 0.06;
  wheel(m, { at: GEAR_A, R: 2.14, thick: 0.26, teeth: 28, tooth: 0.2, spokes: 6, turn: a, c: BRASS });
  wheel(m, { at: GEAR_B, R: 1.27, thick: 0.24, teeth: 17, tooth: 0.19, spokes: 5, turn: -a * (28 / 17) + 0.36, c: mul(IRON, 1.7) });
  // The one behind, that the weights pull, and a small one high up on its shaft.
  wheel(m, { at: [X(34) - 1.1, 4.1, -4.9], R: 0.86, thick: 0.18, teeth: 16, tooth: 0.13, spokes: 4, turn: a * 2.2, c: mul(BRASS, 0.85) });
  wheel(m, { at: [X(34) + 1.35, 4.62, -4.7], R: 1.2, thick: 0.18, teeth: 22, tooth: 0.14, spokes: 5, turn: -a * 1.6, c: mul(IRON, 1.5) });
  // The escapement: a wheel as tall as a house, its teeth hooked over, stopped with one of them on the anchor.
  const tick = going ? floor(t * 2) * (TAU / 60) : 0.05;
  wheel(m, { at: SCAPE, R: 1.96, thick: 0.2, teeth: 30, tooth: 0.27, rake: 0.62, spokes: 6, turn: tick, c: BRASS });
  wheel(m, { at: [SCAPE[0] + 2.35, 1.0, -4.8], R: 1.05, thick: 0.18, teeth: 20, tooth: 0.13, spokes: 5, turn: -tick * 2 + 0.1, c: mul(IRON, 1.7) });
  const sw = going ? sin(t * 1.6) * 0.16 : 0;
  const g = fig(m);
  const [sx, sy, sz] = [SCAPE[0], SCAPE[1] + 2.72, SCAPE[2] + 0.06];
  const pts: P3[] = [];
  const q = sw * 0.35;
  for (let k = -5; k <= 5; k++) {
    const u = (k / 5) * 1.62;
    const y = -0.62 * (k / 5) ** 2 - (abs(k) === 5 ? 0.2 : 0);
    pts.push([sx + u * cos(q) - y * sin(q), sy + u * sin(q) + y * cos(q), sz]);
  }
  g.tube(pts, [0.03, 0.08, 0.1, 0.11, 0.13, 0.16, 0.13, 0.11, 0.1, 0.08, 0.03], { c: mul(C.brass, 1.15), mat: MAT.metal, seg: 8 });
  g.tube([[sx, sy, sz - 1], [sx, sy, sz + 0.24], [sx, sy, sz + 0.26]], [0.09, 0.09, 0.05], { c: mul(IRON, 1.8), mat: MAT.metal, seg: 10 });
  // The long pendulum in front of it, and its bob.
  const at = (d: number): P3 => [SWING[0] + sin(sw) * d, SWING[1] - cos(sw) * d, SWING[2]];
  g.tube([[SWING[0], SWING[1], SWING[2] - 1.2], [SWING[0], SWING[1], SWING[2] + 0.14]], [0.07, 0.07], { c: mul(IRON, 1.8), mat: MAT.metal, seg: 9 });
  g.rod([at(0), at(3.6)], 0.035, { c: mul(C.brass, 0.8), mat: MAT.metal, seg: 7 });
  g.rod([at(3.4), at(4.42)], 0.018, { c: mul(IRON, 1.8), mat: MAT.metal });
  const bob = at(3.8);
  g.ball(bob, [0.46, 0.46, 0.15], { c: (u, v) => mul(mixc(C.brass, C.gold, 0.3), 0.75 + 0.2 * sin(u * 31) * sin(v * 17)), mat: MAT.metal, seg: 16 });
  const rim: P3[] = [];
  for (let i = 0; i <= 26; i++) rim.push([bob[0] + cos((i / 26) * TAU) * 0.46, bob[1] + sin((i / 26) * TAU) * 0.46, SWING[2] + 0.02]);
  g.tube(rim, [0.035], { c: mul(C.gold, 0.8), mat: MAT.metal, seg: 5 }, false);
  g.ball([bob[0], bob[1], SWING[2] + 0.13], 0.07, { c: C.brass, mat: MAT.metal, seg: 8 });
}

/** A slit in a thick wall, with what is outside in it: deep jambs, a sill that slopes, a round head. */
function slitWindow(m: Mesh, x: number, y0: number, y1: number, w: number, z: number, stone: RGB, sky: RGB, glow: number): void {
  quad(m, [x - w, y0, z + 0.1], [x + w, y0, z + 0.1], [x + w, y1, z + 0.1], [x - w, y1, z + 0.1], { c: sky, mat: MAT.paper, glow }, [0, 0, 1]);
  const g = fig(m);
  const n = Math.round((y1 - y0) / 0.4);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) g.box([x + s * (w + 0.13 + (i % 2) * 0.03), y0 + (i + 0.5) * ((y1 - y0) / n), z + 0.14], [0.13 + (i % 2) * 0.03, (y1 - y0) / n / 2 - 0.008, 0.14], { c: mul(stone, 0.9 + 0.35 * rnd(i, x + s)), mat: MAT.stone }, [1, 0, s * 0.25]);
  g.box([x, y0 - 0.07, z + 0.2], [w + 0.34, 0.08, 0.2], { c: mul(stone, 1.25), mat: MAT.stone }, [1, 0, 0], [0, 1, 0.2]);
  for (let i = 0; i < 5; i++) {
    const q = ((i + 0.5) / 5) * PI;
    g.box([x + cos(q) * (w + 0.1), y1 + sin(q) * (w + 0.06) - 0.02, z + 0.15], [0.13, 0.1, 0.14], { c: mul(stone, 1.05 + 0.3 * rnd(i, x)), mat: MAT.stone }, [cos(q), sin(q), 0], [-sin(q), cos(q), 0]);
  }
}

/** Where the louvres stand open: the middle of each, in metres. */
const LOUVRES = [far(238, -6, 330), far(264, -6, 330), far(304, -6, 330), far(326, -6, 330)];
const inLouvre = (x: number, y: number): boolean => LOUVRES.some((l) => abs(x - l) < 0.86 && y > 0.95 && y < 4.0 + sqrt(max(0, 0.8 - (x - l) ** 2)));
function tower(m: Mesh, light: string): void {
  const back = -6;
  const slit = [X(6), X(74), X(128), X(196)];
  wall(m, -9, 22, 0, 6.4, mul(STONE, 0.9), 3, () => back, (x, y) => inLouvre(x, y));
  const sky = light === 'dawn' ? mixc(C.rose, C.gold, 0.35) : mixc(C.slate, C.frost, 0.32);
  for (const s of slit) slitWindow(m, s, 2.5, 4.5, 0.17, back, STONE, sky, 0.7);
  // The bell loft's louvres, and the night in them.
  for (const x of LOUVRES) {
    quad(m, [x - 1.3, 0.5, back - 0.5], [x + 1.3, 0.5, back - 0.5], [x + 1.3, 5.3, back - 0.5], [x - 1.3, 5.3, back - 0.5], { c: sky, mat: MAT.paper, glow: 0.55, gs: 0.1 });
    const g = fig(m, [x, 0, back + 0.1]);
    if (light === 'night') for (let i = 0; i < 9; i++) g.ball([(rnd(i, x) - 0.5) * 1.5, 1.4 + rnd(i, x + 1) * 3, -0.55], 0.014, { c: C.paper, mat: MAT.wax, glow: 2, seg: 4 });
    for (let k = 0; k < 9; k++) g.box([0, 1.15 + k * 0.4, 0.02], [0.9, 0.02, 0.17], { c: mul(TIMBER, 0.9 + 0.3 * rnd(k, x)), mat: MAT.wood }, [1, 0, 0], [0, 0.72, 0.7]);
    for (const s of [-1, 1]) g.box([s * 0.95, 2.45, 0.06], [0.1, 1.55, 0.16], { c: mul(STONE, 1.15), mat: MAT.stone });
    g.box([0, 0.86, 0.1], [1.15, 0.1, 0.24], { c: mul(STONE, 1.25), mat: MAT.stone });
    const p: P3[] = [];
    for (let i = 0; i <= 10; i++) p.push([cos((i / 10) * PI) * 0.95, 3.95 + sin((i / 10) * PI) * 0.95, 0.06]);
    g.tube(p, [[0.12, 0.17]], { c: mul(STONE, 1.15), mat: MAT.stone, seg: 6 }, false);
  }
  // The river is in the bottom of it, and then there are boards. A pier of stone between one floor and the next.
  const up = X(108);
  boards(m, up, 22, back, 3, 0.02, mul(TIMBER, 1.25), 11);
  for (let i = 0; i < 9; i++) fig(m, [up - 0.06, 0, 2.4 - i * 0.92]).box([0, -0.02, 0], [0.13, 0.055, 0.44], { c: mul(STONE, 0.8 + 0.4 * rnd(i, 2)), mat: MAT.stone });
  for (const [x, k] of [[up + 0.3, 1], [X(218), 2]]) {
    for (let r = 0; r < 14; r++) fig(m).box([x, 0.21 + r * 0.42, -4.35], [0.3 + (r % 2) * 0.035, 0.2, 1.75 + (r % 2) * 0.05], { c: mul(STONE, 0.7 + 0.45 * rnd(r, k)), mat: MAT.stone });
    fig(m).box([x, 0.12, -4.3], [0.42, 0.14, 1.95], { c: mul(STONE, 0.95), mat: MAT.stone });
  }
  // The beams of the floor above, and what hangs from them.
  for (const z of [-2.6, -4.6]) beam(m, [-9, 5.32, z], [22, 5.32, z], 0.17, 0.15);
  for (let i = 0; i < 24; i++) beam(m, [-8.6 + i * 1.28, 5.62, -6], [-8.6 + i * 1.28, 5.62, 0.5], 0.09, 0.08, mul(TIMBER, 0.8));
  // The stair, flight over flight against the back of it.
  for (const [a, b] of [[4, 100], [122, 210]]) stairs(m, far(a, -5, 330), 0, far(b, -5, 330), 4.9, back + 1.15, 0.85, 22, { c: mul(TIMBER, 1.15), mat: MAT.wood }, TIMBER);
  // The frame the wheels stand in: trestles, a sill, bearings.
  for (const [x, y] of [[GEAR_A[0], GEAR_A[1]], [GEAR_B[0], GEAR_B[1]], [SCAPE[0], SCAPE[1]]]) {
    beam(m, [x - 0.7, 0, -4.15], [x, y, -4.15], 0.09, 0.09);
    beam(m, [x + 0.7, 0, -4.15], [x, y, -4.15], 0.09, 0.09);
    fig(m).box([x, y - 0.02, -4.1], [0.24, 0.14, 0.16], { c: mul(IRON, 1.4), mat: MAT.metal });
  }
  beam(m, [X(120), 0.16, -4.1], [X(212), 0.16, -4.1], 0.15, 0.15);
  beam(m, [SCAPE[0], SCAPE[1] + 2.72, -4.3], [SCAPE[0], 6.4, -4.3], 0.1, 0.1);
  const g = fig(m);
  // The weights on their chains, let all the way down into the water.
  for (const [x, y] of [[X(34) - 1.5, 0.35], [X(34) - 0.75, 1.1]]) {
    for (let k = 0; k < 26; k++) {
      const yy = y + 0.62 + k * 0.15;
      if (yy < 4.1) g.box([x, yy, -4.45], k % 2 ? [0.012, 0.075, 0.035] : [0.035, 0.075, 0.012], { c: mul(IRON, 1.5), mat: MAT.metal });
    }
    g.tube([[x, y - 0.45, -4.45], [x, y - 0.4, -4.45], [x, y + 0.5, -4.45], [x, y + 0.55, -4.45], [x, y + 0.62, -4.45]], [0.17, 0.2, 0.2, 0.17, 0.05], { c: mul(IRON, 1.25), mat: MAT.metal, seg: 14 });
  }
  // The shaft that carries it all up through the floors.
  g.rod([[X(98), 0, -4.6], [X(98), 6.4, -4.6]], 0.075, { c: mul(IRON, 1.6), mat: MAT.metal, seg: 9 });
  for (const y of [1.2, 3.1, 5.0]) g.tube([[X(98), y - 0.09, -4.6], [X(98), y + 0.09, -4.6]], [0.14, 0.14], { c: BRASS, mat: MAT.metal, seg: 12 });
  // Bell ropes, tied back.
  for (const [x, z] of [[X(228), -2.6], [X(258), -4.6], [X(316), -2.9]]) g.tube([[x, 6.4, z], [x + 0.03, 3, z], [x + 0.06, 1.7, z], [x + 0.06, 1.62, z], [x + 0.06, 1.2, z], [x + 0.07, 1.12, z], [x + 0.12, 0.6, z]], [0.02, 0.02, 0.02, 0.05, 0.05, 0.022, 0.028], { c: (_u, v) => (v > 0.68 && v < 0.88 ? mul(C.rose, 0.5) : mul(C.bone, 0.45)), mat: MAT.cloth, seg: 6 });
  // The great bell, on its headstock and its frame.
  const [bx, by, bz] = GREAT;
  bell(m, bx, by, bz, 3.05, 1.62, mixc(BRASS, IRON, 0.35));
  beam(m, [bx - 2.1, by + 0.5, bz], [bx + 2.1, by + 0.5, bz], 0.2, 0.2);
  for (const s of [-1, 1]) {
    beam(m, [bx + s * 2.0, 0, bz - 0.5], [bx + s * 2.0, 5.3, bz - 0.5], 0.13, 0.13);
    beam(m, [bx + s * 2.5, 0, bz + 0.1], [bx + s * 2.0, 4.6, bz + 0.1], 0.1, 0.1);
    g.tube([[bx + s * 1.9, by + 0.5, bz - 0.2], [bx + s * 1.9, by + 0.5, bz + 0.26]], [0.16, 0.16], { c: mul(IRON, 1.6), mat: MAT.metal, seg: 10 });
    g.rod([[bx + s * 0.28, by + 0.05, bz + 0.22], [bx + s * 0.28, by + 0.72, bz + 0.22]], 0.035, { c: mul(IRON, 1.6), mat: MAT.metal });
  }
  g.rod([[bx, by - 2.2, bz], [bx, by - 3.2, bz]], 0.05, { c: IRON, mat: MAT.metal });
  g.ball([bx, by - 3.25, bz], 0.2, { c: mul(IRON, 1.3), mat: MAT.metal, seg: 10 });
  // The face welded into it: plate, seam, marks for the hours. Once it is fought there is only the scar.
  const f = fig(m, FACE, 0, 0.055);
  const ring = (r: number, w: number, c: RGB, z: number): void => {
    const p: P3[] = [];
    for (let i = 0; i <= 32; i++) p.push([cos((i / 32) * TAU) * r, sin((i / 32) * TAU) * r, z]);
    f.tube(p, [w], { c, mat: MAT.metal, seg: 6 }, false);
  };
  for (let i = 0; i < 26; i++) f.ball([cos((i / 26) * TAU + 0.05) * (0.84 + 0.05 * rnd(i, 1)), sin((i / 26) * TAU + 0.05) * (0.84 + 0.05 * rnd(i, 2)), -0.02], 0.04 + 0.03 * rnd(i, 3), { c: mul(IRON, 1.9), mat: MAT.metal, seg: 6 });
  if (room.face) {
    f.tube([[0, 0, -0.35], [0, 0, 0.0], [0, 0, 0.02]], [0.8, 0.8, 0.77], { c: mul(C.bone, 0.62), mat: MAT.paper, seg: 32, glow: 0.12 });
    ring(0.79, 0.055, mul(C.brass, 1.1), 0.02);
    ring(0.52, 0.012, C.ink, 0.03);
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * TAU;
      f.box([cos(q) * 0.64, sin(q) * 0.64, 0.035], [i % 3 ? 0.055 : 0.085, i % 3 ? 0.013 : 0.024, 0.008], { c: C.ink, mat: MAT.metal, rim: 0 }, [cos(q), sin(q), 0], [-sin(q), cos(q), 0]);
    }
  } else ring(0.8, 0.03, mul(IRON, 1.5), 0.0);
}

/** The two hands, stopped at nothing, or beginning to move. */
function faceHands(m: Mesh, t: number): void {
  const f = fig(m, FACE, 0, 0.05);
  const q = room.hands ? -t * 0.8 : PI / 2 + 0.12;
  for (const [a, l, w] of [[q, 0.62, 0.032], [room.hands ? q / 12 + 0.6 : PI / 2 - 0.95, 0.4, 0.045]]) {
    f.strip([[cos(a) * -0.12, sin(a) * -0.12, 0.06], [cos(a) * l * 0.7, sin(a) * l * 0.7, 0.06], [cos(a) * l, sin(a) * l, 0.06]], [w, w * 2, 0.006], [-sin(a), cos(a), 0], { c: mul(C.gold, room.hands ? 1.6 : 1), mat: MAT.metal, glow: room.hands ? 0.6 : 0.2 });
  }
  f.ball([0, 0, 0.06], 0.05, { c: C.brass, mat: MAT.metal, seg: 8 });
}

// ------------------------------------------------------------------ shared by the rest

/** A tall opening with a pointed head: true inside it. */
const lancetAt = (x: number, y: number, w: number, y0: number, y1: number): boolean => {
  if (y < y0 || y > y1 || abs(x) > w) return false;
  const rise = w * 1.9;
  const u = (y - (y1 - rise)) / rise;
  return u < 0 || abs(x) < w * (1 - u * u);
};
/** A lancet of leaded glass, set into a wall: panes each their own colour, lit from outside. */
function lancet(m: Mesh, x: number, y0: number, y1: number, w: number, z: number, glass: RGB[], glow: number, seed: number, stone: RGB): void {
  const cols = 4;
  const rows = Math.round((y1 - y0) / 0.27);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = x + (c / cols) * 2 * w - w;
    const b = a + (2 * w) / cols;
    const y = y0 + (r / rows) * (y1 - y0);
    const t = y0 + ((r + 1) / rows) * (y1 - y0);
    if (!lancetAt((a + b) / 2 - x, (y + t) / 2, w, y0, y1)) continue;
    quad(m, [a, y, z - 0.01], [b, y, z - 0.01], [b, t, z - 0.01], [a, t, z - 0.01], { c: C.black, mat: MAT.stone, rim: 0 }, [0, 0, 1]);
    const g = 0.014;
    const k = rnd(r * 5 + c, seed);
    quad(m, [a + g, y + g, z], [b - g, y + g, z], [b - g, t - g, z], [a + g, t - g, z], { c: mul(glass[floor(k * glass.length)], 0.5 + 0.7 * rnd(c, r + seed)), mat: MAT.glass, glow: glow * (0.7 + 0.6 * rnd(r, c + seed)), gs: 0.06 }, unit([(k - 0.5) * 0.4, (rnd(c, r) - 0.5) * 0.4, 1]));
  }
  const p: P3[] = [[x - w - 0.06, y0, z + 0.1]];
  const rise = w * 1.9;
  for (let i = -6; i <= 6; i++) {
    const v = 1 - abs(i) / 6;
    p.push([x + Math.sign(i) * (w + 0.06) * (1 - v * v), y1 - rise + v * (rise + 0.08), z + 0.1]);
  }
  p.push([x + w + 0.06, y0, z + 0.1]);
  fig(m).tube(p, [0.085], { c: mul(stone, 1.25), mat: MAT.stone, seg: 6 }, false);
  fig(m).box([x, y0 - 0.08, z + 0.14], [w + 0.2, 0.07, 0.16], { c: mul(stone, 1.3), mat: MAT.stone });
}
/** A pier of clustered shafts going up out of the light. */
function pier(m: Mesh, x: number, z: number, r: number, top: number, c: RGB): void {
  const g = fig(m, [x, 0, z], 0, 0.085);
  g.tube([[0, 0, 0], [0, 0.16, 0], [0, 0.2, 0], [0, 0.34, 0], [0, 0.42, 0]], [r * 1.75, r * 1.75, r * 1.5, r * 1.42, r * 1.12], { c: mul(c, 1.15), mat: MAT.stone, seg: 16 });
  g.tube([[0, 0.4, 0], [0, 2, 0], [0, top, 0]], [r * 0.72], { c: mul(c, 0.75), mat: MAT.stone, seg: 12 }, false);
  for (let i = 0; i < 8; i++) {
    const q = (i / 8) * TAU + 0.2;
    if (sin(q) < -0.5) continue;
    g.tube([[cos(q) * r * 0.86, 0.38, sin(q) * r * 0.86], [cos(q) * r * 0.86, top, sin(q) * r * 0.86]], [r * 0.24], { c: mul(c, 0.85 + 0.3 * rnd(i, x)), mat: MAT.stone, seg: 7 }, false);
  }
  g.tube([[0, top - 0.16, 0], [0, top - 0.08, 0], [0, top + 0.08, 0], [0, top + 0.18, 0]], [r * 1.12, r * 1.3, r * 1.62, r * 1.7], { c: mul(c, 1.25), mat: MAT.stone, seg: 14 });
}
/** The ribs of an arch between two places at the same height. `k` is how sharply it is pointed. */
function arch(m: Mesh, x0: number, x1: number, y: number, z: number, rise: number, r: number, c: RGB, round = false): void {
  const p: P3[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = (i / 16) * 2 - 1;
    p.push([x0 + ((x1 - x0) * i) / 16, y + rise * (round ? sqrt(max(0, 1 - u * u)) : (1 - abs(u)) ** 0.6), z]);
  }
  fig(m, [0, 0, 0], 0, 0.085).tube(p, [[r, r * 1.3]], { c, mat: MAT.stone, seg: 7 }, false);
}
/** Light coming down through dusty air, as a few loose sheets of it. */
function shaft(m: Mesh, x: number, y: number, z: number, dx: number, w: number, c: RGB): void {
  for (let i = 0; i < 3; i++) {
    const a = x + (i - 1) * w * 0.3;
    const zz = z + i * 0.12;
    quad(m, [a + dx - w * 0.75, 0.02, zz], [a + dx + w * 0.75, 0.02, zz], [a + w * 0.3, y, zz], [a - w * 0.3, y, zz], { c, mat: MAT.paper, glow: 0.35, here: 0.1, gs: 0.05, rim: 0 }, [0, 0, 1]);
  }
}
/** A flame and what it lights, if it is near enough to matter. */
function burn(m: Mesh, lights: PointLight[], p: P3, h: number, t: number, seed: number, reach: number, power = 1): void {
  if (abs(p[0] - CAM.x) > 8.5) return;
  new Fig(m, lights.length < 10 ? lights : [], [0, 0, 0], 1, 1, 0, 0.03).flame(p, h, t, seed, reach, power);
}

// ------------------------------------------------------------------ the Ever-Bell's tower

const EVER: P3 = [X(260), 5.75, -1.75];
const GLASS: P3 = [X(142), 0, -1.75];
const OLDSTONE = mixc(C.dust, C.bone, 0.12);
function evertower(m: Mesh, light: string): void {
  const back = -5.4;
  const N = 300;
  const slits = [far(72, back, N), far(182, back, N)];
  wall(m, -9, 19, 0, 6.4, mul(OLDSTONE, 0.85), 21, () => back, undefined, 1.15, 0.5);
  const sky = light === 'day' ? mul(mixc(C.frost, C.paper, 0.5), 1.1) : light === 'night' ? mixc(C.slate, C.frost, 0.3) : mixc(C.rose, C.gold, 0.4);
  for (const s of slits) {
    slitWindow(m, s, 2.5, 5.0, 0.2, back, OLDSTONE, sky, light === 'night' ? 0.6 : 1.1);
    if (light !== 'night') shaft(m, s, 4.6, back + 0.8, 1.7, 0.6, mul(mixc(sky, C.paper, 0.5), 0.8));
  }
  // Buttresses up the inside, and the timbers that carry the bell.
  for (const c of [2, 112, 214, 298]) for (let r = 0; r < 13; r++) fig(m).box([far(c, back, N), 0.25 + r * 0.5, back + 0.35 - r * 0.012], [0.36 + (r % 2) * 0.04, 0.24, 0.42], { c: mul(OLDSTONE, 0.7 + 0.35 * rnd(r, c)), mat: MAT.stone });
  for (const z of [-0.6, -3.0]) beam(m, [-9, 5.5, z - 0.4], [19, 5.5, z - 0.4], 0.15, 0.14);
  for (let i = 0; i < 20; i++) beam(m, [-8.6 + i * 1.45, 5.75, -5.4], [-8.6 + i * 1.45, 5.75, 0], 0.08, 0.08, mul(TIMBER, 0.8));
  // The Ever-Bell, filling the top of the tower: dark bronze, and dust on its lip.
  bell(m, EVER[0], EVER[1], EVER[2], 2.85, 2.05, mixc(BRASS, IRON, 0.25));
  const g = fig(m);
  for (let i = 0; i < 40; i++) {
    const q = (i / 40) * TAU;
    g.ball([EVER[0] + cos(q) * 2.05, EVER[1] - 2.82, EVER[2] + sin(q) * 2.05], [0.1, 0.016, 0.05], { c: mul(C.bone, 0.5 + 0.3 * rnd(i, 3)), mat: MAT.earth, seg: 4 });
  }
  if (room.split) {
    // Split from the lip up, and light in the split.
    const p: P3[] = [];
    for (let i = 0; i <= 9; i++) {
      const v = -1 + i * 0.105;
      const k = v < -0.9 ? 0.98 : v < -0.68 ? 0.8 : 0.62;
      p.push([EVER[0] - 0.1 + (rnd(i, 7) - 0.5) * 0.26, EVER[1] + v * 2.85, EVER[2] + k * 2.05 + 0.06]);
    }
    g.strip(p, [0.13, 0.12, 0.1, 0.11, 0.08, 0.08, 0.06, 0.05, 0.03, 0.005], [1, 0, 0], { c: C.paper, mat: MAT.wax, glow: 2 });
  }
  // The ringers' stage under its mouth, where one could stand up inside it; and the stair going up and round to it.
  for (let i = 0; i < 9; i++) g.box([X(246) + i * 0.2, 0.93, -1.6], [0.092, 0.03, 0.85], { c: mul(TIMBER, 1 + 0.5 * rnd(i, 4)), mat: MAT.wood });
  for (const x of [X(247), X(267)]) for (const z of [-0.95, -2.3]) beam(m, [x, 0, z], [x, 0.9, z], 0.055, 0.055);
  beam(m, [X(246), 0.84, -0.82], [X(268), 0.84, -0.82], 0.05, 0.05);
  stairs(m, X(214), 0, X(246) - 0.1, 0.95, -1.0, 1.0, 5, { c: mul(TIMBER, 1.2), mat: MAT.wood });
  stairs(m, far(276, -4.6, N), 0, far(216, -4.6, N), 5.2, -3.7, 1.0, 24, { c: mul(OLDSTONE, 0.95), mat: MAT.stone }, TIMBER);
  // The weight-glass: a column of glass taller than anyone, collared in brass, black in it nearly to the brim.
  const [wx, , wz] = GLASS;
  const w = fig(m, GLASS, 0, 0.06);
  w.tube([[0, 0, 0], [0, 0.18, 0], [0, 0.24, 0], [0, 0.3, 0]], [0.46, 0.46, 0.4, 0.36], { c: mul(BRASS, 0.95), mat: MAT.metal, seg: 20 });
  w.tube([[0, 0.26, 0], [0, 1.6, 0], [0, 2.96, 0]], [0.31], { c: (u) => mixc(mul(C.panel, 0.16), C.frost, 0.5 * max(0, sin(u * TAU + 0.9)) ** 40 + 0.16 * max(0, sin(u * TAU + 2.6)) ** 30), mat: MAT.wax, seg: 24, rim: 0.4 }, false);
  w.tube([[0, 2.96, 0], [0, 3.2, 0], [0, 3.4, 0]], [0.31], { c: mul(C.frost, 0.7), mat: MAT.glass, seg: 20, rim: 2, glow: 0.05 }, false);
  for (const y of [0.3, 1.7, 3.36]) w.tube([[0, y - 0.05, 0], [0, y, 0], [0, y + 0.05, 0]], [0.33, 0.36, 0.33], { c: BRASS, mat: MAT.metal, seg: 20 }, false);
  w.tube([[0, 3.4, 0], [0, 3.52, 0], [0, 3.62, 0]], [0.34, 0.24, 0.05], { c: BRASS, mat: MAT.metal, seg: 18 });
  for (let i = 0; i < 4; i++) w.rod([[cos(i * 1.57 + 0.78) * 0.36, 0.2, sin(i * 1.57 + 0.78) * 0.36], [cos(i * 1.57 + 0.78) * 0.36, 3.4, sin(i * 1.57 + 0.78) * 0.36]], 0.018, { c: BRASS, mat: MAT.metal });
  // The marks beside it: where it stood forty years ago, at the knee; and where it stands.
  g.box([wx - 0.78, 1.5, wz - 0.3], [0.09, 1.5, 0.05], { c: mul(TIMBER, 1.2), mat: MAT.wood });
  for (let i = 0; i < 14; i++) g.box([wx - 0.76, 0.3 + i * 0.2, wz - 0.24], [i % 5 ? 0.04 : 0.07, 0.006, 0.01], { c: C.brass, mat: MAT.metal });
  g.box([wx - 0.58, 0.62, wz - 0.1], [0.24, 0.014, 0.014], { c: C.gold, mat: MAT.metal, glow: 0.2 });
  g.box([wx - 0.58, 2.93, wz - 0.1], [0.24, 0.014, 0.014], { c: C.ember, mat: MAT.metal, glow: 0.3 });
  // The cellar steps: a kerb round them, and black water a little way down.
  well(m, X(18), X(38), -0.75, 1.5, mul(OLDSTONE, 0.95), true);
  if (room.wreck) {
    // What is left of the Concordance.
    for (let i = 0; i < 46; i++) {
      const x = X(204) + rnd(i, 1) * 2.1;
      const h = 0.5 * (1 - abs((x - X(204) - 1.05) / 1.1)) * rnd(i, 2);
      const q = rnd(i, 3) * PI;
      if (i % 3) g.box([x, 0.04 + h, -0.9 + rnd(i, 4) * 0.6], [0.09 + 0.2 * rnd(i, 5), 0.016, 0.03 + 0.03 * rnd(i, 6)], { c: mul(rnd(i, 7) > 0.6 ? C.gold : C.brass, 0.7), mat: MAT.metal }, [cos(q), sin(q) * 0.5, 0.3]);
      else g.strip([[x, 0.05 + h, -0.5], [x + 0.1, 0.12 + h, -0.45], [x + 0.24, 0.05 + h, -0.4]], 0.17, [0, 0.2, 1], { c: mul(C.bone, 0.8), mat: MAT.script });
    }
  }
}
/** A stair going down through the floor: the kerb round it, the first steps, and the dark (or the water) they go into. */
function well(m: Mesh, x0: number, x1: number, z: number, deep: number, c: RGB, water: boolean): void {
  const g = fig(m);
  const n = Math.round((x1 - x0) / 0.3);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * (x1 - x0);
    // (Low in front, or nobody could see into it.)
    for (const zz of [z, z - deep]) g.box([x, zz < z ? 0.26 : 0.03, zz], [(x1 - x0) / n / 2 - 0.008, zz < z ? 0.27 : 0.04, 0.09], { c: mul(c, 0.75 + 0.5 * rnd(i, zz)), mat: MAT.stone });
  }
  for (let i = 0; i < 4; i++) g.box([x1 + 0.08, 0.2, z - ((i + 0.5) / 4) * deep], [0.1, 0.24, deep / 8 - 0.008], { c: mul(c, 0.75 + 0.5 * rnd(i, 9)), mat: MAT.stone });
  quad(m, [x0, 0.012, z], [x1, 0.012, z], [x1, 0.012, z - deep], [x0, 0.012, z - deep], { c: water ? mul(C.slate, 0.25) : C.black, mat: water ? MAT.glass : MAT.stone, rim: 0 }, [0, 1, 0]);
  for (let k = 0; k < 4; k++) {
    const a = x0 + k * 0.26;
    const y = 0.26 - k * 0.065;
    g.box([a + 0.12, y / 2, z - deep / 2], [0.135, y / 2, deep / 2 - 0.1], { c: mul(c, 1.1 - k * 0.27), mat: MAT.stone });
  }
}

// ------------------------------------------------------------------ the Lantern Room

const HOOD = X(82);
/** The case stands behind the way through the room, until there is somebody in it. */
const caseZ = (): [number, number] => (room.caged ? [0.62, -1.5] : [-0.85, -2.6]);
function lanternroom(m: Mesh, light: string): void {
  // A round room: the wall goes away in the middle and comes in at the ends.
  const mid = X(110);
  const R = 11.5;
  const at = (x: number): number => 5.6 - sqrt(max(9, R * R - (x - mid) ** 2)) * 1.0;
  const c = mixc(C.plum, C.slate, 0.55);
  wall(m, mid - 9.2, mid + 9.2, 0, 2.95, mul(c, 0.8), 41, at, undefined, 0.8, 0.4);
  wall(m, mid - 9.2, mid + 9.2, 3.35, 6.6, mul(c, 0.6), 43, (x) => at(x) - 0.55, undefined, 0.8, 0.4);
  const g = fig(m);
  // Shelves of ink round it, bottle by bottle, between ribs that go on up into the dark; and a gallery.
  for (let i = -8; i <= 8; i++) {
    const x = mid + i * 1.08;
    const z = at(x);
    g.tube([[x, 0, z + 0.05], [x, 3.0, z + 0.05], [x, 6.6, z - 0.4]], [0.12, 0.11, 0.1], { c: mul(c, 1.25), mat: MAT.stone, seg: 8 }, false);
    if (i === 8) continue;
    const x2 = x + 1.08;
    const z2 = at(x2);
    const d: P3 = [x2 - x, 0, z2 - z];
    for (const y of [0.95, 1.5, 2.05]) {
      g.box([(x + x2) / 2, y, (z + z2) / 2 + 0.16], [0.5, 0.02, 0.12], { c: mul(TIMBER, 1.1), mat: MAT.wood }, d);
      for (let k = 0; k < 7; k++) {
        const u = 0.14 + k * 0.12;
        const s = i * 53 + k * 7 + y * 11;
        if (rnd(s, 1) < 0.2) continue;
        const h = 0.14 + 0.2 * rnd(s, 2);
        const p: P3 = [x + d[0] * u, y + 0.02, z + d[2] * u + 0.17];
        if (rnd(s, 3) < 0.55) g.tube([p, [p[0], p[1] + h * 0.7, p[2]], [p[0], p[1] + h * 0.8, p[2]], [p[0], p[1] + h, p[2]]], [0.045, 0.045, 0.018, 0.02], { c: mul(rnd(s, 4) > 0.75 ? C.lilac : C.panel, 0.9), mat: MAT.glass, seg: 6 });
        else g.box([p[0], p[1] + h * 0.55, p[2]], [0.034, h * 0.55, 0.08], { c: mul([C.plum, C.teal, C.brass, C.rose][floor(rnd(s, 5) * 4)], 0.42), mat: MAT.paper }, d);
      }
    }
    // The gallery: its boards, and its rail.
    g.box([(x + x2) / 2, 3.12, (z + z2) / 2 + 0.3], [0.56, 0.07, 0.42], { c: mul(TIMBER, 1.15), mat: MAT.wood }, d);
    g.rod([[x, 3.95, z + 0.68], [x2, 3.95, z2 + 0.68]], 0.03, { c: BRASS, mat: MAT.metal });
    for (let k = 0; k < 4; k++) g.rod([[x + (d[0] * k) / 4, 3.18, z + (d[2] * k) / 4 + 0.68], [x + (d[0] * k) / 4, 3.95, z + (d[2] * k) / 4 + 0.68]], 0.013, { c: mul(BRASS, 0.8), mat: MAT.metal, seg: 4 });
  }
  // The scribes' desks: a slope, a page, an inkwell, a stool.
  for (const dx of [10, 30, 114, 176, 196]) {
    const x = X(dx + 4.5);
    const d = fig(m, [x, 0, -0.62], 0, 0.05);
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) d.rod([[s * 0.33, 0, z], [s * 0.3, 0.78, z]], 0.026, { c: TIMBER, mat: MAT.wood, seg: 5 });
    d.box([0, 0.86, 0], [0.42, 0.025, 0.28], { c: mul(TIMBER, 1.5), mat: MAT.wood }, [1, 0, 0], [0, 0.9, 0.42]);
    d.box([-0.02, 0.9, 0.02], [0.24, 0.008, 0.18], { c: mul(C.bone, 0.95), mat: MAT.script, glow: 0.05 }, [1, 0, 0], [0, 0.9, 0.42]);
    d.tube([[0.35, 0.92, -0.16], [0.35, 1.0, -0.16], [0.35, 1.03, -0.16]], [0.045, 0.045, 0.02], { c: C.panel, mat: MAT.glass, seg: 8 });
    d.strip([[0.35, 1.0, -0.16], [0.42, 1.18, -0.18], [0.52, 1.3, -0.2]], [0.01, 0.05, 0.01], [0, 0.3, 1], { c: C.bone, mat: MAT.paper });
  }
  // The founding lamp, on its stand.
  const f = fig(m, [X(152), 0, -0.55], 0, 0.045);
  for (let i = 0; i < 3; i++) f.rod([[cos(i * 2.09 + 0.5) * 0.3, 0, sin(i * 2.09 + 0.5) * 0.3], [0, 0.32, 0]], 0.028, { c: BRASS, mat: MAT.metal });
  f.tube([[0, 0.26, 0], [0, 0.6, 0], [0, 0.88, 0], [0, 0.92, 0]], [0.04, 0.032, 0.05, 0.16], { c: BRASS, mat: MAT.metal, seg: 10 });
  f.tube([[0, 0.92, 0], [0, 0.96, 0], [0, 1.0, 0]], [0.17, 0.17, 0.12], { c: BRASS, mat: MAT.metal, seg: 12 });
  f.tube([[0, 1.0, 0], [0, 1.14, 0], [0, 1.24, 0]], [0.17, 0.15, 0.1], { c: (u, v) => mul(mixc(C.bone, C.gold, 0.2), 0.7 + 0.2 * sin(u * 25) * v), mat: MAT.script, seg: 14, glow: 0.18 }, false);
  f.tube([[0, 1.24, 0], [0, 1.3, 0], [0, 1.38, 0]], [0.12, 0.07, 0.015], { c: BRASS, mat: MAT.metal, seg: 10 });
  // The case: a sill and a roof of brass, posts, and panes so clean they are only a shine here and there.
  const [zf, zb] = caseZ();
  const x0 = X(56);
  const x1 = X(112);
  const top = 2.45;
  for (const y of [0.05, top]) {
    for (const z of [zf, zb]) g.box([(x0 + x1) / 2, y, z], [(x1 - x0) / 2, 0.05, 0.045], { c: BRASS, mat: MAT.metal });
    for (const x of [x0, x1]) g.box([x, y, (zf + zb) / 2], [0.045, 0.05, (zf - zb) / 2], { c: BRASS, mat: MAT.metal });
  }
  for (const z of [zf, zb]) for (let i = 0; i <= 4; i++) {
    if (room.caged && z === zf && (i === 1 || i === 3)) continue;
    const x = x0 + ((x1 - x0) * i) / 4;
    g.box([x, top / 2, z], [i % 4 ? 0.016 : 0.04, top / 2, i % 4 ? 0.016 : 0.04], { c: mul(BRASS, 1.1), mat: MAT.metal });
  }
  for (const [z, here] of [[zf, 0.05], [zb, 0.12]]) for (const [a, w] of [[0.12, 0.35], [0.24, 0.1], [0.62, 0.3], [0.86, 0.12]]) {
    const q = x0 + (x1 - x0) * a;
    quad(m, [q - 0.5, 0.12, z], [q - 0.5 + w, 0.12, z], [min(x1, q + 0.5 + w), top - 0.06, z], [min(x1, q + 0.5), top - 0.06, z], { c: C.frost, mat: MAT.glass, glow: 0.4, here, gs: 0.05, rim: 0 }, [0, 0, 1]);
  }
  for (const x of [x0, x1]) quad(m, [x, 0.1, zf], [x, 0.1, zb], [x, top, zb], [x, top, zf], { c: C.frost, mat: MAT.glass, glow: 0.3, here: 0.14, gs: 0.05, rim: 0 }, [0, 0, 1]);
  // The brass hood over the place a lamp goes, and its pipe up into the dark.
  const hz = (zf + zb) / 2 - 0.45;
  const h = fig(m, [HOOD, 0, hz], 0, 0.06);
  h.tube([[0, 1.62, 0], [0, 1.68, 0], [0, 1.86, 0], [0, 2.06, 0], [0, 2.2, 0], [0, 6.6, 0]], [0.44, 0.42, 0.24, 0.12, 0.09, 0.09], { c: (u) => mul(mixc(C.brass, C.gold, 0.35), 0.75 + 0.25 * sin(u * 13)), mat: MAT.metal, seg: 18 });
  for (const y of [2.6, 3.7, 4.8]) h.tube([[0, y - 0.05, 0], [0, y + 0.05, 0]], [0.13, 0.13], { c: mul(C.gold, 0.8), mat: MAT.metal, seg: 12 });
  h.tube([[0, 0, 0], [0, 0.06, 0], [0, 0.12, 0], [0, 0.8, 0], [0, 0.86, 0], [0, 0.9, 0]], [0.28, 0.28, 0.07, 0.05, 0.2, 0.2], { c: BRASS, mat: MAT.metal, seg: 14 });
  if (room.caged) {
    // Her lamp, on the stand under it.
    for (const s of [-1, 1]) for (const q of [-1, 1]) h.rod([[s * 0.1, 0.92, q * 0.1], [s * 0.085, 1.22, q * 0.085]], 0.012, { c: C.gold, mat: MAT.metal, seg: 5 });
    for (const y of [0.93, 1.22]) h.box([0, y, 0], [0.13, 0.018, 0.13], { c: C.gold, mat: MAT.metal });
    h.tube([[0, 1.22, 0], [0, 1.32, 0]], [0.12, 0.03], { c: C.gold, mat: MAT.metal, seg: 8 });
  }
  void light;
}

// ------------------------------------------------------------------ the Drowned Choir

const CHOIR = mixc(C.slate, C.dust, 0.25);
const LILAC = [C.lilac, C.plum, C.plum, C.slate, mixc(C.lilac, C.rose, 0.4)];
function nave(m: Mesh): void {
  const back = -6.4;
  const bay = (i: number): number => X(3) + i * 46 * 6 * M0;
  const windows = Array.from({ length: 10 }, (_, i) => bay(i - 1) + 1.67);
  wall(m, -10, 25, 0, 6.5, mul(CHOIR, 0.8), 61, () => back, undefined, 1.0, 0.46);
  windows.forEach((w, i) => lancet(m, w, 1.25, 5.5, 0.62, back + 0.13, LILAC, 0.5, 70 + i, CHOIR));
  // Two rows of piers, and the arches from one to the next going up out of the light.
  for (let i = -1; i < 8; i++) {
    const x = bay(i);
    pier(m, x, -3.1, 0.36, 3.5, CHOIR);
    if (i < 7) {
      arch(m, x, bay(i + 1), 3.65, -3.1, 1.65, 0.13, mul(CHOIR, 1.2));
      arch(m, x, bay(i + 1), 3.9, -3.25, 1.75, 0.14, mul(CHOIR, 0.8));
    }
    // A half pier on the wall behind it, and the rib across the aisle.
    fig(m).tube([[x, 0, back + 0.1], [x, 5.9, back + 0.1]], [0.24], { c: mul(CHOIR, 0.95), mat: MAT.stone, seg: 9 }, false);
    const p: P3[] = [];
    for (let k = 0; k <= 8; k++) p.push([x, 3.7 + 1.5 * sin((k / 8) * PI), -3.2 + (k / 8) * (back + 3.3)]);
    fig(m).tube(p, [0.09], { c: mul(CHOIR, 1.1), mat: MAT.stone, seg: 6 }, false);
    // Weed on the foot of it, to where the sea stood.
    for (let k = 0; k < 7; k++) {
      const q = -0.4 + rnd(k, i + 30) * 3.9;
      const px = x + cos(q) * 0.42;
      const pz = -3.1 + sin(q) * 0.42;
      const y = 0.9 + 1.5 * rnd(k, i + 31);
      fig(m).strip([[px, y, pz], [px + 0.03, y * 0.6, pz + 0.05], [px - 0.02, y * 0.2, pz + 0.1]], [0.03, 0.07, 0.015], [1, 0, 0.2], { c: mul(C.teal, 0.35), mat: MAT.leaf });
    }
  }
  const g = fig(m);
  // Pews the sea has been moving about.
  for (const [c, z, y] of [[22, -4.6, 0.1], [80, -4.9, -0.2], [152, -2.1, 0.35], [196, -4.4, 0.15], [232, -2.2, -0.3], [282, -4.7, 0.2], [304, -2.3, 0.1]]) {
    const p = fig(m, [X(c), 0, z], y);
    p.box([0, 0.42, 0], [0.85, 0.028, 0.17], { c: TIMBER, mat: MAT.wood });
    p.box([0, 0.7, -0.17], [0.85, 0.24, 0.025], { c: mul(TIMBER, 1.2), mat: MAT.wood });
    for (const s of [-0.86, 0.86]) p.box([s, 0.46, -0.03], [0.035, 0.5, 0.2], { c: mul(TIMBER, 1.3), mat: MAT.wood });
  }
  // Tamsin's stall: a trestle, her cloth over it, what she has to sell, a lamp.
  const s = fig(m, [X(51), 0, 0.42], 0, 0.05);
  s.box([0, 0.74, 0], [0.62, 0.025, 0.24], { c: mul(TIMBER, 1.5), mat: MAT.wood });
  s.strip([[0, 0.77, -0.2], [0, 0.77, 0.24], [0, 0.6, 0.27], [0, 0.42, 0.26]], 1.1, [1, 0, 0], { c: mul(C.plum, 0.9), mat: MAT.cloth });
  for (const k of [-1, 1]) for (const z of [-1, 1]) s.rod([[k * 0.42, 0, z * 0.2], [k * 0.52, 0.74, z * -0.12]], 0.022, { c: TIMBER, mat: MAT.wood, seg: 5 });
  for (let i = 0; i < 8; i++) {
    const x = -0.5 + i * 0.115;
    const h = 0.09 + 0.1 * rnd(i, 2);
    s.tube([[x, 0.77, 0.02], [x, 0.77 + h * 0.7, 0.02], [x, 0.77 + h, 0.02]], [0.04, 0.045, 0.02], { c: [C.gold, C.sage, C.rose, C.teal][i % 4], mat: MAT.glass, seg: 8, glow: 0.12 });
  }
  s.box([0.44, 0.8, 0.05], [0.13, 0.02, 0.1], { c: mul(C.rose, 0.6), mat: MAT.paper }, [1, 0, 0.2]);
  // The Waystone: older than the Choir, set in its floor, worn, with rings cut in it.
  const w = fig(m, [X(104), 0, -0.95], 0.15, 0.07);
  w.tube([[0, 0, 0], [0.02, 0.5, 0], [0, 1.0, 0], [-0.03, 1.32, 0], [-0.03, 1.45, 0]], [[0.4, 0.26], [0.37, 0.24], [0.32, 0.21], [0.22, 0.15], [0.05, 0.04]], { c: (u, v) => mul(mixc(C.dust, C.bone, 0.2), 0.7 + 0.2 * sin(u * 19 + v * 7)), mat: MAT.stone, seg: 16 });
  for (const [r, y] of [[0.17, 0.92], [0.1, 0.92], [0.12, 0.48]]) {
    const p: P3[] = [];
    for (let i = 0; i <= 18; i++) p.push([cos((i / 18) * TAU) * r, y + sin((i / 18) * TAU) * r, y < 0.6 ? 0.258 : 0.225]);
    w.tube(p, [0.014], { c: C.gold, mat: MAT.metal, seg: 5, glow: 0.5 }, false);
  }
  for (let i = 0; i < 11; i++) g.ball([X(104) + cos(i * 0.571) * 0.95, 0.02, -0.95 + sin(i * 0.571) * 0.55], [0.14, 0.06, 0.1], { c: mul(C.dust, 0.6 + 0.4 * rnd(i, 1)), mat: MAT.stone, seg: 6 });
  // The stair down under the floor; it was here first. And the great stair, at the end of the nave.
  well(m, X(127), X(142), -0.7, 1.3, mul(mixc(C.dust, C.sage, 0.25), 0.8), false);
  const gx = X(332);
  stairs(m, gx, 0, gx + 5.4, 5.1, -0.75, 3.0, 26, { c: mul(CHOIR, 1.25), mat: MAT.stone });
  for (let i = 0; i <= 13; i++) g.tube([[gx + i * 0.415, i * 0.392, -0.82], [gx + i * 0.415, i * 0.392 + 0.4, -0.82], [gx + i * 0.415, i * 0.392 + 0.85, -0.82]], [0.06, 0.085, 0.05], { c: mul(CHOIR, 1.1), mat: MAT.stone, seg: 7 });
  g.tube([[gx, 0.95, -0.82], [gx + 5.4, 6.05, -0.82]], [[0.07, 0.1]], { c: mul(CHOIR, 1.4), mat: MAT.stone, seg: 7 });
  g.tube([[gx - 0.12, 0, -0.82], [gx - 0.12, 0.2, -0.82], [gx - 0.12, 0.25, -0.82], [gx - 0.12, 1.15, -0.82], [gx - 0.12, 1.22, -0.82], [gx - 0.12, 1.34, -0.82], [gx - 0.12, 1.5, -0.82]], [0.2, 0.2, 0.14, 0.13, 0.19, 0.17, 0.02], { c: mul(CHOIR, 1.3), mat: MAT.stone, seg: 10 });
  if (room.echoed) g.rod([[gx + 1.35, 1.2, -1.2], [gx + 1.5, 2.95, -1.35]], 0.024, { c: C.brass, mat: MAT.metal });
}
function undercroft(m: Mesh): void {
  const back = -4.6;
  const c = mixc(C.dust, C.slate, 0.55);
  const bay = (i: number): number => X(0) + i * 40 * 6 * M0;
  const w = 40 * 6 * M0;
  // The wall behind the arches: carved all over, in shapes that are not letters.
  wall(m, -9, 13.5, 0, 3.6, mul(c, 0.62), 81, () => back, undefined, 0.6, 0.5);
  const g = fig(m, [0, 0, 0], 0, 0.045);
  const lit = room.releasing ? 0.5 : 0;
  for (let i = 0; i < 96; i++) {
    const x = -8 + (i % 32) * 0.66 + 0.2 * rnd(i, 1);
    const y = 0.72 + floor(i / 32) * 0.52;
    const s: Skin = { c: mul(mixc(c, C.bone, 0.5), 1.2 + 0.5 * rnd(i, 2)), mat: MAT.stone, seg: 4 };
    const z = back + 0.11;
    const r = 0.14;
    const k = floor(rnd(i, 3) * 6);
    if (k === 0) for (const q of [r, r * 0.5]) g.tube(Array.from({ length: 13 }, (_, j) => [x + cos((j / 12) * TAU) * q, y + sin((j / 12) * TAU) * q, z] as P3), [0.022], s, false);
    else if (k === 1) for (const d of [-0.1, 0.02]) g.tube([[x - r, y + d, z], [x, y + d + r, z], [x + r, y + d, z]], [0.022], s);
    else if (k === 2) g.tube(Array.from({ length: 22 }, (_, j) => [x + cos(j * 0.6) * j * 0.0068, y + sin(j * 0.6) * j * 0.0068, z] as P3), [0.02], s);
    else if (k === 3) for (const d of [-0.09, 0, 0.09]) g.tube([[x - r, y + d, z], [x - r / 2, y + d + 0.04, z], [x, y + d, z], [x + r / 2, y + d - 0.04, z], [x + r, y + d, z]], [0.018], s);
    else if (k === 4) { g.tube([[x, y - r, z], [x, y + r, z]], [0.022], s); g.tube([[x - r, y + 0.06, z], [x, y - 0.03, z], [x + r, y + 0.06, z]], [0.02], s); }
    else g.tube([[x + r * 0.7, y + r, z], [x - r * 0.5, y + r * 0.6, z], [x - r, y, z], [x - r * 0.5, y - r * 0.6, z], [x + r * 0.7, y - r, z]], [0.022], s);
  }
  // Low round arches, thick as the piers they stand on; and over them the weight of the whole Choir.
  const zf = -2.0;
  for (let i = -1; i < 7; i++) {
    const x = bay(i);
    for (let r = 0; r < 4; r++) fig(m).box([x, 0.22 + r * 0.42, (zf + back) / 2 - 0.1], [0.34 + (r % 2) * 0.03, 0.2, (zf - back) / 2 + (r % 2) * 0.03], { c: mul(c, 0.75 + 0.45 * rnd(r, i + 9)), mat: MAT.stone });
    fig(m).box([x, 1.76, (zf + back) / 2], [0.44, 0.08, (zf - back) / 2 + 0.08], { c: mul(c, 1.25), mat: MAT.stone });
    // Voussoirs, one by one.
    const a = w / 2 - 0.34;
    const mid = x + w / 2;
    for (let k = 0; k < 13; k++) {
      const q = ((k + 0.5) / 13) * PI;
      const n: P3 = [cos(q), sin(q), 0];
      const y = 1.84;
      fig(m).box([mid + n[0] * (a + 0.17), y + n[1] * 0.92, zf - 0.55], [0.17, (PI * a) / 26 - 0.004, 0.6 + 0.02 * (k % 2)], { c: mul(c, 0.8 + 0.5 * rnd(k, i + 20)), mat: MAT.stone }, n, [-n[1], n[0], 0]);
    }
  }
  const above = (x: number, y: number): boolean => {
    const u = ((((x - bay(0)) / w) % 1) + 1) % 1 * 2 - 1;
    return y < 1.9 + 1.02 * sqrt(max(0, 1 - u * u * 1.05));
  };
  wall(m, -9, 13.5, 1.9, 6.2, mul(c, 0.85), 91, () => zf - 0.05, above, 0.55, 0.3);
  quad(m, [-9, 2.95, back], [13.5, 2.95, back], [13.5, 2.95, zf], [-9, 2.95, zf], { c: mul(c, 0.4), mat: MAT.stone }, [0, -1, 0.2]);
  // The frieze over them: people in a line, passing something hand to hand; the last of them opens their hands over
  // water, and something comes up out of it.
  const fx = X(120);
  const fz = zf + 0.05;
  const F = fig(m, [fx, 3.22, fz], 0, 0.04);
  const L = 4.5;
  for (const y of [-0.12, 1.12]) F.box([L / 2 - 0.3, y, 0], [L / 2 + 0.25, 0.05, 0.12], { c: mul(c, 1.35), mat: MAT.stone });
  const st = mul(mixc(c, lit ? C.gold : C.bone, 0.4), 1);
  for (let i = 0; i < 9; i++) {
    const x = i * 0.46;
    const lean = i === 8 ? 0.1 : 0.03;
    F.tube([[x - 0.02, 0, 0.04], [x, 0.34, 0.06], [x + lean, 0.62, 0.06], [x + lean, 0.7, 0.05]], [[0.13, 0.06], [0.09, 0.06], [0.1, 0.06], [0.03, 0.03]], { c: st, mat: MAT.stone, seg: 9, glow: lit * 0.16, fold: 0.12, folds: 5 });
    F.ball([x + lean + 0.02, 0.81, 0.06], [0.072, 0.085, 0.06], { c: st, mat: MAT.stone, seg: 8, glow: lit * 0.16 });
    if (i < 8) {
      F.rod([[x + lean + 0.03, 0.6, 0.1], [x + 0.15, 0.48, 0.13], [x + 0.23, 0.55, 0.13]], 0.022, { c: st, mat: MAT.stone, seg: 5 });
      F.rod([[x + 0.46 - 0.03, 0.6, 0.1], [x + 0.34, 0.48, 0.13], [x + 0.25, 0.55, 0.13]], 0.022, { c: st, mat: MAT.stone, seg: 5 });
      F.ball([x + 0.24, 0.6, 0.14], 0.035, { c: lit ? mul(C.gold, 1.4) : mul(C.brass, 0.7), mat: MAT.wax, seg: 6, glow: lit * 2 });
    } else for (const k of [0.5, 0.62]) F.rod([[x + lean + 0.03, k, 0.1], [x + 0.24, k - 0.08, 0.13], [x + 0.36, k - 0.02, 0.13]], 0.022, { c: st, mat: MAT.stone, seg: 5 });
  }
  for (let k = 0; k < 3; k++) F.rod(Array.from({ length: 9 }, (_, j) => [3.86 + j * 0.075, 0.05 + k * 0.06 + sin(j * 1.6 + k) * 0.016, 0.1] as P3), 0.012, { c: lit ? C.frost : mul(C.dust, 0.9), mat: MAT.stone, glow: lit * 0.6 });
  F.rod([[4.12, 0.14, 0.13], [4.1, 0.26, 0.14], [4.13, 0.38, 0.14]], 0.014, { c: lit ? C.sage : mul(C.dust, 0.9), mat: MAT.leaf, glow: lit });
  for (const s of [-1, 1]) F.strip([[4.12, 0.3, 0.14], [4.12 + s * 0.07, 0.38, 0.15], [4.12 + s * 0.12, 0.37, 0.15]], [0.01, 0.05, 0.004], [0, 0.5, 1], { c: lit ? C.sage : mul(C.dust, 0.9), mat: MAT.leaf, glow: lit });
  // The stair back up.
  stairs(m, X(16), 0, X(16) - 3.4, 3.4, -0.85, 1.05, 17, { c: mul(c, 1.1), mat: MAT.stone });
}
const ROSE_Z = -4.9;
const ROSE = far(372, ROSE_Z, 400);
function loft(m: Mesh): void {
  const back = -5.2;
  const N = 400;
  const c = CHOIR;
  const wins = [far(150, back, N), far(276, back, N), far(312, back, N)];
  wall(m, -9, 27, 0, 6.5, mul(c, 0.78), 101, () => back, undefined, 0.95, 0.44);
  wins.forEach((w, i) => lancet(m, w, 1.25, 5.3, 0.6, back + 0.13, LILAC, 0.42, 120 + i, c));
  const g = fig(m);
  // The roof of the Choir, close over them now.
  for (let i = -1; i < 8; i++) {
    const x = far(20 + i * 52, back, N);
    if (abs(x - ROSE) < 2.7 || wins.some((w) => abs(x - w) < 0.95)) continue;
    fig(m).tube([[x, 0, back + 0.12], [x, 3.6, back + 0.12], [x, 5.2, back + 1.3], [x, 6, back + 3]], [0.2, 0.2, 0.17, 0.15], { c: mul(c, 1.05), mat: MAT.stone, seg: 8 }, false);
  }
  for (const z of [-2.0, -4.0]) beam(m, [-9, z < -3 ? 5.62 : 5.35, z], [27, z < -3 ? 5.62 : 5.35, z], 0.13, 0.13);
  // The cells: a wall across the near end of the loft, with two low doors in it, both standing open.
  const zc = -1.75;
  const door = (cc: number, w: number): [number, number] => [X(cc), w];
  const doors = [door(37, 0.5), door(105, 0.36)];
  const x0 = X(16);
  const x1 = X(126);
  const inDoor = (x: number, y: number): boolean => doors.some(([d, w]) => abs(x - d) < w + 0.1 && y < 1.95);
  wall(m, x0, x1, 0, 2.94, mul(c, 0.95), 131, () => zc, inDoor, 0.62, 0.42);
  g.box([(x0 + x1) / 2, 3.02, zc - 0.35], [(x1 - x0) / 2 + 0.12, 0.09, 0.5], { c: mul(c, 1.25), mat: MAT.stone });
  g.box([x1 + 0.02, 1.48, zc - 0.55], [0.12, 1.48, 0.55], { c: mul(c, 0.9), mat: MAT.stone });
  doors.forEach(([d, w], i) => {
    // The dark in it, a jamb each side, a round head; and the door, back on its hinges.
    quad(m, [d - w - 0.4, 0, zc - 1.1], [d + w + 0.4, 0, zc - 1.1], [d + w + 0.4, 2.3, zc - 1.1], [d - w - 0.4, 2.3, zc - 1.1], { c: mul(c, 0.3), mat: MAT.stone }, [0, 0, 1]);
    for (const s of [-1, 1]) g.box([d + s * (w + 0.09), 0.92, zc - 0.02], [0.1, 0.92, 0.17], { c: mul(c, 1.35), mat: MAT.stone });
    for (let k = 0; k < 7; k++) {
      const q = ((k + 0.5) / 7) * PI;
      g.box([d + cos(q) * (w + 0.09), 1.86 + sin(q) * 0.2, zc - 0.02], [0.1, 0.1 + w * 0.18, 0.17], { c: mul(c, 1.1 + 0.4 * rnd(k, i)), mat: MAT.stone }, [cos(q), sin(q), 0], [-sin(q), cos(q), 0]);
    }
    const y = i ? 0.9 : 0.75;
    g.box([d - w - 0.02 - cos(y) * w, 0.93, zc + 0.12 + sin(y) * w], [w, 0.92, 0.03], { c: mul(TIMBER, 1.2), mat: MAT.wood }, [cos(y), 0, -sin(y)]);
    for (const h of [0.4, 1.45]) g.box([d - w - 0.02 - cos(y) * w, h, zc + 0.15 + sin(y) * w], [w * 0.9, 0.03, 0.03], { c: mul(IRON, 1.5), mat: MAT.metal }, [cos(y), 0, -sin(y)]);
  });
  // On the first, a seal, broken across: black wax with a wheel in it. In the second, a cot, a blanket, a cup.
  const sx = X(37) - 0.52 - cos(0.75) * 0.5;
  for (const s of [-1, 1]) g.ball([sx + s * 0.05, 1.12 + s * 0.03, zc + 0.2 + sin(0.75) * 0.5], [0.12, 0.15, 0.03], { c: mul(C.rose, 0.55), mat: MAT.wax, seg: 9 }, (n) => n[0] * s > 0.05);
  const cx = X(105);
  g.box([cx + 0.05, 0.3, zc - 0.72], [0.5, 0.035, 0.24], { c: TIMBER, mat: MAT.wood });
  g.box([cx + 0.08, 0.38, zc - 0.72], [0.4, 0.05, 0.22], { c: mul(C.lilac, 0.6), mat: MAT.cloth });
  g.box([cx, 1.3, zc - 1.06], [0.12, 0.17, 0.02], { c: C.frost, mat: MAT.paper, glow: 0.25 });
  // The Organ of Names: its case, its pipes from floor to rafters and down through the boards, tallest in the middle.
  const ox = X(180);
  const wide = 70 * 6 * M0;
  const oz = -2.15;
  g.box([ox + wide / 2, 0.55, oz - 0.32], [wide / 2 + 0.12, 0.55, 0.42], { c: mul(TIMBER, 1.0), mat: MAT.wood });
  for (let i = 0; i < 12; i++) g.box([ox + ((i + 0.5) / 12) * wide, 0.56, oz + 0.115], [wide / 26, 0.38, 0.02], { c: mul(mixc(TIMBER, C.plum, 0.3), 1.3), mat: MAT.wood });
  g.box([ox + wide / 2, 1.12, oz - 0.28], [wide / 2 + 0.2, 0.05, 0.48], { c: mul(TIMBER, 1.6), mat: MAT.wood });
  const tall = (u: number): number => 1.7 + 2.5 * cos(u * 1.3);
  for (let i = 0; i < 24; i++) {
    const u = (i - 11.5) / 12;
    const x = ox + ((i + 0.5) / 24) * wide;
    const h = tall(u);
    const r = 0.066 + 0.026 * cos(u * 1.4);
    const f = fig(m, [x, 1.15, oz - 0.02 * abs(u)], 0, 0.05);
    const gold = (uu: number, v: number): RGB => mul(mixc(C.brass, C.gold, 0.45 + 0.4 * rnd(i, 3)), 0.8 + 0.2 * sin(uu * 13 + v * 6));
    f.tube([[0, 0, 0], [0, 0.34, 0], [0, 0.36, 0], [0, h, 0], [0, h + 0.03, 0]], [r * 0.35, r, r, r, r * 1.12], { c: gold, mat: MAT.metal, seg: 10 });
    // Its mouth: a dark slot with a lip over it and a lip under.
    f.box([0, 0.44, r * 0.92], [r * 0.62, 0.035, 0.012], { c: C.black, mat: MAT.metal, rim: 0 });
    f.strip([[0, 0.76, r * 1.0], [0, 0.48, r * 1.05]], [0.01, r * 1.4], [1, 0, 0], { c: mul(C.gold, 0.9), mat: MAT.metal });
    if (i % 2 === 0) fig(m, [x + 0.1, 1.15, oz - 0.32], 0, 0.05).tube([[0, 0, 0], [0, h + 0.5, 0]], [r * 1.05], { c: mul(BRASS, 0.55), mat: MAT.metal, seg: 8 });
  }
  // Towers of the case at each end and in the middle, crowned; a rail holding the pipes.
  for (const u of [-0.03, 1.03]) {
    g.box([ox + u * wide, 1.7, oz - 0.1], [0.12, 1.7, 0.2], { c: mul(TIMBER, 1.3), mat: MAT.wood });
    g.tube([[ox + u * wide, 3.4, oz - 0.1], [ox + u * wide, 3.5, oz - 0.1], [ox + u * wide, 3.62, oz - 0.1], [ox + u * wide, 4.05, oz - 0.1]], [0.2, 0.24, 0.12, 0.01], { c: mul(TIMBER, 1.5), mat: MAT.wood, seg: 8 });
  }
  g.rod(Array.from({ length: 13 }, (_, i) => [ox + (i / 12) * wide, 1.15 + 0.62 * tall((i / 12) * 2 - 1), oz + 0.1] as P3), 0.035, { c: mul(TIMBER, 1.7), mat: MAT.wood });
  // The music desk, with the score open on it, and the bench.
  const d = fig(m, [X(252), 0, -1.35], -0.2, 0.05);
  d.box([0, 0.5, 0], [0.4, 0.5, 0.2], { c: mul(TIMBER, 1.2), mat: MAT.wood });
  for (let i = 0; i < 2; i++) d.box([0, 0.92 + i * 0.09, 0.24 - i * 0.1], [0.36, 0.014, 0.07], { c: mul(C.bone, 0.9), mat: MAT.script });
  d.box([0, 1.26, -0.08], [0.36, 0.2, 0.015], { c: mul(TIMBER, 1.5), mat: MAT.wood }, [1, 0, 0], [0, 0.93, -0.36]);
  for (const s of [-1, 1]) d.box([s * 0.14, 1.27, -0.05], [0.13, 0.16, 0.008], { c: C.bone, mat: MAT.script, glow: 0.1 }, [1, 0, s * -0.12], [0, 0.93, -0.36]);
  // The rose window: a wheel of glass at the end of the loft, lit from outside.
  const y0 = 2.85;
  const R = 2.3;
  const glow = room.dark ? 0.03 : 0.85;
  const pt = (r: number, q: number, z = ROSE_Z): P3 => [ROSE + cos(q) * r, y0 + sin(q) * r, z];
  for (let i = 0; i < 40; i++) quad(m, pt(0, 0, ROSE_Z - 0.02), pt(2.35, (i / 40) * TAU, ROSE_Z - 0.02), pt(2.35, ((i + 0.5) / 40) * TAU, ROSE_Z - 0.02), pt(2.35, ((i + 1) / 40) * TAU, ROSE_Z - 0.02), { c: C.black, mat: MAT.stone, rim: 0 }, [0, 0, 1]);
  for (const [r0, r1, n] of [[0.42, 1.02, 12], [1.06, 1.6, 12], [1.64, 2.24, 24]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.018 / r1;
    const b = ((i + 1) / n) * TAU - 0.018 / r1;
    const k = (i + floor(r1)) % 2;
    const col = room.dark ? mul(C.slate, 0.4) : mul(k ? C.lilac : r1 > 2 ? C.plum : mixc(C.plum, C.rose, 0.4), 0.8 + 0.4 * rnd(i, r0));
    quad(m, pt(r0, a), pt(r1, a), pt(r1, b), pt(r0, b), { c: col, mat: MAT.glass, glow: glow * (0.8 + 0.4 * rnd(i, r1)), gs: 0.07 }, unit([(rnd(i, 1) - 0.5) * 0.3, (rnd(i, 2) - 0.5) * 0.3, 1]));
  }
  fig(m, [ROSE, y0, ROSE_Z], 0, 0.06).ball([0, 0, 0], [0.4, 0.4, 0.05], { c: room.dark ? C.slate : C.paper, mat: MAT.glass, glow: glow * 1.5, seg: 14 });
  for (const r of [0.41, 1.04, 1.62, 2.3]) g.tube(Array.from({ length: 41 }, (_, i) => pt(r, (i / 40) * TAU, ROSE_Z + 0.08)), [r > 2 ? 0.13 : 0.045], { c: mul(c, 1.2), mat: MAT.stone, seg: 6 }, false);
  for (let i = 0; i < 12; i++) g.rod([pt(0.42, (i / 12) * TAU, ROSE_Z + 0.07), pt(R, (i / 12) * TAU, ROSE_Z + 0.07)], 0.045, { c: mul(c, 1.1), mat: MAT.stone, seg: 5 });
  // Cusps in the outer ring, round as petals.
  for (let i = 0; i < 12; i++) {
    const q = ((i + 0.5) / 12) * TAU;
    const o = pt(1.93, q, ROSE_Z + 0.08);
    g.tube(Array.from({ length: 13 }, (_, k) => [o[0] + cos((k / 12) * TAU) * 0.27, o[1] + sin((k / 12) * TAU) * 0.27, o[2]] as P3), [0.03], { c: mul(c, 1.15), mat: MAT.stone, seg: 5 }, false);
  }
}

// ------------------------------------------------------------------ what the rest of the lit look asks for

/** Whether the odds and ends of a street (street.ts) may stand here, or something great does. */
export function clearInside(street: string, x: number): boolean {
  if (street === 'tower') return x > X(116);
  if (street === 'evertower') return x > X(42) && abs(x - GLASS[0]) > 1.4 && x < X(198);
  if (street === 'nave') return x > X(146) && x < X(326);
  if (street === 'loft') return (x > X(130) && x < X(174)) || (x > X(264) && x < X(345));
  if (street === 'undercroft') return x > X(24);
  return false;
}
/** The room itself, once. */
export function insideMesh(m: Mesh, street: string, light: string): Mesh {
  if (street === 'tower') {
    tower(m, light);
    if (!room.running) works(m, 0, false);
  } else if (street === 'topview') topview(m);
  else if (street === 'evertower') evertower(m, light);
  else if (street === 'lanternroom') lanternroom(m, light);
  else if (street === 'nave') nave(m);
  else if (street === 'undercroft') undercroft(m);
  else if (street === 'loft') loft(m);
  return m;
}

/** Only what is near enough to fall on something in the window; there is room for ten lights and the company has some. */
const lamp = (lights: PointLight[], p: P3, r: number, c: RGB): void => {
  if (abs(p[0] - CAM.x) < 8.5 && lights.length < 10) lights.push({ p, r, c });
};
/** What moves in it, and what gives light. Called after the company's own lamps are in. */
export function insideMoves(m: Mesh, lights: PointLight[], street: string, light: string, t: number): void {
  if (street === 'tower') {
    if (room.running) works(m, t, true);
    if (room.face && abs(FACE[0] - CAM.x) < 9) faceHands(m, t);
    // The night through the louvres and the slits, on the edges of the wheels.
    const moon: RGB = light === 'dawn' ? [1.8, 1.25, 1.0] : [0.75, 1.0, 1.55];
    lamp(lights, [X(34) + 2.2, 4.2, -5.4], 2.4, moon);
    lamp(lights, [SCAPE[0] - 2, 4.0, -5.4], 2.4, moon);
    lamp(lights, [LOUVRES[0] + 0.4, 2.8, -4.9], 2.6, moon);
    lamp(lights, [LOUVRES[2], 2.8, -4.9], 2.6, moon);
  } else if (street === 'topview') topviewMoves(m, lights, t);
  else if (street === 'evertower') {
    const day: RGB = light === 'day' ? [2.6, 2.5, 2.2] : light === 'night' ? [0.7, 0.95, 1.5] : [2.2, 1.4, 1.0];
    for (const c of [72, 182]) {
      lamp(lights, [far(c, -5.4, 300) + 1.0, 1.9, -3.9], 2.2, day);
      lamp(lights, [far(c, -5.4, 300), 3.8, -4.7], 1.5, day);
    }
    lamp(lights, [EVER[0] - 1.6, 2.2, 0.8], 2.6, mul(day, room.split ? 0.9 : 0.5));
    // The black in the weight-glass is never quite still.
    if (abs(GLASS[0] - CAM.x) < 8) fig(m, GLASS, 0, 0.05).tube([[0, 2.94, 0], [0, 2.965 + 0.012 * sin(t * 2), 0]], [0.316, 0.312], { c: mul(C.lilac, 0.5 + 0.2 * sin(t * 1.3)), mat: MAT.glass, seg: 16, glow: 0.12 });
  } else if (street === 'lanternroom') {
    const [zf, zb] = caseZ();
    if (room.caged) burn(m, lights, [HOOD, 0.95, (zf + zb) / 2 - 0.45], 0.24, t, 1.7, 5.5, 1.5);
    burn(m, lights, [X(152), 1.03, -0.36], 0.07, t, 4.1, 3.4, 0.9);
    // What gets down the well of the room from the glass at the top of it.
    const down: RGB = light === 'night' ? [0.75, 0.7, 1.3] : [1.7, 1.15, 1.25];
    for (const c of [62, 160]) lamp(lights, [X(c), 4.6, -2.6], 3.6, down);
  } else if (street === 'nave') {
    burn(m, lights, [X(51) + 0.18, 0.9, 0.44], 0.12, t, 2.3, 2.8, 0.9);
    const x = Math.round((CAM.x - X(3) - 1.67) / 3.331) * 3.331 + X(3) + 1.67;
    for (const d of [-1, 0, 1]) lamp(lights, [x + d * 3.331, 3.2, -5.4], 2.3, [1.0, 0.85, 1.6]);
    lamp(lights, [X(104), 1.0, -0.4], 2.2, [1.1, 0.75, 0.35]);
  } else if (street === 'undercroft') {
    if (room.releasing) for (const c of [128, 150, 168]) lamp(lights, [X(c), 3.7, -1.2], 2.0, mul([1.2, 0.8, 0.35], 0.9 + 0.1 * sin(t * 2 + c)));
    else lamp(lights, [X(146), 3.6, -0.9], 2.2, [0.5, 0.6, 0.85]);
    lamp(lights, [X(2), 3.2, -0.6], 2.6, [0.6, 0.7, 1.1]);
    // The lantern goes in under the arches, and finds the carving bay by bay.
    const bay = 40 * 6 * M0;
    const near = X(0) + (Math.round((CAM.x - X(0)) / bay - 0.5) + 0.5) * bay;
    for (const d of [-1, 0, 1]) lamp(lights, [near + d * bay, 1.5, -3.0], 1.9, d ? [0.75, 0.7, 0.8] : [1.7, 1.3, 0.85]);
  } else if (street === 'loft') {
    for (const c of [150, 276, 312]) lamp(lights, [far(c, -5.2, 400), 3.0, -4.3], 2.2, [1.0, 0.85, 1.6]);
    // The organ breathes: a glint going along the pipes and back.
    lamp(lights, [X(216) + 2.3 * sin(t * 0.55), 2.6, -0.7], 2.7, mul([2.6, 1.95, 0.95], 0.85 + 0.25 * sin(t * 1.1)));
    if (!room.dark) {
      lamp(lights, [ROSE, 2.9, ROSE_Z + 1.3], 4.2, [2.3, 1.8, 3.0]);
      lamp(lights, [ROSE - 1.2, 1.2, -1.4], 2.6, [1.0, 0.75, 1.35]);
    }
  }
}
