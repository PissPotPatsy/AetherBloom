// More bodies for the lit page: Wren and Tollen of the company, and the Choir's side of the field. The numbers
// are metres; see body.ts for the parts and cast.ts for the rest of the cast.

import { MAT, P3, RGB } from './gl';
import { C, Fig, POSE as P, PoseRow, joint, mix3, mixc, moving, mul, newRig, posed, wound } from './body';
import type { Act, Body, Poses } from './cast';
import { apart } from './cast3';
import { env } from '../fine';

const TAU = Math.PI * 2;
const clamp = (v: number): number => Math.max(0, Math.min(1, v));
const smooth = (v: number): number => v * v * (3 - 2 * v);
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const dir = (deg: number, s = 0): P3 => {
  const r = (deg * Math.PI) / 180;
  const c = Math.sqrt(1 - s * s);
  return [Math.cos(r) * c, Math.sin(r) * c, s];
};
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const chest = (r: PoseRow, y: number): P3 => [r[P.lean] * (y / 1.4) ** 1.5, y - r[P.drop] * Math.min(1, y), 0];
const breath = (a: Act): number => Math.sin(a.t * 1.7 + a.seed) * 0.008;
/** How far into a pose the body is, 0 to 1. */
const into = (a: Act, p: Act['pose']): number => smooth(clamp(a.pose === p ? (a.from ? a.k : 1) : a.from === p ? 1 - a.k : 0));
/** The same number for the same thing every frame. */
const rnd = (i: number, k: number): number => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Values down a list of stops, [v, ...values], eased between. */
function prof(stops: number[][], v: number): number[] {
  let i = 0;
  while (i < stops.length - 2 && v > stops[i + 1][0]) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const k = smooth(clamp((v - a[0]) / (b[0] - a[0] || 1)));
  const o: number[] = [];
  for (let j = 1; j < a.length; j++) o.push(lerp(a[j], b[j], k));
  return o;
}

interface Cloth {
  c: (u: number, v: number) => RGB;
  mat: number;
  glow?: number | ((u: number, v: number) => number);
  rim?: number;
  g?: number;
}

/** A surface with an edge: an apron, an open veil, a lobe of a mitre. `at` places each point; u runs round, v runs down. */
function sheet(g: Fig, at: (u: number, v: number) => P3, nu: number, nv: number, s: Cloth): void {
  const o = g.out([0, 0, 0]);
  const pt: P3[] = [];
  const W = nu + 1;
  for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) pt.push(at(j / nu, i / nv));
  let wide = 0;
  for (let i = 0; i <= nv; i++) {
    let w = 0;
    for (let j = 1; j <= nu; j++) w += apart(pt[i * W + j], pt[i * W + j - 1]);
    wide = Math.max(wide, w);
  }
  let down = 0;
  const mid = nu >> 1;
  const k = g.k;
  const gs = g.gs * (s.g ?? 1) * k;
  const flat = typeof s.glow === 'function' ? 0 : s.glow ?? 0;
  const rim = s.rim ?? 1;
  const n: P3 = [0, 0, 0];
  const first = g.m.nv;
  for (let i = 0; i <= nv; i++) {
    if (i) down += apart(pt[i * W + mid], pt[(i - 1) * W + mid]);
    for (let j = 0; j <= nu; j++) {
      const u = j / nu;
      const v = i / nv;
      // Which way it looks: across the lines to its neighbours, turned as the body is. (No arrays: there are thousands.)
      const r = pt[i * W + Math.min(nu, j + 1)];
      const l = pt[i * W + Math.max(0, j - 1)];
      const d = pt[Math.min(nv, i + 1) * W + j];
      const e = pt[Math.max(0, i - 1) * W + j];
      const ax = r[0] - l[0];
      const ay = r[1] - l[1];
      const az = r[2] - l[2];
      const bx = d[0] - e[0];
      const by = d[1] - e[1];
      const bz = d[2] - e[2];
      const cx = ay * bz - az * by;
      const cy = az * bx - ax * bz;
      const cz = ax * by - ay * bx;
      const cl = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1;
      n[0] = cx / cl;
      n[1] = cy / cl;
      n[2] = cz / cl;
      const q = g.out(n);
      const nx = q[0] - o[0];
      const ny = q[1] - o[1];
      const nz = q[2] - o[2];
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      let c = s.c(u, v);
      if (g.hurt > 0) c = mixc(c, [1.6, 1.5, 1.4], Math.min(0.75, g.hurt));
      const p = g.out(pt[i * W + j]);
      g.m.put(p[0], p[1], p[2], nx / nl, ny / nl, nz / nl, (u - 0.5) * wide * k, down * k, c[0], c[1], c[2], typeof s.glow === 'function' ? s.glow(u, v) : flat, s.mat, gs, g.here, rim);
    }
  }
  for (let i = 0; i < nv; i++)
    for (let j = 0; j < nu; j++) {
      const a = first + i * W + j;
      g.m.tri(a, a + W, a + 1);
      g.m.tri(a + 1, a + W, a + W + 1);
    }
}

/** A long garment, and where its cloth is at any height, for what is worn over it. */
interface Gown {
  at: (v: number) => { c: P3; f: number; s: number };
}
function gown(g: Fig, a: Act, r: PoseRow, o: { top: number; hem: number; sh: [number, number]; waist: [number, number]; foot: [number, number]; c: (u: number, v: number) => RGB; mat: number; fold?: number; folds?: number; belt?: number; sway?: number; rows?: number; seg?: number }): Gown {
  const step = (r[P.ff] + r[P.bf]) * 0.5;
  const b = o.belt ?? 0.38;
  const at = (v: number): { c: P3; f: number; s: number } => {
    const y = lerp(o.top, o.hem, v);
    const c = chest(r, y);
    const w = v * v;
    const A = v < b ? o.sh : o.waist;
    const B = v < b ? o.waist : o.foot;
    const e = smooth(v < b ? v / b : (v - b) / (1 - b));
    const stride = Math.abs(r[P.ff] - r[P.bf]) * 0.42 * w;
    return {
      c: [c[0] + step * w - (a.wind * 0.16 + Math.sin(a.t * 1.9 + v * 3 + a.seed) * 0.018 + Math.sin(a.t * 5.2 - v * 7 + a.seed) * 0.024 * Math.min(1.4, Math.abs(a.wind))) * w * (o.sway ?? 1), Math.max(o.hem * 0.6, c[1]), Math.sin(a.t * 1.3 + a.seed) * 0.012 * w],
      f: lerp(A[0], B[0], e) + stride,
      s: lerp(A[1], B[1], e),
    };
  };
  const n = o.rows ?? 9;
  const pts: P3[] = [];
  const rad: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const q = at(i / n);
    pts.push(q.c);
    rad.push([q.f, q.s]);
  }
  pts.unshift([pts[0][0], pts[0][1] + 0.055, 0]);
  rad.unshift([o.sh[0] * 0.55, o.sh[1] * 0.5]);
  g.tube(pts, rad, { c: o.c, mat: o.mat, fold: o.fold ?? 0.12, folds: o.folds ?? 9, seg: o.seg ?? 30 }, false);
  return { at };
}

/** A small bright leaf of something, turned to whoever is looking: a star, a petal, a scrap. */
function fleck(g: Fig, p: P3, w: number, h: number, c: RGB, o: { mat?: number; glow?: number; turn?: number; across?: P3 } = {}): void {
  const q = o.turn ?? 0;
  const A: P3 = o.across ?? [-0.3 * Math.cos(q), Math.sin(q), Math.cos(q)];
  const up: P3 = [0.3 * Math.sin(q), Math.cos(q), -Math.sin(q)];
  g.strip([add(p, up, -h / 2), p, add(p, up, h / 2)], [0.002, w, 0.002], A, { c, mat: o.mat ?? MAT.wax, glow: o.glow ?? 2, rim: 0, g: 0.6 });
}

// ---------------------------------------------------------------- Wren

const WREN: Poses = {
  //        lean  drop  tw    ff    bf    near hand            far hand (casting)   nod  hook
  idle:   [0.02, 0.0, 0.0, 0.06, -0.06, 0.31, 0.98, 0.19, -0.10, 1.08, -0.30, 0.0, 85],
  guard:  [-0.04, 0.05, 0.1, 0.16, -0.15, 0.27, 1.02, 0.22, -0.10, 1.08, -0.28, 0.0, 47],
  windup: [-0.12, 0.03, -0.45, 0.15, -0.18, 0.06, 1.47, 0.24, -0.14, 1.12, -0.26, 0.0, 122],
  strike: [0.27, 0.07, 0.5, 0.30, -0.30, 0.62, 1.06, 0.12, -0.14, 1.06, -0.26, 0.04, -30],
  cast:   [-0.03, 0.0, 0.05, 0.11, -0.10, 0.50, 1.40, 0.18, -0.14, 1.10, -0.30, -0.04, 87],
  walk:   [0.05, 0.0, 0.0, 0.06, -0.06, 0.30, 0.98, 0.20, -0.10, 1.06, -0.30, 0.0, 88],
};
const VIOLET = mixc(C.plum, C.lilac, 0.34);
/** Glass with the light going through it: clear, and bright where it turns. */
const pane = (t: number) => (u: number, v: number): RGB => {
  const k = Math.sin(u * TAU * 2 + v * 5 + t * 0.6);
  return k > 0.72 ? mul(C.paper, 1.15) : mixc(C.frost, C.lilac, 0.35 + 0.35 * k);
};

/** An arm of hers: the smock's sleeve, rolled where the glass begins, and glass from there to the fingertips. */
function glassArm(g: Fig, a: Act, sh: P3, hand: P3, hint: P3, open: number, lit: number): void {
  const U = 0.3;
  const L = 0.29;
  const el = joint(sh, hand, U, L, hint);
  const along = (k: number): P3 => (k < 0.5 ? mix3(sh, el, k * 2) : mix3(el, hand, k * 2 - 1));
  const from = 1 - Math.max(0.12, Math.min(0.9, env.glass));
  const cloth: P3[] = [];
  const cr: number[] = [];
  for (let i = 0; i <= 5; i++) {
    cloth.push(along((from * i) / 5));
    cr.push(lerp(0.066, 0.054, i / 5));
  }
  g.tube(cloth, cr, { c: mixc(VIOLET, C.lilac, 0.12), mat: MAT.coat, fold: 0.09, folds: 5, seg: 10 });
  // The roll of the sleeve: two turns of cloth.
  for (const [d, w] of [[0.0, 0.071], [0.045, 0.066]]) g.tube([along(from - d - 0.03), along(from - d), along(from - d + 0.03)], [w * 0.84, w, w * 0.8], { c: mixc(VIOLET, C.lilac, 0.5), mat: MAT.coat, seg: 10 }, false);
  const wrist = 0.95;
  const gl: P3[] = [];
  const gr: number[] = [];
  for (let i = 0; i <= 7; i++) {
    const k = lerp(from, wrist, i / 7);
    gl.push(along(k));
    gr.push(k < 0.5 ? 0.05 : lerp(0.049, 0.029, (k - 0.5) * 2));
  }
  const s = { c: pane(a.t), mat: MAT.glass, glow: 0.3 + lit * 0.5, rim: 2.2, g: 0.75 };
  g.tube(gl, gr, { ...s, seg: 10 });
  const d = unit(sub(hand, el));
  g.ball(hand, [0.036, 0.04, 0.03], { ...s, seg: 7 });
  const side = unit(cross(d, [0, 1, 0.01]));
  const up = unit(cross(side, d));
  for (let i = 0; i < 5; i++) {
    const th = i === 4;
    const q = (i - 1.5) * 0.36;
    // Shut, they close round the shaft; open, they spread.
    const o: P3 = th ? add(mul(d, 0.35) as P3, up, 0.95) : add(add(mul(d, 0.95) as P3, side, Math.sin(q) * (0.35 + open * 0.75)), up, 0.12 + open * 0.3 * Math.cos(q * 2));
    const cu: P3 = th ? add(d, side, -0.5) : add(add(mul(d, lerp(-0.5, 0.9, open)) as P3, up, lerp(-0.9, 0.25, open)), side, Math.sin(q) * 0.7 * open);
    const base = add(hand, side, th ? 0 : (i - 1.5) * 0.016);
    const kn = add(base, unit(o), 0.052);
    g.tube([base, kn, add(kn, unit(cu), th ? 0.03 : 0.048)], [0.0125, 0.0115, 0.006], { ...s, seg: 5, g: 0.6 }, false);
  }
}

