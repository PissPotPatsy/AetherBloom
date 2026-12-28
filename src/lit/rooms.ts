// The places a walk goes that are not a street with a painting behind it: the Court of Names (the night of the Reading,
// and drowned), Pell's boat on the river at night, the black water Sera goes down into, and a face looked at too close.
// Each is built whole, back wall and all; walk.ts says in `now` how things stand there, and index.ts puts it up.

import { MAT, Mesh, P3, PointLight, RGB, LitGL, Air, Ground, CAM, metre, toPage } from './gl';
import { C, Fig, mixc, mul } from './body';
import { GROUND } from './ground';
import { drawThing } from './things';
import { TAU, add, clamp, fleck, frac, hoop, lerp, ramp, rnd, sheet, smooth } from './cast3';

const { sin, cos, abs, max, min, sqrt, hypot, floor, exp } = Math;

/** How things stand, for whichever room is up. walk.ts writes it before it hands the scene over. */
export const now = {
  /** The Court: how many rows of its lamps are out (from the top), the new lamp, how deep the water is (m), the name on the floor, a word for each. */
  dark: 0, altar: false, deep: 0, wet: 0.2, name: 0, drowned: false, oldMan: false,
  /** The boat: the lit Row still behind them; what of Odalys is left on the bench; who is asleep. */
  row: 1, folded: false, asleep: false,
  /** The water: seconds going down, seconds since the last line of it, and how far somebody has become a book (0 to 1). */
  sink: 0, end: -1, book: 0,
  /** The face: 0 a man, 1 nothing at all. */
  smooth: 0,
  /** A light that takes the whole page, 0 to 1. */
  white: 0,
  /** Who stands higher or lower than the floor (m). */
  rise: {} as Record<string, number>,
};

export interface Room {
  ground: Ground;
  air: () => Air;
  build: () => Mesh;
  /** How far the built part of it has gone down (m). */
  low?: () => number;
  live: (g: LitGL, lights: PointLight[], t: number) => void;
  /** The wind here, when it isn't the street's. */
  wind?: (t: number) => number;
}

const none: PointLight[] = [];
const v0 = (g: LitGL, L: PointLight[], at: P3, gs = 0.055): Fig => new Fig(g.dyn, L, at, 1, 1, 0, gs);

// ---------------------------------------------------------------- the Court of Names

const WALL = -7.3;
const PIERS = [-8.35, -5.1, -1.9, 1.9, 5.1, 8.35];
/** Where the family lamps are: seven rows, the oldest at the top, none over the altar where the window is. */
const LAMPS: Array<{ x: number; y: number; row: number; q: number }> = [];
for (let row = 0; row < 7; row++)
  for (let b = 0; b < 5; b++) {
    const [a, z] = [PIERS[b], PIERS[b + 1]];
    for (let i = 0; i < 5; i++) {
      const x = a + (z - a) * (0.18 + i * 0.16);
      const y = 4.7 - row * 0.6;
      if (b === 2 && row < 4 && hypot(x, y - 4.05) < 1.45) continue;
      LAMPS.push({ x, y, row, q: rnd(row * 31 + b * 7 + i, 3) });
    }
  }
const ROSE: P3 = [0, 4.0, WALL + 0.12];

