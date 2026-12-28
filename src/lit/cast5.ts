// The creatures of Vell and the river country, in the round (kin.ts has them painted, lore.ts says who they were). The
// numbers are metres; f is the way it faces, y up, s toward us.

import { MAT, P3, RGB } from './gl';
import { C, Fig, POSE as P, PoseRow, mix3, mixc, mul, pendulum, posed } from './body';
import type { Body, Poses } from './cast';
import { TAU, add, bez, bloom, breath, chest, clamp, fleck, frac, gown, hoop, keep, lerp, moves, on, prof, ramp, rings, rnd, sheet, smooth, tipped, track, wind } from './cast3';
import { line, weed } from './cast4';

const { sin, cos, max, min, abs, PI } = Math;
/** Anything at all, n steps along. */
const along = <T>(n: number, at: (v: number, i: number) => T): T[] => Array.from({ length: n + 1 }, (_, i) => at(i / n, i));
/** A row of the pose table, by name. */
const row = (lean: number, drop: number, ff: number, bf: number, near: P3, far: P3, nod: number, wt = 0): PoseRow => [lean, drop, 0, ff, bf, near[0], near[1], near[2], far[0], far[1], far[2], nod, wt];
const near = (r: PoseRow): P3 => [r[P.nf], r[P.ny], r[P.ns]];
const far = (r: PoseRow): P3 => [r[P.af], r[P.ay], r[P.as]];
/** A pair of boots, and as much of the shins as shows under a hem. */
function boots(g: Fig, r: PoseRow, c: RGB, shin: RGB): void {
  for (const s of [-1, 1]) g.boot([s > 0 ? r[P.ff] : r[P.bf], 0, s * 0.1], { c, mat: MAT.metal }, { c: shin, mat: MAT.cloth });
}

// ---------------------------------------------------------------- the Smoothface

const SMOOTH: Poses = {
  idle: row(0.05, 0.02, 0.1, -0.08, [0.22, 0.78, 0.24], [0.2, 0.8, -0.2], 0.05),
  guard: row(-0.05, 0.08, 0.14, -0.14, [0.2, 1.2, 0.12], [0.24, 1.16, -0.1], -0.02),
  windup: row(-0.1, 0.05, 0.1, -0.16, [0.14, 1.02, 0.3], [0.12, 1.04, -0.26], -0.1),
  strike: row(0.3, 0.08, 0.36, -0.2, [0.76, 1.22, 0.16], [0.72, 1.12, -0.14], 0.12),
  cast: row(0.08, 0.02, 0.1, -0.08, [0.26, 1.1, 0.3], [0.24, 1.1, -0.26], -0.14),
};
/** A baker, by the apron. The face has run like warm wax, and only the mouth is still at work. */
const smoothface: Body = (g, a) => {
  const r = posed(SMOOTH, a.pose, a.from, a.k);
  const m = moves(a);
  const t = a.t;
  g.turn(0.78 - 0.3 * m.hit);
  boots(g, r, mul(C.slate, 0.6), mul(C.slate, 0.8));
  const coat = (u: number, v: number): RGB => mul(mixc(C.slate, C.dust, 0.35 + 0.25 * sin(u * 25)), lerp(1.0, 0.66, v));
  const w = gown(g, a, r, { top: 1.36, hem: 0.27, sh: [0.13, 0.2], waist: [0.145, 0.165], foot: [0.235, 0.25], c: coat, mat: MAT.cloth, fold: 0.12, folds: 8, belt: 0.42 });
  // The apron: a bib and a skirt of it, floured, tied behind.
  sheet(g, (u, v) => {
    const q = w.at(0.12 + 0.76 * v);
    const e = (u - 0.5) * lerp(1.15, 2.3, smooth(clamp(v * 1.7)));
    return [q.c[0] + cos(e) * (q.f + 0.022), q.c[1], q.c[2] + sin(e) * (q.s + 0.022)];
  }, 12, 12, { c: (u, v) => mul(mixc(C.bone, C.dust, 0.3 * ramp(0.5, 1, v) + (sin(u * 17 + v * 5) * sin(v * 23) > 0.55 ? 0.22 : 0)), 0.92), mat: MAT.cloth, rim: 0.6 });
  hoop(g, (q) => { const e = w.at(0.42); return [e.c[0] + cos(q) * (e.f + 0.026), e.c[1], sin(q) * (e.s + 0.026)]; }, 18, 0.012, { c: mul(C.bone, 0.7), mat: MAT.cloth });
  const c = chest(r, 1.36);
  const wax = (_u: number, v: number): RGB => mul(mixc(C.bone, C.rose, 0.1 + 0.08 * v), 1.0);
  const sl = { c: coat, mat: MAT.cloth };
  // Arms bare to the elbow, and the hands gone the way of the face.
  for (const [h, s] of [[near(r), 1], [far(r), -1]] as Array<[P3, number]>) {
    const tr: P3 = [h[0] + 0.012 * sin(t * 7 + s) * (0.3 + m.up), h[1] + breath(a), h[2]];
    g.arm(add(c, [0, -0.06, s * 0.19]), tr, sl, { skin: mul(C.bone, 0.95), r: 0.062, cuff: 0.012 });
    for (let i = 0; i < 4; i++) {
      const q = (i - 1.5) * 0.028;
      const L = 0.1 + 0.02 * sin(i * 2 + t);
      g.tube([add(tr, [0.03, 0, q]), add(tr, [0.085, -0.02, q * 1.3]), add(tr, [0.1, -0.02 - L * lerp(0.9, 0.2, m.hit), q * 1.4])], [0.015, 0.012, 0.004], { c: wax, mat: MAT.wax, seg: 5 });
    }
  }
  // A head like a candle that has been left by the fire.
  const hd: P3 = [c[0] + 0.05 + r[P.nod], c[1] + 0.2 + breath(a), 0.0];
  g.tube([add(c, [0, 0.0, 0]), add(hd, [-0.02, -0.08, 0])], [0.065, 0.055], { c: wax, mat: MAT.wax, seg: 9 });
  g.ball(hd, [0.112, 0.148, 0.105], { c: wax, mat: MAT.wax, seg: 14, glow: 0.05 }, undefined, (n) => [n[0] * (1 - 0.1 * max(0, n[1])), n[1] - 0.12 * max(0, n[0]) * max(0, 0.4 - abs(n[1] + 0.2)), n[2]]);
  // It has run down off the cheeks and the chin on to the collar, and set, and run again.
  for (const [q, y, L, w] of [[-1.15, 0.0, 0.13, 0.034], [-0.55, -0.05, 0.075, 0.03], [0.12, -0.09, 0.1, 0.036], [0.8, -0.03, 0.15, 0.036], [1.5, 0.03, 0.17, 0.032]]) {
    const at = (v: number): P3 => { const y1 = y - L * v; const R = Math.sqrt(max(0.12, 1 - (min(0, y1) / 0.16) ** 2)); return add(hd, [cos(q) * 0.104 * R, y1 - 0.012, sin(q) * 0.098 * R]); };
    g.tube([at(0), at(0.45), at(0.85), at(1 + 0.06 * sin(t * 0.7 + q * 3))], [w * 0.5, w * 0.72, w * 0.95, w * 0.62], { c: wax, mat: MAT.wax, seg: 7, glow: 0.05 });
  }
  // Two thumbprints where the eyes were. The mouth tries a word, and another.
  for (const s of [-1, 1]) g.ball(add(hd, [0.093, 0.035, s * 0.04]), [0.014, 0.024, 0.026], { c: mul(mixc(C.bone, C.plum, 0.55), 0.5), mat: MAT.wax, seg: 6, rim: 0 });
  const say = clamp(0.3 + 0.3 * sin(t * 5.1) * sin(t * 1.9) + 0.7 * m.cast + 0.45 * m.up);
  g.ball(add(hd, [0.1, -0.058, 0.004 * sin(t * 4)]), [0.014, 0.008 + 0.03 * say, 0.034 - 0.012 * say], { c: mul(C.rose, 0.32), mat: MAT.wax, seg: 8, rim: 0 });
  for (let i = 0; i < 6; i++) g.strip([add(hd, [-0.02 - 0.02 * i, 0.135 - 0.006 * i * i, (i % 3 - 1) * 0.045]), add(hd, [-0.08 - 0.015 * i, 0.12 - 0.018 * i, (i % 3 - 1) * 0.07])], [0.035, 0.004], [0, 0.2, 1], { c: mul(C.dust, 0.9), mat: MAT.hair });
  if (m.cast > 0.05) for (let i = 0; i < 6; i++) {
    const life = frac(t * 0.7 + i / 6);
    fleck(g, add(hd, [0.14 + 0.55 * life, -0.05 + 0.1 * sin(i * 2) * life, 0.06 * cos(i * 3)]), 0.05 * bloom(life) * m.cast, 0.07 * bloom(life) * m.cast, C.rose, MAT.script, 0.9, sin(t * 2 + i));
  }
};

// ---------------------------------------------------------------- the Lamp-moth