export const wren: Body = (g, a) => {
  const r = posed(WREN, a.pose, a.from, a.k);
  const b = breath(a);
  const cast = into(a, 'cast');
  const hit = into(a, 'strike');
  if (a.going > 0.004) {
    const s = Math.sin(a.phase) * 0.26;
    r[P.ff] += (s - r[P.ff]) * a.going;
    r[P.bf] += (-s - r[P.bf]) * a.going;
  }
  const lift = (i: number): number => Math.max(0, Math.cos(a.phase + i * Math.PI)) * 0.085 * a.going;
  g.turn(0.62 + r[P.twist] * 0.5);
  g.boot([r[P.ff], lift(0), 0.085], { c: C.dust, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth }, 0.062);
  g.boot([r[P.bf], lift(1), -0.085], { c: C.dust, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth }, 0.062);
  const G = gown(g, a, r, { top: 1.41 + b, hem: 0.17, sh: [0.105, 0.16], waist: [0.115, 0.145], foot: [0.215, 0.25], belt: 0.34, c: (u, v) => {
    // A yoke across the shoulders, a row of small buttons under it, a turned hem.
    if (v < 0.03) return C.lilac;
    if (Math.abs(v - 0.13) < 0.012) return mul(C.plum, 0.55);
    if (v > 0.965) return C.lilac;
    return mixc(VIOLET, C.lilac, 0.12 + 0.12 * Math.sin(u * 31));
  }, mat: MAT.coat, fold: 0.13, folds: 9 });

  // The apron, over the front of it and moving with it.
  const over = (u: number, v: number, y0: number, y1: number, half: number, off: number): P3 => {
    const vv = lerp(y0, y1, v);
    const q = G.at(vv);
    const e = (u - 0.5) * 2 * half;
    const fl = 1 + 0.05 * v * Math.sin(u * 16 + a.t * 0.9);
    const k = off + 0.012 + 0.03 * vv;
    return [q.c[0] + Math.cos(e) * (q.f + k) * fl, q.c[1], q.c[2] + Math.sin(e) * (q.s + k) * fl];
  };
  sheet(g, (u, v) => over(u, v, 0.27, 0.86, 1.02 - 0.12 * v, 0.004), 14, 10, { c: (u, v) => {
    if (v > 0.95 || u < 0.03 || u > 0.97) return mul(C.teal, 1.1);
    // Years of it: sap and soil toward the hem.
    return mixc(mixc(C.sage, C.bone, 0.28), C.teal, 0.04 + 0.4 * v * v + 0.08 * Math.sin(u * 23 + v * 9));
  }, mat: MAT.cloth });
  const w = G.at(0.27);
  g.tube([[w.c[0], w.c[1] + 0.022, 0], [w.c[0], w.c[1] - 0.022, 0]], [[w.f + 0.022, w.s + 0.022]], { c: C.teal, mat: MAT.cloth, seg: 18, g: 0.8 }, false);
  for (const [i, s] of [[0, 1], [1, -1]]) g.strip([[w.c[0] - w.f - 0.02, w.c[1], 0], [w.c[0] - w.f - 0.06, w.c[1] - 0.12, s * 0.05], [w.c[0] - w.f - 0.08 - a.wind * 0.1, w.c[1] - 0.3 - i * 0.05, s * 0.07]], [0.04, 0.035, 0.03], [0, 0.2, 1], { c: C.teal, mat: MAT.cloth });
  // The pocket, and what she has not thrown away.
  for (let i = 0; i < 5; i++) {
    const p = over(0.34 + i * 0.075, 0.24, 0.27, 0.86, 0.95, 0.014);
    const h = 0.022 + 0.04 * rnd(i, 3);
    const wink = Math.max(0, Math.sin(a.t * 2.3 + i * 2.1));
    g.strip([p, [p[0] + 0.004, p[1] + h, p[2] + 0.012 * (i - 2)], [p[0] + 0.004, p[1] + h * 1.5, p[2] + 0.02 * (i - 2)]], [0.026, 0.03, 0.002], [0, 0, 1], { c: i % 2 ? C.frost : mixc(C.lilac, C.paper, 0.4), mat: MAT.glass, glow: 0.2 + wink * 0.6, g: 0.7 });
  }
  sheet(g, (u, v) => over(0.29 + 0.42 * u, 0.24 + 0.2 * v, 0.27, 0.86, 0.98, 0.02 + 0.012 * Math.sin(u * Math.PI)), 6, 2, { c: (_u, v) => (v < 0.2 ? mixc(C.teal, C.paper, 0.35) : C.teal), mat: MAT.cloth, g: 0.85 });

  // Collar, throat and head. She listens: now and then it tips toward something only she can hear.
  const n = chest(r, 1.43);
  g.tube([[n[0], n[1] - 0.015, 0], [n[0] + 0.004, n[1] + 0.045, 0]], [[0.078, 0.092], [0.058, 0.062]], { c: C.lilac, mat: MAT.coat, seg: 12 }, false);
  g.rod([[n[0], n[1], 0], [n[0] + 0.012, n[1] + 0.1, 0]], 0.036, { c: C.bone, mat: MAT.skin });
  const tip = into(a, 'idle') * Math.max(0, Math.sin(a.t * 0.43 + a.seed)) ** 5;
  const h: P3 = [n[0] + 0.03 + r[P.nod], n[1] + 0.18 + b - tip * 0.012, tip * 0.045];
  const R = 0.093;
  g.ball(h, [R * 0.95, R * 1.24, R * 0.88], { c: mixc(C.bone, C.rose, 0.05), mat: MAT.skin, g: 0.72 });
  for (const s of [-1, 1]) {
    g.ball([h[0] + R * 0.82, h[1] + 0.012, h[2] + s * 0.036], [0.011, 0.015, 0.014], { c: mul(C.teal, 0.8), mat: MAT.skin, glow: 0.35, seg: 5, rim: 0 });
    g.rod([[h[0] + R * 0.84, h[1] + 0.042, h[2] + s * 0.018], [h[0] + R * 0.74, h[1] + 0.047, h[2] + s * 0.054]], 0.005, { c: C.dust, mat: MAT.hair });
  }
  g.ball([h[0] + R * 0.99, h[1] - 0.014, h[2]], [0.015, 0.024, 0.012], { c: C.bone, mat: MAT.skin, seg: 5, g: 0.7 });
  g.ball([h[0] + R * 0.86, h[1] - 0.052, h[2]], [0.01, 0.008, 0.02], { c: C.rose, mat: MAT.skin, seg: 5, rim: 0 });
  // Ash-fair hair, tied back, with what always gets away from it at the temples.
  const fair = (u: number, v: number): RGB => mul(mixc(mixc(C.bone, C.gold, 0.2), C.dust, 0.06 + 0.26 * v + 0.1 * Math.sin(u * 40)), 1.12);
  g.ball([h[0] - 0.026, h[1] + 0.028, h[2]], [0.103, 0.12, 0.103], { c: fair, mat: MAT.hair, seg: 13 }, (q) => q[0] < 0.5 || q[1] > 0.68);
  for (const s of [-1, 1]) g.tube([[h[0] + 0.045, h[1] + 0.085, h[2] + s * 0.068], [h[0] + 0.052, h[1] + 0.02, h[2] + s * 0.09], [h[0] + 0.04 - a.wind * 0.03, h[1] - 0.075, h[2] + s * 0.092]], [0.014, 0.013, 0.004], { c: fair, mat: MAT.hair, seg: 5 }, false);
  const kn: P3 = [h[0] - 0.13, h[1] + 0.045, h[2]];
  g.ball(kn, [0.032, 0.036, 0.036], { c: C.sage, mat: MAT.cloth, seg: 7 });
  const tail: P3[] = [];
  for (let i = 0; i <= 7; i++) {
    const v = i / 7;
    tail.push([kn[0] - 0.03 - 0.075 * Math.sin(v * 2.4) - (a.wind * 0.2 + hit * 0.18 + 0.02 * Math.sin(a.t * 1.6 - v * 3)) * v * v, kn[1] - 0.52 * v + hit * 0.18 * v, kn[2] + Math.sin(a.t * 1.3 - v * 2) * 0.02 * v]);
  }
  g.tube(tail, [0.028, 0.045, 0.05, 0.047, 0.042, 0.034, 0.022, 0.005], { c: fair, mat: MAT.hair, seg: 9, fold: 0.1, folds: 4 }, false);

  // Hands and hook. Both hold it, but to cast she gives it to the far hand and opens the near one.
  const d = dir(r[P.wt]);
  const side = dir(r[P.wt] - 90);
  const near: P3 = [r[P.nf] + n[0] * 0.5, r[P.ny] + b, r[P.ns]];
  const rest: P3 = [r[P.af] + n[0] * 0.5, r[P.ay] + b, r[P.as]];
  const far = mix3(add(add(near, d, 0.25 - 0.52 * (hit + into(a, 'windup'))), [0, 0, -0.012]), rest, cast);
  glassArm(g, a, [n[0], n[1] - 0.085, 0.155], near, [-0.5, -1, 0.35], cast, cast);
  glassArm(g, a, [n[0], n[1] - 0.085, -0.155], far, [-0.5, -0.9, -0.4], 0, 0);
  const grip = mix3(near, rest, cast);
  const head = add(grip, d, 0.92);
  g.rod([add(grip, d, -0.62), grip, head], 0.0145, { c: (u) => mixc(C.brass, C.dust, u > 0.5 ? 0.6 : 0.15), mat: MAT.wood });
  g.tube([add(head, d, -0.09), add(head, d, 0.02)], [0.02, 0.026], { c: C.brass, mat: MAT.metal, seg: 7 });
  // The blade: a sickle curl toward the foes, ground so thin the edge is only a light.
  const steel = env.weapon === 'wren1' || a.weapon === 'wren1' ? C.frost : C.bone;
  const cr: P3[] = [];
  const ed: P3[] = [];
  const cw: number[] = [];
  for (let i = 0; i <= 11; i++) {
    const v = i / 11;
    const e = -0.25 + v * 3.35;
    const c0 = add(add(head, d, 0.05 + Math.sin(e) * 0.15), side, 0.115 - Math.cos(e) * 0.115);
    const wd = 0.066 * Math.sin(Math.PI * Math.min(1, 0.22 + v * 0.78)) + 0.003;
    const inw = unit(add(mul(d, -Math.sin(e)) as P3, side, Math.cos(e)));
    cr.push(c0);
    cw.push(wd);
    ed.push(add(c0, inw, wd * 0.5));
  }
  for (let i = 0; i < 11; i++) {
    const v = i / 11;
    const mid = -0.25 + v * 3.35;
    const inw = unit(add(mul(d, -Math.sin(mid)) as P3, side, Math.cos(mid)));
    g.strip([cr[i], cr[i + 1]], [cw[i], cw[i + 1]], inw, { c: mixc(C.dust, steel, 0.5 + v * 0.5), mat: MAT.metal, glow: 0.12, g: 0.7 });
  }
  g.rod(ed, 0.0045, { c: mul(C.paper, 1.2), mat: MAT.metal, glow: 0.9 });

  // Glass petals, always one or two, and a drift of them when she works.
  // (A few about her, more to a blow, most to a spell: each lot opens as the last one shuts.)
  for (const [many, k] of [[3, 1 - Math.min(1, cast + hit)], [7, hit], [12, cast]]) for (let i = 0; i < many && k > 0.02; i++) {
    const q = a.t * (1.1 + 0.2 * (i % 3)) + (i / many) * TAU;
    const spell = many === 12;
    const rad = spell ? 0.13 + 0.09 * (i % 3) * cast + 0.03 * Math.sin(a.t + i) : 0.36 + 0.05 * Math.sin(a.t * 0.8 + i * 2);
    const c0: P3 = spell ? add(near, [0.1, 0.1, 0.02]) : [n[0] + 0.05, 1.12, 0];
    fleck(g, [c0[0] + Math.cos(q) * rad, c0[1] + Math.sin(q * 1.3 + i) * rad * 0.7, c0[2] + Math.sin(q) * rad], 0.032 * k, 0.055 * k, [C.lilac, C.frost, C.rose, C.paper][i % 4], { mat: MAT.glass, glow: 0.9 + cast * 0.6, turn: q * 1.4 + i });
  }
  if (cast > 0.05) g.light(add(near, [0.14, 0.1, 0.1]), 2.0, mul(mixc(C.frost, C.lilac, 0.4), 1.7 * cast));
};