function court(drowned: boolean): Mesh {
  const m = new Mesh();
  const at = (x: number, y: number, z: number, yaw = 0, gs = 0.07): Fig => new Fig(m, none, [x, y, z], 1, 1, yaw, gs);
  const stone = mixc(C.slate, C.lilac, 0.18);
  // Weed and wet as high as the river has been.
  const tide = (c: RGB, y: number): RGB => (drowned && y < 1.25 ? mul(mixc(c, C.teal, 0.35), 0.42) : c);
  // The wall is written on from the floor up: every name in Vell, too small to read from here.
  at(0, 0, WALL, 0, 0.1).box([0, 3.2, -0.2], [9.4, 3.8, 0.2], { c: mul(stone, 0.62), mat: MAT.script, rim: 0 });
  for (let b = 0; b < 5; b++) {
    const [a, z] = [PIERS[b], PIERS[b + 1]];
    const mid = (a + z) / 2;
    const w = (z - a) / 2;
    // A tall panel to a bay, set back between two edges of dressed stone.
    if (b !== 2) for (const s of [-1, 1]) at(mid + s * (w - 0.36), 0, WALL).box([0, 2.5, 0.05], [0.07, 2.6, 0.06], { c: mul(stone, 0.8), mat: MAT.stone });
    // The arch between two piers.
    const y0 = 4.05;
    const p: P3[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10 * 2 - 1;
      p.push([u * (w - 0.1), y0 + (b === 2 ? 1.55 : 1.15) * sqrt(max(0, 1 - abs(u) ** 1.7)), 0]);
    }
    at(mid, 0, -6.1).tube(p, [0.15], { c: mul(stone, 0.95), mat: MAT.stone, seg: 7 });
    at(mid, 0, -5.95).tube(p.map((q): P3 => [q[0] * 0.9, q[1] - 0.12, 0]), [0.055], { c: mul(stone, 1.15), mat: MAT.stone, seg: 5 });
  }
  // Ledges for the lamps, and each lamp on its ledge: a dish, a wick, a tablet under it with the family's name.
  for (let row = 0; row < 7; row++) for (let b = 0; b < 5; b++) {
    const own = LAMPS.filter((l) => l.row === row && l.x > PIERS[b] && l.x < PIERS[b + 1]);
    for (const l of own) {
      const g = at(l.x, l.y, WALL, 0, 0.05);
      g.box([0, -0.1, 0.1], [0.2, 0.022, 0.1], { c: mul(mixc(C.brass, C.dust, 0.35), 0.75), mat: MAT.wood });
      g.box([0, -0.23, 0.02], [0.14, 0.085, 0.02], { c: mul(C.bone, 0.34 + 0.14 * l.q), mat: MAT.script, rim: 0 });
      g.tube([[0, -0.078, 0.11], [0, -0.03, 0.11], [0, 0, 0.11]], [0.03, 0.062, 0.05], { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 6 });
    }
  }
  // The piers: a drum with four shafts to it, on a base, under a capital.
  for (const x of PIERS) {
    const g = at(x, 0, -6);
    g.tube([[0, -0.6, 0], [0, 0.16, 0], [0, 0.24, 0], [0, 0.42, 0], [0, 1.2, 0], [0, 1.5, 0], [0, 3.8, 0], [0, 3.95, 0], [0, 4.1, 0], [0, 4.2, 0]], [0.44, 0.44, 0.38, 0.29, 0.28, 0.28, 0.27, 0.32, 0.42, 0.42], { c: (_u, v) => tide(stone, v * 9 > 4 ? 9 : 0), mat: MAT.stone, seg: 16 });
    for (let i = 0; i < 4; i++) {
      const e = (i / 4) * TAU + 0.55;
      const c = [cos(e) * 0.31, sin(e) * 0.31];
      g.tube([[c[0], 0.2, c[1]], [c[0], 1.25, c[1]], [c[0], 1.3, c[1]], [c[0], 3.95, c[1]]], [0.075], { c: (_u, v) => tide(mul(stone, 1.15), v < 0.4 ? 0 : 9), mat: MAT.stone, seg: 7 });
    }
    // A name to every pier, down the front of it.
    g.box([0, 2.4, 0.33], [0.13, 0.62, 0.02], { c: mul(C.bone, 0.42), mat: MAT.script, rim: 0 });
    if (drowned) for (let i = 0; i < 6; i++) {
      const e = i * 1.05;
      const L = 0.35 + 0.5 * rnd(i, x + 20);
      g.strip([[cos(e) * 0.36, 1.35, sin(e) * 0.36], [cos(e) * 0.41, 1.35 - L * 0.6, sin(e) * 0.4], [cos(e) * 0.38, 1.35 - L, sin(e) * 0.38]], [0.05, 0.04, 0.006], [sin(e), 0, -cos(e)], { c: mul(C.teal, 0.34), mat: MAT.leaf });
    }
  }
  // The window over the altar: a rose of lilac glass, with the night behind it.
  const R = at(...ROSE, 0, 0.055);
  for (const [r, w] of [[1.12, 0.1], [0.62, 0.05], [0.2, 0.045]]) hoop(R, (q) => [cos(q) * r, sin(q) * r, 0.05], 36, w, { c: mul(stone, 1.2), mat: MAT.stone, seg: 6 });
  R.ball([0, 0, 0], [0.18, 0.18, 0.03], { c: C.paper, mat: MAT.glass, glow: 0.85, seg: 10, rim: 0 });
  for (let i = 0; i < 12; i++) {
    const e = (i / 12) * TAU;
    const P = (r: number, o = 0): P3 => [cos(e + o) * r, sin(e + o) * r, 0];
    const across: P3 = [-sin(e), cos(e), 0];
    const g1 = [C.lilac, C.plum, C.frost][i % 3];
    R.strip([P(0.22), P(0.36), P(0.52), P(0.6)], [0.08, 0.15, 0.2, 0.06], across, { c: mul(g1, 0.9), mat: MAT.glass, glow: 0.5, rim: 0 });
    R.strip([P(0.65), P(0.82), P(1.0), P(1.08)], [0.14, 0.34, 0.36, 0.1], across, { c: mul([C.plum, C.lilac, C.rose, C.lilac][i % 4], 0.8), mat: MAT.glass, glow: 0.42, rim: 0 });
    R.rod([P(0.2, TAU / 24), P(1.12, TAU / 24)], 0.022, { c: mul(stone, 1.1), mat: MAT.stone });
  }
  // Three steps up to the altar, and the altar: a long table with a cloth on it.
  for (const [w, d, y] of [[2.75, 1.75, 0.1], [2.4, 1.42, 0.27], [2.05, 1.1, 0.42]]) at(0, 0, -3.45, 0, 0.065).box([0, y - 0.15, 0], [w, 0.24, d], { c: mul(mixc(C.slate, C.bone, 0.2), 0.7 + y * 0.5), mat: MAT.stone });
  const al = at(0, 0.6, -4.05, 0, 0.055);
  al.box([0, 0.44, 0], [1.5, 0.4, 0.3], { c: mul(C.slate, 0.95), mat: MAT.stone });
  for (let i = -3; i <= 3; i++) al.box([i * 0.44, 0.42, 0.31], [0.14, 0.27, 0.02], { c: mul(C.bone, 0.45), mat: MAT.script, rim: 0 });
  al.box([0, 0.88, 0], [1.6, 0.045, 0.37], { c: mul(C.brass, 0.9), mat: MAT.metal });
  al.strip([[0, 0.93, -0.34], [0, 0.935, 0.375], [0, 0.55, 0.4]], 0.9, [1, 0, 0], { c: mul(C.plum, drowned ? 0.5 : 0.9), mat: MAT.cloth });
  // Pews, in rows on both sides of the way up.
  const wood = mul(mixc(C.brass, C.plum, 0.35), 0.42);
  const pew = (x: number, z: number, yaw = 0, over = false): void => {
    const g = at(x, over ? 0.1 : 0, z, yaw, 0.062);
    const U: P3 = over ? [0.1, 0.3, 0.95] : [0, 1, 0];
    const V: P3 = over ? [0, 0.95, -0.3] : [0, 0, 1];
    const p = (a: number, u: number, v: number): P3 => [a + U[0] * u, U[1] * u + V[1] * v, U[2] * u + V[2] * v];
    g.box(p(0, 0.44, 0), [1.3, 0.03, 0.2], { c: wood, mat: MAT.wood }, [1, 0, 0], U);
    g.box(p(0, 0.66, 0.2), [1.3, 0.3, 0.03], { c: mul(wood, 1.15), mat: MAT.wood }, [1, 0, 0], U);
    g.box(p(0, 0.98, 0.21), [1.32, 0.035, 0.05], { c: mul(wood, 1.6), mat: MAT.wood }, [1, 0, 0], U);
    for (const s of [-1, 1]) g.box(p(s * 1.3, 0.5, 0.05), [0.04, 0.54, 0.27], { c: mul(wood, 1.4), mat: MAT.wood }, [1, 0, 0], U);
  };
  const rows: Array<[number, number]> = [[-4.75, -1.75], [4.75, -1.75], [-4.9, -2.85], [4.9, -2.85], [-5.0, -3.95], [5.0, -3.95]];
  rows.forEach(([x, z], i) => pew(x + (drowned ? (rnd(i, 1) - 0.5) * 0.5 : 0), z, drowned ? (rnd(i, 2) - 0.5) * 0.7 : 0, drowned && i % 3 === 1));
  if (!drowned) {
    // The city in its pews, with its backs to us: a head and a pair of shoulders each, no two the same.
    const coats = [C.slate, C.plum, C.teal, C.dust, C.rose, C.brass, C.panel, C.sage];
    rows.forEach(([x, z], i) => {
      for (let k = 0; k < 4; k++) {
        const q = rnd(i * 5 + k, 8);
        if (q < 0.12) continue;
        const g = at(x - 0.98 + k * 0.65 + (q - 0.5) * 0.14, 0, z - 0.04, 0, 0.055);
        const h = 1.14 + 0.16 * rnd(i * 5 + k, 9);
        const c = mul(mixc(coats[floor(rnd(i * 5 + k, 10) * 8)], C.lilac, 0.12), 0.75);
        g.tube([[0, 0.42, 0], [0, 0.7, 0.01], [0, h - 0.2, 0.02], [0, h - 0.08, 0.01], [0, h - 0.03, 0]], [[0.16, 0.2], [0.15, 0.21], [0.145, 0.225], [0.1, 0.15], [0.05, 0.055]], { c, mat: MAT.coat, seg: 9 });
        const head: P3 = [(q - 0.5) * 0.05, h + 0.09, -0.01];
        g.ball(head, [0.095, 0.12, 0.1], { c: C.bone, mat: MAT.skin, seg: 8 });
        const kind = k + i;
        if (kind % 3 === 0) g.ball(add(head, [0, 0.01, 0.02]), [0.125, 0.15, 0.13], { c: mul(c, 1.35), mat: MAT.cloth, seg: 8 }, (n) => n[2] > -0.5);
        else {
          g.ball(add(head, [0, 0.03, 0.025]), [0.108, 0.115, 0.105], { c: mul(mixc(C.brass, C.dust, q), kind % 2 ? 0.7 : 0.35), mat: MAT.hair, seg: 8 }, (n) => n[2] > -0.35 || n[1] > 0.5);
          if (kind % 3 === 1) g.ball(add(head, [0, 0.1, 0.08]), 0.05, { c: mul(mixc(C.brass, C.dust, q), 0.6), mat: MAT.hair, seg: 6 });
        }
      }
    });
  } else {
    // What the river has brought in and not taken out again: pages, flat on the water, and a hymn-board.
    for (let i = 0; i < 34; i++) {
      const x = -6.6 + 13.2 * rnd(i, 21);
      const z = -5.4 + 6.4 * rnd(i, 22);
      if (abs(x) < 2.9 && z < -1.5) continue;
      const e = rnd(i, 23) * TAU;
      at(x, 0.435, z, 0, 0.045).strip([[-0.12 * cos(e), 0, -0.12 * sin(e)], [0, 0.006, 0], [0.12 * cos(e), 0.002, 0.12 * sin(e)]], 0.17, [-sin(e), 0, cos(e)], { c: mul(C.bone, 0.7 + 0.3 * rnd(i, 24)), mat: MAT.script, glow: 0.07, rim: 0 });
    }
  }
  return m;
}