/** One moth, wings and all, about its own middle. */
function moth(g: Fig, o: P3, k: number, beat: number, tilt: number, big: boolean, t: number, open: number): void {
  const T = tipped(o, tilt);
  const flap = sin(beat) * 0.62 + 0.1;
  const powder = (u: number, v: number, hind: boolean): RGB => {
    const eye = Math.hypot((u - 0.62) * 1.2, (v - (hind ? 0.5 : 0.42)) * 1.1);
    if (big && eye < 0.09) return mul(C.gold, 1.3);
    if (big && eye < 0.16) return mul(C.plum, 0.55);
    const band = sin(u * 15 + v * 3) > 0.45 ? 0.72 : 1;
    return mul(mixc(C.paper, C.lilac, 0.1 + 0.4 * u * v), band * 1.15);
  };
  for (const s of [-1, 1]) for (const hind of [true, false]) {
    const q = flap * (hind ? 0.85 : 1) + (hind ? -0.12 : 0.06) - 0.5 * open;
    const L = (hind ? 0.4 : 0.6) * k;
    const W = (hind ? 0.5 : 0.52) * k;
    sheet(g, (u, v) => {
      const e = u ** 0.85;
      const shape = min(1, 0.3 + 1.5 * e) * (1 - max(0, e - 0.72) ** 2 * 7);
      const x = (hind ? -0.1 : 0.1) * k + (0.5 - v) * W * shape + (hind ? -0.18 : 0.2) * e * k;
      const sp = e * L;
      return T(x, sin(q + e * 0.25 * cos(beat)) * sp + 0.01, s * cos(q + e * 0.25 * cos(beat)) * sp);
    }, big ? 9 : 4, big ? 6 : 3, { c: (u, v) => powder(u, v, hind), mat: MAT.paper, glow: 0.42, rim: 0.6 });
  }
  if (!big) {
    g.tube([T(0.1 * k, 0), T(-0.22 * k, -0.02 * k)], [0.05 * k, 0.03 * k], { c: C.bone, mat: MAT.hair, seg: 5 });
    return;
  }
  g.tube([T(0.2 * k, 0.03 * k), T(0.1 * k, 0.02 * k), T(-0.05 * k, 0), T(-0.24 * k, -0.04 * k), T(-0.4 * k, -0.1 * k)], [0.06 * k, 0.1 * k, 0.085 * k, 0.07 * k, 0.012 * k], { c: (_u, v) => mul(mixc(C.bone, C.dust, v > 0.4 && sin(v * 44) > 0 ? 0.7 : 0.2), 0.95), mat: MAT.hair, seg: 10, rim: 1.2 });
  g.ball(T(0.25 * k, 0.05 * k), 0.07 * k, { c: mul(C.dust, 1.1), mat: MAT.hair, seg: 8 });
  for (const s of [-1, 1]) {
    g.ball(T(0.29 * k, 0.07 * k, s * 0.045 * k), 0.03 * k, { c: mul(C.gold, 1.4), mat: MAT.wax, glow: 0.9, seg: 6, rim: 0 });
    const an = line(6, (v) => T((0.29 + 0.24 * v) * k, (0.1 + 0.26 * v ** 0.7 + 0.015 * sin(t * 6 + v * 4)) * k, s * (0.03 + 0.17 * v) * k));
    g.rod(an, 0.007 * k, { c: C.bone, mat: MAT.hair });
    for (let i = 1; i < 6; i++) for (const e of [-1, 1]) g.strip([an[i], add(an[i], [0.05 * k, 0.03 * k * e, e * 0.045 * k])], [0.012 * k, 0.002], [0, 1, 0.3], { c: C.bone, mat: MAT.hair });
    for (let i = 0; i < 3; i++) g.rod([T((0.14 - 0.07 * i) * k, -0.05 * k, s * 0.04 * k), T((0.17 - 0.08 * i) * k, -0.17 * k, s * 0.12 * k), T((0.12 - 0.09 * i) * k, -0.25 * k, s * 0.13 * k)], 0.006 * k, { c: mul(C.dust, 0.9), mat: MAT.hair });
  }
}
/** Paper-pale, and never only one. The big one comes at the light; the rest go round it. */
const lampmoth: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(1.12 - 0.3 * m.hit);
  const beat = wind(4, 9 + 9 * m.up + 14 * m.hit, a);
  const O: P3 = [0.05 * sin(t * 0.9) - 0.12 * m.up + 0.32 * m.hit, 0.52 + 0.06 * sin(t * 1.4) + 0.2 * m.up - 0.02 * m.hit + 0.08 * m.cast, 0.05 * cos(t * 0.8)];
  moth(g, O, 0.98, beat, 0.32 + 0.35 * m.up - 0.45 * m.hit + 0.25 * m.cast, true, t, m.cast * 0.6 + keep(6, a.pose === 'guard' ? 1 : 0, 9, 0.85) * 0.5);
  const round = wind(5, 1.3 + 2.4 * m.up, a);
  for (let i = 0; i < 5; i++) {
    const q = round * (1 + 0.12 * i) + i * 1.7;
    const R = (0.5 + 0.13 * (i % 3)) * (1 - 0.35 * m.up);
    moth(g, [O[0] + cos(q) * R, O[1] + 0.05 + 0.28 * sin(q * 1.3 + i * 2), O[2] + sin(q) * R * 0.8], 0.32 + 0.07 * (i % 2), beat * 1.3 + i * 2, 0.4 * cos(q), false, t, 0);
  }
  // Dust off the wings, gold where the light has it.
  for (let i = 0; i < 12; i++) {
    const life = frac(t * (0.4 + 0.25 * rnd(i, 1)) + rnd(i, 2));
    const e = bloom(life) * (0.45 + 1.3 * m.cast);
    g.ball([O[0] + (rnd(i, 3) - 0.5) * 0.9 + 0.9 * m.cast * life, O[1] - 0.45 * life + 0.05, O[2] + (rnd(i, 4) - 0.5) * 0.6], 0.011 * e + 0.0004, { c: mul(C.gold, 1.4), mat: MAT.wax, glow: 1, seg: 4, rim: 0 });
  }
};

// ---------------------------------------------------------------- the Gutterlost

/** Letters as strokes, in a square of one. */
const STROKES: Record<string, Array<Array<[number, number]>>> = {
  A: [[[0, 0], [0.25, 0.5], [0.5, 1], [0.75, 0.5], [1, 0]], [[0.24, 0.38], [0.76, 0.38]]],
  O: [Array.from({ length: 13 }, (_, i): [number, number] => [0.5 + 0.48 * sin((i / 12) * TAU), 0.5 + 0.5 * cos((i / 12) * TAU)])],
  X: [[[0, 0], [0.5, 0.5], [1, 1]], [[0, 1], [0.5, 0.5], [1, 0]]],
  F: [[[0.12, 0], [0.12, 0.5], [0.12, 1], [0.95, 1]], [[0.12, 0.54], [0.72, 0.54]]],
  E: [[[0.95, 0], [0.12, 0], [0.12, 0.5], [0.12, 1], [0.95, 1]], [[0.12, 0.52], [0.76, 0.52]]],
  N: [[[0.08, 0], [0.08, 1], [0.92, 0], [0.92, 1]]],
  D: [[[0.1, 0], [0.1, 1], [0.6, 0.96], [0.95, 0.66], [0.95, 0.34], [0.6, 0.04], [0.1, 0]]],
};
/** Names washed off somebody into the gutter, coming back up the drain. */
const gutterlost: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.12);
  const crawl = wind(4, 1.9 + 2.5 * m.up, a);
  const word = ['A', 'O', 'X', 'E', 'N', 'D'];
  // The wet they come in, and what it has carried with it.
  g.tube(line(12, (v) => [lerp(-0.98, 0.98, v) + 0.25 * m.hit * v, 0.012, 0.1 + 0.05 * sin(v * 9)]), along(12, (v): [number, number] => [0.012, 0.16 * bloom(0.05 + v * 0.9) + 0.02]), { c: mul(mixc(C.slate, C.teal, 0.3), 0.55), mat: MAT.water, seg: 8, rim: 1.4 });
  word.forEach((ch, i) => {
    const x = -0.82 + i * 0.315;
    const v = i / 5;
    const wave = sin(crawl - i * 1.05);
    // They rear up out of it one after another, the front ones highest.
    const rear = m.up * (0.25 + 0.75 * v) + m.hit * v * 1.1 + 0.8 * m.cast * bloom(frac(t * 0.6 + v * 0.8));
    const H = 0.42 + 0.05 * rnd(i, 1) + 0.12 * rear;
    const W = 0.25 + 0.03 * rnd(i, 2);
    const lie = lerp(0.95 - 0.35 * wave, 0.12, clamp(rear)) * (i % 2 ? 1 : -0.7) - 0.75 * m.hit * v;
    const o: P3 = [x + 0.03 * wave + 0.34 * m.hit * v - 0.08 * m.up, max(0.03, 0.04 + 0.04 * max(0, wave) + 0.16 * rear * v), 0.06 * sin(i * 2.3)];
    const T = (p: [number, number]): P3 => {
      const f = (p[0] - 0.5) * W;
      const y = p[1] * H;
      // Bent over at the top like something without bones, and leaning in or out of the page.
      const c = cos(lie * 0.7);
      const s = sin(lie * 0.7);
      return [o[0] + f * 0.96 + y * s * 0.35 + 0.05 * p[1] * p[1] * sin(t * 1.7 + i), max(0.02, o[1] + y * c * 0.9 + f * 0.12 * wave), o[2] + y * s * 0.7];
    };
    const c = i % 3 === 0 ? mixc(C.frost, C.paper, 0.4) : i % 3 === 1 ? mul(C.dust, 1.15) : mixc(C.frost, C.dust, 0.45);
    for (const st of STROKES[ch]) g.tube(st.map(T), [0.036, 0.034, 0.032], { c: (_u, q) => mul(c, 1 - 0.3 * sin(q * 9 + i) ** 2), mat: MAT.wax, seg: 7, rim: 1.5, glow: 0.12 + 0.25 * clamp(rear) });
    // Water off it.
    for (let j = 0; j < 2; j++) {
      const life = frac(t * (0.8 + 0.3 * j) + rnd(i, 5 + j));
      const p = T([0.15 + 0.7 * rnd(i, 7 + j), 0.75]);
      g.ball([p[0], max(0.01, p[1] - 0.5 * life * life), p[2]], [0.008, 0.016 * bloom(life) + 0.0005, 0.008], { c: mul(C.frost, 1.1), mat: MAT.glass, glow: 0.3, seg: 4, rim: 0 });
    }
    if (i % 2) weed(g, a, T([0.3, 0.8]), 0.16, i, mul(C.teal, 0.6));
  });
  if (m.cast > 0.04) rings(g, [0.7, 0.03, 0.1], 0.06, 0.7, t * 0.8, m.cast * 0.8, C.frost, 3, 0.5);
};

// ---------------------------------------------------------------- the Outrunner