// ---------------------------------------------------------------- the Hollow Sentry, and Tollen

/** Its own row: [tilt of the urn, hover, tilt of the bell, forward, how far the bell has sunk]. */
const SENTRY: Poses = {
  idle:   [0.0, 0.0, 0.0, 0.0, 0.0],
  windup: [-0.24, 0.07, -0.34, -0.12, 0.0],
  strike: [0.34, 0.03, 0.62, 0.30, 0.0],
  cast:   [-0.04, 0.1, 0.0, 0.0, 0.0],
};
const TOLLEN: Poses = {
  idle:   [0.02, 0.0, 0.03, 0.0, 0.0],
  guard:  [-0.13, -0.09, 0.14, -0.04, 0.11],
  windup: [-0.26, 0.05, -0.38, -0.12, 0.0],
  strike: [0.36, 0.03, 0.64, 0.32, 0.0],
  cast:   [-0.05, 0.1, 0.0, 0.0, 0.0],
  walk:   [0.10, 0.03, 0.06, 0.0, 0.0],
};

function ringer(g: Fig, a: Act, tollen: boolean): void {
  const r = posed(tollen ? TOLLEN : SENTRY, a.pose, a.from, a.k);
  const cast = into(a, 'cast');
  const wind = into(a, 'windup');
  const hit = into(a, 'strike');
  g.turn(0.68);
  const bob = Math.sin(a.t * 1.5 + a.seed) * 0.022 + (0.5 - 0.5 * Math.cos(a.phase * 2)) * 0.05 * a.going;
  const lift = r[1] + bob;
  const turnIn = (p: P3, o: P3, q: number, qs = 0): P3 => {
    const y = p[1] - o[1];
    const f = p[0] - o[0];
    const y2 = y * Math.cos(q) - f * Math.sin(q);
    return [o[0] + f * Math.cos(q) + y * Math.sin(q), o[1] + y2 * Math.cos(qs), p[2] + y2 * Math.sin(qs)];
  };
  const mid: P3 = [r[3], 0.62 + lift, 0];
  /** From the urn's own upright to where it has swung. */
  const U = (y: number, f = 0, s = 0): P3 => turnIn([r[3] + f, y + lift, s], mid, r[0]);

  // The urn: plates of it seamed together, widest at the band, drawn down to a point that touches nothing.
  const URN: Array<[number, number]> = [[0.955, 0.075], [0.93, 0.135], [0.885, 0.225], [0.81, 0.318], [0.72, 0.37], [0.63, 0.386], [0.54, 0.366], [0.45, 0.30], [0.37, 0.212], [0.30, 0.12], [0.25, 0.05]];
  const clay = mixc(C.dust, C.lilac, 0.45);
  g.tube(URN.map((q) => U(q[0])), URN.map((q) => q[1]), { c: (u, v) => {
    const seam = Math.abs(((u * 6) % 1) - 0.5);
    if (seam > 0.455) return mul(C.slate, 0.35);
    if (Math.abs(v - 0.3) < 0.02 || Math.abs(v - 0.76) < 0.02) return mul(C.slate, 0.6);
    return mixc(clay, C.slate, 0.2 + 0.2 * Math.sin(Math.floor(u * 6) * 2.3) + v * 0.18);
  }, mat: MAT.metal, seg: 36, rim: 1.4, g: 0.9 });
  g.ball(U(0.225), [0.034, 0.045, 0.034], { c: C.brass, mat: MAT.metal, seg: 7 });
  g.tube([U(0.662), U(0.655), U(0.605), U(0.598)], [0.388, 0.403, 0.403, 0.388], { c: (_u, v) => (v < 0.4 || v > 0.6 ? C.brass : mul(C.brass, 0.6)), mat: MAT.metal, seg: 30, g: 0.8 }, false);
  for (let i = 0; i < 12; i++) {
    const q = (i / 12) * TAU;
    g.ball(U(0.63, Math.cos(q) * 0.405, Math.sin(q) * 0.405), 0.019, { c: C.gold, mat: MAT.metal, seg: 5 });
  }
  // The neck: a turned brass post in a collar.
  const sink = r[4];
  g.tube([U(0.975), U(0.955), U(0.92)], [0.075, 0.105, 0.125], { c: C.brass, mat: MAT.metal, seg: 12 }, false);
  g.tube([U(0.93), U(1.0), U(1.02), U(1.04), U(1.2 - sink)], [0.05, 0.042, 0.062, 0.042, 0.04], { c: (_u, v) => (v > 0.4 && v < 0.6 ? C.gold : C.brass), mat: MAT.metal, seg: 10 }, false);

  // The bell, hung on its own swing. The mouth is the pivot, so it nods like a head.
  const piv = U(1.15 - sink);
  const speed = lerp(1.6, 5, cast);
  const swing = wound(0, speed, a);
  const sw = Math.sin(swing + a.seed) * lerp(0.05, 0.42, cast) * (1 - wind) * (1 - hit);
  const sd = Math.sin(swing * 0.7 + a.seed + 1) * 0.03;
  const tilt = r[0] + r[2] + sw;
  const B = (y: number, f = 0, s = 0): P3 => turnIn([piv[0] + f, piv[1] + y, s], piv, tilt, sd);
  const BELL: Array<[number, number]> = [[0.645, 0.03], [0.635, 0.10], [0.605, 0.175], [0.555, 0.228], [0.48, 0.256], [0.38, 0.268], [0.28, 0.281], [0.19, 0.301], [0.115, 0.333], [0.06, 0.375], [0.025, 0.408], [0.0, 0.41]];
  // Where the moon rakes it, wherever it is turned: one long light down the near side, and a thin one at the far edge.
  const cy = Math.cos(0.68);
  const sy = Math.sin(0.68);
  const hotU = 0.5 - Math.atan2(0.62 * g.face * sy + 0.78 * cy, -0.62 * g.face * cy + 0.78 * sy) / TAU;
  const sheen = (u: number): number => {
    const d = Math.abs(((u - hotU + 1.5) % 1) - 0.5);
    return Math.exp(-((d / 0.055) ** 2)) + 0.35 * Math.exp(-(((d - 0.27) / 0.03) ** 2));
  };
  const bellR = (y: number): number => {
    for (let i = 0; i + 1 < BELL.length; i++) if (y <= BELL[i][0] && y >= BELL[i + 1][0]) return lerp(BELL[i + 1][1], BELL[i][1], (y - BELL[i + 1][0]) / (BELL[i][0] - BELL[i + 1][0]));
    return 0.43;
  };
  const bronze = mul(tollen ? mixc(C.brass, C.gold, 0.12) : mixc(C.brass, C.slate, 0.12), 0.42);
  g.tube(BELL.map((q) => B(q[0])), BELL.map((q) => q[1]), { c: (u, v) => {
    if (v > 0.95) return C.gold;
    // Rain has been at it: green in the runs under each band.
    const run = Math.sin(u * 47) * 0.5 + Math.sin(u * 29 + 2) * 0.5;
    return mixc(mixc(bronze, mul(C.teal, 0.5), run > 0.3 && v > 0.3 ? (tollen ? 0.3 : 0.6) : 0.08), C.gold, Math.min(1, sheen(u)) * 0.8);
  }, mat: MAT.metal, seg: 38, rim: 1.6, g: 0.85 });
  // Cast rings round it: at the shoulder, over the waist, and the lip.
  for (const [y, w, c] of [[0.53, 0.011, C.brass], [0.505, 0.008, C.brass], [0.13, 0.010, C.brass], [0.018, 0.015, C.gold]] as Array<[number, number, RGB]>) {
    const R = bellR(y);
    g.tube([B(y + w), B(y), B(y - w)], [R + 0.002, R + w, R + 0.004], { c: (u) => mixc(mul(c, 0.55), C.gold, Math.min(1, sheen(u))), mat: MAT.metal, seg: 30, g: 0.7 }, false);
  }
  // The crown it once hung by.
  for (const s of [-1, 1]) {
    const lp: P3[] = [];
    for (let i = 0; i <= 6; i++) lp.push(B(0.63 + Math.sin((i / 6) * Math.PI) * 0.075, 0, s * (0.012 + 0.06 * (1 - Math.cos((i / 6) * Math.PI)) * 0.5)));
    g.rod(lp, 0.014, { c: C.brass, mat: MAT.metal });
  }
  g.tube([B(0.05), B(0.03), B(-0.004)], [0.30, 0.34, 0.378], { c: C.black, mat: MAT.cloth, seg: 18, rim: 0 });
  // The clapper, just below the mouth, always a little behind the swing.
  const cl = B(-0.035, -Math.cos(swing + a.seed) * lerp(0.02, 0.2, cast) - hit * 0.12, 0.07);
  g.ball(cl, [0.05, 0.055, 0.05], { c: mul(C.brass, 0.5), mat: MAT.metal, seg: 8 });

  // The slit, and what looks out of it.
  const arc = (half: number, y0: number, y1: number, off: number) => (u: number, v: number): P3 => {
    const q = (u - 0.5) * 2 * half;
    const y = lerp(y0, y1, v);
    const R = bellR(y) + off;
    return B(y, Math.cos(q) * R, Math.sin(q) * R);
  };
  sheet(g, arc(1.0, 0.405, 0.245, 0.004), 14, 2, { c: () => C.black, mat: MAT.cloth, rim: 0 });
  const eye = g.hurt > 0.3 ? C.bone : tollen ? mixc(C.gold, C.paper, 0.15) : mixc(mixc(C.ember, C.gold, wind * 0.75), C.bone, hit * 0.8);
  const hot = (tollen ? 1.7 : 1.9) * (0.9 + 0.1 * Math.sin(a.t * 7 + a.seed)) * (1 + 0.35 * wind + 0.3 * hit);
  sheet(g, arc(0.84, 0.352, 0.292, 0.011), 16, 1, { c: (u) => {
    // Tollen's is brighter in two places: whoever is in there is still looking out.
    const two = tollen ? Math.max(Math.exp(-(((u - 0.33) / 0.09) ** 2)), Math.exp(-(((u - 0.67) / 0.09) ** 2))) : 0.8;
    return mul(eye, (tollen ? 0.5 + 1.7 * two : 1.7) * smooth(clamp(Math.min(u, 1 - u) * 9)));
  }, mat: MAT.wax, glow: hot, rim: 0, g: 0.7 });
  for (const [y, w] of [[0.412, 0.018], [0.236, 0.012]]) {
    const lid: P3[] = [];
    for (let i = 0; i <= 10; i++) {
      const q = (i / 10 - 0.5) * 2.1;
      const R = bellR(y) + 0.006;
      lid.push(B(y, Math.cos(q) * R, Math.sin(q) * R));
    }
    g.rod(lid, w, { c: C.brass, mat: MAT.metal, g: 0.7 });
  }
  g.light(B(0.32, 0.46, 0.05), 1.2 + 0.7 * (wind + hit + cast), mul(tollen ? [1.0, 0.68, 0.3] : eye, 1.1 + 0.9 * (wind + hit)));

  // To toll is to be heard: the sound leaves the lip in rings.
  if (cast > 0.05)
    for (let i = 0; i < 2; i++) {
      const life = (a.t * 0.8 + i / 2) % 1;
      const R = 0.45 + life * 0.5;
      const ring: P3[] = [];
      for (let j = 0; j <= 24; j++) ring.push([piv[0] + Math.cos((j / 24) * TAU) * R, piv[1] - 0.02 - life * 0.05, Math.sin((j / 24) * TAU) * R]);
      g.tube(ring, [0.009 * (1 - life) * cast + 0.001], { c: mul(tollen ? C.gold : mixc(C.ember, C.gold, 0.5), 1.4 * (1 - life)), mat: MAT.wax, glow: 1.3 * (1 - life), seg: 4, rim: 0 }, false);
    }

  if (!tollen) return;
  // A ringer's scarf, still knotted where his neck was.
  const sc = (y: number, R: number, c: RGB): void => g.tube([U(y - 0.045), U(y - 0.015), U(y + 0.02), U(y + 0.045)], [R * 0.8, R, R * 0.97, R * 0.72], { c: (u) => mixc(c, C.rose, 0.25 + 0.25 * Math.sin(u * 25)), mat: MAT.cloth, seg: 18, fold: 0.06, folds: 7 }, false);
  sc(0.985, 0.165, C.ember);
  sc(1.05 - sink * 0.4, 0.135, C.ember);
  const kn = U(0.99, 0.09, 0.145);
  g.ball(kn, [0.045, 0.042, 0.035], { c: mixc(C.ember, C.rose, 0.3), mat: MAT.cloth, seg: 8 });
  const wild = 0.35 + Math.abs(a.wind) + 0.8 * (hit + wind * 0.5 + cast * 0.5) + 0.4 * a.going;
  const flap = wound(1, 2.6 * (0.6 + wild * 0.5), a);
  for (const [i, L, c] of [[0, 0.62, C.ember], [1, 0.46, C.plum]] as Array<[number, number, RGB]>) {
    const pts: P3[] = [];
    for (let j = 0; j <= 9; j++) {
      const v = j / 9;
      // It clears the round of the urn before it falls or flies.
      pts.push([kn[0] - v * L * Math.min(1, wild) * 1.1 + 0.02 * Math.sin(v * 3), kn[1] - v * L * (1 - 0.62 * Math.min(1, wild)) + Math.sin(flap - v * 5 + i) * 0.045 * v, kn[2] + 0.05 + 0.24 * Math.sin(Math.min(1, v * 1.5) * 1.57) + i * 0.02 + Math.sin(a.t * 2 - v * 4 + i * 2) * 0.03 * v]);
    }
    g.strip(pts, [0.05, 0.075, 0.085, 0.09, 0.092, 0.092, 0.09, 0.09, 0.09, 0.085], [0.55, 0.6, 0.25], { c: (_u, v) => (v > 0.93 ? C.gold : mixc(c, C.rose, 0.2 + 0.25 * v)), mat: MAT.cloth, glow: 0.28 });
  }
}
export const sentry: Body = (g, a) => ringer(g, a, false);
export const tollenBody: Body = (g, a) => ringer(g, a, true);

