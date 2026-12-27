// The bosses' bodies for the lit page, with the Pruner and the Kept: what they were painted as in bosses.ts, stood
// up in the round. The numbers are metres; body.ts has the parts, cast.ts and cast2.ts the rest of the cast.
//
// Nothing here steps. What a pose or a boss's state asks for goes on a spring kept with the person (keep), and a
// rhythm that changes speed is wound on by its own clock (wind), so a change of pace never skips the beat.

import { MAT, Mesh, P3, RGB } from './gl';
import { C, Fig, POSE as P, PoseRow, Skin, joint, mix3, mixc, moving, mul, posed, spring } from './body';
import type { Act, Body, Poses } from './cast';

export const TAU = Math.PI * 2;
const { sin, cos, max, min, abs, exp } = Math;
export const clamp = (v: number): number => max(0, min(1, v));
export const smooth = (v: number): number => v * v * (3 - 2 * v);
export const ramp = (a: number, b: number, v: number): number => smooth(clamp((v - a) / (b - a)));
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: P3): P3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const dir = (deg: number, s = 0): P3 => {
  const r = (deg * Math.PI) / 180;
  const c = Math.sqrt(1 - s * s);
  return [cos(r) * c, sin(r) * c, s];
};
export const frac = (v: number): number => v - Math.floor(v);
/** The same number for the same thing every frame. */
export const rnd = (i: number, k: number): number => frac(sin(i * 127.1 + k * 311.7) * 43758.5453);
/** A life that begins and ends at nothing, so it can start over unseen. */
export const bloom = (life: number): number => sin(Math.PI * clamp(life));
export const breath = (a: Act): number => sin(a.t * 1.7 + a.seed) * 0.008;
export const chest = (r: PoseRow, y: number): P3 => [r[P.lean] * (y / 1.4) ** 1.5, y - r[P.drop] * min(1, y), 0];

// ---------------------------------------------------------------- what is kept between frames

const KEPT = new WeakMap<object, number[]>();
function shelf(): number[] | null {
  const rig = moving.rig;
  if (!rig) return null;
  let s = KEPT.get(rig);
  if (!s) KEPT.set(rig, (s = []));
  return s;
}
/** Number i of whoever is being drawn, on its way to `to`: how quick, how loose. */
export function keep(i: number, to: number, w: number, z = 1): number {
  const s = shelf();
  if (!s) return to;
  const q = i * 2;
  if (s[q] === undefined) {
    s[q] = to;
    s[q + 1] = 0;
  } else if (moving.dt > 0) {
    const r = spring(s[q], s[q + 1], to, w, z, moving.dt);
    s[q] = r[0];
    s[q + 1] = r[1];
  }
  return s[q];
}
/** A clock of its own, wound on at whatever rate is asked this moment. */
export function wind(i: number, rate: number, a: Act): number {
  const s = shelf();
  if (!s) return a.t * rate;
  const q = i * 2;
  s[q] = (s[q] ?? a.seed * 3) + rate * moving.dt;
  return s[q];
}
interface Moves {
  /** Drawn back, landing (past 1 and home again), casting, and a cast gathering slowly. */
  up: number;
  hit: number;
  cast: number;
  build: number;
}
/** Numbers 0 to 3 are the pose. */
export function moves(a: Act): Moves {
  const h = a.pose === 'strike';
  return {
    up: keep(0, a.pose === 'windup' ? 1 : 0, 12, 0.82),
    hit: keep(1, h ? 1 : 0, h ? 30 : 9, h ? 0.46 : 0.85),
    cast: keep(2, a.pose === 'cast' ? 1 : 0, 10, 0.8),
    build: keep(3, a.pose === 'cast' ? 1 : 0, a.pose === 'cast' ? 3.6 : 6),
  };
}
const st = (a: Act, k: string): number => a.state?.[k] ?? 0;

// ---------------------------------------------------------------- shared parts

/** Values down a list of stops, [v, ...values], eased between. */
export function prof(stops: number[][], v: number): number[] {
  let i = 0;
  while (i < stops.length - 2 && v > stops[i + 1][0]) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const k = smooth(clamp((v - a[0]) / (b[0] - a[0] || 1)));
  const o: number[] = [];
  for (let j = 1; j < a.length; j++) o.push(a[j] + (b[j] - a[j]) * k);
  return o;
}

interface Cloth {
  c: RGB | ((u: number, v: number) => RGB);
  mat: number;
  glow?: number;
  rim?: number;
  g?: number;
}
/** A model that is finished: its arrays cut to what is in them, since it is kept for as long as the game is open. */
export function snug(m: Mesh): Mesh {
  m.v = m.v.slice(0, m.nv * 16);
  m.i = m.i.slice(0, m.ni);
  return m;
}
/** From one place to another. */
export const apart = (a: P3, b: P3): number => {
  const x = a[0] - b[0];
  const y = a[1] - b[1];
  const z = a[2] - b[2];
  return Math.sqrt(x * x + y * y + z * z);
};
/** A surface with an edge. u runs round (toward us as it grows from straight ahead), v runs down. */
export function sheet(g: Fig, at: (u: number, v: number) => P3, nu: number, nv: number, s: Cloth): void {
  const o = g.out([0, 0, 0]);
  const pt: P3[] = [];
  const W = nu + 1;
  for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) pt.push(at(j / nu, i / nv));
  let wide = 0;
  const mr = (nv >> 1) * W;
  for (let j = 1; j <= nu; j++) wide += apart(pt[mr + j], pt[mr + j - 1]);
  let down = 0;
  const mid = nu >> 1;
  const k = g.k;
  const gs = g.gs * (s.g ?? 1) * k;
  const glow = s.glow ?? 0;
  const rim = s.rim ?? 1;
  const n: P3 = [0, 0, 0];
  const first = g.m.nv;
  for (let i = 0; i <= nv; i++) {
    if (i) down += apart(pt[i * W + mid], pt[(i - 1) * W + mid]);
    for (let j = 0; j <= nu; j++) {
      // Which way it looks: across the lines to its neighbours, turned as the body is. (No arrays: this is most of a boss.)
      const r = pt[i * W + min(nu, j + 1)];
      const l = pt[i * W + max(0, j - 1)];
      const d = pt[min(nv, i + 1) * W + j];
      const u = pt[max(0, i - 1) * W + j];
      const ax = r[0] - l[0];
      const ay = r[1] - l[1];
      const az = r[2] - l[2];
      const bx = d[0] - u[0];
      const by = d[1] - u[1];
      const bz = d[2] - u[2];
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
      let c = typeof s.c === 'function' ? s.c(j / nu, i / nv) : s.c;
      if (g.hurt > 0) c = mixc(c, [1.6, 1.5, 1.4], min(0.75, g.hurt));
      const p = g.out(pt[i * W + j]);
      g.m.put(p[0], p[1], p[2], nx / nl, ny / nl, nz / nl, (j / nu - 0.5) * wide * k, down * k, c[0], c[1], c[2], glow, s.mat, gs, g.here, rim);
    }
  }
  for (let i = 0; i < nv; i++)
    for (let j = 0; j < nu; j++) {
      const a = first + i * W + j;
      g.m.tri(a, a + W, a + 1);
      g.m.tri(a + 1, a + W, a + W + 1);
    }
}

/** A small bright leaf of something: a scrap, a spark, a shard. */
export function fleck(g: Fig, p: P3, w: number, h: number, c: RGB, mat: number, glow: number, turn = 0): void {
  const A: P3 = [-0.3 * cos(turn), sin(turn), cos(turn)];
  const up: P3 = [0.3 * sin(turn), cos(turn), -sin(turn)];
  g.strip([add(p, up, -h / 2), p, add(p, up, h / 2)], [0.002, w, 0.002], A, { c, mat, glow, rim: 0, g: 0.6 });
}
/** A ring of anything: q goes round. */
export function hoop(g: Fig, at: (q: number) => P3, n: number, w: number, s: Skin): void {
  const pts: P3[] = [];
  for (let i = 0; i <= n; i++) pts.push(at((i / n) * TAU));
  g.tube(pts, [w], { seg: 5, ...s }, false);
}
/** Sound, or light, leaving something in flat rings. */
export function rings(g: Fig, c: P3, r0: number, r1: number, t: number, k: number, ink: RGB, n = 2, sq = 1): void {
  if (k < 0.03) return;
  for (let i = 0; i < n; i++) {
    const life = frac(t + i / n);
    const R = lerp(r0, r1, life);
    const e = bloom(life) * min(1.2, k);
    hoop(g, (q) => [c[0] + cos(q) * R, c[1], c[2] + sin(q) * R * sq], 26, 0.012 * e + 0.0008, { c: mul(ink, 1.5 * e), mat: MAT.wax, glow: 1.3 * e, seg: 4, rim: 0 });
  }
}

/** A path with a back and two sides, for what lies along it. */
interface Track {
  p: P3[];
  n: P3[];
  b: P3[];
  r: number[];
}
export function track(p: P3[], r: number[]): Track {
  const n: P3[] = [];
  const b: P3[] = [];
  for (let i = 0; i < p.length; i++) {
    const T = unit(sub(p[min(p.length - 1, i + 1)], p[max(0, i - 1)]));
    const N = unit(cross([0, 0, 1], T));
    n.push(N);
    b.push(cross(T, N));
  }
  return { p, n, b, r };
}
/** v along it, e round it from the middle of its back (toward us is more), off the skin. */
export function on(k: Track, v: number, e: number, off = 0): P3 {
  const x = clamp(v) * (k.p.length - 1);
  const i = min(k.p.length - 2, Math.floor(x));
  const f = x - i;
  const c = mix3(k.p[i], k.p[i + 1], f);
  const n = mix3(k.n[i], k.n[i + 1], f);
  const b = mix3(k.b[i], k.b[i + 1], f);
  const R = lerp(k.r[i], k.r[i + 1], f) + off;
  return [c[0] + (n[0] * cos(e) + b[0] * sin(e)) * R, c[1] + (n[1] * cos(e) + b[1] * sin(e)) * R, c[2] + (n[2] * cos(e) + b[2] * sin(e)) * R];
}
export const bez = (a: P3, b: P3, c: P3, d: P3, v: number): P3 => {
  const w = 1 - v;
  const k0 = w * w * w;
  const k1 = 3 * w * w * v;
  const k2 = 3 * w * v * v;
  const k3 = v * v * v;
  return [a[0] * k0 + b[0] * k1 + c[0] * k2 + d[0] * k3, a[1] * k0 + b[1] * k1 + c[1] * k2 + d[1] * k3, a[2] * k0 + b[2] * k1 + c[2] * k2 + d[2] * k3];
};
/** Somewhere fixed to o, tipped by q in the plane it faces along. */
export const tipped = (o: P3, q: number) => {
  const c = cos(q);
  const s = sin(q);
  return (f: number, y: number, z = 0): P3 => [o[0] + f * c - y * s, o[1] + f * s + y * c, o[2] + z];
};

/** Smoke, or steam: a rope of it that swells and thins away. */
export function smoke(g: Fig, o: P3, t: number, L: number, w: number, c0: RGB, c1: RGB, seed: number, blow = 0): void {
  const p: P3[] = [];
  const r: number[] = [];
  for (let j = 0; j <= 9; j++) {
    const v = j / 9;
    const f = t * 1.4 - v * 6 + seed * 2.3;
    p.push([o[0] + 0.32 * w * sin(seed) + (0.9 * w * sin(f) - 0.45 * L * blow * v) * (0.2 + v) + 0.06 * L * sin(seed * 3) * v, o[1] + L * v, o[2] + 0.32 * w * cos(seed) + 0.8 * w * cos(f * 0.83) * (0.2 + v)]);
    r.push(w * (0.35 + 0.75 * bloom(v ** 0.8)) * (1 + 0.28 * sin(f * 1.35)) * (1 - v ** 4) + 0.001);
  }
  g.tube(p, r, { c: (_u, v) => mul(mixc(c0, c1, v), 1 - 0.72 * v), mat: MAT.hair, seg: 7, glow: 0.1, rim: 1.2 }, false);
}

/** A long garment, and where its cloth is at any height, for what is worn over it. */
interface Gown {
  at: (v: number) => { c: P3; f: number; s: number };
}
export function gown(g: Fig, a: Act, r: PoseRow, o: { top: number; hem: number; sh: [number, number]; waist: [number, number]; foot: [number, number]; c: (u: number, v: number) => RGB; mat: number; fold?: number; folds?: number; belt?: number; sway?: number; rows?: number; seg?: number; glow?: number; rim?: number }): Gown {
  const step = (r[P.ff] + r[P.bf]) * 0.5;
  const b = o.belt ?? 0.38;
  const at = (v: number): { c: P3; f: number; s: number } => {
    const c = chest(r, lerp(o.top, o.hem, v));
    const w = v * v;
    const A = v < b ? o.sh : o.waist;
    const B = v < b ? o.waist : o.foot;
    const e = smooth(v < b ? v / b : (v - b) / (1 - b));
    const stride = abs(r[P.ff] - r[P.bf]) * 0.42 * w;
    return {
      c: [c[0] + step * w - (a.wind * 0.16 + sin(a.t * 1.9 + v * 3 + a.seed) * 0.018 + sin(a.t * 5.2 - v * 7 + a.seed) * 0.024 * min(1.4, Math.abs(a.wind))) * w * (o.sway ?? 1), max(o.hem * 0.6, c[1]), sin(a.t * 1.3 + a.seed) * 0.012 * w],
      f: lerp(A[0], B[0], e) + stride,
      s: lerp(A[1], B[1], e),
    };
  };
  const n = o.rows ?? 10;
  const pts: P3[] = [];
  const rad: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const q = at(i / n);
    pts.push(q.c);
    rad.push([q.f, q.s]);
  }
  pts.unshift([pts[0][0], pts[0][1] + 0.055, 0]);
  rad.unshift([o.sh[0] * 0.55, o.sh[1] * 0.5]);
  g.tube(pts, rad, { c: o.c, mat: o.mat, fold: o.fold ?? 0.12, folds: o.folds ?? 9, seg: o.seg ?? 30, glow: o.glow, rim: o.rim }, false);
  return { at };
}
/** What hangs off a hem in rags. */
export function rags(g: Fig, a: Act, n: number, at: (q: number) => P3, len0: number, len1: number, w: number, s: Skin, seed = 0): void {
  for (let i = 0; i < n; i++) {
    const q = ((i + 0.5) / n) * TAU;
    const p = at(q);
    const L = lerp(len0, len1, rnd(i + seed, 4));
    const x = cos(q);
    const z = sin(q);
    const f = sin(a.t * 1.9 + i * 1.7 + seed) * 0.022 - a.wind * 0.03;
    g.strip([[p[0], p[1] + 0.02, p[2]], [p[0] + x * 0.02 + f * 0.4, p[1] - L * 0.5, p[2] + z * 0.02], [p[0] + x * 0.05 + f, max(0.008, p[1] - L), p[2] + z * 0.05]], [w, w * 0.7, 0.004], [-z, 0, x], s);
  }
}

// ---------------------------------------------------------------- the Leviathan

/** A serpent of every unmade name. Its armour is six plates of writing, and each name read off it lifts one away. */
export const leviathan: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const read = min(6, st(a, 'peeled'));
  const bare = keep(4, read / 6, 2);
  g.turn(0.3);
  const heave = 0.10 * sin(t * 0.7) + 0.06 * m.up - 0.05 * m.hit;
  // What is out of the water behind: three coils going over and under, each on its own time.
  const NB = 46;
  const bp: P3[] = [];
  const br: number[] = [];
  const roll = 0.42 * sin(t * 0.45) + 0.12 * sin(t * 0.83 + 1);
  for (let i = 0; i <= NB; i++) {
    const v = i / NB;
    const q = v * TAU * 2.62 - 0.9 + roll * (0.35 + v * 0.4);
    const y = -0.42 + (0.92 + 0.52 * v) * (0.5 - 0.5 * cos(q)) ** 0.85 * (1 + heave * sin(v * 9 + t * 0.6)) * ramp(-0.12, 0.2, v) * ramp(1.01, 0.92, v);
    bp.push([-1.98 + v * 2.42 + 0.05 * sin(q * 2), y, 0.26 * sin(q * 0.5 + 0.6 + 0.2 * sin(t * 0.5)) - 0.12]);
    br.push(lerp(0.03, 0.235, ramp(0, 0.45, v)) * (1 + 0.03 * sin(t * 1.3 - v * 9)) * (1 - 0.1 * bare));
  }
  const body = track(bp, br);
  // The neck, up out of the water in an S, and the head on the end of it.
  const H: P3 = [
    1.12 - 0.5 * m.up + 0.5 * m.hit - 0.12 * m.cast + 0.05 * sin(t * 0.62),
    1.86 + 0.34 * m.up - 0.66 * m.hit + 0.2 * m.cast + 0.04 * sin(t * 0.9 + 1),
    0.14 + 0.07 * sin(t * 0.5),
  ];
  const pitch = -0.10 + 0.24 * m.up - 0.5 * m.hit + 0.16 * m.cast + 0.04 * sin(t * 0.8);
  const M = tipped(H, pitch);
  const NN = 26;
  const np: P3[] = [];
  const nr: number[] = [];
  const n0: P3 = [0.52, -0.35, 0.02];
  const n1: P3 = [1.1 + 0.12 * m.up, 0.62, 0.04 + 0.05 * sin(t * 0.7)];
  const n2 = add(M(-0.95, 0.12), [-0.05 * m.hit, 0.12 + 0.2 * m.hit, 0], 1);
  const n3 = M(-0.17, -0.01);
  for (let i = 0; i <= NN; i++) {
    const v = i / NN;
    np.push(add(bez(n0, n1, n2, n3, v), [0, 0, 0.05 * sin(v * 6 - t * 1.1) * bloom(v)]));
    nr.push(lerp(0.245, 0.15, smooth(v)) * (1 + 0.05 * m.build * sin(v * 7 - t * 5)) * (1 - 0.08 * bare));
  }
  const neck = track(np, nr);
  const skin = (u: number, v: number): RGB => {
    const up = 0.5 + 0.5 * cos((u - 0.5) * TAU);
    const spot = sin(u * 31 + v * 70) * sin(v * 113 + u * 9);
    const c = mixc(mixc(mul(C.plum, 0.62), mul(C.bone, 0.42), ramp(0.22, 0.02, up)), mixc(C.lilac, C.plum, 0.25), ramp(0.5, 0.95, up));
    return spot > 0.55 ? mixc(c, C.rose, 0.6) : c;
  };
  g.tube(bp, br, { c: skin, mat: MAT.script, seg: 15, rim: 1.7 });
  g.tube(np, nr, { c: skin, mat: MAT.script, seg: 15, rim: 1.7 }, false);
  // A crest down its back, torn, like the edge of a page.
  for (const [k, n, h0] of [[body, 34, 0.12], [neck, 22, 0.17]] as Array<[Track, number, number]>)
    sheet(g, (u, v) => {
      const h = h0 * (0.55 + 0.45 * sin(u * n * 1.9) * sin(u * 17)) * ramp(0, 0.14, u) * (1 - v);
      return add(on(k, u, 0, h - 0.02), [0, 0, 0.05 * sin(u * 19 - t * 1.8) * (1 - v)]);
    }, n, 1, { c: (_u, v) => mixc(C.lilac, C.plum, 0.2 + v * 0.6), mat: MAT.script, glow: 0.1 });
  // Small writing all down the flank: whoever has not been read yet.
  for (const [k, n, v0, v1] of [[body, 40, 0.12, 0.98], [neck, 22, 0.12, 0.92]] as Array<[Track, number, number, number]>)
    for (const e of [0.95, 1.62])
      sheet(g, (u, v) => on(k, lerp(v0, v1, v), e + (0.5 - u) * -0.3, 0.004), 1, n, { c: (_u, v) => mul(mixc(C.rose, C.paper, 0.3 + 0.3 * sin(v * 40 - t * 1.6)), 1 - 0.85 * bare), mat: MAT.script, glow: 0.42 * (1 - bare * 0.8), rim: 0, g: 0.9 });
  // The six names it wears.
  const PL: Array<[Track, number, number, number]> = [[body, 0.31, 0.075, 0.35], [body, 0.66, 0.085, 0.3], [body, 0.75, 0.05, 0.85], [neck, 0.44, 0.085, 1.2], [neck, 0.64, 0.085, 1.0], [neck, 0.84, 0.075, 0.8]];
  for (let i = 0; i < 6; i++) {
    const [k, v0, half, e0] = PL[i];
    const off = keep(6 + i, read > i ? 1 : 0, 1.9);
    if (off > 0.985) continue;
    const lift = off * off;
    const size = 1 - ramp(0.45, 1, off);
    const fl = bloom(off);
    const base = on(k, v0, e0, 0.4);
    const drift: P3 = [-0.25 * lift + 0.1 * sin(t * 1.1 + i) * off, 1.15 * lift, 0.5 * off];
    sheet(g, (u, v) => {
      const e = e0 + (u - 0.5) * 2.0 * size;
      const p = on(k, v0 + (v - 0.5) * 2 * half * size, e, 0.022 + 0.035 * (1 - v) * size + 0.28 * off * (1 + 0.8 * abs(u - 0.5) * size));
      return add(mix3(p, base, lift * 0.4), drift);
    }, 8, 4, { c: (u, v) => {
      const ed = min(u, 1 - u, v, 1 - v);
      const c = ed < 0.1 ? C.gold : mixc(C.paper, C.lilac, 0.12 + 0.18 * sin(v * 9 + i));
      return mul(mixc(c, C.gold, fl * 0.45), 0.8 + 0.1 * sin(t * 1.4 + i * 1.3) - 0.1 * fl);
    }, mat: MAT.script, glow: 0.4 + 0.15 * fl, g: 1.75, rim: 1.4 });
    if (fl > 0.05) for (let j = 0; j < 7; j++) {
      const q = (j / 7) * TAU + i;
      fleck(g, add(add(base, drift), [cos(q) * 0.35 * off, sin(q) * 0.25 * off + 0.1 * off, 0.1]), 0.04 * fl, 0.075 * fl, j % 2 ? C.gold : C.paper, MAT.script, 1.6, q + t);
    }
  }

  // The head: long, flat, plated; a jaw full of half-words; one gold eye to a side.
  const gape = 0.14 + 0.03 * sin(t * 1.1) + 0.46 * m.up + 0.5 * m.cast + 0.32 * m.hit * (1 - 0.0) + 0.05 * m.build * sin(t * 7);
  const J = (f: number, y: number, z: number): P3 => {
    const q = -gape;
    const x = f + 0.12;
    return M(-0.12 + x * cos(q) - y * sin(q), -0.055 + x * sin(q) + y * cos(q), z);
  };
  const plate = (u: number, v: number): RGB => {
    const up = 0.5 + 0.5 * cos((u - 0.5) * TAU);
    return mixc(mixc(mul(C.plum, 0.7), C.lilac, ramp(0.45, 1, up) * 0.75), C.rose, 0.25 * ramp(0.7, 1, v));
  };
  g.tube([M(-0.27, 0.0), M(-0.15, 0.03), M(0.0, 0.05), M(0.13, 0.045), M(0.28, 0.02), M(0.42, 0.0), M(0.52, -0.02), M(0.565, -0.035)], [[0.13, 0.13], [0.165, 0.185], [0.165, 0.205], [0.13, 0.175], [0.092, 0.13], [0.07, 0.105], [0.05, 0.075], [0.015, 0.02]], { c: plate, mat: MAT.script, seg: 16, rim: 1.8 });
  g.tube([J(-0.12, -0.02, 0), J(0.02, -0.04, 0), J(0.18, -0.04, 0), J(0.34, -0.03, 0), J(0.46, -0.01, 0), J(0.5, 0.0, 0)], [[0.06, 0.12], [0.062, 0.155], [0.05, 0.13], [0.04, 0.098], [0.028, 0.06], 0.012], { c: (u, v) => mixc(plate(u, v), mul(C.bone, 0.4), 0.35), mat: MAT.script, seg: 12, rim: 1.4 });
  // The dark in its mouth, and what is lit at the back of it.
  g.tube([M(-0.13, -0.05), mix3(M(0.05, -0.04), J(0.05, 0.02, 0), 0.5), mix3(M(0.28, -0.04), J(0.28, 0.0, 0), 0.5)], [[0.06, 0.12], [0.045 + 0.09 * gape, 0.125], [0.012 + 0.08 * gape, 0.075]], { c: C.black, mat: MAT.cloth, seg: 9, rim: 0 });
  const lit = max(m.build, 0.35 * m.up);
  if (lit > 0.03) g.ball(mix3(M(0.12, -0.05), J(0.12, 0.03, 0), 0.5), [0.07 * lit, 0.045 * lit + 0.004, 0.07 * lit], { c: mul(mixc(C.lilac, C.paper, 0.5), 2), mat: MAT.wax, glow: 1.5 * lit, seg: 7, rim: 0 });
  for (const s of [1, -1]) {
    for (let i = 0; i < 6; i++) {
      const v = i / 5;
      const z = s * lerp(0.115, 0.05, v);
      const f = 0.08 + v * 0.42;
      const L = (i % 2 ? 0.05 : 0.085) * (1 - v * 0.3);
      g.strip([M(f, -0.05, z), M(f + 0.008, -0.05 - L * 0.6, z), M(f + 0.022, -0.05 - L, z * 0.96)], [0.032, 0.022, 0.002], [1, 0, 0.3], { c: C.paper, mat: MAT.paper, glow: 0.35, g: 0.7 });
      if (i < 5) g.strip([J(f - 0.02, 0.0, z * 0.95), J(f - 0.01, 0.055, z * 0.95)], [0.028, 0.002], [1, 0, 0.3], { c: C.bone, mat: MAT.paper, glow: 0.25, g: 0.7 });
    }
    // Brow, eye, and the veil-ends that trail from the back of the jaw.
    const e = M(0.075, 0.085, s * 0.165);
    g.ball(e, [0.042, 0.027, 0.024], { c: mul(C.gold, 2), mat: MAT.wax, glow: 1.7 + 0.5 * m.up, seg: 7, rim: 0 });
    g.ball(add(e, [0.012, 0, s * 0.018]), [0.009, 0.024, 0.01], { c: C.black, mat: MAT.wax, seg: 5, rim: 0 });
    g.tube([M(-0.1, 0.13, s * 0.15), M(0.05, 0.135, s * 0.175), M(0.19, 0.075, s * 0.135)], [0.03, 0.034, 0.012], { c: mixc(C.lilac, C.plum, 0.3), mat: MAT.script, seg: 6 });
    for (let i = 0; i < 4; i++) {
      const p: P3[] = [];
      const L = 0.62 + 0.3 * rnd(i, 2) + 0.12 * m.hit;
      const o = M(-0.2, 0.09 - i * 0.055, s * 0.13);
      for (let j = 0; j <= 7; j++) {
        const v = j / 7;
        p.push(add(o, [-L * v * (0.9 - 0.2 * m.cast), 0.06 * v - (0.35 + 0.1 * i) * v * v + 0.06 * sin(t * 2.0 - v * 5 + i * 1.4) * v + 0.25 * m.hit * v, s * (0.1 * v + 0.06 * sin(t * 1.5 - v * 4 + i) * v)]));
      }
      g.strip(p, [0.05, 0.075, 0.085, 0.08, 0.07, 0.055, 0.035, 0.004], [0.2, 0.9, 0.3], { c: (_u, v) => mixc(i % 2 ? C.lilac : C.rose, C.plum, v * 0.8), mat: MAT.script, glow: 0.18 });
    }
  }
  g.light(M(0.45, -0.02, 0.25), 1.2 + 0.8 * lit, mul(mixc(C.gold, C.lilac, clamp(m.cast)), 0.8 + 1.5 * lit));
  g.light([-0.2, 1.1, 1.0], 1.7, mul(mixc(C.lilac, C.rose, 0.4), 1.2 * (1 - 0.6 * bare)));
  // Half-words, coming out.
  if (m.cast > 0.03)
    for (let i = 0; i < 20; i++) {
      const life = frac(t * 0.75 + rnd(i, 1));
      const q = (rnd(i, 2) - 0.5) * 1.1;
      const o = M(0.3 + life * 1.15, -0.05 + q * life * 0.7 + 0.06 * sin(t * 4 + i), (rnd(i, 3) - 0.5) * (0.1 + 0.7 * life));
      const z = bloom(life) * m.cast;
      fleck(g, o, 0.055 * z, 0.09 * z, i % 3 ? C.lilac : C.paper, MAT.script, 1.5, q * 2 + life * 2);
    }
  // Where it goes through the water, the water knows.
  const foam: RGB = mixc(C.rose, C.lilac, 0.45);
  const wet = (p: P3, R: number, i: number): void => {
    for (let q = 0; q < 2; q++) {
      const life = frac(t * 0.38 + i * 0.37 + q * 0.5);
      hoop(g, (w) => [p[0] + cos(w) * R * (1.05 + life * 0.75), 0.016, p[2] + sin(w) * R * (1.05 + life * 0.75)], 14, 0.011 * bloom(life) + 0.0006, { c: mul(foam, bloom(life)), mat: MAT.water, glow: 0.7, seg: 3, rim: 0 });
    }
  };
  let nth = 0;
  for (let i = 0; i < NB; i++) if (bp[i][1] < 0 !== bp[i + 1][1] < 0) wet(mix3(bp[i], bp[i + 1], -bp[i][1] / (bp[i + 1][1] - bp[i][1])), br[i] * 1.15, nth++);
  wet(on(neck, 0.13, 0, -0.2), 0.3, 7);
  for (let i = 0; i < 12; i++) {
    const life = frac(t * (0.7 + 0.3 * rnd(i, 5)) + rnd(i, 6));
    const p = i < 8 ? on(body, 0.2 + 0.75 * rnd(i, 7), 2.3) : on(neck, 0.3 + 0.6 * rnd(i, 7), 3);
    const y = lerp(p[1], 0, life * life);
    if (y > 0.03) fleck(g, [p[0], y, p[2] + 0.05], 0.014, 0.05 * bloom(life), C.frost, MAT.water, 0.8);
  }
};

