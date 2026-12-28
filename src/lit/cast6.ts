// The creatures of the Downs, Saltmere, the Orchard and Quire, in the round (kin.ts has them painted, lore.ts says
// who they were). The numbers are metres; f is the way it faces, y up, s toward us.

import { MAT, P3, RGB } from './gl';
import { C, Fig, Skin, mix3, mixc, mul, pendulum } from './body';
import type { Act, Body } from './cast';
import { TAU, add, bez, bloom, clamp, fleck, frac, hoop, keep, lerp, moves, ramp, rings, rnd, sheet, smoke, smooth, tipped, wind } from './cast3';
import { line, weed } from './cast4';

const { sin, cos, max, min, abs } = Math;
/** How far into its guard it is. */
const guarding = (a: Act, i = 4): number => keep(i, a.pose === 'guard' ? 1 : 0, 9, 0.8);
/** A beast's leg: hip to paw, bent back at the hock behind and at the knee in front. */
function paw(g: Fig, hip: P3, foot: P3, r: number, behind: boolean, s: Skin): void {
  const k = mix3(hip, foot, 0.48);
  const h = mix3(hip, foot, 0.78);
  const b = behind ? 1 : -0.4;
  g.tube([hip, add(k, [0.05 * b, 0, 0]), add(h, [-0.07 * b, 0, 0]), add(foot, [-0.015, 0.05, 0]), foot], [r * 1.5, r * 1.05, r * 0.7, r * 0.72, r * 0.95], { seg: 7, ...s });
}
/** Little lights of a fire that has got away from it, going up and off down the wind. */
function sparks(g: Fig, a: Act, n: number, from: (i: number) => P3, rise: number, k: number, c: RGB = C.ember): void {
  for (let i = 0; i < n; i++) {
    const life = frac(a.t * (0.35 + 0.25 * rnd(i, 21)) + rnd(i, 22));
    const p = from(i);
    const z = bloom(life) * k;
    if (z < 0.05) continue;
    fleck(g, [p[0] - a.wind * 0.35 * life + 0.05 * sin(a.t * 3 + i), p[1] + rise * life, p[2] + 0.05 * cos(a.t * 2.3 + i * 2)], 0.028 * z, 0.034 * z, mul(mixc(c, C.gold, 0.4 * (1 - life)), 1.6), MAT.wax, 1.5 * z, i + a.t * 2);
  }
}

// ---------------------------------------------------------------- the Ash-hound

/** A dog made of cinder. What is left of it is grey and cold outside, and not at all cold inside. */
const ashhound: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.32);
  const hot = 0.55 + 0.12 * sin(t * 2.3) + 0.9 * m.up + 0.7 * m.cast + 0.3 * gd;
  const drop = 0.09 * m.up + 0.16 * gd;
  const go = 0.3 * m.hit - 0.1 * m.up;
  const ash = (u: number, v: number): RGB => mul(mixc(mixc(C.slate, C.dust, 0.55), C.bone, clamp(0.55 - v * 0.8) + 0.25 * max(0, sin(u * 31 + v * 17))), 0.62 + 0.18 * sin(u * 23 + v * 40));
  const back = (v: number): P3 => [lerp(-0.52, 0.38, v) + go * (0.5 + 0.5 * v), 0.74 - drop * (0.4 + 0.6 * v) + 0.05 * sin(v * 3.1) + 0.012 * sin(t * 2.6) * v, 0];
  g.tube(line(8, back), [[0.09, 0.08], [0.16, 0.14], [0.17, 0.145], [0.14, 0.12], [0.135, 0.12], [0.17, 0.145], [0.2, 0.165], [0.17, 0.14], [0.11, 0.1]], { c: ash, mat: MAT.earth, seg: 13, rim: 1.2 });
  // Clinker along its spine, and the fire showing between the pieces.
  for (let i = 0; i < 9; i++) {
    const v = 0.08 + i * 0.105;
    const p = add(back(v), [0, 0.13 + 0.035 * sin(v * 7), 0.03 * sin(i * 2.4)]);
    g.ball(p, [0.045, 0.036 + 0.02 * rnd(i, 1), 0.05], { c: mul(mixc(C.dust, C.bone, rnd(i, 2)), 0.6), mat: MAT.stone, seg: 4 });
    const f = 0.055 + 0.05 * rnd(i, 3) + 0.15 * m.up + 0.06 * m.cast;
    const lean = -a.wind * 0.06 - 0.25 * go;
    g.tube([add(p, [0.045, -0.01, 0.01]), add(p, [0.045 + lean * 0.4, f * 0.55, 0.01 + 0.01 * sin(t * 11 + i)]), add(p, [0.045 + lean, f * (1.05 + 0.2 * sin(t * 13 + i * 3)), 0.01])], [0.026, 0.02, 0.002], { c: (_u, v2) => mul(mixc(C.gold, C.ember, v2), 1.5), mat: MAT.wax, seg: 5, glow: 1.15 * hot, rim: 0 });
  }
  // Cracks down its side.
  for (let i = 0; i < 6; i++) {
    const v = 0.14 + i * 0.145;
    const R = i === 2 || i === 3 ? 0.128 : 0.16;
    const pts = line(4, (k) => {
      const e = lerp(0.5, 2.1, k);
      return add(back(v + 0.035 * sin(k * 9 + i * 2)), [0, cos(e) * (R + 0.03), sin(e) * (R - 0.005)]);
    });
    g.strip(pts, [0.004, 0.022, 0.014, 0.02, 0.003], [1, 0.2, 0], { c: mul(C.ember, 1.5), mat: MAT.wax, glow: 1.1 * hot, rim: 0 });
  }
  const step = wind(5, 3.4, a);
  for (let i = 0; i < 4; i++) {
    const front = i > 1;
    const s = i % 2 ? 1 : -1;
    const lift = 0.045 * max(0, sin(step + i * 1.7)) * (1 - gd);
    const hx = back(front ? 0.84 : 0.12);
    const foot: P3 = [hx[0] + (front ? 0.05 + 0.2 * m.hit : -0.05 - 0.14 * m.hit) + 0.05 * (front ? gd : -gd), 0.025 + lift + (front ? 0.13 * m.hit : 0), s * (0.115 + 0.03 * gd)];
    paw(g, [hx[0], hx[1] - 0.04, s * 0.1], foot, 0.05, !front, { c: (_u, v) => (v > 0.88 ? mul(C.ember, 1.5) : mul(mixc(C.slate, C.dust, 0.5), 0.75 - 0.25 * v)), mat: MAT.earth, rim: 1 });
    g.ball(add(foot, [0.025, 0, 0]), [0.06, 0.028, 0.045], { c: mul(C.ember, 1.1), mat: MAT.wax, glow: 0.55 * hot, seg: 5, rim: 0 });
  }
  // Its tail is only ash that goes along with it.
  const rt = back(0);
  g.tube(line(7, (v) => [rt[0] - 0.36 * v - a.wind * 0.12 * v * v, rt[1] + 0.05 + 0.24 * v + 0.05 * sin(t * 3 - v * 4) * v, 0.05 * sin(t * 2.2 - v * 3) * v]), [0.05, 0.06, 0.055, 0.045, 0.038, 0.03, 0.02, 0.003], { c: (_u, v) => mixc(mul(C.dust, 0.7), mul(C.bone, 0.8), v), mat: MAT.hair, seg: 7, rim: 1.2 });
  // The head, dropped, and then all teeth.
  const nk = back(0.96);
  const hd: P3 = [nk[0] + 0.27 + 0.1 * m.hit, nk[1] + 0.13 - 0.3 * m.up + 0.02 * m.hit + 0.16 * m.cast - 0.22 * gd, 0.02];
  const T = tipped(hd, -0.15 - 0.3 * m.up + 0.05 * m.hit + 0.55 * m.cast - 0.25 * gd);
  g.tube([add(nk, [-0.05, 0, 0]), mix3(nk, hd, 0.5), T(-0.03, 0)], [0.14, 0.115, 0.095], { c: ash, mat: MAT.earth, seg: 9, rim: 1.1 });
  const jaw = 0.1 + 0.75 * m.hit * (1 - 0.35 * m.hit) + 0.5 * m.cast + 0.12 * gd;
  g.tube([T(-0.1, 0.01), T(0.0, 0.02), T(0.1, 0.0), T(0.2, -0.015), T(0.245, -0.02)], [[0.07, 0.07], [0.1, 0.088], [0.066, 0.06], [0.05, 0.043], [0.028, 0.03]], { c: (u, v) => mixc(ash(u, 0.3), mul(C.bone, 0.75), 0.35 * (1 - v)), mat: MAT.earth, seg: 10, rim: 1.2 });
  const J = tipped(T(0.02, -0.05), T(1, 0)[1] - hd[1] - jaw);
  g.tube([J(0, 0), J(0.11, -0.005), J(0.19, 0.0)], [0.045, 0.034, 0.014], { c: mul(C.dust, 0.6), mat: MAT.earth, seg: 7 });
  g.ball(mix3(T(0.1, -0.035), J(0.1, 0.01), 0.5), [0.075, 0.014 + 0.05 * jaw, 0.03], { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.3 * hot, seg: 6, rim: 0 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.tube([T(0.1 + i * 0.035, -0.04, s * 0.036), T(0.103 + i * 0.035, -0.085, s * 0.034)], [0.009, 0.001], { c: C.paper, mat: MAT.stone, seg: 4 });
  for (const s of [-1, 1]) {
    g.ball(T(0.055, 0.045, s * 0.062), [0.02, 0.013, 0.014], { c: mul(C.gold, 1.9), mat: MAT.wax, glow: 1.6, seg: 5, rim: 0 });
    g.tube([T(-0.04, 0.07, s * 0.05), T(-0.08 - 0.05 * m.up - 0.05 * gd, 0.17 - 0.06 * m.up - 0.07 * gd, s * 0.08), T(-0.13 - 0.05 * m.up, 0.21 - 0.12 * m.up - 0.1 * gd, s * 0.085)], [[0.02, 0.035], [0.012, 0.026], [0.002, 0.003]], { c: ash, mat: MAT.earth, seg: 6 });
  }
  sparks(g, a, 12, (i) => add(back(rnd(i, 5)), [0.1 * m.cast * i * 0.4, 0.16, (rnd(i, 6) - 0.5) * 0.2]), 0.55, 0.9 + 0.9 * m.cast + 0.4 * m.up);
  if (m.cast > 0.04) for (let i = 0; i < 9; i++) {
    const life = frac(t * 0.9 + rnd(i, 7));
    fleck(g, add(T(0.25, 0), [0.75 * life, 0.18 * sin(i * 2.3) * life - 0.1 * life * life, 0.3 * (rnd(i, 8) - 0.5)]), 0.045 * bloom(life) * m.cast, 0.045 * bloom(life) * m.cast, mul(C.ember, 1.7), MAT.wax, 1.4, i + t * 3);
  }
  g.light(add(back(0.6), [0.1, 0.3, 0.25]), 1.7, mul(C.ember, 0.85 * hot));
};

// ---------------------------------------------------------------- the Nameburnt

/** One of Cinder's people: burnt like timber, cracked like it, faceless, and gentle until it is asked to let go. */
const nameburnt: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.5);
  const hot = 0.6 + 0.13 * sin(t * 1.3) + 1.0 * m.up + 0.7 * m.cast + 0.2 * gd;
  const lean = 0.04 + 0.02 * sin(t * 0.8) - 0.1 * m.up + 0.26 * m.hit + 0.06 * gd;
  const br = 0.01 * sin(t * 1.5);
  const at = (y: number): P3 => [lean * (y / 1.4) ** 1.6, y - 0.05 * m.hit * y, 0.01 * sin(t * 0.7) * y];
  const char = (u: number, v: number): RGB => {
    // Burnt timber checks into squares; the ridges of them catch what light there is.
    const chk = abs(sin(u * 22 + sin(v * 9) * 0.8)) < 0.22 || abs(sin(v * 19 + u * 3)) < 0.2;
    return chk ? mul(C.slate, 0.22) : mul(mixc(C.slate, C.dust, 0.3 + 0.3 * sin(u * 13 + v * 5)), 0.6);
  };
  const s: Skin = { c: char, mat: MAT.wood, rim: 1.5 };
  // A long coat that is bark now, stiff, hanging in plates.
  g.tube([at(1.42), at(1.36), at(1.2), at(0.95), at(0.6), at(0.3), at(0.16)], [[0.06, 0.08], [0.14, 0.21], [0.17, 0.225], [0.16, 0.19], [0.19, 0.225], [0.22, 0.27], [0.235, 0.285]], { ...s, seg: 20, fold: 0.1, folds: 7 }, false);
  for (const q of [-1, 1]) {
    const st = 0.1 * q * (0.4 + m.hit);
    g.tube([[st, 0.32, q * 0.1], [st + 0.01, 0.1, q * 0.105], [st + 0.02, 0.03, q * 0.105]], [0.07, 0.065, 0.075], { ...s, seg: 7 });
    g.ball([st + 0.07, 0.045, q * 0.105], [0.12, 0.045, 0.06], { ...s, seg: 6 });
  }
  // The cracks: the fire is still in there, and it brightens before it moves.
  const crack = (q0: number, y0: number, y1: number, wob: number, w: number, k: number): void => {
    g.strip(line(6, (v) => {
      const y = lerp(y0, y1, v);
      const q = q0 + 0.16 * sin(v * 7 + wob) + 0.07 * sin(v * 17 + wob * 3);
      const c = at(y);
      const R = lerp(0.24, 0.18, clamp((y - 0.2) / 0.8)) + 0.028;
      return [c[0] + cos(q) * R * 0.92, y, c[2] + sin(q) * R * 1.13];
    }), [0.003, w * 0.7, w, w * 0.6, w * 1.1, w * 0.6, 0.002], [-sin(q0), 0.1, cos(q0)], { c: mul(mixc(C.ember, C.gold, 0.25), 1.7), mat: MAT.wax, glow: 1.25 * hot * k, rim: 0 });
  };
  crack(1.35, 1.28, 0.5, 0.4, 0.03, 1);
  crack(0.75, 1.15, 0.62, 2.2, 0.026, 1);
  crack(1.0, 0.75, 0.24, 4.1, 0.022, 0.8);
  crack(1.95, 1.05, 0.42, 1.3, 0.024, 0.85);
  crack(0.3, 0.9, 0.35, 5.3, 0.02, 0.7);
  crack(1.6, 0.52, 0.2, 3.3, 0.018, 0.7);
  // Big hands. They burned them holding on.
  const arm = (q: number, hand: P3): void => {
    const o = add(at(1.3), [0, 0.0, q * 0.2]);
    g.ball(o, [0.1, 0.1, 0.09], { ...s, seg: 7 });
    g.arm(o, hand, s, { r: 0.074, palm: 0.001 });
    g.ball(hand, [0.075, 0.07, 0.065], { ...s, seg: 7 });
    for (let i = 0; i < 3; i++) g.ball(add(hand, [0.066, 0.02 - i * 0.026, (i - 1) * 0.024]), 0.014, { c: mul(C.ember, 1.6), mat: MAT.wax, glow: (0.5 + 0.8 * max(m.hit, m.up)) * hot, seg: 4, rim: 0 });
  };
  const c = at(1.0);
  arm(1, [c[0] + 0.16 - 0.32 * m.up + 0.56 * m.hit + 0.14 * m.cast + 0.14 * gd, 0.78 + 0.3 * m.up + 0.42 * m.hit + 0.3 * m.cast + 0.42 * gd, 0.27 - 0.2 * m.hit - 0.22 * gd]);
  arm(-1, [c[0] + 0.12 + 0.12 * m.up - 0.1 * m.hit + 0.14 * m.cast + 0.18 * gd, 0.76 + 0.16 * m.up + 0.3 * m.cast + 0.3 * gd, -0.26 + 0.2 * gd]);
  // The face is ash now: smooth, and turned a little toward whoever is talking.
  const hd = add(at(1.42), [0.05 + 0.03 * m.hit, 0.15 + br, 0]);
  g.tube([at(1.38), add(hd, [-0.02, -0.06, 0])], [0.075, 0.065], { ...s, seg: 8 });
  g.ball(add(hd, [-0.025, 0.012, 0]), [0.1, 0.132, 0.1], { ...s, seg: 11 });
  g.ball(add(hd, [0.028, -0.006, 0.006]), [0.088, 0.118, 0.09], { c: (u, v) => mul(mixc(C.bone, C.dust, 0.25 + 0.25 * sin(u * 9 + v * 7)), 0.92), mat: MAT.skin, seg: 10, rim: 0.6 });
  g.strip(line(4, (v) => add(hd, [0.118 - 0.012 * abs(v - 0.5), 0.09 - 0.17 * v, 0.03 + 0.02 * sin(v * 11)])), [0.002, 0.011, 0.007, 0.012, 0.002], [0, 0, 1], { c: mul(C.ember, 1.5), mat: MAT.wax, glow: 0.9 * hot, rim: 0 });
  for (let i = 0; i < 4; i++) smoke(g, add(at(1.3), [-0.09 + 0.05 * (i % 2), 0.06, (i - 1.5) * 0.13]), t + i * 2, 0.35 + 0.5 * m.cast + 0.12 * m.up, 0.018 + 0.022 * m.cast, mul(C.dust, 0.9), mul(C.slate, 0.6), a.seed + i, a.wind + 0.4 * m.hit);
  sparks(g, a, 9, (i) => add(at(0.4 + rnd(i, 1)), [0.15, 0, (rnd(i, 2) - 0.5) * 0.45]), 0.5, 0.5 + 0.9 * hot * 0.6);
  g.light([c[0] + 0.32, 0.95, 0.4], 1.7, mul(C.ember, 0.75 * hot));
};

// ---------------------------------------------------------------- the Claystack