// ---------------------------------------------------------------- the Echo

const ECHO: Poses = {
  //        lean  drop  tw   -     -     hand at the mouth    -            nod
  idle:   [0.03, 0.0, 0.0, 0.0, 0.0, 0.205, 1.165, 0.075, 0, 0, 0, 0.02, 0],
  windup: [-0.09, -0.05, -0.2, 0.0, 0.0, 0.16, 1.19, 0.06, 0, 0, 0, -0.02, 0],
  strike: [0.27, -0.02, 0.25, 0.0, 0.0, 0.60, 1.16, 0.09, 0, 0, 0, 0.05, 0],
  cast:   [0.06, -0.07, 0.0, 0.0, 0.0, 0.33, 1.05, 0.17, 0, 0, 0, 0.03, 0],
};
export const echo: Body = (g, a) => {
  const r = posed(ECHO, a.pose, a.from, a.k);
  const cast = into(a, 'cast');
  g.turn(0.66 + r[P.twist] * 0.5);
  const up = Math.sin(a.t * 1.4 + a.seed) * 0.03 - r[P.drop];
  const lean = r[P.lean];
  const body = (y: number, f = 0, s = 0): P3 => [lean * (y / 1.1) ** 1.6 + f - (a.wind * 0.12 + 0.02 * Math.sin(a.t * 1.7 + y * 3)) * (1.4 - y) ** 2 * 0.6, y + up, s];
  const pale = mixc(C.plum, C.lilac, 0.55);
  // The veil's under-layer, down to where it has been cut.
  const UNDER = [[1.12, 0.10, 0.12], [0.95, 0.145, 0.185], [0.7, 0.165, 0.2], [0.42, 0.215, 0.245]];
  g.tube(UNDER.map((q) => body(q[0])), UNDER.map((q) => [q[1], q[2]] as [number, number]), { c: (u, v) => mixc(mul(C.plum, 0.75), pale, v * 0.6 + 0.15 * Math.sin(u * 33)), mat: MAT.script, fold: 0.16, folds: 8, seg: 26, glow: 0.05 }, false);
  // Nothing in it: a dark inside, open at the bottom.
  g.tube([body(0.62), body(0.46)], [[0.13, 0.15], [0.17, 0.2]], { c: C.black, mat: MAT.cloth, seg: 12, rim: 0 });
  const strand = (q: number, y0: number, R: [number, number], L: number, w: number, seed: number): void => {
    const pts: P3[] = [];
    for (let j = 0; j <= 4; j++) {
      const v = j / 4;
      const wv = Math.sin(a.t * 3 + seed * 1.9 - v * 2.2) * 0.05 * v;
      pts.push(body(y0 - L * v, Math.cos(q) * (R[0] + 0.03 * v) + wv, Math.sin(q) * (R[1] + 0.03 * v) + wv * 0.4));
    }
    g.strip(pts, [w, w * 0.95, w * 0.85, w * 0.6, 0.006], [-Math.sin(q), 0, Math.cos(q)], { c: (_u, v) => mixc(mixc(C.plum, C.lilac, 0.3), mul(C.lilac, 1.25), v), mat: MAT.script, glow: 0.22, g: 0.8 });
  };
  for (let i = 0; i < 22; i++) strand((i / 22) * TAU, 0.44, [0.212, 0.242], 0.17 + 0.09 * (Math.sin(a.t * 3 + i * 1.9) * 0.5 + 0.5) + 0.05 * rnd(i, 1), 0.05, i);
  // The veil itself, over the head and shoulders, cut to a fringe of its own.
  const nod = r[P.nod];
  const h = body(1.29, 0.015 + nod);
  g.tube([body(1.21, nod * 0.7), body(1.15), body(1.06), body(0.93), body(0.80)], [[0.105, 0.108], [0.125, 0.14], [0.17, 0.215], [0.205, 0.255], [0.215, 0.268]], { c: (u, v) => mixc(mixc(C.plum, C.lilac, 0.22), pale, v * 0.7 + 0.2 * Math.sin(u * 27 + 1)), mat: MAT.script, fold: 0.12, folds: 9, seg: 28, glow: 0.05 }, false);
  for (let i = 0; i < 20; i++) strand((i / 20) * TAU + 0.1, 0.81, [0.222, 0.272], 0.09 + 0.05 * rnd(i, 2), 0.045, i + 30);
  g.ball(h, [0.128, 0.165, 0.122], { c: (u) => mixc(mixc(C.plum, C.lilac, 0.25), pale, 0.4 + 0.3 * Math.sin(u * 19)), mat: MAT.script, seg: 16, glow: 0.05 }, undefined, (q) => [q[0] - Math.max(0, -q[0]) * 0.25 * Math.max(0, -q[1]), q[1], q[2]]);
  // Where the face would be.
  const dark: P3 = [h[0] + 0.062, h[1] - 0.012, h[2]];
  g.ball(dark, [0.078, 0.108, 0.08], { c: C.black, mat: MAT.cloth, seg: 11, rim: 0 });
  const edge: P3[] = [];
  for (let i = 0; i <= 18; i++) {
    const q = (i / 18) * TAU;
    edge.push([h[0] + 0.088 - 0.012 * Math.cos(q * 2) * 0, h[1] - 0.012 + Math.cos(q) * 0.108, h[2] + Math.sin(q) * 0.083]);
  }
  g.rod(edge, 0.013, { c: mul(C.lilac, 1.1), mat: MAT.script, glow: 0.3 });
  for (const s of [-1, 1]) g.ball([dark[0] + 0.07, dark[1] + 0.026, s * 0.03], [0.01, 0.013, 0.012], { c: mul(C.lilac, 1.5), mat: MAT.skin, glow: 1.0 + cast, seg: 5, rim: 0 });
  // A hand, lifted to a mouth that is not there.
  const hand: P3 = [r[P.nf] + lean * 0.8, r[P.ny] + up, r[P.ns]];
  const sh = body(1.05, 0.06, 0.18);
  const el = joint(sh, hand, 0.21, 0.23, [0.2, -1, 0.5]);
  const wr = mix3(el, hand, 0.8);
  g.tube([sh, mix3(sh, el, 0.6), el, mix3(el, wr, 0.6), wr], [0.075, 0.07, 0.072, 0.066, 0.058], { c: (_u, v) => mixc(mixc(C.plum, C.lilac, 0.4), C.lilac, v), mat: MAT.script, fold: 0.16, folds: 5, seg: 11, glow: 0.05 }, false);
  // The sleeve's own fringe hangs from the wrist.
  for (let i = 0; i < 6; i++) {
    const q: P3 = add(wr, [-0.03 + (i - 2.5) * 0.012, -0.035, (i - 2.5) * 0.016]);
    g.strip([q, add(q, [-0.01, -0.07, 0]), add(q, [-0.01 + Math.sin(a.t * 3 + i) * 0.015, -0.13 - 0.04 * rnd(i, 5), 0])], [0.018, 0.016, 0.003], [0.3, 0, 1], { c: C.lilac, mat: MAT.script, glow: 0.2, g: 0.7 });
  }
  const bone = { c: C.bone, mat: MAT.skin, glow: 0.14, g: 0.6 } as const;
  g.rod([mix3(el, hand, 0.72), hand], 0.019, bone);
  g.ball(hand, [0.026, 0.034, 0.028], { ...bone, seg: 7 });
  const out = into(a, 'strike');
  for (let i = 0; i < 4; i++) {
    const s = (i - 1.5) * 0.017;
    const k1 = add(hand, [lerp(-0.004, 0.05, out), lerp(0.045, 0.012, out), s]);
    g.tube([add(hand, [0, 0.01, s]), k1, add(k1, [lerp(-0.026, 0.045, Math.max(out, cast * 0.6)), lerp(0.034, -0.01, out), s * 0.6])], [0.01, 0.009, 0.005], { ...bone, seg: 5 }, false);
  }
  // Its one phrase, leaving.
  if (cast > 0.05) {
    for (let i = 0; i < 3; i++) {
      const life = (a.t * 0.9 + i / 3) % 1;
      const R = 0.05 + life * 0.2;
      const ring: P3[] = [];
      for (let j = 0; j <= 16; j++) ring.push([dark[0] + 0.12 + life * 0.55, dark[1] - 0.03 + Math.sin((j / 16) * TAU) * R * 1.15, Math.cos((j / 16) * TAU) * R]);
      g.tube(ring, [0.009 * (1 - life * 0.7) * cast], { c: mul(C.lilac, 1.8 * (1 - life * 0.8)), mat: MAT.wax, glow: 1.6 * (1 - life), seg: 4, rim: 0 }, false);
    }
  }
  g.light([h[0] + 0.3, h[1] - 0.1, 0.1], 0.9 + cast * 1.0, mul(C.lilac, 0.55 + cast * 1.4));
};