/** S, E, R, A, as strokes on a square: across, and away from us. */
const SERA: Array<Array<Array<[number, number]>>> = [
  [[[0.9, 0.85], [0.6, 1], [0.25, 0.92], [0.12, 0.72], [0.35, 0.54], [0.7, 0.44], [0.88, 0.24], [0.65, 0.04], [0.3, 0], [0.05, 0.14]]],
  [[[0.88, 1], [0.12, 1], [0.12, 0.5], [0.12, 0], [0.9, 0]], [[0.12, 0.52], [0.72, 0.52]]],
  [[[0.12, 0], [0.12, 0.5], [0.12, 1], [0.65, 1], [0.88, 0.8], [0.68, 0.52], [0.12, 0.5]], [[0.45, 0.5], [0.92, 0]]],
  [[[0.02, 0], [0.5, 1], [0.98, 0]], [[0.22, 0.36], [0.78, 0.36]]],
];

const lampsOn = (): number => clamp(1 - now.dark / 7);

const COURT: Room = {
  ground: { kind: GROUND.flags, a: [0.24, 0.27, 0.4], b: [0.46, 0.45, 0.54], wet: 0.2 },
  air: () => {
    const k = lampsOn();
    return { sunDir: [-0.25, 0.5, 0.55], sun: [lerp(0.42, 0.75, k), lerp(0.48, 0.58, k), lerp(0.85, 0.55, k)], amb: [lerp(0.115, 0.34, k), lerp(0.135, 0.25, k), lerp(0.26, 0.22, k)], fog: [lerp(0.03, 0.10, k), lerp(0.045, 0.065, k), lerp(0.10, 0.06, k)], fogK: 0.022, matteK: 1, tint: [1, 1, 1.01] };
  },
  build: () => court(now.drowned),
  low: () => now.deep,
  live: (g, L, t) => {
    const f = v0(g, none, [0, 0, 0], 0.05);
    const low = now.deep;
    let up = 0;
    for (const l of LAMPS) {
      // A row goes out over a second: it dips, and it smokes.
      const k = clamp(1 - (now.dark - l.row) * 1.2);
      const gut = k < 1 ? 0.55 + 0.45 * sin(t * 23 + l.q * 40) : 1;
      if (k > 0.03) {
        const h = 0.15 * k * (0.86 + 0.14 * sin(t * 6 + l.q * 60)) * (0.75 + 0.25 * gut);
        const p: P3 = [l.x + 0.012 * sin(t * 3.3 + l.q * 30), l.y - low + 0.01 + h / 2, WALL + 0.12];
        fleck(f, p, 0.062, h, mul(mixc(C.gold, C.ember, 0.18 + 0.3 * l.q), 1.7 * k * gut), MAT.wax, 2.1);
        up++;
      } else if (now.dark < 7) {
        const a = clamp(now.dark - l.row - 0.8) * clamp(2.6 - (now.dark - l.row));
        if (a > 0.05) {
          const q = toPage([l.x + 0.05 * sin(t + l.q * 20), l.y + 0.25 + 0.2 * frac(t * 0.5 + l.q), WALL + 0.2]);
          g.letter(q[0], q[1], 8, '~', mul(C.dust, 0.5 * a), 0, 0);
        }
      }
    }
    // What two hundred little flames come to, together.
    const k = lampsOn();
    if (up) for (const x of [-5.6, 0, 5.6]) L.push({ p: [x, lerp(1.2, 2.7, k), -5.0], r: 4.2, c: mul([3.6, 2.05, 0.82], k * (0.96 + 0.04 * sin(t * 5 + x))) });
    // The window: cold, and always there.
    L.push({ p: [0, 3.6 - low, -5.3], r: 3.4, c: mul([0.75, 0.68, 1.35], 1 - 0.55 * k) });
    if (k > 0.02) L.push({ p: [0.6, 2.9, 3.4], r: 5.2, c: mul([1.5, 0.98, 0.5], k) });
    // Dark, there is only the night, coming in over the doors behind us.
    if (k < 0.98) L.push({ p: [3.6, 3.1, 1.2], r: 5.4, c: mul([0.5, 0.6, 1.05], 1 - k) });
    // The altar's lamp, and what it says.
    const ax = -1.12;
    const ay = 1.55 - low;
    const G = v0(g, L, [ax, ay, -4.0], 0.04);
    if (!now.drowned) {
      const turn = t * 0.8;
      const lit = now.altar ? 1 : 0;
      G.tube([[0, 0, 0], [0, 0.03, 0], [0, 0.06, 0]], [0.12, 0.11, 0.05], { c: C.brass, mat: MAT.metal, seg: 10 });
      if (lit) G.flame([0, 0.07, 0], 0.2, t, 2.3, 3.4, 1.25);
      G.tube([[0, 0.08, 0], [0, 0.26, 0], [0, 0.42, 0]], [0.2, 0.17, 0.11], { c: (u) => mul(mixc(C.gold, C.ember, 0.25), frac(u * 5 + turn * 0.16) < 0.24 ? 1.6 : 0.55), mat: MAT.paper, glow: lit ? 0.75 : 0.02, seg: 20 }, false);
      hoop(G, (q) => [cos(q) * 0.2, 0.08, sin(q) * 0.2], 16, 0.012, { c: C.gold, mat: MAT.metal, seg: 4 });
      hoop(G, (q) => [cos(q) * 0.11, 0.42, sin(q) * 0.11], 12, 0.012, { c: C.gold, mat: MAT.metal, seg: 4 });
    }
    if (now.name > 0) {
      // It comes across the floor from the lamp, a letter at a time, and stays while she reads it.
      const age = 4.2 - now.name;
      const out = clamp(now.name / 0.9);
      const F = v0(g, none, [0, 0.014, 0], 0.05);
      SERA.forEach((ch, i) => {
        const e = ramp(0.1 + i * 0.28, 0.75 + i * 0.28, age) * out;
        if (e <= 0.01) return;
        // Each letter slides out from the lamp's foot to its place, on the bare floor in front of everyone.
        const lay = ([u, v]: [number, number]): P3 => [lerp(ax, (-2.62 + i * 1.36 + u * 1.12) * lerp(1.04, 0.92, v), 0.4 + 0.6 * e), 0, lerp(-1.6, lerp(1.12, -0.28, v), 0.3 + 0.7 * e)];
        for (const st of ch) for (let j = 1; j < st.length; j++) {
          const a = lay(st[j - 1]);
          const b = lay(st[j]);
          const n = hypot(b[0] - a[0], b[2] - a[2]) || 1;
          const d: P3 = [(b[0] - a[0]) / n, 0, (b[2] - a[2]) / n];
          // Seen this low, a stroke that runs across has to be laid broader than one that runs away.
          F.strip([add(a, d, -0.04), add(b, d, 0.04)], 0.11 + 0.10 * abs(d[0]), [-d[2], 0, d[0]], { c: mul(mixc(C.gold, C.ember, 0.2), 1.1 * e), mat: MAT.wax, glow: 1.9, rim: 0 });
        }
      });
      L.push({ p: [0, 0.8, 0.5], r: 2.4, c: mul([1.7, 1.05, 0.42], out * clamp(age)) });
    }
    if (now.oldMan) {
      // Frost on the boards under somebody who isn't quite standing on them.
      const x = (149 * 6 - 480) * metre(-0.6);
      for (let i = 0; i < 16; i++) {
        const e = i * 2.4;
        const r = 0.34 + 0.36 * rnd(i, 4);
        f.strip([[x + cos(e) * 0.12, 0.012, -0.6], [x + cos(e) * r, 0.012, -0.6 + sin(e) * r * 0.8]], [0.03, 0.004], [-sin(e), 0, cos(e)], { c: mul(C.frost, 0.8), mat: MAT.glass, glow: 0.18 + 0.16 * max(0, sin(t * 3 + i)) });
      }
    }
  },
};