/** Fired tablets out of the Kiln, one name to each, stacked up and walking. */
const kilngolem: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.42);
  const walk = wind(5, 1.7, a);
  const N = 6;
  const H = 0.285 - 0.018 * gd;
  // The whole stack curves: back as the top one grinds round, then over in one long fall.
  const curve = 0.05 * sin(walk * 0.5) - 0.2 * m.up + 0.62 * m.hit + 0.05 * m.cast;
  const rock = 0.045 * sin(walk) * (1 - gd);
  const clays: RGB[] = [mul(C.plum, 0.85), mixc(C.rose, C.plum, 0.35), mul(mixc(C.plum, C.ember, 0.25), 0.8), mixc(C.rose, C.brass, 0.35), mul(C.plum, 0.95), mixc(C.rose, C.plum, 0.15)];
  const wide = [0.34, 0.37, 0.32, 0.385, 0.34, 0.31];
  let p: P3 = [0, 0.02, 0];
  let tilt = 0;
  for (let i = 0; i < N; i++) {
    tilt = -curve * ((i + 0.6) / N) ** 1.3 + rock * (i ? 0.35 : 1);
    const loose = i === 3 ? m.cast : 0;
    const Y: P3 = [-sin(tilt), cos(tilt), 0.03 * sin(i * 2 + walk * 0.6)];
    const mid = add(p, Y, H / 2);
    const yaw = (1 - gd) * (0.16 * sin(i * 2.7 + 1) + 0.035 * sin(t * 0.9 + i * 1.3)) + (i === N - 1 ? 0.55 * m.up * (1 + 0.12 * sin(t * 19)) : 0);
    const X: P3 = [cos(tilt) * cos(yaw), sin(tilt) * cos(yaw), sin(yaw)];
    const Z: P3 = [-sin(yaw) * cos(tilt), -sin(yaw) * sin(tilt), cos(yaw)];
    const w = wide[i];
    const d = 0.25 + 0.02 * (i % 2);
    const c = clays[i];
    const o = add(mid, [0.42 * loose, 0.05 * loose, 0.22 * loose]);
    const skin: Skin = { c: (u, v) => mul(c, 0.62 + 0.3 * v + 0.1 * u), mat: MAT.stone, rim: 0.8 };
    const at = (f: number, y: number, s: number): P3 => [o[0] + X[0] * f + Y[0] * y + Z[0] * s, o[1] + X[1] * f + Y[1] * y + Z[1] * s, o[2] + X[2] * f + Y[2] * y + Z[2] * s];
    g.box(o, [w, H / 2 - 0.014, d], skin, X, Y);
    // Chipped corners, and a rim where a thumb went along the edge before it was fired.
    g.tube([at(-w, H * 0.4, d), at(0, H * 0.43, d + 0.008), at(w, H * 0.4, d), at(w + 0.008, H * 0.41, 0), at(w, H * 0.4, -d)], [0.02], { c: mul(c, 1.05), mat: MAT.stone, seg: 5 }, false);
    // The name pressed into it.
    for (const face of [0, 1]) sheet(g, (u, v) => (face ? at(w + 0.012, lerp(H * 0.3, -H * 0.34, v), lerp(d * 0.82, -d * 0.82, u)) : at(lerp(-w * 0.84, w * 0.84, u), lerp(H * 0.3, -H * 0.34, v), d + 0.012)), face ? 7 : 12, 2, { c: (u, v) => (rnd(Math.floor(u * (face ? 7.9 : 12.9)) + i * 13, i + face) > 0.2 ? mixc(mul(c, 1.3), C.bone, 0.5) : mul(c, 0.5)), mat: MAT.script, rim: 0.3, glow: 0.06, g: 1.7 });
    // It was never let go cold: the seams still show red.
    const seam = 0.35 + 0.1 * sin(t * 1.7 + i) + 0.7 * m.up + 0.5 * m.cast + 0.4 * m.hit;
    if (i) g.strip([at(-w * 0.9, -H / 2, d * 0.99), at(0, -H / 2 + 0.004, d), at(w * 0.95, -H / 2, d * 0.99)], [0.018, 0.03, 0.02], Y, { c: mul(C.ember, 1.5), mat: MAT.wax, glow: seam, rim: 0 });
    if (i === N - 1) {
      // Two thumb-holes in the top one. It looks out of them.
      for (const s of [-1, 1]) {
        g.ball(at(w + 0.006, 0.03, s * 0.11), [0.02, 0.038, 0.034], { c: mul(C.ember, 1.6), mat: MAT.wax, glow: 1.1 + 0.6 * m.up, seg: 6, rim: 0 });
        g.ball(at(w * 0.35 + s * 0.2, 0.03, d + 0.006), [0.034, 0.038, 0.016], { c: mul(C.ember, 1.6), mat: MAT.wax, glow: 1.1 + 0.6 * m.up, seg: 6, rim: 0 });
      }
    }
    if (loose > 0.04) for (let q = 0; q < 8; q++) {
      const life = frac(t * 0.8 + rnd(q, 31));
      fleck(g, at(w * (rnd(q, 32) * 2 - 1) + 0.5 * life, -0.1 - 0.5 * life * life, d + 0.2 * life), 0.07 * bloom(life) * loose, 0.06 * bloom(life) * loose, mul(c, 1.1), MAT.stone, 0.1, q + t * 3);
    }
    p = add(p, Y, H);
  }
  // Dust ground off between them.
  const gr = max(m.up, 0.35 * abs(sin(walk)));
  for (let i = 0; i < 6; i++) {
    const life = frac(t * 0.7 + rnd(i, 33));
    fleck(g, [p[0] + (rnd(i, 34) - 0.5) * 0.7, p[1] - H * (0.9 + 2.2 * life * life), 0.3 + 0.05 * i * 0.3], 0.03 * gr * bloom(life), 0.03 * gr * bloom(life), mul(C.rose, 0.9), MAT.earth, 0.1, i);
  }
};

// ---------------------------------------------------------------- the Smokewife

/** Made of the Kiln's smoke, with the last word of every name it burned; the fire is behind her, and she breathes it. */
const smokewife: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.45);
  const bob = 0.03 * sin(t * 1.1);
  const breathe = 0.5 + 0.5 * sin(t * 1.1);
  const swell = 1 + 0.05 * breathe + 0.2 * m.up - 0.1 * m.hit;
  const lean = 0.03 - 0.12 * m.up + 0.24 * m.hit + 0.1 * m.cast;
  const at = (y: number): P3 => [lean * (y / 1.5) ** 1.5 - a.wind * 0.1 * max(0, 1 - y) ** 2, y + bob, 0.02 * sin(t * 0.8 + y * 2)];
  // Behind her, the fire: down it goes when she breathes in.
  const fire = clamp(0.75 + 0.15 * sin(t * 5) * sin(t * 3.1) - 0.62 * m.up + 0.5 * m.hit + 0.35 * m.cast);
  const haze = (u: number, v: number): RGB => mul(mixc(mixc(C.dust, C.lilac, 0.35 + 0.2 * sin(u * 12 + v * 7 - t)), mixc(C.slate, C.ember, 0.45 * fire), ramp(0.35, 1, v)), lerp(0.95, 0.62, v));
  const waves = (v: number): number => 1 + 0.1 * sin(v * 11 - t * 2.4) * v;
  g.tube(line(11, (v) => {
    const y = lerp(1.5, 0.1, v);
    const c = at(y);
    return [c[0] + 0.05 * sin(t * 1.7 - v * 6) * v, c[1], c[2] + 0.05 * cos(t * 1.4 - v * 5) * v];
  }), line(11, (v) => {
    const w = v < 0.07 ? lerp(0.05, 0.125, v / 0.07) : v < 0.32 ? lerp(0.13, 0.1, smooth(v / 0.32)) : lerp(0.1, 0.27, smooth((v - 0.32) / 0.68));
    return [w * waves(v) * swell, w * 1.25 * waves(v + 0.3) * swell, 0];
  }).map((q) => [q[0], q[1]] as [number, number]), { c: haze, mat: MAT.hair, seg: 18, fold: 0.22, folds: 6, rim: 1.4, glow: 0.05 }, false);
  // Under the hem there is no one: it comes apart in long curls.
  for (let i = 0; i < 5; i++) {
    const q = (i / 5) * TAU + 0.3 * sin(t * 0.5);
    const o = at(0.24);
    g.tube(line(7, (v) => [o[0] + cos(q) * (0.2 + 0.18 * v) + 0.08 * sin(t * 1.6 + i * 2 - v * 5) * v - (a.wind * 0.25 + 0.5 * m.hit) * v * v, max(0.0, o[1] - 0.05 - 0.26 * v + 0.05 * sin(v * 6 + t * 2 + i) * v), sin(q) * (0.24 + 0.16 * v)]), [0.085, 0.09, 0.075, 0.06, 0.05, 0.035, 0.02, 0.002], { c: (_u, v) => mul(mixc(mixc(C.dust, C.ember, 0.3 * fire), C.slate, v), 0.85 - 0.4 * v), mat: MAT.hair, seg: 6, rim: 1.2 }, false);
  }
  // Coals low in her skirts.
  for (let i = 0; i < 13; i++) {
    const q = 0.1 + i * 0.22;
    const c = at(0.3 + 0.36 * rnd(i, 1));
    g.ball([c[0] + cos(q) * 0.24 * swell, c[1], c[2] + sin(q) * 0.31 * swell], 0.008 + 0.012 * rnd(i, 2), { c: mul(mixc(C.ember, C.gold, rnd(i, 3) * 0.5), 1.6), mat: MAT.wax, glow: 0.35 + 1.3 * fire, seg: 5, rim: 0 });
  }
  g.light(add(at(0.5), [-0.25, 0, 0.35]), 2.0, mul(C.ember, 1.5 * fire));
  // Arms, long, and hands that thin away at the fingers.
  const arm = (s: number, hand: P3): void => {
    const sh = add(at(1.42), [0, 0.02, s * 0.14 * swell]);
    const el = add(mix3(sh, hand, 0.5), [-0.06, -0.08, s * 0.07]);
    g.tube([sh, mix3(sh, el, 0.6), el, mix3(el, hand, 0.6), hand], [0.07, 0.06, 0.055, 0.07, 0.045], { c: haze, mat: MAT.hair, seg: 8, rim: 1.4 });
    for (let i = 0; i < 4; i++) g.tube([hand, add(hand, [0.07, 0.015 - i * 0.012, (i - 1.5) * 0.025]), add(hand, [0.14 + 0.02 * sin(t * 2 + i), 0.03 - i * 0.03 + 0.02 * sin(t * 1.7 + i * 2), (i - 1.5) * 0.045])], [0.02, 0.014, 0.001], { c: mul(C.dust, 0.95), mat: MAT.hair, seg: 4 });
  };
  const c1 = at(1.1);
  arm(1, [c1[0] + 0.24 - 0.16 * m.up + 0.32 * m.hit + 0.2 * m.cast + 0.02 * gd, c1[1] - 0.05 + 0.2 * m.up + 0.24 * m.hit + 0.2 * m.cast + 0.16 * gd, 0.24 + 0.05 * sin(t) - 0.2 * gd]);
  arm(-1, [c1[0] + 0.2 - 0.16 * m.up + 0.18 * m.hit + 0.24 * m.cast + 0.05 * gd, c1[1] - 0.1 + 0.24 * m.up + 0.1 * m.hit + 0.26 * m.cast + 0.1 * gd, -0.24 + 0.2 * gd]);
  // The face is clear enough; everything else about her was never settled.
  const hd = add(at(1.62), [0.03 + 0.03 * m.hit - 0.03 * m.up, 0.03 * m.up, 0.01]);
  g.tube([at(1.48), add(hd, [0, -0.09, 0])], [0.05, 0.045], { c: mul(C.dust, 0.9), mat: MAT.hair, seg: 7 });
  g.ball(hd, [0.082, 0.115, 0.082], { c: (_u, v) => mul(mixc(C.bone, C.lilac, 0.25 + 0.3 * v), 0.98), mat: MAT.skin, seg: 11, rim: 0.8, glow: 0.06 });
  for (const s of [-1, 1]) g.strip([add(hd, [0.066, 0.02, s * 0.052]), add(hd, [0.08, 0.011, s * 0.033]), add(hd, [0.083, 0.02, s * 0.015])], 0.008, [0, 1, 0], { c: mul(C.plum, 0.35), mat: MAT.hair, rim: 0 });
  const open = 0.2 + 0.9 * max(m.hit, m.cast) + 0.6 * m.up;
  g.ball(add(hd, [0.077, -0.055, 0]), [0.012, 0.01 + 0.018 * open, 0.018], { c: mixc(mul(C.plum, 0.25), mul(C.ember, 1.6), clamp(max(m.hit, m.cast))), mat: MAT.wax, glow: 0.9 * max(m.hit, m.cast), seg: 6, rim: 0 });
  // Her hair goes up, as smoke does.
  g.ball(add(hd, [-0.03, 0.035, 0]), [0.088, 0.1, 0.09], { c: mul(C.slate, 1.0), mat: MAT.hair, seg: 9, rim: 1.4 });
  for (let i = 0; i < 7; i++) {
    const q = (i / 7) * TAU + 0.5;
    const L = 0.2 + 0.24 * rnd(i, 7);
    const out = 0.35 + 0.5 * rnd(i, 8);
    g.tube(line(6, (v) => [hd[0] - 0.05 + cos(q) * 0.05 - (0.12 * out + a.wind * 0.3 + 0.35 * m.hit) * v * v + 0.05 * sin(t * 1.9 + i * 1.7 - v * 6) * v, hd[1] + 0.06 + L * v, hd[2] + sin(q) * (0.06 + 0.17 * out * v) + 0.045 * cos(t * 1.6 + i * 2 - v * 5) * v]), [0.03, 0.034, 0.026, 0.024, 0.016, 0.009, 0.001], { c: (_u, v) => mul(mixc(C.dust, C.lilac, 0.3 * v), 1 - 0.35 * v), mat: MAT.hair, seg: 5, rim: 1.2 }, false);
  }
  // Loose ropes of her, that have not decided whether to be her.
  for (let i = 0; i < 2; i++) smoke(g, add(at(0.45 + 0.35 * i), [-0.16 + 0.1 * i, 0, (i % 2 ? 1 : -1) * 0.2]), t + i * 3, 0.6, 0.022, mul(C.dust, 0.9), mul(C.lilac, 0.6), a.seed + i * 2, a.wind + 0.4 * m.hit);
  // The last words. They leave her mouth lit, and go out.
  const say = max(m.hit, 0.22);
  for (let i = 0; i < 9; i++) {
    const life = frac(t * (0.3 + 0.7 * clamp(m.hit)) + i / 9);
    const z = bloom(life) * say;
    fleck(g, add(hd, [0.12 + 0.85 * life * (0.35 + clamp(m.hit)), -0.05 + 0.12 * life + 0.05 * sin(life * 8 + i), 0.12 * sin(i * 2.2) * life]), 0.065 * z, 0.08 * z, mul(mixc(C.gold, C.ember, life), 1.4), MAT.script, 1.3, 0.3 * sin(i + t));
  }
  if (m.cast > 0.04) for (let i = 0; i < 4; i++) g.tube(line(7, (v) => add(hd, [0.1 + 0.9 * v * m.build, -0.06 - 0.12 * v + 0.12 * sin(v * 6 - t * 3 + i * 1.6) * v, (0.1 * (i - 1.5) + 0.05 * sin(t * 2 + i - v * 5)) * v * 1.6])), [0.012, 0.03 * m.cast, 0.055 * m.cast, 0.075 * m.cast, 0.085 * m.cast, 0.08 * m.cast, 0.05 * m.cast, 0.001], { c: (_u, v) => mul(mixc(C.ember, C.dust, clamp(v * 2.4)), 0.8), mat: MAT.hair, seg: 7, rim: 1.2 }, false);
  if (gd > 0.05) for (let i = 0; i < 2; i++) hoop(g, (q) => add(at(1.05 + 0.25 * i), [cos(q + t) * 0.34, 0.03 * sin(q * 3 + t * 2), sin(q + t) * 0.36]), 16, 0.045 * gd, { c: mul(C.dust, 0.8), mat: MAT.hair, seg: 6 });
};

// ---------------------------------------------------------------- the Ember-crow

/** A black bird with coals for eyes, and somebody's wick in its feet. */
const embercrow: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.72 - 0.3 * m.hit);
  const beat = wind(5, 6.2 + 3 * m.up - 2.5 * m.hit, a);
  const O: P3 = [-0.05 + 0.22 * m.hit - 0.1 * m.up, 0.55 + 0.04 * sin(beat + 1.8) + 0.1 * m.up - 0.13 * m.hit, 0];
  const T = tipped(O, 0.12 + 0.4 * m.up - 0.62 * m.hit + 0.3 * m.cast + 0.25 * gd);
  const coal = (u: number, v: number): RGB => mul(mixc(C.slate, C.dust, 0.5 + 0.35 * sin(u * 21 + v * 13)), 1.55);
  const sk: Skin = { c: coal, mat: MAT.hair, rim: 2.4, glow: 0.12 };
  g.tube([T(-0.27, -0.02), T(-0.15, -0.01), T(0.0, 0), T(0.13, 0.03), T(0.2, 0.06)], [[0.035, 0.05], [0.1, 0.095], [0.13, 0.115], [0.105, 0.095], [0.07, 0.07]], { ...sk, seg: 11 });
  // The tail, a hand of cards.
  for (let i = 0; i < 5; i++) {
    const q = (i - 2) * (0.16 + 0.12 * m.up + 0.1 * m.hit);
    g.strip([T(-0.2, 0, 0.02 * (i - 2)), T(-0.33, -0.01, q * 0.4), T(-0.47, -0.02 - 0.05 * m.up, q * 0.62), T(-0.52, -0.03 - 0.05 * m.up, q * 0.7)], [0.05, 0.075, 0.075, 0.02], [0.2, 0.25, 1], { c: (_u, v) => mul(mixc(C.slate, C.bone, v > 0.6 ? 0.7 : 0.2), 1.4), mat: MAT.hair, glow: 0.16 });
  }
  // Wings: long fingers of feather, each a little late.
  for (const s of [-1, 1]) {
    const fl = sin(beat) * 0.75 * (1 - 0.75 * m.hit) * (1 - gd) + 0.2 + 0.35 * m.up - 0.75 * gd;
    const fl2 = sin(beat - 0.9) * 0.85 * (1 - 0.6 * m.hit) * (1 - gd) + 0.1 + 0.4 * m.up - 0.9 * gd;
    const fold = 1 - 0.4 * m.hit - 0.42 * gd;
    const sh = T(0.09, 0.06, s * 0.075);
    const el = add(sh, [0.05 + 0.08 * gd, sin(fl) * 0.26, s * cos(fl) * 0.26 * fold]);
    const wr = add(el, [-0.03 - 0.12 * m.hit + 0.14 * gd, sin(fl2) * 0.27, s * cos(fl2) * 0.29 * fold]);
    g.tube([sh, el, wr], [0.045, 0.034, 0.018], { ...sk, seg: 6 });
    // Coverts over the bone, then the primaries.
    sheet(g, (u, v) => add(bez(sh, mix3(sh, el, 0.8), mix3(el, wr, 0.2), wr, u), [-0.15 * v, 0.02 - 0.03 * v, 0]), 6, 2, { c: (u, v) => mul(mixc(C.slate, C.dust, 0.4 + 0.3 * sin(u * 30) + 0.25 * v), 1.5), mat: MAT.hair, rim: 2.2, glow: 0.12 });
    for (let i = 0; i < 9; i++) {
      const v = i / 8;
      const o = v < 0.5 ? mix3(sh, el, v * 2) : mix3(el, wr, (v - 0.5) * 2);
      const L = lerp(0.2, 0.3, v);
      const out = max(0, v - 0.45) * 1.5;
      const lag = sin(beat - 1.7 - v) * 0.09 * (1 - gd);
      const tip: P3 = add(o, [-L * (1 - 0.55 * out), lag + 0.02 - 0.05 * v + sin(fl2) * 0.17 * out, s * L * out * fold * cos(fl2)]);
      g.strip([o, mix3(o, tip, 0.55), mix3(o, tip, 0.88), tip], [0.045, 0.06, 0.05, 0.012], [0.25, 0.1, s], { c: (_u, k) => (k > 0.6 ? mixc(C.ember, C.bone, 0.55) : mul(mixc(C.slate, C.dust, 0.4), 1.4)), mat: MAT.hair, glow: 0.2 });
    }
  }
  // Its head is on one side: it has seen something it wants.
  const cock = 0.55 * m.up + 0.18 * sin(t * 1.4) * (1 - m.hit);
  const hd = T(0.29 + 0.07 * m.hit, 0.115 - 0.04 * gd, 0.05 * cock);
  g.tube([T(0.15, 0.04), hd], [0.075, 0.062], { ...sk, seg: 8 });
  g.ball(hd, [0.082, 0.074, 0.068], { ...sk, seg: 9 });
  const H = tipped(hd, 0.02 - 0.45 * m.hit + 0.25 * m.cast + 0.12 * m.up);
  const gape = 0.012 + 0.05 * m.cast + 0.03 * m.hit;
  g.tube([H(0.06, 0.008), H(0.13, 0.008 + gape * 0.4), H(0.2, -0.012 + gape * 0.3)], [[0.034, 0.03], [0.024, 0.02], [0.002, 0.002]], { c: mixc(C.brass, C.bone, 0.25), mat: MAT.stone, seg: 6 });
  g.tube([H(0.06, -0.022), H(0.11, -0.026 - gape), H(0.16, -0.034 - gape * 1.4)], [[0.018, 0.024], [0.013, 0.015], [0.002, 0.002]], { c: mul(C.brass, 0.75), mat: MAT.stone, seg: 5 });
  for (const s of [-1, 1]) g.ball(H(0.035, 0.022 + s * 0.012 * cock * 2, s * 0.058), [0.02, 0.02, 0.014], { c: mul(mixc(C.ember, C.gold, 0.3), 1.9), mat: MAT.wax, glow: 1.7 + 0.6 * m.up, seg: 6, rim: 0 });
  // Feet, and what is in them. When it steals a light, the light is bigger.
  const lit = 0.6 + 0.9 * m.cast;
  const hold = T(0.02 + 0.13 * m.hit, -0.2 + 0.03 * gd, 0);
  for (const s of [-1, 1]) {
    g.tube([T(-0.01, -0.09, s * 0.04), T(-0.03 + 0.05 * m.hit, -0.15, s * 0.045), add(hold, [0, 0.01, s * 0.022])], [0.02, 0.011, 0.009], { c: mul(C.brass, 0.65), mat: MAT.stone, seg: 5 });
    for (let i = 0; i < 3; i++) g.tube([add(hold, [0, 0.01, s * 0.022]), add(hold, [0.03 * cos(i * 2.1), -0.022, s * 0.03 + 0.02 * sin(i * 2.1)])], [0.008, 0.002], { c: mul(C.brass, 0.6), mat: MAT.stone, seg: 4 });
  }
  g.tube([add(hold, [-0.07, -0.02, 0]), add(hold, [0.0, -0.022, 0]), add(hold, [0.075, -0.012, 0])], [0.009], { c: mul(C.bone, 0.8), mat: MAT.cloth, seg: 5 });
  g.flame(add(hold, [0.075, -0.01, 0]), 0.09 + 0.1 * m.cast, t, a.seed, 1.6, lit);
  if (m.cast > 0.05) sparks(g, a, 8, (i) => add(H(0.25, -0.02), [0.4 * rnd(i, 1), -0.1, (rnd(i, 2) - 0.5) * 0.3]), 0.15, 1.3 * m.cast, C.gold);
};