// ---------------------------------------------------------------- the Everkept

/** Everything the world would not put down, in one heap. It is spoken for in layers, and each one read through falls off it. */
export const everkept: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const phase = st(a, 'phase');
  const ph = keep(4, phase, 2.6);
  const lit = (p: number): number => clamp(1.2 - abs(ph - p) * 1.4) * (0.8 + 0.2 * sin(t * 2.3)) + 0.45 * clamp(1 - abs(ph - p)) * m.cast;
  /** Ink, bells, glass, salt, stones: how far each has gone from it. */
  const gone = [0, 1, 2, 3, 4].map((p) => keep(5 + p, phase > p ? 1 : 0, 1.5));
  g.turn(0.22);
  const br = sin(t * 0.8);
  const thin = 1 - 0.30 * ramp(1, 5, ph);
  const lean = -0.20 * m.up + 0.34 * m.hit + 0.025 * sin(t * 0.5);
  const tall = 1 + 0.018 * br + 0.05 * m.up - 0.07 * m.hit + 0.035 * m.cast;
  const HEAP = [[0, 1.34, 0.74], [0.35, 1.26, 0.70], [0.8, 1.1, 0.62], [1.25, 0.94, 0.55], [1.58, 0.78, 0.47], [1.8, 0.52, 0.36], [1.94, 0.37, 0.30], [2.12, 0.31, 0.27], [2.24, 0.1, 0.1]];
  const shape = (y: number): number[] => prof(HEAP, y);
  /** From the heap at rest to the heap as it stands this moment. */
  const T = (p: P3): P3 => [p[0] + 0.16 * (max(0, p[1]) / 2.2) ** 3 + lean * (max(0, p[1]) / 2) ** 1.5 * 1.5, max(0.006, p[1] * tall), p[2]];
  /** A place on it: q round from straight at us, off the surface. */
  const S = (q: number, y: number, off = 0): P3 => {
    const [x, z] = shape(y);
    return [sin(q) * (x * thin + off), y, cos(q) * (z * thin + off)];
  };
  /** The same place once its layer lets go: out, over, and down to the floor, and less of it. */
  const fall = (p: P3, k: number, i: number): { p: P3; z: number; turn: number } => {
    const e = clamp(k * 1.5 - rnd(i, 21) * 0.5);
    const out = unit([p[0], 0, p[2] + 0.25]);
    return { p: T([p[0] + out[0] * 0.65 * e, p[1] * (1 - e * e) + 0.25 * bloom(e), p[2] + out[2] * 0.5 * e]), z: 1 - ramp(0.55, 1, e), turn: e * (rnd(i, 22) - 0.5) * 5 };
  };

  // What is under it all: dark, soaked, heavy, breathing.
  const cp: P3[] = [];
  const cr: Array<[number, number]> = [];
  for (let i = 0; i <= 13; i++) {
    const y = 2.24 * (1 - (i / 13) ** 1.35);
    const [x, z] = shape(y);
    cp.push(T([0, y, 0]));
    const w = 0.86 + 0.02 * sin(t * 0.8 - i * 0.5);
    cr.push([x * thin * w, z * thin * w]);
  }
  // Up and down here is the tube's fore and aft: the heap is broad across the page.
  g.tube(cp, cr, { c: (u, v) => {
    const c = mixc(mixc(C.panel, C.slate, 0.35 + 0.3 * sin(u * 40 + v * 5)), C.plum, 0.25 + 0.2 * sin(v * 11 + u * 6));
    return mixc(c, mul(C.ember, 1.1), 0.3 * ramp(4.2, 5, ph) * ramp(0.2, 1, sin(u * TAU * 11 + v * 5)));
  }, mat: MAT.script, fold: 0.16, folds: 11, seg: 30, glow: 0.05 + 0.05 * ramp(4, 5, ph), rim: 1.6 }, false);

  // The salted dead at the foot of it, close together, a hand on the next one's shoulder.
  if (gone[3] < 0.995) {
    const L = lit(3);
    const salt = (k: number) => (u: number, v: number): RGB => mul(mixc(mixc(C.sage, C.paper, 0.35 + 0.3 * k), C.paper, clamp(ramp(0.7, 1, v) * 0.7 + L * 0.6) * (0.75 + 0.25 * sin(u * 30))), 0.72);
    const sh: P3[] = [];
    const zs: number[] = [];
    for (let i = 0; i < 12; i++) {
      const q = lerp(-1.52, 1.52, (i + 0.35 * (rnd(i, 4) - 0.5)) / 11);
      // Pressed in close, two deep, tall and small.
      const f = fall(add(S(q, 0, (i % 2 ? 0.05 : -0.13) + 0.05 * rnd(i, 3)), [0, 0, 0.02]), gone[3], i);
      const z = f.z * (i % 2 ? 0.86 + 0.14 * rnd(i, 1) : 1.0 + 0.2 * rnd(i, 1));
      const c = f.p;
      const sw = 0.014 * sin(t * 0.7 + i * 0.9) + (rnd(i, 5) - 0.5) * 0.07;
      const fw = cos(q);
      const sd = sin(q);
      const tip = f.turn * 0.2;
      const y0 = c[1] - 0.006;
      sh.push([c[0] + sw + tip * 0.5, y0 + 0.62 * z, c[2]]);
      zs.push(z);
      if (z < 0.02) continue;
      g.tube([[c[0] + sw + tip * 0.6, y0 + 0.7 * z, c[2]], [c[0] + sw + tip * 0.5, y0 + 0.63 * z, c[2]], [c[0] + sw * 0.7 + tip * 0.3, y0 + 0.38 * z, c[2]], [c[0], y0, c[2]]], [[0.035 * z, 0.04 * z], [0.115 * z, 0.085 * z], [0.098 * z, 0.082 * z], [0.145 * z, 0.12 * z]], { c: salt(rnd(i, 2)), mat: MAT.stone, fold: 0.14, folds: 5, seg: 10, glow: 0.05 + 0.4 * L }, false);
      // Heads bowed, long, wrapped: nobody in particular, and everybody.
      const h: P3 = [c[0] + sw + tip * 0.7 + sd * 0.045 * z, y0 + 0.78 * z, c[2] + fw * 0.05 * z];
      g.ball(h, [0.056 * z, 0.092 * z, 0.06 * z], { c: salt(0.8), mat: MAT.stone, seg: 7, glow: 0.06 + 0.42 * L });
      g.ball(add(h, [sd * 0.034 * z, -0.018 * z, fw * 0.034 * z]), [0.03 * z, 0.045 * z, 0.032 * z], { c: mul(C.slate, 0.35), mat: MAT.skin, seg: 5, rim: 0 });
    }
    for (let i = 0; i < 11; i++) {
      const z = min(zs[i], zs[i + 1]) * (1 - clamp(gone[3] * 5));
      if (z < 0.05) continue;
      const b = i % 2 ? sh[i] : sh[i + 1];
      const e = i % 2 ? sh[i + 1] : sh[i];
      g.tube([add(b, [0, 0.0, 0.07]), add(mix3(b, e, 0.5), [0, 0.0, 0.12]), add(e, [0, 0.045, 0.08])], [0.036 * z, 0.03 * z, 0.024 * z], { c: salt(0.6), mat: MAT.stone, seg: 6, glow: 0.05 + 0.3 * L });
    }
  }
  // Ash-stones, driven in above them, a line cut in each.
  if (gone[4] < 0.995) {
    const L = lit(4);
    for (let i = 0; i < 9; i++) {
      const row = i % 2;
      const q = lerp(-1.42, 1.42, i / 8);
      const f = fall(S(q, 0.94 + row * 0.2, 0.0), gone[4], i + 20);
      const z = f.z * (0.85 + 0.3 * rnd(i, 8));
      if (z < 0.02) continue;
      const r = (rnd(i, 9) - 0.5) * 0.5 - q * 0.22 + f.turn;
      const Y: P3 = [sin(r), cos(r), 0.12];
      const X: P3 = [cos(q * 0.8), -sin(r) * cos(q * 0.8), -sin(q * 0.8)];
      g.box(f.p, [0.13 * z, 0.19 * z, 0.05 * z], { c: mixc(C.slate, C.dust, 0.25 + 0.4 * rnd(i, 10)), mat: MAT.stone }, X, Y);
      const o = add(f.p, [sin(q) * 0.058 * z, 0, cos(q) * 0.058 * z]);
      for (let k = 0; k < 2; k++) g.strip([add(add(o, X, -0.075 * z), Y, (0.05 - k * 0.09) * z), add(add(o, X, (0.075 - k * 0.03) * z), Y, (0.05 - k * 0.09) * z)], 0.032 * z, Y, { c: mul(C.ember, 1.2 + L), mat: MAT.script, glow: 0.35 + 1.3 * L, g: 0.8, rim: 0 });
    }
  }
  // Glass trees, grown out between the stones.
  if (gone[2] < 0.995) {
    const L = lit(2);
    const glass = (u: number, v: number): RGB => mixc(mixc(C.lilac, C.frost, 0.3 + 0.7 * v), C.paper, 0.3 * L + 0.2 * sin(u * 12));
    for (let i = 0; i < 6; i++) {
      const q = lerp(-1.35, 1.35, i / 5) + 0.1 * (i % 2);
      const f = fall(S(q, 1.28 + 0.16 * (i % 2), -0.04), gone[2], i + 40);
      const z = f.z * (0.85 + 0.3 * rnd(i, 12));
      if (z < 0.02) continue;
      const w = 0.03 * sin(t * 0.8 + i * 1.3) + 0.05 * a.wind + f.turn * 0.12;
      const out: P3 = [sin(q) * 0.42, 1, cos(q) * 0.34];
      const at = (h: number, x = 0, d = 0): P3 => add(f.p, [out[0] * h + w * h * h * 3 + x, h * 0.92, out[2] * h + d], z);
      g.tube([at(-0.06), at(0.14), at(0.34), at(0.56)], [0.034 * z, 0.026 * z, 0.018 * z, 0.005 * z], { c: glass, mat: MAT.glass, glow: 0.14 + 0.6 * L, rim: 2.2, seg: 6 }, false);
      for (let k = 0; k < 4; k++) {
        const h = 0.14 + k * 0.09;
        const s = k % 2 ? 1 : -1;
        const e = at(h + 0.13 + 0.03 * k, s * (0.17 - k * 0.018), 0.05 * (k - 1));
        g.tube([at(h), mix3(at(h), e, 0.55), e], [0.014 * z, 0.01 * z, 0.003 * z], { c: glass, mat: MAT.glass, glow: 0.16 + 0.6 * L, rim: 2, seg: 4 }, false);
        fleck(g, add(e, [0, -0.02, 0.01]), 0.075 * z, 0.13 * z, k % 2 ? C.frost : mixc(C.rose, C.lilac, 0.6), MAT.glass, 0.35 + 0.9 * L, 0.5 * sin(t * 1.3 + i + k));
      }
    }
  }
  // Bells, hung wherever there was a hook.
  if (gone[1] < 0.995) {
    const L = lit(1);
    for (let i = 0; i < 5; i++) {
      const q = [-1.15, -0.45, 0.25, 0.85, 1.45][i];
      const f = fall(S(q, 1.72 + 0.14 * (i % 2), 0.13), gone[1], i + 60);
      const z = f.z * (0.9 + 0.25 * rnd(i, 13));
      if (z < 0.02) continue;
      const sw = 0.13 * sin(t * 1.6 + i * 1.9) + 0.5 * m.hit * (0.6 + 0.4 * rnd(i, 14)) - 0.25 * m.up + f.turn * 0.4 + 0.25 * L * sin(t * 5 + i * 1.9);
      const B = tipped(f.p, sw);
      g.tube([B(0, 0.1 * z), B(0, 0.075 * z), B(0, 0.0), B(0, -0.1 * z), B(0, -0.16 * z), B(0, -0.175 * z)], [0.02 * z, 0.062 * z, 0.078 * z, 0.092 * z, 0.122 * z, 0.126 * z], { c: (u, v) => mixc(mixc(mul(C.brass, 0.75), C.gold, v > 0.8 ? 0.8 : 0.12 + 0.3 * sin(u * TAU + 1)), C.paper, 0.2 * L), mat: MAT.metal, seg: 12, glow: 0.06 + 0.5 * L, rim: 1.6 }, false);
      g.ball(B(-0.03 * sin(t * 1.6 + i * 1.9 - 0.7), -0.18 * z), 0.026 * z, { c: C.brass, mat: MAT.metal, seg: 5 });
      if (gone[1] < 0.03) g.rod([add(f.p, [0, 0.1, 0]), add(f.p, [-sin(q) * 0.08, 0.24, -0.1])], 0.009, { c: C.brass, mat: MAT.metal });
    }
  }
  // Pages out of every register, over all of it, never still.
  if (gone[0] < 0.995) {
    const L = lit(0);
    for (let i = 0; i < 30; i++) {
      const q = (rnd(i, 15) - 0.5) * 3.1;
      const y = 0.55 + 1.6 * rnd(i, 16);
      const f = fall(S(q, y, 0.07), gone[0], i + 80);
      const z = f.z * (0.8 + 0.5 * rnd(i, 17));
      if (z < 0.02) continue;
      const fl = 0.35 * sin(t * (1.2 + rnd(i, 18)) + i) + 0.4 * a.wind + 0.8 * m.hit;
      const r = (rnd(i, 19) - 0.5) * 1.3 + f.turn;
      const A: P3 = [cos(r) * cos(q * 0.7), sin(r), -sin(q * 0.7) * cos(r)];
      const D: P3 = unit([sin(r) + 0.25 * sin(q) * fl, -cos(r), 0.35 * cos(q) * (0.4 + fl)]);
      const o = add(f.p, [sin(q) * 0.05 * L, 0.03 * L, 0.05 * L]);
      g.strip([o, add(add(o, D, 0.1 * z), [0, 0, 0.02 * fl]), add(add(o, D, 0.2 * z), [0.03 * fl * sin(q), 0.015 * fl, 0.07 * fl])], 0.155 * z, A, { c: (_u, v) => mul(mixc(mixc(C.bone, C.paper, L), C.lilac, 0.25 * v), 0.8), mat: MAT.paper, glow: 0.05 + 0.22 * L, g: 0.75 });
    }
  }
  // Every lamp anyone ever lit for anyone. There were always more of them underneath.
  const blaze = lit(5);
  const more = ramp(4, 5, ph);
  for (let i = 0; i < 26; i++) {
    const top = i < 8;
    const show = top ? 1 : clamp(more * 1.6 - rnd(i, 25) * 0.6);
    if (show < 0.02) continue;
    const q = top ? lerp(-1.4, 1.4, i / 7) : lerp(-1.45, 1.45, ((i - 8) * 0.382) % 1);
    const y = top ? 2.0 + 0.24 * cos(q) - 0.05 * (i % 2) : lerp(0.3, 1.75, (i - 8) / 17);
    const base = T(S(q, y, 0.0));
    const h = (top ? 0.18 + 0.2 * rnd(i, 27) : 0.05) * show;
    const sw = 0.03 * sin(t * 1.1 + i * 1.7) + 0.06 * a.wind - 0.08 * m.hit;
    const p = add(base, [sin(q) * (top ? 0.2 : 0.07) + sw, h, cos(q) * 0.1 + 0.02]);
    const z = show * (0.85 + 0.3 * rnd(i, 28));
    g.rod([add(base, [0, -0.05 * show, 0]), add(p, [0, 0.1 * z, 0])], 0.009 * show, { c: C.brass, mat: MAT.metal, seg: 4 });
    g.tube([add(p, [0, 0.09 * z, 0]), add(p, [0, 0.055 * z, 0])], [0.014 * z, 0.058 * z], { c: C.brass, mat: MAT.metal, seg: 7, g: 0.7 });
    g.tube([add(p, [0, -0.06 * z, 0]), add(p, [0, -0.085 * z, 0])], [0.052 * z, 0.045 * z], { c: C.brass, mat: MAT.metal, seg: 7, g: 0.7 });
    const fk = 0.88 + 0.12 * sin(t * 7.1 + i * 2.3) * sin(t * 4.3 + i);
    const w = (0.55 + 0.75 * blaze) * fk;
    g.ball(add(p, [0, -0.004, 0]), [0.036 * z, 0.05 * z, 0.036 * z], { c: mul(mixc(C.ember, C.gold, 0.45 + 0.55 * clamp(blaze)), 1.7), mat: MAT.wax, glow: 1.5 * w, seg: 6, rim: 0 });
  }
  g.light(T([0.1, 2.25, 0.55]), 1.6 + 1.5 * blaze, mul([1.0, 0.6, 0.27], 1.5 + 2.2 * blaze));
  const ink = [mixc(C.frost, C.paper, 0.5), C.gold, C.frost, C.paper, C.ember, C.gold];
  const li = min(5, max(0, Math.floor(ph)));
  const now = mixc(ink[li], ink[min(5, li + 1)], ph - li);
  g.light(T([0.35, lerp(0.7, 1.4, 0.5 + 0.5 * cos(ph * 1.2)), 1.7]), 1.6, mul(now, 0.38 + 0.9 * m.cast + 0.3 * m.up));
  // When it speaks, what it is made of stirs.
  const stir = max(m.build, 0.4 * m.up);
  if (stir > 0.03) for (let i = 0; i < 18; i++) {
    const life = frac(t * 0.5 + rnd(i, 30));
    const q = (rnd(i, 31) - 0.5) * 3 + life * 1.2;
    const z = bloom(life) * stir;
    fleck(g, T(add(S(q, 0.5 + 1.7 * life, 0.2 + 0.2 * life), [0, 0, 0.1])), 0.035 * z, 0.07 * z, now, MAT.script, 1.4, q * 2 + t);
  }
};

// ---------------------------------------------------------------- the First Name

/** The first thing ever sung, curled up on the floor of the aether. It has no letters. It has one eye. */
export const firstname: Body = (g, a) => {
  const m = moves(a);
  const asleep = keep(4, st(a, 'sleep') > 0 ? 1 : 0, 2.2);
  const awake = keep(5, st(a, 'awake') > 0 ? 1 : 0, 2.2);
  const drawn = keep(6, st(a, 'breath') > 0 ? 1 : 0, 1.6);
  const t = a.t;
  const b = sin(wind(7, lerp(lerp(0.9, 1.25, awake), 0.55, asleep) * (1 - 0.92 * drawn), a));
  const slow = wind(8, lerp(0.10, 0.03, asleep) + 0.12 * awake + 0.5 * m.cast, a);
  const swell = 1 + 0.028 * b * (1 + asleep) + 0.075 * drawn + 0.05 * m.up - 0.05 * m.hit + 0.03 * m.cast;
  const roll = -0.16 * m.up + 0.34 * m.hit + 0.015 * sin(t * 0.3);
  g.turn(0.12);
  // One long curl, thick outside and thin at the heart, heaped toward us as it goes in.
  const N = 88;
  const TURNS = 2.32;
  const pts: P3[] = [];
  const rad: number[] = [];
  for (let i = 0; i <= N; i++) {
    const v = i / N;
    const q = -0.12 - v * TAU * TURNS + roll * ramp(0.04, 0.2, v);
    const R = lerp(1.42, 0.08, v ** 0.86) * swell + 0.12 * ramp(0.16, 0.0, v);
    const tail = 1 - ramp(0.1, 0.24, v);
    const y = 1.12 + sin(q) * R * 0.70 * (1 + 0.02 * b) + 0.07 * m.up;
    pts.push([cos(q) * R * 1.04, max(0.12, y), 0.46 * v + 0.5 * tail * ramp(0, 0.1, v) + 0.12 * tail]);
    const w = prof([[0, 0.02], [0.07, 0.10], [0.2, 0.27], [0.4, 0.335], [0.62, 0.27], [0.82, 0.2], [1, 0.13]], v)[0];
    rad.push(w * (1 + 0.022 * sin(i * 1.571) + 0.05 * sin(v * 26 - slow * 9) * (0.4 + m.cast)) * (1 + 0.04 * b));
  }
  const k = track(pts, rad);
  /** How strongly it is still being sung, along the length of it: slow lights going out from the heart. */
  const pulse = (v: number): number => {
    const d = abs(frac(v * 2.4 + slow) - 0.5);
    return exp(-((d / 0.09) ** 2)) * ramp(0.03, 0.4, v) * (1 - 0.75 * asleep) * (1 - 0.6 * drawn);
  };
  g.tube(pts, rad, { c: (u, v) => {
    const c = v < 0.42 ? mixc(mul(C.plum, 0.85), C.lilac, ramp(0.06, 0.42, v)) : v < 0.72 ? mixc(C.lilac, C.bone, ramp(0.42, 0.72, v)) : mixc(C.bone, C.paper, ramp(0.72, 0.9, v));
    const ring = 0.82 + 0.18 * sin(v * N * 1.571);
    return mul(mixc(c, C.paper, 0.6 * pulse(v)), (0.45 + 0.55 * ring) * (1 + 0.55 * pulse(v) + 0.15 * m.cast) * (0.8 + 0.2 * sin(u * TAU * 3 + v * 40)));
  }, mat: MAT.wax, seg: 16, glow: 0.11 + 0.05 * awake + 0.09 * m.build, rim: 1.5 });
  // Where it was sung hardest.
  const heart = pts[N];
  const hk = 0.75 + 0.25 * b;
  g.ball(add(heart, [0, 0, 0.05]), [0.17, 0.15, 0.13], { c: C.paper, mat: MAT.wax, glow: 0.35 + 0.2 * hk + 0.6 * m.build + 0.15 * awake, seg: 11, rim: 0 });
  g.light(add(heart, [0.1, 0.1, 0.8]), 1.9 + 0.7 * m.build, mul(mixc(C.paper, C.lilac, 0.35), (0.6 + 0.2 * b) * (1 - 0.4 * asleep) + 0.8 * m.build));

  // The eye, far up on the curl. Tired, it is barely open; asleep, a line; awake, it is looking at you.
  const glance = max(clamp(m.up), clamp(m.hit), clamp(m.cast));
  const open = clamp(lerp(0.10 + 0.05 * sin(t * 0.37), 0.62, glance) * (1 - awake) + awake * (0.92 + 0.05 * sin(t * 0.6))) * (1 - asleep) * (1 - 0.965 * exp(-(((frac(t * 0.11) - 0.5) / 0.012) ** 2)));
  const ev = 0.29;
  const ei = Math.round(ev * N);
  const er = k.r[ei];
  const el = Math.hypot(...sub(k.p[ei + 1], k.p[ei])) * N;
  /** On the skin of it: x along the eye, y up it. */
  const E = (x: number, y: number, off: number): P3 => on(k, ev + x / el, 1.28 - y / er, off);
  const HW = 0.31;
  const lid = (x: number, s: number): number => s * (0.175 * open + 0.004) * (1 - (x / HW) ** 2) - 0.028 * (1 - (x / HW) ** 2) * (1 - open);
  if (open > 0.015) {
    sheet(g, (u, v) => {
      const x = (0.5 - u) * 2 * HW;
      return E(x, lerp(lid(x, 1), lid(x, -1), v), 0.02);
    }, 14, 4, { c: (u, v) => {
      const d = Math.hypot((u - 0.45) * 2.6, (v - 0.5) * 1.0);
      return mul(mixc(C.gold, mixc(C.ember, C.plum, 0.3), ramp(0.3, 0.75, d)), 1.5);
    }, mat: MAT.wax, glow: 0.7 + 0.6 * awake + 0.4 * glance, rim: 0 });
    const look = 0.045 + 0.02 * sin(t * 0.43) + 0.03 * m.hit;
    sheet(g, (u, v) => {
      const y = lerp(1, -1, v) * 0.165 * open;
      const w = (0.018 + 0.03 * awake) * Math.sqrt(max(0, 1 - (y / (0.17 * open)) ** 2)) + 0.004;
      return E(look - (u - 0.5) * 2 * w, y - 0.028 * (1 - open), 0.032);
    }, 2, 6, { c: C.black, mat: MAT.wax, rim: 0 });
  }
  for (const s of [1, -1]) {
    const l: P3[] = [];
    for (let i = 0; i <= 12; i++) {
      const x = lerp(-HW, HW, i / 12);
      l.push(E(x, lid(x, s), 0.02));
    }
    g.tube(l, [0.008, 0.017, 0.022, 0.024, 0.024, 0.022, 0.017, 0.008].flatMap((q) => [q, q]).slice(1, 14), { c: mixc(C.plum, C.lilac, 0.35), mat: MAT.wax, seg: 6, rim: 1.4 });
  }
  if (open > 0.2) g.light(E(0, 0, 0.5), 1.0, mul(C.gold, 1.2 * open));
  // The fold of skin over it, years deep.
  for (let i = 1; i < 3; i++) g.rod([-1, -0.5, 0, 0.5, 1].map((x) => E(x * (HW + 0.02), lid(x * HW, 1) + 0.032 * i + 0.02 * i * (1 - x * x), 0.004)), 0.009, { c: mul(C.plum, 0.7), mat: MAT.wax });

  // A thread for every name since, going up off it and out of sight.
  const still = 1 - 0.95 * drawn;
  const sway = wind(9, 0.55 * still + 1.2 * m.cast, a);
  for (let i = 0; i < 26; i++) {
    const q = lerp(-0.62, 0.62, (i + rnd(i, 1) * 0.8) / 26) + 0.02;
    const x0 = sin(q * 1.5) * 1.42 * swell;
    const top = 2.55 + 0.45 * rnd(i, 2);
    const y0 = 1.12 + 0.98 * Math.sqrt(max(0.05, 1 - (x0 / 1.5) ** 2)) * swell;
    const z0 = 0.25 * (rnd(i, 3) - 0.35);
    const p: P3[] = [];
    for (let j = 0; j <= 8; j++) {
      const v = j / 8;
      p.push([x0 * (1 - 0.12 * v * drawn) + 0.075 * v * sin(sway + i * 1.3 - v * 2.6), lerp(y0, top, v), z0 + 0.04 * v * cos(sway * 0.8 + i)]);
    }
    const up = slow * 2.2 + rnd(i, 4);
    g.strip(p, [0.013, 0.011, 0.010, 0.009, 0.008, 0.007, 0.006, 0.004, 0.001], [1, 0, 0.2], { c: (_u, v) => mul(mixc(C.bone, C.lilac, 0.3 + 0.4 * v), (0.55 + 1.6 * exp(-((abs(frac(v * 0.8 - up) - 0.5) / 0.12) ** 2)) + 0.8 * m.build) * (1 - 0.45 * asleep)), mat: MAT.wax, glow: 0.85, rim: 0, g: 0.7 });
  }
  // Singing: the sound leaves its heart standing up, not lying down.
  if (m.cast > 0.03) for (let i = 0; i < 3; i++) {
    const life = frac(t * 0.62 + i / 3);
    const e = bloom(life) * m.cast;
    const R = 0.25 + life * 1.45;
    hoop(g, (q) => [heart[0] + cos(q) * R, heart[1] + sin(q) * R * 0.82, heart[2] + 0.32], 30, 0.014 * e + 0.0006, { c: mul(mixc(C.paper, C.gold, 0.3), 1.5 * e), mat: MAT.wax, glow: 1.3 * e, seg: 4, rim: 0 });
  }
  // Drawing breath: the aether goes in.
  if (drawn > 0.03) for (let i = 0; i < 16; i++) {
    const life = frac(t * 0.32 + rnd(i, 7));
    const q = rnd(i, 8) * TAU;
    const R = 1.9 * (1 - life) ** 1.3 + 0.12;
    const z = bloom(life) * drawn;
    fleck(g, [heart[0] + cos(q) * R, heart[1] + sin(q) * R * 0.75, heart[2] + 0.3], 0.03 * z, 0.06 * z, i % 3 ? C.lilac : C.paper, MAT.wax, 1.3, q + life * 2);
  }
};

