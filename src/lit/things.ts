// The things a story page can be about when it is about nobody: her knife and the shade it cut, a lamp on a sea wall
// (lit, or not), and the flowers on the delta a year on. Built standing on the ground at `at`, about as tall as a person.

import { MAT, Mesh, P3, PointLight, RGB, toPage } from './gl';
import { C, Fig, mixc, mul } from './body';
import { TAU, frac, hoop, lerp, rnd } from './cast3';

const { sin, cos } = Math;
export type Thing = 'shade' | 'lamp' | 'lamplit' | 'flowers';
type Letter = (x: number, y: number, size: number, ch: string, c: RGB, turn: number) => void;
const vell = (i: number): string => String.fromCharCode(0xe000 + (i % 26));

/** Aubel's: a shade half cut, set down on the stones with the light still in it, and the knife against it. */
function shade(m: Mesh, lights: PointLight[], at: P3, t: number, letter: Letter): void {
  const g = new Fig(m, lights, at, 1, 1, 0.15, 0.05);
  const lit = 0.75 + 0.1 * sin(t * 3.1) + 0.06 * sin(t * 7.7);
  const R = (v: number): number => lerp(0.78, 0.44, v);
  const Y = (v: number): number => 0.1 + 1.12 * v;
  g.tube([[0, Y(0), 0], [0, Y(0.33), 0], [0, Y(0.66), 0], [0, Y(1), 0]], [R(0), R(0.33), R(0.66), R(1)], { c: (u, v) => mul(mixc(C.gold, C.ember, 0.25 + 0.2 * sin(u * 40)), (0.75 + 0.25 * sin(u * 25)) * (0.8 + 0.3 * v)), mat: MAT.paper, glow: 0.34 * lit, seg: 28 }, false);
  for (const v of [0, 1]) hoop(g, (e) => [cos(e) * (R(v) + 0.01), Y(v), sin(e) * (R(v) + 0.01)], 30, 0.03, { c: mixc(C.brass, C.gold, 0.4), mat: MAT.metal, seg: 7 });
  for (let i = 0; i < 9; i++) { const e = (i / 9) * TAU + 0.2; g.rod([[cos(e) * (R(0) + 0.012), Y(0), sin(e) * (R(0) + 0.012)], [cos(e) * (R(1) + 0.012), Y(1), sin(e) * (R(1) + 0.012)]], 0.014, { c: C.brass, mat: MAT.metal }); }
  hoop(g, (e) => [cos(e) * 0.13, Y(1) + 0.2 + sin(e) * 0.12, 0], 16, 0.014, { c: C.brass, mat: MAT.metal, seg: 5 });
  for (const s of [-1, 1]) g.rod([[s * 0.42, Y(1), 0], [s * 0.1, Y(1) + 0.12, 0]], 0.012, { c: C.brass, mat: MAT.metal });
  // The name, as far as she had got: letters open to the light behind them.
  for (let i = 0; i < 4; i++) {
    const e = 1.12 - i * 0.44;
    const r = R(0.45) + 0.03;
    const p = toPage(g.out([sin(-e + 0.44) * r, Y(0.45), cos(-e + 0.44) * r]));
    letter(p[0], p[1], 27, vell([0, 20, 1, 4][i]), mul(C.paper, (i === 3 ? 0.55 : 1.5) * lit), 0);
  }
  g.light([0, 0.75, 1.15], 2.6, mul([2.1, 1.25, 0.5], lit));
  // The knife, its point in the last letter.
  const k: P3 = [0.44, 0.7, 0.62];
  const d: P3 = [0.52, 0.5, 0.42];
  const q = (s: number): P3 => [k[0] + d[0] * s, k[1] + d[1] * s, k[2] + d[2] * s];
  g.strip([q(0), q(0.12), q(0.5), q(0.86)], [0.004, 0.05, 0.075, 0.07], [0.6, -0.75, 0.2], { c: mul(C.frost, 1.15), mat: MAT.metal, glow: 0.12 });
  g.tube([q(0.86), q(0.92)], [0.06, 0.055], { c: C.gold, mat: MAT.metal, seg: 9 });
  g.tube([q(0.92), q(1.05), q(1.25), q(1.4)], [0.034, 0.045, 0.04, 0.046], { c: (_u, v) => mul(C.brass, frac(v * 7) < 0.18 ? 0.35 : 0.7), mat: MAT.wood, seg: 9 });
  // Ash, and wax gone cold round it.
  for (let i = 0; i < 26; i++) { const e = rnd(i, 1) * TAU; const r = 0.85 + rnd(i, 2) * 0.8; g.ball([cos(e) * r, 0.01, sin(e) * r * 0.7 + 0.2], [0.03 + 0.07 * rnd(i, 3), 0.02, 0.03 + 0.05 * rnd(i, 4)], { c: mul(i % 3 ? C.bone : C.dust, 0.75), mat: i % 3 ? MAT.wax : MAT.earth, seg: 6 }); }
}