// ---------------------------------------------------------------- the Brined

/** An elder of Saltmere, out of the tank and very sorry about it, asking whether you would mind putting them back. */
const brined: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.48);
  // Everything it does begins with a bow.
  const bow = 0.12 + 0.02 * sin(t * 0.7) + 0.3 * m.up + 0.12 * m.hit + 0.03 * m.cast - 0.02 * gd;
  const at = (y: number): P3 => [bow * (max(0, y - 0.3) / 1.1) ** 1.8 * 1.1 + 0.05 * m.hit, y - 0.24 * bow * max(0, y - 0.6), 0.015 * sin(t * 0.6)];
  const wet = (u: number, v: number): RGB => mul(mixc(mixc(C.sage, C.teal, 0.5 + 0.4 * sin(u * 17 + v * 3)), C.frost, 0.3 * max(0, sin(u * 38 + sin(v * 6)))), lerp(0.95, 0.6, v));
  const sk = (_u: number, v: number): RGB => mul(mixc(C.bone, C.sage, 0.35 + 0.15 * v), 0.92);
  // A burial shirt, soaked, sticking where it touches.
  g.tube([at(1.36), at(1.31), at(1.18), at(0.95), at(0.65), at(0.38), at(0.2)], [[0.05, 0.07], [0.1, 0.17], [0.125, 0.19], [0.125, 0.165], [0.15, 0.19], [0.18, 0.225], [0.195, 0.245]], { c: wet, mat: MAT.cloth, seg: 20, fold: 0.17, folds: 10, rim: 1.5 }, false);
  for (const s of [-1, 1]) {
    const x = 0.05 * s * (1 + 2 * m.hit) + 0.03 * sin(t * 0.8) * s;
    g.tube([[x, 0.34, s * 0.085], [x, 0.1, s * 0.09], [x + 0.01, 0.03, s * 0.09]], [0.045, 0.036, 0.04], { c: sk, mat: MAT.skin, seg: 6 });
    g.ball([x + 0.06, 0.03, s * 0.09], [0.095, 0.03, 0.042], { c: sk, mat: MAT.skin, seg: 5 });
  }
  // Salt has come up the hem while it dried.
  g.tube(line(18, (v) => {
    const q = v * TAU;
    return add(at(0.22), [cos(q) * 0.2, 0.015 * sin(v * 40), sin(q) * 0.25]);
  }), [0.022], { c: C.paper, mat: MAT.earth, seg: 5 }, false);
  // Arms, thin, and the hands held out.
  const hand = (s: number): P3 => {
    const c = at(1.1);
    return [
      c[0] + 0.2 + 0.16 * m.up * (s > 0 ? 1 : 0.2) + 0.42 * m.hit + 0.24 * m.cast + 0.08 * gd,
      0.86 - 0.12 * m.up + 0.22 * m.hit + 0.16 * m.cast + 0.36 * gd + 0.01 * sin(t * 1.2 + s),
      s * (0.05 + 0.06 * m.up + 0.05 * m.hit + 0.13 * m.cast + 0.1 * gd) + 0.02,
    ];
  };
  for (const s of [-1, 1]) {
    const h = hand(s);
    const sh = add(at(1.28), [0, -0.01, s * 0.165]);
    g.arm(sh, h, { c: wet, mat: MAT.cloth, rim: 1.4 }, { r: 0.05, cuff: 0.035, palm: 0.034, skin: mul(mixc(C.bone, C.sage, 0.4), 0.92) });
    for (let i = 0; i < 4; i++) {
      const up = 0.7 * gd - 0.35 * m.hit + 0.25 * m.cast;
      g.tube([add(h, [0.015, 0.01, (i - 1.5) * 0.017]), add(h, [0.05, 0.025 * up + 0.004, (i - 1.5) * 0.022]), add(h, [0.07 - 0.03 * gd, 0.09 * up - 0.02 * (1 - gd), (i - 1.5) * 0.024])], [0.011, 0.01, 0.006], { c: sk, mat: MAT.skin, seg: 4 });
    }
    // Brine off the cuffs.
    for (let i = 0; i < 4; i++) {
      const life = frac(t * 0.9 + rnd(i, s + 41));
      g.ball(add(h, [-0.05 - 0.02 * i, -0.05 - 0.7 * life * life, 0]), [0.008, 0.02 * bloom(life) + 0.001, 0.008], { c: mul(C.frost, 1.1), mat: MAT.glass, glow: 0.35, seg: 4 });
    }
  }
  // The tank label is still tied round its wrist.
  const w = hand(1);
  const sw = pendulum(0, g, w, a, 0.1);
  g.rod([add(w, [-0.04, -0.02, 0.02]), add(w, [-0.04 + sin(sw) * 0.07, -0.1, 0.03])], 0.004, { c: C.brass, mat: MAT.cloth });
  g.box(add(w, [-0.04 + sin(sw) * 0.11, -0.14, 0.035]), [0.028, 0.042, 0.004], { c: C.gold, mat: MAT.metal, glow: 0.12 });
  // The head: bald, bowed, smoothed by the brine, and a long wet beard.
  const nod = bow * 1.1;
  const hd = add(at(1.4), [0.07 + 0.1 * nod, 0.13 - 0.12 * nod, 0]);
  g.tube([at(1.33), add(hd, [-0.03, -0.07, 0])], [0.05, 0.045], { c: sk, mat: MAT.skin, seg: 7 });
  const T = tipped(hd, -0.5 * nod + 0.2 * m.cast);
  g.ball(hd, [0.093, 0.122, 0.088], { c: sk, mat: MAT.skin, seg: 11, rim: 1.2 });
  g.ball(T(0.088, -0.015), [0.022, 0.026, 0.016], { c: sk, mat: MAT.skin, seg: 5 });
  for (const s of [-1, 1]) {
    g.ball(T(0.074, 0.02, s * 0.038), [0.014, 0.007, 0.018], { c: mul(C.teal, 0.3), mat: MAT.skin, seg: 5, rim: 0 });
    g.strip([T(0.078, 0.05, s * 0.02), T(0.074, 0.056, s * 0.04), T(0.06, 0.046, s * 0.06)], 0.012, [0, 1, 0], { c: C.paper, mat: MAT.hair });
    for (let i = 0; i < 2; i++) weed(g, a, T(-0.03 - 0.03 * i, 0.0, s * 0.088), 0.24 + 0.05 * i, i + s + 5, mul(C.bone, 0.85));
  }
  const say = 0.5 + 0.5 * sin(t * 5.3) * sin(t * 2.1);
  g.ball(T(0.082, -0.055), [0.012, 0.006 + 0.012 * max(m.cast, m.up) * say, 0.022], { c: mul(C.rose, 0.3), mat: MAT.wax, seg: 5, rim: 0 });
  for (let i = 0; i < 6; i++) {
    const s = (i - 2.5) / 2.5;
    const o = T(0.072 - 0.03 * abs(s), -0.075, s * 0.05);
    g.strip(line(5, (v) => [o[0] + 0.02 * v - (a.wind * 0.06) * v * v + 0.015 * sin(t * 1.4 + i - v * 3) * v, o[1] - (0.27 - 0.08 * abs(s)) * v, o[2] * (1 - 0.45 * v)]), [0.03, 0.034, 0.03, 0.024, 0.014, 0.002], [0, 0, 1], { c: (_u, v) => mul(mixc(C.paper, C.sage, 0.6 * v), 0.95), mat: MAT.hair, rim: 0.6 });
  }
  // Asking to be put back, it gives back what it is full of.
  if (m.cast > 0.04) {
    for (const s of [-1, 1]) {
      const h = hand(s);
      g.tube(line(5, (v) => add(h, [0.04 + 0.1 * v, -h[1] * v * v * 0.96, 0.02 * sin(v * 8 - t * 9)])), [0.02 * m.cast + 0.001, 0.024 * m.cast + 0.001, 0.02 * m.cast + 0.001, 0.018 * m.cast + 0.001, 0.02 * m.cast + 0.001, 0.03 * m.cast + 0.001], { c: mul(mixc(C.frost, C.sage, 0.4), 0.95), mat: MAT.water, seg: 6, glow: 0.25 }, false);
    }
    rings(g, [hand(1)[0] + 0.12, 0.03, 0.05], 0.08, 0.6, t * 0.8, m.cast * 0.8, C.frost, 2, 0.7);
  } else rings(g, [0.05, 0.02, 0.05], 0.12, 0.4, t * 0.35, 0.3, C.teal, 1, 0.7);
};

// ---------------------------------------------------------------- the Pan-stander

/** Somebody stood on the pans watching the salt come, and it came. The rake is still in their hand. */
const saltwight: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  // It moves as something does that has set: not at all, and then all at once.
  const creak = keep(5, Math.floor(t * 0.7 + a.seed) % 2 ? 1 : 0, 14, 0.9);
  g.turn(0.46 - 0.25 * m.up + 0.3 * m.hit);
  const lean = 0.03 + 0.025 * creak - 0.12 * m.up + 0.22 * m.hit + 0.04 * m.cast;
  const at = (y: number): P3 => [lean * (y / 1.4) ** 1.3, y, 0];
  const salt = (u: number, v: number): RGB => mul(mixc(C.paper, mixc(C.frost, C.dust, 0.5), 0.35 + 0.35 * sin(u * 25 + v * 11) * sin(v * 23 + u * 7)), 0.85);
  const s: Skin = { c: salt, mat: MAT.earth, rim: 1.1 };
  // Seven-sided, all of it: salt has no use for a curve.
  g.tube([at(1.38), at(1.3), at(1.16), at(0.9), at(0.55), at(0.2), [0.03, 0.0, 0]], [[0.06, 0.08], [0.16, 0.235], [0.19, 0.25], [0.165, 0.2], [0.2, 0.235], [0.25, 0.29], [0.33, 0.39]], { ...s, seg: 9, fold: 0.06, folds: 4 }, false);
  // It stands in its own drift.
  g.tube([[0.02, 0.13, 0.02], [0.02, 0.07, 0.02], [0.02, 0, 0.02]], [0.2, 0.36, 0.5], { ...s, seg: 11, fold: 0.1, folds: 4 }, false);
  // Crystals, cubes of it, where it has had longest to grow.
  for (let i = 0; i < 17; i++) {
    const q = 0.1 + rnd(i, 1) * 2.7;
    const y = i < 6 ? 1.3 + 0.07 * rnd(i, 2) : 0.12 + 1.05 * rnd(i, 2);
    const R = i < 6 ? 0.13 + 0.1 * rnd(i, 6) : lerp(0.27, 0.19, clamp(y / 1.1));
    const c = at(y);
    const z = 0.022 + 0.028 * rnd(i, 3);
    const q2 = rnd(i, 4) * 3;
    g.box([c[0] + cos(q) * R, y, c[2] + sin(q) * R * 1.15], [z, z * (0.8 + 0.6 * rnd(i, 5)), z], { c: mul(mixc(C.paper, C.frost, rnd(i, 7)), 0.95), mat: MAT.glass, glow: 0.07, rim: 0.6 }, [cos(q2), 0.3 * sin(q2 * 3), sin(q2)], [-0.3 * sin(q2 * 3), 1, 0.2]);
  }
  // One arm has gone into its side. The other has the rake.
  g.tube([at(1.24), add(at(1.05), [0.03, 0, -0.27]), add(at(0.78), [0.12, 0, -0.2])], [0.09, 0.085, 0.07], { ...s, seg: 6 });
  const grip: P3 = [0.38 - 0.38 * m.up + 0.32 * m.hit + 0.02 * m.cast - 0.02 * gd, 0.98 + 0.34 * m.up + 0.02 * m.hit + 0.08 * gd, 0.26 - 0.1 * m.hit - 0.12 * gd];
  const sh = add(at(1.24), [0.01, 0, 0.23]);
  const el = add(mix3(sh, grip, 0.55), [-0.08, -0.1, 0.05]);
  g.tube([sh, el, grip], [0.1, 0.09, 0.075], { ...s, seg: 7 });
  g.ball(grip, [0.075, 0.07, 0.07], { ...s, seg: 5 });
  const lean2 = 0.1 - 0.97 * m.up + 1.25 * m.hit + 0.4 * gd;
  const R = tipped(grip, -lean2);
  const top = R(0, 0.72);
  const bot = R(0, min(-0.35, -0.93 + 0.55 * max(m.up, m.hit)));
  g.rod([bot, grip, top], 0.021, { c: (_u, v) => mixc(mul(C.brass, 0.6), C.paper, 0.35 + 0.35 * sin(v * 23)), mat: MAT.wood });
  g.box(R(0.05, 0.74), [0.18, 0.026, 0.03], { c: mul(mixc(C.brass, C.paper, 0.4), 0.85), mat: MAT.wood }, [cos(lean2), -sin(lean2), 0.25], [sin(lean2), cos(lean2), 0]);
  for (let i = 0; i < 5; i++) g.tube([R(-0.09 + i * 0.07, 0.73, -0.04 + i * 0.02), R(-0.08 + i * 0.07, 0.63 - 0.03 * rnd(i, 8), -0.04 + i * 0.02)], [0.014, 0.012], { c: C.paper, mat: MAT.earth, seg: 4 });
  // A wide hat, and a drift on it; under the brim a face the salt has nearly finished with.
  const hd = add(at(1.42), [0.045 - 0.03 * m.up, 0.12, 0]);
  g.ball(hd, [0.105, 0.135, 0.1], { ...s, seg: 7 });
  for (const q of [-1, 1]) g.ball(add(hd, [0.088, 0.01, q * 0.04]), [0.02, 0.02, 0.022], { c: mul(C.slate, 0.35), mat: MAT.stone, seg: 5, rim: 0 });
  g.box(add(hd, [0.1, -0.03, 0]), [0.018, 0.032, 0.016], { ...s });
  g.strip([add(hd, [0.094, -0.068, -0.03]), add(hd, [0.1, -0.072, 0]), add(hd, [0.094, -0.068, 0.03])], 0.012, [0, 1, 0], { c: mul(C.slate, 0.4), mat: MAT.stone, rim: 0 });
  g.tube([add(hd, [-0.01, 0.22, 0]), add(hd, [-0.01, 0.17, 0]), add(hd, [0, 0.1, 0]), add(hd, [0.01, 0.065, 0])], [0.04, 0.1, 0.135, 0.255], { c: (u, v) => (v < 0.85 ? salt(u, v) : mul(C.bone, 0.75)), mat: MAT.earth, seg: 9, rim: 1.1 });
  // Salt sifting off the shoulders and the brim.
  const sift = 0.35 + 1.1 * m.up + 0.9 * m.hit + 0.3 * creak;
  for (let i = 0; i < 16; i++) {
    const life = frac(t * (0.55 + 0.3 * rnd(i, 9)) + rnd(i, 10));
    const c = at(1.35);
    const z = bloom(life) * min(1.2, sift);
    fleck(g, [c[0] + (rnd(i, 11) - 0.4) * 0.45 - a.wind * 0.3 * life, 1.36 - 1.25 * life * life, (rnd(i, 12) - 0.35) * 0.6], 0.022 * z, 0.026 * z, C.paper, MAT.wax, 0.45, i);
  }
  // The wound, and the salt for it.
  if (m.cast > 0.04) {
    const o = add(at(0.98), [0.2, 0.05, -0.12]);
    for (let i = 0; i < 18; i++) {
      const life = frac(t * 0.9 + rnd(i, 13));
      const q = (rnd(i, 14) - 0.5) * 0.9;
      const z = bloom(life) * m.cast;
      fleck(g, add(o, [1.0 * life, 0.42 * life - 0.75 * life * life + q * 0.3 * life, 0.35 * q * life]), 0.04 * z, 0.04 * z, mixc(C.paper, C.frost, rnd(i, 15)), MAT.glass, 0.9, i + t * 4);
    }
    g.tube([add(at(1.2), [0.0, 0, -0.2]), add(at(1.05), [0.14, 0, -0.24]), o], [0.09, 0.08, 0.06 * m.cast + 0.01], { ...s, seg: 6 });
  }
};

// ---------------------------------------------------------------- the Tank-lamprey