/** A small Hollow Sentry on four legs, with a bell for a head. */
const bellhound: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.42);
  const lope = wind(4, 2.2, a);
  const push = 0.2 * m.hit - 0.12 * m.up;
  const low = 0.07 * m.up - 0.02 * m.hit + 0.05 * keep(6, a.pose === 'guard' ? 1 : 0, 9, 0.85);
  const metal = (u: number, v: number): RGB => mul(mixc(C.brass, C.gold, 0.35 + 0.3 * sin(u * 11 + v * 4)), 0.62 + 0.14 * (sin(v * 38) > 0.4 ? 1 : 0));
  const verd = (u: number, v: number): RGB => (sin(u * 21 + 2) * sin(v * 17 + u * 6) > 0.62 ? mul(C.teal, 0.62) : metal(u, v));
  // Ribbed like a cage: plates over nothing.
  const back = (v: number): P3 => [lerp(-0.4, 0.3, v) + push * (0.3 + 0.7 * v), 0.53 - low * (0.3 + v) + 0.035 * sin(v * PI) + 0.008 * sin(t * 2.2), 0];
  g.tube(line(8, back), [[0.05, 0.045], [0.115, 0.1], [0.125, 0.1], [0.11, 0.088], [0.1, 0.085], [0.12, 0.1], [0.15, 0.12], [0.145, 0.115], [0.07, 0.06]], { c: verd, mat: MAT.metal, seg: 14, rim: 1.1 });
  for (let i = 0; i < 4; i++) {
    const o = back(0.2 + i * 0.17);
    hoop(g, (q) => [o[0] + 0.02 * sin(q), o[1] - 0.005 + cos(q) * 0.137, sin(q) * 0.118], 14, 0.011, { c: mul(C.gold, 0.85), mat: MAT.metal, seg: 5 });
  }
  for (let i = 0; i < 4; i++) {
    const front = i > 1;
    const s = i % 2 ? -1 : 1;
    const go = max(0, sin(lope + (front ? 0 : 1.6) + (s > 0 ? 0 : 3.14))) ** 4 * 0.05 * (1 - m.up);
    const x = front ? 0.24 + push : -0.32 + push * 0.4;
    const y0 = front ? 0.5 - low * 1.2 : 0.5 - low * 0.4;
    const foot: P3 = [x + (front ? 0.07 + 0.14 * m.hit + 0.06 * m.up : -0.03 - 0.12 * m.hit), 0.02 + go, s * (0.1 + 0.03 * m.up)];
    const kn: P3 = [x + (front ? -0.035 : 0.07), y0 * 0.55 + go, s * 0.1];
    const an: P3 = [foot[0] + (front ? -0.02 : -0.05), 0.13 + go, foot[2]];
    g.tube([[x, y0, s * 0.075], kn, an, foot], [0.068, 0.038, 0.026, 0.03], { c: (u, v) => mul(mixc(C.plum, C.brass, 0.3 + 0.3 * v), 0.85 + 0.1 * sin(u * 9)), mat: MAT.metal, seg: 8 });
    g.ball(kn, 0.043, { c: mul(C.gold, 0.8), mat: MAT.metal, seg: 6 });
    g.ball(add(foot, [0.03, 0.005, 0]), [0.055, 0.026, 0.038], { c: mul(C.brass, 0.7), mat: MAT.metal, seg: 6 });
  }
  // The tail is a bell-rope, with the tuft on.
  const tl = line(7, (v) => add(back(0), [-0.25 * v - 0.04 * v * v, 0.04 + 0.28 * v * v + 0.05 * m.up, (0.06 + 0.07 * m.hit) * sin(t * 5 - v * 2) * v]));
  g.tube(tl, [0.026, 0.02, 0.018, 0.018, 0.02, 0.034, 0.036, 0.006], { c: (u, v) => (v > 0.68 ? mul(C.rose, 0.8) : mul(C.bone, sin(v * 60 + u * 6) > 0 ? 0.85 : 0.5)), mat: MAT.cloth, seg: 6 });
  // The bell. It swings back from the neck, and comes down.
  const nk: P3 = [0.36 + push * 1.1, 0.64 - low * 1.5, 0];
  g.tube([back(0.95), add(nk, [0.0, 0.06, 0])], [0.075, 0.045], { c: metal, mat: MAT.metal, seg: 9 });
  const sw = 0.95 + 0.06 * sin(t * 1.7) - 1.0 * m.up + 0.55 * m.hit + 0.28 * m.cast * sin(t * 13);
  const T = tipped(add(nk, [0.02, 0.1, 0]), sw);
  const K = 0.98;
  g.tube(prof2([[0, 0.02], [0.03, 0.07], [0.08, 0.1], [0.19, 0.118], [0.27, 0.145], [0.32, 0.182], [0.33, 0.176]], K, T).p, prof2([[0, 0.02], [0.03, 0.07], [0.08, 0.1], [0.19, 0.118], [0.27, 0.145], [0.32, 0.182], [0.33, 0.176]], K, T).r, { c: (u, v) => mul(mixc(C.gold, C.brass, 0.25 + 0.4 * v), abs(v - 0.6) < 0.04 || abs(v - 0.83) < 0.03 ? 0.55 : 0.95 + 0.05 * sin(u * 30)), mat: MAT.metal, seg: 18, rim: 1.2 }, false);
  hoop(g, (q) => T(0.035 * cos(q), 0.045 + 0.04 * sin(q)), 10, 0.012, { c: C.brass, mat: MAT.metal });
  // Dark inside, with a slit of an eye each side and the clapper for a tongue.
  const mouth = T(0, -0.3);
  g.ball(mouth, [0.13, 0.02, 0.13], { c: mul(C.plum, 0.18), mat: MAT.metal, seg: 9, rim: 0 });
  const hot = 0.8 + 0.8 * m.up + 0.4 * m.cast;
  for (const s of [-1, 1]) g.box(T(0.05, -0.14, s * 0.108), [0.036, 0.008, 0.008], { c: mul(C.gold, 1.8), mat: MAT.wax, glow: 1.3 * hot, rim: 0 }, [cos(sw), sin(sw), 0], [-sin(sw), cos(sw), 0]);
  const cl = 0.24 * sin(t * 3.1) + 0.5 * m.up - 0.7 * m.hit + 0.5 * m.cast * sin(t * 13 + 1.4);
  const tip = T(sin(cl) * 0.38, -cos(cl) * 0.38);
  g.rod([T(0, -0.05), tip], 0.013, { c: mul(C.slate, 1.1), mat: MAT.metal });
  g.ball(tip, 0.045, { c: mul(C.dust, 1.0), mat: MAT.metal, seg: 8 });
  if (m.cast > 0.04 || m.hit > 0.2) rings(g, mouth, 0.14, 0.95, t * 1.3, max(m.cast, m.hit * 0.6), C.gold, 3, 0.9);
};
/** A turned shape (how far down, how wide) hung from a place that tips. */
function prof2(p: number[][], k: number, T: (f: number, y: number, z?: number) => P3): { p: P3[]; r: number[] } {
  return { p: p.map((q) => T(0, -q[0] * k)), r: p.map((q) => q[1] * k) };
}

// ---------------------------------------------------------------- the Shade-cutter

const CUTTER: Poses = {
  idle: row(0.06, 0.03, 0.08, -0.06, [0.3, 0.72, 0.16], [0.27, 0.68, -0.13], 0.06, 20),
  guard: row(-0.05, 0.08, 0.12, -0.12, [0.22, 0.92, 0.08], [0.28, 0.84, -0.06], 0, 80),
  windup: row(-0.07, 0.03, 0.1, -0.14, [0.12, 1.12, 0.22], [0.34, 0.86, -0.1], -0.04, 115),
  strike: row(0.22, 0.07, 0.32, -0.16, [0.64, 0.66, 0.1], [0.12, 0.72, -0.24], 0.08, -20),
  cast: row(0.05, 0.02, 0.1, -0.08, [0.44, 0.92, 0.12], [0.38, 0.8, -0.1], 0.05, 45),
};
/** An apprentice, and a small one, gone to wick: a candle for a head, still cutting names into shades. */
const shadecutter: Body = (g, a) => {
  const r = posed(CUTTER, a.pose, a.from, a.k);
  const m = moves(a);
  const t = a.t;
  g.turn(0.46);
  boots(g, r, mul(C.slate, 0.55), mul(C.dust, 0.6));
  const cloth = (u: number, v: number): RGB => mul(mixc(C.dust, C.lilac, 0.35 + 0.3 * sin(u * 25)), lerp(0.85, 0.6, v));
  const w = gown(g, a, r, { top: 1.02, hem: 0.24, sh: [0.115, 0.17], waist: [0.13, 0.15], foot: [0.2, 0.215], c: cloth, mat: MAT.cloth, fold: 0.1, folds: 7, belt: 0.45, seg: 24 });
  sheet(g, (u, v) => {
    const q = w.at(0.2 + 0.72 * v);
    const e = (u - 0.5) * lerp(1.2, 2.1, v);
    return [q.c[0] + cos(e) * (q.f + 0.02), q.c[1], q.c[2] + sin(e) * (q.s + 0.02)];
  }, 9, 8, { c: (u, v) => mul(mixc(C.brass, C.bone, 0.45), sin(u * 13) * sin(v * 9 + 1) > 0.6 ? 0.5 : 0.85), mat: MAT.coat, rim: 0.6 });
  const c = chest(r, 1.02);
  const h1 = near(r);
  const h2 = far(r);
  const sl = { c: cloth, mat: MAT.cloth };
  g.arm(add(c, [0, -0.05, -0.16]), h2, sl, { up: 0.24, lo: 0.23, r: 0.052, skin: mul(C.bone, 0.95), palm: 0.036 });
  g.arm(add(c, [0, -0.05, 0.16]), h1, sl, { up: 0.24, lo: 0.23, r: 0.052, skin: mul(C.bone, 0.95), palm: 0.036 });
  // The shade it holds is only its own wires, with a letter or two of light where the paper was.
  const S = add(h2, [0.09, 0.05, 0.05]);
  const see = 0.5 + 0.2 * sin(t * 2.3) + 0.5 * m.up + 0.5 * m.cast;
  for (const [y, R] of [[0.13, 0.06], [-0.08, 0.125]]) hoop(g, (q) => add(S, [cos(q) * R, y, sin(q) * R]), 16, 0.006, { c: C.brass, mat: MAT.metal });
  for (let i = 0; i < 6; i++) {
    const q = (i / 6) * TAU + 0.3;
    g.rod([add(S, [cos(q) * 0.06, 0.13, sin(q) * 0.06]), add(S, [cos(q) * 0.125, -0.08, sin(q) * 0.125])], 0.004, { c: C.brass, mat: MAT.metal });
    fleck(g, add(S, [cos(q + 0.5) * 0.095, 0.02, sin(q + 0.5) * 0.095]), 0.05 * see, 0.075 * see, C.ember, MAT.script, 1.0 * see, q * 0.3);
  }
  // The knife: short, for paper.
  const kq = (r[P.wt] * PI) / 180;
  const K = tipped(h1, kq);
  g.rod([K(-0.06, 0), K(0.04, 0)], 0.017, { c: mul(C.brass, 0.7), mat: MAT.wood });
  g.strip([K(0.04, 0), K(0.17, 0.008), K(0.27, 0.0)], [0.036, 0.04, 0.003], [-sin(kq), cos(kq), 0.25], { c: mul(C.frost, 1.15), mat: MAT.metal, glow: 0.2 + 0.5 * m.hit });
  // The head has burned down on one side.
  const hd: P3 = [c[0] + 0.03 + r[P.nod], c[1] + 0.05 + breath(a), 0];
  const wax = (u: number, v: number): RGB => mul(mixc(C.bone, C.gold, 0.12 + 0.35 * v), 0.95 + 0.05 * sin(u * 12));
  g.tube([hd, add(hd, [0.004, 0.05, 0]), add(hd, [0.006, 0.13, 0]), add(hd, [0.002, 0.21, 0]), add(hd, [0, 0.235, 0])], [[0.06, 0.06], [0.092, 0.088], [0.096, 0.09], [0.088, 0.084], [0.05, 0.048]], { c: wax, mat: MAT.wax, seg: 14, glow: 0.14 });
  for (let i = 0; i < 8; i++) {
    const q = i * 0.8 + 0.4;
    const L = 0.07 + 0.1 * rnd(i, 1);
    const o = add(hd, [cos(q) * 0.088, 0.21, sin(q) * 0.082]);
    g.tube([o, add(o, [cos(q) * 0.012, -L * 0.6, sin(q) * 0.012]), add(o, [cos(q) * 0.01, -L, sin(q) * 0.01])], [0.016, 0.017, 0.013], { c: C.bone, mat: MAT.wax, seg: 5, glow: 0.1 });
  }
  for (const s of [-1, 1]) g.ball(add(hd, [0.09, 0.115, s * 0.036]), [0.01, 0.017, 0.014], { c: mul(C.ink, 0.5), mat: MAT.wax, seg: 6, rim: 0 });
  g.strip([add(hd, [0.1, 0.06, -0.018]), add(hd, [0.103, 0.056, 0.0]), add(hd, [0.1, 0.06, 0.02])], 0.007, [0, 1, 0], { c: mul(C.plum, 0.5), mat: MAT.wax, rim: 0 });
  const wk = add(hd, [0, 0.235, 0]);
  g.rod([wk, add(wk, [0.006, 0.04, 0])], 0.007, { c: mul(C.ink, 0.6), mat: MAT.cloth });
  g.flame(add(wk, [0.004, 0.02, 0]), 0.15 + 0.05 * m.up + 0.05 * m.cast, t, a.seed, 1.7, 0.95);
  // What it cuts out of the air with it.
  if (m.hit > 0.1) g.strip(line(8, (v) => { const q = lerp(1.2, -0.5, v); return [0.32 + 0.5 * cos(q), 0.7 + 0.5 * sin(q), 0.16]; }), along(8, (v) => 0.05 * bloom(v) * m.hit + 0.001), [0.4, 1, 0], { c: mul(C.ember, 1.3), mat: MAT.script, glow: 0.9 * clamp(m.hit), rim: 0 });
  if (m.cast > 0.05) for (let i = 0; i < 5; i++) {
    const life = frac(t * 0.6 + i / 5);
    fleck(g, add(S, [0.12 + 0.6 * life, 0.08 * sin(i * 2.4), 0.05]), 0.09 * bloom(life) * m.cast, 0.12 * bloom(life) * m.cast, C.gold, MAT.script, 1.2, life * 2);
  }
};