// ---------------------------------------------------------------- Pell's boat, at night

const HULL = 3.0;
const beam = (s: number): number => 0.66 * (1 - abs(s) ** 2.7) + 0.02;
const wale = (s: number): number => 0.44 + 0.34 * abs(s) ** 3.2;

const BOAT: Room = {
  ground: { kind: GROUND.water, a: [0.05, 0.07, 0.13], b: [0.1, 0.13, 0.2], wet: 1 },
  air: () => ({ sunDir: [-0.35, 0.6, 0.55], sun: [0.42, 0.52, 0.85], amb: [0.085, 0.11, 0.2], fog: [0.012, 0.018, 0.04], fogK: 0.05, matteK: 1, tint: [1, 1, 1.02] }),
  build: () => {
    const m = new Mesh();
    // The far bank: reeds, and roofs with nobody under them.
    for (let i = 0; i < 26; i++) {
      const g = new Fig(m, none, [-19 + i * 1.5 + rnd(i, 1), 0, -30], 1, 1, 0, 0.17);
      const h = 0.7 + 1.5 * rnd(i, 2) + (i < 10 ? 1.0 : 0);
      const w = 0.7 + 0.6 * rnd(i, 3);
      g.box([0, h / 2, 0], [w, h / 2, 0.4], { c: mul(C.slate, 0.55), mat: MAT.stone, rim: 0 });
      if (rnd(i, 4) > 0.3) g.tube([[0, h - 0.1, 0], [0, h + 0.9 * rnd(i, 5) + 0.4, 0]], [w * 1.3, 0.02], { c: mul(C.slate, 0.4), mat: MAT.wood, seg: 4, rim: 0 });
    }
    for (let i = 0; i < 90; i++) {
      const z = -9 - 15 * rnd(i, 7);
      const x = (rnd(i, 6) - 0.5) * 26;
      const h = 0.5 + 0.8 * rnd(i, 8);
      new Fig(m, none, [x, 0, z], 1, 1, 0, 0.09).strip([[0, -0.1, 0], [0.04, h * 0.6, 0], [0.16 * (rnd(i, 9) - 0.2), h, 0]], [0.035, 0.028, 0.004], [1, 0, 0], { c: mul(C.teal, 0.3), mat: MAT.leaf });
    }
    return m;
  },
  live: (g, L, t) => {
    // The Row, one line of light, going behind the bend.
    if (now.row > 0.01) for (let i = 0; i < 26; i++) {
      const x = -14 + i * 0.62 + 0.4 * (rnd(i, 1) - 0.5);
      if (rnd(i, 7) < 0.12) continue;
      const big = 0.6 + 0.8 * rnd(i, 4);
      const p = toPage([x, 0.5 + 0.5 * rnd(i, 2) ** 2, -29]);
      g.disc(p[0], p[1], 22 * big, mul(C.ember, 0.35 * now.row * big));
      g.disc(p[0], p[1], 7 * big, mul(C.gold, 0.9 * now.row));
      g.streak(p[0], p[1] + 24, 30 * big, 2.4, Math.PI / 2, mul(C.ember, 0.30 * now.row * (0.7 + 0.3 * sin(t * 2 + i))));
    }
    for (let i = 0; i < 46; i++) g.letter(960 * rnd(i, 31), 30 + 130 * rnd(i, 32), 6 + 3 * rnd(i, 33), '.', mul(C.frost, 0.32 + 0.3 * max(0, sin(t * 0.9 + i * 2))), 0, 0);
    const bob = 0.018 * sin(t * 0.9);
    const f = v0(g, L, [0, bob - 0.02, -0.75], 0.06);
    f.bend = 0;
    const wood = mul(mixc(C.brass, C.slate, 0.35), 0.95);
    const plank = (_u: number, v: number): RGB => mul(wood, v > 0.93 || frac(v * 4) < 0.1 ? 0.4 : v < 0.1 ? 1.5 : 1);
    // Its side to us, strake over strake, its far side seen from within, and its bottom boards.
    sheet(f, (u, v) => { const s = 1 - 2 * u; const b = beam(s); const y = lerp(wale(s), -0.14, v); return [s * HULL * (1 - 0.07 * v), y, b * (1 - 0.42 * v * v)]; }, 26, 5, { c: plank, mat: MAT.wood });
    sheet(f, (u, v) => { const s = 1 - 2 * u; const b = beam(s); const y = lerp(wale(s), 0.05, v); return [s * HULL * (1 - 0.05 * v), y, -b * (1 - 0.3 * v * v)]; }, 20, 3, { c: (u, v) => mul(plank(u, v), 0.8), mat: MAT.wood });
    sheet(f, (u, v) => { const s = 1 - 2 * u; return [s * HULL * 0.9, 0.1, lerp(-1, 1, v) * beam(s) * 0.8]; }, 12, 1, { c: mul(wood, 0.5), mat: MAT.wood });
    for (const z of [-1, 1]) f.rod(Array.from({ length: 15 }, (_, i): P3 => { const s = i / 7 - 1; return [s * HULL, wale(s) + 0.015, z * beam(s)]; }), 0.032, { c: mul(wood, 1.5), mat: MAT.wood });
    for (const s of [-1, 1]) f.tube([[s * HULL * 0.985, 0.0, 0], [s * HULL * 1.0, 0.5, 0], [s * HULL * 1.03, wale(1) + 0.16, 0]], [0.05, 0.045, 0.03], { c: mul(wood, 1.3), mat: MAT.wood, seg: 7 });
    for (const x of [-1.75, 0.35, 1.6]) f.box([x, 0.33, 0], [0.13, 0.025, beam(x / HULL) * 0.93], { c: mul(wood, 1.2), mat: MAT.wood });
    // The sleepers under their coats: a long back that breathes, a head, and somebody's hand on the side.
    const sleeper = (x: number, z: number, c: RGB, i: number, hair: RGB): void => {
      const b = 0.022 * sin(t * 1.15 + i * 2.1);
      f.tube([[x + 0.62, 0.34, z], [x + 0.42, 0.43 + b * 0.5, z], [x + 0.12, 0.5 + b, z], [x - 0.12, 0.54 + b, z], [x - 0.28, 0.46, z]], [0.05, 0.17, 0.22, 0.21, 0.08], { c: (u, v) => mul(c, 0.8 + 0.25 * sin(u * 25 + v * 9)), mat: MAT.coat, seg: 11, fold: 0.07, folds: 6 });
      f.ball([x - 0.38, 0.56, z + 0.05], [0.12, 0.1, 0.1], { c: C.bone, mat: MAT.skin, seg: 9 });
      f.ball([x - 0.4, 0.59, z + 0.01], [0.128, 0.105, 0.112], { c: hair, mat: MAT.hair, seg: 9 }, (n) => n[2] < 0.35 || n[1] > 0.35);
    };
    sleeper(-0.95, 0.12, mul(C.brass, 0.75), 0, mul(C.sage, 0.6));
    sleeper(0.25, 0.2, mul(mixc(C.slate, C.teal, 0.4), 0.9), 1, mul(C.panel, 1.5));
    if (now.asleep) {
      sleeper(1.42, 0.16, mul(C.sage, 0.55), 2, mul(C.sage, 0.7));
      // His book, shut on his chest.
      f.box([1.36, 0.78 + 0.022 * sin(t * 1.15 + 4.2), 0.2], [0.12, 0.022, 0.085], { c: mul(C.plum, 0.9), mat: MAT.paper }, [0.95, 0.12, 0]);
    }
    // Odalys's place, once she has gone.
    if (now.folded) for (let i = 0; i < 4; i++) f.box([0.35, 0.375 + i * 0.034, 0.05], [0.16 - 0.01 * i, 0.017, 0.12], { c: mul(C.bone, 0.9 - 0.08 * (i % 2)), mat: MAT.cloth });
    L.push({ p: [1.2, 1.9, 2.4], r: 4, c: [0.42, 0.52, 0.95] });
    L.push({ p: [2.5, 1.9, 0.7], r: 2.0, c: [0.95, 0.68, 0.42] });
    L.push({ p: [-0.6, 0.95, 0.2], r: 2.2, c: mul([1.5, 0.92, 0.4], 0.95 + 0.05 * sin(t * 8)) });
  },
  wind: (t) => 0.25 + 0.12 * sin(t * 0.7),
};