/** A lamp on a whitewashed wall, over a flat sea. */
function lamp(m: Mesh, lights: PointLight[], at: P3, t: number, wind: number, on: boolean): void {
  const g = new Fig(m, lights, at, 1, 1, 0, 0.055);
  for (let i = -5; i <= 5; i++) for (let r = 0; r < 3; r++) g.box([i * 0.62 + (r % 2) * 0.31, 0.12 + r * 0.22, -0.05 - 0.02 * rnd(i + 9, r)], [0.3, 0.105, 0.26], { c: mul(mixc(C.bone, C.lilac, 0.2 + 0.25 * rnd(i + 9, r + 3)), 0.72), mat: MAT.stone, rim: 0.6 });
  g.box([0, 0.71, -0.03], [3.7, 0.05, 0.33], { c: mul(C.bone, 0.9), mat: MAT.stone });
  const L = new Fig(m, lights, [at[0], at[1] + 0.76, at[2]], 1, 1, 0.4, 0.04);
  L.air = wind;
  const brass = (u: number, v: number): RGB => mul(mixc(C.brass, C.gold, 0.3 + 0.2 * sin(u * 9 + v * 5)), on ? 1 : 0.8);
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    L.box([s * 0.24, 0.025, q * 0.24], [0.05, 0.025, 0.05], { c: brass(0, 0), mat: MAT.metal });
    L.rod([[s * 0.235, 0.1, q * 0.235], [s * 0.2, 0.78, q * 0.2]], 0.019, { c: brass(0, 0), mat: MAT.metal });
  }
  L.box([0, 0.075, 0], [0.29, 0.032, 0.29], { c: brass(0.2, 0), mat: MAT.metal });
  L.box([0, 0.8, 0], [0.25, 0.026, 0.25], { c: brass(0.4, 0), mat: MAT.metal });
  L.tube([[0, 0.82, 0], [0, 0.93, 0], [0, 1.02, 0], [0, 1.08, 0], [0, 1.13, 0]], [0.31, 0.21, 0.1, 0.075, 0.02], { c: brass, mat: MAT.metal, seg: 16 });
  hoop(L, (e) => [cos(e) * 0.11, 1.23 + sin(e) * 0.11, 0], 18, 0.013, { c: brass, mat: MAT.metal, seg: 5 });
  L.tube([[0, 0.1, 0], [0, 0.3, 0]], [0.075, 0.068], { c: mul(C.bone, on ? 1 : 0.8), mat: MAT.wax, glow: on ? 0.35 : 0, seg: 12 });
  if (on) L.flame([0, 0.3, 0], 0.32, t, 1.7, 4.6, 1.5);
  else {
    L.rod([[0, 0.3, 0], [0.012, 0.36, 0.005]], 0.008, { c: C.ink, mat: MAT.wood });
    L.light([0.5, 0.9, 1.6], 2.8, [0.5, 0.55, 0.72]);
  }
  // One side open, as it was left.
  L.strip([[0.235, 0.12, 0.235], [0.235, 0.76, 0.215]], 0.42, [0.78, 0, 0.62], { c: mul(C.frost, 0.3), mat: MAT.glass, glow: 0.03 });
}