// ---------------------------------------------------------------- the Hour-Keeper

const BIGBELL: Array<[number, number]> = [[2.0, 0.04], [1.985, 0.17], [1.93, 0.31], [1.82, 0.405], [1.62, 0.455], [1.36, 0.495], [1.08, 0.55], [0.8, 0.625], [0.54, 0.715], [0.32, 0.815], [0.16, 0.905], [0.06, 0.965], [0.0, 0.975]];
/** A radius read off a bell's outline, by height above the lip. */
const bellAt = (B: Array<[number, number]>, y: number): number => {
  for (let i = 0; i + 1 < B.length; i++) if (y <= B[i][0] && y >= B[i + 1][0]) return lerp(B[i + 1][1], B[i][1], (y - B[i + 1][0]) / (B[i][0] - B[i + 1][0]));
  return y < 0 ? B[B.length - 1][1] : 0.02;
};
/** The long light the moon lays down a bell, wherever round it u is. */
const sheen = (u: number, at: number): number => {
  const d = abs(frac(u - at + 0.5) - 0.5);
  return min(1, exp(-((d / 0.05) ** 2)) + 0.35 * exp(-(((d - 0.23) / 0.03) ** 2)));
};
/** A Sentry welded into the great bell of the clock tower. The hand on its face goes round with every chime. */
export const hourkeeper: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const chime = st(a, 'chime');
  const acting = clamp(m.hit) + clamp(m.cast);
  g.turn(0.78);
  // It hangs, so everything it does it does as a pendulum.
  const swing = keep(4, a.pose === 'windup' ? -0.24 : a.pose === 'strike' ? 0.32 : a.pose === 'cast' ? 0.05 : 0, a.pose === 'strike' ? 13 : 6, a.pose === 'strike' ? 0.34 : 0.3) + 0.05 * sin(t * 1.2);
  const slide = 0.03 * sin(t * 0.83 + 1);
  const clang = keep(5, a.pose === 'cast' ? 1 : 0, 8, 0.6);
  const piv: P3 = [0, 2.62, 0];
  const LIP = 0.36;
  const cq = cos(-swing);
  const sq = sin(-swing);
  /** On the bell: height above its lip, and out from its middle. */
  const B = (y: number, f = 0, s = 0): P3 => {
    const dy = y + LIP - piv[1];
    return [piv[0] + f * cq + dy * sq * -1 * -1, piv[1] + dy * cq - f * sq, s + slide * (-dy) * 0.5];
  };
  const shiver = (q: number): number => 1 + 0.012 * clang * sin(q * 4 + t * 46) + 0.01 * clamp(m.hit) * sin(q * 4 + t * 50);
  const hot = 0.16;
  g.tube(BIGBELL.map((q) => B(q[0])), BIGBELL.map((q) => q[1] * (q[0] < 0.4 ? shiver(q[0] * 9) : 1)), { c: (u, v) => {
    const run = sin(u * 47) * 0.5 + sin(u * 29 + 2) * 0.5;
    const c = mixc(mixc(mul(C.brass, 0.85), mul(C.plum, 0.75), ramp(0.55, 0.95, u) * 0.8), mul(C.teal, 0.42), run > 0.35 && v > 0.45 ? 0.5 : 0.05);
    return v > 0.96 ? C.gold : mixc(c, C.gold, sheen(u, hot) * 0.75);
  }, mat: MAT.metal, seg: 40, rim: 1.6, g: 0.95 });
  for (const [y, w] of [[1.7, 0.016], [1.63, 0.01], [0.42, 0.016], [0.34, 0.011], [0.03, 0.024]]) {
    const R = bellAt(BIGBELL, y);
    g.tube([B(y + w), B(y), B(y - w)], [R + 0.003, R + w * 1.1, R + 0.006], { c: (u) => mixc(mul(C.brass, 0.7), C.gold, 0.25 + 0.75 * sheen(u, hot)), mat: MAT.metal, seg: 30, g: 0.8 }, false);
  }
  g.tube([B(0.05), B(0.02), B(0.0)], [0.7, 0.84, 0.93], { c: C.black, mat: MAT.cloth, seg: 18, rim: 0 });

  // The yoke it hangs by, the chains that go up out of sight, and the wheel that used to turn it.
  g.box([0, 2.74, 0], [0.12, 0.075, 0.98], { c: mixc(C.slate, C.dust, 0.3), mat: MAT.wood });
  for (const s of [-1, 1]) {
    g.box([0, 2.74, s * 0.93], [0.14, 0.095, 0.05], { c: C.brass, mat: MAT.metal });
    const link = (p: P3, q: P3, n: number, sag: number): void => {
      const pts: P3[] = [];
      const r: number[] = [];
      for (let i = 0; i <= n; i++) {
        const v = i / n;
        pts.push(add(mix3(p, q, v), [0.02 * sin(t * 1.3 + v * 5 + s) * bloom(v), -sag * bloom(v), 0]));
        r.push(i % 2 ? 0.024 : 0.01);
      }
      g.tube(pts, r, { c: (_u, v) => mixc(C.dust, C.brass, 0.3 + 0.3 * sin(v * 60)), mat: MAT.metal, seg: 5, g: 0.8 }, false);
    };
    link([0, 2.66, s * 0.72], B(1.74, 0, s * 0.42), 12, 0.05);
    link([0, 2.8, s * 0.8], [0, 4.4, s * 0.8], 22, 0);
  }
  g.tube([B(1.98), B(2.08), [0, 2.66, 0]], [0.075, 0.055, 0.07], { c: C.brass, mat: MAT.metal, seg: 9 });
  const hourTurn = keep(6, (chime / 12) * TAU, 9, 0.3);
  const cog = hourTurn * 2 + 0.3;
  const cg: P3 = [-0.17, 2.86, 0.32];
  hoop(g, (q) => [cg[0], cg[1] + cos(q) * 0.25, cg[2] + sin(q) * 0.25], 18, 0.032, { c: C.brass, mat: MAT.metal });
  for (let i = 0; i < 10; i++) {
    const q = (i / 10) * TAU + cog;
    g.box([cg[0], cg[1] + cos(q) * 0.3, cg[2] + sin(q) * 0.3], [0.026, 0.035, 0.028], { c: C.brass, mat: MAT.metal }, [1, 0, 0], [0, cos(q), sin(q)]);
    if (i % 2) g.rod([cg, [cg[0], cg[1] + cos(q) * 0.25, cg[2] + sin(q) * 0.25]], 0.013, { c: mul(C.brass, 0.7), mat: MAT.metal });
  }

  // Its face. The long hand never stops; the short one jumps on a chime, and shivers, and is right.
  const FY = 1.1;
  const FR = 0.37;
  const tilt = -0.15;
  const D = (r: number, q: number, off: number): P3 => {
    const y = cos(q) * r;
    return B(FY + y * cos(tilt) + off * 0.14, 0.57 + off + y * sin(tilt), -sin(q) * r);
  };
  g.tube([D(0, 0, -0.16), D(0, 0, 0.0), D(0, 0, 0.02)], [FR + 0.03, FR + 0.045, FR + 0.02], { c: (_u, v) => (v > 0.4 ? C.gold : mul(C.brass, 0.6)), mat: MAT.metal, seg: 26, g: 0.8 }, false);
  const near = (chime % 3) / 3;
  const warm = keep(7, near, 5) + 0.5 * acting;
  sheet(g, (u, v) => D(FR * v, u * TAU, 0.022), 24, 3, { c: (_u, v) => mixc(mixc(C.paper, C.bone, 0.3 + v * 0.7), C.gold, 0.55 * clamp(warm)), mat: MAT.skin, glow: 0.16 + 0.42 * warm, rim: 0, g: 0.8 });
  for (let i = 0; i < 12; i++) {
    const q = (i / 12) * TAU;
    g.strip([D(FR * 0.8, q, 0.034), D(FR * 0.95, q, 0.034)], i % 3 ? 0.014 : 0.034, sub(D(1, q + 1.57, 0), D(0, 0, 0)), { c: C.ink, mat: MAT.wood, g: 0.6, rim: 0 });
  }
  const hand = (q: number, L: number, w: number, c: RGB, off: number): void => g.strip([D(-L * 0.2, q, off), D(0, q, off), D(L * 0.72, q, off), D(L, q, off)], [w * 0.7, w, w * 0.8, 0.003], sub(D(1, q + 1.57, 0), D(0, 0, 0)), { c, mat: MAT.metal, g: 0.6, rim: 0 });
  hand(t * 0.4, FR * 0.9, 0.024, C.slate, 0.042);
  hand(hourTurn, FR * 0.62, 0.044, C.ink, 0.05);
  g.ball(D(0, 0, 0.05), 0.024, { c: C.gold, mat: MAT.metal, seg: 6 });
  // Chimes counted on three studs: the third is the hour.
  for (let i = 0; i < 3; i++) {
    const on3 = keep(8 + i, chime % 3 > i || (chime > 0 && chime % 3 === 0 && acting > 0.3) ? 1 : 0, 9, 0.5);
    const q = (i - 1) * 0.42;
    const y = 1.62 - 0.05 * abs(i - 1);
    const R = bellAt(BIGBELL, y) + 0.012;
    const p = B(y, cos(q) * R, -sin(q) * R);
    g.ball(p, 0.05, { c: mul(C.brass, 0.6), mat: MAT.metal, seg: 7 });
    g.ball(add(p, [0.03, 0, 0]), 0.034 + 0.008 * on3, { c: mixc(mul(C.ember, 0.35), mul(C.gold, 2), clamp(on3)), mat: MAT.wax, glow: 0.2 + 1.7 * on3, seg: 6, rim: 0 });
  }

  // What was welded in: the slit it looks out of, the seams still hot, and its body hung where the clapper was.
  const arc = (half: number, y0: number, y1: number, off: number) => (u: number, v: number): P3 => {
    const q = (u - 0.5) * 2 * half;
    const y = lerp(y0, y1, v);
    const R = bellAt(BIGBELL, y) + off;
    return B(y, cos(q) * R, sin(q) * R);
  };
  sheet(g, arc(0.62, 0.285, 0.135, 0.006), 12, 1, { c: C.black, mat: MAT.cloth, rim: 0 });
  const awake = clamp(m.up + acting);
  const eye = g.hurt > 0.3 ? C.bone : mixc(C.ember, C.gold, awake);
  sheet(g, arc(0.52, 0.232, 0.182, 0.014), 14, 1, { c: (u) => mul(eye, 1.9 * smooth(clamp(min(u, 1 - u) * 8))), mat: MAT.wax, glow: (1.6 + 0.6 * awake) * (0.92 + 0.08 * sin(t * 6)), rim: 0, g: 0.8 });
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const w: P3[] = [];
    for (let i = 0; i <= 7; i++) {
      const y = 0.32 + i * 0.13 + k * 0.07;
      const q = s * (0.78 + 0.5 * k + 0.09 * sin(i * 2.4 + k));
      const R = bellAt(BIGBELL, y) + 0.006;
      w.push(B(y, cos(q) * R, sin(q) * R));
    }
    g.tube(w, [0.006, 0.014, 0.011, 0.016, 0.012, 0.015, 0.009, 0.003], { c: mul(C.ember, 1.2 + 0.3 * sin(t * 1.9 + k + s)), mat: MAT.wax, glow: 0.55 + 0.5 * awake, seg: 5, rim: 0 });
  }
  const lag = keep(11, swing, 5, 0.28);
  const cl = (y: number): P3 => [Math.sin(lag * 1.5 - swing * 0.2) * (2.6 - y) * 0.5 + 0.02, y, slide];
  g.tube([cl(0.62), cl(0.5), cl(0.4), cl(0.3), cl(0.2), cl(0.12), cl(0.06)], [0.17, 0.3, 0.33, 0.29, 0.18, 0.08, 0.02], { c: (u, v) => (abs(frac(u * 6) - 0.5) > 0.45 ? mul(C.slate, 0.35) : abs(v - 0.36) < 0.1 ? C.brass : mixc(C.dust, C.lilac, 0.3)), mat: MAT.metal, seg: 24, rim: 1.5 });
  g.light(B(0.2, 1.35, 0.1), 1.5 + 0.7 * awake, mul(eye, 1.3 + 1.1 * awake));
  g.light(D(0, 0, 0.6), 1.1, mul(C.gold, 0.5 + 1.6 * clamp(warm)));
  rings(g, B(0.02), 1.0, 1.75, t * 0.95, max(m.cast, clamp(m.hit)), C.gold, 3);
};

// ---------------------------------------------------------------- Hesk Fenn

const HESK: Poses = {
  //        lean  drop  tw    ff    bf    near (brand)        far                  nod  brand
  idle:   [0.03, 0.0, 0.0,  0.08, -0.07, 0.44, 1.10, 0.23,  -0.06, 0.92, -0.32,  0.0,  58],
  guard:  [-0.03, 0.05, 0.1, 0.14, -0.14, 0.40, 1.24, 0.20,  0.20, 1.05, -0.24,  0.0,  88],
  windup: [-0.15, 0.03, -0.45, 0.16, -0.18, 0.02, 1.86, 0.30,  0.10, 1.10, -0.30,  -0.02, 118],
  strike: [0.27, 0.07, 0.5, 0.34, -0.3, 0.86, 1.16, 0.10,  -0.16, 1.0, -0.36,  0.04, -8],
  cast:   [-0.06, -0.02, 0.05, 0.1, -0.1, 0.40, 1.97, 0.36,  0.34, 1.34, -0.30,  -0.05, 82],
};
/** A small lit lantern hung from p. */
function lamp(g: Fig, p: P3, t: number, k: number): void {
  const sway = 0.07 * sin(t * 2.3 + p[0] * 3) - 0.3 * g.air;
  const at = (y: number): P3 => [p[0] - y * sway, p[1] + y, p[2]];
  g.rod([p, at(-0.06)], 0.006, { c: C.brass, mat: MAT.metal });
  g.tube([at(-0.05), at(-0.08), at(-0.1)], [0.012, 0.055, 0.072], { c: C.brass, mat: MAT.metal, seg: 8, g: 0.7 });
  g.tube([at(-0.27), at(-0.29), at(-0.31)], [0.064, 0.072, 0.06], { c: C.brass, mat: MAT.metal, seg: 8, g: 0.7 });
  for (let i = 0; i < 4; i++) {
    const q = (i / 4) * TAU + 0.6;
    const e: P3 = [cos(q) * 0.064, 0, sin(q) * 0.064];
    g.rod([add(at(-0.1), e), add(at(-0.27), e)], 0.007, { c: C.brass, mat: MAT.metal, seg: 4 });
  }
  const b = 1 + 0.07 * sin(t * 11) + 0.05 * sin(t * 6.3);
  g.ball(at(-0.19), [0.034, 0.062 * b, 0.034], { c: mul(mixc(C.gold, C.paper, 0.3), 2), mat: MAT.wax, glow: 2.1 * k, seg: 7, rim: 0 });
  g.light(at(-0.18), 1.5 + k, mul([1.0, 0.62, 0.26], 1.9 * k * b));
}
/** Hesk Fenn, the Kiln-mother: smoke for hair, both arms bound to the elbow, a brand in her hand. Later, the blank is on her too. */
function kilnmother(g: Fig, a: Act, slipping: boolean): void {
  const m = moves(a);
  const t = a.t;
  const ask = keep(4, slipping && (st(a, 'asked') || st(a, 'peace')) ? 1 : 0, 2.6);
  const down = keep(5, slipping && st(a, 'peace') ? 1 : 0, 2.6);
  const r = posed(HESK, a.pose, a.from, a.k);
  // Asking, she folds her hands and lets the brand hang.
  const fold = [0.03, 0.02, 0.0, 0.05, -0.05, 0.27, 1.03, 0.045, 0.27, 1.02, -0.045, 0.05, -78];
  for (let i = 0; i < r.length; i++) r[i] = lerp(r[i], fold[i], ask);
  const b = breath(a) * 1.2;
  const blank = slipping ? keep(6, lerp(0.92, 0.34, clamp(a.hp ?? 0.8)), 1.5) : 0;
  g.turn(0.66 + r[P.twist] * 0.45);
  const white = mul(mixc(C.paper, C.frost, 0.15), 0.62);
  /** The blank comes up her from the hem, in tongues, and is never quite where it was. */
  const lost = (u: number, y: number): number => (slipping ? ramp(-0.03, 0.05, blank * 1.75 + 0.075 * sin(u * 23 + t * 0.7) + 0.05 * sin(u * 41 - t * 1.1) - y) : 0);
  g.boot([r[P.ff], 0, 0.09], { c: slipping ? mul(white, 0.7) : C.slate, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth }, 0.066);
  g.boot([r[P.bf], 0, -0.09], { c: slipping ? mul(white, 0.7) : C.slate, mat: MAT.coat }, { c: C.slate, mat: MAT.cloth }, 0.066);
  const ash = mixc(mixc(C.slate, C.dust, 0.6), C.bone, 0.07);
  const TOP = 1.52;
  const G = gown(g, a, r, { top: TOP + b, hem: 0.09, sh: [0.125, 0.2], waist: [0.145, 0.175], foot: [0.36, 0.41], belt: 0.36, rows: slipping ? 18 : 12, c: (u, v) => {
    const d = abs(u - 0.5);
    // Open down the front from the belt, and what is inside it is the kiln.
    const slit = v > 0.36 ? 0.018 + 0.085 * (v - 0.36) : 0;
    let c = d < slit ? mul(mixc(C.ember, C.gold, 0.25 * v), 0.95 + 0.25 * sin(v * 19 - t * 2.1)) : d < slit + 0.022 ? mixc(C.bone, C.ember, 0.3) : mixc(mixc(ash, C.slate, 0.2 + 0.25 * sin(u * 26)), C.dust, 0.35 * v * v);
    // Scorched at the hem.
    if (v > 0.93) c = mixc(c, mul(C.ember, 0.6), 0.35);
    return mixc(c, white, lost(u, lerp(TOP, 0.09, v)));
  }, mat: MAT.coat, fold: 0.16, folds: 9, seg: 34, glow: 0.05 });
  if (!slipping || blank < 0.9) g.light([0.55, 0.45, 0.15], 0.8, mul(C.ember, 0.7 * (1 - blank) ** 2));
  rags(g, a, 18, (q) => {
    const h = G.at(1);
    return [h.c[0] + cos(q) * h.f, 0.12, h.c[2] + sin(q) * h.s];
  }, 0.05, 0.12, 0.11, { c: slipping ? mul(white, 0.8) : (_u, v) => mixc(ash, mul(C.ember, 0.9), 0.5 * v), mat: MAT.coat, glow: 0.06 });
  const w = G.at(0.36);
  g.tube([add(w.c, [0, 0.026, 0]), w.c, add(w.c, [0, -0.026, 0])], [[w.f + 0.012, w.s + 0.012], [w.f + 0.022, w.s + 0.022], [w.f + 0.012, w.s + 0.012]], { c: mixc(mul(C.brass, 0.8), white, lost(0.5, w.c[1])), mat: MAT.cloth, seg: 18, g: 0.75 }, false);
  // Names she has pressed, on a cord: three small stones, still warm.
  for (let i = 0; i < 3; i++) {
    const q = 0.35 + i * 0.36;
    const L = 0.16 + 0.055 * ((i * 2) % 3);
    const sw = 0.02 * sin(t * 1.6 + i * 1.4) - 0.04 * r[P.lean];
    const p: P3 = [w.c[0] + cos(q) * (w.f + 0.035) + sw, w.c[1] - L, sin(q) * (w.s + 0.045)];
    g.rod([[p[0] - sw, w.c[1], p[2]], p], 0.005, { c: C.brass, mat: MAT.cloth, seg: 4 });
    g.box(add(p, [0.004, -0.035, 0]), [0.016, 0.042, 0.03], { c: C.slate, mat: MAT.stone }, [cos(q), 0, sin(q)]);
    g.strip([add(p, [cos(q) * 0.024, -0.03, sin(q) * 0.024 - 0.016]), add(p, [cos(q) * 0.024, -0.03, sin(q) * 0.024 + 0.016])], 0.02, [0, 1, 0], { c: mul(C.ember, 1.6), mat: MAT.script, glow: 0.9 * (1 - 0.7 * blank), g: 0.6, rim: 0 });
  }
  // The mantle: heavy felt, burnt through at its edge.
  const n = chest(r, 1.55);
  const mant = (v: number): { p: P3; f: number; s: number } => {
    const q = prof([[0, 0.05, 0.07, 0.078], [0.25, -0.02, 0.135, 0.19], [0.6, -0.15, 0.185, 0.262], [1, -0.32, 0.215, 0.3]], v);
    return { p: [n[0] - 0.012 * v, n[1] + q[0] + b, 0], f: q[1], s: q[2] };
  };
  const mv = [0, 0.14, 0.28, 0.45, 0.62, 0.8, 1].map(mant);
  g.tube(mv.map((q) => q.p), mv.map((q) => [q.f, q.s] as [number, number]), { c: (u, v) => mixc(v > 0.88 ? mixc(ash, C.ember, 0.4) : mixc(ash, C.dust, 0.35 + 0.25 * sin(u * 31 + v * 4)), white, lost(u, 1.6 - 0.34 * v) * 0.95), mat: MAT.cloth, fold: 0.13, folds: 8, seg: 26 }, false);
  rags(g, a, 13, (q) => [n[0] - 0.012 + cos(q) * 0.215, n[1] - 0.31 + b, sin(q) * 0.3], 0.05, 0.12, 0.085, { c: (_u, v) => mixc(ash, C.dust, 0.3 + 0.4 * v), mat: MAT.cloth }, 9);

  // Her face: long, worn, lit from the kiln side; she has not slept.
  const h: P3 = [n[0] + 0.05 + r[P.nod], n[1] + 0.205 + b, 0];
  g.tube([[n[0], n[1] + 0.0, 0], [h[0] - 0.015, h[1] - 0.08, 0]], [0.055, 0.045], { c: mul(C.bone, 0.75), mat: MAT.skin, seg: 9 });
  const pale = slipping ? 0.55 * ramp(0.45, 0.9, blank) : 0;
  g.ball(h, [0.092, 0.142, 0.083], { c: (u) => mixc(mixc(C.bone, C.rose, 0.55 * ramp(0.25, 0.9, sin(u * TAU) * -0.5 + 0.5)), white, pale), mat: MAT.skin, seg: 14, g: 0.7 }, undefined, (q) => {
    const lo = max(0, -q[1]);
    const cheek = 0.2 * exp(-(((q[1] + 0.4) / 0.25) ** 2)) * abs(q[2]);
    return [q[0] * (1 - 0.1 * lo), q[1] * (1 + 0.1 * lo), q[2] * (1 - 0.36 * lo * lo - cheek)];
  });
  for (const s of [-1, 1]) {
    g.ball([h[0] + 0.071, h[1] + 0.012, s * 0.035], [0.015, 0.021, 0.02], { c: mul(C.plum, 0.12), mat: MAT.skin, seg: 7, rim: 0 });
    g.ball([h[0] + 0.083, h[1] + 0.008, s * 0.034], [0.007, 0.008, 0.008], { c: mixc(mul(C.ember, 1.7), C.frost, pale), mat: MAT.wax, glow: 1.2 * (1 - 0.6 * ask), seg: 5, rim: 0 });
    g.rod([[h[0] + 0.092, h[1] + 0.034, s * 0.013], [h[0] + 0.082, h[1] + 0.047 - 0.012 * ask, s * 0.042], [h[0] + 0.057, h[1] + 0.036, s * 0.064]], 0.0065, { c: C.slate, mat: MAT.hair });
  }
  g.tube([[h[0] + 0.083, h[1] + 0.03, 0], [h[0] + 0.107, h[1] - 0.02, 0], [h[0] + 0.09, h[1] - 0.036, 0]], [0.009, 0.0135, 0.012], { c: mixc(C.bone, C.rose, 0.2), mat: MAT.skin, seg: 6, g: 0.6 });
  g.tube([[h[0] + 0.074, h[1] - 0.074, -0.024], [h[0] + 0.083, h[1] - 0.071, 0], [h[0] + 0.074, h[1] - 0.074, 0.024]], [0.003, 0.007 + 0.006 * m.cast, 0.003], { c: mul(C.plum, 0.5), mat: MAT.skin, seg: 5, rim: 0 });
  // Smoke for hair. It is drawn back from her brow, and then it is only going up.
  g.ball([h[0] - 0.024, h[1] + 0.03, 0], [0.098, 0.132, 0.096], { c: (u, v) => mixc(C.dust, C.slate, v * 0.8 + 0.15 * sin(u * 40)), mat: MAT.hair, seg: 12 }, (q) => q[0] < 0.55 || q[1] > 0.66);
  for (let i = 0; i < 10; i++) {
    const s = (i % 5) / 2 - 1;
    const o: P3 = [h[0] - 0.045 - 0.055 * rnd(i, 1), h[1] + 0.115 - 0.09 * abs(s) - (i > 4 ? 0.05 : 0), s * 0.075];
    const L = 0.3 + 0.2 * rnd(i, 2) + 0.08 * m.cast;
    const p: P3[] = [];
    const w1: number[] = [];
    for (let j = 0; j <= 9; j++) {
      const v = j / 9;
      const f = t * 1.3 - v * 6.5 + i * 2.3;
      // Back off her head first, then up, and then wherever the air is going.
      p.push([o[0] - 0.26 * Math.sqrt(v) * (0.7 + 0.5 * rnd(i, 3)) - 0.16 * a.wind * v * v - 0.25 * m.hit * v + 0.13 * m.up * v + 0.075 * v * sin(f), o[1] + L * v * v * (1.25 - 0.35 * v) + 0.03 * sin(f * 0.7), o[2] * (1 + 0.8 * v) + 0.09 * v * cos(f * 0.8 + 1)]);
      w1.push((0.03 + 0.03 * bloom(v) * (1 + 0.5 * sin(f * 1.3))) * (1 - v ** 3) + 0.001);
    }
    g.tube(p, w1, { c: (_u, v) => mul(mixc(mixc(C.dust, C.lilac, 0.2), C.slate, v), 1 - 0.5 * v), mat: MAT.hair, seg: 6, glow: 0.1, rim: 1.3 }, false);
  }
  // Arms: a wide sleeve to the elbow, and from there down the wrappings, with names coming up through them like bruises.
  const near: P3 = [r[P.nf] + n[0] * 0.6, r[P.ny] + b, r[P.ns]];
  const far: P3 = [r[P.af] + n[0] * 0.6, r[P.ay] + b, r[P.as]];
  const arm = (hand: P3, s: number, hint: P3): void => {
    const sh: P3 = [n[0] + 0.005, n[1] - 0.09, s * 0.19];
    const el = joint(sh, hand, 0.34, 0.33, hint);
    const past = mix3(sh, el, 0.93);
    g.tube([sh, mix3(sh, past, 0.5), past, add(past, [-0.01, -0.02, 0])], [0.085, 0.085, 0.1, 0.112], { c: (u) => mixc(ash, C.slate, 0.4 + 0.3 * sin(u * 20)), mat: MAT.coat, fold: 0.12, folds: 5, seg: 12 }, false);
    const wr = mix3(el, hand, 0.9);
    const p: P3[] = [];
    const w1: number[] = [];
    for (let j = 0; j <= 12; j++) {
      const v = j / 12;
      p.push(v < 0.16 ? mix3(mix3(sh, el, 0.8), el, v / 0.16) : mix3(el, wr, (v - 0.16) / 0.84));
      w1.push(lerp(0.052, 0.034, v) + (j % 2 ? 0.004 : 0));
    }
    g.tube(p, w1, { c: (u, v) => {
      const bruise = sin(u * 13 + v * 31) * sin(v * 17 + u * 5 + s);
      return bruise > 0.42 ? mixc(C.plum, C.rose, 0.25) : mul(mixc(C.bone, C.paper, 0.4), 0.8 + 0.2 * sin(v * 39));
    }, mat: MAT.cloth, seg: 9, glow: 0.06 }, false);
    // A loose end of it.
    const e = mix3(el, wr, 0.55);
    const f = sin(t * 2.2 + s) * 0.03 - a.wind * 0.08;
    g.strip([e, add(e, [f * 0.5, -0.09, s * 0.02]), add(e, [f - 0.02, -0.2, s * 0.03])], [0.03, 0.028, 0.02], [0.4, 0, 1], { c: C.bone, mat: MAT.cloth });
    const sk = { c: mixc(mixc(C.bone, C.dust, 0.25), white, pale), mat: MAT.skin, g: 0.7 } as const;
    g.ball(hand, [0.036, 0.042, 0.03], { ...sk, seg: 7 });
    for (let i = 0; i < 4; i++) {
      const o = add(hand, [0.022, 0.024 - i * 0.017, 0]);
      g.rod([o, add(o, [0.026, -0.006, -s * 0.014]), add(o, [0.016, -0.014, -s * 0.042])], 0.0085, { ...sk, seg: 4 });
    }
  };
  arm(near, 1, [-0.5, -1, 0.5]);
  arm(far, -1, [-0.5, -1, -0.5]);

  // The brand: iron, and a coal that has not been let go out in thirty years.
  const d0 = dir(r[P.wt] + 1.5 * sin(t * 0.9), 0.1);
  const grip = mix3(near, [0.55, 0.035, 0.34], smooth(clamp(down)));
  const d = unit(mix3(d0, [0.98, 0.02, 0.2], smooth(clamp(down))));
  const tip = add(grip, d, 0.56);
  const fire = (1 - 0.72 * ask) * (0.85 + 0.15 * sin(t * 7.3) * sin(t * 4.1)) * (1 + 0.45 * m.build + 0.3 * m.up);
  g.rod([add(grip, d, -0.2), grip, add(grip, d, 0.52)], 0.0125, { c: (_u, v) => mixc(mul(C.dust, 0.8), mul(C.ember, 1.3), ramp(0.72, 1, v)), mat: MAT.metal });
  hoop(g, (q) => add(add(add(grip, d, -0.23), d, cos(q) * 0.03), [0, 0, 1], sin(q) * 0.03), 8, 0.008, { c: C.dust, mat: MAT.metal });
  g.ball(tip, [0.05, 0.056, 0.046], { c: mul(mixc(C.ember, C.gold, 0.35 + 0.3 * m.build), 1.8), mat: MAT.wax, glow: 1.4 * fire, seg: 8, rim: 0 });
  for (let i = 0; i < 3; i++) g.strip([add(tip, [cos(i * 2.1) * 0.04, -0.045, sin(i * 2.1) * 0.04]), add(tip, [cos(i * 2.1) * 0.056, 0, sin(i * 2.1) * 0.052]), add(tip, [cos(i * 2.1) * 0.03, 0.05, sin(i * 2.1) * 0.035])], [0.012, 0.016, 0.004], [0, 0, 1], { c: C.slate, mat: MAT.metal });
  if (fire > 0.4) g.flame(add(tip, [0, 0.03, 0]), 0.12 + 0.12 * m.build + 0.05 * m.up, t, 5, 1.4 + 1.6 * m.build, 0.75 * fire, C.gold, C.ember);
  for (let i = 0; i < 9; i++) {
    const life = frac(t * (0.6 + 0.4 * rnd(i, 3)) + rnd(i, 4));
    const z = bloom(life) * fire;
    fleck(g, add(tip, [0.09 * sin(t * 2.2 + i * 2) * life - a.wind * 0.3 * life, 0.05 + 0.55 * life, 0.07 * cos(t * 1.7 + i)]), 0.012 * z, 0.026 * z, mixc(C.gold, C.ember, ramp(0.3, 0.7, life)), MAT.wax, 1.9, i + t);
  }
  if (!slipping) lamp(g, add(far, [0.0, -0.03, 0]), t + 2, 0.75 + 0.25 * (1 - m.build));
  // What she loses goes up off her like paper off a fire.
  if (slipping) for (let i = 0; i < 14; i++) {
    const life = frac(t * 0.22 + rnd(i, 6));
    const q = rnd(i, 7) * TAU;
    const y = blank * 1.5 * rnd(i, 8) + life * 0.55;
    const z = bloom(life);
    fleck(g, [cos(q) * (0.3 + 0.18 * life) - a.wind * 0.3 * life, y, sin(q) * (0.34 + 0.18 * life)], 0.038 * z, 0.055 * z, C.paper, MAT.paper, 0.5, q + t * 1.3);
  }
}
export const hesk: Body = (g, a) => kilnmother(g, a, false);
export const heskSlipping: Body = (g, a) => kilnmother(g, a, true);