// ---------------------------------------------------------------- the Line-leech

/** Fat with other people's evenings. What it drinks can be seen going down it. */
const lineleech: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.3);
  const creep = wind(4, 1.5 + 1.5 * m.up, a);
  const swell = 1 + 0.05 * sin(t * 1.6) + 0.24 * m.up - 0.1 * m.hit;
  const rear = 0.13 + 0.03 * sin(t * 0.9) + 0.18 * m.up + 0.2 * m.hit + 0.1 * m.cast;
  const N = 18;
  const path = line(N, (v) => {
    const f = lerp(-1.0, 0.86, v) + 0.32 * m.hit * v * v - 0.1 * m.up * v + 0.035 * sin(creep - v * 7);
    return [f, 0.15 + 0.045 * max(0, sin(creep - v * 7)) + rear * ramp(0.62, 1, v) * 1.6 - 0.07 * (1 - v), 0.1 * sin(v * 4.4 + t * 0.35)];
  });
  const gulp = (v: number): number => {
    // (In from ahead of the mouth, and right out at the tail, so it is never suddenly there.)
    const q = frac(t * 0.34) * 1.6 - 0.3;
    return Math.exp(-(((1 - v) - q) ** 2) * 90);
  };
  const rad = along(N, (v) => {
    const seg = 0.93 + 0.07 * abs(sin(v * 44));
    return (prof([[0, 0.02], [0.08, 0.085], [0.35, 0.185], [0.62, 0.17], [0.86, 0.1], [1, 0.088]], v)[0] + 0.03 * gulp(v)) * seg * swell;
  });
  g.tube(path, rad.map((q) => [q * 0.92, q * 1.1] as [number, number]), {
    c: (u, v) => {
      // Dark along the belly, rose along the back, and lit from in by what is going down.
      const top = 0.5 + 0.5 * cos((u - 0.02) * TAU);
      const spot = sin(u * 24 + 1) * sin(v * 60) > 0.72 ? 0.35 : 0;
      return mul(mixc(mixc(C.plum, C.rose, 0.18 + 0.5 * top + spot), C.ember, 0.75 * gulp(v)), 0.62 + 0.16 * abs(sin(v * 44)) + 1.0 * gulp(v));
    }, mat: MAT.wax, seg: 16, rim: 1.6, glow: 0.06,
  });
  // The mouth: a round of hooks, with the light of the last lamp in its throat.
  const e = path[N];
  const b = path[N - 1];
  const q = Math.atan2(e[1] - b[1], e[0] - b[0]);
  const T = tipped(e, q);
  const open = 1 + 0.12 * sin(t * 2.1) + 0.55 * m.hit + 0.3 * m.up + 0.25 * m.cast;
  hoop(g, (w) => T(0.03, cos(w) * 0.098 * open, sin(w) * 0.105 * open), 18, 0.03, { c: mul(mixc(C.rose, C.ember, 0.3), 0.95), mat: MAT.wax, seg: 7, rim: 1.4 });
  g.ball(T(0.0, 0), [0.03, 0.085 * open, 0.09 * open], { c: mul(C.ember, 0.95), mat: MAT.wax, seg: 9, glow: 0.8 + 0.7 * m.cast, rim: 0 });
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * TAU + 0.1 * sin(t);
    g.tube([T(0.045, cos(w) * 0.088 * open, sin(w) * 0.095 * open), T(0.095 + 0.03 * m.hit, cos(w) * 0.052 * open, sin(w) * 0.056 * open)], [0.013, 0.001], { c: C.bone, mat: MAT.stone, seg: 5 });
  }
  // Oil: off its mouth, and in a line behind it.
  for (let i = 0; i < 5; i++) {
    const life = frac(t * 0.55 + i / 5);
    const p = T(0.05, -0.1 * open, 0.04 * sin(i * 2));
    g.ball([p[0], max(0.01, p[1] - 0.6 * life * life), p[2]], [0.011, 0.024 * bloom(life) + 0.0005, 0.011], { c: mul(C.ember, 0.8), mat: MAT.wax, glow: 0.4, seg: 5 });
  }
  g.tube(line(8, (v) => [lerp(-1.02, 0.5, v), 0.01, 0.16 + 0.03 * sin(v * 9)]), along(8, (v): [number, number] => [0.008, 0.07 * bloom(0.1 + 0.85 * v) + 0.004]), { c: mul(C.plum, 0.4), mat: MAT.water, seg: 7, rim: 1.6 });
  if (m.cast > 0.03) for (let i = 0; i < 8; i++) {
    const life = frac(t * 0.9 + i / 8);
    const p = T(0.95 * (1 - life) + 0.05, 0.12 * sin(i * 2.3) * (1 - life), 0.14 * cos(i * 1.9) * (1 - life));
    g.ball(p, 0.02 * bloom(life) * m.cast + 0.0005, { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.4, seg: 5, rim: 0 });
  }
  g.light(T(0.16, 0.02, 0.1), 1.1, mul(C.ember, 0.7 + 0.8 * m.cast));
};

// ---------------------------------------------------------------- the Valve-wight