/** Kept with the elders so that somebody should be awake. A hoop of its tank has come with it. */
const brineeel: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.36);
  const swim = wind(5, 2.2 + 1.5 * m.up, a);
  const coil = clamp(0.12 + 0.88 * max(m.up, 0.9 * gd)) * (1 - 0.8 * clamp(m.hit));
  const reach = 0.62 * m.hit;
  // At ease it goes along in one great arch; to strike it draws up on itself first.
  const P0 = (v: number): P3 => {
    const arch: P3 = [lerp(-1.1, 0.78, v), 0.13 + 0.62 * sin(Math.PI * clamp(v * 1.05)) ** 1.3 + 0.24 * ramp(0.8, 1, v) + 0.035 * sin(v * 9 - swim), 0.14 * sin(v * 6 - swim * 0.6)];
    // Two and a half turns lying on each other, and the neck up out of the middle, drawn back.
    const w = min(1, v / 0.74);
    const q = w * TAU * 2.25 + 0.9;
    const r = lerp(0.47, 0.3, w);
    const out = ramp(0.7, 1, v);
    const wound: P3 = [-0.12 + cos(q) * r * (1 - out) + (0.34 * out - 0.3 * bloom(out)), 0.12 + 0.36 * w + 0.36 * out, sin(q) * r * 0.75 * (1 - out)];
    const lash: P3 = [lerp(-1.0, 1.1, v), 0.12 + 0.3 * bloom(v * 0.9) + 0.36 * ramp(0.62, 1, v), 0.1 * sin(v * 8 + 1)];
    return mix3(mix3(arch, wound, coil), lash, clamp(reach * 1.5));
  };
  const n = 30;
  const pts = line(n, P0);
  const rad = line(n, (v) => [0.03 + 0.105 * smooth(clamp(v * 2.2)) - 0.02 * ramp(0.8, 1, v), 0, 0]).map((q) => q[0]);
  const skin = (u: number, v: number): RGB => {
    const belly = abs(u - 0.5) < 0.17;
    const spot = sin(v * 71) * sin(u * 25 + v * 13) > 0.55;
    return mul(belly ? mixc(C.sage, C.paper, 0.5) : spot ? mixc(C.gold, C.sage, 0.45) : mixc(C.teal, C.sage, 0.4 + 0.35 * sin(v * 26)), belly ? 0.9 : 0.72);
  };
  g.tube(pts, rad, { c: skin, mat: MAT.wax, seg: 12, rim: 1.7 });
  // The fin, all along its back.
  const up = (i: number, h: number): P3 => {
    const p = pts[min(n, i + 1)];
    const q = pts[max(0, i - 1)];
    const L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    // (Where it coils back on itself the fin lies over from one side to the other: it never changes sides at a stroke.)
    const s = max(-1, min(1, ((p[0] - q[0]) / L) * 5));
    return add(pts[i], [(-(p[1] - q[1]) / L) * h * s, ((p[0] - q[0]) / L) * h * s, 0.012 * sin(i * 1.3 - swim * 2)]);
  };
  sheet(g, (u, v) => {
    const i = Math.round(lerp(1, n - 2, u));
    return up(i, lerp(rad[i] * 0.85, rad[i] + 0.085 * bloom(u) + 0.03 * bloom(u) * sin(i * 1.9 - swim * 2), v));
  }, n - 3, 1, { c: (_u, v) => mul(mixc(C.teal, C.gold, 0.55 * v), 0.95), mat: MAT.leaf, glow: 0.06, rim: 1 });
  // A hoop off the tank, and the glass that came away in it.
  const o = P0(0.45);
  const q0 = P0(0.42);
  const q1 = P0(0.48);
  const dx = q1[0] - q0[0];
  const dy = q1[1] - q0[1];
  const L = Math.hypot(dx, dy) || 1;
  const N: P3 = [-dy / L, dx / L, 0];
  const Rr = 0.185;
  const hp = (q: number, r = Rr, al = 0): P3 => add(add(add(o, N, cos(q) * r), [0, 0, sin(q) * r]), [dx / L, dy / L, 0], al);
  hoop(g, (q) => hp(q), 18, 0.021, { c: mul(C.gold, 0.95), mat: MAT.metal, seg: 6 });
  for (let i = 0; i < 6; i++) {
    const q = 0.2 + i * 0.95;
    const l = 0.12 + 0.12 * rnd(i, 1);
    g.strip([hp(q, Rr, 0.01), hp(q + 0.1, Rr + 0.03, l * 0.6), hp(q + 0.2, Rr + 0.05, l)], [0.09, 0.055, 0.002], [N[0] * -sin(q), N[1] * -sin(q), cos(q)], { c: C.frost, mat: MAT.glass, glow: 0.22 });
  }
  // The mouth: no jaw, only a ring, and rings of teeth in it.
  const hd = pts[n];
  const h1 = pts[n - 1];
  const D = Math.hypot(hd[0] - h1[0], hd[1] - h1[1]) || 1;
  const ang = Math.atan2(hd[1] - h1[1], hd[0] - h1[0]) * (1 - 0.55 * max(m.hit, m.cast)) + 0.1 * m.cast;
  const T = tipped(add(hd, [0.02 * D, 0, 0]), ang);
  const open = 0.55 + 0.1 * sin(t * 2.2) + 0.55 * max(m.hit, m.cast) + 0.2 * m.up;
  const mr = 0.085 + 0.035 * open;
  g.tube([T(-0.05, 0), T(0.06, 0.004), T(0.15, 0), T(0.19, 0)], [0.12, 0.128, 0.11, mr], { c: (u, v) => mul(mixc(skin(u, 0.4), C.rose, 0.55 * ramp(0.7, 1, v)), 1.05), mat: MAT.wax, seg: 12, rim: 1.5 }, false);
  g.ball(T(0.16, 0), [0.012, mr * 0.95, mr * 0.95], { c: mul(C.rose, 0.35), mat: MAT.wax, seg: 7, rim: 0 });
  for (let i = 0; i < 12; i++) {
    const q = (i / 12) * TAU;
    g.tube([T(0.19, cos(q) * mr, sin(q) * mr), T(0.205, cos(q) * mr * 0.55, sin(q) * mr * 0.55)], [0.014, 0.001], { c: C.paper, mat: MAT.stone, seg: 4, glow: 0.12 });
  }
  for (const s of [-1, 1]) {
    g.ball(T(0.05, 0.062, s * 0.1), [0.026, 0.026, 0.016], { c: mul(C.gold, 1.6), mat: MAT.wax, glow: 0.9 + 0.5 * m.up, seg: 6, rim: 0 });
    g.ball(T(0.056, 0.063, s * 0.114), [0.007, 0.018, 0.006], { c: mul(C.ink, 0.4), mat: MAT.wax, seg: 5, rim: 0 });
    for (let i = 0; i < 4; i++) g.ball(T(-0.04 - 0.055 * i, 0.012, s * 0.118), [0.013, 0.02, 0.008], { c: mul(C.teal, 0.25), mat: MAT.wax, seg: 4, rim: 0 });
  }
  // Brine, out of the ring of it.
  if (m.cast > 0.04) for (let i = 0; i < 4; i++) {
    const s = (i - 1.5) * 0.35;
    const o2 = T(0.21, 0);
    g.tube(line(7, (v) => add(o2, [0.95 * v * m.build, 0.26 * v * (1 + 0.4 * s) - 0.62 * v * v * m.build + 0.02 * sin(v * 13 - t * 12 + i), s * 0.45 * v])), [0.03 * m.cast + 0.001, 0.022 * m.cast + 0.001, 0.026 * m.cast + 0.001, 0.018 * m.cast + 0.001, 0.022 * m.cast + 0.001, 0.014 * m.cast + 0.001, 0.016 * m.cast + 0.001, 0.001], { c: (_u, v) => mixc(C.frost, C.sage, v), mat: MAT.water, seg: 5, glow: 0.45 }, false);
  }
  for (let i = 0; i < 7; i++) {
    const life = frac(t * 0.8 + rnd(i, 4));
    const p = P0(0.15 + 0.7 * rnd(i, 5));
    g.ball([p[0], max(0, p[1] - 0.12 - p[1] * life * life), p[2] + 0.06], [0.008, 0.02 * bloom(life) + 0.001, 0.008], { c: C.frost, mat: MAT.glass, glow: 0.4, seg: 4 });
  }
};

// ---------------------------------------------------------------- the Crystal-crab

/** A crab whose shell was grown out of salt, with the names still pressed in it. */
const saltcrab: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  // Shelling up and being on guard are the same thing to it.
  const shut = clamp(max(guarding(a), m.cast));
  g.turn(0.55);
  const pace = wind(5, 2.4 + 3 * m.up, a);
  const y0 = 0.36 + 0.015 * sin(t * 1.5) + 0.1 * m.up - 0.03 * m.hit - 0.16 * shut;
  const O: P3 = [0.18 * m.hit - 0.05 * m.up, y0, 0];
  const flesh = (_u: number, v: number): RGB => mul(mixc(mixc(C.dust, C.slate, 0.35), C.frost, v * 0.4), 0.8);
  g.ball(O, [0.36, 0.15, 0.42], { c: flesh, mat: MAT.stone, seg: 10, rim: 1.3 });
  // The shell, in facets, with writing in the flat of it.
  g.tube([add(O, [-0.02, 0.3, 0]), add(O, [-0.02, 0.25, 0]), add(O, [-0.01, 0.13, 0]), add(O, [0, 0.0, 0]), add(O, [0, -0.04, 0])], [[0.14, 0.16], [0.26, 0.31], [0.4, 0.47], [0.44, 0.52], [0.36, 0.44]], { c: (u, v) => mul(mixc(C.paper, C.frost, 0.3 + 0.35 * sin(u * 44) * sin(v * 9)), 0.82), mat: MAT.glass, seg: 9, rim: 1.4, glow: 0.04 });
  sheet(g, (u, v) => {
    const q = lerp(0.25, 2.5, u);
    const k = lerp(0.28, 0.95, v);
    return add(O, [cos(q) * lerp(0.27, 0.45, k), lerp(0.262, 0.04, k), sin(q) * lerp(0.32, 0.53, k)]);
  }, 10, 3, { c: (u, v) => (v > 0.1 && v < 0.9 ? mixc(C.slate, C.lilac, 0.5 + 0.4 * sin(u * 31)) : mul(C.paper, 0.6)), mat: MAT.script, rim: 0.3, glow: 0.05 });
  // Crystal, standing up off it, longer when it means it.
  const grow = 1 + 0.55 * shut + 0.15 * m.up;
  for (let i = 0; i < 15; i++) {
    const q = i * 2.4;
    const r = Math.sqrt((i + 0.5) / 15);
    const L = (0.36 - 0.17 * r + 0.1 * rnd(i, 1)) * grow;
    const b = add(O, [cos(q) * r * 0.34 - 0.03, 0.27 - 0.2 * r * r, sin(q) * r * 0.4]);
    const tip = add(b, [cos(q) * r * L * 0.75 - 0.05, L, sin(q) * r * L * 0.75]);
    g.tube([b, mix3(b, tip, 0.72), tip], [0.052, 0.046, 0.003], { c: (_u, v) => mul(mixc(C.frost, C.paper, 0.3 + v), 0.85 + 0.25 * v), mat: MAT.glass, seg: 5, glow: 0.05 + 0.12 * shut, rim: 1.2 });
  }
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1;
    const n = i >> 1;
    const q = -0.7 + n * 0.55;
    const step = sin(pace + n * 2.1 + (s > 0 ? 0 : 3.1));
    const up = 0.045 * max(0, cos(pace + n * 2.1 + (s > 0 ? 0 : 3.1))) * (1 - shut);
    const r = lerp(0.72, 0.46, shut);
    const hip = add(O, [q * 0.34, -0.04, s * 0.32]);
    const foot: P3 = [O[0] * 0.5 + q * 0.75 + 0.04 * step, up, s * r];
    const kn: P3 = [O[0] * 0.7 + q * 0.62, y0 + lerp(0.13, 0.02, shut) + up, s * r * 0.85];
    g.tube([hip, kn, mix3(kn, foot, 0.5), foot], [0.045, 0.04, 0.028, 0.004], { c: flesh, mat: MAT.stone, seg: 6, rim: 1.1 });
  }
  // Both claws, always together.
  for (const s of [-1, 1]) {
    const sh = add(O, [0.3, -0.03, s * 0.24]);
    const h: P3 = [
      O[0] + lerp(0.58, 0.4, shut) - 0.08 * m.up + 0.26 * m.hit,
      y0 + 0.02 + 0.44 * m.up - 0.02 * m.hit + 0.12 * shut + 0.02 * sin(t * 1.3 + s),
      s * (lerp(0.34, 0.13, shut) + 0.06 * m.up - 0.2 * clamp(m.hit)),
    ];
    const el: P3 = [O[0] + lerp(0.5, 0.42, shut), y0 - 0.02 + 0.2 * m.up, s * lerp(0.5, 0.36, shut)];
    g.tube([sh, el, mix3(el, h, 0.85)], [0.06, 0.062, 0.05], { c: flesh, mat: MAT.stone, seg: 6 });
    const M = tipped(h, 0.1 + 0.85 * m.up - 0.15 * m.hit + 0.5 * shut);
    const gape = (0.4 + 0.12 * sin(t * 1.4 + s) + 0.6 * m.up) * (1 - clamp(m.hit)) * (1 - 0.8 * shut);
    g.ball(M(0.06, 0), [0.13, 0.1, 0.078], { c: mul(mixc(C.paper, C.frost, 0.4), 0.85), mat: MAT.glass, seg: 7, rim: 1.3 });
    for (const j of [-1, 1]) g.tube([M(0.12, j * 0.04), M(0.23, j * (0.05 + gape * 0.16)), M(0.33, j * (0.012 + gape * 0.14))], [0.055, 0.042, 0.003], { c: (_u, v) => mixc(C.frost, C.paper, v), mat: MAT.glass, seg: 6, glow: 0.05, rim: 1.2 });
    for (let i = 0; i < 2; i++) g.tube([M(-0.0 + 0.08 * i, 0.08, s * 0.03), M(-0.03 + 0.09 * i, 0.19, s * 0.06)], [0.028, 0.002], { c: C.paper, mat: MAT.glass, seg: 5, glow: 0.06 });
    const e = add(O, [0.38 - 0.1 * shut, 0.02, s * 0.08]);
    const e1 = add(e, [0.06, 0.13 * (1 - 0.75 * shut), s * 0.02]);
    g.tube([e, e1], [0.016, 0.012], { c: flesh, mat: MAT.stone, seg: 4 });
    g.ball(e1, 0.03 * (1 - 0.3 * shut), { c: mul(C.teal, 0.5), mat: MAT.wax, glow: 0.2, seg: 6, rim: 1.6 });
    g.ball(add(e1, [0.024, 0.01, 0.008]), 0.008, { c: mul(C.frost, 1.9), mat: MAT.wax, glow: 1.3, seg: 4, rim: 0 });
  }
  if (shut > 0.04) for (let i = 0; i < 8; i++) {
    const life = frac(t * 0.6 + rnd(i, 3));
    const q = rnd(i, 4) * TAU;
    fleck(g, add(O, [cos(q) * 0.5, 0.1 + 0.5 * life, sin(q) * 0.55]), 0.03 * shut * bloom(life), 0.05 * shut * bloom(life), C.paper, MAT.glass, 1, i + t);
  }
};

// ---------------------------------------------------------------- the Grafted

/** A gardener of the Glass Orchard. The left side still gardens; the right side has taken. */
const grafted: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.5 - 0.35 * m.up + 0.2 * m.hit);
  const lean = 0.03 + 0.015 * sin(t * 0.9) - 0.08 * m.up + 0.2 * m.hit;
  const at = (y: number): P3 => [lean * (y / 1.4) ** 1.5, y, 0.012 * sin(t * 0.7)];
  const ring = m.up * sin(t * 46) * 0.008;
  const bleed = 0.12 + 0.05 * sin(t * 1.7) + 1.0 * m.cast + 0.3 * m.up;
  // Toward us and to the front it is glass; behind, it is still a smock.
  const coat = (u: number, v: number): RGB => {
    const gl = sin(u * TAU + 0.4) + 0.35 * sin(v * 9 + u * 6) > 0.05;
    return gl ? mul(mixc(C.frost, C.lilac, 0.3 + 0.3 * sin(u * 50 + v * 21)), 0.72) : mul(mixc(C.plum, C.lilac, 0.25 + 0.15 * sin(u * 33)), 0.72);
  };
  g.tube([at(1.38), at(1.32), at(1.18), at(0.94), at(0.62), at(0.36), at(0.2)], [[0.055, 0.075], [0.125, 0.19], [0.145, 0.205], [0.13, 0.165], [0.175, 0.21], [0.21, 0.25], [0.225, 0.27]], { c: coat, mat: MAT.cloth, seg: 20, fold: 0.13, folds: 8, rim: 1.4 }, false);
  // Where the glass has run down the cloth, lit from in it.
  for (let i = 0; i < 5; i++) {
    const q = 0.7 + i * 0.33;
    g.strip(line(6, (v) => {
      const y = lerp(1.22 - 0.05 * i, 0.3 + 0.1 * rnd(i, 1), v);
      const R = lerp(0.245, 0.185, clamp((y - 0.25) / 0.75)) + 0.02;
      const e = q + 0.12 * sin(v * 6 + i * 2);
      const c = at(y);
      return [c[0] + cos(e) * R * 0.88, y, c[2] + sin(e) * R * 1.08];
    }), [0.002, 0.01, 0.015, 0.008, 0.013, 0.008, 0.002], [-sin(q), 0.15, cos(q)], { c: mul(mixc(C.paper, C.frost, 0.5), 0.9), mat: MAT.glass, glow: 0.08 + 0.55 * bleed, rim: 0 });
  }
  g.boot([-0.06 - 0.08 * m.hit, 0, -0.1], { c: mul(C.plum, 0.6), mat: MAT.coat }, { c: mul(C.plum, 0.7), mat: MAT.cloth }, 0.055);
  g.tube([[0.07 + 0.14 * m.hit, 0.36, 0.1], [0.08 + 0.14 * m.hit, 0.14, 0.105], [0.09 + 0.14 * m.hit, 0.0, 0.105]], [0.05, 0.04, 0.065], { c: mul(mixc(C.frost, C.lilac, 0.4), 0.8), mat: MAT.glass, seg: 6, glow: 0.08 });
  // Belt, with the knife it did the graft with.
  hoop(g, (q) => add(at(0.96), [cos(q) * 0.145, 0, sin(q) * 0.18]), 16, 0.02, { c: mul(C.brass, 0.7), mat: MAT.coat });
  g.tube([add(at(0.95), [0.06, 0, 0.19]), add(at(0.78), [0.05, 0, 0.215])], [0.018, 0.012], { c: C.brass, mat: MAT.metal, seg: 5 });
  // The living arm.
  const lh: P3 = [0.24 + lean + 0.1 * m.hit + 0.2 * m.cast + 0.1 * gd, 0.88 + 0.16 * m.cast + 0.2 * m.up + 0.25 * gd, -0.24 + 0.1 * gd];
  g.arm(add(at(1.27), [0, 0, -0.18]), lh, { c: mul(C.plum, 0.85), mat: MAT.cloth }, { r: 0.058, cuff: 0.02, palm: 0.036, skin: mul(C.bone, 0.85) });
  /** A branch of glass from a to b, with twigs, leaves of it, and a flower or two. */
  const branch = (p0: P3, p1: P3, r: number, tw: number, seed: number, lit: number): void => {
    const mid = add(mix3(p0, p1, 0.5), [ring, 0.05 * r * 10 * sin(seed), 0.03 * cos(seed * 3)]);
    g.tube([p0, mid, p1], [r, r * 0.72, r * 0.22], { c: mixc(C.frost, C.lilac, 0.35), mat: MAT.glass, seg: 6, glow: 0.04 + lit * 0.22, rim: 1.3 });
    const d: P3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    for (let i = 0; i < tw; i++) {
      const v = 0.3 + (0.66 * (i + 0.5)) / tw;
      const o = v < 0.5 ? mix3(p0, mid, v * 2) : mix3(mid, p1, (v - 0.5) * 2);
      const s = i % 2 ? 1 : -1;
      const L = (0.3 - 0.16 * v) * (0.8 + 0.5 * rnd(i, seed));
      const e: P3 = [o[0] + d[0] * 0.3 * L * 2 - s * d[1] * L * 0.95 + ring * 2, o[1] + d[1] * 0.3 * L * 2 + s * abs(d[0]) * L * 0.95 + 0.05, o[2] + (rnd(i, seed + 1) - 0.4) * L * 1.1];
      g.tube([o, add(mix3(o, e, 0.55), [0, 0.012, 0]), e], [r * 0.42, r * 0.3, r * 0.08], { c: mixc(C.frost, C.paper, 0.4), mat: MAT.glass, seg: 5, glow: 0.06 + lit * 0.3 });
      if (i % 2) for (let q = 0; q < 4; q++) fleck(g, add(e, [0.028 * cos(q * 1.57), 0.028 * sin(q * 1.57), 0.01]), 0.034, 0.055, mul(mixc(C.rose, C.paper, 0.35), 1.1), MAT.glass, 0.45 + lit * 0.6, q * 1.57);
      else fleck(g, e, 0.045, 0.1, mul(mixc(C.frost, C.teal, 0.3), 1.05), MAT.glass, 0.25 + lit * 0.4, 0.6 * s + 0.1 * sin(t * 2 + i));
    }
  };
  // The arm that took: shoulder, elbow, and then branch, all the way out.
  const sh = add(at(1.28), [0.01, 0.01, 0.18]);
  const el: P3 = [sh[0] + 0.1 - 0.2 * m.up + 0.15 * m.hit + 0.1 * gd, sh[1] - 0.2 + 0.24 * m.up + 0.12 * m.hit + 0.05 * gd, 0.28 - 0.06 * m.hit];
  const tip: P3 = [
    sh[0] + 0.42 - 0.5 * m.up + 0.62 * m.hit + 0.12 * m.cast - 0.22 * gd,
    sh[1] - 0.06 + 0.62 * m.up - 0.3 * m.hit + 0.24 * m.cast + 0.42 * gd,
    0.36 - 0.18 * m.hit - 0.2 * gd,
  ];
  g.tube([sh, mix3(sh, el, 0.5), el], [0.066, 0.055, 0.048], { c: mixc(C.lilac, C.frost, 0.5), mat: MAT.glass, seg: 8, glow: 0.06, rim: 1.3 });
  branch(el, tip, 0.046, 5, 3, bleed);
  branch(mix3(el, tip, 0.3), add(mix3(el, tip, 0.62), [-0.05, 0.24, 0.06]), 0.026, 2, 5, bleed);
  // And from the back of the shoulder, where nobody grafted anything.
  branch(add(at(1.27), [-0.09, 0, 0.05]), add(at(1.62), [-0.34 - 0.06 * m.hit, 0.04, 0.06]), 0.034, 4, 7, bleed);
  // The head, half of it clear, a straw hat hung behind.
  const hd = add(at(1.42), [0.05, 0.14, 0]);
  g.tube([at(1.33), add(hd, [-0.01, -0.07, 0])], [0.05, 0.045], { c: mul(C.bone, 0.75), mat: MAT.skin, seg: 7 });
  g.ball(hd, [0.093, 0.122, 0.088], { c: (u, v) => (sin(u * TAU) + 0.3 * sin(v * 9) > 0.1 ? mul(mixc(C.frost, C.lilac, 0.35), 0.95) : mul(C.bone, 0.82)), mat: MAT.skin, seg: 12, rim: 1.4 });
  g.ball(add(hd, [-0.035, 0.035, -0.012]), [0.09, 0.11, 0.088], { c: mul(C.plum, 0.6), mat: MAT.hair, seg: 8 });
  g.ball(add(hd, [0.094, -0.012, 0]), [0.02, 0.026, 0.015], { c: mul(C.bone, 0.85), mat: MAT.skin, seg: 5 });
  g.ball(add(hd, [0.078, 0.02, -0.036]), [0.014, 0.012, 0.016], { c: mul(C.ink, 0.6), mat: MAT.skin, seg: 5, rim: 0 });
  g.ball(add(hd, [0.076, 0.02, 0.04]), [0.016, 0.016, 0.017], { c: mul(C.paper, 1.6), mat: MAT.wax, glow: 0.9 + 0.6 * bleed, seg: 5, rim: 0 });
  // Light out of the cuts, falling like sap.
  for (let i = 0; i < 9; i++) {
    const life = frac(t * (0.45 + 0.3 * rnd(i, 2)) + rnd(i, 3));
    const o = i % 2 ? mix3(el, tip, rnd(i, 4)) : add(at(0.4 + 0.8 * rnd(i, 4)), [0.15, 0, 0.17]);
    const z = bloom(life) * (0.35 + 0.8 * clamp(bleed));
    g.ball(add(o, [0.02 * life, -0.5 * life * life, 0.03]), [0.011 * z, 0.022 * z, 0.011 * z], { c: mul(C.paper, 1.5), mat: MAT.wax, glow: 1.2, seg: 4, rim: 0 });
  }
  if (m.up > 0.05) rings(g, mix3(el, tip, 0.6), 0.08, 0.5, t * 1.6, m.up * 0.8, C.frost, 2);
  g.light(add(mix3(el, tip, 0.4), [0, 0.05, 0.3]), 1.5, mul(mixc(C.frost, C.paper, 0.4), 0.3 + 0.6 * bleed));
};