// ---------------------------------------------------------------- under the water

const VOID: Ground = { kind: GROUND.earth, a: [0, 0, 0], b: [0, 0, 0], wet: 0 };
const deepAir: Air = { sunDir: [0, 1, 0.2], sun: [0.05, 0.075, 0.13], amb: [0.022, 0.032, 0.062], fog: [0.0, 0.0, 0.0], fogK: 0.2, matteK: 1, tint: [0.94, 1, 1.08] };
/** Where she is on the page as she goes down (px): her feet, and how tall. */
export function sinking(): { x: number; foot: number; tall: number; flame: number } {
  const e = max(0, now.end);
  const k = smooth(clamp(e / 7));
  return { x: 480 + 12 * sin(now.sink * 0.5), foot: 300 + min(40, now.sink * 2) + 70 * k, tall: 190 * (1 - 0.62 * k), flame: 0.95 * (1 - 0.8 * k) };
}

const UNDER: Room = {
  ground: VOID,
  air: () => deepAir,
  build: () => new Mesh(),
  live: (g, L, t) => {
    const me = sinking();
    const lamp: [number, number] = [me.x + me.tall * 0.16, me.foot - me.tall * 0.52];
    // The light goes only so far in it.
    for (const [r, c] of [[2.5, 0.05], [1.5, 0.07], [0.8, 0.09]]) g.disc(lamp[0], lamp[1], me.tall * r, mul([1.0, 0.72, 0.42], c * (0.4 + me.flame)));
    const at = (x: number, y: number, z: number): P3 => [(x - 480) * metre(z), CAM.h + (CAM.hz - y) * metre(z), z];
    const f = v0(g, none, [0, 0, 0], 0.06);
    // Pages, going down slower than she is: past her, and up.
    for (let i = 0; i < 38; i++) {
      const px = 960 * rnd(i, 5);
      // (None between us and her.)
      const z = abs(px - me.x) < 120 ? -5 + 3 * rnd(i, 3) : -5 + 9 * rnd(i, 3);
      const sp = (9 + 15 * rnd(i, 2)) * (1 + (z + 5) * 0.09);
      const y = 440 - ((rnd(i, 9) * 460 + now.sink * sp) % 470);
      const p = at(px + 22 * sin(t * 0.5 + i), y, z);
      const a = t * (0.35 + 0.5 * rnd(i, 6)) * (i % 2 ? 1 : -1) + i;
      const b = sin(t * 0.6 + i * 2);
      const A: P3 = [cos(a), 0.35 * b, sin(a)];
      const D: P3 = [-sin(a) * 0.5, 0.86, cos(a) * 0.5];
      const w = 0.2 + 0.12 * rnd(i, 7);
      const d = hypot(p[0] - at(lamp[0], lamp[1], z)[0], p[1] - at(lamp[0], lamp[1], z)[1], z * 0.7);
      const li = exp(-d * 0.55) * (0.3 + me.flame);
      f.strip([add(p, D, -w * 0.72), add(add(p, D, -w * 0.2), A, 0.03), add(add(p, D, w * 0.3), A, -0.02), add(p, D, w * 0.72)], w, A, { c: mul(C.bone, 0.34), mat: MAT.script, glow: 0.10 + 1.1 * li, rim: 0.4 });
      // The ink comes off them a letter at a time.
      if (i % 3 === 0) { const q = toPage(p); for (let j = 0; j < 3; j++) { const v = frac(t * 0.13 + j / 3 + i * 0.17); g.letter(q[0] + 14 * sin(i + j * 2 + v * 3), q[1] - 6 - 46 * v, 9, String.fromCharCode(0xe000 + ((i * 5 + j * 7) % 26)), mul(C.dust, (0.18 + 0.9 * li) * sin(Math.PI * v)), sin(t * 0.4 + i + j), 0); } }
    }
    // Her breath, going the way she isn't.
    for (let i = 0; i < 14; i++) {
      const v = frac(t * 0.16 + i / 14);
      const x = me.x + (6 + 14 * v) * sin(t * 1.4 + i * 2.2);
      g.ring(x, me.foot - me.tall * 0.95 - v * 230, 3 + 5 * v * rnd(i, 1) + 2, 3 + 5 * v * rnd(i, 1) + 2, mul(C.frost, 0.5 * (1 - v) * (0.3 + me.flame)), 1.4);
    }
    if (now.book > 0.05) {
      // Where he was there is a book, turning over slowly, going down.
      const v = clamp(now.sink / 26);
      const p = at(690 + 10 * sin(t * 0.5), 150 + 190 * v, 1);
      const B = new Fig(g.dyn, none, p, now.book, 1, 0, 0.035);
      const a = t * 0.45;
      const X: P3 = [cos(a), sin(a) * 0.8, 0.3];
      const N: P3 = [-sin(a), cos(a) * 0.8, 0.5];
      for (const s of [-1, 1]) {
        B.box(mul([X[0], X[1], X[2]], s * 0.14), [0.14, 0.02, 0.19], { c: mul(C.plum, 0.8), mat: MAT.cloth, glow: 0.1 }, add(X, N, 0.25 * s), N);
        B.box(add(mul([X[0], X[1], X[2]], s * 0.13), N, 0.03), [0.12, 0.014, 0.17], { c: mul(C.bone, 0.8), mat: MAT.script, glow: 0.16 }, add(X, N, 0.25 * s), N);
      }
      L.push({ p: add(p, [0.4, 0.5, 0.9]), r: 1.5, c: mul([0.5, 0.55, 0.72], now.book) });
    }
  },
  wind: (t) => 0.55 * sin(t * 0.55) + 0.2 * sin(t * 1.3),
};