// ---------------------------------------------------------------- the Censor

/** Ink that stood up. Pages going white in it, quills it has swallowed, and a pair of shears held over all of it. */
export const censor: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  // Every quarter of its ink that is let out of it is on the floor.
  const full = keep(4, clamp(a.hp ?? 1), 2);
  g.turn(0.55);
  const size = lerp(0.74, 1, full) * (1 + 0.02 * sin(t * 1.6));
  const boil = wind(5, 1 + 1.6 * m.build + 0.8 * m.up, a);
  const lean = -0.20 * m.up + 0.42 * m.hit - 0.05 * m.cast + 0.03 * sin(t * 0.7);
  const SHAPE = [[0, 0.02], [0.04, 0.17], [0.12, 0.33], [0.24, 0.55], [0.36, 0.68], [0.5, 0.62], [0.64, 0.52], [0.76, 0.5], [0.87, 0.56], [0.955, 0.72], [1, 0.98]];
  const H = 2.12 * lerp(0.86, 1, full) + 0.10 * m.up + 0.07 * m.cast - 0.10 * m.hit;
  /** Its skin: q round from the party, v down from the top, never the same shape for long. */
  const S = (q: number, v: number, off = 0): P3 => {
    const y = H * (1 - v ** 1.12);
    const mass = bloom(min(1, v * 1.28));
    const lump = 1 + mass * (0.115 * sin(q * 5 + boil * 1.9 + v * 3) + 0.085 * sin(q * 3 - boil * 1.3 + v * 9) + 0.05 * sin(q * 8 + v * 15 - boil * 2.3)) + ramp(0.3, 0.8, v) * (0.17 * abs(sin(q * 4.5 + 0.9 * sin(v * 5 - boil * 0.4))) - 0.12) + (v > 0.9 ? (v - 0.9) * 2.2 * sin(q * 6 + boil * 0.4) : 0);
    const R = prof(SHAPE, v)[0] * (v < 0.8 ? size : lerp(size, 1.22 - 0.2 * full, (v - 0.8) / 0.2)) * lump + off;
    return [cos(q) * R * 1.02 + lean * (y / 1.8) ** 1.4, max(0.012, y + off * 0.3 * (0.4 - v)), sin(q) * R * 0.9];
  };
  sheet(g, (u, v) => S(u * TAU, v), 40, 24, { c: (u, v) => {
    // Black, but wet: it holds what light there is in long slow streaks.
    const wet = max(0, sin(u * TAU * 3 + sin(v * 9 + boil * 0.6) * 1.6 - boil * 0.3)) ** 6;
    const c = mixc(mixc(C.ink, C.panel, 0.3), C.plum, 0.09 + 0.08 * sin(v * 13 + u * 11));
    return mixc(mul(c, 1.3), mixc(C.frost, C.lilac, 0.5), 0.5 * wet * bloom(v));
  }, mat: MAT.wax, rim: 3.2 });
  // What it reaches with: tongues of ink, out and back.
  const REACH = [[1, 0.35, 0.62], [0.95, -0.25, 0.5], [0.75, 1.0, 0.36], [-1, 0.45, 0.66], [-1, -0.2, 0.55], [-0.6, 1.15, 0.36], [0.25, -0.5, 0.42], [-0.35, -0.35, 0.5], [-0.95, -0.9, 0.42]];
  for (let i = 0; i < REACH.length; i++) {
    const [x, up, len] = REACH[i];
    const front = i === 6 || i === 7;
    const d: P3 = unit([x * 0.85 + (front ? 0.62 : 0), up, -x * 0.4 + (front ? 0.42 : 0)]);
    const y0 = (1.28 + 0.34 * up) * lerp(0.86, 1, full);
    const o: P3 = [d[0] * 0.3 * size + lean * (y0 / 1.8) ** 1.4, y0, d[2] * 0.3 * size];
    const L = (0.36 + len * (1 + 0.16 * sin(boil * 0.9 + i * 2.1)) + 0.14 * m.build + (x > 0 ? 0.22 * m.hit : 0) + 0.1 * m.up * (x < 0 ? 1 : 0)) * size;
    const p: P3[] = [];
    const r: number[] = [];
    for (let j = 0; j <= 9; j++) {
      const w = j / 9;
      const f = boil * 1.7 + i * 1.7 - w * 4.5;
      p.push([o[0] + d[0] * L * w + 0.05 * sin(f) * w, o[1] + d[1] * L * w - 0.26 * w * w * w + 0.05 * cos(f * 0.8) * w, o[2] + d[2] * L * w]);
      r.push((lerp(0.25, 0.022, w ** 0.62) + 0.042 * exp(-(((w - 0.94) / 0.09) ** 2))) * (1 + 0.1 * sin(f * 1.5)));
    }
    g.tube(p, r, { c: (u, v) => mixc(mixc(mul(C.panel, 0.75), C.plum, 0.14), mixc(C.frost, C.lilac, 0.5), 0.4 * max(0, sin(u * TAU * 2 + v * 6 + i)) ** 7), mat: MAT.wax, seg: 10, rim: 3 });
    // And what drops off the end of it.
    const life = frac(t * (0.35 + 0.15 * rnd(i, 3)) + rnd(i, 4));
    const e = p[9];
    const y = lerp(e[1] - 0.04, 0.02, life * life);
    g.ball([e[0], y, e[2]], [0.026 * bloom(life), 0.045 * bloom(life) + 0.001, 0.026 * bloom(life)], { c: mul(C.panel, 1.4), mat: MAT.wax, seg: 5, rim: 3 });
  }
  // The floor under it.
  g.tube([[0.02, 0.012, 0], [0.02, 0.008, 0]], [[1.02 - 0.12 * full, 0.8 - 0.1 * full], [1.05 - 0.12 * full, 0.83 - 0.1 * full]], { c: mul(C.panel, 0.9), mat: MAT.water, seg: 26, rim: 0 });

  // Pages it has hold of. The lines go off them from the bottom up, and creep back, and go again.
  for (let i = 0; i < 8; i++) {
    const q = [1.05, 1.62, 0.45, 1.95, -0.05, 1.3, 2.25, 0.75][i] + 0.10 * sin(t * 0.31 + i * 1.7);
    const v = [0.34, 0.27, 0.42, 0.44, 0.37, 0.52, 0.32, 0.58][i] + 0.018 * sin(t * 0.43 + i * 2.3);
    const o = S(q, v, 0.035);
    const nq = q + 0.1 * sin(t * 0.6 + i);
    const N: P3 = unit([cos(nq), 0.25 - 0.5 * v, sin(nq)]);
    const X = unit(cross([0, 1, 0], N));
    const Yv = cross(N, X);
    const r = 0.45 * (rnd(i, 5) - 0.5) + 0.06 * sin(t * 0.8 + i * 1.3);
    const A: P3 = add(mul(X, cos(r)) as P3, Yv, sin(r));
    const D: P3 = add(mul(Yv, cos(r)) as P3, X, -sin(r));
    const w = 0.095;
    const h = 0.135;
    const curl = 0.035 + 0.02 * sin(t * 1.1 + i);
    const at = (x: number, y: number, k = 0): P3 => add(add(add(o, A, x * w), D, y * h), N, 0.03 + k - curl * x * x * (y < 0 ? 1.6 : 0.3));
    const keepK = 0.5 + 0.5 * sin(t * 0.55 + i * 2.4);
    sheet(g, (u2, v2) => at(1 - u2 * 2, 1 - v2 * 2), 4, 4, { c: (_u, v2) => mixc(mixc(C.bone, C.brass, 0.12), C.paper, clamp(ramp(keepK - 0.2, keepK + 0.2, v2))), mat: MAT.skin, glow: 0.2, g: 0.6, rim: 0.4 });
    for (let l = 0; l < 5; l++) {
      const k = ramp(l / 5 - 0.12, l / 5 + 0.12, keepK);
      if (k < 0.03) continue;
      const y = 0.72 - l * 0.34;
      g.strip([at(-0.75, y, 0.006), at(0, y, 0.006), at(-0.75 + 1.5 * k * (0.8 + 0.2 * rnd(l, i)), y, 0.006)], 0.016, D, { c: C.slate, mat: MAT.script, g: 0.45, rim: 0 });
    }
  }
  // Two tall white holes, and they are on you.
  const blink = 1 - 0.94 * exp(-(((frac(t * 0.17) - 0.5) / 0.018) ** 2));
  for (const s of [-1, 1]) {
    const c0 = 0.44 + s * 0.2;
    const v0 = 0.215 + 0.004 * sin(t * 0.9 + s);
    const rise = 0.05 * blink * (1 + 0.35 * m.up + 0.3 * m.cast);
    sheet(g, (u, v) => {
      const e = (v - 0.5) * 2;
      return S(c0 + (u - 0.5) * 2 * 0.068 * Math.sqrt(max(0, 1 - e * e)) * (1 - 0.25 * e), v0 + e * rise, 0.02);
    }, 4, 8, { c: mul(C.paper, 1.1), mat: MAT.wax, glow: 0.75 + 0.35 * m.up, rim: 0, g: 0.7 });
  }
  // Quills, gone in up to the feather.
  for (let i = 0; i < 5; i++) {
    const q = [2.5, -2.2, -0.9, 1.7, 3.3][i];
    const o = S(q, 0.12 + 0.05 * rnd(i, 6), -0.03);
    const d: P3 = unit([cos(q) * 0.6 - 0.1, 1, sin(q) * 0.55]);
    const f = 0.05 * sin(t * 1.3 + i * 1.9) - 0.1 * a.wind;
    g.strip([o, add(o, d, 0.16), add(add(o, d, 0.3), [f * 0.5, 0, 0]), add(add(o, d, 0.44), [f, -0.01, 0])], [0.012, 0.055, 0.06, 0.004], [-d[1], d[0], 0.3], { c: (_u, v) => mixc(C.dust, C.bone, v), mat: MAT.hair, glow: 0.05 });
  }

  // The shears. They open before a word goes, and they shut on it.
  const snip = keep(6, a.pose === 'windup' ? 0.62 : a.pose === 'strike' ? 0.03 : a.pose === 'cast' ? 0.72 : 0.2, a.pose === 'strike' ? 34 : 11, a.pose === 'strike' ? 0.62 : 0.6);
  const open = max(0.02, snip + 0.05 * sin(t * 2) * (1 - m.hit) - 0.3 * m.build * max(0, sin(wind(7, 6.5, a))) ** 3);
  const aim = keep(8, a.pose === 'strike' ? 0.05 : a.pose === 'windup' ? 1.95 : a.pose === 'cast' ? 1.42 : 1.38, a.pose === 'strike' ? 24 : 9, a.pose === 'strike' ? 0.55 : 0.7) + 0.05 * sin(t * 0.8);
  const top = S(0, 0.0);
  const piv: P3 = [top[0] + 0.08 + 0.42 * m.hit - 0.08 * m.up, H + 0.16 + 0.12 * m.cast + 0.05 * m.up - 0.34 * m.hit, 0.26];
  const root = S(0.6, 0.05, -0.1);
  // Held up out of the mass on two ropes of itself.
  const hands: P3[] = [];
  for (const s of [-1, 1]) {
    const q = aim + s * open * 0.55 + Math.PI;
    const o = add(piv, [cos(q), sin(q), 0], 0.2);
    hands.push(o);
    hoop(g, (w) => add(o, [cos(q) * 0.075 * cos(w) - sin(q) * 0.05 * sin(w), sin(q) * 0.075 * cos(w) + cos(q) * 0.05 * sin(w), 0.01 * s]), 12, 0.014, { c: mixc(C.dust, C.frost, 0.3), mat: MAT.metal, seg: 5 });
    g.rod([add(piv, [cos(q), sin(q), 0], 0.13), piv], 0.018, { c: C.dust, mat: MAT.metal });
    const p: P3[] = [];
    const r: number[] = [];
    for (let j = 0; j <= 7; j++) {
      const w = j / 7;
      p.push(add(mix3(root, o, w), [-0.10 * bloom(w) + 0.03 * sin(t * 2.1 + w * 5 + s), 0.05 * bloom(w), s * 0.07 * bloom(w)]));
      r.push(lerp(0.11, 0.042, w));
    }
    g.tube(p, r, { c: mixc(mul(C.panel, 1.5), C.plum, 0.25), mat: MAT.wax, seg: 8, rim: 3 });
    const e = aim - s * open * 0.55;
    const d: P3 = [cos(e), sin(e), 0];
    const n: P3 = [-sin(e) * s, cos(e) * s, 0];
    const bl: P3[] = [];
    for (let j = 0; j <= 6; j++) bl.push(add(add(piv, d, -0.02 + 0.8 * (j / 6)), n, -0.034 + 0.026 * (j / 6)));
    g.strip(bl.map((q2) => add(q2, [0, 0, s * 0.012])), [0.07, 0.115, 0.112, 0.1, 0.08, 0.05, 0.003], n, { c: (_u, v) => mixc(C.dust, C.frost, 0.35 + 0.65 * v), mat: MAT.metal, glow: 0.12 + 0.2 * m.up, g: 0.75 });
    g.rod(bl.map((q2, j) => add(add(q2, n, 0.05 * (1 - j / 6)), [0, 0, s * 0.014])), 0.005, { c: C.paper, mat: MAT.metal, glow: 0.8, seg: 4 });
  }
  g.ball(add(piv, [0, 0, 0.025]), 0.03, { c: C.gold, mat: MAT.metal, seg: 7, glow: 0.3 });
  g.light(add(piv, [0.3, 0.1, 0.5]), 1.1, mul(C.frost, 0.7 + 0.8 * m.up + 0.8 * m.build));
  g.light([lean + 0.7, 1.35, 1.1], 1.4, mul(mixc(C.lilac, C.frost, 0.5), 0.9));
  // Words, cut loose.
  if (m.cast > 0.03 || m.hit > 0.05) for (let i = 0; i < 14; i++) {
    const life = frac(t * 0.8 + rnd(i, 9));
    const q = rnd(i, 10) * TAU;
    const z = bloom(life) * max(m.cast, clamp(m.hit));
    fleck(g, add(piv, [cos(aim) * 0.35 + cos(q) * 0.5 * life, sin(aim) * 0.35 + sin(q) * 0.4 * life - 0.3 * life * life, 0.12 * sin(q * 3)]), 0.045 * z, 0.05 * z, i % 3 ? C.paper : C.frost, MAT.script, 1.2, q + life * 4);
  }
};

// ---------------------------------------------------------------- the Register