// ---------------------------------------------------------------- the Choir Warden

const WARDEN: Poses = {
  //        lean  drop  tw   ff   bf   near hand            far hand             nod  chain  length
  idle:   [0.03, 0.0, 0.0, 0.0, 0.0, 0.42, 1.40, 0.055, 0.42, 1.38, -0.045, 0.04, -90, 0.92],
  windup: [-0.10, 0.0, -0.3, 0.0, 0.0, -0.20, 1.86, 0.44, 0.40, 1.50, 0.02, -0.02, -140, 0.56],
  strike: [0.24, 0.05, 0.35, 0.0, 0.0, 0.80, 1.50, 0.16, 0.44, 1.36, -0.10, 0.06, -9, 0.80],
  cast:   [-0.05, -0.04, 0.0, 0.0, 0.0, 0.50, 2.00, 0.11, 0.46, 1.90, -0.13, -0.05, -90, 0.78],
};
export const warden: Body = (g, a) => {
  const r = posed(WARDEN, a.pose, a.from, a.k);
  const b = breath(a) * 1.3;
  const cast = into(a, 'cast');
  const hit = into(a, 'strike');
  const lift = Math.max(cast, into(a, 'windup'));
  g.turn(0.66 + r[P.twist] * 0.5);
  // chest() leans by height; a body this tall wants less of it.
  const q0 = r.slice();
  q0[P.lean] *= 0.62;
  const robe = mixc(mixc(C.dust, C.lilac, 0.3), C.bone, 0.16);
  const G = gown(g, a, q0, { top: 1.86 + b, hem: 0.1, sh: [0.16, 0.245], waist: [0.235, 0.29], foot: [0.36, 0.42], belt: 0.4, c: (u, v) => {
    if (v > 0.965) return C.bone;
    return mixc(robe, C.slate, 0.25 + 0.25 * Math.sin(u * 21) + 0.15 * v);
  }, mat: MAT.script, fold: 0.13, folds: 11, rows: 11, seg: 34 });
  // Nine rows of veil, always falling, always replaced.
  for (let i = 0; i < 9; i++) {
    const v = (i / 9 + a.t * 0.022) % 1;
    const grow = smooth(clamp(v * 7)) * smooth(clamp((1 - v) * 7));
    const v0 = 0.08 + v * 0.8;
    const L = 0.13 * grow + 0.004;
    const rows = [0, 0.5, 1].map((k) => ({ q: G.at(Math.min(1, v0 + L * k)), k }));
    const c = mixc(C.slate, robe, 0.62 + 0.22 * (i % 2));
    g.tube(rows.map((o) => o.q.c), rows.map((o) => [o.q.f * 1.03 + 0.008 + 0.022 * o.k * grow, o.q.s * 1.03 + 0.008 + 0.022 * o.k * grow] as [number, number]), { c: (u, k) => (k > 0.9 ? mixc(C.plum, C.lilac, 0.3) : mixc(c, C.plum, 0.12 + 0.12 * Math.sin(u * 26 + i))), mat: MAT.script, fold: 0.13, folds: 11, seg: 34 }, false);
  }
  const n = chest(q0, 1.88);
  // A cope over the shoulders, edged in gold.
  g.tube([[n[0], n[1] + 0.05, 0], [n[0], n[1] - 0.02, 0], [n[0] + 0.005, n[1] - 0.12, 0], [n[0] + 0.01, n[1] - 0.25, 0], [n[0] + 0.01, n[1] - 0.262, 0], [n[0] + 0.01, n[1] - 0.285, 0]], [[0.09, 0.1], [0.165, 0.225], [0.215, 0.295], [0.243, 0.323], [0.246, 0.326], [0.25, 0.33]], { c: (u, v) => (v > 0.75 ? C.gold : mixc(C.slate, robe, 0.55 + 0.2 * Math.sin(u * 30))), mat: MAT.script, fold: 0.09, folds: 9, seg: 30 }, false);
  // The head: no face, only cloth drawn tight, and a mouth.
  const h: P3 = [n[0] + 0.045 + r[P.nod], n[1] + 0.2 + b, 0];
  g.rod([[n[0], n[1], 0], h], 0.06, { c: C.slate, mat: MAT.cloth });
  g.ball(h, [0.128, 0.172, 0.125], { c: mixc(C.slate, C.dust, 0.4), mat: MAT.cloth, seg: 14 });
  const gape = lerp(0.6, 1, Math.max(cast, hit * 0.7)) + 0.07 * Math.sin(a.t * 2.3);
  const mo: P3 = [h[0] + 0.107, h[1] - 0.085, 0];
  g.ball(mo, [0.024, 0.052 * gape, 0.043], { c: C.black, mat: MAT.skin, seg: 9, rim: 0 });
  const lip: P3[] = [];
  for (let i = 0; i <= 12; i++) {
    const q = (i / 12) * TAU;
    lip.push([mo[0] + 0.014 - 0.014 * Math.sin(q) ** 2, mo[1] + Math.cos(q) * 0.055 * gape, Math.sin(q) * 0.046]);
  }
  g.rod(lip, 0.012, { c: mixc(C.plum, C.rose, 0.55), mat: MAT.skin, g: 0.6 });
  // The veil it wears: short over the eyes, long everywhere else.
  sheet(g, (u, v) => {
    const q = (u - 0.5) * TAU;
    const f = 1 - smooth(clamp((Math.abs(q) - 0.55) / 0.75));
    const L = lerp(0.42, 0.165, f);
    const out = 0.012 + 0.05 * v * (1 - f) + 0.012 * v * Math.sin(q * 9 + a.t * 1.3);
    return [h[0] - 0.008 + Math.cos(q) * (0.137 + out), h[1] + 0.125 - L * v, Math.sin(q) * (0.137 + out)];
  }, 30, 5, { c: (u, v) => (v > 0.88 ? C.lilac : mixc(C.slate, robe, 0.6 + 0.3 * Math.sin(u * 60))), mat: MAT.script, g: 0.85 });
  const eye = g.hurt > 0.3 ? C.bone : C.ember;
  for (const s of [-1, 1]) g.ball([h[0] + 0.146, h[1] + 0.03, s * 0.05], [0.012, 0.014, 0.021], { c: mul(eye, 2), mat: MAT.wax, glow: 1.9 * (0.9 + 0.1 * Math.sin(a.t * 5 + s)), seg: 6, rim: 0 });
  // The mitre: two round-headed lobes with the cleft between them, dark, banded and edged in gold.
  const my = h[1] + 0.115;
  for (const s of [1, -1]) {
    const lobe = (k: number) => (u: number, v: number): P3 => {
      const q = (u - 0.5) * 2 * 1.5;
      const top = 0.1 + 0.20 * Math.max(0, Math.cos(q)) ** 0.4;
      const y = top * (1 - v);
      const R = (0.142 + 0.035 * Math.sin(clamp(y / 0.2) * 1.57) - Math.max(0, y - 0.2) * 0.25) * k;
      return [h[0] - 0.008 + s * Math.cos(q) * R * 0.92, my + y, s * Math.sin(q) * R];
    };
    sheet(g, lobe(1), 14, 6, { c: (u, v) => {
      if (v < 0.09 || Math.abs(u - 0.5) < 0.05) return C.gold;
      return mixc(C.slate, C.dust, 0.3 + 0.12 * Math.sin(u * 40));
    }, mat: MAT.script, g: 0.85 });
    sheet(g, lobe(0.93), 8, 3, { c: () => mul(C.slate, 0.15), mat: MAT.cloth, rim: 0 });
  }
  g.tube([[h[0] - 0.008, my + 0.026, 0], [h[0] - 0.008, my, 0], [h[0] - 0.008, my - 0.026, 0]], [[0.143, 0.152], [0.152, 0.162], [0.144, 0.154]], { c: (u) => (Math.sin(u * 63) > 0.8 ? C.paper : C.gold), mat: MAT.metal, seg: 24, g: 0.7 }, false);
  // Two tails of it down the back.
  for (const s of [-1, 1]) g.strip([[h[0] - 0.15, my, s * 0.05], [h[0] - 0.2, my - 0.2, s * 0.07], [n[0] - 0.25, n[1] - 0.12, s * 0.08], [n[0] - 0.28 - a.wind * 0.08, n[1] - 0.42, s * 0.09]], 0.06, [0.2, 0, 1], { c: (_u, v) => (v > 0.9 ? C.gold : C.slate), mat: MAT.script });

  // Hands folded at the chain, in sleeves you could lose a child in.
  const k = n[0];
  const near: P3 = [r[P.nf] + k * 0.8, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + k * 0.8, r[P.ay] + b, r[P.as]];
  for (const [hand, s] of [[near, 1], [far, -1]] as Array<[P3, number]>) {
    const sh: P3 = [n[0] + 0.02, n[1] - 0.15, s * 0.235];
    const el = joint(sh, hand, 0.4, 0.38, [-0.25, -1, s * 0.5]);
    const wr = mix3(el, hand, 0.9);
    g.tube([sh, mix3(sh, el, 0.55), el, mix3(el, wr, 0.6), wr], [0.095, 0.095, 0.098, 0.105, 0.115], { c: (u, v) => (v > 0.93 ? C.bone : mixc(robe, C.slate, 0.25 + 0.15 * Math.sin(u * 20))), mat: MAT.script, fold: 0.12, folds: 5, seg: 14 }, false);
    // The hang of the sleeve below the wrist.
    sheet(g, (u, v) => {
      const p = mix3(el, wr, 0.15 + 0.9 * u);
      const L = (0.05 + 0.24 * u * u) * v;
      return [p[0], p[1] - 0.07 - L, p[2] + s * 0.012 * Math.sin(u * 7 + v * 3 + a.t)];
    }, 5, 3, { c: (_u, v) => (v > 0.9 ? C.bone : mixc(robe, C.slate, 0.35)), mat: MAT.script });
    g.rod([mix3(el, hand, 0.8), hand], 0.032, { c: C.bone, mat: MAT.skin });
    g.ball(hand, [0.045, 0.04, 0.034], { c: C.bone, mat: MAT.skin, seg: 8, g: 0.8 });
    for (let i = 0; i < 4; i++) {
      const p = add(hand, [0.026, 0.024 - i * 0.017, 0]);
      g.rod([p, add(p, [0.03, -0.008, -s * 0.02]), add(p, [0.022, -0.014, -s * 0.05])], 0.0095, { c: C.bone, mat: MAT.skin });
    }
  }
  // The censer: swinging at rest, lifted before the Hush, and thrown out on its chain to strike.
  const swing = Math.sin(a.t * 1.2 + a.seed) * 7 * (1 - hit) + (cast * Math.sin(a.t * 2.2)) * 6;
  const d = dir(r[P.wt] + swing, Math.sin(a.t * 0.9) * 0.06);
  const L = r[13];
  const top = add(near, [0.02, -0.03, -0.02]);
  const ch: P3[] = [];
  const cr: number[] = [];
  for (let i = 0; i <= 26; i++) {
    const v = i / 26;
    ch.push(add(add(top, d, (L - 0.13) * v), [0, -Math.sin(v * Math.PI) * 0.05 * hit, 0]));
    cr.push(i % 2 ? 0.0125 : 0.0055);
  }
  g.tube(ch, cr, { c: (_u, v) => (Math.round(v * 26) % 2 ? C.gold : mul(C.brass, 0.6)), mat: MAT.metal, seg: 6, g: 0.7 }, false);
  const ce = add(top, d, L);
  const ax = (y: number, f = 0, s = 0): P3 => {
    // The bowl hangs along its chain.
    const e: P3 = [-d[0], -d[1], -d[2]];
    const x = unit(cross(e, [0, 0, 1]));
    const z = cross(x, e);
    return add(add(add(ce, e, y), x, f), z, s);
  };
  for (let i = 0; i < 3; i++) {
    const q = (i / 3) * TAU + 0.5;
    g.rod([ax(0.14), ax(0.03, Math.cos(q) * 0.095, Math.sin(q) * 0.095)], 0.005, { c: C.brass, mat: MAT.metal });
  }
  g.tube([ax(0.115), ax(0.1), ax(0.075), ax(0.035)], [0.012, 0.035, 0.066, 0.086], { c: (u, v) => (v > 0.45 && Math.sin(u * TAU * 5) > 0.3 ? mul(C.ember, 1.6) : C.gold), mat: MAT.metal, seg: 14, g: 0.65, glow: 0.18 }, false);
  g.ball(ax(0.012), [0.077, 0.04, 0.077], { c: mul(mixc(C.ember, C.gold, 0.4), 2), mat: MAT.wax, glow: 1.6 * (0.85 + 0.15 * Math.sin(a.t * 6)), seg: 8, rim: 0 });
  g.tube([ax(0.005), ax(-0.005), ax(-0.05), ax(-0.09), ax(-0.105), ax(-0.13)], [0.092, 0.097, 0.088, 0.05, 0.022, 0.036], { c: (_u, v) => (v < 0.25 ? C.gold : C.brass), mat: MAT.metal, seg: 14, g: 0.65 });
  g.light(add(ax(0.03), [0.06, 0, 0.12]), 1.5 + 0.9 * lift, mul([1.0, 0.55, 0.26], 1.5 + 0.8 * lift));
  // Its smoke is grey, and goes up as if it were being called.
  for (let i = 0; i < 3; i++) {
    const s: P3[] = [];
    const w: number[] = [];
    for (let j = 0; j <= 9; j++) {
      const v = j / 9;
      s.push([ce[0] + Math.sin(a.t * 1.3 - v * 5 + i * 2.1) * (0.03 + 0.09 * v) - (a.wind * 0.3 + hit * 0.5) * v, ce[1] + 0.09 + v * (0.42 + 0.12 * i), ce[2] + Math.cos(a.t * 1.1 - v * 4 + i * 2) * 0.07 * v + (i - 1) * 0.03]);
      w.push(0.02 + 0.075 * Math.sin(Math.min(1, v * 1.15) * Math.PI) + 0.012 * v);
    }
    g.strip(s, w, [0.9, 0.1, 0.45], { c: (_u, v) => mul(mixc(C.lilac, C.dust, v), 0.5 * (1 - v * 0.8)), mat: MAT.script, glow: 0.7, g: 0.75 });
  }
};