// ---------------------------------------------------------------- a face, going

const FACE: Room = {
  ground: VOID,
  air: () => ({ sunDir: [0.55, 0.45, 0.6], sun: [0.30, 0.36, 0.70], amb: [0.09, 0.095, 0.17], fog: [0.01, 0.012, 0.025], fogK: 0.01, matteK: 1, tint: [1, 1, 1] }),
  build: () => new Mesh(),
  live: (g, L, t) => {
    // What is left of him: each part goes in its own time, the mouth last.
    const l = now.smooth;
    const left = (a: number, b: number): number => 1 - ramp(a, b, l);
    const eyes = left(0.30, 0.66);
    const brow = left(0.22, 0.56);
    const nose = left(0.42, 0.85);
    const lips = left(0.55, 0.97);
    const z = 1.5;
    const px = metre(z);
    const O: P3 = [0, CAM.h + (CAM.hz - 212) * px, z];
    const H = v0(g, L, O, 0.04);
    H.turn(0.12 * sin(t * 0.35) + 0.16);
    const bump = (x: number, y: number, a: number, b: number): number => exp(-(x * x) / (a * a) - (y * y) / (b * b));
    const breath = 0.006 * sin(t * 1.9);
    const at = (u: number, v: number): P3 => {
      const e = (0.5 - u) * 3.7;
      const y = cos(v * Math.PI * 0.985 + 0.02);
      const r = sqrt(max(0, 1 - y * y));
      // An egg, narrower at the jaw.
      const jaw = y < 0 ? 1 - 0.2 * y * y - 0.05 * y : 1;
      const x = sin(e) * r * 0.78 * jaw;
      let q = cos(e) * r * 0.84 * jaw;
      const Y = y * 1.12;
      const f = max(0, cos(e));
      q += 0.075 * brow * bump(abs(x) - 0.27, Y - 0.30, 0.24, 0.085) * f;
      q -= 0.135 * eyes * bump(abs(x) - 0.29, Y - 0.12, 0.17, 0.12) * f;
      q += 0.24 * nose * bump(x, Y + 0.13, 0.085 + 0.05 * clamp((0.05 - Y) * 3), 0.2) * f + 0.08 * nose * bump(x, Y - 0.12, 0.07, 0.2) * f;
      q -= 0.045 * nose * bump(abs(x) - 0.17, Y + 0.24, 0.05, 0.05) * f;
      q += 0.05 * lips * bump(abs(x) - 0.42, Y + 0.05, 0.16, 0.16) * f;
      q += 0.10 * lips * bump(x, Y + 0.50, 0.23, 0.075) * f - 0.085 * lips * bump(x, Y + 0.505, 0.22, 0.02) * f;
      q += 0.05 * lips * bump(x, Y + 0.80, 0.19, 0.12) * f - 0.05 * lips * bump(x, Y + 0.65, 0.2, 0.06) * f;
      // Wax finds its own level: a slow slide down the cheeks while it goes.
      q += 0.02 * sin(l * Math.PI) * sin(x * 21 + 2) * sin(Y * 3 + l * 5) * f;
      return [x, Y + breath, q];
    };
    const col = (u: number, v: number): RGB => {
      const p = at(u, v);
      const x = p[0];
      const y = p[1];
      let c = mixc(mixc(C.bone, C.brass, 0.26 * (1 - l)), C.rose, 0.16 * lips * bump(abs(x) - 0.42, y + 0.12, 0.2, 0.17));
      c = mixc(c, mul(C.plum, 0.55), 0.62 * eyes * bump(abs(x) - 0.29, y - 0.12, 0.17, 0.11));
      c = mixc(c, mul(C.rose, 0.72), 0.85 * lips * clamp(1.5 * bump(x, y + 0.50, 0.21, 0.07)));
      c = mixc(c, mul(C.plum, 0.2), 0.9 * lips * bump(x, y + 0.505, 0.2, 0.017));
      c = mixc(c, mul(C.dust, 0.45), 0.8 * brow * clamp(1.5 * bump(abs(x) - 0.29, y - 0.345 + 0.12 * abs(abs(x) - 0.27), 0.17, 0.036)));
      return mul(c, 0.95);
    };
    sheet(H, at, 42, 46, { c: col, mat: l > 0.55 ? MAT.wax : MAT.skin, g: 0.9, rim: 0.7 });
    // Eyes, looking for somebody; the lids come down and don't stop.
    if (eyes > 0.02) for (const s of [-1, 1]) {
      const look = 0.05 * sin(t * 1.7) + 0.02 * sin(t * 4.1);
      const o = eyes;
      const c: P3 = [s * 0.285, 0.12, 0.655 - 0.1 * (1 - o)];
      H.ball(c, [0.105, 0.062 * o, 0.075], { c: C.paper, mat: MAT.wax, glow: 0.12, seg: 12, rim: 0 });
      H.ball([c[0] + look, c[1], c[2] + 0.052], [0.044, 0.05 * o, 0.032], { c: mul(C.teal, 0.5), mat: MAT.glass, seg: 10, rim: 0 });
      H.ball([c[0] + look, c[1], c[2] + 0.075], [0.021, 0.026 * o, 0.014], { c: C.black, mat: MAT.skin, seg: 7, rim: 0 });
      H.ball([c[0] + look - 0.018, c[1] + 0.018 * o, c[2] + 0.088], 0.008, { c: C.paper, mat: MAT.wax, glow: 2.2 * o, seg: 5, rim: 0 });
      H.tube([-1, -0.5, 0, 0.5, 1].map((q): P3 => [c[0] + q * 0.115, c[1] + 0.066 * o * (1 - q * q) - 0.004, c[2] + 0.062 - 0.045 * q * q]), [0.014], { c: mul(C.plum, 0.4), mat: MAT.skin, seg: 5 });
    }
    for (const s of [-1, 1]) H.ball([s * 0.79, 0.02, -0.06], [0.07, 0.17 * (0.7 + 0.3 * lips), 0.1], { c: mixc(C.bone, C.brass, 0.3 * (1 - l)), mat: MAT.skin, seg: 9 });
    // His cap, his hair at the sides of it, his neck and his good coat.
    H.ball([0, 0.62, -0.08], [0.92, 0.58, 0.96], { c: (u, v) => mul(mixc(C.sage, C.slate, 0.35), 0.6 + 0.12 * sin(u * 60 + v * 22)), mat: MAT.cloth, seg: 26 }, (n) => n[1] > -0.12);
    H.tube([[0, 0.51, -0.08], [0, 0.6, -0.08], [0, 0.66, -0.08]], [[0.945, 0.905], [0.97, 0.93], [0.955, 0.915]], { c: mul(C.sage, 0.5), mat: MAT.cloth, seg: 28 }, false);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) H.strip([[s * (0.74 - i * 0.012), 0.55, 0.22 - i * 0.09], [s * 0.82, 0.36, 0.2 - i * 0.09], [s * 0.79, 0.16 + 0.07 * rnd(i, 2), 0.18 - i * 0.09]], [0.07, 0.06, 0.012], [0, 0, 1], { c: mul(C.dust, 0.5), mat: MAT.hair });
    H.tube([[0, -0.75, -0.12], [0, -1.15, -0.14], [0, -1.35, -0.16]], [0.4, 0.42, 0.55], { c: mixc(C.bone, C.brass, 0.25 * (1 - l)), mat: MAT.skin, seg: 16 }, false);
    H.tube([[0, -1.0, -0.12], [0, -1.18, -0.14], [0, -1.42, -0.18], [0, -2.9, -0.2]], [[0.52, 0.5], [0.85, 0.6], [1.6, 0.7], [1.85, 0.75]], { c: (u) => mul(mixc(C.teal, C.slate, 0.3), 0.55 + 0.05 * sin(u * 70)), mat: MAT.coat, seg: 26, fold: 0.03, folds: 9 }, false);
    // What he was called, leaving by the places it was kept.
    const go = sin(Math.PI * clamp((l - 0.16) * 1.21));
    if (go > 0.02) for (let i = 0; i < 42; i++) {
      const v = frac(t * 0.42 + rnd(i, 11));
      const e = rnd(i, 12) * TAU;
      const from = [[-0.29, 0.12], [0.29, 0.12], [0, -0.13], [0, -0.5]][i % 4];
      const p = toPage(H.out([from[0] + cos(e) * (0.08 + 0.9 * v), from[1] + sin(e) * 0.08 + 0.75 * v, 0.95]));
      g.letter(p[0], p[1], 9 + 5 * rnd(i, 13), String.fromCharCode(0xe000 + ((i * 11) % 26)), mul(i % 3 ? C.bone : C.gold, 1.1 * go * sin(Math.PI * v)), sin(t + i) * 0.8, 0);
    }
    // Candles to one side of him; the cold window to the other.
    L.push({ p: [O[0] - 2.0, O[1] + 0.5, z + 2.1], r: 3.4, c: mul([4.6, 2.9, 1.35], 0.9 + 0.07 * sin(t * 7.3) + 0.05 * sin(t * 12.1)) });
    L.push({ p: [O[0] + 2.6, O[1] + 0.9, z + 0.6], r: 2.2, c: [0.45, 0.52, 1.1] });
  },
};