const VALVE: Poses = {
  idle: row(0.08, 0.04, 0.12, -0.1, [0.4, 1.04, 0.2], [0.4, 1.04, -0.2], 0.05),
  guard: row(0.02, 0.1, 0.16, -0.16, [0.34, 1.04, 0.2], [0.34, 1.04, -0.2], 0.08),
  windup: row(-0.08, 0.05, 0.14, -0.2, [0.34, 1.04, 0.2], [0.34, 1.04, -0.2], -0.03),
  strike: row(0.24, 0.1, 0.34, -0.2, [0.62, 1.0, 0.2], [0.62, 1.0, -0.2], 0.12),
  cast: row(0.05, 0.05, 0.14, -0.12, [0.44, 1.12, 0.2], [0.44, 1.12, -0.2], 0.0),
};
/** Twenty years at the wheel, and the wheel has kept him. */
const valvewight: Body = (g, a) => {
  const r = posed(VALVE, a.pose, a.from, a.k);
  const m = moves(a);
  const t = a.t;
  g.turn(0.56);
  boots(g, r, mul(C.slate, 0.55), mul(C.slate, 0.8));
  const oil = (u: number, v: number): RGB => mul(mixc(C.slate, C.brass, 0.12 + 0.18 * max(0, sin(u * 19 + v * 3))), lerp(1.05, 0.68, v) * (sin(u * 11 + 3) * sin(v * 15) > 0.7 ? 0.5 : 1));
  const w = gown(g, a, r, { top: 1.44, hem: 0.24, sh: [0.15, 0.23], waist: [0.16, 0.19], foot: [0.24, 0.26], c: oil, mat: MAT.coat, fold: 0.1, folds: 8, belt: 0.45 });
  const c = chest(r, 1.44);
  // A leather yoke, a belt with keys, and the line he was on, still joined at the back.
  hoop(g, (q) => { const e = w.at(0.46); return [e.c[0] + cos(q) * (e.f + 0.02), e.c[1], sin(q) * (e.s + 0.02)]; }, 16, 0.024, { c: mul(C.brass, 0.6), mat: MAT.coat });
  const pipe = bezline([add(c, [-0.13, -0.12, -0.02]), add(c, [-0.5, 0.1, 0]), [-0.56, 0.7, -0.06], [-0.46, 0.0, -0.1]], 10);
  g.tube(pipe, [0.046], { c: (_u, v) => mul(C.brass, 0.6 + 0.12 * sin(v * 20)), mat: MAT.metal, seg: 9 });
  for (const i of [1, 5, 9]) g.tube([mix3(pipe[i], pipe[i + 1] ?? pipe[i], -0.25), mix3(pipe[i], pipe[i + 1] ?? pipe[i], 0.35)], [0.066], { c: mul(C.gold, 0.7), mat: MAT.metal, seg: 9 });
  // The wheel, square to him, and his hands grown to it. It stops, and goes the other way.
  const at: P3 = [mix(r[P.nf], r[P.af], 0.5) + 0.02, r[P.ny] + breath(a) - 0.0, 0];
  const turned = wind(4, 0.8 - 2.6 * clamp(m.up) + 5 * clamp(m.hit) - 3.4 * clamp(m.cast), a);
  const R = 0.3;
  const nx = 0.94;
  const rim = (q: number, k = 1, off = 0): P3 => [at[0] + off * nx - 0.12 * sin(q) * k * R, at[1] + sin(q) * R * k, at[2] + cos(q) * R * k];
  hoop(g, (q) => rim(q), 22, 0.03, { c: (_u, v) => mul(mixc(C.brass, C.gold, 0.35 + 0.35 * sin(v * 19)), 0.95), mat: MAT.metal, seg: 6, rim: 1.1 });
  for (let i = 0; i < 5; i++) {
    const q = turned + (i / 5) * TAU;
    g.tube([rim(q, 0.12, 0.02), rim(q, 0.55, 0.015), rim(q, 0.97)], [0.024, 0.017, 0.021], { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 6 });
    g.ball(rim(q, 1.02), 0.04, { c: mul(C.gold, 0.85), mat: MAT.metal, seg: 6 });
  }
  g.tube([[at[0] - 0.26, at[1], 0], [at[0] - 0.04, at[1], 0], [at[0] + 0.05, at[1], 0]], [0.055, 0.06, 0.045], { c: mul(C.brass, 0.8), mat: MAT.metal, seg: 10 });
  const hot = 0.25 + 0.6 * m.up + 1.0 * m.cast + 0.4 * m.hit;
  g.ball([at[0] + 0.055, at[1], 0], [0.02, 0.034, 0.034], { c: mul(C.gold, 1.2 + hot), mat: MAT.wax, glow: 0.5 + hot, seg: 7, rim: 0 });
  const sl = { c: oil, mat: MAT.coat };
  for (const s of [-1, 1]) {
    // Each hand goes with the rim a little way, and is drawn back round to begin again.
    const q = (s > 0 ? 0.25 : PI - 0.25) + 0.42 * sin(turned);
    const h = rim(q, 1, -0.01);
    g.arm(add(c, [0, -0.08, s * 0.22]), h, sl, { r: 0.07, skin: mul(mixc(C.brass, C.bone, 0.3), 0.9), palm: 0.052, cuff: 0.01 });
    for (let i = 0; i < 3; i++) g.ball(rim(q + (i - 1) * 0.12, 1.02, 0.024), [0.026, 0.02, 0.022], { c: mul(mixc(C.brass, C.bone, 0.35), 0.9), mat: MAT.metal, seg: 5 });
  }
  // The hood, and two small lamps a long way back in it.
  const hd: P3 = [c[0] + 0.06 + r[P.nod], c[1] + 0.2 + breath(a), 0];
  g.ball(hd, [0.15, 0.185, 0.145], { c: oil, mat: MAT.coat, seg: 14, rim: 1.1 }, (n) => n[0] < 0.62 - 0.25 * max(0, n[1]), (n) => [n[0] - 0.16 * max(0, n[1]) * max(0, -n[0]), n[1], n[2]]);
  hoop(g, (q) => add(hd, [0.092 + 0.03 * cos(q), cos(q) * 0.145, sin(q) * 0.112]), 18, 0.017, { c: mul(C.brass, 0.75), mat: MAT.coat });
  g.ball(add(hd, [0.02, 0, 0]), [0.085, 0.13, 0.1], { c: mul(C.ink, 0.5), mat: MAT.cloth, seg: 8, rim: 0 });
  for (const s of [-1, 1]) g.ball(add(hd, [0.105, 0.015, s * 0.04]), [0.008, 0.012, 0.014], { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.1, seg: 5, rim: 0 });
  if (m.cast > 0.04) rings(g, [at[0] + 0.1, at[1], 0], 0.1, 0.6, t, m.cast * 0.7, C.gold, 2, 1);
  g.light([at[0] + 0.25, at[1] + 0.05, 0.2], 1.4, mul(C.gold, 0.35 + 0.8 * hot));
};
const mix = (p: number, q: number, k: number): number => p + (q - p) * k;
const bezline = (p: P3[], n: number): P3[] => line(n, (v) => bez(p[0], p[1], p[2], p[3], v));

// ---------------------------------------------------------------- the Tag-swarm

/** Every house in Under-Vell had a tag on its line. Nobody is left to say which goes where. */
const tagswarm: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.25);
  const go = wind(4, 1.0 + 1.6 * m.up + 1.2 * m.cast, a);
  const tight = keep(5, a.pose === 'guard' ? 1 : 0, 7);
  const N = 40;
  for (let i = 0; i < N; i++) {
    const h1 = rnd(i, 1);
    const h2 = rnd(i, 2);
    const h3 = rnd(i, 3);
    // Three shells of them, going round at their own rates; and one long rush, when it comes.
    const q = go * (0.55 + 0.5 * h1) * (i % 3 === 2 ? -1 : 1) + i * 2.4;
    const R = (0.16 + 0.44 * h2) * (1 - 0.3 * m.up - 0.35 * tight) * (1 + 0.55 * m.cast);
    const e = (h3 - 0.5) * 2.4;
    let x = cos(q) * cos(e) * R * 1.15;
    let y = 0.54 + sin(e) * R * 0.85 + 0.03 * sin(t * 2 + i);
    let z = sin(q) * cos(e) * R;
    const lead = clamp(m.hit) * (0.35 + 0.65 * h1);
    x = lerp(x, 0.1 + 0.95 * h1, lead);
    y = lerp(y, 0.52 + (h2 - 0.5) * 0.3 * (1.1 - h1), lead);
    z = lerp(z, (h3 - 0.5) * 0.34 * (1.1 - h1), lead);
    const L = 0.085 + 0.045 * h2;
    const W = L * 0.62;
    // They tumble; and then all of them at once are edge-on.
    // (The way round is found as a direction: they have been turning since they came, and must not unwind it all.)
    const k = clamp(m.up * 1.2);
    const free = q * 1.6 + i;
    const spin = (k ? Math.atan2(sin(free) * (1 - k) + k, cos(free) * (1 - k)) : free) + (1 - clamp(m.up)) * 0.6 * sin(t * 3 + i);
    const tipq = 0.35 * sin(t * 1.7 + i * 1.3) * (1 - m.up) + lead * 1.4;
    const X: P3 = [cos(spin) * cos(tipq), -sin(tipq), sin(spin)];
    const Y: P3 = [sin(tipq) * cos(spin), cos(tipq), 0];
    const c = i % 5 === 0 ? mul(C.gold, 1.05) : i % 7 === 3 ? mul(C.plum, 1.1) : mul(mixc(C.brass, C.gold, h3 * 0.4), 0.92);
    const p: P3 = [x, y, z];
    const o = (f: number, u: number): P3 => add(add(p, X, f), Y, u);
    // The plate, its clipped corners, the hole with a loop of wire through it, and the house stamped in it.
    const s = { c, mat: MAT.metal, rim: 1.2, glow: 0.05 };
    g.strip([o(0, L), o(0, L * 0.62), o(0, -L)], [W * 0.9, W * 2, W * 2], X, s);
    g.strip([o(0, L * 0.2), o(0, -L * 0.62)], W * 1.25, X, { c: mul(C.plum, 0.55), mat: MAT.script, rim: 0, glow: 0.05 });
    if (i % 2 === 0) hoop(g, (w) => o(sin(w) * 0.018, L * 1.1 + cos(w) * 0.026), 7, 0.004, { c: mul(C.dust, 1.1), mat: MAT.metal, seg: 4 });
  }
  // Scraps of the cords they hung from.
  for (let i = 0; i < 7; i++) {
    const q = go * 0.5 + i * 0.9;
    const o: P3 = [cos(q) * 0.42, 0.62 + 0.24 * sin(q * 1.7), sin(q) * 0.4];
    g.strip(line(4, (v) => [o[0] + 0.03 * sin(v * 5 + t * 2 + i), o[1] - 0.2 * v, o[2]]), [0.014, 0.014, 0.012, 0.012, 0.004], [1, 0, 0.4], { c: mul(C.rose, 0.7), mat: MAT.cloth });
  }
  if (m.cast > 0.04) rings(g, [0, 0.54, 0], 0.3, 1.0, t * 1.1, m.cast * 0.7, C.gold, 3, 0.8);
};

// ---------------------------------------------------------------- the Fare-taker