const REGISTER: Poses = {
  //        lean  drop  tw    ff    bf    near (quill)        far (the book)       nod  quill
  idle:   [0.07, 0.0, 0.0,  0.05, -0.05, 0.47, 1.26, 0.20,  0.20, 1.02, -0.20,  0.03, 62],
  windup: [-0.09, 0.0, -0.35, 0.05, -0.05, 0.12, 1.78, 0.28,  0.16, 1.10, -0.22,  -0.02, 100],
  strike: [0.25, 0.04, 0.45, 0.1, -0.1, 0.84, 1.24, 0.08,  0.08, 1.02, -0.26,  0.06, -6],
  cast:   [-0.03, -0.03, 0.05, 0.05, -0.05, 0.40, 1.88, 0.18,  0.32, 1.16, -0.26,  -0.04, 72],
};
/** The letters she needs, as strokes on a grid three wide and five high. */
const LETTERS: Record<string, number[][]> = {
  B: [[0, 0, 0, 5], [0, 5, 2.3, 4.4], [2.3, 4.4, 2.3, 3], [2.3, 3, 0, 2.6], [0, 2.6, 3, 2], [3, 2, 3, 0.6], [3, 0.6, 0, 0]],
  E: [[3, 5, 0, 5], [0, 5, 0, 0], [0, 0, 3, 0], [0, 2.6, 2.2, 2.6]],
  N: [[0, 0, 0, 5], [0, 5, 3, 0], [3, 0, 3, 5]],
  D: [[0, 0, 0, 5], [0, 5, 3, 3.6], [3, 3.6, 3, 1.4], [3, 1.4, 0, 0]],
  I: [[1.5, 5, 1.5, 0]],
  K: [[0, 5, 0, 0], [3, 5, 0, 2.3], [0.8, 3, 3, 0]],
  T: [[0, 5, 3, 5], [1.5, 5, 1.5, 0]],
  A: [[0, 0, 1.5, 5], [1.5, 5, 3, 0], [0.7, 1.9, 2.3, 1.9]],
  C: [[3, 4.3, 1.5, 5], [1.5, 5, 0, 3.4], [0, 3.4, 0, 1.5], [0, 1.5, 1.5, 0], [1.5, 0, 3, 0.7]],
  O: [[1.5, 5, 0, 3.4], [0, 3.4, 0, 1.6], [0, 1.6, 1.5, 0], [1.5, 0, 3, 1.6], [3, 1.6, 3, 3.4], [3, 3.4, 1.5, 5]],
};
const SPELLED = ['BENEDIKT', 'BENNADEK', 'BENEDICT', 'BENODEK', 'BENEDEK'];
/** Ottilie Quaire, or the ink that has her collar on. She is writing her son's name, and it is never right. */
export const register: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const r = posed(REGISTER, a.pose, a.from, a.k);
  const b = breath(a) * 1.3;
  const spent = keep(4, 1 - clamp(a.hp ?? 1), 2);
  const ready = keep(5, (a.hp ?? 1) <= 0.5 ? 1 : 0, 1.6);
  const YAW = 0.62 + r[P.twist] * 0.4;
  g.turn(YAW);
  const ink = (u: number, v: number): RGB => {
    const wet = max(0, sin(u * TAU * 5 + sin(v * 7) + 0.4)) ** 5;
    return mixc(mixc(mul(C.panel, 1.7), C.plum, 0.16 + 0.12 * sin(u * 33 + v * 21)), mixc(C.lilac, C.frost, 0.4), 0.3 * wet);
  };
  // She stands in what is running out of her.
  const pool = 0.72 + 0.24 * spent + 0.02 * sin(t * 0.6);
  for (const [k, y, c] of [[1, 0.008, mul(C.panel, 1.1)], [0.72, 0.014, mixc(mul(C.panel, 1.3), C.plum, 0.2)]] as Array<[number, number, RGB]>)
    g.tube([[0.03, y + 0.004, 0], [0.03, y, 0]], [[pool * k, pool * k * 0.86], [pool * k * 1.02, pool * k * 0.88]], { c, mat: MAT.water, seg: 24, rim: 0 });
  const G = gown(g, a, r, { top: 1.56 + b, hem: 0.03, sh: [0.115, 0.18], waist: [0.115, 0.145], foot: [0.44, 0.5], belt: 0.34, rows: 13, c: (u, v) => {
    const d = abs(u - 0.5);
    // A clerk's black, buttoned to the throat.
    if (d < 0.012 && v < 0.36) return mul(C.dust, 0.8);
    return mixc(ink(u, v), mul(C.panel, 1.2), 0.5 * v);
  }, mat: MAT.script, fold: 0.17, folds: 10, seg: 36, rim: 2.4 });
  // Below the waist it is no longer cloth: it runs.
  for (let i = 0; i < 15; i++) {
    const q = (i / 15) * TAU + 0.2;
    const v0 = 0.5 + 0.3 * rnd(i, 1);
    const p: P3[] = [];
    const w: number[] = [];
    const len = 0.32 + 0.25 * rnd(i, 2) + 0.25 * spent;
    const slide = frac(t * (0.12 + 0.08 * rnd(i, 3)) + rnd(i, 4));
    for (let j = 0; j <= 5; j++) {
      const k = j / 5;
      const s = G.at(min(1, v0 + (len * k + 0.35 * slide) * 0.8));
      p.push([s.c[0] + cos(q) * (s.f * 1.06 + 0.008), max(0.015, s.c[1]), s.c[2] + sin(q) * (s.s * 1.06 + 0.008)]);
      w.push((0.006 + 0.024 * k ** 2) * bloom(slide));
    }
    g.tube(p, w, { c: mixc(mul(C.panel, 2), C.lilac, 0.22), mat: MAT.wax, seg: 6, rim: 3 });
  }
  const n = chest(r, 1.6);
  // The collar, and the bands of it: the one thing on her still white.
  g.tube([[n[0] + 0.004, n[1] + 0.055 + b, 0], [n[0], n[1] + 0.01 + b, 0], [n[0] + 0.01, n[1] - 0.05 + b, 0], [n[0] + 0.02, n[1] - 0.105 + b, 0]], [[0.056, 0.06], [0.078, 0.09], [0.128, 0.175], [0.155, 0.215]], { c: (u, v) => (v > 0.88 ? mul(C.bone, 0.8) : mixc(C.paper, C.bone, 0.3 + 0.3 * sin(u * 40))), mat: MAT.cloth, seg: 24, fold: 0.05, folds: 8, glow: 0.16 }, false);
  for (const s of [-1, 1]) {
    const o: P3 = [n[0] + 0.155, n[1] - 0.075 + b, s * 0.03];
    g.strip([o, add(o, [0.02, -0.09, s * 0.008]), add(o, [0.012 + 0.01 * sin(t * 1.4 + s), -0.19, s * 0.02])], [0.045, 0.055, 0.065], [0, 0.1 * s, 1], { c: C.paper, mat: MAT.cloth, glow: 0.18 });
  }
  // Her face: long, bloodless; the features have been blotted out and put back so often they no longer keep still.
  const h: P3 = [n[0] + 0.055 + r[P.nod], n[1] + 0.2 + b, 0.01 * sin(t * 0.6)];
  g.tube([[n[0], n[1], 0], [h[0] - 0.02, h[1] - 0.09, 0]], [0.05, 0.042], { c: mul(C.bone, 0.75), mat: MAT.skin, seg: 9 });
  const R: P3 = [0.092, 0.148, 0.086];
  g.ball(h, R, { c: (u, v) => mixc(mixc(C.bone, C.paper, 0.35), C.dust, 0.12 + 0.16 * ramp(0.5, 0.95, v) + 0.05 * sin(u * 30)), mat: MAT.skin, seg: 15, g: 0.7, glow: 0.05 }, undefined, (q) => {
    const lo = max(0, -q[1]);
    return [q[0] * (1 - 0.08 * lo), q[1], q[2] * (1 - 0.34 * lo * lo - 0.18 * exp(-(((q[1] + 0.35) / 0.22) ** 2)) * abs(q[2]))];
  });
  const onFace = (y: number, z: number, off: number): P3 => [h[0] + R[0] * Math.sqrt(max(0.05, 1 - (y / R[1]) ** 2 - (z / R[2]) ** 2)) + off, h[1] + y, h[2] + z];
  for (const s of [-1, 1]) {
    // Drawn, smeared, drawn again.
    const wx = 0.007 * sin(t * 0.9 + s * 2) * (1 - 0.6 * ready);
    const wy = 0.006 * sin(t * 1.3 + s) * (1 - 0.6 * ready);
    g.ball(onFace(0.012 + wy, s * 0.036 + wx, -0.004), [0.011, 0.027 + 0.004 * sin(t * 1.1 + s * 3), 0.0185], { c: mul(C.ink, 0.35), mat: MAT.skin, seg: 7, rim: 0 });
    const run = 0.05 + 0.03 * sin(t * 0.5 + s) + 0.04 * ready;
    g.strip([onFace(-0.01 + wy, s * 0.037 + wx, 0.003), onFace(-0.01 - run * 0.5, s * 0.039 + wx * 0.5, 0.003), onFace(-0.01 - run, s * 0.036, 0.002)], [0.013, 0.008, 0.002], [0, 0, 1], { c: mul(C.panel, 0.7), mat: MAT.skin, g: 0.5, rim: 0 });
    g.rod([onFace(0.05, s * 0.014, 0.003), onFace(0.057 + 0.01 * ready, s * 0.036, 0.002), onFace(0.04, s * 0.06, 0.001)], 0.004, { c: C.slate, mat: MAT.hair, seg: 4 });
  }
  g.tube([onFace(0.03, 0, 0.0), onFace(-0.018, 0, 0.016), onFace(-0.034, 0, 0.004)], [0.007, 0.012, 0.011], { c: C.bone, mat: MAT.skin, seg: 6, g: 0.6 });
  g.tube([onFace(-0.078, -0.022, 0.001), onFace(-0.075, 0, 0.004), onFace(-0.078, 0.022, 0.001)], [0.002, 0.005 + 0.006 * m.cast + 0.002 * sin(t * 3.1), 0.002], { c: mul(C.plum, 0.6), mat: MAT.skin, seg: 5, rim: 0 });
  // Hair pulled back hard into a knot, wet through; two quills she forgot were there.
  g.ball([h[0] - 0.022, h[1] + 0.026, h[2]], [0.098, 0.138, 0.094], { c: (u, v) => mixc(mul(C.panel, 1.6), C.lilac, 0.14 + 0.16 * max(0, sin(u * 44 + v * 3))), mat: MAT.hair, seg: 13, rim: 2.2 }, (q) => q[0] < 0.48 || q[1] > 0.66);
  const bun: P3 = [h[0] - 0.118, h[1] + 0.065, h[2]];
  g.ball(bun, [0.052, 0.056, 0.056], { c: mixc(mul(C.panel, 1.8), C.lilac, 0.14), mat: MAT.hair, seg: 9, rim: 2.2 });
  for (const s of [-1, 1]) {
    const d = unit([-0.55, 0.75, s * 0.5]);
    g.strip([add(bun, d, -0.06), add(bun, d, 0.07), add(bun, d, 0.17), add(bun, d, 0.27)], [0.008, 0.035, 0.042, 0.003], [0.75, 0.55, 0], { c: (_u, v) => mixc(C.dust, C.bone, v), mat: MAT.hair, glow: 0.08 });
    const p: P3[] = [];
    for (let j = 0; j <= 5; j++) {
      const v = j / 5;
      p.push([h[0] - 0.05 - 0.05 * v - a.wind * 0.05 * v * v, h[1] - 0.02 - 0.3 * v, h[2] + s * (0.082 + 0.035 * v + 0.012 * sin(t * 1.6 - v * 4 + s))]);
    }
    g.tube(p, [0.014, 0.014, 0.012, 0.01, 0.008, 0.012], { c: mixc(mul(C.panel, 1.7), C.lilac, 0.18), mat: MAT.wax, seg: 5, rim: 2.5 });
  }

  // Which word, and how much of it is down. It is only ever changed while there is nothing there.
  const clock = wind(6, 0.19 * (1 - 0.35 * ready) + 0.12 * m.build, a);
  const word = SPELLED[((Math.floor(clock) % SPELLED.length) + SPELLED.length) % SPELLED.length];
  const life = frac(clock);
  const done = clamp(life / 0.6) * (word.length + 0.2);
  const fade = 1 - ramp(0.8, 0.99, life);
  const pen = done < word.length ? 1 : 0;
  const busy = keep(7, pen, 6) * (1 - clamp(m.up + m.hit)) * (1 - 0.5 * m.cast);
  const near: P3 = [r[P.nf] + n[0] * 0.5 + busy * (0.035 * sin(t * 9) + 0.05 * (done / word.length - 0.5)), r[P.ny] + b + busy * 0.03 * sin(t * 12.7), r[P.ns] - busy * 0.03 * sin(t * 7)];
  const far: P3 = [r[P.af] + n[0] * 0.5, r[P.ay] + b, r[P.as]];
  const arm = (hand: P3, s: number, hint: P3): void => {
    const sh: P3 = [n[0], n[1] - 0.1, s * 0.17];
    const el = joint(sh, hand, 0.33, 0.33, hint);
    const wr = mix3(el, hand, 0.88);
    g.tube([sh, mix3(sh, el, 0.5), el, mix3(el, wr, 0.55), wr], [0.075, 0.068, 0.064, 0.058, 0.056], { c: (u, v) => ink(u, v * 2), mat: MAT.script, fold: 0.12, folds: 5, seg: 11, rim: 2.4 }, false);
    g.tube([mix3(el, hand, 0.8), wr, mix3(el, hand, 0.93)], [0.058, 0.067, 0.056], { c: C.paper, mat: MAT.cloth, seg: 11, glow: 0.12 }, false);
    // Stained to the wrist.
    const sk = { c: (_u: number, v: number): RGB => mixc(mul(C.panel, 1.5), C.bone, 0.25 + 0.3 * v), mat: MAT.skin, g: 0.7, rim: 1.6 };
    g.ball(hand, [0.036, 0.038, 0.028], { ...sk, seg: 7 });
    for (let i = 0; i < 4; i++) {
      const o = add(hand, [0.022, 0.02 - i * 0.014, 0]);
      g.rod([o, add(o, [0.036, 0.006 - i * 0.004, -s * 0.01]), add(o, [0.044, -0.014, -s * 0.032])], 0.0078, { c: mixc(mul(C.panel, 1.6), C.bone, 0.3), mat: MAT.skin, seg: 4 });
    }
  };
  arm(near, 1, [-0.4, -1, 0.55]);
  arm(far, -1, [-0.5, -1, -0.45]);
  // The register itself, open along her other arm. Nobody has turned the page in a long time.
  const bk = add(far, [0.07, 0.045, 0.02]);
  for (const s of [-1, 1]) {
    const X: P3 = unit([0.35, 0.3, s * 0.9]);
    const Yv: P3 = unit([-0.55, 0.8, 0]);
    const o = add(bk, X, 0.095);
    g.box(add(o, [-0.012, -0.012, 0]), [0.1, 0.13, 0.008], { c: mul(C.plum, 0.7), mat: MAT.coat }, X, Yv);
    g.box(o, [0.092, 0.12, 0.012], { c: mixc(C.bone, C.paper, 0.5), mat: MAT.paper, glow: 0.12 + 0.3 * m.build, g: 0.7 }, X, Yv);
  }
  // Her quill, and the ink that comes to it out of her own wrist.
  const d = dir(r[P.wt] + busy * 5 * sin(t * 9 + 1), 0.15);
  const q0 = add(near, d, -0.06);
  g.strip([q0, add(near, d, 0.03), add(near, d, 0.13), add(near, d, 0.24), add(add(near, d, 0.33), [-0.02, 0.01, 0])], [0.004, 0.012, 0.05, 0.055, 0.003], [-d[1], d[0], 0.2], { c: (_u, v) => mixc(mul(C.panel, 2), C.paper, ramp(0.1, 0.45, v)), mat: MAT.hair, glow: 0.14 });

  // The name, on the air in front of her.
  const W = 0.062;
  const cy = cos(YAW + g.spin);
  const sy = sin(YAW + g.spin);
  const wo: P3 = [near[0] + 0.12 + 0.05 * m.up, 1.93 + 0.02 * sin(t * 0.8) + 0.05 * m.cast, near[2] + 0.05];
  const flat = (x: number, y: number): P3 => [wo[0] + x * cy * g.face, wo[1] + y, wo[2] - x * sy * g.face];
  const big = 1 + 0.25 * m.build;
  const total = word.length * W * 1.28 * big;
  const x0 = g.face > 0 ? 0 : total;
  const glowK = (0.75 + 0.5 * m.build + 0.25 * ready) * fade;
  let tip: P3 | null = null;
  for (let i = 0; i < word.length; i++) {
    const k = clamp(done - i);
    if (k <= 0) break;
    const st0 = LETTERS[word[i]];
    const wob = 0.008 * sin(t * 2 + i * 1.1);
    const sag = (1 - fade) * (0.10 + 0.12 * rnd(i, 8));
    for (let j = 0; j < st0.length; j++) {
      const e = clamp(k * st0.length - j);
      if (e <= 0) break;
      const [ax, ay, bx, by] = st0[j];
      const at = (x: number, y: number): P3 => flat(x0 + (i * W * 1.28 + (x / 3) * W * 0.82) * big, (y / 5) * W * 1.5 * big + wob - sag * (1 + 0.3 * (5 - y)));
      const p = at(ax, ay);
      const q = at(lerp(ax, bx, e), lerp(ay, by, e));
      const wd = 0.013 * big * fade;
      const dl = unit(sub(q, p));
      g.strip([p, q], wd, unit([-dl[1] * cy, Math.hypot(dl[0], dl[2]) + 0.001, dl[1] * sy]), { c: mul(mixc(mixC(i), C.gold, 0.55 * ready), 1.25), mat: MAT.wax, glow: 1.35 * glowK, rim: 0, g: 0.5 });
      if (e < 1 || (k < 1 && j === st0.length - 1)) tip = q;
    }
  }
  g.light(flat(total * 0.5, 0.0), 1.2, mul(mixc(C.frost, C.gold, 0.6 * ready), (0.6 + 0.9 * m.build) * fade * clamp(life * 4)));
  if (tip) fleck(g, tip, 0.03, 0.05, C.paper, MAT.wax, 1.8, t * 3);
  // Casting, it is on every wall at once.
  if (m.cast > 0.03) for (let i = 0; i < 16; i++) {
    const lf = frac(t * 0.55 + rnd(i, 11));
    const q = rnd(i, 12) * TAU;
    const z = bloom(lf) * m.cast;
    fleck(g, [n[0] + cos(q) * (0.35 + 0.75 * lf), 0.6 + 1.5 * rnd(i, 13) + 0.2 * lf, sin(q) * (0.35 + 0.6 * lf)], 0.05 * z, 0.06 * z, i % 2 ? C.frost : C.bone, MAT.script, 1.1, 0.4 * sin(q * 5));
  }
};
const mixC = (i: number): RGB => (i % 2 ? C.frost : C.bone);

// ---------------------------------------------------------------- the Overgraft

/** Every root in the orchard knotted into one animal. The people it grafted are still in the knots. */
export const overgraft: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const hp = keep(4, clamp(a.hp ?? 1), 2);
  g.turn(0.36);
  const tight = 1 - 0.2 * m.up + 0.1 * m.cast;
  const bob = 0.035 * sin(t * 1.1) + 0.05 * m.up - 0.07 * m.hit;
  const surge = -0.14 * m.up + 0.2 * m.hit;
  // Where its back is, from the rump to the shoulders.
  const spine = (v: number): P3 => [
    lerp(-1.22, 0.66, v) + surge * (0.35 + 0.65 * v),
    1.0 + 0.30 * sin(v * 2.6 + 0.25) + bob * (0.6 + 0.7 * v) + 0.035 * sin(t * 1.3 - v * 5),
    0.05 * sin(t * 0.8 - v * 4),
  ];
  const girth = (v: number): number => (0.13 + 0.23 * sin(Math.PI * min(1, 0.13 + v * 0.8)) ** 0.8) * tight * (1 + 0.02 * sin(t * 1.7));
  const glassy = (k: number) => (u: number, v: number): RGB => {
    const c = [C.frost, C.lilac, C.plum][k % 3];
    const e = sin(u * TAU * 2 + v * 14 + k + t * 0.4);
    return mixc(mul(mixc(c, C.lilac, 0.25 + 0.2 * e), k % 3 === 2 ? 1.1 : 0.72), C.paper, ramp(0.5, 0.95, e));
  };
  const root = (k: number, glow = 0.14) => ({ c: glassy(k), mat: MAT.glass, glow: glow + 0.16 * m.build, rim: 2.1, g: 0.9 });
  // Nine roots, plaited, and their loose ends behind.
  for (let i = 0; i < 9; i++) {
    const p: P3[] = [];
    const r: number[] = [];
    const n = 17;
    for (let j = 0; j <= n; j++) {
      const v = j / n;
      const q = (i / 9) * TAU + v * 5.2 * (i % 2 ? 1 : 0.7) + 0.16 * sin(t * 0.7 + i) + 0.25 * m.up * v;
      const c = spine(v);
      const R = girth(v) * (i % 3 === 0 ? 1.08 : 0.92);
      const loose = ramp(0.16, 0, v);
      p.push([c[0] - loose * (0.16 + 0.25 * rnd(i, 1)), c[1] + cos(q) * R * (1 + loose * 0.5) + loose * 0.12 * sin(t * 1.5 + i * 1.7) + loose * 0.18 * (rnd(i, 2) - 0.2), c[2] + sin(q) * R * 1.12 * (1 + loose * 0.7)]);
      r.push(lerp(0.008, 0.075, ramp(0, 0.2, v)) * (1 - 0.25 * ramp(0.8, 1, v)) * (0.8 + 0.4 * rnd(i, 3)));
    }
    g.tube(p, r, { ...root(i), seg: 7 }, false);
  }
  // Inside the plait, dark, and something moving in it like sap.
  const core: P3[] = [];
  const cr: number[] = [];
  for (let j = 0; j <= 9; j++) {
    core.push(spine(0.04 + 0.86 * (j / 9)));
    cr.push(girth(0.04 + 0.86 * (j / 9)) * 0.8 * (1 - ramp(0.8, 1, j / 9) * 0.6));
  }
  g.tube(core, cr, { c: (u, v) => mixc(mul(C.plum, 0.35), mul(C.rose, 1.1), (0.25 + 0.6 * m.build) * max(0, sin(v * 14 - t * 2.2 + sin(u * TAU))) ** 3), mat: MAT.cloth, seg: 11, glow: 0.12, rim: 0 });

  // Six legs, two roots to a leg, gone into the ground wherever they are put.
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? -1 : 1;
    const v = [0.16, 0.24, 0.5, 0.58, 0.86, 0.92][i];
    const hip = add(spine(v), [0, -girth(v) * 0.45, s * girth(v) * 0.75]);
    // One at a time, now and then, it takes a foot out and puts it back.
    const step = max(0, sin(t * 0.55 + i * 1.047)) ** 14 * (1 - m.up) * (1 - clamp(m.hit));
    const f: P3 = [lerp(-1.22, 0.66, v) + [-0.16, -0.1, -0.03, 0.05, 0.13, 0.22][i] + 0.06 * step + 0.1 * m.hit * (i > 3 ? 1 : 0), 0.16 * step, s * (0.44 + 0.05 * (i % 3))];
    const kn = joint(hip, f, 0.56, 0.68, [i < 3 ? -0.8 : 0.8, 0.5, s * 0.8]);
    for (let k = 0; k < 2; k++) {
      const p: P3[] = [];
      for (let j = 0; j <= 8; j++) {
        const w = j / 8;
        const c = bez(hip, mix3(hip, kn, 0.95), mix3(f, kn, 0.7), f, w);
        const q = w * 6 + k * Math.PI + i;
        p.push(add(c, [cos(q) * 0.036 * (1 - w * 0.5), 0, sin(q) * 0.036 * (1 - w * 0.5)]));
      }
      g.tube(p, [0.058, 0.054, 0.05, 0.047, 0.044, 0.04, 0.036, 0.034, 0.034], { ...root(i + k * 2, 0.1), seg: 6 }, false);
    }
    for (let k = 0; k < 4; k++) {
      const q = (k / 4) * TAU + i * 0.8;
      const L = 0.15 + 0.08 * rnd(i * 4 + k, 5);
      g.tube([add(f, [0, 0.06, 0]), add(f, [cos(q) * L * 0.5, 0.032, sin(q) * L * 0.5]), [f[0] + cos(q) * L, 0.004 + f[1] * 0.6, f[2] + sin(q) * L]], [0.03, 0.021, 0.004], { ...root(k, 0.08), seg: 5 }, false);
    }
  }

  // The neck pulls back to look at you, and then it does not stop reaching.
  const sh = spine(0.97);
  const H: P3 = [
    1.17 - 0.38 * m.up + 0.56 * m.hit + 0.03 * sin(t * 0.7),
    1.62 + 0.22 * m.up - 0.24 * m.hit + 0.16 * m.cast + 0.04 * sin(t * 0.95 + 1) + bob,
    0.05 + 0.06 * sin(t * 0.6),
  ];
  const look = -0.05 + 0.22 * m.up - 0.32 * m.hit + 0.10 * m.cast + 0.05 * sin(t * 0.8);
  const M = tipped(H, look);
  for (let i = 0; i < 5; i++) {
    const p: P3[] = [];
    for (let j = 0; j <= 10; j++) {
      const v = j / 10;
      const c = bez(add(sh, [-0.22, 0, 0]), add(sh, [0.18, 0.12 + 0.1 * m.up, 0]), M(-0.5, 0.02), M(-0.06, 0), v);
      const q = (i / 5) * TAU + v * 4.2 + 0.2 * sin(t * 0.9 + i);
      const R = lerp(0.18, 0.085, smooth(v)) * tight;
      p.push(add(c, [cos(q) * R * 0.35, cos(q) * R, sin(q) * R]));
    }
    g.tube(p, [0.062, 0.062, 0.06, 0.057, 0.054, 0.05, 0.047, 0.044, 0.042, 0.04, 0.036], { ...root(i + 1), seg: 7 }, false);
  }
  // The head: a knot that was never tied, one eye in it.
  g.ball(M(0.05, 0), [0.17, 0.175, 0.15], { c: mixc(mul(C.plum, 0.3), mul(C.lilac, 0.5), 0.3), mat: MAT.glass, seg: 10, rim: 2, glow: 0.05 });
  for (let i = 0; i < 6; i++) {
    const w = i * 1.05 + 0.1 * sin(t * 0.5 + i);
    const p: P3[] = [];
    for (let j = 0; j <= 14; j++) {
      const q = (j / 14) * TAU;
      const R = 0.2 + 0.022 * sin(q * 3 + i * 2);
      const x = cos(q) * R;
      const y = sin(q) * R;
      p.push(M(0.05 + x * cos(w) * 0.95 - y * 0.12, y * 0.98 + x * 0.15 * sin(w * 2), x * sin(w) * 0.95));
    }
    g.tube(p, [0.034, 0.04, 0.032, 0.028, 0.036, 0.042, 0.034, 0.028, 0.032, 0.04, 0.034, 0.03, 0.028, 0.032, 0.034], { ...root(i, 0.18), seg: 6 }, false);
  }
  const eyeAt = M(0.19, 0.035, 0.125);
  const lidK = 1 - 0.92 * exp(-(((frac(t * 0.13) - 0.5) / 0.014) ** 2));
  g.ball(eyeAt, [0.056, 0.062 * lidK, 0.05], { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.3 + 0.7 * m.up + 0.4 * m.build, seg: 9, rim: 0 });
  g.ball(add(eyeAt, [0.036, -0.002, 0.026]), [0.016, 0.034 * lidK, 0.016], { c: C.black, mat: MAT.wax, seg: 6, rim: 0 });
  hoop(g, (q) => add(eyeAt, [0.024 - 0.045 * cos(q), sin(q) * 0.078, 0.012 + cos(q) * 0.058]), 12, 0.016, { ...root(0, 0.2) });
  g.light(add(eyeAt, [0.22, 0, 0.18]), 1.1 + 0.5 * m.up, mul(C.gold, 1.2 + 0.8 * m.up));
  // What it has for a mouth is a hand: long roots that open, and then have hold of you.
  const grab = keep(5, a.pose === 'windup' ? 1.15 : a.pose === 'strike' ? 0.12 : a.pose === 'cast' ? 0.9 : 0.42, a.pose === 'strike' ? 24 : 9, 0.55);
  for (let i = 0; i < 6; i++) {
    const q = (i / 6) * TAU + 0.3;
    const o = grab * (0.9 + 0.12 * sin(t * 1.4 + i * 1.3));
    const at = (f: number, k: number): P3 => M(0.17 + f, cos(q) * k - 0.04, sin(q) * k);
    const L = 1 + 0.3 * m.hit + 0.12 * rnd(i, 6);
    g.tube([at(0, 0.09), at(0.11 * L, 0.13 + 0.09 * o), at(0.25 * L, 0.11 + 0.17 * o), at(0.38 * L, 0.04 + 0.15 * o + 0.012 * sin(t * 2.3 + i)), at(0.46 * L, 0.01 + 0.07 * o)], [0.034, 0.029, 0.022, 0.014, 0.003], { ...root(i, 0.2), seg: 6 }, false);
  }

  // The grafted dead, looking out of the plait. Their mouths are moving.
  const FACE: Array<[number, number, number]> = [[0.13, 1.05, 1.1], [0.33, 0.55, 1.3], [0.5, 1.45, 1.15], [0.68, 0.62, 1.35], [0.88, 1.2, 1.15]];
  for (let i = 0; i < FACE.length; i++) {
    const [v, q, z] = FACE[i];
    const c = spine(v);
    const R = girth(v) * 1.08 + 0.07;
    const wake = clamp(0.35 + 0.65 * m.build + 0.3 * m.up);
    const n: P3 = unit([0.18 * sin(i * 2.1), cos(q) * 0.75, sin(q)]);
    const o = add(c, [n[0] * R, n[1] * R, n[2] * R * 1.1]);
    const X = unit(cross([0.12 * sin(t * 0.7 + i), 1, 0], n));
    const Y = cross(n, X);
    const F = (x: number, y: number, k: number): P3 => add(add(add(o, X, x * z), Y, y * z), n, k * z);
    // The way X runs is away from u in sheet: turned so the skin faces out.
    sheet(g, (u, w) => {
      const e = (0.5 - u) * 2.9;
      const y = cos(0.12 + w * (Math.PI - 0.24));
      const wd = Math.sqrt(max(0, 1 - y * y));
      const jaw = 1 - max(0, -y) * 0.42 - 0.14 * exp(-(((y + 0.35) / 0.2) ** 2)) * abs(sin(e));
      return F(sin(e) * wd * 0.088 * jaw, y * 0.145, cos(e) * wd * 0.075 - 0.02 - 0.014 * exp(-(((y - 0.14) / 0.12) ** 2)) * exp(-(((abs(e) - 0.5) / 0.3) ** 2)));
    }, 9, 9, { c: (_u, w) => mixc(mixc(C.paper, C.bone, 0.4 + 0.5 * w), C.lilac, 0.22), mat: MAT.skin, glow: 0.16 + 0.16 * wake * hp, g: 0.62 });
    for (const s of [-1, 1]) g.tube([F(s * 0.018, 0.022, 0.049), F(s * 0.036, 0.018, 0.046), F(s * 0.056, 0.004, 0.032)], [0.006 * z, 0.014 * z, 0.005 * z], { c: mul(C.plum, 0.25), mat: MAT.skin, seg: 6, rim: 0 });
    const say = 0.45 + 0.4 * sin(t * (2.1 + 0.5 * rnd(i, 8)) + i * 2) + 0.5 * m.build;
    g.ball(F(0, -0.075 - 0.008 * say, 0.04), [0.014 * z, (0.008 + 0.017 * max(0, say)) * z, 0.014 * z], { c: mul(C.plum, 0.16), mat: MAT.skin, seg: 6, rim: 0 });
    // Held where it is by a root across the brow.
    g.tube([F(-0.12, 0.09, -0.02), F(-0.045, 0.125, 0.04), F(0.045, 0.115, 0.045), F(0.12, 0.05, -0.015)], [0.02, 0.024, 0.022, 0.016], { ...root(i, 0.16), seg: 5 });
  }
  // Along its back it is still an orchard: glass leaves, and when it seeds, lights in them.
  for (let i = 0; i < 20; i++) {
    const v = 0.06 + 0.9 * rnd(i, 9);
    const c = spine(v);
    const q = (rnd(i, 10) - 0.5) * 1.7;
    const R = girth(v) + 0.03;
    const o = add(c, [0, cos(q) * R, sin(q) * R]);
    const L = (0.09 + 0.12 * rnd(i, 11)) * (1 + 0.45 * m.build);
    const w = 0.12 * sin(t * 1.5 + i * 1.3) + 0.2 * a.wind + 0.4 * m.hit;
    const e = add(o, [-0.35 * L - w * L, L, sin(q) * L * 0.6]);
    g.tube([o, mix3(o, e, 0.6), e], [0.011, 0.008, 0.003], { ...root(i, 0.12), seg: 4 }, false);
    fleck(g, add(e, [-w * 0.03, 0.03, 0]), 0.05, 0.10 * (1 + 0.3 * m.build), [C.rose, C.frost, C.lilac][i % 3], MAT.glass, 0.45 + 1.3 * m.build * (0.6 + 0.4 * sin(t * 6 + i)), w * 2 + 0.3 * sin(i));
  }
  g.light(add(spine(0.5), [0, 0.25, 0.85]), 1.4, mul(mixc(C.lilac, C.rose, 0.3), 0.7 + 1.4 * m.build));
};