// ---------------------------------------------------------------- the Prism-wing

const BANDS: RGB[] = [C.rose, C.ember, C.gold, C.sage, C.teal, C.frost, C.lilac];
/** A moth of clear glass. Seven colours come out of it that do no harm. */
const prismmoth: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.95 - 0.3 * m.hit);
  const beat = wind(5, 4.4 - 2.4 * m.up - 2 * m.cast, a);
  const O: P3 = [-0.04 + 0.2 * m.hit - 0.08 * m.up, 0.5 + 0.05 * sin(beat * 0.5) + 0.04 * sin(beat + 2) + 0.08 * m.up, 0];
  const T = tipped(O, 0.55 + 0.35 * m.up - 0.35 * m.hit + 0.2 * m.cast);
  const fur = (u: number, v: number): RGB => mul(mixc(C.plum, C.lilac, 0.3 + 0.3 * sin(v * 30 + u * 5)), 1.0);
  g.tube([T(-0.3, -0.03), T(-0.2, -0.015), T(-0.06, 0), T(0.05, 0.02), T(0.13, 0.03)], [0.015, 0.045, 0.058, 0.078, 0.05], { c: fur, mat: MAT.hair, seg: 9, rim: 1.4 });
  g.ball(T(0.19, 0.035), [0.058, 0.055, 0.056], { c: fur, mat: MAT.hair, seg: 7, rim: 1.4 });
  for (const s of [-1, 1]) {
    g.ball(T(0.215, 0.05, s * 0.036), [0.022, 0.024, 0.02], { c: mul(C.gold, 1.5), mat: MAT.wax, glow: 1.0, seg: 6, rim: 0 });
    // Feelers like two small ferns.
    const an = line(5, (v) => T(0.22 + 0.17 * v, 0.07 + 0.12 * v - 0.05 * v * v, s * (0.03 + 0.12 * v + 0.012 * sin(t * 3 + v * 3))));
    g.tube(an, [0.007], { c: C.paper, mat: MAT.hair, seg: 4, glow: 0.15 }, false);
    for (let i = 1; i < 6; i++) g.strip([add(an[i], [0.012, 0.045, 0]), an[i], add(an[i], [-0.014, -0.045, 0.01])], [0.003, 0.014, 0.003], [1, 0, 0.3], { c: C.paper, mat: MAT.hair, glow: 0.2 });
    for (let i = 0; i < 3; i++) g.tube([T(0.06 - 0.05 * i, -0.04, s * 0.03), T(0.05 - 0.07 * i, -0.12, s * 0.07), T(0.08 - 0.07 * i, -0.17, s * 0.06)], [0.01, 0.007, 0.003], { c: mul(C.plum, 0.9), mat: MAT.hair, seg: 4 });
    // Two wings a side: a frame of lead, and panes that take the light apart from the root out.
    const open = clamp(0.5 + 0.5 * sin(beat));
    const lift = lerp(-0.35, 0.85, open) * (1 - max(m.up, m.cast)) * (1 - gd) + 0.28 * max(m.up, m.cast) + 1.32 * gd - 0.5 * m.hit;
    for (const w of [0, 1]) {
      const root = T(w ? -0.03 : 0.06, 0.04, s * 0.05);
      const l2 = lift * (w ? 0.75 : 1) - (w ? 0.18 : 0);
      const cl = cos(l2);
      const sl = sin(l2);
      const span = (w ? 0.4 : 0.56) * (1 + 0.12 * max(m.up, m.cast));
      /** u out along the wing, v from its front edge back. */
      const at = (u: number, v: number): P3 => {
        const chord = w ? 0.34 * Math.sqrt(max(0, sin(Math.PI * clamp(0.12 + u * 0.85)))) : lerp(0.12, 0.38, u) * (1 - 0.55 * max(0, u - 0.8) * 5 * 0.4);
        const f = (w ? -0.04 - 0.24 * u : 0.2 * u - 0.04 * u * u) - v * chord;
        const flex = 0.05 * sin(beat - 1.1) * u * u * (v + 0.3);
        const q = tipped([0, 0, 0], 0.55);
        const e = q(f, 0);
        return add(root, [e[0] - sl * span * u * 0.3, e[1] + sl * span * u + flex, s * cl * span * u]);
      };
      sheet(g, (u, v) => at(lerp(0.06, 0.97, u), lerp(0.04, 0.95, v)), 7, 3, { c: (u, v) => mul(BANDS[min(6, Math.floor(clamp(u * 0.85 + v * 0.2) * 6.99))], 0.6 + 0.65 * max(m.up, m.cast)), mat: MAT.glass, glow: 0.2 + 0.55 * max(m.up, m.cast) + 0.2 * m.hit, rim: 1.2 });
      g.tube([...line(6, (v) => at(v, 0)), at(1, 0.5), ...line(5, (v) => at(1 - v, 1))], [0.0105], { c: C.paper, mat: MAT.metal, seg: 4, glow: 0.25 }, false);
      for (let i = 1; i < 4; i++) g.tube([at(0.03, 0.3), at(i / 4 + 0.05, 0.25 + 0.2 * i), at(i / 4 + 0.2, 0.98)], [0.0065], { c: mul(C.lilac, 1.1), mat: MAT.metal, seg: 4, glow: 0.15 }, false);
    }
  }
  // The bands themselves, thrown on the air in front of it; then the eighth.
  const show = max(m.up * 0.8, m.cast);
  if (show > 0.04) for (let i = 0; i < 7; i++) {
    const q = (i - 3) * 0.13;
    const o = T(0.12, 0.03);
    g.strip([o, add(o, [0.4 * show, 0.3 * q * show, q * 0.4]), add(o, [0.85 * show, 0.8 * q * show, q])], [0.004, 0.045 * show, 0.075 * show], [0, 1, 0.3], { c: mul(BANDS[i], 1.1), mat: MAT.glass, glow: 0.75 * show * (0.85 + 0.15 * sin(t * 7 + i)), rim: 0 });
  }
  if (m.hit > 0.05) {
    const o = T(0.23, 0.02);
    const k = clamp(m.hit);
    g.tube([o, add(o, [0.5 * k, -0.02, 0.02]), add(o, [0.95 * k, -0.05, 0.04])], [0.012 * k, 0.022 * k, 0.002], { c: mul(mixc(C.paper, C.rose, 0.45), 1.4), mat: MAT.script, glow: 1.1 * k, seg: 6, rim: 0 });
  }
  g.light(add(O, [0.25, 0.1, 0.35]), 1.5, mul(mixc(C.lilac, C.paper, 0.5), 0.5 + 1.1 * show));
};

// ---------------------------------------------------------------- the Shardling

/** A glass seedling that pulled itself up to see who was coming, and goes about now on its roots. */
const shardling: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.85 - 0.3 * m.hit);
  const run = wind(5, 4.5 + 3 * m.up, a);
  const y0 = 0.34 + 0.03 * abs(sin(run)) * (1 - gd) - 0.1 * m.up + 0.08 * m.hit - 0.12 * gd;
  const O: P3 = [0.24 * m.hit - 0.1 * m.up, y0, 0];
  // The bulb, with a light in it the way there is one in a seed.
  g.tube([add(O, [0, 0.2, 0]), add(O, [0, 0.13, 0]), add(O, [0, 0, 0]), add(O, [0, -0.13, 0]), add(O, [0, -0.2, 0])], [0.1, 0.2, 0.25, 0.16, 0.06], { c: (u, v) => mul(mixc(C.lilac, C.frost, 0.5 + 0.4 * sin(u * 31 + v * 5)), 0.78), mat: MAT.glass, seg: 8, rim: 1.5, glow: 0.07 });
  // The points. They lie back until they have found you.
  const aim = clamp(0.12 + 0.05 * sin(t * 1.1) + 0.95 * m.up + 0.75 * m.hit + 0.5 * gd);
  for (let i = 0; i < 14; i++) {
    const q = i * 2.4 + 0.4;
    const r = Math.sqrt((i + 0.4) / 14);
    const L = lerp(0.26, 0.56, rnd(i, 1)) - 0.08 * r + 0.14 * m.hit;
    const b = add(O, [cos(q) * r * 0.17, 0.17 - 0.16 * r * r, sin(q) * r * 0.18]);
    const up: P3 = [cos(q) * r * 1.35, 1, sin(q) * r * 1.35];
    const fw: P3 = [1, 0.18 + 0.5 * sin(q) * r + 0.22 * gd, 0.55 * cos(q) * r];
    const d = mix3(up, fw, aim * (0.85 + 0.15 * rnd(i, 2)));
    const l = Math.hypot(d[0], d[1], d[2]) || 1;
    const tip = add(b, [d[0] / l, d[1] / l, d[2] / l], L);
    // A blade: two leaves of glass crossed on one another, widest near the root.
    const mid = mix3(b, tip, 0.36);
    const w = 0.105 - 0.03 * r;
    const c1 = mixc(C.frost, [C.paper, C.lilac, C.frost][i % 3], 0.6);
    for (const x of [0, 1]) g.strip([b, mid, tip], [w * 0.45, w, 0.002], x ? [d[1] / l, -d[0] / l, 0] : [0, -d[2] / l, 1], { c: (_u, v) => mul(mixc(c1, C.paper, v * 0.6), x ? 1.15 : 0.9), mat: MAT.glass, glow: 0.24 + 0.16 * x + 0.25 * m.up, rim: 1 });
  }
  // Two eyes low down in the glow, very bright, and pleased about something.
  for (const s of [-1, 1]) g.ball(add(O, [0.2, -0.005, s * 0.075 + 0.03]), [0.03, 0.036, 0.026], { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.4 + 0.6 * m.up, seg: 6, rim: 0 });
  // Roots for legs: six, and each has its own idea.
  for (let i = 0; i < 6; i++) {
    const q = (i / 6) * TAU + 0.35;
    const st = sin(run * 1.0 + i * 2.1);
    const up = 0.08 * max(0, cos(run + i * 2.1)) * (1 - gd);
    const o = add(O, [cos(q) * 0.07, -0.16, sin(q) * 0.07]);
    const e: P3 = [O[0] * 0.75 + cos(q) * (0.34 + 0.06 * gd) + 0.06 * st, up + 0.012, sin(q) * (0.36 + 0.06 * gd)];
    const k: P3 = [lerp(o[0], e[0], 0.55), max(o[1], e[1]) + 0.06, lerp(o[2], e[2], 0.55)];
    g.tube([o, k, e, add(e, [cos(q) * 0.07, 0.03 * (1 + st), sin(q) * 0.07])], [0.04, 0.03, 0.016, 0.002], { c: mul(mixc(C.lilac, C.frost, 0.2), 0.9), mat: MAT.glass, seg: 5, glow: 0.06, rim: 1.2 });
  }
  // Soil still on it.
  for (let i = 0; i < 4; i++) g.ball(add(O, [cos(i * 1.8) * 0.15, -0.15 - 0.02 * rnd(i, 3), sin(i * 1.8) * 0.14]), [0.04, 0.028, 0.04], { c: mul(C.brass, 0.35), mat: MAT.earth, seg: 4 });
  // It calls, and up they come.
  if (m.cast > 0.03) {
    rings(g, add(O, [0, 0.15, 0]), 0.2, 0.9, t * 1.1, m.cast * 0.9, C.lilac, 2);
    for (let i = 0; i < 5; i++) {
      const q = i * 1.35 + 0.3;
      const h = (0.24 + 0.16 * rnd(i, 4)) * clamp(m.build * 1.5 - i * 0.12);
      const p: P3 = [O[0] + cos(q) * 0.62, 0, sin(q) * 0.55 + 0.05];
      if (h > 0.02) for (let j = 0; j < 3; j++) g.tube([p, add(p, [(j - 1) * 0.35 * h + 0.02 * sin(t * 3 + i), h * (1 - 0.25 * abs(j - 1)), 0.04 * j])], [0.02, 0.001], { c: C.frost, mat: MAT.glass, seg: 4, glow: 0.35 });
    }
  }
  if (m.hit > 0.05) for (let i = 0; i < 8; i++) {
    const life = frac(t * 1.5 + rnd(i, 5));
    const z = bloom(life) * clamp(m.hit);
    fleck(g, add(O, [0.5 + 0.6 * life, 0.1 + 0.4 * (rnd(i, 6) - 0.4) * life, 0.5 * (rnd(i, 7) - 0.5)]), 0.035 * z, 0.09 * z, C.paper, MAT.glass, 1.1, 1.4 + 0.4 * i);
  }
  g.light(add(O, [0.12, 0.05, 0.3]), 1.2, mul(mixc(C.frost, C.gold, 0.35), 0.55 + 0.4 * m.up + 0.6 * m.cast));
};

// ---------------------------------------------------------------- the Glass-fox

