// The small things that live here: a body for each, built fresh every frame out of a spine, a few bones and some skin.
//
// They are too small for the people's own swept cloth (Fig): a cat is five letters high. So they are sculpted here with
// their own few tools, which write straight into the page's mesh and leave nothing behind them: `ring` and `skin` (a body,
// a neck, a leg: rings along a path, dark above and pale below), `row` and `sail` (a wing: one surface with two sides),
// and `eye`. Everything is in the creature's own metres: f the way it faces, y up, s toward whoever is watching.
//
// A pose is a row of numbers, and there is one for each thing a creature can be doing. What it did last and what it does
// now are both worked out and one melts into the other, so nothing is kept between frames. On the ground `at` is under the
// feet, and feet go by `gone`: a planted foot travels back exactly as fast as the body goes on. In the air (rise, fly,
// glide) `at` is the middle of the body. Landing, it is where the feet are going to be.

import type { DrawWild, WildBody, WildDoing } from '../wild/kinds';
import { C, mixc, mul } from './body';
import { CAM, MAT, Mesh, PointLight, RGB } from './gl';

const PI = Math.PI;
const TAU = PI * 2;
const sin = Math.sin;
const cos = Math.cos;
const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
const ease = (v: number): number => {
  const k = clamp(v);
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const frac = (v: number): number => v - Math.floor(v);
const chance = (n: number): number => frac(sin(n * 127.1 + 11.7) * 43758.5453);
/** Quick turns of a small head: it holds, then is somewhere else. -1 to 1. */
function darts(t: number, seed: number, every: number): number {
  const u = t / every + seed * 13;
  const i = Math.floor(u);
  const a = chance(i + seed * 31) * 2 - 1;
  const b = chance(i + 1 + seed * 31) * 2 - 1;
  return lerp(a, b, ease((frac(u) - 0.9) * 10));
}
/** Something done now and then: 0, and for `len` of every `every` seconds up to 1 and back. */
function spell(t: number, seed: number, every: number, len: number): number {
  const u = frac(t / every + seed * 7.3) * every;
  return u < len ? ease(u / (len * 0.25)) * ease((len - u) / (len * 0.25)) : 0;
}

// ---------------------------------------------------------------- the tools

let m: Mesh;
/** Its own space into the world's: nine for the turning (and its size), three for where. */
const R = new Float64Array(12);
const W = new Float64Array(12);
let mat = 0;
let gs = 0.03;
let rim = 1;
let glow = 0;
let here = 1;
let dark = 1;
let size = 1;
let made = 0;

function root(b: WildBody, grown: number): void {
  const cy = cos(b.yaw);
  const sy = sin(b.yaw);
  size = b.size * grown;
  R[0] = cy * b.face * size; R[1] = 0; R[2] = -sy * b.face * size;
  R[3] = 0; R[4] = size; R[5] = 0;
  R[6] = sy * size; R[7] = 0; R[8] = cy * size;
  R[9] = b.at[0]; R[10] = b.at[1]; R[11] = b.at[2];
  home();
}
function home(): void {
  for (let i = 0; i < 12; i++) W[i] = R[i];
}
/** Work from here on in a space of its own: a head, a body in the air. Nose up by `pitch`, turned toward us by `yaw`. */
function frame(x: number, y: number, z: number, pitch: number, roll = 0, yaw = 0): void {
  const cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll), cw = cos(yaw), sw = sin(yaw);
  // Rolled, then pitched, then turned.
  const a0 = cw * cp, a1 = -cw * sp * cr - sw * sr, a2 = cw * sp * sr - sw * cr;
  const b0 = sp, b1 = cp * cr, b2 = -cp * sr;
  const c0 = sw * cp, c1 = -sw * sp * cr + cw * sr, c2 = sw * sp * sr + cw * cr;
  for (let r = 0; r < 9; r += 3) {
    const p = R[r], q = R[r + 1], s = R[r + 2];
    W[r] = p * a0 + q * b0 + s * c0;
    W[r + 1] = p * a1 + q * b1 + s * c1;
    W[r + 2] = p * a2 + q * b2 + s * c2;
    W[9 + r / 3] = R[9 + r / 3] + p * x + q * y + s * z;
  }
}
function put(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, r: number, g: number, b: number): number {
  const k = 1 / size;
  return m.put(
    W[0] * x + W[1] * y + W[2] * z + W[9], W[3] * x + W[4] * y + W[5] * z + W[10], W[6] * x + W[7] * y + W[8] * z + W[11],
    (W[0] * nx + W[1] * ny + W[2] * nz) * k, (W[3] * nx + W[4] * ny + W[5] * nz) * k, (W[6] * nx + W[7] * ny + W[8] * nz) * k,
    u * size, v * size, r * dark, g * dark, b * dark, glow, mat, gs, here, rim,
  );
}

const MOST = 24;
const px = new Float64Array(MOST), py = new Float64Array(MOST), pz = new Float64Array(MOST), pa = new Float64Array(MOST), pb = new Float64Array(MOST);
const pt: RGB[] = [], pu: RGB[] = [];
let np = 0;
/** One more ring on the path: where, how tall and how wide it is there (half), its colour above and below. */
function ring(x: number, y: number, z: number, a: number, b: number, above: RGB, below: RGB = above): void {
  px[np] = x; py[np] = y; pz[np] = z; pa[np] = a; pb[np] = b;
  pt[np] = above; pu[np] = below;
  np++;
}
const COS: Float64Array[] = [], SIN: Float64Array[] = [];
for (let n = 3; n < 13; n++) {
  COS[n] = new Float64Array(n + 1);
  SIN[n] = new Float64Array(n + 1);
  for (let j = 0; j <= n; j++) {
    COS[n][j] = cos((j / n) * TAU);
    SIN[n][j] = sin((j / n) * TAU);
  }
}
/**
 * Skin over the rings, `n` corners round. "Above" is up for a path that goes forward, the front of one that goes down, the
 * nape of one that goes up. `line`: where the dark above gives way to the pale below, -1 (at the belly) to 1 (at the back).
 */
function skin(n: number, line = -0.25, caps = 3): void {
  const c = COS[n], s = SIN[n];
  const first = m.nv;
  let along = 0;
  let most = 0;
  for (let i = 0; i < np; i++) most = Math.max(most, pa[i], pb[i]);
  for (let i = 0; i < np; i++) {
    const h = i ? i - 1 : 0;
    const k = i + 1 < np ? i + 1 : i;
    let tx = px[k] - px[h], ty = py[k] - py[h], tz = pz[k] - pz[h];
    const l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
    tx /= l; ty /= l; tz /= l;
    // Its side: toward us, unless the path itself comes at us, and then the way it faces.
    const w = ease((Math.abs(tz) - 0.75) / 0.2);
    let sx = -w * Math.sign(tz || 1), sy = 0, sz = 1 - w;
    const d = sx * tx + sz * tz;
    sx -= d * tx; sy -= d * ty; sz -= d * tz;
    const q = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
    sx /= q; sy /= q; sz /= q;
    const ux = sy * tz - sz * ty, uy = sz * tx - sx * tz, uz = sx * ty - sy * tx;
    const slope = ((pa[k] + pb[k]) - (pa[h] + pb[h])) * 0.5 / l;
    if (i) along += Math.sqrt((px[i] - px[h]) ** 2 + (py[i] - py[h]) ** 2 + (pz[i] - pz[h]) ** 2);
    const A = pt[i], B = pu[i];
    const ia = 1 / Math.max(pa[i], 1e-4), ib = 1 / Math.max(pb[i], 1e-4);
    for (let j = 0; j <= n; j++) {
      const ca = c[j], sa = s[j];
      let na = ca * ia, nb = sa * ib;
      const nl = Math.sqrt(na * na + nb * nb) || 1;
      na /= nl; nb /= nl;
      let nx = ux * na + sx * nb - tx * slope, ny = uy * na + sy * nb - ty * slope, nz = uz * na + sz * nb - tz * slope;
      const e = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= e; ny /= e; nz /= e;
      const g = ease((ca - line) * 1.4 + 0.5);
      put(px[i] + ux * ca * pa[i] + sx * sa * pb[i], py[i] + uy * ca * pa[i] + sy * sa * pb[i], pz[i] + uz * ca * pa[i] + sz * sa * pb[i],
        nx, ny, nz, (j / n) * TAU * most, along, lerp(B[0], A[0], g), lerp(B[1], A[1], g), lerp(B[2], A[2], g));
    }
  }
  const w = n + 1;
  for (let i = 0; i + 1 < np; i++)
    for (let j = 0; j < n; j++) {
      const a = first + i * w + j;
      m.tri(a, a + w, a + 1);
      m.tri(a + 1, a + w, a + w + 1);
    }
  for (let e = 0; e < 2; e++) {
    if (!(caps & (1 << e))) continue;
    const i = e ? np - 1 : 0;
    const o = e ? np - 2 : 1;
    const dx = px[i] - px[o], dy = py[i] - py[o], dz = pz[i] - pz[o];
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const A = pt[i];
    const at = put(px[i], py[i], pz[i], dx / l, dy / l, dz / l, 0, along, A[0], A[1], A[2]);
    for (let j = 0; j < n; j++) m.tri(at, first + i * w + j, first + i * w + j + 1);
  }
  np = 0;
}
/** A stick: a shank, a bill, a finger, an ear. */
function stick(x: number, y: number, z: number, a: number, x2: number, y2: number, z2: number, b: number, c: RGB, c2: RGB = c, n = 4, wide = 1): void {
  ring(x, y, z, a, a * wide, c);
  ring(x2, y2, z2, b, b * wide, c2);
  skin(n, 0, 2);
}

/** A wing, or any thin sheet: rows across it, each a front edge, a middle and a back edge, with a colour for each side. */
const wx = new Float64Array(MOST * 3), wy = new Float64Array(MOST * 3), wz = new Float64Array(MOST * 3);
const wt: RGB[] = [], wu: RGB[] = [];
let nr = 0;
function row(x: number, y: number, z: number, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, fore: RGB, aft: RGB, below: RGB, belowAft: RGB = below): void {
  const o = nr * 3;
  wx[o] = x; wy[o] = y; wz[o] = z;
  wx[o + 1] = x1; wy[o + 1] = y1; wz[o + 1] = z1;
  wx[o + 2] = x2; wy[o + 2] = y2; wz[o + 2] = z2;
  wt[nr * 2] = fore; wt[nr * 2 + 1] = aft;
  wu[nr * 2] = below; wu[nr * 2 + 1] = belowAft;
  nr++;
}
/** `up` is 1 if the rows go toward us (the near wing), -1 if away: so that it knows its upper side. */
function sail(up: number, folded = false): void {
  const first = m.nv;
  let along = 0;
  for (let i = 0; i < nr; i++) {
    const h = i ? i - 1 : 0;
    const k = i + 1 < nr ? i + 1 : i;
    const c1 = i * 3 + 1, c0 = h * 3 + 1;
    along += Math.sqrt((wx[c1] - wx[c0]) ** 2 + (wy[c1] - wy[c0]) ** 2 + (wz[c1] - wz[c0]) ** 2);
    const chord = Math.sqrt((wx[c1 + 1] - wx[c1 - 1]) ** 2 + (wy[c1 + 1] - wy[c1 - 1]) ** 2 + (wz[c1 + 1] - wz[c1 - 1]) ** 2);
    for (let j = 0; j < 3; j++) {
      const o = i * 3 + j;
      const f = i * 3 + (j ? j - 1 : 0), b = i * 3 + (j < 2 ? j + 1 : 2);
      const ax = wx[k * 3 + j] - wx[h * 3 + j], ay = wy[k * 3 + j] - wy[h * 3 + j], az = wz[k * 3 + j] - wz[h * 3 + j];
      const bx = wx[b] - wx[f], by = wy[b] - wy[f], bz = wz[b] - wz[f];
      let nx = (ay * bz - az * by) * -up, ny = (az * bx - ax * bz) * -up, nz = (ax * by - ay * bx) * -up;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= l; ny /= l; nz /= l;
      // Which side of it is seen from where we stand.
      const X = W[0] * wx[o] + W[1] * wy[o] + W[2] * wz[o] + W[9], Y = W[3] * wx[o] + W[4] * wy[o] + W[5] * wz[o] + W[10], Z = W[6] * wx[o] + W[7] * wy[o] + W[8] * wz[o] + W[11];
      const see = (W[0] * nx + W[1] * ny + W[2] * nz) * (CAM.x - X) + (W[3] * nx + W[4] * ny + W[5] * nz) * (CAM.h - Y) + (W[6] * nx + W[7] * ny + W[8] * nz) * (CAM.d - Z);
      const q = see < 0 !== folded ? wu : wt;
      if (see < 0) {
        // (Feathers let the sky through: the underside of a wing is never quite in the dark.)
        nx = -nx * 0.7; ny = Math.abs(ny) * 0.5 + 0.2; nz = -nz * 0.7;
        const e = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= e; ny /= e; nz /= e;
      }
      const A = q[i * 2], B = q[i * 2 + 1];
      const g = j * 0.5;
      put(wx[o], wy[o], wz[o], nx, ny, nz, j * 0.5 * chord, along, lerp(A[0], B[0], g), lerp(A[1], B[1], g), lerp(A[2], B[2], g));
    }
  }
  for (let i = 0; i + 1 < nr; i++)
    for (let j = 0; j < 2; j++) {
      const a = first + i * 3 + j;
      m.tri(a, a + 3, a + 1);
      m.tri(a + 1, a + 3, a + 4);
    }
  nr = 0;
}
/** One long feather, or a web between two toes: a flat blade from here to there, `w` wide, lying across (ax, ay, az). */
function blade(x: number, y: number, z: number, x2: number, y2: number, z2: number, w: number, w2: number, ax: number, ay: number, az: number, c: RGB, c2: RGB): void {
  const tx = x2 - x, ty = y2 - y, tz = z2 - z;
  let nx = ty * az - tz * ay, ny = tz * ax - tx * az, nz = tx * ay - ty * ax;
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  const X = W[0] * x + W[1] * y + W[2] * z + W[9], Y = W[3] * x + W[4] * y + W[5] * z + W[10], Z = W[6] * x + W[7] * y + W[8] * z + W[11];
  const see = (W[0] * nx + W[1] * ny + W[2] * nz) * (CAM.x - X) + (W[3] * nx + W[4] * ny + W[5] * nz) * (CAM.h - Y) + (W[6] * nx + W[7] * ny + W[8] * nz) * (CAM.d - Z);
  const q = see < 0 ? -1 / l : 1 / l;
  nx *= q; ny *= q; nz *= q;
  const a = put(x - ax * w, y - ay * w, z - az * w, nx, ny, nz, 0, 0, c[0], c[1], c[2]);
  put(x + ax * w, y + ay * w, z + az * w, nx, ny, nz, w * 2, 0, c[0], c[1], c[2]);
  put(x2 - ax * w2, y2 - ay * w2, z2 - az * w2, nx, ny, nz, 0, l, c2[0], c2[1], c2[2]);
  put(x2 + ax * w2, y2 + ay * w2, z2 + az * w2, nx, ny, nz, w2 * 2, l, c2[0], c2[1], c2[2]);
  m.tri(a, a + 1, a + 2);
  m.tri(a + 1, a + 3, a + 2);
}