// ---------------------------------------------------------------- the three voices

/** Ione, Mabyn, Cassia: a mask on a long throat, up out of a pool of its own veil. Each has the face she sang with. */
export const voice: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const part = st(a, 'part');
  const heard = keep(4, st(a, 'heard') ? 1 : 0, 2);
  const hush = keep(5, st(a, 'named') ? 1 : 0, 2);
  g.turn(0.72 - 0.9 * hush);
  const song = t * 1.2 + part * 2.1;
  const sing = clamp(0.22 + 0.10 * sin(t * 1.9 + part * 2) + 0.75 * m.cast + 0.6 * m.up + 0.3 * m.hit) * (1 - 0.9 * hush);
  // Up it goes, and it is never the same line twice.
  const top: P3 = [0.10 - 0.34 * m.up + 0.50 * m.hit + 0.10 * sin(song - 2.2), 2.3 + 0.08 * m.up - 0.34 * m.hit + 0.09 * m.cast + 0.03 * sin(t * 1.4 + part) - 0.25 * hush, 0.08 * sin(song * 0.7)];
  const N = 24;
  const p: P3[] = [];
  const r: number[] = [];
  for (let i = 0; i <= N; i++) {
    const v = i / N;
    const c = bez([0, 0.18, 0], [-0.16 - 0.1 * m.up, 0.95, 0.05], [-0.22 - 0.3 * m.up + 0.1 * m.hit, 1.75, -0.04], add(top, [-0.09, -0.07, 0]), v);
    const w = bloom(v) * 0.13;
    p.push(add(c, [w * sin(song - v * 5.2), 0, w * 0.8 * cos(song * 0.8 - v * 4.4)]));
    // Ringed like a windpipe, and the note goes up it.
    r.push((lerp(0.098, 0.062, smooth(v)) + 0.007 * cos(i * Math.PI) + 0.022 * (0.25 + sing) * max(0, sin(v * 9 - t * (3.1))) ** 3) * (1 - 0.1 * hush));
  }
  g.tube(p, r, { c: (u, v) => mul(mixc(mixc(C.plum, C.rose, 0.18), mixc(C.lilac, C.bone, 0.25), 0.18 + 0.5 * v + 0.14 * sin(u * TAU + 1)), 0.85), mat: MAT.skin, seg: 13, g: 0.8, rim: 1.5 }, false);
  for (const s of [-1, 1]) {
    // Two cords standing out on it.
    const c: P3[] = [];
    const k = track(p, r);
    for (let i = 0; i <= 14; i++) c.push(on(k, 0.12 + 0.84 * (i / 14), Math.PI + s * 0.85, 0.001));
    g.tube(c, [0.012, 0.015, 0.014, 0.012], { c: mixc(C.plum, C.bone, 0.25), mat: MAT.skin, seg: 5, g: 0.7 }, false);
    if (heard > 0.03 && s > 0) g.tube([on(k, 0.8, 0, 0.02), on(k, 0.805, 1.57, 0.02), on(k, 0.8, Math.PI, 0.02), on(k, 0.795, 4.71, 0.02), on(k, 0.8, TAU, 0.02)], [0.007 * heard], { c: C.gold, mat: MAT.metal, glow: 0.8 * heard, seg: 5 }, false);
  }
  // The veil she came up out of, still falling.
  const cloth = (hue: number) => (u: number, v: number): RGB => (v > 0.96 ? C.lilac : mixc(mixc(C.plum, C.lilac, hue + 0.18 * sin(u * TAU * 7 + 1)), C.slate, 0.1 + 0.2 * v));
  const sway = (y: number): P3 => [0.02 * sin(song + y * 3) - 0.10 * a.wind * (1 - y), y, 0.015 * sin(song * 0.8 + y * 4)];
  g.tube([[...p[5]], sway(0.5), sway(0.36), sway(0.24), sway(0.14), sway(0.07), sway(0.03), sway(0.012)] as P3[], [[0.105, 0.108], [0.15, 0.16], [0.18, 0.2], [0.235, 0.26], [0.33, 0.37], [0.45, 0.5], [0.56, 0.62], [0.63, 0.7]], { c: cloth(0.34), mat: MAT.script, fold: 0.2, folds: 8, seg: 34, glow: 0.04, rim: 1.5 }, false);
  rags(g, a, 18, (q) => [cos(q) * 0.62, 0.02, sin(q) * 0.69], 0.03, 0.05, 0.12, { c: (_u, v) => mixc(C.lilac, C.plum, 0.4 + 0.4 * v), mat: MAT.script, glow: 0.1 }, part * 20);

  // The mask.
  const nod = 0.03 * sin(song * 1.3) + 0.22 * m.up - 0.32 * m.hit + 0.14 * m.cast - 0.45 * hush + [0.05, 0.0, -0.10][part % 3];
  const M = tipped(top, nod);
  const Z = 1.2;
  const F = (f: number, y: number, z: number): P3 => M(f * Z, y * Z, z * Z);
  // What veil she kept goes over the crown and down behind, to the shoulder she no longer has.
  const kk = track(p, r);
  sheet(g, (u, v) => {
    const e = (u - 0.5) * 2;
    if (v < 0.4) {
      const w = (v / 0.4) * 1.75;
      const ang = e * lerp(1.0, 2.0, smooth(clamp(v * 5))) * 0.98;
      return F(-0.03 - cos(ang) * sin(w) * 0.092, 0.018 + cos(w) * 0.178, sin(ang) * sin(w) * 0.122);
    }
    const k = (v - 0.4) / 0.6;
    const w = smooth(clamp(k * 3));
    const c = mix3(F(-0.03, -0.03 - 0.05 * k, 0), on(kk, 1 - k * 0.42, 0, -r[N] * 0.5), w);
    const R = 0.146 + 0.05 * k * k + 0.014 * sin(e * 9 + k * 4 + t * 0.6) * (0.4 + k);
    const ang = e * 2.0;
    const fly = k * k * (0.08 * sin(t * 1.5 - k * 3 + part) - 0.14 * a.wind - 0.2 * m.hit);
    return [c[0] - cos(ang) * R * lerp(0.75, 1, k) + fly, c[1] - 0.05 * k * abs(sin(e * 11)), c[2] + sin(ang) * R];
  }, 16, 13, { c: (u, v) => (u < 0.045 || u > 0.955 ? C.lilac : mixc(mixc(C.plum, C.lilac, 0.32 + 0.12 * sin(u * 30)), C.slate, 0.25 * v)), mat: MAT.script, glow: 0.06, rim: 1.5 });
  const smile = part % 3 === 1 ? 1 : 0;
  const weep = part % 3 === 2 ? 1 : 0;
  const cheekAt = (y: number): number => 1 - (0.15 - 0.1 * smile) * exp(-(((y + 0.42) / 0.2) ** 2));
  const drop = 0.03 * sing;
  sheet(g, (u, v) => {
    const e = (u - 0.5) * 2 * 1.42;
    const y = cos(0.14 + v * (Math.PI - 0.28));
    const w = Math.sqrt(max(0, 1 - y * y));
    const low = max(0, -y);
    const brow = 0.012 * exp(-(((y - 0.36) / 0.1) ** 2)) - 0.02 * exp(-(((y - 0.16) / 0.12) ** 2)) * exp(-(((abs(e) - 0.5) / 0.28) ** 2));
    return F(cos(e) * w * 0.082 - 0.01 + brow, y * 0.165 - low * drop, sin(e) * w * 0.105 * (1 - low * 0.42) * (1 - (1 - cheekAt(y)) * abs(sin(e))));
  }, 16, 15, { c: (u, v) => {
    const e = abs(u - 0.5) * 2;
    const c = mixc(C.paper, C.bone, 0.3 + v * 0.7);
    const crack = part % 3 === 0 ? 0 : exp(-(((u - 0.64 - 0.08 * sin(v * 9)) / 0.02) ** 2)) * (v < 0.55 ? 1 : 0);
    return mixc(c, C.plum, clamp(0.4 * exp(-(((e - 0.4) / 0.16) ** 2)) * exp(-(((v - 0.5) / 0.16) ** 2)) + 0.5 * crack));
  }, mat: MAT.skin, g: 0.62, glow: 0.2 });
  for (const z of [-1, 1]) {
    // Three masks, cut by three people: one lifted, one laughing, one that could not finish.
    const inY = 0.03 + (weep ? 0.014 : 0) - (smile ? 0.004 : 0);
    const mdY = 0.027 + (smile ? 0.014 : 0) - (weep ? 0.002 : 0);
    const outY = 0.012 + (smile ? 0.004 : 0) - (weep ? 0.016 : 0);
    g.tube([F(0.066, inY, z * 0.022), F(0.062, mdY, z * 0.042), F(0.046, outY, z * 0.066)], [0.008, (smile ? 0.012 : 0.0195) * (1 - 0.6 * hush), 0.006], { c: C.black, mat: MAT.skin, seg: 7, rim: 0 });
    if (m.cast > 0.05) g.ball(F(0.077, mdY - 0.002, z * 0.042), 0.008, { c: mul(C.lilac, 2), mat: MAT.wax, glow: 1.5 * m.cast, seg: 4, rim: 0 });
    if (!smile) g.strip([F(0.066, 0.0, z * 0.05), F(0.06, -0.045, z * 0.05), F(0.045, -0.095, z * 0.045)], [0.008, 0.007, 0.002], [0, 0, 1], { c: mul(C.plum, 0.5), mat: MAT.skin, g: 0.5 });
    g.rod([F(0.076, 0.06 + 0.012 * weep, z * 0.014), F(0.072, 0.066 + 0.01 * smile, z * 0.04), F(0.05, 0.052 - 0.014 * weep, z * 0.068)], 0.005, { c: C.dust, mat: MAT.skin, seg: 4 });
  }
  g.tube([F(0.07, 0.035, 0), F(0.085, -0.012, 0), F(0.075, -0.032, 0)], [0.007, 0.011, 0.012], { c: C.bone, mat: MAT.skin, seg: 6, g: 0.6 });
  const bend = smile ? 0.02 : weep ? -0.022 : 0;
  const wide = smile ? 0.034 : weep ? 0.03 : 0.021;
  const lip: P3[] = [];
  for (let i = 0; i <= 8; i++) {
    const x = (i / 8 - 0.5) * 2;
    lip.push(F(0.072 - 0.016 * x * x, -0.088 - 0.012 * sing - bend * (1 - x * x) + bend * 0.5, x * wide));
  }
  const gape = 0.004 + (smile || weep ? 0.024 : 0.038) * sing;
  g.tube(lip, [0.003, 0.6 * gape, 0.85 * gape, 0.97 * gape, gape, 0.97 * gape, 0.85 * gape, 0.6 * gape, 0.003].map((q) => [q, 0.008] as [number, number]), { c: mul(C.plum, 0.1), mat: MAT.skin, seg: 7, rim: 0 });
  // The note she holds, going off her.
  const loud = clamp(0.35 + m.cast + 0.4 * m.up) * (1 - hush);
  for (let i = 0; i < 7; i++) {
    const life = frac(t * 0.42 + i / 7 + part * 0.3);
    const z = bloom(life) * loud;
    fleck(g, F(0.13 + 0.62 * life, -0.09 + 0.3 * life + 0.05 * sin(t * 2.5 + i * 2), 0.12 * sin(i * 2.4 + life * 4)), 0.035 * z, 0.055 * z, mixc(C.lilac, C.plum, ramp(0.3, 0.7, life)), MAT.wax, 1.1, life * 3 + i);
  }
  if (m.cast > 0.03) for (let i = 0; i < 3; i++) {
    const life = frac(t * 0.85 + i / 3);
    const e = bloom(life) * m.cast;
    const R = 0.05 + life * 0.3;
    hoop(g, (q) => F(0.12 + life * 0.75, -0.08 + sin(q) * R * 1.15, cos(q) * R), 18, 0.010 * e + 0.0006, { c: mul(C.lilac, 1.7 * e), mat: MAT.wax, glow: 1.4 * e, seg: 4, rim: 0 });
  }
  g.light(F(0.4, -0.02, 0.2), 0.9 + 0.7 * m.cast, mul(mixc(C.lilac, C.paper, 0.3), 0.55 + 1.3 * m.cast));
};

// ---------------------------------------------------------------- the Concordance

/** Ottilie's machine: five hammers over a piece of the Ever-Bell, three tanks of ink, and a gauge that counts to everything. */
export const concordance: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const tones = keep(4, min(5, st(a, 'tones')), 5, 0.5);
  g.turn(0.34);
  const run = wind(5, 0.5 + 0.18 * tones + 1.6 * m.build + 0.8 * m.up, a);
  // It works, and everything on it shakes a little with the work.
  const jar = (0.0025 + 0.0012 * tones) * sin(run * 11) + 0.012 * m.hit * sin(t * 41);
  const iron = mul(C.brass, 0.62);
  const J = (f: number, y: number, s = 0): P3 => [f + jar * y * 0.5, y, s];
  // The frame: two posts on splayed feet, a beam, braces.
  for (const s of [-1, 1]) {
    for (const z of [-0.3, 0.3]) {
      g.box(J(s * 1.02, 1.17, z * 0.75), [0.055, 1.05, 0.05], { c: C.brass, mat: MAT.metal });
      g.box([s * 1.02, 0.05, z], [0.13, 0.05, 0.12], { c: iron, mat: MAT.metal });
    }
    for (const y of [0.42, 1.2, 1.9]) g.box(J(s * 1.02, y, 0), [0.032, 0.032, 0.24], { c: iron, mat: MAT.metal });
    g.rod([J(s * 0.99, 1.75, 0.27), J(s * 0.7, 2.17, 0.24)], 0.024, { c: iron, mat: MAT.metal });
    for (let i = 0; i < 5; i++) g.ball(J(s * 1.02, 0.3 + i * 0.44, 0.285), 0.02, { c: C.gold, mat: MAT.metal, seg: 4 });
  }
  g.box(J(0, 2.24, 0), [1.16, 0.06, 0.29], { c: C.gold, mat: MAT.metal });
  g.box(J(0, 2.165, 0), [1.08, 0.022, 0.25], { c: iron, mat: MAT.metal });
  // The gauge. Five marks; at the fifth it rings every name at once.
  const G0 = J(0, 2.5, 0.12);
  g.tube([add(G0, [0, 0, -0.09]), add(G0, [0, 0, 0]), add(G0, [0, 0, 0.02])], [0.25, 0.262, 0.245], { c: (_u, v) => (v > 0.4 ? C.gold : iron), mat: MAT.metal, seg: 24, g: 0.8 }, false);
  const heat = clamp(tones / 5);
  sheet(g, (u, v) => add(G0, [-cos(u * TAU) * 0.235 * v, sin(u * TAU) * 0.235 * v, 0.022]), 20, 2, { c: (_u, v) => mixc(mixc(C.paper, C.bone, v), C.ember, 0.35 * heat), mat: MAT.skin, glow: 0.2 + 0.3 * heat, rim: 0, g: 0.8 });
  const dial = (q: number, r: number, z: number): P3 => add(G0, [sin(q) * r, cos(q) * r, z]);
  for (let i = 0; i <= 5; i++) {
    const q = -Math.PI * 0.8 + (i / 5) * Math.PI * 1.6;
    const lit = clamp(tones - i + 1);
    g.strip([dial(q, 0.165, 0.032), dial(q, 0.222, 0.032)], i === 5 ? 0.045 : 0.026, [cos(q), -sin(q), 0], { c: i === 5 ? mul(C.ember, 1.2) : mixc(C.slate, C.ember, 0.8 * lit * (i > 0 ? 1 : 0)), mat: MAT.wax, glow: 0.7 * lit * (i > 0 ? 1 : 0), rim: 0, g: 0.6 });
  }
  const nq = -Math.PI * 0.8 + (tones / 5) * Math.PI * 1.6 + 0.035 * sin(run * 9) + 0.2 * m.hit * sin(t * 23);
  g.strip([dial(nq, -0.05, 0.045), dial(nq, 0.05, 0.045), dial(nq, 0.2, 0.045)], [0.03, 0.026, 0.004], [cos(nq), -sin(nq), 0], { c: mul(C.ember, 0.9), mat: MAT.metal, g: 0.6, rim: 0, glow: 0.3 });
  g.ball(add(G0, [0, 0, 0.05]), 0.022, { c: C.gold, mat: MAT.metal, seg: 5 });
  g.box(J(0, 2.32, 0.02), [0.07, 0.05, 0.07], { c: iron, mat: MAT.metal });

  // Ink, a tank to a register, going down as it rings.
  for (let i = 0; i < 3; i++) {
    const f = -0.62 + i * 0.62;
    const z = -0.12;
    const level = 0.36 - 0.045 * tones + 0.05 * sin(run * 0.8 + i * 2) - 0.12 * m.cast + (i - 1) * 0.02;
    const y0 = 1.62;
    g.tube([J(f, y0 - 0.02, z), J(f, y0 + 0.02, z)], [0.19, 0.2], { c: C.brass, mat: MAT.metal, seg: 14 });
    g.tube([J(f, 2.1, z), J(f, 2.15, z)], [0.2, 0.185], { c: C.brass, mat: MAT.metal, seg: 14 });
    const slosh = 0.02 * sin(run * 3 + i) + 0.05 * m.hit;
    g.tube([J(f, y0 + 0.02, z), J(f, y0 + 0.02 + level * 0.5, z), [f + slosh * 0.2, y0 + 0.02 + level, z]], [0.158, 0.162, 0.158], { c: (u, v) => mixc(mul(C.panel, 1.2), mixc(C.lilac, C.frost, 0.4), (v > 0.9 ? 0.5 : 0) + 0.45 * max(0, sin(u * TAU + 5.2)) ** 9), mat: MAT.wax, seg: 14, rim: 2.6 });
    // What is left of the glass above it.
    g.tube([[f + slosh * 0.2, y0 + 0.02 + level, z], J(f, 2.1, z)], [0.163, 0.163], { c: (u) => mixc(mul(C.slate, 0.35), C.frost, 0.08 + 0.7 * max(0, sin(u * TAU + 5.2)) ** 9), mat: MAT.glass, seg: 14, rim: 2.4 }, false);
    for (let k = 0; k < 4; k++) {
      const q = (k / 4) * TAU + 0.75;
      g.rod([J(f + cos(q) * 0.178, y0, z + sin(q) * 0.178), J(f + cos(q) * 0.178, 2.12, z + sin(q) * 0.178)], 0.011, { c: C.brass, mat: MAT.metal, seg: 4 });
    }
    // Down to the hammers, through whatever pipe there was.
    g.tube([J(f + 0.06, y0, z), J(f + 0.06, y0 - 0.12, z), J(f + 0.16 - i * 0.1, y0 - 0.2, z + 0.05), J(f + 0.2 - i * 0.14, 1.34, 0.0)], [0.022, 0.02, 0.022, 0.02], { c: mixc(C.brass, C.teal, 0.3), mat: MAT.metal, seg: 6 });
  }

  // The wheel at the side that never stops, and the shaft it turns.
  const wh: P3 = J(1.2, 1.36, 0.02);
  const wq = run * 0.9;
  hoop(g, (q) => add(wh, [0.02, cos(q) * 0.34, sin(q) * 0.34]), 22, 0.03, { c: C.brass, mat: MAT.metal });
  for (let i = 0; i < 6; i++) {
    const q = (i / 6) * TAU + wq;
    g.rod([wh, add(wh, [0.02, cos(q) * 0.33, sin(q) * 0.33])], 0.015, { c: iron, mat: MAT.metal, seg: 4 });
    g.ball(add(wh, [0.02, cos(q) * 0.345, sin(q) * 0.345]), 0.036, { c: C.gold, mat: MAT.metal, seg: 5 });
  }
  g.rod([J(-1.05, 1.36, 0), J(1.24, 1.36, 0)], 0.035, { c: C.dust, mat: MAT.metal });

  // Five hammers. One is raised for every tone it has; and then they come down.
  let down = 0;
  for (let i = 0; i < 5; i++) {
    const f = -0.72 + i * 0.36;
    const cocked = keep(8 + i, st(a, 'tones') > i ? 1 : 0, 8, 0.45);
    const rest = 0.02 + 0.07 * sin(run * 1.7 + i * 1.3) + cocked * 0.72 + 0.12 * cocked * sin(run * 2.6 + i);
    const land = clamp(m.hit * 1.5 - i * 0.1) + clamp(m.cast * 1.3 - i * 0.08) * (0.5 + 0.5 * sin(run * 5 - i * 1.25)) ** 3;
    const q = lerp(lerp(rest, 1.05, clamp(m.up) * (1 - 0.08 * i)), -0.58, clamp(land));
    down = max(down, land);
    const c0 = J(f, 1.36, 0);
    const d: P3 = [0, sin(q), cos(q)];
    const e = add(c0, d, 0.56);
    g.tube([add(c0, d, -0.14), c0, add(c0, d, 0.5)], [0.03, 0.026, 0.018], { c: C.dust, mat: MAT.metal, seg: 6 });
    g.ball(add(c0, d, -0.17), 0.05, { c: iron, mat: MAT.metal, seg: 6 });
    const n: P3 = [0, cos(q), -sin(q)];
    const hot = clamp(cocked);
    g.tube([add(e, n, 0.085), add(e, n, 0.075), add(e, n, -0.075), add(e, n, -0.1)], [0.05, 0.068, 0.068, 0.054], { c: (_u, v) => mixc(v > 0.62 ? C.bone : C.dust, mul(C.ember, 1.4), hot * (0.45 + 0.55 * v)), mat: MAT.metal, seg: 9, glow: 0.95 * hot, g: 0.8 });
  }

  // A piece of the Ever-Bell, cracked, in a cradle. It was never meant to be hit from above.
  const ring = keep(6, max(clamp(m.hit), m.cast), 14, 0.5);
  const shake = (q: number): number => 1 + 0.012 * ring * sin(q * 4 + t * 44);
  const EB = [[0, 0.98, 0.6], [0.05, 0.965, 0.59], [0.16, 0.86, 0.52], [0.32, 0.75, 0.45], [0.5, 0.68, 0.41], [0.66, 0.65, 0.39]];
  const bell = (u: number, v: number, k: number): P3 => {
    const q = u * TAU;
    // The top of it is a broken edge.
    const y = lerp(0, 0.6 + 0.045 * sin(q * 5) + 0.035 * sin(q * 11 + 1), 1 - v);
    const [rf, rs] = prof(EB, y);
    return [cos(q) * rf * k * shake(q), 0.2 + y, sin(q) * rs * k * shake(q) + 0.12];
  };
  sheet(g, (u, v) => bell(u, v, 1), 44, 7, { c: (u, v) => {
    const s = max(sheen(u, 0.33), 0.7 * sheen(u, 0.12));
    const band = v > 0.93 || abs(v - 0.62) < 0.05 ? 0.45 : 0;
    const crack = exp(-(((u - 0.27 - 0.012 * sin(v * 14)) / 0.008) ** 2)) * ramp(0.75, 0.55, v);
    return mixc(mixc(mixc(mixc(mul(C.brass, 0.8), C.gold, 0.25), mul(C.plum, 0.9), ramp(0.12, -0.05, abs(frac(u + 0.05) - 0.5) * 0.3)), C.gold, clamp(s * 0.8 + band)), C.black, crack);
  }, mat: MAT.metal, rim: 1.7, glow: 0.04 + 0.3 * ring });
  sheet(g, (u, v) => bell(1 - u, v, 0.93), 24, 2, { c: mul(C.brass, 0.16), mat: MAT.metal, rim: 0.4 });
  g.tube([[0, 0.17, 0.12], [0, 0.1, 0.12]], [[0.92, 0.55], [1.0, 0.62]], { c: C.slate, mat: MAT.wood, seg: 24 });
  for (const s of [-1, 1]) g.box([s * 0.62, 0.06, 0.12], [0.1, 0.06, 0.62], { c: mixc(C.slate, C.brass, 0.3), mat: MAT.wood });
  rings(g, [0, 0.62, 0.12], 0.8, 1.75, t * 1.05, ring, mixc(C.gold, C.ember, 0.4), 3, 0.62);
  g.light([-0.1, 1.45, 0.9], 1.3 + 0.7 * ring, mul(mixc(C.gold, C.ember, heat), 0.7 + 0.35 * tones * 0.4 + 1.6 * ring + 0.5 * m.up));
  g.light(add(G0, [0, -0.05, 0.6]), 0.9, mul(mixc(C.bone, C.ember, heat), 0.5 + 0.7 * heat));
  // Steam, wherever a joint lets it.
  for (let i = 0; i < 4; i++) smoke(g, [[-1.0, -0.38, 0.36, 1.0][i], 2.26, -0.12], t + run * 0.3, 0.34 + 0.05 * tones + 0.25 * m.build, 0.035 + 0.006 * tones + 0.025 * m.build, mul(C.bone, 0.4), mul(C.dust, 0.3), i * 1.7 + 1, a.wind);
};