// ---------------------------------------------------------------- Vespera, the Veil

const VEIL: Poses = {
  //        lean  rise  tw    -  -   the blade's grip      -  -  -  nod  blade  open
  idle:   [0.02, 0.0, 0.0, 0, 0, 0.72, 1.42, 0.24, 0, 0, 0, 0.0, 90, 0.0],
  windup: [-0.08, 0.05, -0.3, 0, 0, 0.36, 2.10, 0.34, 0, 0, 0, -0.02, 68, 0.12],
  strike: [0.20, 0.0, 0.35, 0, 0, 0.66, 1.66, 0.34, 0, 0, 0, 0.05, -34, 0.18],
  cast:   [-0.03, 0.10, 0.0, 0, 0, 0.64, 1.34, 0.30, 0, 0, 0, -0.03, 90, 0.6],
};
const VSHAPE = [
  //  y     fore  side  half the gap
  [2.87, 0.012, 0.012, 0.0], [2.852, 0.075, 0.075, 0.0], [2.80, 0.132, 0.13, 0.12], [2.72, 0.165, 0.158, 0.66], [2.58, 0.168, 0.160, 0.78], [2.46, 0.140, 0.146, 0.66],
  [2.38, 0.140, 0.175, 0.34], [2.27, 0.185, 0.262, 0.30], [2.08, 0.225, 0.30, 0.52], [1.72, 0.25, 0.325, 0.66], [1.2, 0.31, 0.39, 0.66], [0.66, 0.40, 0.475, 0.62], [0.16, 0.52, 0.585, 0.60],
];
export const vesperaVeil: Body = (g, a) => {
  const r = posed(VEIL, a.pose, a.from, a.k);
  const cast = into(a, 'cast');
  const hit = into(a, 'strike');
  const rise = r[1] + 0.03 * Math.sin(a.t * 0.9 + a.seed);
  const open = r[13];
  g.turn(0.8 + r[P.twist] * 0.5);
  const lean = r[P.lean];
  /** The line she hangs from, at a height. */
  const spine = (y: number): P3 => {
    const w = clamp(1 - y / 2.5) ** 2;
    return [lean * (y / 1.8) ** 1.6 - (a.wind * 0.3 + hit * 0.2 + 0.035 * Math.sin(a.t * 1.1 + y * 2)) * w, y + rise, 0.02 * Math.sin(a.t * 0.8 + y * 1.5) * w];
  };
  // Heights are spent where the shape is: a third of the rows on the head.
  const ys = [2.87, 2.852, 2.83, 2.80, 2.76, 2.72, 2.66, 2.59, 2.52, 2.46, 2.41, 2.36, 2.30, 2.22, 2.1, 1.94, 1.76, 1.56, 1.36, 1.16, 0.96, 0.76, 0.56, 0.36, 0.16];
  const yAt = (v: number): number => {
    const q = v * (ys.length - 1);
    const i = Math.min(ys.length - 2, Math.floor(q));
    return lerp(ys[i], ys[i + 1], q - i);
  };
  const shape = VSHAPE.slice().reverse();
  const skin = (y: number, e: number, k: number, gapMore: number): P3 => {
    const [f, s, gp] = prof(shape, y);
    const low = clamp((2.3 - y) / 2.1);
    const gap = Math.min(1.5, gp + open * 0.75 * smooth(clamp((2.3 - y) * 2)) + gapMore * clamp((2.8 - y) * 8));
    const q = gap + e * (TAU - 2 * gap);
    // Deep folds that begin at the shoulder, and the two edges rolled back like a page.
    const near = Math.min(e, 1 - e);
    const roll = 0.035 * Math.exp(-near * 26) * smooth(clamp((2.76 - y) * 6));
    const fo = 1 + low ** 0.8 * (0.075 * Math.sin(e * TAU * 8 + Math.sin(e * 9 + 1) * 1.1 + a.t * 0.35) + 0.03 * Math.sin(e * 71 + y * 2));
    const c = spine(y);
    return [c[0] + Math.cos(q) * (f * k * fo + roll), c[1] + (y < 0.3 ? 0.045 * Math.sin(e * 47 + a.t) : 0), c[2] + Math.sin(q) * (s * k * fo + roll)];
  };
  const seam = mixc(mul(C.lilac, 1.25), C.paper, 0.15 + cast * 0.85);
  const edgeK = (u: number): number => Math.exp(-Math.min(u, 1 - u) * 60);
  sheet(g, (u, v) => skin(yAt(v), u, 1, 0), 44, 24, { c: (u, v) => {
    const y = yAt(v);
    const low = clamp((2.4 - y) / 2.2);
    const base = mixc(mixc(C.plum, C.lilac, 0.3 + 0.22 * Math.sin(u * TAU * 8 + 0.8)), C.lilac, low * low * 0.6);
    // Two seams of light down either side, wandering.
    const sm = [0.17, 0.83].reduce((m, q) => Math.max(m, Math.exp(-(((u - q - 0.012 * Math.sin(y * 7 + a.t * 0.6)) / 0.014) ** 2))), 0) * clamp((2.25 - y) * 4);
    return mixc(base, seam, Math.max(edgeK(u) * clamp((2.8 - y) * 10), sm));
  }, mat: MAT.script, rim: 1.6, glow: (u, v) => {
    const y = yAt(v);
    const sm = [0.17, 0.83].reduce((m, q) => Math.max(m, Math.exp(-(((u - q - 0.012 * Math.sin(y * 7 + a.t * 0.6)) / 0.014) ** 2))), 0) * clamp((2.25 - y) * 4);
    return 0.07 + 0.12 * clamp((1.6 - y) / 1.6) + (0.8 + cast * 0.15) * Math.max(edgeK(u) * clamp((2.8 - y) * 10), sm * 0.7);
  } });
  // Inside it: the light she is standing in front of.
  sheet(g, (u, v) => skin(lerp(2.32, 0.2, v), u, 0.86, 0.12), 20, 10, { c: (u, v) => mul(mixc(C.lilac, C.plum, 0.25 + v * 0.5), 0.32 + 0.12 * Math.sin(u * 50) + cast * 0.35), mat: MAT.script, rim: 0, glow: 0.42 + cast * 0.5 });
  // The absence: the shape of a woman, and the last stars of Vell in it.
  const GONE: Array<[number, number, number]> = [[2.44, 0.05, 0.055], [2.36, 0.055, 0.065], [2.30, 0.09, 0.16], [2.2, 0.105, 0.195], [2.02, 0.11, 0.165], [1.82, 0.082, 0.118], [1.62, 0.115, 0.16], [1.42, 0.135, 0.185], [1.0, 0.13, 0.17], [0.55, 0.14, 0.185], [0.2, 0.16, 0.21]];
  g.tube(GONE.map((q) => add(spine(q[0]), [0.03, 0, 0])), GONE.map((q) => [q[1], q[2]] as [number, number]), { c: C.black, mat: MAT.cloth, seg: 18, rim: 0 });
  const gone = GONE.slice().reverse();
  for (let i = 0; i < 26; i++) {
    const y = 0.4 + rnd(i, 1) * 1.85;
    const [f, s] = prof(gone, y);
    const q = (rnd(i, 2) - 0.5) * 2.3;
    const tw = 0.5 + 0.5 * Math.sin(a.t * (1.2 + rnd(i, 3)) + i * 1.9);
    if (tw < 0.12) continue;
    const c = add(spine(y), [0.03 + Math.cos(q) * (f + 0.008), 0, Math.sin(q) * (s + 0.008)]);
    const z = (i % 5 === 0 ? 0.034 : 0.02) * (0.6 + 0.5 * tw);
    fleck(g, c, z * 0.7, z * 1.5, i % 3 ? mixc(C.frost, C.lilac, 0.4) : C.paper, { glow: 1.2 + tw * 1.3 });
  }

  // The mask, and the gold that holds the veil to it.
  const h = add(spine(2.59), [0.075 + r[P.nod], 0, 0]);
  g.ball(h, [0.085, 0.15, 0.108], { c: (_u, v) => mixc(C.paper, C.bone, 0.4 + v * 0.6), mat: MAT.skin, seg: 15, g: 0.7, glow: 0.08 }, undefined, (q) => [q[0], q[1], q[2] * (1 - Math.max(0, -q[1]) * 0.28)]);
  for (const s of [-1, 1]) {
    // Long hollow eyes, lidded, cast down.
    g.ball([h[0] + 0.071, h[1] + 0.018, s * 0.043], [0.015, 0.0145, 0.03], { c: cast > 0.05 ? mixc(C.black, mul(C.ember, 2), cast) : C.black, mat: MAT.wax, glow: cast * 1.9, seg: 8, rim: 0 });
    g.rod([[h[0] + 0.088, h[1] + 0.05, s * 0.014], [h[0] + 0.083, h[1] + 0.056, s * 0.045], [h[0] + 0.06, h[1] + 0.04, s * 0.076]], 0.0055, { c: C.dust, mat: MAT.skin });
  }
  g.ball([h[0] + 0.084, h[1] - 0.01, 0], [0.014, 0.036, 0.011], { c: C.paper, mat: MAT.skin, seg: 6, g: 0.6 });
  g.ball([h[0] + 0.077, h[1] - 0.075, 0], [0.01, 0.006, 0.024], { c: mul(C.dust, 0.6), mat: MAT.skin, seg: 6, rim: 0 });
  const cy = h[1] + 0.112;
  const band: P3[] = [];
  for (let i = 0; i <= 26; i++) band.push([spine(2.7)[0] + r[P.nod] * 0.6 + Math.cos((i / 26) * TAU) * 0.176, cy + 0.012 * Math.cos((i / 26) * TAU), Math.sin((i / 26) * TAU) * 0.17]);
  g.tube(band, [0.0125], { c: C.gold, mat: MAT.metal, seg: 6, g: 0.6, glow: 0.25 }, false);
  const gem: P3 = [band[0][0] + 0.012, cy - 0.008, 0];
  g.ball(gem, [0.012, 0.024, 0.016], { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.5, seg: 6, rim: 0 });
  const tq = spine(2.39);
  const torc: P3[] = [];
  for (let i = 0; i <= 22; i++) {
    const q = (i / 22) * TAU;
    torc.push([tq[0] + Math.cos(q) * 0.165, tq[1] - 0.045 * Math.cos(q), Math.sin(q) * 0.19]);
  }
  g.tube(torc, [0.0115], { c: C.gold, mat: MAT.metal, seg: 6, g: 0.6, glow: 0.2 }, false);

  // Veil Rend: a gold blade standing at her side on nothing but a twist of her own veil.
  const hilt: P3 = [r[P.nf] + lean * 0.8, r[P.ny] + rise + 0.03 * Math.sin(a.t * 1.6), r[P.ns]];
  const d = dir(r[P.wt] + 2 * Math.sin(a.t * 1.1));
  const sd = dir(r[P.wt] - 90);
  const sh = add(spine(2.2), [0.1, 0, 0.24]);
  const tw: P3[] = [];
  const twr: number[] = [];
  const slack = 0.26 * (1 - Math.max(hit, into(a, 'windup')) * 0.75);
  for (let i = 0; i <= 10; i++) {
    const v = i / 10;
    tw.push(add(mix3(sh, add(hilt, d, -0.12), v), [0, -Math.sin(v * Math.PI) * slack, 0.05 * Math.sin(v * 7 + a.t * 1.4) * Math.sin(v * Math.PI)]));
    twr.push(lerp(0.078, 0.014, v ** 0.6));
  }
  g.tube(tw, twr, { c: (u, v) => mixc(mixc(C.plum, C.lilac, 0.45 + 0.2 * Math.sin(u * 25 + v * 14)), C.gold, smooth(clamp((v - 0.7) * 3)) * 0.8), mat: MAT.script, fold: 0.2, folds: 4, seg: 11, glow: 0.16 }, false);
  g.rod([add(hilt, d, -0.14), add(hilt, d, 0.02)], 0.013, { c: C.brass, mat: MAT.metal });
  g.rod([add(add(hilt, d, 0.02), sd, -0.075), add(hilt, d, 0.035), add(add(hilt, d, 0.02), sd, 0.075)], 0.012, { c: C.gold, mat: MAT.metal, glow: 0.3 });
  const LB = 0.86 + 0.42 * Math.max(hit, into(a, 'windup'));
  const bp: P3[] = [];
  const bw: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const v = i / 10;
    bp.push(add(add(hilt, d, 0.04 + v * LB), sd, 0.025 * Math.sin(v * 3)));
    bw.push(i === 10 ? 0.003 : 0.046 + 0.026 * Math.sin(v * 2.9));
  }
  g.strip(bp, bw, sd, { c: (_u, v) => mixc(C.gold, C.paper, v * v * 0.7), mat: MAT.metal, glow: 0.75 + 0.5 * hit, g: 0.75 });
  g.rod(bp.slice(0, 10), 0.006, { c: mul(C.brass, 0.7), mat: MAT.metal });

  // The hem is coming apart, and what comes off it falls away.
  for (let i = 0; i < 26; i++) {
    const e = (i + 0.5) / 26;
    const p = skin(0.17, e, 1, 0);
    const L = 0.07 + 0.13 * rnd(i, 4);
    const w = 0.055 + 0.03 * rnd(i, 5);
    const o: P3 = unit([p[0] - spine(0.17)[0], 0, p[2]]);
    const f = Math.sin(a.t * 2.1 + i * 1.7) * 0.03;
    g.strip([[p[0], p[1] + 0.02, p[2]], [p[0] + o[0] * 0.02 + f * 0.4, p[1] - L * 0.5, p[2] + o[2] * 0.02], [p[0] + o[0] * 0.05 + f - a.wind * 0.06, Math.max(0.01, p[1] - L), p[2] + o[2] * 0.05]], [w, w * 0.7, 0.004], [-o[2], 0, o[0]], { c: (_u, v) => mixc(C.lilac, C.plum, v * 0.4), mat: MAT.script, glow: 0.2 });
  }
  for (let i = 0; i < 14; i++) {
    const life = (a.t * 0.16 + rnd(i, 7)) % 1;
    const q = rnd(i, 3) * TAU;
    const R = 0.42 + life * 0.35;
    const w = 0.055 * Math.sin(Math.PI * Math.min(1, life * 1.15 + 0.1)) + 0.004;
    fleck(g, [Math.cos(q) * R - a.wind * 0.4 * life + Math.sin(a.t + i) * 0.05, 1.75 * (1 - life) + 0.06, Math.sin(q) * R], w, w * 1.6, i % 2 ? C.plum : C.lilac, { mat: MAT.script, glow: 0.35, turn: a.t * (0.8 + rnd(i, 8)) + i });
  }
  g.light([0.75, 1.55 + rise, 0.35], 1.9 + cast * 1.2, mul(mixc(C.lilac, C.paper, cast * 0.4), 1.2 + cast * 0.5));
};