// ---------------------------------------------------------------- the lamp, in her hands

/** A hand laid round the lamp from one side: a palm at the side of it, four fingers coming round the front, a thumb up. */
function hold(g: Fig, side: number, y: number, R: number, c: RGB, old: boolean, sleeve: RGB, trim: RGB, t: number): void {
  const skin = (v: number): RGB => mul(mixc(c, C.rose, old ? 0.1 : 0.2 * v), old ? 0.86 : 1);
  const give = 0.012 * sin(t * 1.3 + side + y);
  const k = old ? 0.9 : 1;
  for (let i = 0; i < 4; i++) {
    // The fingers, each a little lower and a little shorter than the one above it.
    const reach = [1.12, 1.24, 1.18, 0.98][i] + give;
    const yy = y + 0.27 - i * 0.165;
    const w = (i === 3 ? 0.072 : 0.086) * k;
    const p: P3[] = [];
    const rr: number[] = [];
    for (let j = 0; j <= 7; j++) {
      const v = j / 7;
      const e = -0.42 + v * (reach + 0.42);
      const knuckle = max(0, 1 - abs(v - 0.45) * 8) + max(0, 1 - abs(v - 0.74) * 8);
      const out = R + w * 0.75 + 0.13 * sin(clamp(v * 1.4) * Math.PI) * (1 - v * 0.6);
      p.push([side * cos(e) * out, yy - 0.05 * v * v - (old ? 0.02 : 0) * sin(v * 9), sin(e) * out]);
      rr.push(j === 7 ? w * 0.45 : w * (1.06 - 0.28 * v + (old ? 0.24 : 0.1) * knuckle));
    }
    g.tube(p, rr, { c: (_u, v) => skin(v > 0.85 ? 1 : abs(v - 0.45) < 0.05 || abs(v - 0.74) < 0.05 ? 0.8 : 0), mat: MAT.skin, seg: 10, rim: 0.7 });
    const n = p[6];
    g.ball([n[0] * 1.015, n[1] + 0.012, n[2] + w * 0.62], [w * 0.42, w * 0.5, w * 0.2], { c: mixc(C.bone, C.rose, 0.12), mat: MAT.wax, seg: 7, rim: 0 });
  }
  g.ball([side * (R + 0.16), y + 0.0, -0.1], [0.19, 0.37, 0.27], { c: skin(0.3), mat: MAT.skin, seg: 14 });
  g.tube([[side * (R + 0.2), y + 0.22, 0.0], [side * (R + 0.14), y + 0.42, 0.16], [side * (R - 0.02), y + 0.56, 0.3], [side * (R - 0.14), y + 0.64, 0.36]], [0.12 * k, 0.1 * k, 0.088 * k, 0.04], { c: skin(0.4), mat: MAT.skin, seg: 10 });
  // Lines on the back of an old hand.
  if (old) for (let i = 0; i < 3; i++) g.rod([[side * (R + 0.34), y + 0.16 - i * 0.15, 0.03], [side * (R + 0.27), y + 0.2 - i * 0.16, 0.18]], 0.014, { c: mul(C.lilac, 0.55), mat: MAT.skin });
  const drop = old ? -0.05 : -0.55;
  g.tube([[side * (R + 0.26), y - 0.04, -0.14], [side * (R + 0.5), y - 0.14 + drop * 0.2, -0.16], [side * (R + 0.75), y - 0.24 + drop * 0.5, -0.18]], [0.2, 0.15, 0.17], { c: skin(0), mat: MAT.skin, seg: 11 });
  const q = (v: number): P3 => [side * (R + 0.62 + v * 4.9), y - 0.2 + drop * (0.4 + v * 2.0) - (old ? 0.5 * v : 0), -0.17 - v * 0.9];
  g.tube([q(0), q(0.01), q(0.05), q(0.06), q(0.25), q(0.6), q(1)], [0.24, 0.29, 0.29, 0.28, 0.35, 0.46, 0.56], { c: (_u, v) => (v < 0.4 ? trim : sleeve), mat: MAT.coat, seg: 18, fold: 0.07, folds: 8 }, false);
}