// ---------------------------------------------------------------- the Sentry Choir

const SMALLBELL: Array<[number, number]> = [[0.80, 0.03], [0.79, 0.09], [0.76, 0.16], [0.70, 0.215], [0.60, 0.245], [0.48, 0.262], [0.36, 0.284], [0.25, 0.315], [0.15, 0.36], [0.07, 0.408], [0.025, 0.438], [0, 0.44]];
/** One bell of three: a ringer worn down to what he rang, his rope still on him, coming in after the last one. */
export const choirbell: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const part = st(a, 'part');
  g.turn(0.72);
  const swing = keep(4, a.pose === 'windup' ? -0.42 : a.pose === 'strike' ? 0.5 : 0, a.pose === 'strike' ? 16 : 7.5, a.pose === 'strike' ? 0.32 : 0.26) + 0.10 * sin(t * 2 + part * 2.1) + 0.16 * m.cast * sin(t * 5.2 + part);
  const hop = 0.03 * sin(t * 1.3 + part * 1.7) + 0.05 * m.up;
  const piv: P3 = [0.03 * sin(t * 0.9 + part), 1.32 + hop, 0];
  const cq = cos(swing);
  const sq = sin(swing);
  const LIP = 0.36;
  const side = 0.05 * sin(t * 1.4 + part * 2.4);
  /** On the bell, height above its lip. The rope is what it swings from. */
  const B = (y: number, f = 0, s = 0): P3 => {
    const dy = y - (1.32 - LIP);
    return [piv[0] + f * cq - dy * sq, piv[1] + dy * cq + f * sq, s - dy * side];
  };
  const tone = [0.0, 0.5, 1.0][part % 3];
  const bronze = mixc(mul(C.brass, 0.8), mixc(mul(C.brass, 0.6), C.plum, 0.3), tone);
  const buzz = (q: number): number => 1 + 0.014 * max(m.cast, clamp(m.hit)) * sin(q * 30 + t * 47);
  g.tube(SMALLBELL.map((q) => B(q[0])), SMALLBELL.map((q) => q[1] * (q[0] < 0.2 ? buzz(q[0]) : 1)), { c: (u, v) => {
    if (v > 0.95) return C.gold;
    const run = sin(u * 47 + part) * 0.5 + sin(u * 29 + 2 + part * 3) * 0.5;
    const crack = part % 3 === 1 ? exp(-(((u - 0.38 - 0.015 * sin(v * 15)) / 0.012) ** 2)) * ramp(0.45, 0.7, v) : 0;
    return mixc(mixc(mixc(mixc(bronze, mul(C.plum, 0.7), ramp(0.55, 0.95, u) * 0.6), mul(C.teal, 0.5), run > 0.3 && v > 0.35 ? 0.55 : 0.06), C.gold, sheen(u, 0.17) * 0.8), C.black, crack);
  }, mat: MAT.metal, seg: 32, rim: 1.6, g: 0.9 });
  for (const [y, w] of [[0.66, 0.011], [0.62, 0.008], [0.17, 0.011], [0.018, 0.016]]) {
    const R = bellAt(SMALLBELL, y);
    g.tube([B(y + w), B(y), B(y - w)], [R + 0.002, R + w, R + 0.004], { c: (u) => mixc(mul(C.brass, 0.6), C.gold, 0.2 + 0.8 * sheen(u, 0.17)), mat: MAT.metal, seg: 24, g: 0.75 }, false);
  }
  g.tube([B(0.05), B(0.02), B(0)], [0.31, 0.37, 0.408], { c: C.black, mat: MAT.cloth, seg: 16, rim: 0 });
  // The loop it hangs by, and the rope: up out of sight, and one end of it still down where hands were.
  const lp: P3[] = [];
  for (let i = 0; i <= 8; i++) lp.push(B(0.79 + sin((i / 8) * Math.PI) * 0.13, 0, cos((i / 8) * Math.PI) * 0.065));
  g.rod(lp, 0.018, { c: C.brass, mat: MAT.metal });
  const knot = B(0.915);
  const up: P3[] = [];
  for (let i = 0; i <= 12; i++) {
    const v = i / 12;
    up.push(add(mix3(knot, [0, 4.2, 0], v), [0.05 * sin(t * 1.7 + part - v * 6) * bloom(v), 0, 0.04 * cos(t * 1.3 - v * 5) * bloom(v)]));
  }
  g.tube(up, [0.023, 0.02], { c: (_u, v) => mixc(C.dust, C.bone, 0.25 + 0.25 * sin(v * 150)), mat: MAT.hair, seg: 6, g: 0.8 }, false);
  g.ball(knot, [0.05, 0.045, 0.05], { c: mixc(C.dust, C.bone, 0.3), mat: MAT.hair, seg: 7 });
  const tail: P3[] = [];
  const lag = keep(5, swing, 4.5, 0.4);
  const r0 = bellAt(SMALLBELL, 0.3) + 0.05;
  for (let i = 0; i <= 10; i++) {
    const v = i / 10;
    const o = v < 0.3 ? mix3(knot, B(0.62, -0.12, 0.27), v / 0.3) : mix3(B(0.62, -0.12, 0.27), [-0.2 + (swing - lag) * 0.4 + sin(lag) * 0.3, 0.12, r0 + 0.12], (v - 0.3) / 0.7);
    tail.push(add(o, [0.03 * sin(t * 1.9 - v * 5 + part) * v, 0, 0.02 * sin(t * 1.4 - v * 4) * v]));
  }
  g.tube(tail, [0.02, 0.02, 0.02, 0.02, 0.022, 0.05, 0.054, 0.05, 0.022, 0.02, 0.026], { c: (_u, v) => (v > 0.45 && v < 0.75 ? (frac(v * 24) > 0.5 ? mul(C.ember, 0.8) : C.bone) : mixc(C.dust, C.bone, 0.3)), mat: MAT.cloth, seg: 7, g: 0.8 });
  for (let i = 0; i < 4; i++) {
    const e = tail[10];
    g.strip([e, add(e, [0.025 * (i - 1.5) + 0.01 * sin(t * 2 + i), -0.09, 0.01 * i])], [0.014, 0.003], [1, 0, 0.4], { c: C.bone, mat: MAT.hair });
  }
  // What he wore, still caught inside; and the clapper going among it, late.
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * TAU;
    const o = B(0.06, cos(q) * 0.24, sin(q) * 0.24);
    const L = 0.16 + 0.12 * rnd(i, part + 1);
    const f = (swing - lag) * 0.5 * (i % 2 ? 1 : 0.7) + 0.03 * sin(t * 2.2 + i * 1.4);
    g.strip([o, add(o, [f * 0.4, -L * 0.5, 0]), add(o, [f, -L, 0.02 * sin(t + i)])], [0.12, 0.1, 0.02], [-sin(q), 0, cos(q)], { c: (_u, v) => mixc(mixc(C.slate, C.dust, 0.4), C.plum, v * 0.6), mat: MAT.cloth });
  }
  g.ball(B(-0.05, sin(lag - swing) * -0.5 - 0.1 * m.hit, 0.03), [0.058, 0.07, 0.058], { c: mul(C.brass, 0.7), mat: MAT.metal, seg: 8 });
  // He is still looking out of it.
  const arc = (half: number, y0: number, y1: number, off: number) => (u: number, v: number): P3 => {
    const q = (u - 0.5) * 2 * half;
    const y = lerp(y0, y1, v);
    const R = bellAt(SMALLBELL, y) + off;
    return B(y, cos(q) * R, sin(q) * R);
  };
  const awake = clamp(m.up + m.hit + m.cast);
  const eye = g.hurt > 0.3 ? C.bone : mixc(C.ember, C.gold, awake);
  sheet(g, arc(0.92, 0.445, 0.315, 0.004), 12, 1, { c: C.black, mat: MAT.cloth, rim: 0 });
  sheet(g, arc(0.78, 0.405, 0.355, 0.011), 14, 1, { c: (u) => mul(eye, 1.8 * smooth(clamp(min(u, 1 - u) * 8))), mat: MAT.wax, glow: (1.6 + 0.6 * awake) * (0.92 + 0.08 * sin(t * 6 + part * 2)), rim: 0, g: 0.7 });
  for (const y of [0.458, 0.302]) {
    const l: P3[] = [];
    for (let i = 0; i <= 8; i++) l.push(arc(1.0, y, y, 0.005)(i / 8, 0));
    g.rod(l, 0.012, { c: C.brass, mat: MAT.metal, g: 0.7 });
  }
  g.light(B(0.36, 0.52, 0.05), 1.0 + 0.6 * awake, mul(eye, 1.0 + 0.9 * awake));
  rings(g, B(0.0), 0.46, 1.0, t * 1.1 + part / 3, max(m.cast, clamp(m.hit)), C.gold, 2);
};

// ---------------------------------------------------------------- the Overfed Kiln

/** A fire fed so many names it grew a shape. It walks on its chimneys, and its door has learned to shout. */
export const overfedkiln: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const cr = keep(4, st(a, 'crumble'), 1.8);
  g.turn(0.42);
  const pace = wind(5, 1.1 + 0.45 * cr, a);
  const br = sin(pace);
  const K = 1 - 0.085 * cr;
  const rear = 0.26 * m.up - 0.22 * m.hit + 0.10 * m.cast + 0.015 * sin(pace * 0.5);
  const push = -0.12 * m.up + 0.24 * m.hit;
  const heat = clamp(0.35 + 0.12 * cr + 0.1 * br + 0.5 * m.build + 0.25 * m.up);
  const O: P3 = [-0.42 + push, 0.72 - 0.05 * m.hit, 0];
  // Everything above the legs tips back on its haunches together, and comes down together.
  const T = (f: number, y: number, s = 0): P3 => tipped(O, rear)(f + 0.42, y - 0.72, s);
  const soot = mixc(C.slate, C.dust, 0.35);
  const brick = (u: number, v: number): RGB => {
    const c = mixc(soot, C.panel, 0.25 + 0.25 * sin(u * 43 + v * 31));
    return mixc(mixc(c, mixc(C.rose, C.brass, 0.5), 0.10 + 0.10 * sin(v * 61 + u * 13)), mul(C.ember, 0.8), 0.22 * max(0, sin(u * 19 + v * 27 + pace * 0.6)) ** 6 * (1 + heat));
  };
  // The dome of it, laid course on course. A third of it goes each time, from behind.
  const BODY = [[0, -1.12, 0.10, 0.12], [0.06, -1.07, 0.33, 0.36], [0.18, -0.88, 0.52, 0.55], [0.36, -0.55, 0.64, 0.64], [0.55, -0.15, 0.68, 0.66], [0.72, 0.25, 0.62, 0.60], [0.86, 0.55, 0.52, 0.52], [1, 0.74, 0.40, 0.42]];
  const shell = (q: number, v: number, off = 0): P3 => {
    const [f, ry, rs] = prof(BODY, v);
    const gone = 1 - 0.16 * cr * ramp(0.55, 0.0, v) * (1 + 0.25 * sin(q * 5 + 1));
    const w = (1 + 0.022 * br) * K * gone;
    // Broad under, and stepped: you can see it was built.
    const step = 1 + 0.014 * sin(v * 88);
    return T(f * K, 1.26 + 0.05 * br * 0.5 + cos(q) * (ry * w * step + off) * (cos(q) < 0 ? 0.82 : 1), sin(q) * (rs * w * step + off));
  };
  sheet(g, (u, v) => shell(u * TAU, v), 30, 26, { c: brick, mat: MAT.stone, rim: 1.3 });
  // Where it is splitting. The names are in there.
  for (let i = 0; i < 13; i++) {
    const q0 = [0.7, 1.5, 0.2, 1.1, -0.5, 1.9, 0.9, -0.2, 1.35, 0.45, 1.7, 1.0, 0.1][i];
    const v0 = [0.3, 0.42, 0.52, 0.62, 0.45, 0.68, 0.12, 0.7, 0.2, 0.82, 0.55, 0.45, 0.25][i];
    const more = i < 7 ? 1 : clamp(cr - (i - 7) * 0.25);
    if (more < 0.03) continue;
    const p: P3[] = [];
    for (let j = 0; j <= 6; j++) {
      const w = j / 6 - 0.5;
      p.push(shell(q0 + 0.55 * w * (i % 2 ? 1 : -1) * more + 0.07 * sin(j * 2.7 + i), v0 + 0.13 * w * more + 0.015 * sin(j * 3.9 + i), 0.002));
    }
    const wd = (0.012 + 0.008 * cr + 0.01 * heat) * more;
    g.tube(p, [0.002, wd * 0.8, wd * 1.2, wd, wd * 1.3, wd * 0.7, 0.002], { c: mul(mixc(C.ember, C.gold, clamp(0.25 + 0.45 * heat + 0.15 * sin(t * 3 + i * 2))), 1.5), mat: MAT.wax, glow: (0.55 + 0.9 * heat) * (0.85 + 0.15 * sin(t * 2.7 + i * 1.3)), seg: 5, rim: 0 }, false);
  }
  // A stack still on its shoulders, drawing.
  const s0 = T(-0.42 * K, 1.26 + 0.56 * K * (1 - 0.1 * cr), -0.05);
  const s1 = T(-0.60 * K, 2.32 - 0.12 * cr, -0.05);
  g.tube([s0, mix3(s0, s1, 0.35), mix3(s0, s1, 0.8), mix3(s0, s1, 0.86), mix3(s0, s1, 0.98), s1], [0.24 * K, 0.185 * K, 0.155 * K, 0.19 * K, 0.19 * K, 0.165 * K], { c: (u, v) => (v > 0.9 ? mul(C.ember, 0.9) : brick(u, v + 0.3)), mat: MAT.stone, seg: 14, rim: 1.3 }, false);
  g.ball(add(s1, [0, -0.03, 0]), [0.14 * K, 0.03, 0.14 * K], { c: mul(mixc(C.ember, C.gold, 0.4), 1.8), mat: MAT.wax, glow: 1.0 + 0.8 * heat, seg: 7, rim: 0 });
  for (let i = 0; i < 4; i++) smoke(g, add(s1, [0, -0.05, 0]), t * 1.1, 0.75 + 0.15 * (i % 2) + 0.2 * m.build, 0.075, mul(mixc(C.dust, C.ember, 0.3), 0.75), mul(C.slate, 0.7), i * 1.6, a.wind + 0.35);

  // Legs like kiln stacks. The front ones leave the ground before it stamps.
  for (let i = 0; i < 4; i++) {
    const front = i > 1;
    const s = i % 2 ? -1 : 1;
    const shift = 0.03 * max(0, sin(pace * 0.5 + i * 1.57)) ** 6 * (1 - m.up);
    const f0 = front ? 0.36 : -0.80;
    const hip = T(f0 * K, 0.98, s * 0.4 * K);
    const lift = front ? max(0, 0.42 * m.up - 0.02 * m.hit) + 0.10 * m.cast * (s > 0 ? 1 : 0) + shift : shift;
    const foot: P3 = [f0 * K + (front ? 0.10 + 0.20 * m.up + 0.26 * m.hit : -0.04) + push * 0.3, lift, s * 0.47 * K];
    const top = add(foot, [0, 0.2, 0]);
    g.tube([hip, mix3(hip, top, 0.5), top, add(foot, [0, 0.17, 0]), add(foot, [0, 0.05, 0]), add(foot, [0, 0.0, 0])], [0.205 * K, 0.165 * K, 0.15 * K, 0.19 * K, 0.215 * K, 0.21 * K], { c: (u, v) => (abs(v - 0.62) < 0.05 ? mul(C.brass, 0.6) : brick(u + i * 0.2, v * 0.8)), mat: MAT.stone, seg: 13, rim: 1.2 });
    for (let k = 0; k < 3; k++) g.ball(add(foot, [0.17 * K, 0.05, (k - 1) * 0.11 * K]), [0.055, 0.05, 0.05], { c: mixc(soot, C.panel, 0.4), mat: MAT.stone, seg: 5 });
  }
  // Dust off the ground when it lands.
  if (m.hit > 0.04) for (let i = 0; i < 12; i++) {
    const q = (i / 12) * TAU;
    const z = 0.09 * bloom(clamp(m.hit * 0.8));
    g.ball([0.7 + cos(q) * (0.2 + 0.45 * m.hit), 0.05 + 0.06 * rnd(i, 2), sin(q) * (0.3 + 0.5 * m.hit)], [z * 1.3, z * 0.7, z], { c: mul(C.dust, 0.35), mat: MAT.hair, seg: 4 });
  }

  // The head: an arch of brick with the fire behind it, iron cheeks, and a door hung at the bottom like a jaw.
  const HN: P3 = T(0.86 * K, 1.36 + 0.10 * m.cast, 0);
  const hq = rear * 0.7 - 0.14 * m.hit + 0.05 * br + 0.10 * m.cast + 0.03;
  const M = tipped(HN, hq);
  const HK = 1.04 * (1 - 0.03 * cr);
  g.tube([M(-0.34, 0.0), M(-0.12, 0.02), M(0.10, 0.03), M(0.26, 0.03), M(0.30, 0.03), M(0.38, 0.03)], [[0.36 * HK, 0.38 * HK], [0.42 * HK, 0.41 * HK], [0.42 * HK, 0.40 * HK], [0.38 * HK, 0.37 * HK], [0.41 * HK, 0.40 * HK], [0.40 * HK, 0.39 * HK]], { c: (u, v) => (v > 0.75 ? mixc(mul(C.brass, 0.5), C.slate, 0.4) : brick(u * 1.2, v * 0.7 + 0.1)), mat: MAT.stone, seg: 22, rim: 1.4 }, false);
  const maw = clamp(0.24 + 0.05 * sin(pace * 1.7) + 0.72 * m.up + 0.8 * m.cast + 0.2 * m.hit);
  const FY = 0.02;
  // The mouth: round-headed, black at the edge, white hot at the back.
  const arch = (q: number, k: number, f: number): P3 => {
    const x = sin(q) * 0.285 * k;
    const y = cos(q) > 0 ? cos(q) * 0.285 * k + 0.02 : cos(q) * 0.24 * k;
    return M(f, FY + y * HK, x * HK);
  };
  sheet(g, (u, v) => arch(-u * TAU, v * 1.3, 0.37), 22, 2, { c: mul(C.black, 1), mat: MAT.stone, rim: 0 });
  const roar = 0.85 + 0.15 * sin(t * 8.3) * sin(t * 5.1);
  sheet(g, (u, v) => {
    const k = v * (0.80 + 0.16 * maw);
    const lick = 1 + 0.10 * sin(u * TAU * 5 + t * 6) * v + 0.07 * sin(u * TAU * 3 - t * 4.3) * v;
    return arch(-u * TAU, k * lick, 0.385);
  }, 24, 4, { c: (u, v) => mul(mixc(mixc(C.paper, C.gold, 0.6), C.ember, clamp(v * 1.25 - 0.25 * maw + 0.12 * sin(u * 40 + t * 7))), 1.25), mat: MAT.wax, glow: (0.45 + 0.75 * maw) * roar, rim: 0 });
  hoop(g, (q) => arch(q, 1.12, 0.395), 24, 0.032, { c: mul(C.brass, 0.75), mat: MAT.metal });
  // Grate bars for teeth.
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.095;
    const y1 = Math.sqrt(max(0, 0.29 ** 2 - x * x));
    g.tube([M(0.41, FY + (y1 + 0.03) * HK, x), M(0.43, FY + (y1 * 0.35 - 0.02 + 0.01 * (i % 2)) * HK, x * 1.02)], [0.02, 0.008], { c: mixc(C.slate, C.ember, 0.35 + 0.3 * maw), mat: MAT.metal, seg: 5, glow: 0.12 + 0.2 * maw });
  }
  // The door: iron, strapped, falling open.
  const dq = 1.5 - 1.95 * maw - 0.08 * m.hit * sin(t * 30);
  const hinge = M(0.41, FY - 0.24 * HK);
  const Dr = (x: number, y: number, off: number): P3 => {
    const q = hq + dq;
    return [hinge[0] + cos(q) * y - sin(q) * off, hinge[1] + sin(q) * y + cos(q) * off, x];
  };
  const DH = 0.34 * HK;
  const doorAt = (u: number, v: number, off: number): P3 => {
    const x = (0.5 - u) * 2;
    const y = (1 - v) * DH * Math.sqrt(1 - 0.55 * x * x);
    return Dr(x * 0.27 * HK, y, off);
  };
  // Its two faces: what it shows us shut, and what the fire has been at.
  sheet(g, (u, v) => doorAt(u, v, -0.022), 8, 4, { c: (u, v) => mixc(mixc(C.slate, C.dust, 0.3), mul(C.brass, 0.7), abs(v - 0.3) < 0.13 || abs(v - 0.8) < 0.1 || u < 0.08 || u > 0.92 ? 0.8 : 0), mat: MAT.metal, rim: 1.4 });
  sheet(g, (u, v) => doorAt(1 - u, v, 0.022), 8, 3, { c: mixc(mul(C.ember, 0.8), C.slate, 0.35), mat: MAT.metal, glow: 0.25 + 0.3 * maw, rim: 0 });
  const lip: P3[] = [];
  for (let i = 0; i <= 12; i++) lip.push(doorAt(i / 12, 0, 0));
  g.tube(lip, [0.026], { c: mul(C.brass, 0.8), mat: MAT.metal, seg: 5 });
  g.rod([M(0.41, FY - 0.24 * HK, -0.29), M(0.41, FY - 0.24 * HK, 0.29)], 0.03, { c: C.slate, mat: MAT.metal });
  // Two draught-holes over it. They are looking at you.
  for (const s of [-1, 1]) {
    g.tube([M(0.27, 0.36 * HK, s * 0.16), M(0.35, 0.37 * HK, s * 0.165)], [0.062, 0.07], { c: mul(C.brass, 0.6), mat: MAT.metal, seg: 9 }, false);
    g.ball(M(0.35, 0.37 * HK, s * 0.165), [0.022, 0.036 + 0.01 * m.up, 0.045], { c: mul(C.gold, 1.8), mat: MAT.wax, glow: 1.2 + 0.7 * maw, seg: 6, rim: 0 });
    g.tube([M(0.26, 0.45 * HK, s * 0.06), M(0.37, 0.435 * HK, s * 0.16), M(0.30, 0.37 * HK, s * 0.27)], [0.032, 0.042, 0.028], { c: soot, mat: MAT.stone, seg: 6 });
  }
  const lick = max(m.build, 0.55 * clamp(m.up));
  if (lick > 0.04) {
    // Three tongues, but the mouth's own light is light enough: there are only so many to go round.
    const had = g.lights.length;
    for (let i = 0; i < 3; i++) g.flame(M(0.42, -0.12 + 0.05 * i, (i - 1) * 0.13), 0.42 * lick, t, i * 2.1, 0.001, 0.9, C.gold, C.ember);
    g.lights.length = had;
  }
  g.light(M(0.9, 0.0, 0.15), 1.5 + 1.1 * maw, mul([1.0, 0.5, 0.2], (1.3 + 2.0 * maw) * roar));
  g.light(shell(1.2, 0.45, 0.7), 1.1, mul(C.ember, 0.5 + 0.8 * heat));
  // The last things it was told, coming off it as ash.
  for (let i = 0; i < 20; i++) {
    const life = frac(t * (0.28 + 0.12 * rnd(i, 3)) + rnd(i, 4));
    const q = 0.3 + 1.9 * rnd(i, 5);
    const o = shell(q, 0.08 + 0.85 * rnd(i, 6), 0.05 + 0.18 * life);
    const z = bloom(life) * (1 + 0.25 * cr);
    fleck(g, [o[0] + 0.07 * sin(t * 1.3 + i) - 0.25 * a.wind * life, max(0.02, o[1] - life * life * 1.1), o[2]], 0.035 * z, 0.052 * z, mixc(C.ember, C.dust, ramp(0.2, 0.6, life)), MAT.script, lerp(1.1, 0.35, ramp(0.2, 0.6, life)), t * 1.2 + i);
  }
  if (m.cast > 0.03) for (let i = 0; i < 18; i++) {
    const life = frac(t * 0.9 + rnd(i, 7));
    const z = bloom(life) * m.cast;
    fleck(g, M(0.45 + 1.0 * life, -0.02 + (rnd(i, 8) - 0.4) * 0.7 * life, (rnd(i, 9) - 0.5) * (0.3 + 0.8 * life)), 0.05 * z, 0.07 * z, mixc(C.gold, C.ember, ramp(0.3, 0.7, life)), MAT.script, 1.6, life * 5 + i);
  }
  // What has come off it lies where it fell.
  for (let i = 0; i < 9; i++) {
    const k = clamp(cr * 4.5 - i);
    if (k < 0.02) continue;
    const e = 1 - (1 - k) ** 2;
    const x = -1.05 - 0.4 * rnd(i, 10) + 0.3 * (i % 3);
    const z = 0.65 - 1.1 * rnd(i, 11);
    const y = lerp(0.9, 0.05, k * k);
    const r = rnd(i, 12) * 3 + (1 - e) * 4;
    g.box([lerp(-0.7, x, e), y, z * e], [0.1, 0.055, 0.065], { c: mixc(soot, mixC2, 0.25 * rnd(i, 13)), mat: MAT.stone }, [cos(r), 0.12 * sin(i), sin(r)]);
  }
};
const mixC2 = mixc(C.rose, C.brass, 0.5);

// ---------------------------------------------------------------- the Pruner