// ---------------------------------------------------------------- Vespera, the Choir

const CHOIR: Poses = {
  //        lean  rise  tw   fan  crane
  idle:   [0.0, 0.0, 0.0, 0.0, 0.0],
  windup: [-0.10, 0.05, -0.1, 0.18, -0.10],
  strike: [0.20, 0.0, 0.15, -0.05, 0.42],
  cast:   [-0.05, 0.08, 0.0, 0.5, -0.04],
};
export const vesperaChoir: Body = (g, a) => {
  const r = posed(CHOIR, a.pose, a.from, a.k);
  const cast = into(a, 'cast');
  const hit = into(a, 'strike');
  const br = Math.sin(a.t * 1.4 + a.seed);
  const rise = r[1] + 0.012 * br;
  const fan = 1 + r[3] * 0.55 + br * 0.03;
  const crane = r[4];
  // Turned well to us, so the three of them stand side by side.
  g.turn(1.08 + r[P.twist] * 0.5);
  const lean = r[P.lean];
  const at = (y: number, f = 0, s = 0): P3 => [lean * (y / 1.7) ** 1.6 + f - a.wind * 0.12 * clamp(1 - y / 2), y + rise * clamp(y), s];
  const cloth = (hue: number) => (u: number, v: number): RGB => {
    const base = mixc(mixc(C.plum, C.lilac, hue + 0.16 * Math.sin(u * TAU * 7 + 1)), C.slate, 0.12 + 0.25 * v * v);
    return v > 0.97 ? C.lilac : base;
  };
  // The two at the sides, leaning out from the one in the middle, their cloth hanging from the shoulder to the ground.
  const SIDE = [[2.12, 0.0, 0.17, 0.065, 0.07], [2.05, 0.0, 0.215, 0.12, 0.13], [1.93, -0.01, 0.265, 0.155, 0.17], [1.7, -0.02, 0.32, 0.175, 0.19], [1.35, -0.03, 0.35, 0.185, 0.2], [0.98, -0.03, 0.36, 0.2, 0.215], [0.6, -0.02, 0.37, 0.23, 0.245], [0.28, 0.0, 0.39, 0.275, 0.29], [0.1, 0.0, 0.41, 0.32, 0.34]];
  const tatter = (y0: number, f0: number, s0: number, rf: number, rs: number, k: number): void => {
    for (let i = 0; i < 16; i++) {
      const q = ((i + 0.5 * k) / 16) * TAU;
      const L = 0.06 + 0.1 * rnd(i + k * 20, 4);
      const w = 0.09 + 0.05 * rnd(i + k * 20, 6);
      const x = Math.cos(q);
      const z = Math.sin(q);
      const sway = Math.sin(a.t * 1.7 + i * 1.3 + k) * 0.025;
      g.strip([at(y0 + 0.02, f0 + x * rf, s0 + z * rs), at(y0 - L * 0.4, f0 + x * (rf + 0.03) + sway * 0.5, s0 + z * (rs + 0.03)), [f0 + x * (rf + 0.08) + sway, Math.max(0.012, y0 - L), s0 + z * (rs + 0.08)]], [w, w * 0.7, 0.004], [-z, 0, x], { c: (_u, v) => mixc(C.lilac, C.plum, 0.35 + 0.4 * v), mat: MAT.script, glow: 0.1 });
    }
  };
  for (const s of [-1, 1]) {
    const pts = SIDE.map((q) => at(q[0], q[1], s * q[2] * (1 + (fan - 1) * 0.6)));
    g.tube(pts, SIDE.map((q) => [q[3], q[4]] as [number, number]), { c: cloth(s > 0 ? 0.5 : 0.3), mat: MAT.script, fold: 0.2, folds: 6, seg: 30, glow: 0.03 }, false);
    tatter(0.11, 0, s * 0.41 * (1 + (fan - 1) * 0.6), 0.32, 0.34, 1 + s);
  }
  const MID = [[2.24, 0.05, 0.07, 0.075], [2.17, 0.05, 0.125, 0.145], [2.04, 0.07, 0.175, 0.205], [1.8, 0.09, 0.205, 0.225], [1.45, 0.10, 0.215, 0.225], [1.0, 0.11, 0.225, 0.23], [0.55, 0.12, 0.26, 0.255], [0.22, 0.13, 0.32, 0.31], [0.09, 0.13, 0.37, 0.36]];
  const mid = (y: number): number[] => prof(MID.slice().reverse(), y);
  g.tube(MID.map((q) => at(q[0], q[1])), MID.map((q) => [q[2], q[3]] as [number, number]), { c: cloth(0.4), mat: MAT.script, fold: 0.17, folds: 7, seg: 32, glow: 0.03 }, false);
  tatter(0.1, 0.13, 0, 0.37, 0.36, 3);
  // Seams of light where the three were joined.
  for (const s of [-1, 1]) {
    const pts: P3[] = [];
    for (let i = 0; i <= 14; i++) {
      const y = lerp(1.98, 0.12, i / 14);
      const [f, rf, rs] = mid(y);
      const e = s * (0.98 + 0.05 * Math.sin(y * 6 + a.t * 0.6));
      pts.push(at(y, f + Math.cos(e) * (rf * 1.1 + 0.02), Math.sin(e) * (rs * 1.1 + 0.02)));
    }
    g.rod(pts, 0.0095, { c: mixc(C.lilac, C.rose, 0.15 + cast * 0.4), mat: MAT.wax, glow: 0.75 + 0.25 * br + cast, seg: 5 });
  }

  // Three throats out of the shoulders, ringed like windpipes, each ending in a mask.
  for (const s of [-1, 0, 1]) {
    const beat = Math.sin(a.t * 1.4 + a.seed - Math.abs(s) * 0.7 + s * 0.4);
    const p0 = at(s ? 2.07 : 2.16, s ? 0.02 : 0.06, s * 0.19 * (1 + (fan - 1) * 0.4));
    const h: P3 = add(at(s ? 2.54 : 2.74, 0.1 + crane * (s ? 0.85 : 1) + 0.012 * beat, s * (0.47 * fan)), [0, -Math.max(0, crane) * (s ? 0.28 : 0.42) + 0.012 * beat, 0]);
    const pts: P3[] = [];
    const rad: number[] = [];
    const back: P3 = [h[0] - 0.085, h[1] - 0.05, h[2] - s * 0.02];
    // Up out of the cloth first, then over to where the mask is.
    const c1 = add(p0, [-0.05 + crane * 0.15, 0.24, s * 0.05]);
    const c2 = add(back, [-0.12, -0.12, -s * 0.05]);
    const n = 20;
    for (let i = 0; i <= n; i++) {
      const v = i / n;
      const w = 1 - v;
      const k = [w * w * w, 3 * w * w * v, 3 * w * v * v, v * v * v];
      pts.push([0, 1, 2].map((j) => p0[j] * k[0] + c1[j] * k[1] + c2[j] * k[2] + back[j] * k[3]) as P3);
      rad.push(lerp(0.074, 0.05, smooth(v)) + (i % 2 ? 0.0065 : -0.0035) + 0.008 * Math.max(0, Math.sin(v * 5 - a.t * 3 + s)) * (0.4 + cast));
    }
    g.tube(pts, rad, { c: (_u, v) => mul(mixc(mixc(C.plum, C.rose, 0.22), mixc(C.plum, C.bone, 0.3), v * 0.8), 0.8), mat: MAT.skin, seg: 11, g: 0.75 }, false);
    // The mask turns a little out, each to its own part.
    const q = s * 0.3;
    const M = (f: number, y: number, z: number): P3 => [h[0] + f * Math.cos(q) - z * Math.sin(q), h[1] + y, h[2] + f * Math.sin(q) + z * Math.cos(q)];
    // What is left of the veil goes with each of them: over the crown, down behind the throat, to the shoulder.
    sheet(g, (u, v) => {
      const e = (u - 0.5) * 2;
      const w = clamp(v / 0.42);
      const ang = e * lerp(1.0, 2.05, smooth(clamp(v * 5)));
      if (v < 0.42) {
        const y = Math.cos(w * 1.75);
        const R = Math.sin(w * 1.75);
        return M(-0.035 - Math.cos(ang * 0.98) * R * 0.09, 0.02 + y * 0.175, Math.sin(ang * 0.98) * R * 0.125);
      }
      const k = (v - 0.42) / 0.58;
      const j = lerp(pts.length - 1, 0, clamp(k * 1.12));
      const c0 = mix3(pts[Math.floor(j)], pts[Math.min(pts.length - 1, Math.floor(j) + 1)], j % 1);
      const m = smooth(clamp(k * 4));
      const from = M(-0.035, -0.01, 0);
      const c: P3 = mix3([from[0], from[1] - 0.02 - 0.04 * k, from[2]], c0, m);
      const R = lerp(0.125, 0.105, smooth(k)) + 0.025 * k * k + 0.012 * Math.sin(e * 9 + k * 4 + a.t * 0.6) * (0.4 + k);
      const an = q * (1 - m) + ang;
      return [c[0] - Math.cos(an) * R * lerp(0.75, 1, k), c[1] - 0.12 * smooth(clamp((k - 0.7) * 3.3)), c[2] + Math.sin(an) * R];
    }, 14, 13, { c: (u, v) => (u < 0.04 || u > 0.96 ? C.lilac : mixc(mixc(C.plum, C.lilac, 0.32 + 0.12 * Math.sin(u * 30)), C.slate, 0.25 * v)), mat: MAT.script, glow: (u) => (u < 0.04 || u > 0.96 ? 0.35 : 0.04) });
    const sing = 0.5 + 0.5 * cast + 0.12 * beat + 0.3 * hit;
    // A long face, hollow at the cheek, lids lowered, the mouth held open on a note.
    sheet(g, (u, v) => {
      const e = (u - 0.5) * 2 * 1.42;
      const y = Math.cos(0.14 + v * (Math.PI - 0.28));
      const w = Math.sqrt(Math.max(0, 1 - y * y));
      const low = Math.max(0, -y);
      const jaw = 1 - low * 0.42;
      const cheek = 1 - 0.13 * Math.exp(-(((y + 0.42) / 0.2) ** 2)) * Math.abs(Math.sin(e));
      const brow = 0.012 * Math.exp(-(((y - 0.36) / 0.1) ** 2)) - 0.02 * Math.exp(-(((y - 0.16) / 0.12) ** 2)) * Math.exp(-(((Math.abs(e) - 0.5) / 0.28) ** 2));
      return M(Math.cos(e) * w * 0.082 - 0.01 + brow, y * 0.163 - low * 0.03 * sing, Math.sin(e) * w * 0.106 * jaw * cheek);
    }, 16, 14, { c: (u, v) => {
      // Worn thin round the eyes and down the cheeks.
      const e = Math.abs(u - 0.5) * 2;
      return mixc(mixc(C.paper, C.bone, 0.3 + v * 0.7), C.plum, 0.35 * Math.exp(-(((e - 0.4) / 0.16) ** 2)) * Math.exp(-(((v - 0.5) / 0.16) ** 2)));
    }, mat: MAT.skin, g: 0.62, glow: 0.24 });
    for (const z of [-1, 1]) {
      // Slanted down and outward: three faces that were crying when they were made.
      g.tube([M(0.066, 0.03, z * 0.022), M(0.062, 0.026, z * 0.042), M(0.046, 0.012, z * 0.066)], [0.007, 0.0155, 0.006], { c: C.black, mat: MAT.skin, seg: 7, rim: 0 });
      if (cast > 0.05) g.ball(M(0.076, 0.024, z * 0.042), 0.007, { c: mul(C.ember, 2), mat: MAT.wax, glow: 1.8 * cast, seg: 4, rim: 0 });
      g.strip([M(0.066, 0.0, z * 0.05), M(0.06, -0.04, z * 0.05), M(0.045, -0.085, z * 0.045)], [0.007, 0.006, 0.002], [0, 0, 1], { c: mul(C.plum, 0.5), mat: MAT.skin, g: 0.5 });
    }
    g.tube([M(0.07, 0.035, 0), M(0.083, -0.012, 0), M(0.074, -0.032, 0)], [0.007, 0.011, 0.012], { c: C.bone, mat: MAT.skin, seg: 6, g: 0.6 });
    g.ball(M(0.052, -0.088 - 0.012 * sing, 0), [0.018, 0.034 * sing, 0.019], { c: mul(C.plum, 0.1), mat: MAT.skin, seg: 8, rim: 0 });
  }

  // The hole where the head was: open in the breast, its edge still burning, one ember in it.
  const hy = 1.66;
  const [hf, hr] = mid(hy);
  const o = at(hy, hf + hr + 0.03);
  const HW = 0.125 + 0.018 * cast;
  const HH = 0.19 + 0.02 * cast;
  g.ball([o[0] - 0.035, o[1], 0], [0.062, HH, HW], { c: C.black, mat: MAT.cloth, seg: 12, rim: 0 });
  const rimAt = (q: number): P3 => [o[0] - 0.05 * Math.sin(q) ** 2 + 0.006, o[1] + Math.cos(q) * HH * (1 + 0.05 * Math.sin(q * 5)), Math.sin(q) * HW * (1 + 0.06 * Math.sin(q * 7 + 1))];
  const burn: P3[] = [];
  for (let i = 0; i <= 26; i++) burn.push(rimAt((i / 26) * TAU));
  g.tube(burn, [0.013], { c: mixc(C.ember, C.rose, 0.35), mat: MAT.wax, glow: 0.8 + 0.3 * Math.sin(a.t * 2.2), seg: 6, rim: 0 }, false);
  // The veil round it hangs in tatters.
  for (let i = 0; i < 16; i++) {
    const q = (i / 16) * TAU + 0.2 * rnd(i, 1);
    const L = 0.05 + 0.13 * rnd(i, 2) * (1 + 0.6 * Math.max(0, -Math.cos(q)));
    const p = rimAt(q);
    const n: P3 = [0, Math.cos(q), Math.sin(q)];
    const sway = Math.sin(a.t * 1.9 + i * 2) * 0.012;
    g.strip([add(p, n, -0.008), add(add(p, n, 0.03), [0.016, -0.01, 0]), add(add(p, n, 0.03 + L * 0.35), [0.012 + sway, -L, sway])], [0.05, 0.045, 0.004], [0, -Math.sin(q), Math.cos(q)], { c: (_u, v) => mixc(mixc(C.ember, C.plum, 0.5), mixc(C.plum, C.lilac, 0.5), smooth(clamp(v * 1.6))), mat: MAT.script, glow: 0.16, g: 0.8 });
  }
  const pulse = 0.85 + 0.15 * Math.sin(a.t * 5);
  g.flame([o[0] + 0.03, o[1] - 0.075, 0], 0.13 + 0.07 * cast, a.t, 2, 1.7 + 1.3 * cast, 0.9 * pulse + 0.5 * cast, mixc(C.gold, C.ember, 0.35), C.ember);
  if (cast > 0.05)
    for (let i = 0; i < 14; i++) {
      const q = (i / 14) * TAU + a.t * 2;
      fleck(g, [o[0] + 0.07, o[1] + Math.cos(q) * (HH + 0.12), Math.sin(q) * (HW + 0.13)], 0.022, 0.05 * cast, i % 2 ? C.ember : C.rose, { glow: 1.8, turn: -q });
    }

  // Dust off the hem with each breath.
  for (let i = 0; i < 18; i++) {
    const life = (a.t * 0.3 + rnd(i, 9)) % 1;
    const q = rnd(i, 5) * TAU;
    const z = 0.026 * Math.sin(life * Math.PI) + 0.002;
    fleck(g, [Math.cos(q) * 0.46, 0.05 + life * (0.35 + 0.25 * br), Math.sin(q) * 0.72], z, z * 1.5, i % 3 ? C.dust : C.lilac, { glow: 0.7, turn: a.t + i });
  }
};