/** How much lamplight there is where its head is, to be given back by its eyes. */
let lamp = 0;
function lampAt(lights: PointLight[], x: number, y: number, z: number): void {
  let k = 0;
  const X = R[0] * x + R[1] * y + R[2] * z + R[9], Y = R[3] * x + R[4] * y + R[5] * z + R[10], Z = R[6] * x + R[7] * y + R[8] * z + R[11];
  for (let i = 0; i < lights.length; i++) {
    const q = lights[i];
    const r2 = (q.p[0] - X) ** 2 + (q.p[1] - Y) ** 2 + (q.p[2] - Z) ** 2;
    const a = 1 / (1 + r2 / (q.r * q.r * 2.2));
    k += Math.max(q.c[0], q.c[1], q.c[2]) * a * a;
  }
  lamp = clamp(k * 0.8);
}
/** An eye: a flat bright bead looking the way (nx, ny, nz). It gives back what lamplight there is. */
function eye(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, c: RGB, shine: number): void {
  const g = glow, q = mat, s = rim, o = gs;
  // (Set in letters too small to tell apart, it is a bead and not a letter.)
  glow = shine * (0.3 + 0.7 * lamp) * Math.min(1, dark); mat = MAT.wax; rim = 0; gs = r * 0.3;
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  nx /= l; ny /= l; nz /= l;
  let ax = nz, az = -nx;
  const k = Math.sqrt(ax * ax + az * az) || 1;
  ax /= k; az /= k;
  const bx = ny * az, by = nz * ax - nx * az, bz = -ny * ax;
  const a = put(x, y, z, nx, ny, nz, 0, 0, c[0], c[1], c[2]);
  for (let j = 0; j < 6; j++) {
    const ca = COS[6][j] * r, sa = SIN[6][j] * r;
    put(x + ax * ca + bx * sa, y + by * sa, z + az * ca + bz * sa, nx, ny, nz, ca, sa, c[0], c[1], c[2]);
  }
  for (let j = 0; j < 6; j++) m.tri(a, a + 1 + j, a + 1 + ((j + 1) % 6));
  glow = g; mat = q; rim = s; gs = o;
}

/** Two bones: where the joint goes, seen from the side. `way` 1 bends it forward, -1 back. */
let jx = 0, jy = 0;
function bend(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, way: number): void {
  const dx = bx - ax, dy = by - ay;
  const d = Math.max(1e-4, Math.sqrt(dx * dx + dy * dy));
  const L = clamp(d, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.999);
  const x = (L * L + l1 * l1 - l2 * l2) / (2 * L);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * way;
  jx = ax + (dx / d) * x - (dy / d) * h;
  jy = ay + (dy / d) * x + (dx / d) * h;
}

/**
 * One foot in a stride: `at` is how far the creature has gone, in strides, and where in it this foot comes; `duty` is the
 * share of a stride it is down; `L` the length of one. Down, it goes back just as fast as the body goes on.
 */