/** Flowers with letters on their petals, nodding. */
function flowers(m: Mesh, lights: PointLight[], at: P3, t: number, wind: number, letter: Letter): void {
  for (let i = 0; i < 26; i++) {
    const x = -1.45 + 2.9 * ((i * 0.618) % 1);
    const z = -1.1 + 2.3 * rnd(i, 2);
    const h = 0.55 + 0.95 * rnd(i, 3) * (z < 0.2 ? 1 : 0.55);
    const g = new Fig(m, lights, [at[0] + x, at[1], at[2] + z], 1, 1, 0, 0.036);
    const a = 0.1 * wind + 0.06 * sin(t * 1.1 + i * 1.7) + 0.03 * sin(t * 2.3 + i);
    const top: P3 = [a * h * 1.4, h, 0.06];
    const c = [C.gold, C.paper, C.rose, C.frost, C.lilac][i % 5];
    g.tube([[0, 0, 0], [a * h * 0.35, h * 0.5, 0], top], [0.014, 0.012, 0.01], { c: mul(C.sage, 0.8), mat: MAT.leaf, seg: 5 });
    for (const s of [-1, 1]) { const y = h * (0.3 + 0.12 * s); g.strip([[a * y * 0.5, y, 0], [s * 0.1 + a * y, y + 0.09, 0.03], [s * 0.2 + a * y, y + 0.05, 0.05]], [0.01, 0.055, 0.004], [0, 0.3, 1], { c: mul(C.sage, 0.7), mat: MAT.leaf }); }
    // Opening and closing a little, face turned up and to us.
    const open = 0.85 + 0.12 * sin(t * 0.7 + i);
    const R = 0.12 + 0.06 * rnd(i, 5);
    for (let k = 0; k < 6; k++) {
      const e = (k / 6) * TAU + i;
      const D: P3 = [cos(e), sin(e) * 0.72, sin(e) * -0.35];
      const p = (r: number, up: number): P3 => [top[0] + D[0] * r * open, top[1] + D[1] * r * open + up * 0.4, top[2] + D[2] * r * open + up];
      g.strip([p(0.02, 0), p(R * 0.6, 0.035), p(R, 0.012)], [0.03, R * 0.72, 0.012], [-sin(e), cos(e) * 0.72, -cos(e) * 0.35], { c: (_u, v) => mul(mixc(C.gold, c, Math.min(1, v * 1.8)), 0.98), mat: MAT.paper, glow: 0.2 });
    }
    g.ball([top[0], top[1] + 0.015, top[2] + 0.03], 0.03, { c: mul(C.gold, 1.5), mat: MAT.wax, glow: 0.9, seg: 6 });
    if (i % 2 === 0) { const q = toPage(g.out([top[0], top[1] + 0.02, top[2] + 0.06])); letter(q[0], q[1], 17, 'aeilmnorstuv'[i % 12], mul(C.paper, 1.4), a); }
  }
  // Seeds of light, going up: names on their way back.
  for (let i = 0; i < 16; i++) {
    const v = frac(t * (0.04 + 0.03 * rnd(i, 7)) + rnd(i, 8));
    const q = toPage([at[0] - 1.4 + 2.8 * rnd(i, 9) + 0.2 * sin(t * 0.6 + i) + wind * v * 0.6, at[1] + 0.5 + 2.4 * v, at[2]]);
    letter(q[0], q[1], 9, vell(i * 5), mul(C.gold, 0.9 * sin(Math.PI * v)), sin(t + i) * 0.4);
  }
  lights.push({ p: [at[0], at[1] + 1.4, at[2] + 1.6], r: 3.6, c: [1.5, 1.25, 0.85] });
}

export function drawThing(what: Thing, m: Mesh, lights: PointLight[], at: P3, t: number, wind: number, letter: Letter): void {
  if (what === 'shade') shade(m, lights, at, t, letter);
  else if (what === 'flowers') flowers(m, lights, at, t, wind, letter);
  else lamp(m, lights, at, t, wind, what === 'lamplit');
}
