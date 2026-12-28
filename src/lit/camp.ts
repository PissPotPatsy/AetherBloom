// A night out of doors: a fire in a ring of stones, and whoever is asleep by it, lying on the ground under their coat.
// Noted like anyone else on a street (stage.ts), so the fire lights them and they throw a shadow.

import type { FolkStyle } from '../fine';
import { INK, type Screen } from '../render';
import type { Body } from './cast';
import { C, mixc, mul } from './body';
import { MAT, P3, RGB } from './gl';
import { litStage } from './stage';

const { sin, cos, PI } = Math;
const INKS: RGB[] = [C.ink, C.panel, C.slate, C.dust, C.lilac, C.frost, C.teal, C.sage, C.plum, C.rose, C.ember, C.brass, C.gold, C.bone, C.paper, C.black];
const HAIR: Record<string, RGB> = { bryn: mixc(C.brass, C.bone, 0.3), linnet: mixc(C.dust, C.lilac, 0.35), odalys: mixc(C.plum, C.rose, 0.35), ilm: mixc(C.teal, C.sage, 0.55), wren: mixc(C.frost, C.lilac, 0.5), tollen: mul(C.dust, 1.1) };

/** Someone on their side, knees drawn up, head on a rolled sack, breathing. Their face is to us; x is toward the head. */
const sleeper = (who: string): Body => (g, a) => {
  const coat = mixc(INKS[a.style?.coat ?? INK.slate] ?? C.slate, C.lilac, 0.08);
  const hair = HAIR[who] ?? mixc(C.brass, C.dust, 0.5);
  const b = sin(a.t * 1.3) * 0.012;
  g.turn(0.1 * sin(a.seed * 5));
  // What they lie on, and what is under their head.
  g.tube([[-0.8, 0.012, 0.06], [-0.76, 0.014, 0.06], [0.72, 0.014, 0.04], [0.76, 0.012, 0.04]], [[0.004, 0.2], [0.014, 0.29], [0.014, 0.27], [0.004, 0.2]], { c: mul(mixc(C.dust, C.plum, 0.4), 0.55), mat: MAT.cloth, seg: 10 });
  g.tube([[0.66, 0.075, -0.2], [0.67, 0.085, -0.1], [0.67, 0.08, 0.05], [0.66, 0.085, 0.17], [0.66, 0.075, 0.24]], [0.03, 0.085, 0.075, 0.085, 0.03], { c: mul(mixc(C.brass, C.dust, 0.5), 0.75), mat: MAT.cloth, seg: 10, fold: 0.06, folds: 5 });
  // Boots, out from under the hem.
  for (const [x, z] of [[-0.7, 0.2], [-0.76, 0.1]]) {
    g.tube([[x + 0.16, 0.085, z - 0.02], [x + 0.03, 0.075, z], [x - 0.03, 0.07, z]], [0.06, 0.06, 0.045], { c: mul(C.slate, 0.9), mat: MAT.coat, seg: 8 });
    g.ball([x - 0.02, 0.06, z + 0.07], [0.045, 0.055, 0.1], { c: mul(C.slate, 0.7), mat: MAT.coat, seg: 7 });
  }
  // The coat over them: the shoulder, the dip of the waist, the hip, and down over the knees. Its lining shows at the edge.
  const cl = (u: number, v: number): RGB => (v > 0.94 ? mul(mixc(coat, C.bone, 0.4), 0.9) : mul(coat, 0.82 + 0.2 * sin(v * 9 + u * 4)));
  g.tube([[0.53, 0.15, 0.0], [0.47, 0.17, 0.0], [0.36, 0.18, 0.0], [0.18, 0.16, 0.01], [0.02, 0.145, 0.03], [-0.14, 0.165, 0.05], [-0.28, 0.16, 0.09], [-0.44, 0.13, 0.11], [-0.58, 0.1, 0.11], [-0.62, 0.095, 0.11]],
    [[0.06, 0.05], [0.155 + b, 0.15], [0.185 + b, 0.175], [0.155 + b, 0.18], [0.14 + b * 0.6, 0.19], [0.17, 0.21], [0.155, 0.23], [0.125, 0.2], [0.105, 0.17], [0.108, 0.175]], { c: cl, mat: MAT.coat, fold: 0.1, folds: 7, seg: 22 }, false);
  // The knees under it, drawn up toward us; the arm outside it, holding it shut.
  g.tube([[-0.08, 0.16, 0.1], [-0.2, 0.15, 0.24], [-0.3, 0.13, 0.31], [-0.42, 0.11, 0.24], [-0.56, 0.09, 0.15]], [0.1, 0.115, 0.115, 0.1, 0.07], { c: mul(coat, 0.95), mat: MAT.coat, seg: 12, fold: 0.05, folds: 5 });
  g.tube([[0.4, 0.27 + b, 0.06], [0.3, 0.26 + b, 0.15], [0.2, 0.2 + b, 0.21], [0.27, 0.13, 0.25], [0.38, 0.1, 0.25]], [0.06, 0.064, 0.056, 0.045, 0.036], { c: mul(coat, 1.12), mat: MAT.coat, seg: 9 });
  g.ball([0.425, 0.095, 0.25], [0.045, 0.028, 0.034], { c: C.bone, mat: MAT.skin, seg: 7 });
  // The head, on its side: eyes shut, hair over the brow. Ilm sleeps in his hood.
  const h: P3 = [0.655, 0.205 + b * 0.3, 0.045];
  g.tube([[0.5, 0.17, 0.0], [0.58, 0.19, 0.02]], [0.06, 0.055], { c: C.bone, mat: MAT.skin, seg: 8 }, false);
  g.ball(h, [0.12, 0.095, 0.1], { c: C.bone, mat: MAT.skin, seg: 12, g: 0.75 });
  g.ball([h[0] - 0.02, h[1], h[2] + 0.1], [0.028, 0.016, 0.02], { c: C.bone, mat: MAT.skin, seg: 6 });
  for (const s of [-1, 1]) g.rod([[h[0] + 0.022, h[1] + s * 0.022, h[2] + 0.099], [h[0] + 0.012, h[1] + s * 0.038, h[2] + 0.095], [h[0] + 0.02, h[1] + s * 0.055, h[2] + 0.082]], 0.005, { c: C.ink, mat: MAT.skin, rim: 0 });
  g.rod([[h[0] - 0.062, h[1] - 0.018, h[2] + 0.086], [h[0] - 0.06, h[1] + 0.018, h[2] + 0.086]], 0.005, { c: mul(C.rose, 0.6), mat: MAT.skin, rim: 0 });
  const hood = who === 'ilm';
  g.ball([h[0] + 0.02, h[1] + 0.008, h[2] - 0.015], hood ? [0.15, 0.13, 0.125] : [0.128, 0.112, 0.11], { c: hair, mat: hood ? MAT.cloth : MAT.hair, seg: 13 }, (q) => q[2] < 0.35 || q[0] > 0.62);
  if (!hood) g.tube([[h[0] + 0.02, h[1] + 0.03, h[2] - 0.08], [h[0] - 0.05, h[1] - 0.05, h[2] - 0.12], [h[0] - 0.1, 0.1, h[2] - 0.08]], [0.07, 0.05, 0.02], { c: hair, mat: MAT.hair, seg: 8 });
};