const HANDS: Room = {
  ground: VOID,
  air: () => ({ sunDir: [0.5, 0.5, 0.6], sun: [0.16, 0.2, 0.4], amb: [0.06, 0.065, 0.12], fog: [0.01, 0.012, 0.025], fogK: 0.01, matteK: 1, tint: [1, 1, 1] }),
  build: () => new Mesh(),
  live: (g, L, t) => {
    const z = 1.5;
    const px = metre(z);
    const O: P3 = [0, CAM.h + (CAM.hz - 232) * px, z];
    const G = new Fig(g.dyn, L, O, 1.06, 1, 0, 0.036);
    const brass = (u: number, v: number): RGB => mul(mixc(C.brass, C.gold, 0.3 + 0.2 * sin(u * 9 + v * 5)), 0.9);
    const f = 1 + 0.06 * sin(t * 7.1) + 0.05 * sin(t * 11.7);
    // Its foot, its cap, four posts, a ring to carry it by, and the oldest flame there is.
    G.tube([[0, -1.0, 0], [0, -0.9, 0], [0, -0.82, 0], [0, -0.76, 0]], [0.5, 0.52, 0.46, 0.4], { c: brass, mat: MAT.metal, seg: 26 });
    G.tube([[0, 0.76, 0], [0, 0.82, 0], [0, 0.96, 0], [0, 1.1, 0], [0, 1.18, 0]], [0.42, 0.52, 0.36, 0.14, 0.1], { c: brass, mat: MAT.metal, seg: 26 });
    hoop(G, (q) => [cos(q) * 0.17, 1.34 + sin(q) * 0.17, 0.02], 18, 0.028, { c: brass, mat: MAT.metal, seg: 6 });
    for (let i = 0; i < 6; i++) { const e = (i / 6) * TAU + 0.26; G.rod([[cos(e) * 0.42, -0.8, sin(e) * 0.42], [cos(e) * 0.42, 0.8, sin(e) * 0.42]], 0.028, { c: brass(0.2, 0.3), mat: MAT.metal }); }
    G.tube([[0, -0.76, 0], [0, -0.42, 0]], [0.17, 0.15], { c: C.bone, mat: MAT.wax, glow: 0.5, seg: 14 });
    G.flame([0, -0.42, 0], 0.72, t, 1.9, 5, 1.7 * f);
    hold(G, -1, -0.34, 0.45, C.bone, false, mul([0.24, 0.31, 0.6], 0.9), C.gold, t);
    hold(G, 1, -0.34, 0.45, C.bone, false, mul([0.24, 0.31, 0.6], 0.9), C.gold, t);
    // Hers over them, older, and not letting go yet.
    hold(G, -1, 0.2, 0.52, mixc(C.bone, C.brass, 0.22), true, mul(C.slate, 0.9), C.brass, t);
    hold(G, 1, 0.2, 0.52, mixc(C.bone, C.brass, 0.22), true, mul(C.slate, 0.9), C.brass, t);
    L.push({ p: [O[0], O[1] - 0.1, z + 1.5], r: 2.3, c: mul([2.5, 1.5, 0.62], f) });
    for (let i = 0; i < 18; i++) {
      const v = frac(t * 0.16 + rnd(i, 1));
      const p = toPage(G.out([(rnd(i, 2) - 0.5) * 2.4 * (0.4 + v), -0.2 + 1.9 * v, 0.3]));
      g.letter(p[0], p[1], 8, String.fromCharCode(0xe000 + ((i * 7) % 26)), mul(C.gold, 0.6 * sin(Math.PI * v)), sin(t + i) * 0.5, 0);
    }
  },
};

// ---------------------------------------------------------------- the shade, half cut, on Aubel's bench

const SHADE: Room = {
  ground: VOID,
  air: () => ({ sunDir: [-0.5, 0.5, 0.6], sun: [0.32, 0.36, 0.62], amb: [0.085, 0.085, 0.14], fog: [0.01, 0.012, 0.025], fogK: 0.01, matteK: 1, tint: [1, 1, 1] }),
  build: () => {
    const m = new Mesh();
    const z = 4.6;
    const y = CAM.h - (352 - CAM.hz) * metre(z);
    const g = new Fig(m, none, [0, y, z], 1, 1, 0, 0.045);
    // The bench: thick boards, cut about by sixty years of this.
    for (let i = 0; i < 4; i++) g.box([0, -0.07, 0.95 - i * 0.62], [5, 0.07, 0.3], { c: mul(mixc(C.brass, C.plum, 0.3), 0.42 + 0.07 * (i % 2)), mat: MAT.wood });
    for (let i = 0; i < 26; i++) {
      const e = rnd(i, 1) * TAU;
      const p: P3 = [(rnd(i, 2) - 0.5) * 4.2, 0.012, -0.3 + 1.35 * rnd(i, 3)];
      g.strip([p, add(p, [cos(e) * 0.05, 0.045, sin(e) * 0.05]), add(p, [cos(e) * 0.11, 0.02, sin(e) * 0.11])], 0.035, [-sin(e), 0, cos(e)], { c: C.gold, mat: MAT.metal });
    }
    for (const [x, h] of [[-1.72, 0.34], [-1.5, 0.2], [1.85, 0.27]]) g.tube([[x, 0, -0.55], [x, h, -0.55], [x, h + 0.02, -0.55]], [0.1, 0.095, 0.04], { c: C.bone, mat: MAT.wax, seg: 10 });
    return m;
  },
  live: (g, L, t) => {
    const z = 4.6;
    const y = CAM.h - (352 - CAM.hz) * metre(z);
    drawThing('shade', g.dyn, L, [-0.1, y, z], t, 0, (x, yy, size, ch, c, turn) => g.letter(x, yy, size * 1.5, ch, c, turn, 0));
    const f = v0(g, L, [0, y, z], 0.04);
    f.flame([-1.72, 0.36, -0.55], 0.2, t, 0.7, 1.7, 0.7);
  },
};

export const ROOMS: Record<string, Room> = { court: COURT, boat: BOAT, under: UNDER, face: FACE, lamp: HANDS, shade: SHADE };