const FARE: Poses = {
  idle: row(0.03, 0, 0.1, -0.08, [0.46, 1.06, 0.16], [0.28, 0.98, -0.18], 0.03, 0),
  guard: row(-0.05, 0.05, 0.16, -0.16, [0.3, 1.16, 0.14], [0.26, 1.0, -0.1], -0.02, 24),
  windup: row(-0.08, 0.02, 0.12, -0.18, [0.04, 1.2, 0.24], [0.52, 1.06, -0.12], -0.05, -34),
  strike: row(0.24, 0.07, 0.36, -0.2, [0.56, 1.0, 0.16], [0.12, 1.0, -0.2], 0.08, 62),
  cast: row(0.1, 0.0, 0.14, -0.08, [0.2, 1.1, 0.24], [0.62, 1.12, -0.06], 0.07, -8),
};
/** Stilt-folk in a long hood, with the pole, and other people's names on a ring at the belt. */
const faretaker: Body = (g, a) => {
  const r = posed(FARE, a.pose, a.from, a.k);
  const m = moves(a);
  const t = a.t;
  g.turn(0.48);
  // On pattens a hand high, for the mud.
  for (const s of [-1, 1]) {
    const x = s > 0 ? r[P.ff] : r[P.bf];
    g.boot([x, 0.13, s * 0.1], { c: mul(C.brass, 0.5), mat: MAT.coat }, { c: mul(C.slate, 0.8), mat: MAT.cloth });
    for (const e of [-0.05, 0.11]) g.rod([[x + e, 0.14, s * 0.1], [x + e * 1.15, 0, s * 0.1]], 0.019, { c: mul(C.brass, 0.7), mat: MAT.wood });
    g.box([x + 0.03, 0.135, s * 0.1], [0.14, 0.014, 0.05], { c: mul(C.brass, 0.75), mat: MAT.wood });
  }
  const reed = (u: number, v: number): RGB => mul(mixc(C.teal, C.sage, 0.35 + 0.35 * sin(u * 31)), lerp(0.88, 0.5, v) * (v > 0.9 ? 0.7 : 1));
  const w = gown(g, a, r, { top: 1.52, hem: 0.34, sh: [0.13, 0.215], waist: [0.14, 0.17], foot: [0.27, 0.29], c: reed, mat: MAT.cloth, fold: 0.15, folds: 10, belt: 0.4, sway: 1.2 });
  const c = chest(r, 1.52);
  // A cape of split rush over the shoulders, for rain.
  sheet(g, (u, v) => {
    const q = u * TAU;
    const R = lerp(0.1, 0.3, v ** 0.8);
    return [c[0] + cos(q) * R * 0.85 - a.wind * 0.06 * v * v, c[1] + 0.07 - 0.36 * v + 0.012 * sin(q * 9), sin(q) * R * 1.05];
  }, 26, 5, { c: (u, v) => mul(mixc(C.brass, C.sage, 0.45), (sin(u * 150) > 0 ? 0.9 : 0.6) * lerp(1, 0.75, v)), mat: MAT.leaf, rim: 0.9 });
  hoop(g, (q) => { const e = w.at(0.42); return [e.c[0] + cos(q) * (e.f + 0.02), e.c[1], sin(q) * (e.s + 0.02)]; }, 20, 0.018, { c: mul(C.brass, 0.7), mat: MAT.cloth });
  // The ring of fares.
  const bt = w.at(0.44);
  const hook: P3 = [bt.c[0] + 0.05, bt.c[1] - 0.02, bt.s + 0.035];
  const sw = pendulum(0, g, hook, a, 0.2);
  hoop(g, (q) => add(hook, [sin(q) * 0.055 + sin(sw) * 0.05, -0.05 + cos(q) * 0.055, 0.01]), 14, 0.006, { c: C.dust, mat: MAT.metal });
  for (let i = 0; i < 6; i++) {
    const q = (i - 2.5) * 0.3 + sw * (1.3 + 0.2 * sin(i));
    const o = add(hook, [sin(q) * 0.055 + sin(sw) * 0.05, -0.1, 0.012 + 0.008 * i]);
    g.strip([o, add(o, [sin(q) * 0.02, -0.02, 0]), add(o, [sin(q) * 0.1, -0.1 - 0.02 * (i % 2), 0])], [0.016, 0.04, 0.042], [1, 0, 0.2], { c: mul(i % 3 ? C.brass : C.gold, 1.05), mat: MAT.script, glow: 0.1 + 0.5 * m.cast });
  }
  const sl = { c: reed, mat: MAT.cloth };
  const skin = mul(mixc(C.bone, C.sage, 0.35), 0.75);
  const h1 = near(r);
  const h2 = far(r);
  // The pole goes with the near hand.
  const pq = (r[P.wt] * PI) / 180;
  const Q = tipped(h1, -pq);
  const foot = Q(0, -1.02);
  const down = max(0, 0.0 - foot[1]);
  g.tube([add(foot, [0, down, 0.0]), Q(0, 0), Q(0, 0.86)], [0.024, 0.022, 0.018], { c: (_u, v) => mul(C.brass, 0.75 + 0.15 * sin(v * 30)), mat: MAT.wood, seg: 7 });
  g.tube([Q(0, 0.84), Q(0, 0.95)], [0.026, 0.004], { c: mul(C.slate, 1.1), mat: MAT.metal, seg: 7 });
  g.strip(line(4, (v) => add(Q(0, 0.8), [-0.04 - 0.14 * v - a.wind * 0.12 * v, -0.14 * v + 0.02 * sin(t * 3 - v * 4), 0.02])), [0.05, 0.05, 0.045, 0.04, 0.02], [0.2, 1, 0], { c: mul(C.rose, 0.85), mat: MAT.cloth });
  g.arm(add(c, [0, -0.07, -0.2]), h2, sl, { cuff: 0.045, skin });
  // Held out flat for it, palm up.
  for (let i = 0; i < 4; i++) g.tube([add(h2, [0.03, -0.004, (i - 1.5) * 0.02]), add(h2, [0.105, 0.0 + 0.012 * m.up, (i - 1.5) * 0.028])], [0.012, 0.007], { c: skin, mat: MAT.skin, seg: 5 });
  g.arm(add(c, [0, -0.07, 0.2]), h1, sl, { cuff: 0.045, skin });
  // The hood comes to a point like a snuffer. There is nobody to see in it but two brass studs of light.
  const hd: P3 = [c[0] + 0.05 + r[P.nod], c[1] + 0.21 + breath(a), 0];
  g.ball(hd, [0.145, 0.19, 0.135], { c: reed, mat: MAT.cloth, seg: 15, rim: 1.1 }, (n) => n[0] < 0.6 - 0.2 * max(0, n[1]), (n) => [n[0] - 0.42 * max(0, n[1] - 0.45), n[1] + 0.32 * max(0, n[1] - 0.5), n[2] * (1 - 0.3 * max(0, n[1]))]);
  hoop(g, (q) => add(hd, [0.086 + 0.02 * cos(q), cos(q) * 0.146, sin(q) * 0.108]), 18, 0.014, { c: mul(C.sage, 0.85), mat: MAT.cloth });
  g.ball(add(hd, [0.0, -0.005, 0]), [0.09, 0.135, 0.1], { c: mul(C.ink, 0.5), mat: MAT.cloth, seg: 8, rim: 0 });
  for (const s of [-1, 1]) g.ball(add(hd, [0.095, 0.0, s * 0.036]), [0.007, 0.01, 0.013], { c: mul(C.gold, 1.6), mat: MAT.wax, glow: 1 + 0.5 * m.up, seg: 5, rim: 0 });
  if (m.cast > 0.04) for (let i = 0; i < 6; i++) {
    const life = frac(t * 0.7 + i / 6);
    fleck(g, add(h2, [0.85 * (1 - life) + 0.06, 0.05 + 0.16 * sin(i * 2.1) * (1 - life), 0.1 * cos(i * 3) * (1 - life)]), 0.05 * bloom(life) * m.cast, 0.07 * bloom(life) * m.cast, C.gold, MAT.script, 1.1, life * 5);
  }
};

// ---------------------------------------------------------------- the Reed-wraith