/** As clear as water. What there is to see is its edges, and whatever light happens to run along them. */
const glassfox: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.3);
  // For a moment there is nothing there at all.
  const there = clamp(1 - 0.84 * smooth(clamp(m.up)) - 0.9 * smooth(clamp(m.cast)) + 0.1 * sin(t * 1.3));
  const go = 0.42 * m.hit - 0.1 * m.up;
  const crouch = 0.12 * m.up + 0.14 * gd;
  const stretch = 1 + 0.16 * m.hit;
  const back = (v: number): P3 => [lerp(-0.42, 0.3, v) * stretch + go * (0.6 + 0.4 * v), 0.66 - crouch + 0.045 * sin(v * 3.2) - 0.03 * bloom(v) + 0.012 * sin(t * 2.4) + 0.08 * m.hit * (v - 0.3), 0];
  const R = (v: number): number => 0.09 + 0.055 * bloom(v) + 0.03 * ramp(0.55, 0.95, v);
  const edge = (w: number, k = 1, c: RGB = C.frost): Skin => ({ c: mul(mixc(c, C.paper, 0.35), 0.5 + 0.7 * there), mat: MAT.glass, seg: 4, glow: (0.2 + 0.25 * there) * k, rim: 0, g: 0.8 + 0 * w });
  const L = (pts: P3[], w: number, k = 1, c?: RGB): void => g.tube(pts, [w * (0.28 + 0.72 * there)], edge(w, k, c), false);
  const side = (v: number, e: number): P3 => {
    const c = back(v);
    return [c[0], c[1] - 0.03 + cos(e) * R(v) * 1.1, sin(e) * R(v) * 0.92];
  };
  // The glass itself, dark where nothing runs along it: it has a body, and the grass does not grow through it.
  if (there > 0.2) {
    const f = new Fig(g.m, g.lights, g.at, g.k, g.face, 0.3, g.gs, g.here * smooth(clamp((there - 0.2) * 1.6)), g.hurt);
    f.bend = g.bend;
    f.lay = g.lay;
    f.tall = g.tall;
    f.wide = g.wide;
    const clear: Skin = { c: (u, v) => mul(mixc(C.slate, C.frost, 0.3 + 0.3 * sin(u * 25 + v * 9)), 0.42), mat: MAT.glass, seg: 10, rim: 2.2, glow: 0.05 };
    f.tube(line(8, (v) => add(back(v), [0, -0.03, 0])), line(8, (v) => [R(v) * (v < 0.05 || v > 0.95 ? 0.6 : 0.94), 0, 0]).map((q) => q[0]), clear);
    const nk0 = back(0.96);
    const hd0: P3 = [nk0[0] + 0.17 + 0.06 * m.hit, nk0[1] + 0.2 - 0.2 * m.up - 0.1 * m.hit - 0.16 * gd + 0.01 * sin(t * 1.9), 0.04];
    f.tube([add(nk0, [-0.02, -0.02, 0]), mix3(nk0, hd0, 0.55), add(hd0, [-0.04, 0, 0])], [0.085, 0.062, 0.058], clear);
    f.tube([add(hd0, [-0.06, 0, 0]), add(hd0, [0, 0, 0]), add(hd0, [0.09, -0.028, 0]), add(hd0, [0.2, -0.06, 0])], [0.05, 0.068, 0.036, 0.008], clear);
  }
  // Its long lines, and the cuts across them.
  for (const e of [0, 0.85, 1.7, 2.6, 3.4, -0.9]) L(line(8, (v) => side(v, e)), 0.0115, e === 0 ? 1.5 : 0.9);
  for (const v of [0.02, 0.26, 0.5, 0.74, 0.98]) hoop(g, (q) => side(v, q), 9, 0.008 * (0.28 + 0.72 * there), edge(1, 0.8, C.lilac));
  // A few panes hold a colour, and it slides.
  if (there > 0.12) for (let i = 0; i < 7; i++) {
    const v = frac(i / 7 + t * 0.045);
    const e = 0.5 + 1.6 * rnd(i, 1);
    const z = bloom(v) * there;
    g.strip([side(v - 0.05, e), side(v, e + 0.25), side(v + 0.07, e + 0.4)], [0.006, 0.11 * z, 0.006], [0.1, 1, 0.5], { c: mul(mixc(C.frost, i % 3 ? C.paper : C.lilac, 0.5), 0.95), mat: MAT.glass, glow: 0.4 * z, rim: 0 });
  }
  const step = wind(5, 3.8, a);
  for (let i = 0; i < 4; i++) {
    const front = i > 1;
    const s = i % 2 ? 1 : -1;
    const h = back(front ? 0.86 : 0.1);
    const lift = 0.05 * max(0, sin(step + i * 1.7)) * (1 - gd) * (1 - m.up);
    const f: P3 = [h[0] + (front ? 0.04 + 0.26 * m.hit : -0.04 - 0.24 * m.hit), 0.015 + lift + (front ? 0.22 : 0.06) * m.hit, s * 0.09];
    const hip: P3 = [h[0], h[1] - 0.06, s * 0.085];
    const kn = add(mix3(hip, f, 0.5), [front ? -0.03 : 0.06, 0, 0]);
    const hk = add(mix3(hip, f, 0.78), [front ? 0.0 : -0.06, 0, 0]);
    g.tube([hip, kn, hk, f], [0.03 * there + 0.004, 0.018 * there + 0.004, 0.012 * there + 0.003, 0.017 * there + 0.003], { c: (_u, v) => mul(mixc(C.frost, C.paper, 0.4 * v), 0.4 + 0.6 * there), mat: MAT.glass, seg: 5, glow: 0.2 * there + 0.03, rim: 1.2 });
  }
  // The brush: long glass hairs that part and close.
  const rt = back(0);
  const lag = 0.12 * sin(t * 1.6);
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * TAU;
    L(line(6, (v) => {
      const w = 0.105 * sin(Math.PI * clamp(v * 0.92)) ** 0.8;
      return [rt[0] - 0.62 * v - 0.15 * go * v - a.wind * 0.06 * v, rt[1] + 0.02 + (0.24 + 0.2 * gd) * v * v + cos(q) * w + lag * v * v, sin(q) * w + 0.09 * sin(t * 1.3 - v * 2) * v];
    }), 0.0095, i % 3 === 0 ? 1.3 : 0.8, i % 3 ? C.frost : C.lilac);
  }
  const tp: P3 = [rt[0] - 0.62 - 0.15 * go - a.wind * 0.06, rt[1] + 0.26 + 0.2 * gd + lag, 0.09 * sin(t * 1.3 - 2)];
  g.ball(tp, [0.05 * there + 0.004, 0.04 * there + 0.004, 0.04 * there + 0.004], { c: mul(C.paper, 0.9), mat: MAT.glass, seg: 6, glow: 0.4 * there });
  // The mask, all facets.
  const nk = back(0.98);
  const hd: P3 = [nk[0] + 0.16 + 0.06 * m.hit, nk[1] + 0.2 - 0.2 * m.up - 0.1 * m.hit - 0.16 * gd + 0.01 * sin(t * 1.9), 0.04];
  const T = tipped(hd, -0.12 - 0.2 * m.up + 0.04 * m.hit - 0.12 * gd + 0.1 * m.cast);
  for (const s of [-1, 0, 1]) L([add(nk, [-0.03, s ? -0.02 : 0.08, s * 0.08]), T(-0.05, s ? -0.05 : 0.06, s * 0.05)], 0.011);
  const nose = T(0.215, -0.045);
  const crown = [T(-0.05, 0.062, -0.05), T(-0.05, 0.062, 0.05)];
  const cheek = [T(-0.02, -0.055, -0.095), T(-0.02, -0.055, 0.095)];
  const brow = [T(0.055, 0.045, -0.035), T(0.055, 0.045, 0.035)];
  for (const i of [0, 1]) {
    L([crown[i], cheek[i], nose], 0.011, 1.2);
    L([crown[i], brow[i], nose], 0.011, 1.3);
    L([brow[i], cheek[i]], 0.008);
    // Ears.
    const s = i ? 1 : -1;
    const ep = T(-0.055 - 0.07 * max(gd, m.up), 0.2 - 0.08 * max(gd, m.up), s * 0.075);
    L([crown[i], ep, T(-0.03, 0.045, s * 0.09)], 0.011, 1.3);
    g.strip([mix3(crown[i], T(-0.03, 0.045, s * 0.09), 0.5), ep], [0.05 * there + 0.004, 0.002], [0, 0, 1], { c: mixc(C.lilac, C.paper, 0.3), mat: MAT.glass, glow: 0.25 * there });
    // The eyes stay when the rest has gone.
    g.ball(T(0.075, 0.018, s * 0.05), [0.02, 0.011, 0.012], { c: mul(C.gold, 1.9), mat: MAT.wax, glow: 1.6, seg: 5, rim: 0 });
  }
  L([crown[0], crown[1]], 0.009);
  L([brow[0], brow[1]], 0.008);
  L([cheek[0], T(0.05, -0.075), cheek[1]], 0.009);
  const jaw = 0.02 + 0.1 * clamp(m.hit) + 0.03 * gd;
  L([cheek[1], T(0.17, -0.075 - jaw), cheek[0]], 0.009, 1.1);
  if (m.hit > 0.05 || gd > 0.3) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.tube([T(0.09 + i * 0.024, -0.055, s * (0.04 - i * 0.007)), T(0.092 + i * 0.024, -0.095, s * (0.038 - i * 0.007))], [0.008, 0.001], { c: C.paper, mat: MAT.stone, seg: 4, glow: 0.4 });
  g.ball(nose, [0.016, 0.013, 0.014], { c: mul(C.plum, 0.5), mat: MAT.wax, seg: 5 });
  // Where it was: a glint, running along nothing.
  const gone = 1 - there;
  if (gone > 0.15) for (let i = 0; i < 6; i++) {
    const v = frac(t * 0.8 + i / 6);
    fleck(g, side(v, 0.4 + rnd(i, 3)), 0.035 * bloom(v) * gone, 0.12 * bloom(v) * gone, mul(C.paper, 1.4), MAT.glass, 1.3, 1.57 + i);
  }
};

// ---------------------------------------------------------------- the Shelfback

const SPINES: RGB[] = [C.rose, C.teal, C.gold, C.lilac, C.brass, C.sage, C.plum, C.ember];
/** A bookcase of the Registry, on its own four feet, that shuts on things. */
const shelfgolem: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  const walk = wind(5, 1.6, a);
  // It faces its doors at them, and most of it at us.
  g.turn(-0.62 - 0.3 * m.hit);
  const rock = 0.035 * sin(walk) * (1 - gd);
  const tip = 0.02 * sin(t * 0.8) - 0.12 * m.up + 0.36 * m.hit + 0.2 * m.cast;
  const y0 = 0.14 - 0.05 * gd;
  const X: P3 = [cos(rock), sin(rock), 0];
  const Y: P3 = [-sin(rock), cos(rock) * cos(tip), sin(tip)];
  const Z: P3 = [0, -sin(tip), cos(tip)];
  /** x across, y up, z out of the front. */
  const at = (x: number, y: number, z: number): P3 => [X[0] * x + Y[0] * y, y0 + X[1] * x + Y[1] * y + Z[1] * z, Y[2] * y + Z[2] * z + 0.35 * m.hit];
  const W = 0.46;
  const H = 1.62;
  const D = 0.2;
  const wood = (_u: number, v: number): RGB => mul(mixc(C.plum, C.brass, 0.35), 0.62 + 0.25 * v);
  const s: Skin = { c: wood, mat: MAT.wood, rim: 0.8 };
  g.box(at(0, H / 2, -D), [W, H / 2, 0.02], { c: mul(C.plum, 0.3), mat: MAT.wood }, X, Y);
  for (const q of [-1, 1]) g.box(at(q * W, H / 2, 0), [0.032, H / 2, D], s, X, Y);
  g.box(at(0, H + 0.03, 0.01), [W + 0.07, 0.04, D + 0.05], s, X, Y);
  g.box(at(0, H + 0.1, -0.02), [W * 0.62, 0.045, D * 0.6], s, X, Y);
  g.box(at(0, 0.0, 0.01), [W + 0.05, 0.05, D + 0.04], s, X, Y);
  // Clawed feet, lifted one after the other.
  for (let i = 0; i < 4; i++) {
    const q = i % 2 ? 1 : -1;
    const z = i > 1 ? 1 : -1;
    const lift = 0.05 * max(0, sin(walk + (q > 0 ? 0 : 3.14) + z * 0.4)) * (1 - gd);
    const top = at(q * (W - 0.02), -0.03, z * (D - 0.03));
    g.tube([top, [top[0] + q * 0.03, y0 * 0.55 + lift, top[2] + 0.02 * z], [top[0] + q * 0.02, 0.03 + lift, top[2] + 0.05 * z]], [0.055, 0.04, 0.055], { c: mul(C.brass, 0.75), mat: MAT.wood, seg: 6 });
  }
  // Five shelves, and the books, which never sit quite still.
  const spill = m.cast;
  const N = 5;
  const sh = H / N;
  for (let i = 0; i < N; i++) {
    if (i) g.box(at(0, i * sh, 0), [W - 0.02, 0.018, D - 0.01], s, X, Y);
    let x = -W + 0.06;
    let k = 0;
    while (x < W - 0.07 && k < 9) {
      const w = 0.07 + 0.05 * rnd(i * 9 + k, 1);
      const h = sh * (0.6 + 0.24 * rnd(i * 9 + k, 2));
      const out = 0.05 * max(0, sin(t * 1.3 + i * 2.1 + k * 1.7)) ** 6 + spill * 0.34 * rnd(i * 9 + k, 3) + 0.1 * m.up * rnd(i * 9 + k, 4);
      const ti = (rnd(i * 9 + k, 5) - 0.5) * 0.16;
      g.box(at(x + w / 2, i * sh + 0.025 + h / 2, 0.02 + out), [w / 2 - 0.005, h / 2, 0.12], { c: (_u, v) => mul(mixc(SPINES[Math.floor(rnd(i * 9 + k, 6) * 7.99)], C.bone, v > 0.5 ? 0.25 : 0.05), 0.66), mat: MAT.paper, rim: 0.5 }, add(X, Y, ti), add(Y, X, -ti));
      x += w;
      k++;
    }
  }
  // Doors with old glass in them: every one swings open, and then they shut.
  const open = clamp(0.16 + 0.05 * sin(t * 1.1) + 1.0 * m.up + 0.95 * m.cast) * (1 - clamp(m.hit)) * (1 - gd);
  for (const q of [-1, 1]) {
    const ang = open * 1.75;
    const c = cos(ang);
    const e = sin(ang);
    /** d out from the hinge along the door. */
    const dr = (d: number, y: number, o = 0): P3 => at(q * (W - d * c) + q * o * e, y, D + 0.03 + d * e + o * c);
    const DX = add(mul(X, -q * c) as P3, Z, e);
    for (const [d, w] of [[0.03, 0.03], [W - 0.03, 0.028]]) g.box(dr(d, H / 2), [w, H / 2 - 0.03, 0.018], s, DX, Y);
    for (const y of [0.06, H * 0.5, H - 0.06]) g.box(dr(W / 2, y), [W / 2 - 0.05, 0.03, 0.016], s, DX, Y);
    for (let i = 0; i < 2; i++) g.strip([dr(0.12 + 0.05 * i, 0.2 + H * 0.5 * i), dr(0.3 + 0.03 * i, 0.55 + H * 0.5 * i)], 0.022, DX, { c: mul(C.frost, 0.9), mat: MAT.glass, glow: 0.25, rim: 0 });
    g.ball(dr(W - 0.04, H * 0.47, 0.03), 0.026, { c: C.gold, mat: MAT.metal, seg: 5, glow: 0.15 });
  }
  // Two reading lamps at the cornice: they are what it sees by.
  for (const q of [-1, 1]) {
    const o = at(q * 0.2, H + 0.03, D + 0.1);
    g.ball(o, [0.04, 0.036, 0.028], { c: mul(C.gold, 1.5), mat: MAT.wax, glow: 1.0 + 0.7 * m.up, seg: 6, rim: 0 });
  }
  // It has fallen open: pages, going in.
  if (spill > 0.04) for (let i = 0; i < 14; i++) {
    const life = frac(t * 0.8 + rnd(i, 7));
    const k = 1 - life;
    const o = at((rnd(i, 8) - 0.5) * 0.7, H * (0.2 + 0.6 * rnd(i, 9)), D);
    const z = bloom(life) * spill;
    fleck(g, add(o, [(rnd(i, 10) - 0.2) * 0.8 * k, 0.25 * sin(i * 2 + life * 5) * k, 0.75 * k]), 0.075 * z, 0.1 * z, mul(C.paper, 0.95), MAT.paper, 0.5, i + life * 6);
  }
  if (m.hit > 0.1) for (let i = 0; i < 8; i++) {
    const life = frac(t * 1.3 + rnd(i, 11));
    fleck(g, at((rnd(i, 12) - 0.5) * 1.1, H * rnd(i, 13), D + 0.1 + 0.3 * life), 0.03 * bloom(life), 0.03 * bloom(life), C.dust, MAT.earth, 0.3, i);
  }
  g.light(at(0, H * 0.75, 0.55), 1.4, mul(C.gold, 0.5 + 0.5 * m.up));
};

// ---------------------------------------------------------------- the Ink-scribe