let footX = 0, footY = 0;
function step(at: number, duty: number, L: number, lift: number): void {
  const c = frac(at);
  if (c < duty) {
    footX = L * (duty * 0.5 - c);
    footY = 0;
    return;
  }
  const u = (c - duty) / (1 - duty);
  // Leaves and meets the ground at the ground's own speed.
  const v = -(1 - duty) * L;
  const a = -L * duty * 0.5, b = L * duty * 0.5;
  const u2 = u * u, u3 = u2 * u;
  footX = (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * v + (3 * u2 - 2 * u3) * b + (u3 - u2) * v;
  footY = lift * sin(PI * u) * (1 - 0.25 * u);
}

/** The pose now, the one it was in, and the one it is going to. */
const P = new Float64Array(32), P0 = new Float64Array(32), P1 = new Float64Array(32);
type Poser = (b: WildBody, d: WildDoing, o: Float64Array) => void;
/** How far it has got from what it was doing to what it does. */
let through = 1;
/** How long it has been at whatever is being posed: what it did before, it had finished doing. */
let age = 0;
function pose(b: WildBody, poser: Poser, over: number, feet: number, nfeet: number): void {
  P1.fill(0);
  age = b.since;
  poser(b, b.doing, P1);
  through = b.was === b.doing ? 1 : ease(b.since / over);
  if (through >= 1) {
    P.set(P1);
    return;
  }
  P0.fill(0);
  age = 9;
  poser(b, b.was, P0);
  for (let i = 0; i < 32; i++) P[i] = lerp(P0[i], P1[i], through);
  // A foot that has to get somewhere else is picked up and put there.
  const up = sin(PI * through);
  for (let i = 0; i < nfeet; i++) P[feet + i * 2 + 1] += up * Math.min(0.5, Math.abs(P1[feet + i * 2] - P0[feet + i * 2])) * 0.18;
}

// ---------------------------------------------------------------- on four legs: cat, rat, hare

const enum Q { hipX, hipY, shX, shY, arch, headX, headY, pitch, yaw, nf, nfy, ff, ffy, nh, nhy, fh, fhy, tail, tailTurn, tailYaw, tailYawTurn, flat, ears, lift, tilt, swing }

interface Beast {
  /** Half height and half width at the rump, hips, loins, ribs, shoulders, neck, throat. */
  a: number[];
  w: number[];
  rump: number;
  chest: number;
  thigh: number;
  shin: number;
  heel: number;
  upper: number;
  fore: number;
  wrist: number;
  /** Half thickness of the haunch, the shank, the foot; how long the foot is; how far apart the legs. */
  haunch: number;
  shank: number;
  foot: number;
  toes: number;
  apart: number;
  tail: number;
  tailA: number;
  tailB: number;
  /** The shoulder blade over the joint. */
  blade: number;
}

const CAT: Beast = {
  a: [0.028, 0.058, 0.056, 0.064, 0.062, 0.05, 0.041], w: [0.024, 0.047, 0.046, 0.053, 0.046, 0.038, 0.034], rump: 0.05, chest: 0.045,
  thigh: 0.1, shin: 0.105, heel: 0.066, upper: 0.09, fore: 0.092, wrist: 0.03, haunch: 0.044, shank: 0.013, foot: 0.0122, toes: 0.026, apart: 0.03,
  tail: 0.3, tailA: 0.016, tailB: 0.0115, blade: 0.03,
};
const RAT: Beast = {
  a: [0.012, 0.031, 0.034, 0.032, 0.026, 0.021, 0.017], w: [0.012, 0.027, 0.03, 0.027, 0.022, 0.018, 0.015], rump: 0.026, chest: 0.018,
  thigh: 0.034, shin: 0.034, heel: 0.022, upper: 0.024, fore: 0.024, wrist: 0.009, haunch: 0.018, shank: 0.0052, foot: 0.0046, toes: 0.014, apart: 0.017,
  tail: 0.185, tailA: 0.0062, tailB: 0.0022, blade: 0.008,
};
const HARE: Beast = {
  a: [0.03, 0.074, 0.066, 0.064, 0.055, 0.043, 0.034], w: [0.028, 0.056, 0.052, 0.052, 0.042, 0.034, 0.029], rump: 0.055, chest: 0.045,
  thigh: 0.135, shin: 0.145, heel: 0.125, upper: 0.098, fore: 0.115, wrist: 0.03, haunch: 0.056, shank: 0.0145, foot: 0.0125, toes: 0.035, apart: 0.034,
  tail: 0.055, tailA: 0.02, tailB: 0.022, blade: 0.03,
};

/** The four feet of a gait: when each comes down, in strides, hind near first. */
function gait(o: Float64Array, g: number, L: number, duty: number, lift: number, nh: number, nf: number, fh: number, ff: number, hind: number, fore: number): void {
  step(g + nh, duty, L, lift); o[Q.nh] = hind + footX; o[Q.nhy] = footY;
  step(g + nf, duty, L, lift); o[Q.nf] = fore + footX; o[Q.nfy] = footY;
  step(g + fh, duty, L, lift); o[Q.fh] = hind + footX; o[Q.fhy] = footY;
  step(g + ff, duty, L, lift); o[Q.ff] = fore + footX; o[Q.ffy] = footY;
}

const catPose: Poser = (b, d, o) => {
  const { t, own } = b;
  const g = b.gone / size;
  const breath = sin(t * 1.8 + own * 9);
  o[Q.hipX] = -0.125; o[Q.hipY] = 0.232; o[Q.shX] = 0.11; o[Q.shY] = 0.226 + breath * 0.0012;
  o[Q.headX] = 0.205; o[Q.headY] = 0.312; o[Q.pitch] = -0.08;
  o[Q.nf] = 0.118; o[Q.ff] = 0.098; o[Q.nh] = -0.145; o[Q.fh] = -0.118;
  o[Q.tail] = -0.75 + 0.06 * sin(t * 1.1 + own * 5); o[Q.tailTurn] = 1.3 + 0.35 * sin(t * 1.4 + own * 5); o[Q.tailYaw] = 0; o[Q.tailYawTurn] = 0.25 * sin(t * 0.9); o[Q.ears] = 0;
  switch (d) {
    case 'walk': {
      // Four beats: hind, the fore on its own side, the other hind, the other fore. The shoulders ride up over each foreleg.
      const L = 0.46;
      const s = g / L;
      gait(o, s, L, 0.64, 0.034, 0, 0.27, 0.5, 0.77, -0.135, 0.105);
      const beat = cos((s + 0.27 - 0.32) * 2 * TAU);
      o[Q.shY] = 0.222 + 0.006 * beat;
      o[Q.hipY] = 0.23 + 0.005 * cos((s - 0.32) * 2 * TAU);
      o[Q.headX] = 0.222 + 0.003 * beat; o[Q.headY] = 0.283 + 0.002 * beat; o[Q.pitch] = -0.12;
      o[Q.tail] = 0.42 + 0.05 * sin(s * TAU); o[Q.tailTurn] = 1.15 + 0.2 * sin(s * TAU - 0.9);
      o[Q.tailYawTurn] = 0.35 * sin(s * TAU);
      o[Q.swing] = 0.012 * sin(s * TAU);
      break;
    }
    case 'hop':
    case 'run': {
      // Gathered and flung out, the back bending like a bow.
      const L = 1.05;
      const s = g / L;
      gait(o, s, L, 0.3, 0.06, 0, 0.5, 0.1, 0.6, -0.1, 0.12);
      // (Feet that leave the ground so far behind are drawn up under it as they come on.)
      const k = cos((s + 0.08) * TAU);
      o[Q.arch] = 0.034 * k;
      o[Q.hipX] = -0.13 + 0.022 * k; o[Q.shX] = 0.12 - 0.016 * k;
      o[Q.hipY] = 0.205 + 0.018 * sin((s + 0.62) * TAU); o[Q.shY] = 0.2 + 0.018 * sin((s + 0.12) * TAU);
      o[Q.lift] = 0.02 + 0.02 * cos(s * 2 * TAU + 1.2);
      o[Q.headX] = 0.235 - 0.01 * k; o[Q.headY] = 0.252; o[Q.pitch] = -0.05;
      o[Q.tail] = 0.12 - 0.14 * k; o[Q.tailTurn] = 0.4 + 0.5 * k; o[Q.ears] = 0.7;
      break;
    }
    case 'sit':
    case 'wash': {
      const slow = sin(t * 0.55 + own * 6);
      o[Q.hipX] = -0.078; o[Q.hipY] = 0.088; o[Q.shX] = 0.046; o[Q.shY] = 0.222 + breath * 0.0016; o[Q.arch] = 0.016;
      o[Q.headX] = 0.092; o[Q.headY] = 0.322; o[Q.pitch] = -0.1;
      o[Q.nf] = 0.078; o[Q.ff] = 0.062; o[Q.nh] = 0.03; o[Q.fh] = 0.02; o[Q.flat] = 1;
      o[Q.tail] = -0.3; o[Q.tailTurn] = 0.3; o[Q.tailYaw] = 0.65; o[Q.tailYawTurn] = 2.25 + 0.12 * sin(t * 1.3 + own * 3);
      if (d === 'sit') {
        // It minds the street: a long look one way, and then another.
        o[Q.yaw] = 0.55 + 0.75 * darts(t, own, 3.4) + 0.05 * slow;
        o[Q.ears] = 0.15 * darts(t, own + 0.4, 1.7);
        break;
      }
      // Licks the paw, then draws it down over the ear and the eye, twice; and again.
      const u = frac(t / 5.2 + own);
      const rub = ease((u - 0.58) * 9) * ease((1 - u) * 11);
      const q = frac((u - 0.58) / 0.21) * TAU;
      const lick = sin(t * TAU * 1.5);
      o[Q.headX] = lerp(0.1 + 0.005 * lick, 0.1, rub); o[Q.headY] = lerp(0.298 + 0.007 * lick, 0.292, rub);
      o[Q.pitch] = lerp(-0.55 + 0.17 * lick, -0.6 + 0.12 * cos(q), rub); o[Q.yaw] = lerp(0.4, 0.75, rub); o[Q.tilt] = lerp(0, 0.35, rub);
      o[Q.nf] = lerp(0.142, 0.118 - 0.024 * cos(q), rub); o[Q.nfy] = lerp(0.245 - 0.006 * lick, 0.288 + 0.042 * cos(q), rub);
      o[Q.ears] = 0.3 * rub;
      break;
    }
    case 'look':
      o[Q.headY] = 0.33; o[Q.headX] = 0.192; o[Q.yaw] = 0.75 + 0.55 * darts(t, own, 1.9); o[Q.pitch] = 0.02;
      o[Q.tailTurn] = 1.4 + 0.6 * sin(t * 2.6);
      break;
    case 'peck':
      o[Q.headX] = 0.225; o[Q.headY] = 0.08 + 0.006 * sin(t * 9); o[Q.pitch] = -0.75; o[Q.shY] = 0.195;
      break;
    default:
      o[Q.yaw] = 0.3 * darts(t, own, 3.1);
  }
};

const ratPose: Poser = (b, d, o) => {
  const { t, own } = b;
  const g = b.gone / size;
  const sniff = sin(t * TAU * 5) * spell(t, own, 2.6, 1.7);
  o[Q.hipX] = -0.05; o[Q.hipY] = 0.043; o[Q.shX] = 0.042; o[Q.shY] = 0.034; o[Q.arch] = 0.013;
  o[Q.headX] = 0.078; o[Q.headY] = 0.035 + 0.001 * sniff; o[Q.pitch] = -0.15 + 0.05 * sniff;
  o[Q.nf] = 0.052; o[Q.ff] = 0.04; o[Q.nh] = -0.034; o[Q.fh] = -0.044; o[Q.flat] = 0.75;
  o[Q.tail] = -0.32; o[Q.tailTurn] = 0.45; o[Q.tailYawTurn] = 0.7 * sin(own * 20) + 0.15 * sin(t * 0.8);
  switch (d) {
    case 'walk':
    case 'hop':
    case 'run': {
      const quick = d !== 'walk';
      const L = quick ? 0.19 : 0.1;
      const s = g / L;
      if (quick) gait(o, s, L, 0.4, 0.014, 0, 0.46, 0.14, 0.6, -0.034, 0.044);
      else gait(o, s, L, 0.6, 0.009, 0, 0.27, 0.5, 0.77, -0.036, 0.044);
      const k = cos((s + 0.05) * TAU * (quick ? 1 : 2));
      o[Q.arch] = 0.011 + (quick ? 0.008 : 0.002) * k;
      o[Q.hipY] = 0.041 + 0.003 * k; o[Q.shY] = 0.032 - 0.002 * k; o[Q.lift] = quick ? 0.003 + 0.003 * k : 0;
      o[Q.headX] = 0.081; o[Q.headY] = 0.032; o[Q.flat] = 0.45;
      o[Q.tail] = quick ? 0.02 : -0.22; o[Q.tailTurn] = quick ? 0.05 : 0.35; o[Q.tailYawTurn] = 0.5 * sin(s * TAU * 0.5);
      break;
    }
    case 'sit':
    case 'look':
    case 'wash': {
      // Up on its haunches.
      o[Q.hipX] = -0.03; o[Q.hipY] = 0.033; o[Q.shX] = 0.016; o[Q.shY] = 0.083; o[Q.arch] = 0.014;
      o[Q.headX] = 0.036; o[Q.headY] = 0.108 + 0.0015 * sniff; o[Q.pitch] = 0.05 + 0.1 * sniff; o[Q.nh] = 0.004; o[Q.fh] = -0.004; o[Q.flat] = 1;
      o[Q.nf] = 0.046; o[Q.nfy] = 0.066; o[Q.ff] = 0.044; o[Q.ffy] = 0.068;
      o[Q.tail] = -0.3; o[Q.tailTurn] = 0.35; o[Q.tailYawTurn] = 0.9;
      if (d === 'look') { o[Q.yaw] = 0.9 * darts(t, own, 0.9); o[Q.pitch] += 0.12; }
      if (d === 'wash') {
        // Both hands over the snout, from behind the ears.
        const a = t * TAU * 2.4;
        o[Q.headY] = 0.098; o[Q.pitch] = -0.55 + 0.12 * sin(a); o[Q.headX] = 0.036;
        o[Q.nf] = 0.058 - 0.008 * cos(a); o[Q.nfy] = 0.092 + 0.013 * cos(a); o[Q.ff] = 0.058 - 0.008 * cos(a + 0.7); o[Q.ffy] = 0.092 + 0.013 * cos(a + 0.7);
        o[Q.yaw] = 0.25 * sin(t * 1.1);
      }
      break;
    }
    case 'peck':
      o[Q.headY] = 0.031 + 0.0015 * sin(t * 40); o[Q.pitch] = -0.5;
      break;
    default:
  }
};

const harePose: Poser = (b, d, o) => {
  const { t, own } = b;
  const g = b.gone / size;
  const breath = sin(t * 2.6 + own * 9);
  const nose = sin(t * TAU * 3.4) * 0.03;
  o[Q.hipX] = -0.105; o[Q.hipY] = 0.176; o[Q.shX] = 0.1; o[Q.shY] = 0.196 + breath * 0.0015; o[Q.arch] = 0.026;
  o[Q.headX] = 0.178; o[Q.headY] = 0.29; o[Q.pitch] = -0.2 + nose;
  o[Q.nf] = 0.112; o[Q.ff] = 0.094; o[Q.nh] = 0.01; o[Q.fh] = -0.012; o[Q.flat] = 0.95; o[Q.ears] = 0.12 + 0.12 * darts(t, own, 1.6);
  o[Q.tail] = 0.7; o[Q.tailTurn] = 0.5;
  switch (d) {
    case 'walk':
    case 'hop': {
      const L = 0.62;
      const s = g / L;
      gait(o, s, L, 0.5, 0.05, 0, 0.5, 0.05, 0.58, -0.03, 0.1);
      const k = sin((s + 0.52) * TAU);
      o[Q.hipY] = 0.182 + 0.034 * Math.max(0, k) + 0.01 * k; o[Q.shY] = 0.196 - 0.014 * k; o[Q.arch] = 0.032 + 0.018 * cos((s + 0.02) * TAU);
      o[Q.headY] = 0.286 - 0.008 * k; o[Q.headX] = 0.186; o[Q.flat] = 0.72 - 0.35 * Math.max(0, k); o[Q.ears] = 0.3; o[Q.pitch] = -0.24;
      break;
    }
    case 'run': {
      const L = 1.7;
      const s = g / L;
      gait(o, s, L, 0.17, 0.065, 0, 0.44, 0.06, 0.56, -0.075, 0.12);
      const k = cos((s + 0.06) * TAU);
      o[Q.arch] = 0.022 + 0.05 * k;
      o[Q.hipX] = -0.13 + 0.04 * k; o[Q.shX] = 0.135 - 0.028 * k; o[Q.hipY] = 0.2 + 0.016 * sin((s + 0.62) * TAU); o[Q.shY] = 0.205 + 0.02 * sin((s + 0.1) * TAU);
      o[Q.lift] = 0.045 - 0.045 * cos((s * 2 - 0.1) * TAU);
      o[Q.headX] = 0.23 - 0.012 * k; o[Q.headY] = 0.262; o[Q.pitch] = -0.05; o[Q.ears] = 1.15 + 0.15 * k; o[Q.flat] = 0.35; o[Q.tail] = 0.95;
      break;
    }
    case 'look': {
      // Up on its hind legs, to see over the grass.
      o[Q.hipX] = -0.05; o[Q.hipY] = 0.2; o[Q.shX] = 0.018; o[Q.shY] = 0.4 + breath * 0.002; o[Q.arch] = 0.016;
      o[Q.headX] = 0.055; o[Q.headY] = 0.5; o[Q.pitch] = 0.02 + nose; o[Q.yaw] = 0.45 + 0.75 * darts(t, own, 1.5); o[Q.ears] = -0.08 + 0.12 * darts(t, own + 0.3, 1.1);
      o[Q.nf] = 0.088; o[Q.nfy] = 0.29; o[Q.ff] = 0.08; o[Q.ffy] = 0.298; o[Q.nh] = 0.035; o[Q.fh] = 0.02; o[Q.flat] = 0.95;
      o[Q.tail] = -0.1;
      break;
    }
    case 'sit':
    case 'wash': {
      // Pulled in as small as it goes, its ears along its back.
      o[Q.hipX] = -0.085; o[Q.hipY] = 0.118; o[Q.shX] = 0.066; o[Q.shY] = 0.136 + breath * 0.002; o[Q.arch] = 0.045;
      o[Q.headX] = 0.132; o[Q.headY] = 0.202; o[Q.pitch] = -0.18 + nose; o[Q.nf] = 0.098; o[Q.ff] = 0.08; o[Q.nh] = 0.03; o[Q.fh] = 0.01; o[Q.flat] = 1; o[Q.ears] = 1.25;
      if (d === 'wash') {
        const a = t * TAU * 1.7;
        const up = 0.4 + 0.6 * spell(t, own, 3.2, 2.4);
        o[Q.shY] = 0.185; o[Q.shX] = 0.05; o[Q.headY] = 0.262; o[Q.headX] = 0.1; o[Q.pitch] = -0.55 + 0.1 * sin(a); o[Q.ears] = 0.5;
        o[Q.nf] = 0.155 - 0.012 * cos(a); o[Q.nfy] = lerp(0.17, 0.235 + 0.024 * cos(a), up); o[Q.ff] = 0.15 - 0.012 * cos(a + 0.6); o[Q.ffy] = lerp(0.17, 0.235 + 0.024 * cos(a + 0.6), up);
      }
      break;
    }
    case 'peck':
      o[Q.headX] = 0.2; o[Q.headY] = 0.07 + 0.003 * sin(t * 20); o[Q.pitch] = -0.9; o[Q.shY] = 0.15; o[Q.ears] = 0.75;
      break;
    default:
      o[Q.yaw] = 0.3 * darts(t, own, 2.7);
  }
};

interface Coat {
  back: RGB;
  flank: RGB;
  belly: RGB;
  breast: RGB;
  leg: RGB;
  paw: RGB;
  tail: RGB;
  tip: RGB;
}

/** The back, the neck, the legs and the tail. The head is each kind's own; it is left standing in the head's place. */
function beast(s: Beast, c: Coat, over: number, n: number): void {
  const lift = P[Q.lift];
  const hx = P[Q.hipX], hy = P[Q.hipY] + lift, sx = P[Q.shX], sy = P[Q.shY] + lift, kx = P[Q.headX], ky = P[Q.headY] + lift;
  let ax = sx - hx, ay = sy - hy;
  const l = Math.sqrt(ax * ax + ay * ay) || 1;
  ax /= l; ay /= l;
  const up = P[Q.arch];
  home();
  ring(hx - ax * s.rump - ay * s.a[0] * 0.5, hy - ay * s.rump + ax * s.a[0] * 0.3, 0, s.a[0], s.w[0], c.back, c.flank);
  ring(hx, hy, 0, s.a[1], s.w[1], c.back, c.belly);
  ring(lerp(hx, sx, 0.34) - ay * up, lerp(hy, sy, 0.34) + ax * up, 0, s.a[2], s.w[2], c.back, c.belly);
  ring(lerp(hx, sx, 0.68) - ay * up * 0.8, lerp(hy, sy, 0.68) + ax * up * 0.8, 0, s.a[3], s.w[3], c.back, c.belly);
  ring(sx, sy, 0, s.a[4], s.w[4], c.back, c.breast);
  ring(lerp(sx + ax * s.chest, kx, 0.3), lerp(sy + ay * s.chest, ky, 0.38), 0, s.a[5], s.w[5], c.back, c.breast);
  ring(lerp(sx + ax * s.chest, kx, 0.78), lerp(sy + ay * s.chest, ky, 0.85), 0, s.a[6], s.w[6], c.back, c.breast);
  skin(n, over);

  // Hind legs: the thigh forward to the knee, the shin back to the heel, the long foot down to the toes.
  for (let k = 0; k < 2; k++) {
    const z = k ? -s.apart : s.apart;
    const tx = P[k ? Q.fh : Q.nh], ty = P[k ? Q.fhy : Q.nhy] + (P[k ? Q.fhy : Q.nhy] > 0.001 ? lift : 0) + s.foot;
    const drawn = clamp((tx - hx) * 1.6, -0.5, 0.35);
    const a = lerp(0.22 - drawn, 1.44, P[Q.flat]) + Math.min(0.9, P[k ? Q.fhy : Q.nhy] * 9);
    const ex = tx - sin(a) * s.heel, ey = ty + cos(a) * s.heel;
    const rx = hx + ax * 0.006, ry = hy - s.a[1] * 0.12;
    bend(rx, ry, ex, ey, s.thigh, s.shin, 1);
    ring(rx, ry, z * 0.75, s.haunch * 1.05, s.haunch * 0.5, c.back, c.flank);
    ring(lerp(rx, jx, 0.55), lerp(ry, jy, 0.55), z * 1.08, s.haunch * 0.92, s.haunch * 0.46, c.flank);
    ring(jx, jy, z * 1.1, s.haunch * 0.55, s.haunch * 0.36, c.flank, c.leg);
    ring(ex, ey, z, s.shank * 0.92, s.shank * 0.75, c.leg);
    ring(tx, ty, z, s.foot, s.foot * 0.95, c.paw);
    ring(tx + s.toes, ty - s.foot * 0.35, z, s.foot * 0.7, s.foot * 0.8, c.paw);
    skin(5, -0.2, 2);
  }
  // Forelegs: the elbow back against the ribs, then straight down.
  for (let k = 0; k < 2; k++) {
    const z = k ? -s.apart * 0.92 : s.apart * 0.92;
    const tx = P[k ? Q.ff : Q.nf], raised = P[k ? Q.ffy : Q.nfy];
    const ty = raised + (raised > 0.001 ? lift : 0) + s.foot;
    const rx = sx + ax * s.blade * 0.3, ry = sy - s.blade * 0.7;
    // A lifted paw hangs back from the wrist.
    const hang = clamp(raised * 22);
    const far = ease((raised - s.upper * 0.7) / (s.upper * 0.9));
    let ex = tx - s.wrist * lerp(0.12, lerp(-0.15, 0.55, far), hang);
    const ey = ty + s.wrist * lerp(1, -0.75, far);
    // (A paw on its way down from the face goes round in front of the shoulder, not through it.)
    const near = (s.upper + s.fore) * 0.45;
    if (Math.abs(ey - ry) < near) ex = Math.max(ex, rx + Math.sqrt(near * near - (ey - ry) ** 2));
    bend(rx, ry, ex, ey, s.upper, s.fore, -1);
    ring(rx, ry, z * 0.8, s.shank * 2.3, s.shank * 1.35, c.flank);
    ring(jx, jy, z, s.shank * 1.35, s.shank * 1.05, c.flank, c.leg);
    ring(ex, ey, z, s.shank * 0.82, s.shank * 0.78, c.leg);
    ring(tx, ty, z, s.foot, s.foot * 0.95, c.paw);
    ring(tx + s.toes * lerp(0.7, 0.5, far), ty - s.foot * lerp(0.35, -0.6, far), z, s.foot * 0.72, s.foot * 0.8, c.paw);
    skin(5, -0.2, 2);
  }
  // The tail, a bone at a time from the root, each turned a little on from the last. It lies on the ground, never in it.
  const NT = s.tail > 0.1 ? 8 : 3;
  let x = hx - ax * s.rump * 0.86, y = hy - ay * s.rump * 0.86 + ax * s.a[0] * 0.6, z = 0;
  for (let i = 0; i < NT; i++) {
    const v = i / (NT - 1);
    const r = lerp(s.tailA, s.tailB, v);
    ring(x, y, z, r, r, v > 0.72 ? c.tip : c.tail);
    const p = P[Q.tail] + P[Q.tailTurn] * v * v * 1.5;
    const w = P[Q.tailYaw] + P[Q.tailYawTurn] * v;
    const d = s.tail / (NT - 1);
    x -= cos(p) * cos(w) * d; y = Math.max(s.tailB, y + sin(p) * d); z += cos(p) * sin(w) * d;
  }
  skin(5, -0.3, 2);
  frame(kx, ky, 0, P[Q.pitch], P[Q.tilt], P[Q.yaw]);
}

const shades = (a: RGB, b: RGB, k: number, v = 1): RGB => mul(mixc(a, b, k), v);
const EYE = { gold: mixc(C.gold, C.sage, 0.35), amber: mixc(C.gold, C.ember, 0.35), pale: C.frost, red: mixc(C.ember, C.rose, 0.4) };

const CATS: Coat[] = [
  // A grey with a white breast; a black with a white breast; a dun one.
  { back: shades(C.dust, C.bone, 0.4, 0.72), flank: shades(C.dust, C.bone, 0.45, 0.85), belly: shades(C.dust, C.bone, 0.7), breast: C.paper, leg: shades(C.dust, C.bone, 0.45, 0.72), paw: C.paper, tail: shades(C.dust, C.bone, 0.35, 0.55), tip: shades(C.dust, C.bone, 0.35, 0.32) },
  { back: shades(C.dust, C.bone, 0.5, 0.17), flank: shades(C.dust, C.bone, 0.5, 0.2), belly: shades(C.dust, C.bone, 0.5, 0.3), breast: C.paper, leg: shades(C.dust, C.bone, 0.5, 0.2), paw: C.paper, tail: shades(C.dust, C.bone, 0.5, 0.19), tip: shades(C.dust, C.bone, 0.5, 0.17) },
  { back: shades(C.brass, C.bone, 0.2, 0.68), flank: shades(C.brass, C.bone, 0.35, 0.78), belly: shades(C.brass, C.bone, 0.7), breast: C.paper, leg: shades(C.brass, C.bone, 0.4, 0.82), paw: C.paper, tail: shades(C.brass, C.bone, 0.2, 0.68), tip: shades(C.brass, C.ink, 0.45) },
];
const RATS: Coat = { back: shades(shades(C.brass, C.dust, 0.45), C.bone, 0.2, 0.55), flank: shades(shades(C.brass, C.dust, 0.4), C.bone, 0.3, 0.68), belly: shades(C.bone, C.brass, 0.15), breast: C.bone, leg: shades(C.rose, C.bone, 0.6, 0.85), paw: shades(C.rose, C.bone, 0.7), tail: shades(C.rose, C.bone, 0.6, 0.85), tip: shades(C.rose, C.bone, 0.6, 0.85) };
const HARES: Coat = { back: shades(C.brass, C.dust, 0.45, 0.75), flank: shades(C.brass, C.bone, 0.3, 0.8), belly: C.bone, breast: shades(C.bone, C.brass, 0.3, 0.95), leg: shades(C.brass, C.bone, 0.3, 0.8), paw: shades(C.bone, C.brass, 0.25, 0.9), tail: C.paper, tip: C.paper };
const EARPINK = shades(C.rose, C.bone, 0.45, 0.6);
const NIGHT = shades(C.ink, C.slate, 0.3);

function cat(b: WildBody, lights: PointLight[]): void {
  pose(b, catPose, b.doing === 'run' ? 0.3 : b.was === 'run' ? 0.45 : 0.55, Q.nf, 4);
  const c = CATS[Math.min(2, Math.floor(b.own * 3))];
  mat = MAT.hair; rim = c === CATS[1] ? 5 : 2.2;
  beast(CAT, c, 0.12, 8);
  // The skull, short in the face.
  ring(-0.045, -0.004, 0, 0.027, 0.029, c.back);
  ring(-0.027, 0.003, 0, 0.041, 0.042, c.back, c.flank);
  ring(0, 0.004, 0, 0.045, 0.048, c.back, c.breast);
  ring(0.023, -0.001, 0, 0.035, 0.039, c.back, c.breast);
  ring(0.036, -0.01, 0, 0.02, 0.024, c.flank, c.breast);
  ring(0.046, -0.012, 0, 0.012, 0.014, c.breast);
  skin(8, 0.1);
  const e = P[Q.ears];
  for (let k = -1; k < 2; k += 2) stick(-0.008, 0.029, k * 0.028, 0.025, -0.012 - 0.035 * e, 0.085 - 0.034 * Math.max(0, e), k * (0.037 + 0.012 * e), 0.002, c.back, c.back, 4, 0.55);
  lampAt(lights, P[Q.headX], P[Q.headY], 0);
  const shut = Math.max(spell(b.t, b.own, 4.7, 0.18), b.doing === 'wash' ? 0.75 * through : 0);
  if (shut < 0.9) for (let k = -1; k < 2; k += 2) eye(0.032, 0.009, k * 0.0325, 0.7, 0.1, k * 0.75, 0.0088 * (1 - 0.6 * shut), EYE.gold, 1.7);
}

function rat(b: WildBody, lights: PointLight[]): void {
  pose(b, ratPose, 0.22, Q.nf, 4);
  mat = MAT.hair; rim = 2.4;
  beast(RAT, RATS, -0.4, 7);
  ring(-0.02, 0, 0, 0.017, 0.016, RATS.back, RATS.belly);
  ring(0.004, 0, 0, 0.0155, 0.015, RATS.back, RATS.belly);
  ring(0.024, -0.004, 0, 0.0095, 0.009, RATS.flank, RATS.belly);
  ring(0.04, -0.007, 0, 0.0042, 0.004, RATS.paw);
  skin(6, -0.1);
  for (let k = -1; k < 2; k += 2) {
    ring(-0.004, 0.011, k * 0.01, 0.004, 0.004, RATS.back);
    ring(-0.008, 0.021, k * 0.016, 0.011, 0.005, EARPINK);
    ring(-0.01, 0.0295, k * 0.018, 0.0055, 0.003, EARPINK);
    skin(5, 0, 2);
  }
  lampAt(lights, P[Q.headX], P[Q.headY], 0);
  for (let k = -1; k < 2; k += 2) eye(0.014, 0.004, k * 0.0125, 0.35, 0.3, k * 0.9, 0.0042, EYE.red, 0.8);
}

function hare(b: WildBody, lights: PointLight[]): void {
  pose(b, harePose, b.doing === 'run' ? 0.25 : 0.42, Q.nf, 4);
  mat = MAT.hair; rim = 1.2;
  beast(HARE, HARES, -0.3, 8);
  ring(-0.046, -0.002, 0, 0.026, 0.024, HARES.back, HARES.breast);
  ring(-0.02, 0.004, 0, 0.038, 0.033, HARES.back, HARES.breast);
  ring(0.012, 0, 0, 0.034, 0.03, HARES.back, HARES.belly);
  ring(0.042, -0.01, 0, 0.024, 0.021, HARES.back, HARES.belly);
  ring(0.06, -0.015, 0, 0.014, 0.014, HARES.flank, HARES.belly);
  skin(7, 0);
  // Ears longer than its face, black at the ends.
  const e = P[Q.ears];
  for (let k = -1; k < 2; k += 2) {
    const a = e + 0.12 + (k < 0 ? 0.1 : 0);
    const s = sin(a), c = cos(a), z = k * (0.1 + 0.12 * (1 - Math.min(1, Math.abs(e))));
    ring(-0.024, 0.03, k * 0.014, 0.009, 0.007, HARES.back);
    ring(-0.024 - s * 0.045, 0.03 + c * 0.045, k * 0.014 + z * 0.05, 0.0165, 0.007, HARES.flank, EARPINK);
    ring(-0.024 - s * 0.09, 0.03 + c * 0.09, k * 0.014 + z * 0.1, 0.0145, 0.006, HARES.flank, EARPINK);
    ring(-0.024 - s * 0.125, 0.03 + c * 0.125, k * 0.014 + z * 0.13, 0.004, 0.003, NIGHT);
    skin(5, 0, 2);
  }
  lampAt(lights, P[Q.headX], P[Q.headY], 0);
  for (let k = -1; k < 2; k += 2) eye(0.0, 0.012, k * 0.0325, 0.3, 0.12, k, 0.0078, EYE.amber, 1.3);
}

// ---------------------------------------------------------------- on two legs and two wings

const enum B { x, y, pitch, headX, headY, nod, turn, open, amp, hold, fan, roll, tuck, nf, nfy, ff, ffy, sweep, brake, puff, cock, tail }

interface Bird {
  /** Down the body from the tail's root to the breast: along, up, half height, half width. */
  body: Array<[number, number, number, number]>;
  /** How high the middle of it stands, and at what slope. */
  stand: number;
  slope: number;
  /** Where its head is from the middle, standing and flying. */
  head: [number, number];
  fly: [number, number];
  /** Neck: where it leaves the body, how thick at each end, how far it goes forward and back on its way (a heron's S). */
  neck: [number, number];
  thick: [number, number];
  ess: number;
  skull: [number, number, number];
  bill: [number, number];
  hip: [number, number];
  thigh: number;
  shank: number;
  apart: number;
  toe: number;
  leg: number;
  /** Feet in the air: tucked (or trailing), and reaching for the ground. */
  away: [number, number];
  shoulder: [number, number, number];
  arm: number;
  hand: number;
  chord: [number, number, number];
  /** How far forward the arm goes and how far back the hand. */
  rake: [number, number];
  /** Loose feathers at the tip: how many and how long. */
  tips: number;
  tipLen: number;
  /** Folded: where it begins and ends along the body, its top and bottom, and where the ends of it lie. */
  fold: [number, number, number, number, number];
  tail: [number, number];
  /** Wingbeats a second, how deep, and how far the wings are held up when still. */
  beat: number;
  deep: number;
  held: number;
  stride: number;
  /** How long it takes to get into the air and out of it. */
  over: number;
}

const CROW: Bird = {
  body: [[-0.125, 0.004, 0.018, 0.02], [-0.085, 0.004, 0.036, 0.036], [-0.03, 0, 0.05, 0.047], [0.03, 0, 0.055, 0.05], [0.075, 0.008, 0.045, 0.042]],
  stand: 0.165, slope: 0.32, head: [0.112, 0.098], fly: [0.135, 0.012], neck: [0.09, 0.022], thick: [0.034, 0.03], ess: 0, skull: [0.036, 0.034, 0.031], bill: [0.058, 0.0145],
  hip: [-0.005, -0.032], thigh: 0.065, shank: 0.082, apart: 0.026, toe: 0.034, leg: 0.0052, away: [-0.1, -0.03],
  shoulder: [0.055, 0.026, 0.03], arm: 0.17, hand: 0.17, chord: [0.15, 0.16, 0.095], rake: [0.12, 0.16], tips: 5, tipLen: 0.13, fold: [0.07, -0.2, 0.042, -0.036, 0.018],
  tail: [0.135, 0.032], beat: 3.9, deep: 0.62, held: 0.1, stride: 0.26, over: 0.3,
};
const GULL: Bird = {
  body: [[-0.14, 0.006, 0.018, 0.02], [-0.09, 0.002, 0.04, 0.04], [-0.03, 0, 0.056, 0.052], [0.04, 0, 0.06, 0.054], [0.09, 0.008, 0.048, 0.044]],
  stand: 0.175, slope: 0.14, head: [0.13, 0.108], fly: [0.17, 0.012], neck: [0.105, 0.026], thick: [0.037, 0.032], ess: 0, skull: [0.036, 0.032, 0.03], bill: [0.05, 0.0105],
  hip: [0, -0.036], thigh: 0.062, shank: 0.082, apart: 0.028, toe: 0.036, leg: 0.0054, away: [-0.13, -0.02],
  shoulder: [0.06, 0.03, 0.034], arm: 0.26, hand: 0.36, chord: [0.13, 0.13, 0.085], rake: [0.38, 0.42], tips: 0, tipLen: 0, fold: [0.085, -0.255, 0.048, -0.022, 0.034],
  tail: [0.1, 0.034], beat: 2.7, deep: 0.55, held: 0.13, stride: 0.26, over: 0.36,
};
const HERON: Bird = {
  body: [[-0.19, 0, 0.022, 0.024], [-0.13, 0.002, 0.05, 0.046], [-0.04, 0, 0.076, 0.064], [0.05, 0, 0.078, 0.062], [0.12, 0.012, 0.05, 0.044]],
  stand: 0.5, slope: 0.36, head: [0.17, 0.4], fly: [0.2, 0.06], neck: [0.13, 0.024], thick: [0.034, 0.0185], ess: 1, skull: [0.04, 0.023, 0.02], bill: [0.125, 0.012],
  hip: [-0.03, -0.05], thigh: 0.24, shank: 0.255, apart: 0.034, toe: 0.062, leg: 0.0074, away: [-0.525, -0.03],
  shoulder: [0.08, 0.035, 0.042], arm: 0.38, hand: 0.27, chord: [0.27, 0.29, 0.16], rake: [0.12, 0.2], tips: 5, tipLen: 0.2, fold: [0.115, -0.25, 0.066, -0.04, -0.03],
  tail: [0.12, 0.045], beat: 2.1, deep: 0.55, held: 0.0, stride: 0.56, over: 0.75,
};
const PIGEON: Bird = {
  body: [[-0.095, 0.004, 0.015, 0.018], [-0.06, 0, 0.033, 0.034], [-0.015, 0, 0.047, 0.043], [0.03, 0, 0.052, 0.045], [0.066, 0.008, 0.041, 0.037]],
  stand: 0.112, slope: 0.3, head: [0.085, 0.092], fly: [0.115, 0.018], neck: [0.074, 0.024], thick: [0.031, 0.0215], ess: 0, skull: [0.024, 0.0225, 0.021], bill: [0.023, 0.006],
  hip: [-0.005, -0.03], thigh: 0.042, shank: 0.042, apart: 0.022, toe: 0.025, leg: 0.0048, away: [-0.075, -0.026],
  shoulder: [0.045, 0.024, 0.028], arm: 0.12, hand: 0.18, chord: [0.115, 0.11, 0.065], rake: [0.25, 0.42], tips: 0, tipLen: 0, fold: [0.058, -0.155, 0.038, -0.032, 0.012],
  tail: [0.105, 0.032], beat: 6.2, deep: 0.85, held: 0.24, stride: 0.17, over: 0.24,
};
const OWL: Bird = {
  body: [[-0.11, 0.004, 0.02, 0.026], [-0.075, 0, 0.044, 0.048], [-0.015, 0, 0.06, 0.06], [0.045, 0, 0.062, 0.062], [0.085, 0, 0.052, 0.055]],
  stand: 0.162, slope: 1.1, head: [0.052, 0.158], fly: [0.12, 0.018], neck: [0.09, 0], thick: [0.05, 0.05], ess: 0, skull: [0.05, 0.052, 0.054], bill: [0.014, 0.008],
  hip: [-0.02, -0.035], thigh: 0.05, shank: 0.055, apart: 0.026, toe: 0.026, leg: 0.0085, away: [-0.1, -0.03],
  shoulder: [0.055, 0.03, 0.038], arm: 0.21, hand: 0.2, chord: [0.19, 0.205, 0.12], rake: [0.14, 0.12], tips: 4, tipLen: 0.1, fold: [0.07, -0.18, 0.05, -0.034, 0.016],
  tail: [0.075, 0.04], beat: 3.0, deep: 0.62, held: 0.16, stride: 0.16, over: 0.4,
};
const WADER: Bird = {
  body: [[-0.062, 0.002, 0.009, 0.011], [-0.04, 0, 0.021, 0.02], [-0.008, 0, 0.029, 0.026], [0.022, 0, 0.03, 0.026], [0.044, 0.005, 0.022, 0.02]],
  stand: 0.092, slope: 0.16, head: [0.062, 0.05], fly: [0.075, 0.006], neck: [0.05, 0.014], thick: [0.0165, 0.0135], ess: 0, skull: [0.0175, 0.0155, 0.0145], bill: [0.046, 0.0034],
  hip: [-0.004, -0.018], thigh: 0.042, shank: 0.046, apart: 0.012, toe: 0.015, leg: 0.0028, away: [-0.075, -0.008],
  shoulder: [0.03, 0.014, 0.016], arm: 0.07, hand: 0.13, chord: [0.062, 0.06, 0.034], rake: [0.3, 0.55], tips: 0, tipLen: 0, fold: [0.036, -0.094, 0.026, -0.014, 0.01],
  tail: [0.04, 0.012], beat: 7.2, deep: 0.75, held: 0.05, stride: 0.115, over: 0.22,
};

/** Which bird is being posed. */
let bird: Bird = CROW;
const birdPose: Poser = (b, d, o) => {
  const { t, own } = b;
  const s = bird;
  const g = b.gone / size;
  const breath = sin(t * 2.4 + own * 9);
  o[B.x] = 0; o[B.y] = s.stand + breath * 0.0006; o[B.pitch] = s.slope;
  o[B.headX] = s.head[0]; o[B.headY] = s.head[1]; o[B.hold] = s.held;
  // It stands with its feet under its weight.
  const under = s === HERON ? -0.04 : s === OWL ? 0.012 : 0.012;
  o[B.nf] = under + s.toe * 0.12; o[B.ff] = under - s.toe * 0.22;
  const small = s === WADER;
  switch (d) {
    case 'walk':
    case 'run': {
      const L = s.stride * (d === 'run' ? (small ? 1.25 : 1.5) : 1);
      const c = g / L;
      const duty = d === 'run' ? 0.42 : 0.62;
      const lift = s === HERON ? 0.12 : s.shank * (small ? 0.35 : 0.32);
      step(c, duty, L, lift); o[B.nf] = under + footX; o[B.nfy] = footY;
      step(c + 0.5, duty, L, lift); o[B.ff] = under + footX; o[B.ffy] = footY;
      const beat = cos((c - duty * 0.5) * 2 * TAU);
      o[B.y] = s.stand * (d === 'run' ? 0.95 : 0.985) + s.stand * 0.022 * beat;
      if (s === CROW || s === GULL) o[B.roll] = 0.07 * sin((c - duty * 0.25) * TAU);
      if (s === PIGEON || s === HERON || s === CROW) {
        // The head is left where it is while the body goes on under it, and then thrown forward: once to a step.
        const h = frac(c * 2 + 0.1);
        const hold = s === CROW ? 0.45 : s === HERON ? 0.55 : 0.85;
        const back = h < 0.68 ? 0.5 - h / 0.68 : -0.5 + ease((h - 0.68) / 0.32);
        o[B.headX] += back * L * 0.5 * hold * 0.68;
        o[B.headY] -= Math.abs(back) * s.head[1] * 0.05;
      }
      if (d === 'run') { o[B.pitch] = s.slope * 0.5; o[B.headX] += s.head[0] * 0.12; o[B.headY] -= s.head[1] * 0.14; }
      break;
    }
    case 'hop': {
      const c = frac(g / (s.stride * 1.1));
      const u = clamp((c - 0.28) / 0.6);
      const up = 4 * u * (1 - u) * s.stand * 0.3;
      const crouch = s.stand * 0.12 * ease(1 - Math.abs(c - 0.14) / 0.14);
      const L = s.stride * 1.1;
      const f = c < 0.28 ? 0.2 * L - c * L : c > 0.88 ? 0.2 * L - (c - 1) * L : lerp(-0.08 * L, 0.32 * L, ease(u));
      o[B.nf] = under + f; o[B.ff] = under + f - 0.012; o[B.nfy] = up; o[B.ffy] = up;
      o[B.y] = s.stand + up * 1.1 - crouch; o[B.pitch] = s.slope + 0.12 * (1 - 2 * c); o[B.open] = 0.04 * u;
      break;
    }
    case 'peck': {
      if (s === OWL) {
        // It eats what it holds under its foot.
        o[B.pitch] = 0.85; o[B.headX] = 0.11; o[B.headY] = 0.115 + 0.008 * sin(t * 7); o[B.nod] = -0.8 + 0.12 * sin(t * 7); o[B.turn] = 0.4;
        break;
      }
      // Down, a quick stab or two, and up again to see who is coming.
      const every = small ? 1.3 : s === HERON ? 5.5 : 2.6;
      const u = frac(t / every + own * 5) * every;
      const down = s === HERON ? ease((u - 3.2) * 6) * ease((4.4 - u) * 3) : ease(u * 5) * ease((every * 0.72 - u) * 6);
      const jab = small ? Math.max(0, sin(t * TAU * 5)) : Math.max(0, sin(t * TAU * 2.7));
      const low = -s.stand + s.bill[0] * 0.75 + s.skull[1] * 0.4;
      o[B.pitch] = lerp(s.slope, s === HERON ? 0.05 : -0.38, down);
      o[B.y] = s.stand * lerp(1, s === HERON ? 0.96 : 0.93, down);
      o[B.headX] = lerp(s.head[0], s === HERON ? 0.36 : s.head[0] * 1.32, down);
      o[B.headY] = lerp(s.head[1], low + s.stand * (0.07 + 0.09 * (1 - jab)), down);
      o[B.nod] = lerp(s === HERON ? -0.3 : 0, small ? -1.2 : -1.05, down);
      o[B.turn] = 0.5 * darts(t, own, 0.8) * (1 - down);
      o[B.cock] = 0.12 * down;
      break;
    }
    case 'look': {
      if (s === OWL) { o[B.turn] = 0.95 + 0.85 * darts(t, own, 2.3); o[B.roll] = 0.02 * sin(t); break; }
      o[B.turn] = 0.35 + 0.95 * darts(t, own, s === HERON ? 2.4 : 0.85);
      o[B.nod] = 0.12 * darts(t, own + 0.5, 0.85); o[B.headY] *= 1.1; o[B.pitch] = s.slope + 0.06;
      o[B.cock] = 0.05 * darts(t, own + 0.2, 1.1);
      break;
    }
    case 'wash': {
      // Its bill in its own shoulder feathers.
      const q = sin(t * TAU * 2.2) * spell(t, own, 1.9, 1.3);
      o[B.turn] = s === OWL ? 1.1 : 2.35 + 0.1 * q; o[B.nod] = -0.75 + 0.14 * q;
      o[B.headX] = s.head[0] * (s === HERON ? 0.6 : 0.62); o[B.headY] = s.head[1] * (s === HERON ? 0.62 : 0.82) + 0.004 * q; o[B.puff] = 0.12; o[B.open] = 0.07;
      break;
    }
    case 'sit': {
      // Down on its breast with its neck drawn in.
      o[B.y] = s === HERON ? s.stand * 0.97 : s === OWL ? s.stand * 0.9 : s.stand * 0.56; o[B.puff] = 0.14; o[B.pitch] = s === HERON ? 0.75 : s === OWL ? s.slope : s.slope * 0.6;
      o[B.headX] = s === HERON ? 0.1 : s.head[0] * 0.92; o[B.headY] = s === HERON ? 0.16 : s.head[1] * 0.8; o[B.turn] = 0.25 * darts(t, own, 3.3);
      if (s === HERON) { o[B.ff] = under - 0.01; o[B.nf] = 0.05; o[B.nfy] = 0.24; }
      break;
    }
    case 'rise':
    case 'fly':
    case 'glide': {
      const up = Math.atan2(b.climb, Math.max(0.6, Math.abs(b.speed)));
      const lifts = d === 'rise';
      o[B.x] = 0; o[B.y] = 0; o[B.open] = 1;
      o[B.amp] = d === 'glide' ? 0 : lifts ? 1.3 : clamp(0.85 + b.climb * 0.25, 0.7, 1.15);
      o[B.pitch] = d === 'glide' ? clamp(up * 0.5, -0.35, 0.2) : lifts ? clamp(0.4 + up * 0.35, 0.3, 0.8) : clamp(0.05 + up * 0.5, -0.25, 0.5);
      o[B.headX] = s.fly[0]; o[B.headY] = s.fly[1] + 0.35 * Math.max(0, o[B.pitch]) * s.fly[0];
      o[B.hold] = d === 'glide' ? s.held : s.held * 0.5;
      // It rides the air a little to one side and then the other, and so shows its wings.
      o[B.roll] = (d === 'glide' ? 0.22 : 0.12) * sin(t * 0.7 + own * 20) + (d === 'glide' ? 0.3 : 0.12);
      o[B.fan] = lifts ? 0.9 : d === 'glide' ? 0.45 : 0.15;
      const k = lifts ? ease(age * 2.2 - 0.3) : 1;
      o[B.nf] = lerp(0.0, s.away[0], k); o[B.nfy] = lerp(-s.stand * 0.92, s.away[1], k); o[B.ff] = lerp(-0.012, s.away[0], k); o[B.ffy] = lerp(-s.stand * 0.9, s.away[1], k);
      if (s === HERON) {
        // (So long a leg is swung back behind it, not folded up under it.)
        const a = k * 1.52, l = lerp(s.stand * 0.92, -s.away[0], k);
        o[B.nf] = o[B.ff] = -sin(a) * l; o[B.nfy] = o[B.ffy] = -cos(a) * l;
      }
      o[B.tuck] = k; o[B.sweep] = d === 'glide' ? 0.1 : 0;
      break;
    }
    case 'land': {
      // Standing on the air: the body thrown up, the wings and tail spread against it, the feet out in front.
      const k = ease(age * 1.6);
      o[B.x] = -0.25 * s.stand; o[B.y] = s.stand * 1.12; o[B.pitch] = lerp(0.2, 0.62, k); o[B.roll] = 0.3 * k; o[B.open] = 1; o[B.amp] = 0.75; o[B.brake] = k; o[B.hold] = s.held + 0.42;
      o[B.headX] = s.fly[0] * 0.9; o[B.headY] = s === HERON ? 0.16 : s.head[1] * 0.75; o[B.fan] = 1;
      o[B.nf] = s.toe * 0.5; o[B.ff] = s.toe * 0.1; o[B.nfy] = 0.004; o[B.ffy] = 0.01; o[B.tuck] = 0.28; o[B.tail] = -0.12;
      break;
    }
    default:
      // Standing about: a glance, and a shuffle of the wings now and then.
      o[B.turn] = s === OWL ? 0.95 + 0.5 * darts(t, own, 4.1) : 0.45 * darts(t, own, 1.7);
      o[B.nod] = s === HERON ? -0.12 : 0.05 * darts(t, own + 0.3, 1.7);
      o[B.open] = 0.05 * spell(t, own, 6.3, 0.5); o[B.puff] = 0.05 * spell(t, own, 6.3, 0.7);
  }
};

interface Plumage {
  back: RGB;
  breast: RGB;
  belly: RGB;
  head: RGB;
  chin: RGB;
  neck: RGB;
  bill: RGB;
  billTip: RGB;
  leg: RGB;
  wing: RGB;
  edge: RGB;
  under: RGB;
  underEdge: RGB;
  tip: RGB;
  tail: RGB;
  tailTip: RGB;
  /** A bar across the folded wing. */
  bar: RGB;
}
const same = (c: RGB): Omit<Plumage, 'bill' | 'billTip' | 'leg'> => ({ back: c, breast: c, belly: c, head: c, chin: c, neck: c, wing: c, edge: c, under: c, underEdge: c, tip: c, tail: c, tailTip: c, bar: c });
/** Black that is not blue: bone, burnt. */
const SOOT = shades(C.dust, C.bone, 0.5, 0.17);
const JET = SOOT;
const PLUME = {
  crow: { ...same(JET), breast: mul(SOOT, 1.15), neck: shades(C.plum, C.dust, 0.5, 0.3), head: mul(SOOT, 1.2), wing: shades(C.dust, C.bone, 0.3, 0.27), edge: mul(SOOT, 0.55), under: shades(C.dust, C.bone, 0.3, 0.24), underEdge: shades(C.dust, C.bone, 0.3, 0.32), tip: mul(SOOT, 0.8), bar: mul(SOOT, 0.8), bill: mul(SOOT, 1.6), billTip: SOOT, leg: mul(SOOT, 1.1) } as Plumage,
  gull: { ...same(mul(C.paper, 0.82)), wing: shades(C.dust, C.bone, 0.35, 0.85), back: shades(C.dust, C.bone, 0.45, 0.85), edge: mul(C.bone, 0.8), under: mul(C.bone, 0.55), underEdge: mul(C.bone, 0.7), tip: SOOT, bar: mul(C.bone, 0.8), bill: C.gold, billTip: C.ember, leg: shades(C.gold, C.rose, 0.4, 0.85) } as Plumage,
  heron: { ...same(shades(C.dust, C.bone, 0.4, 0.85)), breast: C.bone, belly: shades(C.dust, C.bone, 0.5), head: C.paper, chin: C.paper, neck: C.bone, wing: shades(C.dust, C.bone, 0.38, 0.8), edge: shades(C.dust, C.bone, 0.2, 0.4), under: shades(C.dust, C.bone, 0.4, 0.7), underEdge: shades(C.dust, C.bone, 0.2, 0.4), tip: mul(SOOT, 1.2), tail: shades(C.dust, C.slate, 0.4), tailTip: shades(C.dust, C.slate, 0.5), bar: shades(C.dust, C.bone, 0.6), bill: C.brass, billTip: C.gold, leg: shades(C.brass, C.dust, 0.4, 0.85) } as Plumage,
  pigeon: { ...same(shades(C.dust, C.slate, 0.3)), breast: shades(C.plum, C.dust, 0.35, 1.0), belly: shades(C.dust, C.bone, 0.2), head: shades(C.dust, C.slate, 0.4, 0.9), chin: shades(C.dust, C.slate, 0.2), neck: shades(C.teal, C.plum, 0.4, 0.9), wing: shades(C.dust, C.bone, 0.3), edge: shades(C.dust, C.slate, 0.45), under: shades(C.bone, C.dust, 0.35, 0.55), underEdge: shades(C.dust, C.bone, 0.3, 0.7), tip: shades(C.slate, C.ink, 0.35), tail: shades(C.dust, C.slate, 0.35), tailTip: shades(C.slate, C.ink, 0.5), bar: NIGHT, bill: shades(C.dust, C.bone, 0.5), billTip: shades(C.dust, C.slate, 0.4), leg: shades(C.rose, C.ember, 0.3, 0.9) } as Plumage,
  owl: { ...same(shades(C.brass, C.dust, 0.35, 0.9)), breast: C.paper, belly: C.paper, head: shades(C.brass, C.bone, 0.35, 0.9), chin: C.paper, neck: shades(C.brass, C.bone, 0.5), wing: shades(C.brass, C.bone, 0.25, 0.85), edge: shades(C.brass, C.dust, 0.3, 0.7), under: mul(C.paper, 0.6), underEdge: mul(C.bone, 0.55), tip: shades(C.brass, C.dust, 0.35, 0.6), tail: shades(C.brass, C.bone, 0.3, 0.8), tailTip: shades(C.brass, C.dust, 0.3, 0.6), bar: shades(C.brass, C.dust, 0.5, 0.6), bill: C.bone, billTip: C.dust, leg: C.bone } as Plumage,
  wader: { ...same(shades(C.brass, C.dust, 0.55, 0.65)), breast: shades(C.brass, C.bone, 0.6, 0.9), belly: C.paper, head: shades(C.brass, C.dust, 0.5, 0.7), chin: C.bone, neck: shades(C.brass, C.bone, 0.5, 0.8), wing: shades(C.brass, C.dust, 0.55, 0.6), edge: C.bone, under: mul(C.paper, 0.6), underEdge: mul(C.bone, 0.6), tip: SOOT, tail: shades(C.bone, C.dust, 0.3), tailTip: shades(C.slate, C.ink, 0.3), bar: C.bone, bill: shades(C.slate, C.ink, 0.35), billTip: NIGHT, leg: shades(C.ember, C.brass, 0.5, 0.8) } as Plumage,
};

/** One wing, folded along its side or spread on its bones or on the way between. `z` is 1 for the near one. */
function wing(s: Bird, c: Plumage, z: number, beat: number): void {
  const o = clamp(P[B.open]);
  const amp = P[B.amp], brake = P[B.brake];
  // The arm leads, the hand follows it round; coming up, the wrist gives and the hand is drawn in.
  const down = sin(beat);
  const a = P[B.hold] + amp * s.deep * (cos(beat) + 0.12);
  const flex = amp * Math.max(0, -down);
  const h = a * 0.55 + amp * s.deep * 0.85 * cos(beat - 0.75) - 0.42 * flex - (1 - amp) * s.held * 0.4;
  const fwd = s.rake[0] * (1 - 0.3 * flex) + 0.15 * brake;
  const back = s.rake[1] + 0.75 * flex + P[B.sweep] - 0.25 * brake;
  const ca = cos(a), sa = sin(a), ch = cos(h), sh = sin(h);
  const wrX = s.shoulder[0] + s.arm * fwd, wrY = s.shoulder[1] + s.arm * sa * (1 - 0.15 * flex), wrZ = s.shoulder[2] + s.arm * ca * (1 - 0.22 * flex);
  const inX = 1 / Math.sqrt(1 + back * back);
  const hand = s.hand * inX;
  // The back edge gives to the air: up on the way down, down on the way up. Braking, the whole wing is stood up to it.
  const give = amp * down * 0.3 - brake * 0.75;
  const nRow = 7;
  for (let i = 0; i < nRow; i++) {
    let x: number, y: number, q: number, ck: number, lag: number;
    if (i < 3) {
      const u = i / 2;
      x = lerp(s.shoulder[0], wrX, u); y = lerp(s.shoulder[1], wrY, u); q = lerp(s.shoulder[2], wrZ, u);
      ck = lerp(s.chord[0], s.chord[1], u); lag = give * (0.35 + 0.45 * u);
    } else {
      const u = (i - 2) / 4;
      x = wrX - hand * back * u; y = wrY + hand * sh * u; q = wrZ + hand * ch * u;
      const full = s.tips ? lerp(s.chord[1], s.chord[2], u * u) : lerp(s.chord[1], s.chord[2], u) * Math.sqrt(1 - u * u * 0.97);
      ck = full; lag = give * (0.8 + 0.5 * u);
    }
    let x2 = x - ck * cos(lag), y2 = y + ck * sin(lag) - ck * 0.05, q2 = q - (i > 3 ? ck * 0.12 : 0);
    let xm = (x + x2) * 0.5 + ck * 0.08, ym = (y + y2) * 0.5 + ck * 0.07, qm = (q + q2) * 0.5;
    if (o < 1) {
      // Folded: laid down the side from the breast to past the tail's root, broad at the shoulder, narrow at the end.
      const v = i / (nRow - 1);
      const [f0, f1, top, low, end] = s.fold;
      const fx = lerp(f0, f1, v);
      const wd = s.body[2][3] * (1 + P[B.puff]);
      const round = Math.sqrt(Math.max(0, 1 - ((v - 0.32) / 0.75) ** 2));
      const half = (top - low) * 0.5 * lerp(Math.min(1, 0.45 + v * 3), 0.22, ease((v - 0.35) / 0.65));
      const mid = lerp((top + low) * 0.5, end, ease(v));
      const out = lerp(wd * 0.62, wd * 0.95, round) * lerp(1, 0.35, v * v) + 0.004;
      x = lerp(fx, x, o); y = lerp(mid + half, y, o); q = lerp(out * 0.72, q, o);
      xm = lerp(fx - 0.004, xm, o); ym = lerp(mid + half * 0.1, ym, o); qm = lerp(out * 1.08, qm, o);
      x2 = lerp(fx - 0.012, x2, o); y2 = lerp(mid - half, y2, o); q2 = lerp(out * 0.9, q2, o);
    }
    const dk = i > 4 || (o < 0.5 && i > 4);
    const barred = o < 0.5 && (i === 3 || i === 4) && c.bar !== c.wing;
    row(x, y, q * z, xm, ym, qm * z, x2, y2, q2 * z, dk ? c.tip : i > 3 ? softened(c) : c.wing, dk ? c.tip : barred ? c.bar : c.edge, dk && !s.tips ? c.tip : c.under, dk ? c.tip : c.underEdge);
  }
  // Loose feathers, spread at the end like fingers, bending up under the weight.
  const tipO = nRow - 1;
  const tx = wx[tipO * 3], ty = wy[tipO * 3], tz = wz[tipO * 3], ux = wx[tipO * 3 + 2], uy = wy[tipO * 3 + 2], uz = wz[tipO * 3 + 2];
  sail(z, o < 0.5);
  if (s.tips && o > 0.3) {
    const L = s.tipLen * ease((o - 0.3) / 0.7);
    const curl = 0.16 + amp * 0.35 * down - 0.2 * flex;
    for (let k = 0; k < s.tips; k++) {
      const v = k / (s.tips - 1);
      const g = back * 0.55 - 0.18 + v * 1.15;
      const x = lerp(tx, ux, v * 0.95) - 0.004, y = lerp(ty, uy, v * 0.95), q = lerp(tz, uz, v * 0.95);
      const l = L * (1 - 0.3 * v * v) * (k === 0 ? 0.86 : 1);
      const cg = cos(g), sg = sin(g);
      blade(x, y, q, x - sg * l, y + (sh + curl) * l * cg, q + z * cg * l * ch, s.chord[2] * 0.15, s.chord[2] * 0.07, cg, 0, z * sg, c.tip, c.tip);
    }
  }
}
/** (Halfway from the wing's own colour to its tip's.) */
const halfway = new Map<Plumage, RGB>();
function softened(c: Plumage): RGB {
  let r = halfway.get(c);
  if (!r) halfway.set(c, (r = mixc(c.wing, c.tip, 0.35)));
  return r;
}

function fowl(b: WildBody, lights: PointLight[], s: Bird, c: Plumage, wind: number): void {
  bird = s;
  const air = b.doing === 'rise' || b.doing === 'fly' || b.doing === 'glide' || b.doing === 'land' || b.was === 'rise' || b.was === 'fly' || b.was === 'glide' || b.was === 'land';
  pose(b, birdPose, air ? s.over : s === HERON ? 0.5 : s === OWL ? 0.35 : 0.2, B.nf, 2);
  const beat = (b.t * s.beat + b.own * 3) * TAU;
  // Borne up by each stroke down.
  const heave = -P[B.amp] * s.arm * 0.09 * cos(beat - 0.5);
  const x = P[B.x], y = P[B.y] + heave;
  const pitch = P[B.pitch] + P[B.amp] * 0.05 * sin(beat);
  const roll = P[B.roll] + (P[B.open] > 0.5 ? clamp(wind, -1, 1) * 0.05 : 0);
  frame(x, y, 0, pitch, roll);
  const puff = 1 + P[B.puff];
  const nb = s.body.length;
  // The body, the neck out of it, and on into the skull: one skin.
  for (let i = 0; i < nb; i++) {
    const q = s.body[i];
    ring(q[0], q[1], 0, q[2] * puff, q[3] * puff, i > nb - 2 ? c.neck : c.back, i > 2 ? c.breast : c.belly);
  }
  // The head is carried level whatever the body does: back into the body's own space.
  const cp = cos(pitch), sp = sin(pitch);
  const gx = P[B.headX], gy = P[B.headY] - heave * 0.6;
  const hx = gx * cp + gy * sp, hy = -gx * sp + gy * cp;
  const nx = s.neck[0], ny = s.neck[1];
  if (s.ess) {
    // Out and up, back over itself, and forward to the skull.
    const d = Math.sqrt((hx - nx) ** 2 + (hy - ny) ** 2);
    const slack = clamp((0.44 - d) * 1.5 + 0.12, 0.1, 0.6);
    const x1 = nx + 0.11 - slack * 0.03, y1 = ny + 0.03 - slack * 0.2, x2 = hx - 0.13 - slack * 0.26, y2 = hy + 0.0 - slack * 0.1;
    for (let i = 1; i <= 7; i++) {
      const u = i / 7, v = 1 - u;
      const k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u;
      const r = lerp(s.thick[0], s.thick[1], ease(u * 1.5));
      ring(k0 * nx + k1 * x1 + k2 * x2 + k3 * hx, k0 * ny + k1 * y1 + k2 * y2 + k3 * hy, 0, r, r * 0.9, c.neck, c.breast);
    }
  } else {
    ring(lerp(nx, hx, 0.42), lerp(ny, hy, 0.45), 0, s.thick[0] * puff, s.thick[0] * 0.96 * puff, c.neck, c.breast);
    ring(lerp(nx, hx, 0.85), lerp(ny, hy, 0.88), 0, s.thick[1], s.thick[1], c.head, c.chin);
  }
  skin(8, s === GULL ? -0.05 : s === OWL ? 0.3 : s === WADER ? 0.1 : -0.2, 3);
  wing(s, c, 1, beat);
  wing(s, c, -1, beat);
  // The tail: a few long feathers, shut like a fan or open.
  const fan = P[B.fan], drop = P[B.tail] - 0.1 + P[B.cock] * 2;
  const rx = s.body[0][0], ry = s.body[0][1];
  for (let k = -2; k <= 2; k++) {
    const g = k * (0.05 + 0.17 * fan);
    const l = s.tail[0] * (1 - 0.05 * Math.abs(k));
    blade(rx + 0.012, ry + 0.004 - Math.abs(k) * 0.003, k * 0.004, rx - cos(g) * l, ry + sin(drop) * l - Math.abs(k) * (0.004 + 0.006 * (1 - fan)), k * 0.004 + sin(g) * l, s.tail[1] * 0.35, s.tail[1] * (0.4 + 0.1 * fan), 0, 0.5, 0.86, c.tail, c.tailTip);
  }
  // Legs: what looks like a knee bent backwards is its heel.
  home();
  const hpx = x + s.hip[0] * cp - s.hip[1] * sp, hpy = y + s.hip[0] * sp + s.hip[1] * cp;
  const tuck = P[B.tuck];
  const wasRim = rim;
  rim *= 0.6;
  for (let k = 0; k < 2; k++) {
    const z = k ? -s.apart : s.apart;
    const fx = P[k ? B.ff : B.nf], fy = P[k ? B.ffy : B.nfy] + s.leg;
    bend(hpx, hpy, fx, fy, s.thigh, s.shank, -1);
    ring(hpx, hpy, z * 0.8, s.leg * 3.2, s.leg * 2.6, c.belly);
    ring(lerp(hpx, jx, 0.62), lerp(hpy, jy, 0.62), z * 0.95, s.leg * 1.7, s.leg * 1.5, s === OWL ? c.belly : c.leg, c.leg);
    ring(jx, jy, z, s.leg * 1.15, s.leg * 1.1, c.leg);
    ring(fx, fy, z, s.leg, s.leg, c.leg);
    skin(4, 0, 0);
    // Three toes before and one behind; shut and trailing in the air, spread to land.
    const lifted = clamp(P[k ? B.ffy : B.nfy] / (s.shank * 0.3)) * (1 - tuck);
    const tp = lerp(-0.12 - 0.9 * lifted, s.away[0] < -0.3 ? -3.0 : -2.7, tuck > 0.5 ? (tuck - 0.5) * 2 : 0) + (tuck > 0 && tuck <= 0.5 ? 0.5 * tuck : 0);
    for (let j = -1; j <= 1; j++) {
      const w = j * 0.5 * (1 - 0.7 * lifted) * (tuck > 0.6 ? 0.2 : 1);
      stick(fx, fy, z, s.leg * 0.95, fx + cos(tp) * cos(w) * s.toe, Math.max(tuck > 0.1 ? -9 : s.leg * 0.4, fy + sin(tp) * s.toe), z + sin(w) * s.toe, s.leg * 0.55, c.leg, c.leg, 3);
    }
    stick(fx, fy, z, s.leg * 0.8, fx - cos(tp) * s.toe * 0.5, fy - sin(tp) * s.toe * 0.5 - s.leg * 0.4, z, s.leg * 0.4, c.leg, c.leg, 3);
    if (s === GULL && tuck < 0.6) blade(fx, fy, z, fx + cos(tp) * s.toe * 0.9, fy + sin(tp) * s.toe * 0.9 - 0.001, z, 0.001, s.toe * 0.45, 0, 0, 1, c.leg, c.leg);
  }
  rim = wasRim;

  // The skull and the bill.
  frame(x + gx, y + gy, 0, P[B.nod] + (s.ess ? -0.1 : 0), 0, P[B.turn]);
  const [kl, kh, kw] = s.skull;
  const owl = s === OWL;
  if (owl) {
    // A round head and a flat pale face, dished about the eyes.
    ring(-kl * 0.95, 0.002, 0, kh * 0.45, kw * 0.5, c.head);
    ring(-kl * 0.45, 0.004, 0, kh * 0.95, kw * 0.96, c.head);
    ring(kl * 0.15, 0.002, 0, kh * 1.06, kw * 1.08, c.head, c.neck);
    ring(kl * 0.52, 0, 0, kh * 0.98, kw * 1.02, c.tip, c.tip);
    skin(9, -0.3, 1);
    const fine = gs;
    gs *= 0.6; mat = MAT.wax;
    ring(kl * 0.5, 0, 0, kh * 0.95, kw * 0.99, c.tip);
    ring(kl * 0.6, 0, 0, kh * 0.84, kw * 0.88, c.chin);
    ring(kl * 0.64, 0, 0, kh * 0.3, kw * 0.34, c.chin);
    skin(9, -0.3, 2);
    gs = fine; mat = MAT.leaf;
    ring(kl * 0.5, 0.004, 0, 0.011, 0.006, c.bill);
    ring(kl * 0.82, -0.012, 0, 0.006, 0.004, c.bill);
    ring(kl * 0.72, -0.026, 0, 0.002, 0.002, c.billTip);
    skin(4, 0, 2);
  } else {
    ring(-kl * 1.05, -kh * 0.1, 0, kh * 0.55, kw * 0.55, c.head, c.chin);
    ring(-kl * 0.5, 0, 0, kh * 0.95, kw * 0.95, c.head, c.chin);
    ring(kl * 0.15, 0.001, 0, kh, kw, c.head, c.chin);
    ring(kl * 0.72, -kh * 0.1, 0, kh * 0.7, kw * 0.7, c.head, c.chin);
    ring(kl * 1.05, -kh * 0.22, 0, s.bill[1], s.bill[1] * 0.8, c.head, c.bill);
    skin(7, 0.05);
    const bl = s.bill[0];
    const hook = s === CROW ? 0.2 : s === GULL ? 0.16 : slight(s) ? 0.1 : 0.04;
    ring(kl * 0.92, -kh * 0.2, 0, s.bill[1], s.bill[1] * 0.72, c.bill);
    ring(kl * 0.92 + bl * 0.6, -kh * 0.22 - bl * hook * 0.18, 0, s.bill[1] * (s === CROW || s === GULL ? 0.82 : 0.6), s.bill[1] * 0.5, c.bill);
    ring(kl * 0.92 + bl, -kh * 0.22 - bl * hook, 0, s.bill[1] * 0.16, s.bill[1] * 0.14, c.billTip);
    skin(5, 0, 2);
  }
  if (s === HERON) {
    // The black stroke behind the eye, and the plume it runs out into.
    const lean = clamp(-wind * b.face * 0.3, -0.4, 0.4);
    for (let k = -1; k < 2; k += 2) blade(kl * 0.4, kh * 0.55, k * kw * 0.72, -kl * 1.0, kh * 0.5, k * kw * 0.72, 0.004, 0.0075, 0, 1, k * -0.2, NIGHT, NIGHT);
    blade(-kl * 0.8, kh * 0.45, 0, -kl * 2.9, -kh * 0.9 + lean * 0.02, 0.004 + lean * 0.01, 0.006, 0.0015, 0, 1, 0, NIGHT, NIGHT);
    // Its breast plumes.
    frame(x, y, 0, pitch, roll);
    for (let k = -1; k < 2; k++) blade(nx - 0.005, ny - 0.02, k * 0.014, nx - 0.012 - Math.abs(k) * 0.02, ny - 0.13, k * 0.02, 0.011, 0.002, 0.8, 0, 0.6, c.breast, c.breast);
    frame(x + gx, y + gy, 0, P[B.nod] - 0.1, 0, P[B.turn]);
  }
  lampAt(lights, x + gx, y + gy, 0);
  const shut = spell(b.t, b.own + 0.3, owl ? 6 : 3.7, 0.14);
  if (shut < 0.6) for (let k = -1; k < 2; k += 2) {
    if (owl) { eye(kl * 0.66, 0.008, k * 0.021, 1, 0, k * 0.15, 0.0125, NIGHT, 0.2); eye(kl * 0.68, 0.011, k * 0.021 + 0.002, 1, 0.1, k * 0.15, 0.0056, C.gold, 2.0); }
    else eye(kl * 0.38, kh * 0.24, k * kw * 0.94, 0.3, 0.15, k, Math.max(0.0042, kh * 0.21), s === CROW ? C.frost : s === GULL || s === HERON ? C.gold : s === PIGEON ? C.ember : NIGHT, s === GULL ? 0.5 : slight(s) ? 0.3 : 1.5);
  }
}
const slight = (s: Bird): boolean => s === WADER;

// ---------------------------------------------------------------- the rest: bat, moth, dragonfly, frog, crab

const BATS = { fur: shades(C.brass, C.bone, 0.3, 0.45), belly: shades(C.brass, C.bone, 0.5, 0.65), skin: shades(C.brass, C.dust, 0.6, 0.4), under: shades(C.brass, C.dust, 0.55, 0.55), bone: shades(C.brass, C.bone, 0.5, 0.6) };
/** Hanging by its feet from `at`, or on the wing about it: open, beat, swing, turn of the head. */
const batPose: Poser = (b, d, o) => {
  const flies = d === 'fly' || d === 'rise' || d === 'glide' || d === 'land' || d === 'run' || d === 'hop' || d === 'walk';
  o[0] = flies ? 1 : 0;
  o[1] = d === 'glide' ? 0.12 : flies ? 1 : 0;
  o[2] = 0.05 * sin(b.t * 1.2 + b.own * 8);
  o[3] = d === 'look' ? 0.8 * darts(b.t, b.own, 0.9) : 0.3 * darts(b.t, b.own, 2.9);
  o[4] = d === 'wash' ? 1 : 0;
};
const BAT_CHORD = [0.052, 0.06, 0.098];
function bat(b: WildBody, lights: PointLight[]): void {
  pose(b, batPose, 0.3, 30, 0);
  mat = MAT.cloth; rim = 1.8;
  const o = P[0];
  const up = Math.atan2(b.climb, Math.max(1, Math.abs(b.speed)));
  const beat = (b.t * 8.2 + b.own) * TAU;
  const c = cos(beat), dn = sin(beat);
  // Head down when it hangs, level when it flies: the one swings up into the other.
  const pitch = lerp(-PI / 2 + P[2], clamp(up * 0.6 + 0.12, -0.5, 0.7), o);
  const y = lerp(-0.052, -0.007 * c * P[1], o);
  frame(0, y, 0, pitch, o * 0.22 * sin(b.t * 2.3 + b.own * 9));
  ring(-0.036, 0, 0, 0.007, 0.007, BATS.fur, BATS.belly);
  ring(-0.018, 0, 0, 0.0165, 0.016, BATS.fur, BATS.belly);
  ring(0.008, 0, 0, 0.0195, 0.0185, BATS.fur, BATS.belly);
  ring(0.028, 0.001, 0, 0.0135, 0.013, BATS.fur, BATS.belly);
  skin(6, -0.2);
  for (let z = -1; z < 2; z += 2) {
    const amp = P[1];
    const a = amp * (0.72 * c + 0.12) + 0.12 * (1 - amp), fold = amp * Math.max(0, -dn);
    const h = a * 0.4 + amp * 0.95 * cos(beat - 0.8) - 0.5 * fold;
    const arm = 0.078 * (1 - 0.2 * fold), hnd = 0.125 * (1 - 0.32 * fold);
    const wX = 0.02 + 0.03, wY = 0.008 + arm * sin(a), wZ = 0.014 + arm * cos(a);
    // The skin runs from the shoulder to the ankle and is hung between long fingers, scooped at the edge.
    for (let i = 0; i < 9; i++) {
      let x: number, yy: number, q: number, x2: number, y2: number, q2: number;
      if (i < 3) {
        x = lerp(0.018, wX, i / 2); yy = lerp(0.008, wY, i / 2); q = lerp(0.012, wZ, i / 2);
        const ck = BAT_CHORD[i];
        x2 = x - ck; y2 = yy + ck * 0.3 * dn * amp - 0.006; q2 = q;
      } else {
        const u = (i - 2) / 6;
        x = wX - 0.05 * u * u - 0.05 * fold * u; yy = wY + hnd * sin(h) * u; q = wZ + hnd * cos(h) * u;
        // Every other row is a finger; between them the edge is scooped.
        const ck = (0.1 * (1 - u) + 0.006) * (i & 1 ? 0.7 : 1);
        x2 = x - ck; y2 = yy + ck * 0.45 * dn * amp - 0.004; q2 = q - ck * 0.18;
      }
      if (o < 1) {
        // Wrapped round itself like a coat.
        const v = i / 8;
        const f = lerp(0.03, -0.032, v), g = 0.0215 * Math.sqrt(Math.max(0.05, 1 - ((v - 0.4) / 0.8) ** 2));
        x = lerp(f, x, o); yy = lerp(g * 0.75, yy, o); q = lerp(g * 0.75, q, o);
        x2 = lerp(f - 0.004, x2, o); y2 = lerp(-g * 0.95, y2, o); q2 = lerp(g * 0.35, q2, o);
      }
      const bulge = o < 1 ? lerp(0.0215, 0, o) : 0;
      row(x, yy, q * z, (x + x2) * 0.5, (yy + y2) * 0.5 + 0.004 * o, ((q + q2) * 0.5 + bulge * 0.6) * z, x2, y2, q2 * z, i >= 2 && !(i & 1) ? BATS.bone : BATS.skin, BATS.skin, i >= 2 && !(i & 1) ? BATS.bone : BATS.under, BATS.under);
    }
    sail(z);
    // Feet, holding on or stretching the skin of the tail.
    stick(-0.03, 0, z * 0.006, 0.0025, lerp(-0.054, -0.052, o), lerp(0.001, -0.004, o), z * lerp(0.008, 0.02, o), 0.0014, BATS.bone, BATS.bone, 3);
  }
  // Its head, blunt, all ears.
  const lk = lerp(P[3], 0, o);
  frame(cos(pitch) * 0.036, y + sin(pitch) * 0.036 + 0.004 * o, 0, lerp(-0.9 - 0.5 * P[4], pitch * 0.6, o), 0, lk);
  ring(-0.012, 0, 0, 0.01, 0.01, BATS.fur, BATS.belly);
  ring(0.002, 0, 0, 0.0125, 0.0122, BATS.fur, BATS.belly);
  ring(0.014, -0.003, 0, 0.006, 0.0068, BATS.skin);
  skin(6, -0.1);
  for (let z = -1; z < 2; z += 2) stick(0, 0.008, z * 0.007, 0.0075, 0.002, 0.029, z * 0.013, 0.0012, BATS.fur, BATS.bone, 4, 0.55);
  lampAt(lights, 0, y, 0);
  for (let z = -1; z < 2; z += 2) eye(0.0105, 0.004, z * 0.0078, 0.7, 0.2, z * 0.7, 0.0028, EYE.amber, 1.2);
}

const MOTHS = { wing: shades(C.bone, C.brass, 0.25, 0.95), edge: shades(C.brass, C.dust, 0.5, 0.65), body: shades(C.bone, C.brass, 0.35), spot: shades(C.plum, C.ink, 0.4), hind: shades(C.bone, C.rose, 0.22, 0.95) };
/** Spread and beat, or shut over its back like a tent. */
const mothPose: Poser = (_b, d, o) => {
  const flies = d === 'fly' || d === 'rise' || d === 'land' || d === 'run' || d === 'hop';
  o[0] = flies || d === 'glide' ? 1 : d === 'look' || d === 'wash' ? 0.62 : 0.14;
  o[1] = flies ? 1 : d === 'glide' ? 0.15 : d === 'wash' ? 0.12 : 0;
  o[2] = flies || d === 'glide' ? 0 : 0.011;
};
const MOTH_FORE = [0.014, 0.022, 0.027, 0.018], MOTH_HIND = [0.014, 0.024, 0.016];
function moth(b: WildBody, lights: PointLight[]): void {
  pose(b, mothPose, 0.18, 30, 0);
  mat = MAT.paper; rim = 0.8;
  const o = P[0];
  const beat = (b.t * 9.5 + b.own) * TAU;
  const amp = P[1];
  // Tumbled about by its own wings.
  frame(0, P[2] - 0.009 * cos(beat) * amp, 0, amp * (0.35 + 0.25 * sin(b.t * 5.1 + b.own * 7)), amp * 0.45 * sin(b.t * 3.7 + b.own * 5), amp * 0.5 * sin(b.t * 2.9));
  ring(-0.021, -0.001, 0, 0.002, 0.002, MOTHS.body);
  ring(-0.01, 0, 0, 0.0052, 0.005, MOTHS.body, MOTHS.wing);
  ring(0.006, 0.0005, 0, 0.0066, 0.0062, MOTHS.wing, MOTHS.body);
  ring(0.016, 0, 0, 0.0032, 0.0034, MOTHS.edge);
  skin(5, 0);
  lampAt(lights, 0, 0, 0);
  for (let z = -1; z < 2; z += 2) {
    const a = lerp(-0.62, 0.12, o) + amp * 1.0 * cos(beat), h = lerp(-0.62, 0.05, o) + amp * 0.8 * cos(beat - 0.6);
    const sw = lerp(1.15, 0.1, o);
    for (let i = 0; i < 4; i++) {
      const u = i / 3;
      const r = 0.046 * u, ck = MOTH_FORE[i];
      const x = 0.01 + r * (0.32 * o - sin(sw) * (1 - o)), q = 0.004 + r * cos(a) * lerp(0.62, 1, o), y = 0.004 + r * sin(a);
      row(x, y, q * z, x - ck * 0.5, y + 0.0015, q * z, x - ck, y - 0.001, q * 0.96 * z, i === 2 ? MOTHS.spot : MOTHS.wing, i === 3 ? MOTHS.edge : MOTHS.wing, MOTHS.wing, MOTHS.edge);
    }
    sail(z);
    for (let i = 0; i < 3; i++) {
      const u = i / 2;
      const r = 0.03 * u, ck = MOTH_HIND[i];
      const x = -0.004 - r * 0.35, q = 0.004 + r * cos(h), y = 0.002 + r * sin(h);
      row(x, y, q * z, x - ck * 0.5, y, q * z, x - ck, y - 0.001, q * 0.9 * z, MOTHS.hind, i === 1 ? MOTHS.spot : MOTHS.edge, MOTHS.hind, MOTHS.edge);
    }
    sail(z);
    blade(0.017, 0.002, z * 0.002, 0.03, 0.009, z * 0.012, 0.0014, 0.0005, 0, 1, 0, MOTHS.edge, MOTHS.wing);
    eye(0.0165, 0.001, z * 0.0032, 0.6, 0.2, z, 0.0018, C.gold, 1.2);
  }
}

const FLIES = { body: shades(C.teal, C.slate, 0.35, 0.9), mark: shades(C.teal, C.frost, 0.5), eye: shades(C.sage, C.gold, 0.35), wing: shades(C.frost, C.dust, 0.35, 0.5), vein: shades(C.dust, C.slate, 0.4) };
const dragonPose: Poser = (_b, d, o) => {
  const flies = d === 'fly' || d === 'rise' || d === 'land' || d === 'glide' || d === 'run' || d === 'hop' || d === 'walk';
  o[0] = d === 'glide' ? 0.12 : flies ? 1 : 0;
  o[1] = flies ? 0 : 0.018;
  o[2] = flies ? 0 : d === 'look' ? 1 : 0.4;
};
const GLASS_FORE = [0.005, 0.0115, 0.0125, 0.005], GLASS_HIND = [0.007, 0.016, 0.0145, 0.005];
function dragonfly(b: WildBody, lights: PointLight[]): void {
  pose(b, dragonPose, 0.12, 30, 0);
  const amp = P[0];
  const tilt = clamp(Math.abs(b.speed) * 0.05, 0, 0.25) * amp;
  frame(0, P[1] + 0.003 * sin(b.t * 7) * amp, 0, -tilt + 0.1 * (1 - amp) + clamp(b.climb * 0.12, -0.3, 0.3), 0.18 * sin(b.t * 1.3 + b.own * 9) * amp);
  mat = MAT.relief; rim = 1.4;
  // A needle of ten joints: every other one bright.
  for (let i = 0; i < 6; i++) ring(-0.068 + i * 0.0125, -0.003 * sin(b.t * 2) * (1 - i / 5) + (1 - i / 5) ** 2 * -0.004, 0, 0.0023 + (i === 0 ? 0.0006 : 0), 0.0023, i & 1 ? FLIES.mark : FLIES.body);
  ring(0.002, 0.002, 0, 0.0068, 0.0056, FLIES.body, FLIES.mark);
  ring(0.014, 0.002, 0, 0.0058, 0.005, FLIES.body, FLIES.mark);
  ring(0.021, 0.001, 0, 0.0026, 0.0026, FLIES.body);
  skin(5, 0);
  ring(0.021, 0.001, 0, 0.005, 0.007, FLIES.eye);
  ring(0.027, 0.0005, 0, 0.004, 0.006, FLIES.eye);
  skin(5, 0);
  lampAt(lights, 0, 0, 0);
  for (let z = -1; z < 2; z += 2) eye(0.026, 0.002, z * 0.0062, 0.45, 0.25, z, 0.0028, FLIES.eye, 1.3);
  // Four long wings, the hind pair half a beat behind. Too quick to see: each is where it is and where it was.
  mat = MAT.wax; rim = 1.2;
  for (let pair = 0; pair < 2; pair++)
    for (let z = -1; z < 2; z += 2)
      for (let ghost = 0; ghost < (amp > 0.3 ? 2 : 1); ghost++) {
        const q0 = (b.t * 17 + b.own + pair * 0.45 + ghost * 0.42) * TAU;
        const a = 0.16 + amp * 0.62 * cos(q0) - P[2] * 0.25;
        const sw = pair ? -0.12 : 0.16;
        const L = pair ? 0.052 : 0.056;
        for (let i = 0; i < 4; i++) {
          const u = i / 3;
          const r = L * u, ck = (pair ? GLASS_HIND : GLASS_FORE)[i];
          const x = 0.012 - pair * 0.013 + r * sw, y = 0.008 + r * sin(a), q = 0.003 + r * cos(a);
          row(x, y, q * z, x - ck * 0.4, y + 0.001, q * z, x - ck, y - ck * 0.1 * sin(q0) * amp, q * z, i === 3 ? FLIES.vein : FLIES.wing, FLIES.wing, FLIES.wing);
        }
        sail(z);
      }
  if (P[1] > 0.004) {
    mat = MAT.relief;
    home();
    for (let k = 0; k < 6; k++) stick(0.016 - (k >> 1) * 0.005, P[1] - 0.002, (k & 1 ? -1 : 1) * 0.003, 0.0012, 0.02 - (k >> 1) * 0.009, 0, (k & 1 ? -1 : 1) * 0.011, 0.0008, FLIES.vein, FLIES.vein, 3);
  }
}

const FROGS = { back: shades(C.sage, C.brass, 0.42, 0.72), flank: shades(C.sage, C.gold, 0.3, 0.85), belly: C.paper, bar: shades(C.teal, C.brass, 0.4, 0.4), leg: shades(C.sage, C.brass, 0.45, 0.75) };
const enum F { y, pitch, throat, turn, hx, hy, hop, stretch, reach, sink }
const frogPose: Poser = (b, d, o) => {
  const { t, own } = b;
  o[F.y] = 0.022; o[F.pitch] = 0.5; o[F.throat] = 0.5 + 0.5 * sin(t * TAU * 1.9); o[F.hx] = -0.014;
  switch (d) {
    case 'hop':
    case 'run':
    case 'walk': {
      // Down on its feet for a third of it, and then the whole length of the leg at once.
      const L = 0.36;
      const c = frac(b.gone / size / L);
      const u = clamp((c - 0.16) / 0.68);
      const fly = 4 * u * (1 - u);
      const push = ease(c / 0.16) * (1 - ease((c - 0.3) / 0.4));
      o[F.hop] = 0.105 * fly; o[F.stretch] = push; o[F.throat] = 0;
      o[F.pitch] = c < 0.16 ? lerp(0.5, 0.75, ease(c / 0.16)) : c > 0.84 ? lerp(-0.1, 0.5, ease((c - 0.84) / 0.16)) : 0.75 - 0.85 * u;
      o[F.hx] = -0.014 - (c < 0.16 ? c * L : c > 0.84 ? (c - 1) * L * 0.4 : lerp(0.058, -0.02, ease(u)));
      o[F.reach] = c < 0.16 ? 0 : c > 0.84 ? 1 - ease((c - 0.84) / 0.16) : ease((u - 0.35) / 0.5);
      break;
    }
    case 'look':
      o[F.pitch] = 0.62; o[F.y] = 0.026; o[F.turn] = 0.35 * darts(t, own, 1.8);
      break;
    case 'peck':
      o[F.pitch] = 0.5 - 0.5 * spell(t, own, 2.2, 0.35); o[F.reach] = 0;
      break;
    case 'wash':
      o[F.throat] = 0.5 + 0.5 * sin(t * TAU * 3); o[F.pitch] = 0.42;
      break;
    default:
      // A call, now and then: the whole throat.
      o[F.throat] += 1.6 * spell(t, own, 5.5, 1.1);
  }
};
function frog(b: WildBody, lights: PointLight[]): void {
  pose(b, frogPose, 0.16, 30, 0);
  mat = MAT.skin; rim = 1.9;
  const hop = P[F.hop], y = P[F.y] + hop, pitch = P[F.pitch], st = P[F.stretch];
  frame(0, y, 0, pitch, 0, P[F.turn]);
  // Flat-headed, wide in the mouth, with a hump where the back joins.
  ring(-0.034, -0.004, 0, 0.006, 0.008, FROGS.back, FROGS.belly);
  ring(-0.02, 0.001, 0, 0.016, 0.019, FROGS.back, FROGS.belly);
  ring(0, 0.002, 0, 0.0185, 0.024, FROGS.back, FROGS.belly);
  ring(0.018, 0, 0, 0.0155 + 0.0035 * P[F.throat], 0.0225 + 0.002 * P[F.throat], FROGS.back, FROGS.belly);
  ring(0.034, -0.002, 0, 0.01 + 0.001 * P[F.throat], 0.016, FROGS.flank, FROGS.belly);
  ring(0.042, -0.003, 0, 0.004, 0.008, FROGS.flank, FROGS.belly);
  skin(8, 0.1);
  for (let z = -1; z < 2; z += 2) {
    ring(0.008, 0.014, z * 0.0125, 0.007, 0.0065, FROGS.back);
    ring(0.016, 0.0195, z * 0.0145, 0.0085, 0.0075, FROGS.back, FROGS.flank);
    ring(0.024, 0.016, z * 0.0145, 0.005, 0.005, FROGS.flank);
    skin(5, 0);
  }
  lampAt(lights, 0.02, y + 0.02, 0);
  for (let z = -1; z < 2; z += 2) eye(0.0185, 0.0205, z * 0.0222, 0.35, 0.25, z, 0.0042, C.gold, 1.5);
  home();
  const cp = cos(pitch), sp = sin(pitch);
  for (let z = -1; z < 2; z += 2) {
    // Hind legs, folded in three beside it, or flung out straight behind.
    const hx = -0.024 * cp, hy = y - 0.024 * sp;
    const tx = lerp(P[F.hx], -0.11, st), ty = lerp(hop > 0.004 ? hop + 0.004 : 0.004, Math.max(0.004, hop - 0.035), st);
    const kx = lerp(hx + 0.034, hx - 0.03, st), ky = lerp(hy + 0.018, hy - 0.004, st);
    const ex = lerp(hx - 0.012, hx - 0.064, st), ey = lerp(Math.max(0.006, hop + 0.006), (hy + ty) * 0.5, st);
    ring(hx, hy, z * 0.013, 0.009, 0.008, FROGS.leg, FROGS.flank);
    ring((hx + kx) * 0.5, (hy + ky) * 0.5, z * lerp(0.027, 0.018, st), 0.0105, 0.008, FROGS.bar, FROGS.flank);
    ring(kx, ky, z * lerp(0.032, 0.021, st), 0.0068, 0.0058, FROGS.leg, FROGS.flank);
    ring((kx + ex) * 0.5, (ky + ey) * 0.5, z * lerp(0.034, 0.021, st), 0.0066, 0.0056, FROGS.bar, FROGS.flank);
    ring(ex, ey, z * lerp(0.031, 0.02, st), 0.0036, 0.0034, FROGS.leg);
    ring(tx + 0.004, ty, z * lerp(0.034, 0.021, st), 0.003, 0.003, FROGS.leg);
    skin(5, 0.1, 2);
    for (let k = -1; k <= 1; k++) stick(tx + 0.002, ty, z * lerp(0.034, 0.021, st), 0.0022, tx + lerp(0.026, -0.02, st), Math.max(0.0015, ty - 0.003), z * lerp(0.036, 0.021, st) + k * 0.009, 0.0012, FROGS.leg, FROGS.flank, 3);
    // Forelegs: props to sit on, and to come down on.
    const sx = 0.016 * cp + 0.008 * sp, sy = y + 0.016 * sp - 0.008 * cp;
    const rc = P[F.reach];
    const fx = lerp(lerp(0.028, 0.0, st), 0.05, rc), fy = hop > 0.004 ? lerp(sy - 0.01, Math.max(0.002, sy - 0.03), rc) : 0.002;
    ring(sx, sy, z * 0.016, 0.0065, 0.006, FROGS.leg, FROGS.flank);
    ring((sx + fx) * 0.5 - 0.007, (sy + fy) * 0.5 + 0.001, z * 0.0265, 0.0048, 0.0044, FROGS.leg);
    ring(fx, fy + 0.002, z * 0.023, 0.003, 0.003, FROGS.leg);
    skin(4, 0, 2);
    for (let k = -1; k <= 1; k++) stick(fx, fy + 0.002, z * 0.023, 0.0018, fx + 0.011, Math.max(0.0012, fy - 0.001), z * 0.023 + k * 0.006, 0.001, FROGS.leg, FROGS.flank, 3);
  }
}

const CRABS = { shell: shades(C.brass, C.rose, 0.25, 0.62), rim: shades(C.brass, C.bone, 0.45), belly: C.bone, leg: shades(C.brass, C.bone, 0.2, 0.7), claw: shades(C.ember, C.brass, 0.6, 0.78), tip: shades(C.slate, C.ink, 0.3) };
/** It goes the way it faces, which is sideways: its own front is toward us. */
const crabPose: Poser = (b, d, o) => {
  const { t, own } = b;
  o[0] = 0.026; o[1] = 0.3; o[2] = 0; o[3] = 0; o[4] = 0.8; o[5] = 0;
  switch (d) {
    case 'walk':
    case 'run':
    case 'hop':
      o[0] = 0.031 + 0.0015 * sin((b.gone / size / 0.07) * 2 * TAU); o[1] = 0.55; o[5] = 1; o[2] = 0.05 * sin((b.gone / size / 0.07) * TAU);
      break;
    case 'peck':
    case 'wash':
      // One claw and then the other, down to the sand and up to the mouth.
      o[3] = 1; o[1] = 0.25;
      break;
    case 'look':
      o[0] = 0.034; o[1] = 1.15; o[4] = 1.25; o[2] = 0.04 * sin(t * 2);
      break;
    case 'sit':
      o[0] = 0.015; o[1] = 0; o[4] = 0.35;
      break;
    default:
      o[1] = 0.3 + 0.15 * spell(t, own, 4.4, 1.2);
  }
};
function crab(b: WildBody, lights: PointLight[]): void {
  pose(b, crabPose, 0.2, 30, 0);
  mat = MAT.relief; rim = 1.5;
  const y = P[0], raise = P[1], goes = P[5], feeds = P[3];
  const s = b.gone / size / 0.07;
  frame(0, y, 0, P[2], 0.24);
  // The shell, wider than it is long, with a pale edge.
  ring(-0.046, 0.002, 0, 0.004, 0.012, CRABS.rim, CRABS.belly);
  ring(-0.036, 0.003, 0, 0.0105, 0.024, CRABS.shell, CRABS.belly);
  ring(-0.014, 0.005, 0, 0.0165, 0.031, CRABS.shell, CRABS.belly);
  ring(0.014, 0.005, 0, 0.0165, 0.031, CRABS.shell, CRABS.belly);
  ring(0.036, 0.003, 0, 0.0105, 0.024, CRABS.shell, CRABS.belly);
  ring(0.046, 0.002, 0, 0.004, 0.012, CRABS.rim, CRABS.belly);
  skin(9, -0.1);
  // Eyes on stalks.
  for (let k = -1; k < 2; k += 2) {
    const h = 0.012 + 0.014 * P[4];
    stick(k * 0.011, 0.008, 0.028, 0.0026, k * 0.013, 0.006 + h, 0.032, 0.0034, CRABS.claw, CRABS.tip, 4);
    eye(k * 0.013, 0.007 + h, 0.036, k * 0.2, 0.1, 1, 0.0036, C.gold, 1.3);
  }
  home();
  lampAt(lights, 0, y, 0.03);
  // Eight legs, up from the shell to a knee and down to a point; those on the side it goes to pull, the rest push.
  for (let side = -1; side < 2; side += 2)
    for (let k = 0; k < 4; k++) {
      step(s + k * 0.27 + (side > 0 ? 0 : 0.5), 0.6, 0.07, 0.013);
      const z = 0.018 - k * 0.014;
      const far = side * (0.066 - Math.abs(k - 1.4) * 0.006) + footX * goes * 0.62;
      const fy = footY * goes + 0.001;
      const bx = side * 0.036;
      const kx2 = lerp(bx, far, 0.55) + side * 0.004, kh = y + 0.016 + 0.004 * goes;
      ring(bx, y, z * 0.9, 0.0046, 0.0044, CRABS.leg, CRABS.belly);
      ring(kx2, kh, z * 1.5, 0.0044, 0.004, CRABS.leg, CRABS.rim);
      ring(lerp(kx2, far, 0.62) + side * 0.004, lerp(kh, fy, 0.5), z * 1.8, 0.003, 0.0028, CRABS.leg);
      ring(far, fy, z * 1.95, 0.0011, 0.0011, CRABS.tip);
      skin(4, 0.1, 0);
    }
  // Its claws, carried before it, one stouter than the other.
  for (let k = -1; k < 2; k += 2) {
    const u = frac(b.t * 0.62 + b.own + (k > 0 ? 0.5 : 0));
    const dip = feeds * ease(u * 4) * ease((0.95 - u) * 2.2);
    const nip = feeds ? 0.5 + 0.5 * sin(b.t * 17) * dip : 0.35 + 0.35 * spell(b.t, b.own + k, 3.1, 0.7);
    const ex = k * 0.044, ey = y + 0.004 + 0.012 * raise, ez = 0.036;
    const hx = lerp(k * (0.036 + 0.014 * raise), k * 0.01, feeds * (1 - dip)), hy = lerp(y - 0.004 + 0.034 * raise, lerp(y + 0.002, 0.008, dip), feeds), hz = 0.05;
    const g = k > 0 ? 1.18 : 0.95;
    ring(k * 0.03, y + 0.002, 0.02, 0.006, 0.006, CRABS.leg, CRABS.belly);
    ring(ex, ey, ez, 0.0068, 0.0064, CRABS.claw, CRABS.belly);
    ring(hx, hy, hz, 0.0062 * g, 0.006 * g, CRABS.claw, CRABS.belly);
    ring(hx - k * 0.007, hy + 0.009 + 0.004 * raise, hz + 0.003, 0.0132 * g, 0.0095 * g, CRABS.claw, CRABS.belly);
    skin(6, 0, 2);
    const cx = hx - k * 0.012, cy = hy + 0.015 + 0.004 * raise;
    // The thick finger curves in over the thin one, which opens and shuts.
    ring(cx + k * 0.006, cy - 0.003, hz + 0.003, 0.0085 * g, 0.0075 * g, CRABS.claw);
    ring(cx + k * 0.003, cy + 0.009 * g, hz + 0.005, 0.0062 * g, 0.006 * g, CRABS.claw, CRABS.rim);
    ring(cx - k * 0.007, cy + 0.017 * g, hz + 0.007, 0.0014, 0.0014, CRABS.tip);
    skin(4, 0, 2);
    stick(cx - k * 0.008, cy - 0.004, hz + 0.004, 0.0056 * g, cx - k * (0.015 + 0.007 * nip), cy + (0.011 - 0.003 * nip) * g, hz + 0.008, 0.0012, CRABS.rim, CRABS.tip, 4);
  }
}

// ----------------------------------------------------------------

/** How much smaller than the people's the letters on them are: a fine hand, for something so small. */
const FINE = 0.5;
const LIFT: Partial<Record<WildBody['kind'], number>> = { cat: 1.45, rat: 1.6, hare: 1.4, crow: 1.7, pigeon: 1.3, bat: 1.6, frog: 1.2, wader: 1.15 };

export const drawWild: DrawWild = (mesh, lights, b, wind) => {
  if (b.here <= 0.02 || b.doing === 'gone' && b.since > 0.6) return;
  m = mesh;
  // Out of the dark: first an edge, then all of it. The letters come before the light does.
  here = b.here >= 1 ? 1 : clamp(b.here * 1.5, 0, 0.999);
  dark = b.here >= 1 ? 1 : ease(b.here * 0.9 + 0.1);
  gs = (4.1 * FINE * (CAM.d - b.at[2])) / 1160;
  // The dark-coated ones are a little paler than they are, or a street at night would have them altogether.
  dark *= LIFT[b.kind] ?? 1;
  glow = 0;
  const from = m.ni;
  const small = b.kind === 'moth' ? 1.6 : b.kind === 'frog' || b.kind === 'crab' || b.kind === 'dragonfly' ? 1.3 : 1;
  root(b, small);
  if (small > 1 || b.kind === 'rat' || b.kind === 'wader' || b.kind === 'bat') gs *= 0.72;
  switch (b.kind) {
    case 'cat': cat(b, lights); break;
    case 'rat': rat(b, lights); break;
    case 'hare': hare(b, lights); break;
    case 'crow': mat = MAT.metal; rim = 5; fowl(b, lights, CROW, PLUME.crow, wind); break;
    case 'gull': mat = MAT.leaf; rim = 0.9; fowl(b, lights, GULL, PLUME.gull, wind); break;
    case 'heron': mat = MAT.leaf; rim = 1.1; fowl(b, lights, HERON, PLUME.heron, wind); break;
    case 'pigeon': mat = MAT.leaf; rim = 1.4; fowl(b, lights, PIGEON, PLUME.pigeon, wind); break;
    case 'owl': mat = MAT.leaf; rim = 0.9; fowl(b, lights, OWL, PLUME.owl, wind); break;
    case 'wader': mat = MAT.leaf; rim = 1.2; fowl(b, lights, WADER, PLUME.wader, wind); break;
    case 'bat': bat(b, lights); break;
    case 'moth': moth(b, lights); break;
    case 'dragonfly': dragonfly(b, lights); break;
    case 'frog': frog(b, lights); break;
    case 'crab': crab(b, lights); break;
  }
  made = (m.ni - from) / 3;
};
/** How many triangles the last one took (for the page that looks at them). */
export const madeOf = (): number => made;