/** The Choir's own way of moving, while the Veil still has hers. */
let choirRig = newRig();
/**
 * The Veil coming down: her cloth goes from the hem up and sinks round her, and the three of them come up out of it.
 * `state.turn` is how far it has gone, 0 to 1; it may go back.
 */
const vesperaTurn: Body = (g, a) => {
  const k = a.state?.turn ?? 0;
  const drop = clamp((k - 0.08) / 0.5);
  const grow = clamp((k - 0.2) / 0.62);
  const dip = drop * drop * (3 - 2 * drop);
  const up = 1 - (1 - grow) ** 2.4;
  const still: Act = { ...a, pose: 'idle', from: null, k: 1 };
  const as = (here: number): Fig => {
    const f = new Fig(g.m, g.lights, g.at, g.k, g.face, 0, g.gs, here, g.hurt);
    f.bend = g.bend;
    f.lay = g.lay;
    f.air = g.air;
    f.spin = g.spin;
    return f;
  };
  if (drop < 1) {
    const veil = as(1 - drop ** 1.6);
    veil.tall = 1 - 0.5 * dip;
    veil.wide = 1 + 0.38 * dip;
    vesperaVeil(veil, still);
  }
  if (grow > 0) {
    const mine = moving.rig;
    if (grow < 0.02) choirRig = newRig();
    moving.rig = mine ? choirRig : null;
    const choir = as(clamp(0.2 + 1.7 * grow));
    choir.tall = 0.42 + 0.58 * up;
    choir.wide = 0.72 + 0.28 * up;
    vesperaChoir(choir, still);
    moving.rig = mine;
  }
  // What it was held together with, let go.
  if (drop > 0 && drop < 1) g.light([0.3, 1.2, 0.5], 2.4, mul(C.ember, 1.6 * Math.sin(Math.PI * drop)));
};

/** By sprite key: how tall they are in metres, and how to draw them. */
export const BODIES2: Record<string, { h: number; draw: Body }> = {
  wren: { h: 1.74, draw: wren },
  tollen: { h: 1.84, draw: tollenBody },
  echo: { h: 1.48, draw: echo },
  sentry: { h: 1.84, draw: sentry },
  warden: { h: 2.55, draw: warden },
  vespera1: { h: 2.92, draw: vesperaVeil },
  vespera2: { h: 2.92, draw: vesperaChoir },
  vesperaturn: { h: 2.92, draw: vesperaTurn },
};