/** One of Ottilie Quaire's clerks. It has you down as arriving. */
const inkscribe: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.5);
  const busy = (1 - max(m.up, m.cast)) * (1 - gd);
  const lean = 0.09 + 0.012 * sin(t * 0.9) + 0.03 * m.up + 0.1 * m.hit;
  const at = (y: number): P3 => [lean * (y / 1.4) ** 1.7, y, 0.01 * sin(t * 0.8)];
  const gownC = (u: number, v: number): RGB => {
    // A bone facing goes all the way down the front of it.
    if (abs(u - 0.41) < 0.05 || abs(u - 0.07) < 0.04) return mul(mixc(C.bone, C.paper, 0.4), lerp(0.85, 0.6, v));
    return mul(mixc(C.slate, C.lilac, 0.12 + 0.12 * sin(u * 27)), lerp(0.85, 0.42, ramp(0.4, 1, v)));
  };
  g.tube([at(1.38), at(1.33), at(1.2), at(0.95), at(0.6), at(0.25), [0.0, 0.02, 0]], [[0.05, 0.07], [0.12, 0.185], [0.14, 0.2], [0.13, 0.165], [0.17, 0.2], [0.22, 0.26], [0.27, 0.33]], { c: gownC, mat: MAT.cloth, seg: 22, fold: 0.15, folds: 9, rim: 1.5 }, false);
  // The hem has gone to ink, and the ink has gone where it likes.
  g.tube([[0.02, 0.035, 0.02], [0.02, 0.012, 0.02], [0.02, 0.002, 0.02]], [0.24, 0.36 + 0.02 * sin(t * 0.7), 0.43 + 0.03 * sin(t * 0.7)], { c: mul(C.slate, 0.55), mat: MAT.wax, seg: 14, fold: 0.18, folds: 5, rim: 1.6 }, false);
  // The collar: starched, and rather high.
  g.tube([at(1.3), add(at(1.38), [0.0, 0, 0]), add(at(1.47), [-0.01, 0, 0])], [[0.12, 0.17], [0.1, 0.12], [0.135, 0.15]], { c: mul(C.paper, 0.95), mat: MAT.paper, seg: 14, rim: 0.7, fold: 0.05, folds: 7 }, false);
  const hd = add(at(1.42), [0.06, 0.16 - 0.03 * m.hit, 0]);
  const T = tipped(hd, -0.35 + 0.12 * m.up - 0.08 * m.hit + 0.4 * m.cast + 0.02 * sin(t * 4.2) * busy);
  // A hood with only dark in it, a pair of spectacles, and what there is behind them.
  g.ball(T(-0.02, 0.0), [0.135, 0.158, 0.128], { c: (_u, v) => mul(mixc(C.slate, C.lilac, 0.2), 0.85 - 0.2 * v), mat: MAT.cloth, seg: 14, rim: 1.6 }, (n) => n[0] * 0.92 - n[1] * 0.2 < 0.62);
  g.ball(T(0.0, -0.005), [0.095, 0.12, 0.095], { c: mul(C.ink, 0.8), mat: MAT.wax, seg: 9, rim: 0.5 });
  hoop(g, (q) => T(0.085 + 0.015 * cos(q), cos(q) * 0.145 + 0.01, sin(q) * 0.105), 16, 0.012, { c: C.bone, mat: MAT.cloth, seg: 5 });
  for (const s of [-1, 1]) {
    hoop(g, (q) => T(0.108, 0.012 + cos(q) * 0.032, s * 0.04 + sin(q) * 0.03), 10, 0.0055, { c: C.gold, mat: MAT.metal, glow: 0.25, seg: 4 });
    g.ball(T(0.1, 0.008, s * 0.04), [0.007, 0.013, 0.013], { c: mul(C.paper, 1.6), mat: MAT.wax, glow: 1.2, seg: 5, rim: 0 });
  }
  // The register, open on its left arm.
  const bk: P3 = [0.33 + lean + 0.03 * m.hit - 0.02 * gd, 1.0 + 0.012 * sin(t * 0.9) + 0.18 * gd, -0.08 + 0.09 * gd];
  const bt = 0.42 + 0.85 * gd;
  const B = (f: number, w: number, up = 0): P3 => [bk[0] + f * cos(bt) - up * sin(bt), bk[1] + f * sin(bt) + up * cos(bt), bk[2] + w];
  for (const s of [-1, 1]) {
    g.box(B(0, s * 0.125, -0.014 + 0.012), [0.155, 0.008, 0.125], { c: mul(C.plum, 0.8), mat: MAT.coat }, [cos(bt), sin(bt), 0], [-sin(bt), cos(bt), 0.12 * s]);
    sheet(g, (u, v) => B(lerp(-0.14, 0.14, v), s * lerp(0.004, 0.235, u), 0.022 + 0.02 * bloom(u)), 6, 6, { c: (u, v) => (sin(v * 44) > 0 && u > 0.12 && u < 0.62 + 0.3 * rnd(Math.floor(v * 7), s + 3) ? mixc(C.bone, C.slate, 0.75) : mul(C.paper, 0.95)), mat: MAT.paper, glow: 0.12, rim: 0.2 });
  }
  g.arm(add(at(1.27), [0, 0, -0.18]), B(-0.02, -0.06, -0.05), { c: mul(mixc(C.slate, C.lilac, 0.15), 0.8), mat: MAT.cloth, rim: 1.4 }, { cuff: 0.04, r: 0.058, palm: 0.036, skin: mul(C.bone, 0.75) });
  // The inkwell on its belt.
  const well: P3 = [at(0.9)[0] + 0.12, 0.88, 0.21];
  g.tube([add(well, [0, -0.05, 0]), add(well, [0, -0.02, 0]), add(well, [0, 0.025, 0]), add(well, [0, 0.04, 0])], [0.038, 0.052, 0.034, 0.042], { c: mul(C.frost, 0.7), mat: MAT.glass, seg: 8, glow: 0.1 });
  g.ball(add(well, [0, 0.038, 0]), [0.03, 0.008, 0.03], { c: mul(C.ink, 0.4), mat: MAT.wax, seg: 6, rim: 0 });
  // The quill. It is always going, a line and back again; it dips; and then it writes you down.
  const ln = frac(t * 0.42);
  // (Down a line, or back to the top of the page, as the hand comes back across.)
  const row = Math.floor(t * 0.42) % 4;
  const wr: P3 = B(0.1 - 0.05 * lerp(row, (row + 1) % 4, ramp(0.85, 1, ln)), lerp(0.03, 0.2, smooth(ln < 0.85 ? ln / 0.85 : (1 - ln) / 0.15)), 0.06 + 0.012 * sin(t * 19) * busy);
  const dip: P3 = add(well, [0.0, 0.06 + 0.02 * sin(t * 9), 0]);
  const thr: P3 = [0.95, 1.12 + 0.06 * sin(t * 9), 0.12];
  const cut = frac(t * 0.8);
  const cr = cut < 0.85 ? cut / 0.85 : (1 - cut) / 0.15;
  const crs: P3 = [0.72, lerp(1.5, 0.95, cr), lerp(-0.1, 0.4, cr)];
  let nib = mix3(wr, dip, clamp(m.up));
  nib = mix3(nib, thr, clamp(m.hit));
  nib = mix3(nib, crs, clamp(m.cast));
  nib = mix3(nib, [0.5, 1.28, 0.24], 0.7 * gd);
  const qv = 0.12 - 0.5 * m.hit + 0.15 * m.up;
  const hand = add(nib, [-0.05, 0.065, 0.02]);
  const plume = (v: number): P3 => add(nib, [(-0.24 + qv * 0.3) * v - 0.1 * v * v, 0.52 * v - 0.06 * v * v, 0.03 * sin(v * 4)]);
  g.tube(line(6, plume), [0.004, 0.008, 0.008, 0.007, 0.006, 0.004, 0.002], { c: C.paper, mat: MAT.stone, seg: 4 });
  for (const s of [-1, 1]) g.strip(line(6, (v) => add(plume(0.24 + 0.76 * v), [s * 0.036 * bloom(v * 0.9 + 0.08) + 0.012, 0.012 * s + 0.006 * sin(t * 3 + v * 8), 0])), [0.01, 0.07, 0.085, 0.08, 0.07, 0.045, 0.004], [1, 0.45, 0], { c: (_u, v) => mixc(C.paper, C.lilac, 0.35 * v), mat: MAT.hair, glow: 0.12 });
  g.arm(add(at(1.27), [0, 0, 0.18]), hand, { c: mul(mixc(C.slate, C.lilac, 0.15), 0.85), mat: MAT.cloth, rim: 1.4 }, { cuff: 0.045, r: 0.058, palm: 0.034, skin: mul(C.bone, 0.8) });
  hoop(g, (q) => add(hand, [-0.045 + 0.01 * cos(q), 0.03 + 0.045 * cos(q), 0.05 * sin(q)]), 8, 0.013, { c: C.paper, mat: MAT.paper, seg: 4 });
  // What it writes stays on the air: names; or one line, straight through.
  if (m.hit > 0.05) g.strip(line(14, (v) => add(thr, [-0.05 + 0.02 * v, 0.1 - 0.16 * v + 0.06 * sin(v * 26 + t * 5) * (1 - v * 0.4), -0.28 + 0.55 * v])), 0.03 * clamp(m.hit), [0, 1, 0], { c: mul(C.lilac, 1.3), mat: MAT.script, glow: 1.0 * clamp(m.hit), rim: 0 });
  if (m.cast > 0.04) {
    const k = clamp(m.build * 1.4);
    for (let i = 0; i < 2; i++) g.strip([[0.8, 1.55 - 0.03 * i, -0.2 + 0.05 * i], mix3([0.8, 1.55, -0.2 + 0.05 * i], [0.86, 0.85, 0.5], 0.5 * k), mix3([0.8, 1.55, -0.2 + 0.05 * i], [0.86, 0.85, 0.5], k)], [0.01, 0.05 * m.cast + 0.002, 0.006], [0, 0.7, 0.7], { c: mul(C.rose, 1.5), mat: MAT.wax, glow: 1.2 * m.cast, rim: 0 });
  }
  for (let i = 0; i < 5; i++) {
    const life = frac(t * 0.7 + i * 0.2);
    const z = bloom(life);
    g.ball([nib[0] + 0.01 * i, max(0, nib[1] - life * life * 1.1), nib[2]], [0.007 * z, 0.018 * z, 0.007 * z], { c: mul(C.lilac, 0.6), mat: MAT.wax, seg: 4, rim: 1.4 });
  }
};

// ---------------------------------------------------------------- the Censorling

/** What came off the Censor: a scrap of the record with its own shears, struck through from top to bottom. */
const censorling: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.5 - 0.15 * m.up);
  const hop = 0.03 * abs(sin(wind(5, 2.6, a))) * (1 - gd);
  const lean = 0.06 * sin(t * 1.2) - 0.16 * m.up + 0.36 * m.hit + 0.1 * m.cast - 0.06 * gd;
  const at = (y: number): P3 => [lean * (y / 1.1) ** 1.6 + 0.03 * sin(y * 5 - t * 2) * (1 - gd), y + hop, 0.02 * sin(y * 4 + t * 1.6)];
  // A curl of paper, stood on end; the black bars go all the way round it.
  const bars = (u: number, v: number): RGB => {
    const row = Math.floor(v * 11.99);
    const f = frac(v * 11.99);
    const x = Math.floor(u * 14);
    if (f > 0.2 && f < 0.86 && rnd(row * 3 + Math.floor(x / (2 + (row % 3))), 5) > 0.3) return mul(C.slate, 0.2);
    return f > 0.2 && f < 0.86 && x % 4 ? mixc(C.bone, C.slate, 0.35) : mul(C.paper, 0.86);
  };
  const Y0 = 0.1;
  const Y1 = 1.13;
  sheet(g, (u, v) => {
    const y = lerp(Y1, Y0, v);
    const c = at(y);
    const q = -0.7 + u * (TAU * 1.12);
    const r = (0.16 + 0.05 * v + 0.012 * sin(v * 9 + t * 1.5)) * (1 + 0.16 * u) * (1 + 0.1 * gd);
    return [c[0] + cos(q) * r, c[1] + 0.025 * sin(u * 5), c[2] + sin(q) * r * 1.12];
  }, 22, 24, { c: bars, mat: MAT.paper, rim: 0.8, glow: 0.06 });
  g.tube([at(Y1 - 0.06), at(0.6), at(Y0)], [0.13, 0.15, 0.17], { c: mul(C.slate, 0.4), mat: MAT.wax, seg: 9, rim: 1 }, false);
  // It stands in the ink it was, on more or less feet.
  g.tube([[0, 0.17 + hop, 0], [0, 0.08, 0], [0, 0.02, 0], [0, 0.002, 0]], [0.15, 0.21, 0.3 + 0.03 * sin(t * 2.6), 0.38 + 0.03 * sin(t * 2.6)], { c: mul(C.slate, 0.6), mat: MAT.wax, seg: 13, fold: 0.2, folds: 5, rim: 1.9 }, false);
  for (let i = 0; i < 6; i++) {
    const q = i * 1.05 + 0.2;
    const L = 0.18 + 0.1 * sin(t * 1.3 + i * 2);
    const o = at(0.75 - 0.1 * i);
    g.tube([add(o, [cos(q) * 0.2, 0, sin(q) * 0.22]), add(o, [cos(q) * 0.215, -L * 0.7, sin(q) * 0.235]), add(o, [cos(q) * 0.21, -L, sin(q) * 0.23])], [0.012, 0.014, 0.022], { c: mul(C.slate, 0.55), mat: MAT.wax, seg: 5, rim: 1.8 });
  }
  // An ember of a mouth at the pin, and the two blades that are the rest of its face.
  const pin = add(at(Y1), [0.06 + 0.05 * m.hit, 0.1, 0.0]);
  const tilt = 1.36 - 0.1 * m.up - 1.28 * clamp(m.hit) - 0.55 * m.cast + 0.25 * gd + 0.05 * sin(t * 1.7);
  const snip = 0.5 + 0.5 * sin(t * 2.2);
  const open = clamp(0.2 + 0.1 * snip + 0.62 * m.up + 0.45 * m.cast * (0.5 + 0.5 * sin(t * 7)) + 0.1 * gd) * (1 - 0.93 * clamp(m.hit));
  g.tube([at(Y1 - 0.1), at(Y1), pin], [0.13, 0.085, 0.05], { c: mul(C.slate, 0.55), mat: MAT.wax, seg: 9, rim: 1.8 });
  for (const s of [-1, 1]) {
    const q = tilt + s * open * 0.72;
    const B = tipped(pin, q);
    const z = s * 0.014;
    const edge = -s;
    // Blade: a spine, a hollow face and a bright edge.
    g.tube([B(-0.03, 0.01 * s, z), B(0.1, 0.022 * s, z), B(0.3, 0.02 * s, z), B(0.54, 0.0, z)], [[0.035, 0.011], [0.04, 0.012], [0.028, 0.01], [0.002, 0.002]], { c: (u, v) => mul(mixc(C.dust, C.frost, 0.35 + 0.5 * v + 0.2 * sin(u * 9)), 1.05), mat: MAT.metal, seg: 8, rim: 1.5 });
    g.strip([B(0.04, 0.045 * edge * 0.3, z + 0.012), B(0.28, 0.018 * edge * 0.4, z + 0.012), B(0.54, 0, z)], [0.004, 0.011, 0.003], [-sin(q), cos(q), 0], { c: mul(C.paper, 1.2), mat: MAT.metal, glow: 0.55, rim: 0 });
    // The bows of the handles, held down the sides like arms.
    const R = tipped(pin, q + Math.PI);
    const bw = R(0.2, -0.05 * s, z + 0.03);
    g.tube([R(0.0, 0, z), R(0.09, -0.02 * s, z + 0.02), R(0.13, -0.035 * s, z + 0.03)], [0.022, 0.017, 0.016], { c: mul(C.dust, 1.0), mat: MAT.metal, seg: 6 });
    hoop(g, (e) => [bw[0] + cos(e) * 0.062, bw[1] + sin(e) * 0.078, bw[2] + 0.15 * s * 0.2], 12, 0.0155, { c: mul(C.dust, 1.1), mat: MAT.metal, seg: 5 });
  }
  g.ball(add(pin, [0.012, 0, 0.03]), [0.034, 0.034, 0.022], { c: mul(C.ember, 1.6), mat: MAT.wax, glow: 1.2 + 0.5 * m.up, seg: 7, rim: 0 });
  // The word it has got, cut down the middle; the halves go their own ways.
  if (m.cast > 0.04 || m.hit > 0.06) {
    const k = max(m.cast, clamp(m.hit));
    const o = tipped(pin, tilt)(0.6, 0);
    for (const s of [-1, 1]) {
      const d = 0.04 + 0.12 * k * frac(t * 0.8);
      const f = 1 - 0.85 * frac(t * 0.8);
      sheet(g, (u, v) => [o[0] + 0.02 + lerp(-0.045, 0.045, v) * 0.2, o[1] + lerp(0.055, -0.055, v) - 0.14 * (1 - f) + s * (u - 0.5) * 0.06 * (1 - f), o[2] + s * (d + u * 0.19)], 5, 2, { c: (u, v) => mul(v < 0.75 && v > 0.2 && Math.floor(u * 9) % 3 ? C.ember : C.gold, 1.2 * f), mat: MAT.script, glow: 0.9 * k * f, rim: 0 });
    }
  }
};

// ---------------------------------------------------------------- the Index-crawler

/** Card drawers, a long run of them, on a great many legs. It has you under several headings. */
const indexcrawler: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.34);
  const run = wind(5, 3.2 + 3 * m.up + 3 * m.hit, a);
  const N = 8;
  const go = 0.3 * m.hit - 0.12 * m.up;
  const tight = 1 - 0.2 * m.up - 0.24 * gd + 0.1 * m.hit;
  const seg = (i: number): P3 => {
    const v = i / (N - 1);
    const rear = ramp(0.5, 1, v) * (0.24 * m.up + 0.3 * m.cast + 0.06) - 0.03 * m.hit * v;
    return [lerp(-0.96, 0.82, v) * tight + go * (0.3 + 0.7 * v), 0.3 + 0.045 * sin(run * 0.8 - i * 0.95) + rear + 0.1 * gd * bloom(v), 0.09 * sin(run * 0.4 - i * 0.8) * (1 - gd) + 0.3 * gd * sin(v * 3.1)];
  };
  const at = Array.from({ length: N }, (_, i) => seg(i));
  // The riffle goes along it from the tail, and stops at a card.
  const flip = (i: number, k: number): number => {
    const w = frac(t * (0.28 + 0.0 * k) - (i + k / 7) / N);
    return max(bloom(clamp(1 - w * 5)), m.up * (0.5 + 0.5 * sin(t * 24 - i * 1.4 - k * 0.8)));
  };
  for (let i = 0; i < N; i++) {
    const c = at[i];
    const p = at[max(0, i - 1)];
    const q = at[min(N - 1, i + 1)];
    const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1;
    const X: P3 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L, (q[2] - p[2]) / L];
    const Y: P3 = [-X[1], X[0], 0];
    const Z: P3 = [-X[2], 0, X[0]];
    const o = (f: number, y: number, z: number): P3 => add(add(add(c, X, f), Y, y), Z, z);
    const oak = mul(mixc(C.brass, C.bone, 0.74 + 0.16 * (i % 2)), 0.78);
    g.box(c, [0.112, 0.095, 0.155], { c: (_u, v) => mul(oak, 0.75 + 0.4 * v), mat: MAT.wood, rim: 0.7 }, X, Y);
    // The label in its brass holder, on the side toward us.
    g.box(o(0, 0.015, 0.16), [0.062, 0.034, 0.005], { c: C.gold, mat: MAT.metal }, X, Y);
    g.box(o(0, 0.015, 0.166), [0.05, 0.023, 0.004], { c: (u) => (Math.floor(u * 3) % 2 ? C.paper : mixc(C.paper, C.slate, 0.5)), mat: MAT.script, glow: 0.16 }, X, Y);
    g.ball(o(0, -0.048, 0.166), [0.014, 0.014, 0.014], { c: C.brass, mat: MAT.metal, seg: 4 });
    // Its cards.
    const n = 5;
    for (let k = 0; k < n; k++) {
      const fl = flip(i, k);
      const f = -0.085 + k * 0.043;
      const h = 0.105 + 0.03 * rnd(i * 5 + k, 1) + 0.055 * fl + 0.03 * gd;
      const ti = -0.25 + 0.75 * fl - 0.3 * m.hit;
      const hot = (i * 5 + k) % 11 === 4;
      const b0 = o(f, 0.085, 0);
      const b1 = add(add(b0, X, sin(ti) * h), Y, cos(ti) * h);
      g.strip([b0, mix3(b0, b1, 0.5), b1], 0.25, Z, { c: (_u, v) => (v > 0.7 && hot ? mul(C.ember, 1.2) : v > 0.3 && v < 0.7 ? mixc(C.paper, C.slate, 0.35) : mul(C.paper, 0.95)), mat: MAT.paper, glow: 0.12 + 0.3 * fl + (hot ? 0.3 : 0) });
    }
    // Two legs to a drawer, brass, jointed like a pair of compasses.
    for (const s of [-1, 1]) {
      const ph = run * 1.6 - i * 0.9 + (s > 0 ? 0 : 3.14);
      const up = 0.055 * max(0, cos(ph)) * (1 - gd);
      const hip = o(0, -0.07, s * 0.14);
      const foot: P3 = [c[0] + 0.05 * sin(ph) + 0.01, up + 0.3 * max(0, c[1] - 0.45), c[2] + s * 0.31];
      const kn: P3 = [lerp(hip[0], foot[0], 0.5), max(hip[1], foot[1]) + 0.055, lerp(hip[2], foot[2], 0.62)];
      g.tube([hip, kn, foot], [0.017, 0.016, 0.004], { c: mul(C.brass, 0.95), mat: MAT.metal, seg: 5, rim: 1 });
    }
  }
  // The front drawer stands out like a jaw. It has two pulls for eyes and it has found the card.
  const h = at[N - 1];
  const H = tipped(add(h, [0.13, 0.035, 0]), 0.1 + 0.5 * m.up + 0.45 * m.cast - 0.15 * m.hit);
  const jaw = 0.1 + 0.5 * max(clamp(m.hit), m.cast * 0.7) + 0.05 * sin(t * 2);
  g.box(H(0.09, 0.03), [0.13, 0.075, 0.16], { c: (_u, v) => mul(mixc(C.brass, C.bone, 0.75), 0.62 + 0.35 * v), mat: MAT.wood, rim: 0.8 }, [cos(0.1), sin(0.1), 0], [-sin(0.1), cos(0.1), 0]);
  const J = tipped(H(-0.03, -0.055), 0.1 - jaw);
  g.box(J(0.13, -0.025), [0.14, 0.022, 0.15], { c: mul(mixc(C.brass, C.bone, 0.3), 0.7), mat: MAT.wood, rim: 0.7 }, [cos(0.1 - jaw), sin(0.1 - jaw), 0], [-sin(0.1 - jaw), cos(0.1 - jaw), 0]);
  for (let i = 0; i < 6; i++) g.strip([H(0.21, -0.042, -0.12 + i * 0.048), H(0.215, -0.085 - 0.03 * jaw, -0.12 + i * 0.048)], [0.034, 0.012], [0, 0, 1], { c: C.paper, mat: MAT.paper, glow: 0.2 });
  for (const s of [-1, 1]) {
    hoop(g, (q) => H(0.228, 0.045 + cos(q) * 0.03, s * 0.075 + sin(q) * 0.034), 8, 0.007, { c: C.gold, mat: MAT.metal, seg: 4, glow: 0.2 });
    g.ball(H(0.224, 0.045, s * 0.075), [0.012, 0.02, 0.024], { c: mul(C.ember, 1.7), mat: MAT.wax, glow: 1.2 + 0.7 * m.up, seg: 5, rim: 0 });
  }
  // Two long feelers, that are bookmarks.
  for (const s of [-1, 1]) g.strip(line(6, (v) => H(0.18 + 0.32 * v, 0.1 + 0.26 * v - 0.2 * v * v + 0.03 * sin(t * 3 - v * 4 + s), s * (0.07 + 0.16 * v))), [0.022, 0.022, 0.022, 0.022, 0.022, 0.03, 0.002], [0, 0.5, s], { c: mul(C.rose, 1.0), mat: MAT.cloth, glow: 0.15 });
  // Cross-reference: a red thread from this card to that one, and to that one.
  if (m.cast > 0.04) {
    const pin = (i: number): P3 => (i % 2 ? add(at[(i * 3) % N], [0, 0.32 + 0.1 * rnd(i, 7), 0.05]) : [0.55 + 0.32 * rnd(i, 8) + 0.1 * i, 0.5 + 0.55 * rnd(i, 9), (rnd(i, 10) - 0.5) * 0.6]);
    for (let i = 0; i < 6; i++) {
      const k = clamp(m.build * 7 - i);
      if (k < 0.02) continue;
      const p0 = pin(i);
      g.rod([p0, mix3(p0, pin(i + 1), k)], 0.006 * m.cast, { c: mul(C.ember, 1.5), mat: MAT.cloth, glow: 1.0 });
      fleck(g, p0, 0.1 * m.cast, 0.075 * m.cast, C.paper, MAT.script, 0.8, 0.3 * sin(i * 2 + t));
    }
  }
};