/** A ferryman, going by the hat, in reeds. They all lean one way before it comes, and there is no wind. */
const reedwraith: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.42);
  const lean = -0.3 * m.up + 0.42 * m.hit + 0.03 * sin(t * 0.8) - 0.08 * a.wind * (1 - m.up);
  const hush = 0.5 + 0.5 * sin(t * 3.3);
  /** Up the middle of it: rooted at the foot, going over like a bed of reeds. */
  const stem = (v: number): P3 => [lean * v * v * 1.05 + 0.02 * sin(t * 1.3 + v * 3) * v, 1.42 * v * (1 - 0.1 * abs(lean) * v), 0.012 * sin(t + v * 2)];
  const shape = (v: number): [number, number] => {
    const q = prof([[0, 0.2, 0.22], [0.25, 0.13, 0.15], [0.55, 0.1, 0.13], [0.62, 0.105, 0.135], [0.92, 0.12, 0.22], [1, 0.05, 0.09]], v);
    return [q[0], q[1]];
  };
  // A core, dark, so the reeds in front have something to be in front of.
  g.tube(line(8, stem), along(8, (v): [number, number] => { const q = shape(v); return [q[0] * 0.78, q[1] * 0.78]; }), { c: mul(mixc(C.slate, C.teal, 0.4), 0.36), mat: MAT.leaf, seg: 10, rim: 0.5 });
  const N = 34;
  for (let i = 0; i < N; i++) {
    const q = (i / N) * TAU + 0.1 * sin(i * 5);
    const top = 0.86 + 0.14 * rnd(i, 1);
    const tw = 0.55 * (rnd(i, 2) - 0.5);
    const c = mixc(mixc(C.teal, C.sage, rnd(i, 3)), C.brass, i % 5 === 0 ? 0.5 : 0.08);
    g.strip(line(6, (v) => {
      const w = v * top;
      const o = stem(w);
      const e = shape(w);
      const s = 1 + 0.06 * rnd(i, 4) + 0.35 * max(0, 0.12 - w);
      return [o[0] + cos(q + tw * v) * e[0] * s, o[1], o[2] + sin(q + tw * v) * e[1] * s];
    }), [0.034, 0.04, 0.036, 0.034, 0.036, 0.032, 0.012], [-sin(q), 0, cos(q)], { c: (_u, v) => mul(c, lerp(0.55, 0.95, v)), mat: MAT.leaf, rim: 0.8 });
  }
  // Bound at the waist and the neck with its own mooring line.
  for (const v of [0.56, 0.59, 0.95]) { const o = stem(v); const e = shape(v); hoop(g, (q) => [o[0] + cos(q) * (e[0] + 0.012), o[1], o[2] + sin(q) * (e[1] + 0.012)], 18, 0.014, { c: (_u, w) => mul(C.brass, sin(w * 90) > 0 ? 0.95 : 0.55), mat: MAT.cloth, seg: 5 }); }
  // Arms: bundles, that come apart into blades at the hands.
  const sh = stem(0.9);
  for (const s of [-1, 1]) {
    const h: P3 = [sh[0] + 0.2 + 0.5 * m.hit - 0.12 * m.up + 0.14 * m.cast, sh[1] - 0.42 + 0.44 * m.hit + 0.42 * m.cast + 0.02 * sin(t * 1.4 + s) + (s > 0 ? 0 : 0.05) + 0.12 * m.up, s * (0.24 + 0.1 * m.cast - 0.04 * m.hit)];
    const s0 = add(sh, [0, -0.02, s * 0.2]);
    const el = add(mix3(s0, h, 0.5), [-0.1 * (1 - m.hit), -0.04, s * 0.05]);
    for (let i = 0; i < 6; i++) {
      const q = (i / 6) * TAU;
      const off = (k: number): P3 => [cos(q) * k * 0.5, sin(q) * k, cos(q + 1) * k];
      const fan = (i - 2.5) * 0.05;
      g.strip([add(s0, off(0.045)), add(el, off(0.045)), add(h, off(0.028)), add(h, [0.12 + 0.05 * m.hit, fan - 0.03 + 0.03 * sin(t * 2.4 + i), fan * 0.8]), add(h, [0.2 + 0.1 * m.hit, fan * 1.7 - 0.09 * (1 - m.hit), fan * 1.5])], [0.034, 0.036, 0.028, 0.026, 0.003], [0.1, sin(q) + 0.2, cos(q)], { c: (_u, v) => mul(mixc(C.teal, C.sage, 0.3 + 0.6 * rnd(i, 7)), lerp(0.7, 1.0, v)), mat: MAT.leaf, rim: 0.8 });
    }
  }
  // Bulrushes and blades standing up out of the shoulders.
  for (let i = 0; i < 9; i++) {
    const s = (i / 8 - 0.5) * 2;
    const o = add(stem(0.88), [-0.06 + 0.02 * (i % 3), 0, s * 0.19]);
    const L = 0.3 + 0.2 * rnd(i, 5) * (1 - 0.5 * abs(s));
    const e = add(o, [lean * 0.5 - 0.05 - 0.05 * a.wind + 0.02 * sin(t * 1.9 + i), L, s * 0.07]);
    g.strip([o, mix3(o, e, 0.55), e], [0.022, 0.018, 0.003], [0.3, 0, 1], { c: mul(C.sage, 0.85), mat: MAT.leaf });
    if (i % 3 === 1) g.tube([mix3(o, e, 0.62), mix3(o, e, 0.68), mix3(o, e, 0.92), mix3(o, e, 0.97)], [0.008, 0.024, 0.024, 0.006], { c: mul(mixc(C.brass, C.ember, 0.3), 0.72), mat: MAT.hair, seg: 7 });
  }
  // The head is plaited, under what is left of a straw hat; two drops of river for eyes.
  const nk = stem(1);
  const hd: P3 = [nk[0] + 0.05 + 0.08 * m.hit - 0.03 * m.up, nk[1] + 0.13, nk[2]];
  g.ball(hd, [0.108, 0.14, 0.104], { c: (u, v) => mul(mixc(C.teal, C.sage, 0.6), sin(u * 38 + sin(v * 22) * 2.4) > 0 ? 0.82 : 0.42), mat: MAT.leaf, seg: 13, rim: 1 });
  for (const s of [-1, 1]) {
    g.ball(add(hd, [0.09, 0.012, s * 0.04]), [0.02, 0.026, 0.024], { c: mul(C.ink, 0.45), mat: MAT.leaf, seg: 6, rim: 0 });
    g.ball(add(hd, [0.105, 0.012, s * 0.04]), [0.008, 0.012, 0.011], { c: mul(C.frost, 1.6), mat: MAT.wax, glow: 0.9 + 0.5 * m.up, seg: 5, rim: 0 });
  }
  g.ball(add(hd, [0.098, -0.065, 0]), [0.012, 0.01 + 0.026 * max(m.cast, 0.4 * hush), 0.028], { c: mul(C.ink, 0.4), mat: MAT.leaf, seg: 6, rim: 0 });
  const H = tipped(add(hd, [-0.012, 0.075, 0]), 0.1 - 0.12 * m.up);
  sheet(g, (u, v) => { const q = u * TAU; const R = lerp(0.03, 0.235, v) * (1 + 0.06 * sin(q * 5 + 1) * v); return H(cos(q) * R, prof([[0, 0.125], [0.36, 0.085], [0.44, 0.012], [1, -0.045]], v)[0] + 0.012 * sin(q * 4 + 2) * v, sin(q) * R); }, 24, 9, { c: (u, v) => mul(C.brass, (sin(v * 40) > 0 ? 0.95 : 0.68) * (sin(u * 60) > 0.9 ? 0.5 : 1)), mat: MAT.leaf, rim: 1 });
  // What it says, going through it.
  if (m.cast > 0.03) for (let i = 0; i < 6; i++) {
    const life = frac(t * 0.6 + i / 6);
    const k = bloom(life) * m.cast;
    g.strip(line(8, (v) => [-0.35 + 1.5 * life + 0.45 * v, 0.55 + 0.17 * i + 0.05 * sin(v * 6 + t * 3 + i), 0.3 - 0.1 * i]), 0.016 * k + 0.0005, [0, 1, 0], { c: mul(C.frost, 1.1), mat: MAT.wax, glow: 0.9 * k, rim: 0 });
  }
};

// ---------------------------------------------------------------- the Eel of the Weir

/** Pale and very long, wearing every tag it has swallowed. */
const weireel: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.24);
  const go = wind(4, 1.5 + 0.8 * m.cast, a);
  const sink = 0.42 * m.up - 0.1 * m.hit;
  const N = 34;
  const path = line(N, (v) => {
    // In at the tail, over in one great loop, and the head lifted out in front.
    const f = lerp(-1.24, 0.92, v) + 0.36 * m.hit * v * v;
    const arch = 0.6 * bloom(ramp(0.06, 0.74, v) ) * (1 + 0.05 * sin(go));
    const head = (0.36 + 0.06 * sin(go * 0.8) + 0.18 * m.hit + 0.16 * m.cast) * ramp(0.74, 0.97, v);
    return [f - 0.05 * sin(v * 9 - go), arch + head - 0.1 + 0.04 * sin(v * 12 - go * 1.6) - sink * (0.5 + 0.5 * v), 0.13 * sin(v * 7 + go * 0.6)];
  });
  const rad = along(N, (_v, i) => prof([[0, 0.012], [0.1, 0.05], [0.4, 0.105], [0.7, 0.1], [0.9, 0.082], [1, 0.078]], i / N)[0] * (1 + 0.03 * sin(i * 0.9 - go * 2)));
  const skin = (u: number, v: number): RGB => {
    const top = 0.5 + 0.5 * cos((u - 0.0) * TAU);
    const mark = sin(v * 70) * sin(u * 12.6) > 0.5 ? 0.26 : 0;
    return mul(mixc(mixc(C.paper, C.frost, 0.3), C.dust, 0.5 * top + mark), 0.95);
  };
  // Only what is above the water is drawn; where it goes in, the water knows.
  g.tube(path.map((p) => [p[0], max(-0.12, p[1]), p[2]] as P3), rad, { c: skin, mat: MAT.wax, seg: 13, rim: 1.4 });
  const k = track(path, rad);
  sheet(g, (u, v) => {
    const q = lerp(0.12, 0.9, u);
    const o = on(k, q, 0, v ? 0.07 * bloom(0.12 + 0.86 * u) + 0.012 * sin(u * 50 - go * 4) : -0.01);
    return [o[0], max(-0.12, o[1]), o[2]];
  }, 34, 1, { c: (u) => mul(mixc(C.dust, C.lilac, 0.4), 0.75 + 0.15 * sin(u * 90)), mat: MAT.glass, glow: 0.08 });
  // The tags.
  for (let i = 0; i < 11; i++) {
    const v = 0.14 + i * 0.07;
    const o = on(k, v, 0);
    if (o[1] < 0.02) continue;
    const c = mix3(k.p[Math.round(v * N)], k.p[Math.round(v * N)], 0);
    const R = lerp(rad[Math.floor(v * N)], rad[Math.ceil(v * N)], 0.5) + 0.01;
    hoop(g, (q) => on(k, v, q, 0.008), 14, 0.008, { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 4 });
    const h: P3 = [c[0], c[1] - R * 0.35, c[2] + R * 0.95];
    const q = 0.3 * sin(t * 2.2 + i * 1.7) + 0.5 * m.hit * sin(t * 14 + i);
    g.strip([h, add(h, [sin(q) * 0.03, -0.03, 0.012]), add(h, [sin(q) * 0.11, -0.11, 0.02])], [0.02, 0.052, 0.054], [cos(q), sin(q), 0.1], { c: mul(i % 3 ? C.brass : C.gold, 1.1), mat: MAT.script, glow: 0.12 });
  }
  // The head: long in the jaw, an eye like a wet button, a pair of small ears of fin.
  const e = path[N];
  const b = path[N - 2];
  const q = Math.atan2(e[1] - b[1], e[0] - b[0]) * 0.6 - 0.22 + 0.22 * m.cast - 0.1 * m.hit;
  const T = tipped(e, q);
  const jaw = 0.05 + 0.03 * sin(t * 1.4) + 0.42 * m.hit + 0.3 * m.cast;
  g.tube([T(-0.05, 0), T(0.06, 0.012), T(0.18, 0.012), T(0.3, -0.002), T(0.35, -0.008)], [[0.078, 0.078], [0.09, 0.082], [0.066, 0.064], [0.038, 0.044], [0.014, 0.02]], { c: (u, v) => skin(u, v * 0.4 + 0.1), mat: MAT.wax, seg: 13, rim: 1.3 });
  const J = tipped(T(0.05, -0.045), q - jaw);
  g.tube([J(0, 0), J(0.12, -0.005), J(0.24, 0.0), J(0.27, 0.004)], [[0.05, 0.06], [0.034, 0.048], [0.02, 0.032], [0.006, 0.01]], { c: mul(mixc(C.paper, C.rose, 0.15), 0.85), mat: MAT.wax, seg: 10 });
  if (jaw > 0.12) {
    g.ball(T(0.12, -0.05), [0.09, 0.02 + 0.05 * jaw, 0.036], { c: mul(C.rose, 0.4), mat: MAT.wax, seg: 7, rim: 0 });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.tube([T(0.12 + i * 0.034, -0.025, s * 0.035), T(0.125 + i * 0.034, -0.062, s * 0.032)], [0.007, 0.001], { c: C.paper, mat: MAT.stone, seg: 4 });
  }
  for (const s of [-1, 1]) {
    g.ball(T(0.125, 0.045, s * 0.056), [0.026, 0.026, 0.016], { c: mul(C.ink, 0.45), mat: MAT.wax, seg: 7, rim: 1.4 });
    g.ball(T(0.134, 0.053, s * 0.07), 0.007, { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.1, seg: 4, rim: 0 });
    g.strip([T(-0.01, 0, s * 0.075), T(-0.07, 0.01 + 0.02 * sin(go * 2), s * 0.14), T(-0.14, -0.01, s * 0.15)], [0.07, 0.08, 0.004], [0.2, 1, 0], { c: mul(C.lilac, 0.8), mat: MAT.glass, glow: 0.1 });
  }
  // Rings where it goes in and where it comes out.
  for (const v of [0.06, 0.62, 0.8]) {
    const p = path[Math.round(v * N)];
    rings(g, [p[0], 0.015, p[2]], 0.08, 0.34, t * 0.5 + v * 3, 0.6 + 0.5 * m.up, C.frost, 2, 0.6);
  }
  if (m.cast > 0.03 || m.hit > 0.2) for (let i = 0; i < 9; i++) {
    const life = frac(t * 1.1 + rnd(i, 1));
    const w = max(m.cast, m.hit) * bloom(life);
    g.ball([0.65 + 0.5 * (rnd(i, 2) - 0.3) + 0.3 * life, 0.05 + 0.75 * life * (1 - life) * 2, 0.2 * (rnd(i, 3) - 0.5) + 0.1], 0.016 * w + 0.0004, { c: mul(C.frost, 1.1), mat: MAT.glass, glow: 0.4, seg: 4, rim: 0 });
  }
};