/** A small fire, burned down to where it is worth sitting by. */
const campfire: Body = (g, a) => {
  g.turn(0);
  g.air = a.wind;
  for (let i = 0; i < 11; i++) {
    const e = (i / 11) * PI * 2 + 0.2;
    const r = 0.06 + 0.025 * sin(i * 7.3);
    g.ball([cos(e) * 0.34, r * 0.55, sin(e) * 0.3], [r * 1.25, r, r], { c: mul(mixc(C.dust, C.slate, 0.5 + 0.4 * sin(i * 3.1)), 0.8), mat: MAT.stone, seg: 6 });
  }
  g.ball([0, 0.01, 0], [0.26, 0.045, 0.22], { c: (u, v) => mixc(mul(C.ember, 1.3), C.ink, 0.35 + 0.3 * sin(u * 60 + a.t * 0.8) * sin(v * 23)), mat: MAT.earth, glow: 0.55 + 0.1 * sin(a.t * 2.3), seg: 10, rim: 0 });
  for (let i = 0; i < 5; i++) {
    const e = i * 1.31 + 0.5;
    const p: P3 = [cos(e) * 0.27, 0.05, sin(e) * 0.23];
    const q: P3 = [cos(e) * -0.05, 0.2 + 0.03 * sin(i * 5), sin(e) * -0.05];
    g.tube([p, [(p[0] + q[0]) / 2, 0.135, (p[2] + q[2]) / 2], q], [0.036, 0.034, 0.024], { c: (_u, v) => mixc(mul(C.brass, 0.4), v > 0.62 ? mul(C.ember, 1.5) : C.ink, v), mat: MAT.wood, glow: 0.2, seg: 7 });
  }
  g.flame([0, 0.12, 0.02], 0.42, a.t, a.seed, 4.4, 1.25);
  // (The rest of it is flame without a light of its own.)
  const n = g.lights.length;
  g.flame([-0.09, 0.1, 0.06], 0.26, a.t * 1.13, a.seed + 2, 0, 1);
  g.flame([0.1, 0.09, 0.05], 0.22, a.t * 0.94, a.seed + 4, 0, 1);
  g.lights.length = n;
  for (let i = 0; i < 9; i++) {
    const v = (a.t * (0.34 + 0.05 * (i % 4)) + i * 0.37) % 1;
    g.ball([0.13 * sin(i * 4.1) + 0.09 * sin(a.t * 1.7 + i * 2) * v - a.wind * 0.5 * v * v, 0.35 + 1.0 * v, 0.1 * cos(i * 2.9)], 0.011 * (1 - v * 0.7), { c: mul(C.gold, 1.6), mat: MAT.wax, glow: 1.8 * (1 - v), seg: 4, rim: 0 });
  }
};

export const CAMP: Record<string, { h: number; draw: Body }> = { campfire: { h: 1.72, draw: campfire } };
for (const who of ['', ...Object.keys(HAIR)]) CAMP[`sleeper:${who}`] = { h: 1.72, draw: sleeper(who) };

const W = 12;
const H = 16;
const note = (s: Screen, key: string, x: number, foot: number, flip: boolean, style?: FolkStyle): boolean =>
  litStage.on && litStage.note(s, { kind: 'folk', key, x: x - W / 2, y: foot - H, w: W, h: H, pose: 'idle', flip, lantern: false, unmade: 0, dying: 0, hurt: false, palms: 0, style });
/** Someone asleep on the ground, the middle of them at x (cells), in a coat of this ink. False if this page isn't lit. */
export const layDown = (s: Screen, x: number, foot: number, coat: number, who = '', flip = false): boolean => note(s, `sleeper:${who in HAIR ? who : ''}`, x, foot, flip, { coat, trim: coat, head: 'bare' });
export const lightFire = (s: Screen, x: number, foot: number): boolean => note(s, 'campfire', x, foot, false);