// ---------------------------------------------------------------- the Margin-ghost

/** A note somebody made beside a line they could not agree with. The book is gone. The note goes on. */
const marginghost: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.42);
  const bob = 0.035 * sin(t * 1.2);
  const lean = 0.06 * sin(t * 0.7) - 0.08 * m.up + 0.28 * m.hit;
  const O: P3 = [0.02 + 0.1 * m.hit, 0.1 + bob, 0];
  const N = 10;
  const wide = (v: number): number => (v < 0.3 ? lerp(0.13, 0.31, smooth(v / 0.3)) : lerp(0.31, 0.24, (v - 0.3) / 0.7)) * (1 - 0.16 * gd);
  // Inside the lines, the dark of whoever it was: you do not see the field through it.
  g.tube(line(8, (v) => [O[0] + lean * (1 - v) + 0.045 * sin(t * 1.7 - v * 5.8) * (0.3 + v), O[1] + lerp(0.95, 0.1, v), 0]), line(8, (v) => [wide(v) * (v < 0.05 ? 0.5 : v > 0.95 ? 0.7 : 0.84), 0, 0]).map((q) => q[0]), { c: (_u, v) => mul(mixc(C.ink, C.plum, 0.12 + 0.2 * v), 0.9), mat: MAT.cloth, seg: 12, rim: 1.8, fold: 0.1, folds: 7 });
  // Ten lines in a quick hand, one under another, that keep the shape of whoever was leaning over the page.
  for (let i = 0; i < N; i++) {
    const v = i / (N - 1);
    const y = O[1] + lerp(0.92, 0.06, v);
    const w = wide(v) * (0.82 + 0.3 * rnd(i, 1)) + 0.05 * v * sin(t * 2.2 - i * 0.9);
    const cx = O[0] + lean * (1 - v) + 0.045 * sin(t * 1.7 - i * 0.65) * (0.3 + v);
    const q0 = -0.55 + 0.4 * rnd(i, 2);
    const q1 = q0 + 3.5 + 0.7 * rnd(i, 3);
    const n = 15;
    const hot = i === 4 || i === 7 ? m.up : 0;
    g.strip(line(n, (k) => {
      const q = lerp(q0, q1, k);
      const s = sin(k * 47 + i * 5) * 0.012 + sin(k * 21 + i * 3) * 0.009;
      return [cx + cos(q) * w, y + s + 0.012 * sin(q * 2 + t), sin(q) * w * 0.85];
    }), line(n, (k) => [0.052 * (0.55 + 0.45 * abs(sin(k * 31 + i * 2))) * min(1, (1 - k) * 8, k * 12 + 0.2), 0, 0]).map((e) => e[0]), [0, 1, 0], { c: (_u, k) => mul(mixc(i % 3 === 1 ? C.lilac : C.bone, C.lilac, k * 0.6), 1.05 + 0.5 * hot), mat: MAT.script, glow: 0.3 + 0.12 * sin(t * 2 + i) + 0.7 * hot, rim: 0, g: 1.35 });
  }
  // Under those, thin loops going down: the tails of its letters.
  for (let i = 0; i < 6; i++) {
    const q = -0.3 + i * 0.62;
    g.tube(line(6, (v) => [O[0] + cos(q) * 0.23 + 0.05 * sin(v * 5 + t * 2 + i) * v - a.wind * 0.12 * v, O[1] + 0.09 - (0.14 + 0.1 * rnd(i, 4)) * v, sin(q) * 0.2 + 0.03 * sin(v * 7 + i) * v]), [0.009, 0.011, 0.008, 0.01, 0.006, 0.007, 0.001], { c: mul(C.lilac, 1.0), mat: MAT.wax, seg: 4, glow: 0.35, rim: 0 }, false);
  }
  // Two blots, and one eyebrow, raised.
  for (const s of [-1, 1]) {
    const e: P3 = [O[0] + lean * 0.9 + 0.205 - 0.075 * max(0, s), O[1] + 0.79, 0.135 + s * 0.075];
    g.ball(e, [0.034, 0.046, 0.04], { c: mul(C.lilac, 0.4), mat: MAT.wax, seg: 7, rim: 1.6, glow: 0.05 });
    g.ball(add(e, [0.024, 0.014, 0.024]), 0.012, { c: mul(C.paper, 1.8), mat: MAT.wax, glow: 1.4, seg: 4, rim: 0 });
    const br = s > 0 ? 0.07 + 0.045 * m.up + 0.02 * m.hit : 0.052;
    g.strip([add(e, [0.012, br - 0.012, -0.05]), add(e, [0.02, br + 0.008, 0]), add(e, [0.012, br + (s > 0 ? 0.012 : -0.012), 0.05])], [0.004, 0.016, 0.004], [0, 1, 0], { c: C.paper, mat: MAT.wax, glow: 0.6, rim: 0 });
  }
  // The bracket it was written beside.
  const X = O[0] - 0.36 + 0.02 * sin(t * 0.9);
  g.tube(line(16, (v) => {
    const y = O[1] + lerp(0.95, 0.02, v);
    const k = abs(v - 0.5) * 2;
    return [X + 0.06 * (k > 0.86 ? (k - 0.86) * 7 : 0) - 0.055 * max(0, 1 - k * 7) + lean * (1 - v) * 0.8, y, 0.1];
  }), line(16, (v) => [0.007 + 0.009 * bloom(abs(v - 0.5) * 2), 0, 0]).map((e) => e[0]), { c: mul(C.rose, 1.15), mat: MAT.wax, seg: 5, glow: 0.5, rim: 0 }, false);
  // A printer's hand, with a cuff, to point with. It has a great deal to point at.
  const P: P3 = [O[0] + 0.36 + 0.5 * clamp(m.hit) - 0.08 * m.up - 0.1 * gd, O[1] + 0.46 + 0.02 * sin(t * 1.9) + 0.12 * m.up + 0.06 * m.cast + 0.14 * gd, 0.24 - 0.12 * clamp(m.hit) - 0.06 * gd];
  const H = tipped(P, 0.1 + 1.25 * m.up * 0.7 - 0.1 * m.hit + 1.35 * gd);
  g.tube([H(-0.17, 0), H(-0.12, 0), H(-0.05, 0)], [[0.055, 0.045], [0.052, 0.042], [0.044, 0.036]], { c: (u) => (sin(u * 38) > 0.2 ? mul(C.lilac, 0.9) : C.bone), mat: MAT.cloth, seg: 8, glow: 0.12 });
  g.ball(H(0, 0), [0.056, 0.05, 0.036], { c: C.bone, mat: MAT.skin, seg: 7, glow: 0.15 });
  g.tube([H(0.03, 0.02), H(0.1, 0.024), H(0.18, 0.018)], [0.017, 0.015, 0.009], { c: C.paper, mat: MAT.skin, seg: 6, glow: 0.2 });
  for (let i = 0; i < 3; i++) g.ball(H(0.045 - 0.008 * i, 0.0 - 0.02 * i, 0.012), [0.022, 0.012, 0.018], { c: mul(C.bone, 0.9), mat: MAT.skin, seg: 5, glow: 0.12 });
  // It underlines. It underlines it again.
  const ul = max(m.up, 0.8 * m.hit);
  if (ul > 0.04) for (let i = 0; i < 2; i++) {
    const k = clamp(ul * 2.2 - i * 0.7);
    if (k > 0.02) g.strip(line(8, (v) => [lerp(O[0] - 0.3, O[0] + 0.52, v * k), O[1] + 0.02 - 0.055 * i + 0.012 * sin(v * 9 + i), 0.3]), [0.004, 0.018, 0.024, 0.022, 0.024, 0.02, 0.022, 0.016, 0.003], [0, 1, 0], { c: mul(C.rose, 1.5), mat: MAT.wax, glow: 1.1 * ul, rim: 0 });
  }
  // And, sic: square brackets, shut on somebody.
  if (m.cast > 0.03) for (const s of [-1, 1]) {
    const x = 0.78 + s * lerp(0.6, 0.2, clamp(m.build * 1.2));
    const y = O[1] + 0.42;
    g.tube([[x - s * 0.08, y + 0.3, 0.12], [x, y + 0.3, 0.12], [x, y, 0.12], [x, y - 0.3, 0.12], [x - s * 0.08, y - 0.3, 0.12]], [0.016 * m.cast + 0.001], { c: mul(C.lilac, 1.4), mat: MAT.wax, seg: 5, glow: 1.0 * m.cast, rim: 0 }, false);
  }
  g.light([O[0] + 0.15, O[1] + 0.5, 0.45], 1.2, mul(C.lilac, 0.55 + 0.4 * m.up));
};

// ---------------------------------------------------------------- the Clapperjaw

/** What rang inside the bells of the Bellwold, let go of, and gone to four legs. */
const clapperhound: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const gd = guarding(a);
  g.turn(0.34);
  const step = wind(5, 3.6, a);
  const rear = 0.62 * m.up - 0.1 * m.hit + 0.18 * m.cast - 0.06 * gd;
  const go = 0.32 * m.hit - 0.08 * m.up;
  const iron = (u: number, v: number): RGB => mul(mixc(mixc(C.dust, C.bone, 0.3 + 0.3 * sin(u * 11 + v * 7)), C.ember, 0.22 * max(0, sin(u * 29 + v * 31))), 0.78);
  const s: Skin = { c: iron, mat: MAT.metal, rim: 1.5 };
  const B = tipped([-0.36 + go * 0.6, 0.62 - 0.07 * gd, 0], rear);
  // Its back is the great clapper of something: a flight, a shank and a ball, on its side.
  g.tube([B(-0.17, 0.02), B(-0.1, 0.03), B(0.02, 0.02), B(0.2, 0.03), B(0.42, 0.04), B(0.55, 0.05), B(0.68, 0.05), B(0.8, 0.06)], [0.04, 0.11, 0.135, 0.085, 0.09, 0.15, 0.17, 0.085], { ...s, seg: 11 });
  for (const f of [0.1, 0.33]) hoop(g, (q) => B(f, 0.026 + cos(q) * 0.105, sin(q) * 0.105), 10, 0.021, { c: mul(C.gold, 0.8), mat: MAT.metal, seg: 4 });
  // Rivets, and a saddle of old strap.
  for (let i = 0; i < 5; i++) g.ball(B(-0.02 + 0.16 * i, 0.12 + 0.03 * sin(i * 1.9), 0.06), 0.017, { c: C.bone, mat: MAT.metal, seg: 4 });
  // Legs: four clappers hung from their eyes, and it comes down on the balls of them.
  for (let i = 0; i < 4; i++) {
    const front = i > 1;
    const q = i % 2 ? 1 : -1;
    const hip = B(front ? 0.62 : 0.0, -0.05, q * 0.13);
    const lift = 0.07 * max(0, sin(step + i * 1.65)) * (1 - gd) * (front ? 1 - m.up : 1);
    const ground: P3 = [hip[0] + (front ? 0.06 + 0.16 * m.hit + 0.06 * gd : -0.05 - 0.12 * m.hit - 0.05 * gd) + 0.05 * sin(step + i * 1.65 + 1.5) * (1 - gd), 0.055 + lift, q * (0.14 + 0.03 * gd)];
    const pawing: P3 = [hip[0] + 0.24 + 0.03 * q, hip[1] - 0.24 + 0.05 * sin(t * 6 + q), q * 0.13];
    const f = front ? mix3(ground, pawing, clamp(m.up * 1.1)) : ground;
    const kn = add(mix3(hip, f, 0.5), [front ? -0.02 : 0.05, 0, 0]);
    hoop(g, (e) => add(hip, [cos(e) * 0.048, sin(e) * 0.048, q * 0.02]), 8, 0.017, { c: mul(C.gold, 0.7), mat: MAT.metal, seg: 4 });
    g.tube([hip, kn, mix3(kn, f, 0.7), f], [0.042, 0.03, 0.036, 0.052], { ...s, seg: 7 });
    g.ball(f, [0.075, 0.06, 0.068], { ...s, seg: 7 });
  }
  // The gold one slung under it: that is the one you hear.
  const hook = B(0.3, -0.06);
  const sw = pendulum(0, g, hook, a, 0.22) - 0.75 * m.up + 1.0 * m.hit * cos(t * 9) + (0.75 * m.cast) * sin(t * 13);
  const D = (d: number, z = 0): P3 => [hook[0] + sin(sw) * d, hook[1] - cos(sw) * d, z];
  g.rod([hook, D(0.13)], 0.014, { c: C.brass, mat: MAT.metal });
  g.tube([D(0.1), D(0.16), D(0.21), D(0.27), D(0.31)], [0.02, 0.045, 0.074, 0.062, 0.02], { c: (_u, v) => mul(mixc(C.gold, C.brass, v * 0.4), 1.05), mat: MAT.metal, seg: 10, glow: 0.2 + 0.5 * max(m.cast, m.hit), rim: 1.2 });
  const loud = max(m.cast, 0.75 * clamp(m.hit), 0.12);
  rings(g, D(0.22), 0.1, 0.35 + 0.95 * loud, t * 1.2, loud, C.gold, loud > 0.3 ? 3 : 1);
  // A chain for a tail, with a link or two to spare.
  const rt = B(-0.17, 0.04);
  for (let i = 0; i < 6; i++) {
    const v = i / 5;
    const c: P3 = [rt[0] - 0.05 - 0.24 * v - a.wind * 0.05 * v, rt[1] + 0.03 + 0.2 * v - 0.13 * v * v * (1 - m.up) + 0.05 * sin(t * 4 - v * 3) * v, 0.07 * sin(t * 3 - v * 3) * v];
    hoop(g, (e) => (i % 2 ? add(c, [cos(e) * 0.036, sin(e) * 0.026, 0]) : add(c, [cos(e) * 0.036, sin(e) * 0.008, sin(e) * 0.026])), 7, 0.0105, { ...s, seg: 4 });
  }
  // The head: a clapper-ball split along the middle, and hinged.
  const nk = B(0.8, 0.07);
  const hd: P3 = [nk[0] + 0.2 - 0.05 * m.up + 0.08 * m.hit, nk[1] + 0.12 + 0.05 * m.up - 0.02 * m.hit + 0.1 * m.cast - 0.14 * gd, 0.02];
  const T = tipped(hd, 0.0 + 0.3 * m.up - 0.05 * m.hit + 0.5 * m.cast - 0.25 * gd);
  g.tube([B(0.7, 0.06), nk, T(-0.04, 0)], [0.1, 0.075, 0.07], { ...s, seg: 8 });
  const jaw = 0.12 + 0.62 * clamp(m.hit) * (0.6 + 0.4 * sin(t * 21)) + 0.75 * m.cast + 0.35 * m.up + 0.05 * gd;
  g.ball(T(0.03, 0.02), [0.135, 0.105, 0.1], { ...s, seg: 10 }, (n) => n[1] > -0.25);
  g.tube([T(0.08, 0.025), T(0.17, 0.01), T(0.23, 0.0)], [[0.07, 0.07], [0.05, 0.053], [0.028, 0.036]], { ...s, seg: 9 });
  const J = tipped(T(-0.03, -0.03), T(1, 0)[1] - hd[1] - jaw);
  g.tube([J(-0.02, 0), J(0.09, -0.018), J(0.2, -0.005), J(0.25, 0.012)], [[0.05, 0.065], [0.046, 0.062], [0.03, 0.044], [0.012, 0.02]], { ...s, seg: 8 });
  // A tongue, of the only sort a bell has.
  const tg = mix3(T(0.04, -0.03), J(0.12, 0.02), 0.5 + 0.35 * sin(t * 15) * loud);
  g.tube([T(-0.02, -0.02), tg], [0.012, 0.012], { c: C.brass, mat: MAT.metal, seg: 5 });
  g.ball(tg, 0.028, { c: mul(C.gold, 1.05), mat: MAT.metal, seg: 6, glow: 0.3 + 0.6 * loud });
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) g.tube([T(0.09 + i * 0.04, -0.025, q * (0.05 - i * 0.006)), T(0.095 + i * 0.04, -0.07, q * (0.048 - i * 0.006))], [0.011, 0.002], { c: C.bone, mat: MAT.metal, seg: 4 });
  for (const q of [-1, 1]) {
    g.ball(T(0.085, 0.062, q * 0.066), [0.021, 0.016, 0.014], { c: mul(C.gold, 1.8), mat: MAT.wax, glow: 1.4, seg: 5, rim: 0 });
    // Two bent straps for ears.
    g.strip([T(-0.03, 0.1, q * 0.055), T(-0.07 - 0.05 * gd, 0.2 - 0.06 * gd, q * 0.085), T(-0.13 - 0.05 * gd, 0.23 - 0.1 * gd, q * 0.1)], [0.06, 0.05, 0.02], [0.8, 0.2, q * 0.5], { ...s });
  }
};

export const BODIES6: Record<string, { h: number; draw: Body }> = {
  ashhound: { h: 1.1, draw: ashhound },
  nameburnt: { h: 1.72, draw: nameburnt },
  kilngolem: { h: 1.8, draw: kilngolem },
  smokewife: { h: 1.95, draw: smokewife },
  embercrow: { h: 0.86, draw: embercrow },
  brined: { h: 1.62, draw: brined },
  saltwight: { h: 1.72, draw: saltwight },
  brineeel: { h: 0.98, draw: brineeel },
  saltcrab: { h: 0.92, draw: saltcrab },
  grafted: { h: 1.72, draw: grafted },
  prismmoth: { h: 1.0, draw: prismmoth },
  shardling: { h: 0.86, draw: shardling },
  glassfox: { h: 1.1, draw: glassfox },
  shelfgolem: { h: 1.92, draw: shelfgolem },
  inkscribe: { h: 1.74, draw: inkscribe },
  censorling: { h: 1.78, draw: censorling },
  indexcrawler: { h: 0.86, draw: indexcrawler },
  marginghost: { h: 1.1, draw: marginghost },
  clapperhound: { h: 1.08, draw: clapperhound },
};