// ---------------------------------------------------------------- the Mud-mourner

/** River silt with its arms out, crying itself softer. */
const mudmourner: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  g.turn(0.72 - 0.25 * m.hit);
  const sob = 0.02 * sin(t * 2.3) * (1 + 2.2 * m.up) + 0.008 * sin(t * 7) * m.up;
  const tall = 1 - 0.13 * m.up + 0.1 * m.hit + 0.05 * m.cast + sob;
  const over = 0.05 * sin(t * 0.7) + 0.2 * m.hit - 0.05 * m.up;
  const mud = (u: number, v: number): RGB => {
    const run = 0.5 + 0.5 * sin(u * 44 + 3 * sin(v * 5));
    return mul(mixc(mixc(C.slate, C.dust, 0.4 + 0.45 * run), C.brass, 0.16 + 0.2 * ramp(0.35, 1, v)), lerp(1.15, 0.72, v));
  };
  const mid = (v: number): P3 => [over * (1 - v) ** 1.4, 1.12 * tall * (1 - v), 0];
  // Slumped, with the runs of itself going down it.
  const S = [[0, 0.03], [0.08, 0.14], [0.2, 0.225], [0.32, 0.24], [0.5, 0.31], [0.74, 0.43], [0.9, 0.58], [1, 0.72]];
  g.tube(line(16, mid), along(16, (v): [number, number] => { const q = prof(S, v)[0] * (1 + 0.16 * m.up * v); return [q * 0.94, q]; }), { c: mud, mat: MAT.earth, seg: 26, fold: 0.09, folds: 9, rim: 1.5 }, false);
  for (let i = 0; i < 9; i++) {
    const q = -1.5 + i * 0.42;
    const v0 = 0.16 + 0.22 * rnd(i, 1);
    const L = 0.22 + 0.1 * rnd(i, 2) + 0.05 * sin(t * 0.6 + i);
    const at = (v: number): P3 => { const o = mid(v); const R = prof(S, v)[0] + 0.012; return [o[0] + cos(q) * R * 0.95, o[1], sin(q) * R]; };
    g.tube([at(v0), at(v0 + L * 0.5), at(v0 + L)], [0.022, 0.03, 0.036], { c: (u, v) => mul(mud(u, v0), 1.12), mat: MAT.earth, seg: 7, rim: 1.4 });
  }
  // What the river had in it.
  for (let i = 0; i < 6; i++) weed(g, a, [mid(0.3)[0] + 0.2 * cos(i * 1.1 - 1), 0.7 * tall - 0.08 * (i % 3), 0.24 * sin(i * 1.1 - 0.4) + 0.06], 0.3 + 0.1 * (i % 2), i, mul(C.teal, 0.6));
  g.tube([[-0.36, 0.28, 0.3], [-0.42, 0.4, 0.36], [-0.41, 0.46, 0.37]], [0.055, 0.06, 0.055], { c: mul(C.brass, 0.5), mat: MAT.coat, seg: 8 });
  g.ball([-0.36, 0.27, 0.35], [0.1, 0.045, 0.05], { c: mul(C.brass, 0.5), mat: MAT.coat, seg: 7 });
  hoop(g, (q) => [0.36 + 0.09 * cos(q), 0.22 + 0.06 * sin(q), 0.38 + 0.05 * cos(q)], 12, 0.012, { c: mul(C.dust, 1.1), mat: MAT.metal });
  // The face: pits for eyes with the river running out of them, and a mouth that can't hold its shape.
  const F = add(mid(0.27), [0, 0, 0]);
  const R = prof(S, 0.27)[0];
  const cry = 0.6 + 0.4 * sin(t * 1.1) + 0.9 * m.up + 0.6 * m.cast;
  for (const s of [-1, 1]) {
    const q = 0.24 + s * 0.4;
    const e: P3 = [F[0] + cos(q) * R * 0.98, F[1] + 0.035, sin(q) * R * 1.02];
    g.ball(e, [0.04, 0.06 - 0.018 * m.up, 0.045], { c: mul(C.ink, 0.6), mat: MAT.earth, seg: 9, rim: 0 });
    g.tube([add(e, [-0.01, 0.075, -s * 0.045]), add(e, [0.02, 0.082 + 0.025 * m.up * 0, 0]), add(e, [-0.01, 0.045, s * 0.06])], [0.012, 0.024, 0.012], { c: (u, v) => mul(mud(u, v * 0.2), 1.2), mat: MAT.earth, seg: 6 });
    g.ball(add(e, [0.035, -0.01, 0]), [0.012, 0.014, 0.014], { c: mul(C.frost, 1.4), mat: MAT.wax, glow: 0.8, seg: 5, rim: 0 });
    // Tears.
    const at = (v: number): P3 => { const o = mid(0.31 + 0.5 * v); const Q = prof(S, 0.31 + 0.5 * v)[0] + 0.018; return [o[0] + cos(q) * Q * 0.97, o[1], sin(q) * Q * 1.01]; };
    g.tube(line(6, at), along(6, (v) => 0.013 * (0.6 + 0.4 * sin(v * 14 - t * 5)) * min(1.6, cry) + 0.003), { c: mul(C.frost, 1.0), mat: MAT.glass, seg: 5, glow: 0.35, rim: 0 });
  }
  const mo: P3 = [F[0] + cos(0.24) * R * 1.03, F[1] - 0.105 - 0.01 * m.up, sin(0.24) * R * 1.03];
  g.ball(mo, [0.03, 0.022 + 0.03 * clamp(0.3 + 0.5 * sin(t * 2.3) + m.up + m.cast), 0.06], { c: mul(C.ink, 0.55), mat: MAT.earth, seg: 8, rim: 0 }, undefined, (n) => [n[0], n[1] - 0.5 * n[2] * n[2], n[2]]);
  // It has made itself arms.
  for (const s of [-1, 1]) {
    const sh: P3 = [mid(0.36)[0] + 0.06, mid(0.36)[1], s * 0.2];
    const h: P3 = [sh[0] + 0.42 + 0.5 * m.hit - 0.12 * m.up + 0.02 * sin(t + s), sh[1] - 0.26 + 0.26 * m.hit + 0.2 * m.cast + 0.04 * sin(t * 1.3 + s * 2), s * (0.27 - 0.08 * m.hit)];
    const el = add(mix3(sh, h, 0.5), [0, 0.06, s * 0.07]);
    g.tube([sh, mix3(sh, el, 0.6), el, mix3(el, h, 0.6), h], [0.13, 0.1, 0.082, 0.07, 0.06], { c: (u, v) => mud(u, 0.2 + v * 0.3), mat: MAT.earth, seg: 11, rim: 1.4 });
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.042;
      g.tube([add(h, [0.02, 0, z]), add(h, [0.1, 0.0 - 0.01 * i, z * 1.5]), add(h, [0.155 + 0.03 * m.hit, -0.06 + 0.05 * m.hit, z * 1.7])], [0.03, 0.024, 0.01], { c: (u, v) => mul(mud(u, 0.2), 1.1), mat: MAT.earth, seg: 6 });
    }
    for (let i = 0; i < 3; i++) {
      const life = frac(t * 0.5 + i / 3 + s * 0.2);
      const o = mix3(el, h, 0.3 * i + 0.2);
      g.ball([o[0], max(0.02, o[1] - 0.06 - 0.5 * life * life), o[2]], [0.016, 0.03 * bloom(life) + 0.0005, 0.016], { c: mul(C.slate, 1.0), mat: MAT.earth, seg: 5 });
    }
  }
  if (m.up > 0.03 || m.cast > 0.03) rings(g, [0.1, 0.015, 0.1], 0.55, 1.05, t * 0.7, max(m.up, m.cast), C.frost, 2, 0.8);
};

export const BODIES5: Record<string, { h: number; draw: Body }> = {
  smoothface: { h: 1.72, draw: smoothface },
  lampmoth: { h: 0.98, draw: lampmoth },
  gutterlost: { h: 0.62, draw: gutterlost },
  bellhound: { h: 0.92, draw: bellhound },
  shadecutter: { h: 1.5, draw: shadecutter },
  lineleech: { h: 0.68, draw: lineleech },
  valvewight: { h: 1.86, draw: valvewight },
  tagswarm: { h: 1.08, draw: tagswarm },
  faretaker: { h: 2.02, draw: faretaker },
  reedwraith: { h: 1.86, draw: reedwraith },
  weireel: { h: 0.78, draw: weireel },
  mudmourner: { h: 1.16, draw: mudmourner },
};