const PRUNER: Poses = {
  //        lean  drop  tw    ff   bf   where the shears turn    -     -    -    nod  aim
  idle:   [0.03, 0.0, 0.0,  0.0, 0.0, 0.46, 1.22, 0.10,  0, 0, 0,  0.04, -62],
  windup: [-0.12, 0.0, -0.3, 0.0, 0.0, 0.22, 1.78, 0.18,  0, 0, 0,  -0.03, 62],
  strike: [0.25, 0.05, 0.3, 0.0, 0.0, 0.82, 1.34, 0.10,  0, 0, 0,  0.07, -8],
  cast:   [-0.05, -0.04, 0.0, 0.0, 0.0, 0.42, 1.62, 0.10,  0, 0, 0,  -0.05, 84],
};
/** The Warden Vespera keeps for gardens: no censer; in its two hands, long shears ground out of orchard glass. */
export const pruner: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const r = posed(PRUNER, a.pose, a.from, a.k);
  const b = breath(a) * 1.3;
  g.turn(0.66 + r[P.twist] * 0.5);
  const q0 = r.slice();
  q0[P.lean] *= 0.62;
  const robe = mixc(mixc(C.dust, C.lilac, 0.55), C.plum, 0.12);
  const G = gown(g, a, q0, { top: 1.86 + b, hem: 0.1, sh: [0.16, 0.245], waist: [0.225, 0.28], foot: [0.36, 0.42], belt: 0.4, c: (u, v) => {
    if (v > 0.965) return C.bone;
    // Sap and soil to the knee, from walking the rows.
    return mixc(mixc(robe, C.slate, 0.25 + 0.25 * sin(u * 21) + 0.1 * v), mixc(C.teal, C.slate, 0.5), 0.55 * ramp(0.72, 1, v + 0.05 * sin(u * 37)));
  }, mat: MAT.script, fold: 0.14, folds: 11, rows: 12, seg: 34 });
  // Rows of veil, always falling, always replaced.
  const falling = wind(4, 0.022 + 0.05 * m.cast, a);
  for (let i = 0; i < 7; i++) {
    const v = frac(i / 7 + falling);
    const grow = smooth(clamp(v * 7)) * smooth(clamp((1 - v) * 7));
    const v0 = 0.08 + v * 0.8;
    const L = 0.16 * grow + 0.004;
    const rows = [0, 0.5, 1].map((k) => ({ q: G.at(min(1, v0 + L * k)), k }));
    const c = mixc(C.slate, robe, 0.6 + 0.18 * sin(i * 2.1));
    g.tube(rows.map((o) => o.q.c), rows.map((o) => [o.q.f * 1.03 + 0.008 + 0.022 * o.k * grow, o.q.s * 1.03 + 0.008 + 0.022 * o.k * grow] as [number, number]), { c: (u, k) => (k > 0.9 ? mixc(C.plum, C.lilac, 0.45) : mixc(c, C.plum, 0.14 + 0.12 * sin(u * 26 + i))), mat: MAT.script, fold: 0.14, folds: 11, seg: 32 }, false);
  }
  const n = chest(q0, 1.88);
  // Its apron: gardeners wear one. Glass dust and rose sap down the front of it, and cuttings in the pocket.
  sheet(g, (u, v) => {
    const q = G.at(lerp(0.3, 0.84, v));
    const e = (u - 0.5) * 2 * (0.82 - 0.1 * v);
    const k = 0.045 + 0.035 * v;
    return [q.c[0] + cos(e) * (q.f + k), q.c[1], q.c[2] + sin(e) * (q.s + k) * (1 + 0.02 * sin(u * 16 + t * 0.9))];
  }, 12, 7, { c: (u, v) => (v > 0.94 || u < 0.05 || u > 0.95 ? mul(C.teal, 0.9) : mixc(mixc(C.sage, C.slate, 0.35), C.rose, 0.4 * max(0, sin(u * 9 + 2) * sin(v * 13 + u * 5)) ** 2)), mat: MAT.cloth });
  for (let i = 0; i < 4; i++) {
    const q = G.at(0.5);
    const e = (i - 1.5) * 0.16;
    const p: P3 = [q.c[0] + cos(e) * (q.f + 0.075), q.c[1], q.c[2] + sin(e) * (q.s + 0.075)];
    const h = 0.12 + 0.07 * rnd(i, 1);
    g.tube([p, add(p, [0.015, h * 0.6, 0.01 * (i - 1.5)]), add(p, [0.04, h, 0.03 * (i - 1.5)])], [0.009, 0.007, 0.002], { c: C.frost, mat: MAT.glass, glow: 0.25, seg: 4, rim: 2 });
    fleck(g, add(p, [0.042, h + 0.02, 0.03 * (i - 1.5)]), 0.035, 0.06, i % 2 ? C.rose : C.frost, MAT.glass, 0.5, 0.4 * (i - 1.5));
  }
  // The cope, edged in gold.
  g.tube([[n[0], n[1] + 0.05, 0], [n[0], n[1] - 0.02, 0], [n[0] + 0.005, n[1] - 0.12, 0], [n[0] + 0.01, n[1] - 0.25, 0], [n[0] + 0.01, n[1] - 0.262, 0], [n[0] + 0.01, n[1] - 0.285, 0]], [[0.09, 0.1], [0.165, 0.225], [0.215, 0.295], [0.243, 0.323], [0.246, 0.326], [0.25, 0.33]], { c: (u, v) => (v > 0.75 ? C.gold : mixc(C.slate, robe, 0.5 + 0.2 * sin(u * 30))), mat: MAT.script, fold: 0.09, folds: 9, seg: 30 }, false);
  // No face: cloth drawn tight, a mouth, and two coals behind the veil.
  const h: P3 = [n[0] + 0.045 + r[P.nod], n[1] + 0.2 + b, 0];
  g.rod([[n[0], n[1], 0], h], 0.06, { c: C.slate, mat: MAT.cloth });
  g.ball(h, [0.122, 0.178, 0.118], { c: mixc(C.slate, C.dust, 0.4), mat: MAT.cloth, seg: 13 });
  const gape = lerp(0.6, 1, max(clamp(m.cast), clamp(m.hit) * 0.7)) + 0.07 * sin(t * 2.3);
  const mo: P3 = [h[0] + 0.103, h[1] - 0.088, 0];
  g.ball(mo, [0.024, 0.054 * gape, 0.04], { c: C.black, mat: MAT.skin, seg: 8, rim: 0 });
  hoop(g, (q) => [mo[0] + 0.014 - 0.014 * sin(q) ** 2, mo[1] + cos(q) * 0.057 * gape, sin(q) * 0.043], 12, 0.012, { c: mixc(C.plum, C.rose, 0.55), mat: MAT.skin, g: 0.6 });
  sheet(g, (u, v) => {
    const q = (u - 0.5) * TAU;
    const f = 1 - smooth(clamp((abs(q) - 0.55) / 0.75));
    const out = 0.012 + 0.05 * v * (1 - f) + 0.012 * v * sin(q * 9 + t * 1.3);
    return [h[0] - 0.008 + cos(q) * (0.132 + out) - 0.12 * m.hit * v * (1 - f), h[1] + 0.125 - lerp(0.44, 0.165, f) * v, sin(q) * (0.132 + out)];
  }, 28, 5, { c: (u, v) => (v > 0.88 ? C.lilac : mixc(C.slate, robe, 0.6 + 0.3 * sin(u * 60))), mat: MAT.script, g: 0.85 });
  const eye = g.hurt > 0.3 ? C.bone : mixc(C.ember, C.rose, 0.25);
  for (const s of [-1, 1]) g.ball([h[0] + 0.14, h[1] + 0.03, s * 0.048], [0.012, 0.014, 0.021], { c: mul(eye, 2), mat: MAT.wax, glow: 1.9 * (0.9 + 0.1 * sin(t * 5 + s)), seg: 6, rim: 0 });
  // The mitre: two round-headed lobes, dark, banded and edged in gold; and tails of it down the back.
  const my = h[1] + 0.115;
  for (const s of [1, -1]) {
    const lobe = (k: number) => (u: number, v: number): P3 => {
      const q = (u - 0.5) * 3;
      const y = (0.1 + 0.2 * max(0, cos(q)) ** 0.4) * (1 - v);
      const R = (0.142 + 0.035 * sin(clamp(y / 0.2) * 1.57) - max(0, y - 0.2) * 0.25) * k;
      return [h[0] - 0.008 + s * cos(q) * R * 0.92, my + y, s * sin(q) * R];
    };
    sheet(g, lobe(1), 14, 6, { c: (u, v) => (v < 0.09 || abs(u - 0.5) < 0.05 ? C.gold : mixc(C.slate, C.lilac, 0.22 + 0.10 * sin(u * 40))), mat: MAT.script, g: 0.85 });
    sheet(g, lobe(0.93), 8, 3, { c: mul(C.slate, 0.15), mat: MAT.cloth, rim: 0 });
    g.strip([[h[0] - 0.15, my, s * 0.05], [h[0] - 0.2, my - 0.2, s * 0.07], [n[0] - 0.25, n[1] - 0.12, s * 0.08], [n[0] - 0.28 - a.wind * 0.08 + 0.012 * sin(t * 1.5 + s), n[1] - 0.42, s * 0.09]], 0.06, [0.2, 0, 1], { c: (_u, v) => (v > 0.9 ? C.gold : C.slate), mat: MAT.script });
  }
  g.tube([[h[0] - 0.008, my + 0.026, 0], [h[0] - 0.008, my, 0], [h[0] - 0.008, my - 0.026, 0]], [[0.143, 0.152], [0.152, 0.162], [0.144, 0.154]], { c: (u) => (sin(u * 63) > 0.8 ? C.frost : C.gold), mat: MAT.metal, seg: 24, g: 0.7 }, false);

  // The shears. At rest they hang shut, and it works them a little, the way a gardener does.
  const snip = keep(5, a.pose === 'windup' ? 0.60 : a.pose === 'strike' ? 0.03 : a.pose === 'cast' ? 0.3 : 0.09, a.pose === 'strike' ? 32 : 9, 0.62);
  const open = max(0.02, snip + (1 - clamp(m.up + m.hit + m.cast)) * 0.07 * max(0, sin(t * 1.15 + a.seed)) ** 4 + 0.02 * sin(t * 1.4));
  const aim = ((r[P.wt] + 2.5 * sin(t * 0.8) * (1 - clamp(m.hit))) * Math.PI) / 180;
  const piv: P3 = [r[P.nf] + n[0] * 0.8, r[P.ny] + b, r[P.ns]];
  // They are wide on the page whichever way they point: the hands part across her body as much as up and down it.
  const wide = 0.62;
  const ax = (q: number, L: number): P3 => {
    const c = cos(q) * L;
    const s = sin(q) * L;
    return [cos(aim) * c - sin(aim) * s, sin(aim) * c + cos(aim) * s, -s * wide * abs(cos(aim)) * 0.4];
  };
  for (const s of [1, -1]) {
    const q = s * open * 0.6;
    const hand = add(piv, ax(Math.PI + q * 0.95 + s * 0.13, 0.40));
    // Handles of plain wood, bound in gold where they meet the glass.
    g.rod([add(piv, ax(Math.PI + q * 0.95 + s * 0.13, 0.52)), hand, add(piv, ax(Math.PI + q * 0.9 + s * 0.05, 0.12)), piv], 0.0165, { c: mixc(C.brass, C.dust, 0.35), mat: MAT.wood });
    const e = -q;
    const bl: P3[] = [];
    for (let j = 0; j <= 8; j++) bl.push(add(piv, add(ax(e, -0.02 + 0.92 * (j / 8)), ax(e + s * 1.57, -0.03 + 0.024 * (j / 8)))));
    const nrm = ax(e + s * 1.57, 1);
    g.strip(bl, [0.05, 0.085, 0.09, 0.086, 0.078, 0.066, 0.05, 0.03, 0.002], nrm, { c: (_u, v) => mixc(mixc(C.lilac, C.frost, 0.4 + 0.5 * v), C.rose, 0.18 * sin(v * 9) ** 2), mat: MAT.glass, glow: 0.42 + 0.35 * m.up + 0.3 * m.build, g: 0.7 });
    g.rod(bl.map((p, j) => add(p, nrm, 0.04 * (1 - j / 8) * (j ? 1 : 0.5))), 0.0055, { c: mul(C.paper, 1.15), mat: MAT.glass, glow: 0.95, seg: 4 });
    g.rod(bl.slice(1, 8).map((p) => add(p, nrm, -0.012)), 0.007, { c: C.frost, mat: MAT.glass, glow: 0.35, seg: 4 });
    // Hands in sleeves you could lose a child in.
    const sh: P3 = [n[0] + 0.02, n[1] - 0.15, s * 0.235];
    const el = joint(sh, hand, 0.4, 0.38, [-0.25, -1, s * 0.6]);
    const wr = mix3(el, hand, 0.9);
    g.tube([sh, mix3(sh, el, 0.55), el, mix3(el, wr, 0.6), wr], [0.095, 0.095, 0.098, 0.105, 0.115], { c: (u, v) => (v > 0.93 ? C.bone : mixc(robe, C.slate, 0.25 + 0.15 * sin(u * 20))), mat: MAT.script, fold: 0.12, folds: 5, seg: 14 }, false);
    sheet(g, (u, v) => {
      const p = mix3(el, wr, 0.15 + 0.9 * u);
      return [p[0] - 0.05 * m.hit * v, p[1] - 0.07 - (0.05 + 0.24 * u * u) * v, p[2] + s * 0.012 * sin(u * 7 + v * 3 + t)];
    }, 5, 3, { c: (_u, v) => (v > 0.9 ? C.bone : mixc(robe, C.slate, 0.35)), mat: MAT.script });
    g.rod([mix3(el, hand, 0.8), hand], 0.03, { c: C.bone, mat: MAT.skin });
    g.ball(hand, [0.044, 0.042, 0.036], { c: C.bone, mat: MAT.skin, seg: 7, g: 0.8 });
    for (let i = 0; i < 4; i++) {
      const p = add(hand, ax(Math.PI + q, (i - 1.5) * 0.02));
      g.rod([add(p, [0, 0.02, s * 0.03]), add(p, [0.028, 0.004, s * 0.012]), add(p, [0.012, -0.018, -s * 0.016])], 0.0095, { c: C.bone, mat: MAT.skin, seg: 4 });
    }
  }
  g.ball(add(piv, [0, 0, 0.012]), 0.034, { c: C.gold, mat: MAT.metal, seg: 7, glow: 0.2 });
  g.light(add(piv, add(ax(0, 0.45), [0.05, 0, 0.2])), 1.2 + 0.7 * m.up, mul(mixc(C.frost, C.lilac, 0.3), 0.9 + 1.0 * m.up + 1.2 * m.build));
  // Clippings.
  const many = 6;
  for (let i = 0; i < many + 10; i++) {
    const k = i < many ? 0.6 : max(clamp(m.hit), m.cast);
    if (k < 0.03) continue;
    const life = frac(t * (0.3 + 0.2 * rnd(i, 3)) + rnd(i, 4));
    const z = bloom(life) * k;
    const o = add(piv, ax((rnd(i, 5) - 0.5) * 0.5, 0.35 + 0.45 * rnd(i, 6)));
    fleck(g, [o[0] + 0.12 * sin(t + i * 2) * life - 0.3 * a.wind * life, max(0.02, o[1] - 0.9 * life * life), o[2] + 0.1 * cos(t * 0.8 + i)], 0.038 * z, 0.06 * z, [C.frost, C.rose, C.lilac][i % 3], MAT.glass, 0.8, t * 1.4 + i * 2);
  }
};

// ---------------------------------------------------------------- the Kept

const LETHE: Poses = {
  //        lean  drop  tw    ff    bf    near hand            far hand             nod
  idle:   [0.10, 0.04, 0.0,  0.07, -0.09, 0.24, 0.60, 0.30,  0.18, 0.58, -0.30,  0.03],
  windup: [0.25, 0.02, -0.12, 0.10, -0.12, 0.30, 0.86, 0.34,  0.26, 0.88, -0.32,  0.08],
  strike: [0.62, 0.20, 0.10, 0.36, -0.14, 0.92, 0.66, 0.26,  0.90, 0.62, -0.22,  0.10],
  cast:   [0.02, 0.05, 0.0,  0.07, -0.09, 0.44, 0.98, 0.36,  0.40, 0.98, -0.36,  0.05],
};
/** One of Lethe's soft people, gone hard under names that were never theirs. You can still see the light in the cracks. */
export const kept: Body = (g, a) => {
  const m = moves(a);
  const t = a.t;
  const r = posed(LETHE, a.pose, a.from, a.k);
  // It leans, and it keeps leaning.
  const creep = keep(4, a.pose === 'windup' ? 0.10 : 0, 2.4);
  r[P.lean] += creep + 0.018 * sin(t * 0.55 + a.seed);
  const b = breath(a) * 1.5;
  g.turn(0.64 + r[P.twist] * 0.5);
  const hard = mixc(mixc(C.slate, C.dust, 0.45), C.panel, 0.25);
  const soft = mixc(C.frost, C.paper, 0.45);
  const seep = 0.55 + 0.2 * sin(t * 0.9 + a.seed) + 0.6 * m.build;
  for (const [f, s] of [[r[P.ff], 1], [r[P.bf], -1]]) {
    g.tube([[f - 0.02, 0.42, s * 0.12], [f, 0.16, s * 0.13], [f + 0.02, 0.03, s * 0.13]], [0.10, 0.092, 0.105], { c: hard, mat: MAT.stone, seg: 10, fold: 0.06, folds: 4 });
    g.ball([f + 0.09, 0.045, s * 0.13], [0.15, 0.056, 0.085], { c: mul(hard, 0.8), mat: MAT.stone, seg: 7 });
  }
  const lit = (u: number, v: number): number => max(0, sin(u * TAU * 3 + sin(v * 11 + a.seed) * 1.7) * sin(v * 17 + u * 9)) ** 5;
  const G = gown(g, a, r, { top: 1.36 + b, hem: 0.3, sh: [0.17, 0.25], waist: [0.215, 0.255], foot: [0.27, 0.31], belt: 0.45, sway: 0.25, rows: 12, seg: 28, c: (u, v) => {
    const c = mixc(hard, mul(C.panel, 1.4), 0.3 + 0.3 * sin(u * 23 + v * 6));
    return mixc(c, soft, 0.6 * lit(u, v) * seep);
  }, mat: MAT.stone, fold: 0.09, folds: 6, glow: 0.06, rim: 1.3 });
  rags(g, a, 13, (q) => {
    const h = G.at(1);
    return [h.c[0] + cos(q) * h.f, 0.32, h.c[2] + sin(q) * h.s];
  }, 0.05, 0.13, 0.12, { c: mul(hard, 0.8), mat: MAT.cloth }, 3);
  // A hood that set where it was, the head gone down into the shoulders under it.
  const n = chest(r, 1.42);
  const nod = r[P.nod];
  const h: P3 = [n[0] + 0.12 + nod, n[1] + 0.075 + b - 0.25 * max(0, r[P.lean] - 0.15), 0.01 * sin(t * 0.5)];
  g.tube([[n[0] - 0.02, n[1] + 0.10, 0], [n[0] - 0.01, n[1] + 0.02, 0], [n[0], n[1] - 0.10, 0], [n[0] + 0.01, n[1] - 0.24, 0]], [[0.13, 0.15], [0.205, 0.255], [0.245, 0.31], [0.235, 0.30]], { c: (u, v) => mixc(mixc(hard, C.dust, 0.15 + 0.2 * sin(u * 29)), soft, 0.5 * lit(u, v + 0.3) * seep), mat: MAT.stone, fold: 0.08, folds: 7, seg: 24, glow: 0.05 }, false);
  g.ball(h, [0.15, 0.175, 0.145], { c: (u, v) => mixc(hard, C.dust, 0.2 + 0.2 * sin(u * 20 + v * 7)), mat: MAT.stone, seg: 14, rim: 1.4 }, (q) => !(q[0] > 0.58 && q[1] < 0.5 && q[1] > -0.85), (q) => [q[0] - max(0, -q[0]) * 0.35, q[1] * (1 - 0.1 * max(0, q[1])) - 0.15 * max(0, -q[0]) ** 2, q[2]]);
  g.ball([h[0] + 0.015, h[1] - 0.015, h[2]], [0.122, 0.145, 0.118], { c: C.black, mat: MAT.cloth, seg: 9, rim: 0 });
  const blink = 1 - 0.95 * exp(-(((frac(t * 0.14 + a.seed) - 0.5) / 0.014) ** 2));
  for (const s of [-1, 1]) g.ball([h[0] + 0.128, h[1] - 0.004, h[2] + s * 0.042], [0.012, 0.014 * blink + 0.001, 0.017], { c: mul(C.gold, 1.8), mat: MAT.wax, glow: 1.5 + 0.6 * m.up, seg: 6, rim: 0 });
  // What it is carrying. The letters shift on it before it goes over, and when it wishes them on you they slide.
  for (let i = 0; i < 30; i++) {
    const crown = i < 9;
    const v = crown ? 0.02 + 0.10 * rnd(i, 1) : 0.05 + 0.82 * rnd(i, 1) ** 1.2;
    const q = crown ? 1.5 + 3.3 * rnd(i, 2) : 0.35 + (rnd(i, 2) - 0.35) * 4.2;
    const s = G.at(v);
    const grind = 0.025 * m.up * sin(t * 13 + i * 2.1) + 0.012 * sin(t * 0.8 + i);
    const slip = m.cast * (0.05 + 0.14 * rnd(i, 3)) * (0.6 + 0.4 * sin(t * 2 + i));
    const k = crown ? 0.055 : 0.02 + 0.02 * rnd(i, 4);
    const N: P3 = unit([cos(q), crown ? 0.75 : 0.12, sin(q)]);
    const o: P3 = [s.c[0] + cos(q + grind) * (s.f + k), s.c[1] + (crown ? 0.055 + 0.05 * rnd(i, 5) : 0) - slip, s.c[2] + sin(q + grind) * (s.s + k)];
    const X = unit(cross([0, 1, 0], N));
    const w = (0.045 + 0.05 * rnd(i, 6)) * (crown ? 1.2 : 1);
    const hh = w * (0.7 + 0.8 * rnd(i, 7));
    const tl = (rnd(i, 8) - 0.5) * 0.9 + grind * 2;
    const Xr = unit(add(X, [0, 1, 0], tl));
    g.box(o, [w, hh, 0.022 + 0.02 * rnd(i, 9)], { c: mixc(mul(hard, 0.8), C.dust, 0.35 * rnd(i, 10)), mat: MAT.stone }, Xr, unit(add([0, 1, 0], X, -tl)));
    // The face of it is written on, and it is not its name.
    const f = add(o, N, 0.024 + 0.022 * rnd(i, 9));
    const Y = cross(N, Xr);
    g.strip([add(f, Y, -hh * 0.72), add(f, Y, hh * 0.72)], w * 1.5, Xr, { c: mul(mixc(mul(C.brass, 0.9), C.gold, clamp(0.3 + m.build)), 0.9), mat: MAT.script, glow: 0.28 + 0.16 * sin(t * 1.1 + i * 1.7) + 0.9 * m.build + 0.4 * clamp(m.up), g: 1.3, rim: 0 });
  }
  // Arms hanging with the weight in them.
  for (const [hx, hy, hz, s] of [[r[P.nf], r[P.ny], r[P.ns], 1], [r[P.af], r[P.ay], r[P.as], -1]]) {
    const hand: P3 = [hx + n[0] * 0.75 + 0.012 * sin(t * 0.8 + s), hy + b, hz];
    const sh: P3 = [n[0] + 0.02, n[1] - 0.09, s * 0.25];
    const el = joint(sh, hand, 0.38, 0.38, [-0.6, -0.6, s * 0.7]);
    const wr = mix3(el, hand, 0.92);
    g.tube([sh, mix3(sh, el, 0.5), el, mix3(el, wr, 0.5), wr], [0.105, 0.098, 0.088, 0.092, 0.10], { c: (u, v) => mixc(mixc(hard, C.panel, 0.3 * sin(u * 20 + v * 9)), soft, 0.45 * lit(u, v) * seep), mat: MAT.stone, seg: 11, fold: 0.08, folds: 4, glow: 0.05 }, false);
    // The hands are what is left of how it was: soft, and lit from inside.
    const sk = { c: mixc(soft, C.lilac, 0.35), mat: MAT.wax, glow: 0.20 + 0.2 * m.build, rim: 1.6 } as const;
    g.ball(hand, [0.045, 0.055, 0.038], { ...sk, seg: 7, g: 0.8 });
    const reach = clamp(m.hit) + 0.7 * m.cast;
    for (let i = 0; i < 4; i++) {
      const o = add(hand, [(i - 1.5) * 0.017, -0.03, 0]);
      const c = 0.6 + 0.12 * sin(t * 0.9 + i);
      g.tube([o, add(o, [0.012 + 0.045 * reach, -0.045 * (1 - 0.6 * reach), 0]), add(o, [0.022 * c + 0.095 * reach, -0.085 * (1 - 0.8 * reach), -s * 0.012])], [0.013, 0.011, 0.005], { ...sk, seg: 5, g: 0.7 });
    }
  }
  g.light([h[0] + 0.25, h[1] - 0.05, 0.12], 0.8 + 0.5 * m.build, mul(mixc(C.gold, C.brass, 0.3), 0.7 + 0.9 * m.build));
  // The names come off it at you, slowly, because they are heavy.
  if (m.cast > 0.03) for (let i = 0; i < 16; i++) {
    const life = frac(t * 0.45 + rnd(i, 11));
    const z = bloom(life) * m.cast;
    fleck(g, [n[0] + 0.2 + 0.85 * life, 0.6 + 0.8 * rnd(i, 12) - 0.35 * life * life, (rnd(i, 13) - 0.5) * (0.5 + 0.6 * life)], 0.055 * z, 0.075 * z, i % 2 ? C.gold : C.dust, MAT.script, 0.9, 0.6 * sin(t + i));
  }
};

// ----------------------------------------------------------------

/** By sprite key: how tall they are in metres, and how to draw them. */
export const BODIES3: Record<string, { h: number; draw: Body }> = {
  leviathan: { h: 2.75, draw: leviathan },
  everkept: { h: 2.75, draw: everkept },
  firstname: { h: 2.75, draw: firstname },
  hourkeeper: { h: 2.8, draw: hourkeeper },
  hesk: { h: 2.2, draw: hesk },
  hesk2: { h: 2.2, draw: heskSlipping },
  censor: { h: 2.75, draw: censor },
  register: { h: 2.2, draw: register },
  overgraft: { h: 2.5, draw: overgraft },
  voices: { h: 2.75, draw: voice },
  concordance: { h: 2.75, draw: concordance },
  sentrychoir: { h: 1.5, draw: choirbell },
  overfedkiln: { h: 2.6, draw: overfedkiln },
  pruner: { h: 2.55, draw: pruner },
  kept: { h: 1.72, draw: kept },
};
