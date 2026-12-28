// The places of the sea, built: the Shoal and the Bell Shards, the Kiln Island, the Still, the Ink Sea and the clear
// water under it, the Sea's Edge, and the delta a year on. The ground plane is the water, and what the company walks on
// is a back of rock, shingle or letters standing a hand's breadth out of it. The painted sheet is only the sky.
//
// Same shape as land.ts (a Land), so index.ts puts either up the same way. The walk says in `sea` how things stand.

import { brokenKiln } from './landmarks';
import { Shelf } from './shelf';
import { CAM, MAT, Mesh, P3, PointLight, RGB, metre, toPage } from './gl';
import { C, Fig, mixc, mul } from './body';
import { BODIES3, TAU } from './cast3';
import { GROUND } from './ground';
import { Site, beehive, smoke, type Land, type Live } from './land';
import { GLYPHS } from '../font';

export const sea = {
  /** This frame's street is one of ours, and the lit look is taking it. */
  on: false,
  /** The Shoal: the Quiet is in. The Shards: which pieces have given one up, and the patched bell in the window. */
  ferry: false, taken1: false, taken2: false, fitted: false, ringing: false, seed: false,
  /** The Kiln: it has stood up and gone, or gone out; what is on Hesk's stone; Odalys's own in its gap; her wrappings. */
  up: false, out: false, hesk: '' as string, own: false, coil: false,
  /** The Still: a lamp left on the sea wall, unlit. */
  left: false,
  /** The Ink Sea: the brood about; the great one coming up, 0 to 1. */
  humps: false, great: false,
  /** Under it: the first name laid down for good. */
  lain: false,
  /** The Edge: the Everkept coming up; the aether over everything; Vell, as it was. */
  kept: false, over: false, vell: false,
  /** The delta: the one new lamp. */
  lamp: false,
};
const HERE = new Set(['shoal', 'shards', 'kilnisle', 'still', 'inksea', 'deep', 'edge', 'delta']);
export const isSea = (street: string): boolean => HERE.has(street);

const { sin, cos, abs, max, min, PI } = Math;
const M0 = metre(0);
/** Where a cell of the old painted street is, in metres along the built one. */
const at = (cell: number): number => (cell * 6 - 480) * M0;
const NONE: PointLight[] = [];
const frac = (v: number): number => v - Math.floor(v);
const rnd = (i: number, k: number): number => frac(sin(i * 127.1 + k * 311.7) * 43758.5453);
const smooth = (a: number, b: number, v: number): number => {
  const k = max(0, min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const WRAP = 24;
/** How far something has got since it was set going: eases up while `on`, and is gone at once when it isn't. */
const rising: Record<string, { from: number }> = {};
function since(key: string, on: boolean, t: number): number {
  if (!on) {
    delete rising[key];
    return 0;
  }
  const r = (rising[key] ??= { from: t });
  if (t < r.from) r.from = t;
  return t - r.from;
}

// ---------------------------------------------------------------- what they are made of

/** The nearest and furthest edge of the ground at a place along it. */
type Edge = (x: number) => [near: number, far: number];

/**
 * Ground with a shape to it, in bands going back through `zs`. Its rows of letters bend with it: laid straight, they
 * read as planks.
 */
function lay(s: Site, x0: number, x1: number, zs: number[], step: number, h: (x: number, z: number) => number, c: (x: number, z: number, y: number) => RGB, mat: number): void {
  const m = s.mesh;
  const n = Math.ceil((x1 - x0) / step);
  for (let q = 0; q + 1 < zs.length; q++) {
    const w = CAM.d - (zs[q] + zs[q + 1]) / 2;
    // Letters you could pick up are bigger than the grain of a stone.
    const gs = ((mat === MAT.script ? 0.12 : 0.066) * w) / CAM.d;
    const rows: number[][] = [[], []];
    for (let e = 0; e < 2; e++) for (let i = 0; i <= n; i++) {
      const x = x0 + i * step;
      const z = zs[q + e];
      const y = h(x, z);
      const dx = (h(x + 0.12, z) - h(x - 0.12, z)) / 0.24 + 0.22 * sin(x * 6.1 + z * 4.3) + 0.14 * sin(x * 13.7 - z * 9.1);
      const dz = (h(x, z + 0.12) - h(x, z - 0.12)) / 0.24 + 0.2 * sin(x * 4.9 - z * 7.7);
      const l = Math.hypot(dx, 1, dz);
      const b = 0.045 * sin(x * 2.3 + z * 2.9) + 0.035 * sin(x * 5.9 - z * 1.7) + 0.03 * sin(x * 14.3 + z * 5);
      rows[e].push(m.vert([x, y, z], [-dx / l, 1 / l, -dz / l], x + 0.35 * z + 0.05 * sin(x * 3.7 + z * 6), ((CAM.h - y) / (CAM.d - z)) * w * 1.35 + b, c(x, z, y), 0, mat, gs, 1, 0));
    }
    for (let i = 0; i < n; i++) {
      m.tri(rows[0][i], rows[0][i + 1], rows[1][i]);
      m.tri(rows[1][i], rows[0][i + 1], rows[1][i + 1]);
    }
  }
}

/** A low back of something standing out of the water from x0 to x1: rock, shingle, a drift of letters. */
function back(s: Site, x0: number, x1: number, edge: Edge, c: (x: number, z: number, y: number) => RGB, mat: number, o: { bump?: number; step?: number; high?: number; ends?: [number, number] } = {}): void {
  const bump = o.bump ?? 0.05;
  const [e0, e1] = o.ends ?? [1.1, 1.1];
  const h = (x: number, z: number): number => {
    const [n, f] = edge(x);
    // How far in from the water it is, whichever way the water is nearest.
    const d = min((n - z) * 1.1, (z - f) * 1.1, (x - x0) / e0, (x1 - x) / e1);
    const w = sin(x * 2.3 + z * 1.7) * 0.5 + sin(x * 5.1 - z * 3.9) * 0.3 + sin(x * 11.3 + z * 8.1) * 0.2;
    // Trodden flat where people walk; heaped and broken at the back.
    const rough = smooth(-0.55, -1.7, z) + smooth(0.7, 1.5, z) * 0.6;
    return -0.16 + 0.18 * smooth(-0.1, 0.4, d + w * 0.12) + smooth(0.15, 0.7, d) * rough * bump * (0.8 + w) + smooth(0.1, 0.5, d) * smooth(-1.0, -2.2, z) * (o.high ?? 0);
  };
  lay(s, x0 - 0.3, x1 + 0.3, [2.3, 1.7, 1.2, 0.7, 0.2, -0.3, -0.8, -1.3, -1.8, -2.3, -2.8, -3.3, -3.8], o.step ?? 0.24, h, c, mat);
}

/** Boulders along the back of a rock, and a few half under at its foot. */
function boulders(s: Site, x0: number, x1: number, z: number, n: number, size: number, c: RGB): void {
  for (let i = 0; i < n; i++) {
    const g = s.fig(x0 + ((i + s.r()) / n) * (x1 - x0), z - s.r() * 0.7, s.r() * 3);
    const k = size * (0.5 + s.r());
    const q = i * 1.7;
    g.ball([0, k * 0.28, 0], [k, k * (0.5 + s.r() * 0.4), k * 0.75], { c: (u, v) => mul(c, (0.7 + 0.4 * v) * (0.85 + 0.15 * sin(u * 29 + q))), mat: MAT.stone, seg: 9, rim: 0.5 }, undefined, (p) => {
      const b = 1 + 0.16 * sin(p[0] * 4.1 + q) * sin(p[1] * 5.3 + q * 2) + 0.12 * sin(p[2] * 6.1 + q);
      return [p[0] * b, p[1] * b, p[2] * b];
    });
  }
}

/** Letters cut or painted on something: each dot of the game's own type a small square. (x, y) is the middle of the line. */
function word(g: Fig, text: string, x: number, y: number, z: number, high: number, c: RGB, glow = 0): void {
  const d = high / 7;
  const wide = text.length * 6 * d - d;
  [...text].forEach((ch, i) => {
    const rows = (GLYPHS[ch] ?? '').trim().split(/\s+/);
    for (let r = 0; r < 7; r++) {
      const bits = parseInt(rows[r] ?? '0', 2);
      for (let k = 0; k < 5; k++) if (bits & (16 >> k)) {
        const px = x - wide / 2 + (i * 6 + k + 0.5) * d;
        const py = y + high / 2 - (r + 0.5) * d;
        g.strip([[px, py - d * 0.55, z], [px, py + d * 0.55, z]], d * 1.1, [1, 0, 0], { c, mat: MAT.paper, glow, rim: 0 });
      }
    }
  });
}

/** The Quiet: an open hull with nothing written on it, thwarts across her and a pole laid along. Low in the water, and moving on it. */
function quiet(m: Mesh, x: number, z: number, t: number, o: { still?: boolean; yaw?: number; k?: number } = {}): void {
  const bob = o.still ? 0 : 0.022 * sin(t * 1.1) + 0.01 * sin(t * 1.9 + 1);
  const g = new Fig(m, NONE, [x, (o.still ? 0.06 : -0.1) + bob, z], o.k ?? 1, 1, (o.yaw ?? 0.05) + (o.still ? 0 : 0.012 * sin(t * 0.7)), 0.06);
  const wood = mul(mixc(C.dust, C.brass, 0.35), 0.5);
  const L = 1.32;
  const N = 12;
  const half = (v: number): number => 0.43 * Math.sqrt(max(0, 1 - abs(v) ** 2.6));
  const sheer = (v: number): number => 0.43 + 0.24 * abs(v) ** 2.4;
  // The strakes, three a side: the far side is seen from inside, the near from out.
  for (const q of [-1, 1]) for (let k = 0; k < 3; k++) {
    const pts: P3[] = [];
    const y = (k + 0.5) / 3;
    for (let i = 0; i <= N; i++) {
      const v = (i / N) * 2 - 1;
      pts.push([v * L * (0.9 + 0.1 * y), y * sheer(v) + 0.02 * k, q * half(v) * (0.55 + 0.45 * Math.sqrt(y)) + 0.001]);
    }
    g.strip(pts, 0.19, [0, 1, q * 0.35], { c: (_u, v) => mul(wood, (q < 0 ? 0.5 : 0.85) * (0.8 + 0.18 * k) * (0.9 + 0.12 * sin(v * 40))), mat: MAT.wood, rim: 0.2 });
  }
  // Her floor, dark; the gunwale; a post at each end.
  g.strip([[-L * 0.8, 0.15, 0], [0, 0.12, 0], [L * 0.8, 0.15, 0]], [0.2, 0.62, 0.2], [0, 0, 1], { c: mul(wood, 0.45), mat: MAT.wood });
  for (const q of [-1, 1]) {
    const pts: P3[] = [];
    for (let i = 0; i <= N; i++) {
      const v = (i / N) * 2 - 1;
      pts.push([v * L, sheer(v) + 0.05, q * half(v)]);
    }
    g.tube(pts, [0.026], { c: mul(C.bone, 0.62), mat: MAT.wood, seg: 6 });
  }
  for (const q of [-1, 1]) g.tube([[q * L * 0.93, 0.05, 0], [q * (L + 0.02), 0.5, 0], [q * (L + 0.05), 0.84, 0]], [0.035, 0.045, 0.03], { c: mul(wood, 1.3), mat: MAT.wood, seg: 7 });
  for (const v of [-0.45, 0.1, 0.6]) g.box([v * L, 0.33, 0], [0.09, 0.016, half(v) * 0.95], { c: mul(wood, 1.15), mat: MAT.wood });
  g.rod([[-1.1, 0.42, 0.2], [0.2, 0.44, 0.12], [1.42, 0.62, 0.02]], 0.018, { c: mul(C.brass, 0.6), mat: MAT.wood });
  // A coil of rope in the bow.
  for (let i = 0; i < 3; i++) g.tube([[-0.86, 0.3 + i * 0.03, 0], [-0.86, 0.325 + i * 0.03, 0]], [0.11 - i * 0.012, 0.11 - i * 0.012], { c: mul(C.brass, 0.75), mat: MAT.cloth, seg: 9 }, false);
}

/** A veil of light standing up out of the ground along `pts`, letters thinning out of it as it goes up. */
function curtain(m: Mesh, pts: Array<[number, number]>, high: number, c: RGB, glow: number, gs: number, seed = 0, fade = 0.45): void {
  const N = 7;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [xa, za] = pts[i];
    const [xb, zb] = pts[i + 1];
    const ha = high * (0.72 + 0.28 * sin(i * 1.9 + seed) + 0.2 * sin(i * 0.7 + seed * 2));
    const hb = high * (0.72 + 0.28 * sin((i + 1) * 1.9 + seed) + 0.2 * sin((i + 1) * 0.7 + seed * 2));
    for (let k = 0; k < N; k++) {
      const v0 = (k / N) ** 1.25;
      const v1 = ((k + 1) / N) ** 1.25;
      // (It thins out along itself too, at its far end: a veil, not a wall.)
      const here = max(0.03, 0.88 * (1 - v0) ** 1.35 * (1 - smooth(1 - fade, 1, i / (pts.length - 1)) * 0.96) * (0.45 + 0.55 * smooth(0, 5, i + seed * 0.3)));
      const q = ([[xa, ha * v0, za, 0], [xb, hb * v0, zb, 1], [xb, hb * v1, zb, 1], [xa, ha * v1, za, 0]] as number[][]).map(([x, y, z]) => m.vert([x, y, z], [0, 0.2, 1], x, -y, mul(c, 1 - 0.55 * (y / high)), glow * (1 - 0.6 * (y / high)), MAT.script, gs, here, 0));
      m.tri(q[0], q[1], q[2]);
      m.tri(q[0], q[2], q[3]);
    }
  }
}

/** Loose letters lying about, cut out whole: an M, a lot of Es. */
const LOOSE = 'EEMEAERSNITOLEDBYE';
function drift(s: Site, x: number, z: number, n: number, spread: number, high: number, c: RGB, size = 0.12): void {
  for (let i = 0; i < n; i++) {
    const u = s.r() * 2 - 1;
    const w = s.r();
    const g = new Fig(s.mesh, NONE, [x + u * spread, max(0.03, high * (1 - u * u) * w), z + (s.r() - 0.5) * 0.6 * (1 - w * 0.5)], 1, 1, (s.r() - 0.5) * 1.1, 0.05);
    const h = size * (0.7 + s.r() * 0.7);
    const a = (s.r() - 0.5) * 2.2;
    const d = h / 7;
    const ink = mul(c, 0.45 + s.r() * 0.65);
    const rows = (GLYPHS[LOOSE[Math.floor(s.r() * LOOSE.length)]] ?? '').trim().split(/\s+/);
    // A run of its dots at a time, turned as it fell.
    for (let q = 0; q < 7; q++) {
      const bits = parseInt(rows[q] ?? '0', 2);
      for (let k = 0; k < 5; k++) if (bits & (16 >> k)) {
        let e = k;
        while (e < 4 && bits & (16 >> (e + 1))) e++;
        const p = (b: number): P3 => [(b - 2) * d * cos(a) - (3 - q) * d * sin(a), h * 0.45 + (b - 2) * d * sin(a) + (3 - q) * d * cos(a), 0];
        g.strip([p(k - 0.5), p(e + 0.5)], d * 1.1, [-sin(a), cos(a), 0], { c: ink, mat: MAT.paper, glow: 0.05, rim: 0 });
        k = e;
      }
    }
  }
}

/** A far dark city wall of house-fronts with their windows lit: Vell across the water. */
function vell(s: Site, x0: number, x1: number, z: number, high: number, k: number): void {
  const { r } = s;
  const gs = (0.09 * (CAM.d - z)) / CAM.d;
  for (let x = x0; x < x1; ) {
    const w = (0.55 + r() * 0.6) * k;
    const h = high * (0.55 + r() * 0.6);
    const g = new Fig(s.mesh, NONE, [x + w, 0, z - r() * 0.5], 1, 1, 0, gs);
    const wall = mul(mixc(C.slate, mixc(C.plum, C.teal, r()), 0.35), 0.3 + r() * 0.14);
    g.box([0, h / 2, 0], [w, h / 2, 0.5], { c: wall, mat: MAT.stone });
    const roof = mul(C.panel, 1.1);
    const top = h + w * (0.55 + r() * 0.5);
    g.strip([[0, h - 0.03, 0.62], [0, top, 0]], [w * 2.2, w * (r() > 0.5 ? 1.6 : 0.3)], [1, 0, 0], { c: roof, mat: MAT.stone });
    if (r() > 0.4) g.box([w * 0.5, top, 0], [0.09 * k, 0.32 * k, 0.09 * k], { c: wall, mat: MAT.stone });
    // Every window lit, every one.
    const cols = max(1, Math.round(w / (0.3 * k)));
    for (let y = 0.35 * k; y < h - 0.2 * k; y += 0.62 * k) for (let i = 0; i < cols; i++) {
      const wx = ((i + 0.5) / cols) * 2 * w - w;
      const warm = 0.75 + r() * 0.5;
      g.box([wx, y + 0.12 * k, 0.51], [0.095 * k, 0.15 * k, 0.02], { c: mul(mixc(C.gold, C.ember, r() * 0.4), warm), mat: MAT.paper, glow: 1.25, rim: 0 });
    }
    x += w * 2 + r() * 0.1;
  }
}

// ---------------------------------------------------------------- the Shoal, and the Bell Shards

function shoal(s: Site, cells: number, shards: boolean, light: string): Live {
  const dusk = light === 'dusk';
  const rock = mul(mixc(C.dust, C.bone, 0.3), 0.8);
  const x0 = at(shards ? -3 : 3);
  const x1 = at(shards ? 160 : 152);
  // The rock comes in narrow where the boat lies up against it.
  const notch = (x: number): number => max(shards ? 1 - smooth(at(20), at(30), x) : 0, shards ? 0 : smooth(at(120), at(128), x));
  back(s, x0, x1, (x) => [1.62 + 0.12 * sin(x * 1.9) + 0.07 * sin(x * 5), -2.9 + 1.95 * notch(x) + 0.15 * sin(x * 2.7)], (x, z, y) => {
    const n = 0.8 + 0.2 * sin(x * 3.1 + z * 2) + 0.12 * sin(x * 9 - z * 7);
    // Dark and weedy at the waterline, dry and pale above it.
    return mixc(mul(mixc(C.teal, C.slate, 0.6), 0.16), mul(rock, n), smooth(-0.05, 0.04, y));
  }, MAT.stone, { bump: 0.13, high: 0.16 });
  boulders(s, at(18), at(118), -2.9, 13, 0.34, mul(rock, 0.85));
  boulders(s, at(-30), at(190), -5.5, 9, 0.5, mul(mixc(rock, C.slate, 0.4), 0.6));
  boulders(s, at(6), at(150), 1.75, 8, 0.13, mul(rock, 0.55));
  for (let i = 0; i < 340; i++) {
    // Weed, hanging out of the cracks.
    const x = s.r() * WRAP;
    s.blade(x, -1.8 - s.r() * 0.8, 0.12 + s.r() * 0.1, mul(mixc(C.teal, C.sage, s.r()), 0.35), 0);
  }
  // The top of a bell tower, to the sill of its last window.
  const g = s.fig(at(40.5), -2.15, 0.08);
  const R = 0.72;
  const wall = mul(mixc(C.bone, C.dust, 0.45), 0.62);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) {
    const e = ((i + (j % 2) * 0.5) / 20) * TAU;
    const y = 0.02 + j * 0.155;
    // The window, an arch toward us; and broken along the top, lower to one side.
    const o = abs(((e + PI) % TAU) - PI - PI / 2 + 0);
    if (o < (j < 8 ? 0.44 : 0.3) && j > 1 && j < 10) continue;
    if (j > 9 + 1.7 * sin(e + 0.9) + rnd(i, j) * 1.2) continue;
    g.box([cos(e) * R, y, sin(e) * R], [0.075, 0.074, 0.115], { c: mul(wall, 0.72 + rnd(i * 7 + j, 5) * 0.5 - (j < 2 ? 0.25 : 0)), mat: MAT.stone }, [cos(e), 0, sin(e)]);
  }
  // The dark inside it, and the sill.
  g.ball([0, 0.62, -0.1], [R * 0.84, 0.78, R * 0.8], { c: mul(C.ink, 0.55), mat: MAT.stone, seg: 10, rim: 0 });
  g.box([0, 0.33, R + 0.02], [0.4, 0.045, 0.12], { c: mul(wall, 1.2), mat: MAT.stone });
  boulders(s, at(26), at(56), -1.55, 5, 0.12, wall);
  if (sea.seed) sapling(s, at(40.5), -1.45, 0.42);
  // What is left of the hills, a long way off.
  s.rise(at(-420), at(560), [-38, -40, -42], 1.4, (x, z) => (z > -39 ? -0.3 : max(-0.2, 1.5 * sin(x * 0.085 + 1) + 0.6 * sin(x * 0.21) - 0.55)), () => mul(mixc(C.slate, C.plum, dusk ? 0.6 : 0.1), dusk ? 0.3 : 0.5), MAT.earth);
  if (shards) {
    // Bronze, in pieces the size of houses: a curved wall of it on its side, green where the sea has been at it.
    const piece = (cell: number, z: number, W: number, H: number, yaw: number, taken: boolean, mark: boolean): void => {
      const f = s.fig(at(cell), z, yaw);
      const bronze = mixc(C.brass, C.gold, 0.2);
      const NU = 18;
      for (let k = 0; k < 6; k++) {
        const pts: P3[] = [];
        for (let i = 0; i <= NU; i++) {
          const v = i / NU;
          const e = (v - 0.5) * 1.9;
          const top = H * sin(v * PI * 0.8 + 0.3) * (0.93 + 0.07 * sin(i * 2.9));
          pts.push([sin(e) * W * 0.62, ((k + 0.5) / 6) * top, cos(e) * W * 0.36 - W * 0.36 + (k / 6) ** 2 * 0.16]);
        }
        f.strip(pts, (H / 6) * 1.12, [0, 1, 0.16], { c: (_u, v) => mul(mixc(bronze, mixc(C.teal, C.sage, 0.4), smooth(0.35, 0.75, 0.5 + 0.5 * sin(v * 23 + k * 2.3) * sin(v * 9 + k)) * 0.75), 0.5 + 0.07 * k), mat: MAT.metal, rim: 0.7 });
      }
      // The rolled lip along the top, bright where it broke.
      const lip: P3[] = [];
      for (let i = 0; i <= NU; i++) {
        const v = i / NU;
        const e = (v - 0.5) * 1.9;
        lip.push([sin(e) * W * 0.62, H * sin(v * PI * 0.8 + 0.3) * (0.93 + 0.07 * sin(i * 2.9)), cos(e) * W * 0.36 - W * 0.36 + 0.17]);
      }
      f.tube(lip, [0.055], { c: mul(mixc(C.gold, C.brass, 0.3), 0.85), mat: MAT.metal, seg: 7 });
      if (taken) {
        // A ragged gap, bright along the edge it was struck from.
        const y = H * 0.42;
        f.strip([[-0.2, y - 0.02, 0.04], [-0.11, y + 0.03, 0.045], [-0.02, y - 0.02, 0.045], [0.07, y + 0.02, 0.045], [0.18, y - 0.03, 0.04]], [0.03, 0.27, 0.2, 0.31, 0.05], [0, 1, 0], { c: mul(C.ink, 0.4), mat: MAT.stone, rim: 0 });
        f.rod([[-0.2, y - 0.01, 0.05], [-0.11, y + 0.165, 0.05], [-0.02, y + 0.08, 0.05], [0.07, y + 0.175, 0.05], [0.18, y - 0.01, 0.05]], 0.012, { c: mul(C.gold, 0.9), mat: MAT.metal });
      }
      // The founder's mark: a ring and a bar.
      if (mark) {
        const ring: P3[] = [];
        for (let i = 0; i <= 14; i++) ring.push([0.34 + cos((i / 14) * TAU) * 0.13, H * 0.5 + sin((i / 14) * TAU) * 0.13, 0.05]);
        f.tube(ring, [0.014], { c: mul(C.gold, 0.9), mat: MAT.metal, seg: 5 });
        f.rod([[0.34, H * 0.5 - 0.2, 0.05], [0.34, H * 0.5 + 0.2, 0.05]], 0.013, { c: mul(C.gold, 0.9), mat: MAT.metal });
      }
    };
    piece(51, -1.75, 2.0, 1.15, -0.12, sea.taken1, false);
    piece(88, -1.95, 1.7, 0.95, 0.2, sea.taken2, true);
    piece(110, -4.6, 1.5, 0.62, 0.5, false, false);
    piece(146, -5.6, 2.3, 0.95, -0.5, false, false);
    piece(66, -8.5, 3.6, 1.5, 0.3, false, false);
    piece(12, -10, 3.0, 1.1, -0.3, false, false);
    s.lamp([at(51), 0.8, -0.8], 1.5, dusk ? [0.7, 0.4, 0.2] : [0.32, 0.34, 0.3]);
  }
  void cells;
  return ({ m, t, letter }) => {
    if (shards) quiet(m, at(7), -1.62, t, { yaw: 0.1 });
    if (sea.ferry) quiet(m, at(139), -1.7, t, { yaw: -0.08 });
    if (sea.fitted) {
      // The patched bell, hung in the last window of the stump.
      const q = new Fig(m, NONE, [at(40.5) + 0.05, 0.7, -1.62], 1, 1, 0, 0.045);
      q.turn(sea.ringing ? 0.3 * sin(t * 2.2) : 0);
      const sw = sea.ringing ? 0.1 * sin(t * 2.2) : 0;
      q.rod([[0, 0.62, 0], [sw * 0.3, 0.42, 0]], 0.012, { c: C.bone, mat: MAT.cloth });
      q.tube([[sw * 0.3, 0.44, 0], [sw * 0.4, 0.41, 0], [sw * 0.7, 0.26, 0], [sw, 0.1, 0], [sw * 1.1, 0.04, 0]], [0.04, 0.11, 0.14, 0.17, 0.22], { c: (u) => mul(mixc(C.brass, C.gold, u > 0.4 && u < 0.6 ? 0.8 : 0.2), 0.95), mat: MAT.metal, seg: 14 });
    }
    // The pieces humming: a shiver of light off the lip.
    if (shards) for (const [c, y, n] of [[51, 1.3, 7], [88, 1.08, 5]]) for (let i = 0; i < n; i++) {
      const v = frac(t * 0.35 + i / n);
      const p = toPage([at(c) + (rnd(i, c) - 0.5) * 1.5, y + v * 0.55, -1.7]);
      letter(p[0] + 5 * sin(t * 3 + i), p[1], 8, '~', mul(C.gold, 0.8 * sin(v * PI)), 0.2 * sin(t + i), 0);
    }
  };
}

/** Names pressed into a stone, a line or two short ones to a row: dark in it, and too weathered to read from the path. */
function pressed(s: Site, g: Fig, w: number, d: number, y0: number, y1: number): void {
  for (let y = y0; y < y1; y += 0.115) {
    let f = -w * 0.62;
    while (f < w * 0.5) {
      const l = min(w * 0.62 - f, 0.1 + s.r() * w * 0.8);
      const u = (f + l / 2) / w;
      const z = d * Math.sqrt(max(0.05, 1 - u * u)) + 0.014;
      g.strip([[f, y, z], [f + l, y + (s.r() - 0.5) * 0.01, z]], 0.034, [0, 1, 0], { c: mul(C.ink, 0.7), mat: MAT.paper, rim: 0, g: 0.6 });
      f += l + 0.05;
    }
  }
}

/** A glass seedling: a stem and leaves, catching what light there is. */
function sapling(s: Site, x: number, z: number, h: number, c: RGB = C.frost): void {
  const g = s.fig(x, z);
  g.hang = 0;
  g.give = 0.1;
  g.tube([[0, -0.03, 0], [0.02, h * 0.5, 0], [0, h, 0]], [0.017, 0.013, 0.006], { c, mat: MAT.glass, seg: 6, glow: 0.12 });
  for (const [q, y, l] of [[-1, 0.5, 0.17], [1, 0.62, 0.19], [-1, 0.82, 0.13], [1, 0.9, 0.12]]) g.strip([[0, h * y, 0], [q * l * 0.6, h * y + l * 0.7, 0.03], [q * l, h * y + l * 0.75, 0.05]], [0.012, 0.075, 0.004], [0, 0.4, 1], { c, mat: MAT.glass, glow: 0.22 });
  s.lamp([x, h + 0.1, z + 0.3], 0.9, [0.35, 0.5, 0.6]);
}

// ---------------------------------------------------------------- the Kiln Island

const KX = at(262);
function kilnisle(s: Site, cells: number): Live {
  const ash = mul(mixc(C.bone, C.dust, 0.42), 0.55);
  s.turf = mul(ash, 0.7);
  // The island: packed ash from the tideline up, rising behind to a low back of heather.
  const h = (x: number, z: number): number => {
    const shore = smooth(at(20) - max(0, -z - 2) * 0.12, at(35) + max(0, -z - 3) * 0.1, x);
    const roll = 0.5 + 0.5 * sin(x * 0.5 + z * 0.3);
    return -0.2 + 0.22 * shore + shore * smooth(-3.2, -7.5, z) * (0.35 + 0.5 * roll) + shore * smooth(0.6, 1.9, z) * 0.05 * sin(x * 3) - smooth(-11, -14, z) * 1.6;
  };
  lay(s, at(8), at(cells) + 14, [2.3, 1.4, 0.7, 0, -0.7, -1.4, -2.2, -3, -4, -5.2, -6.6, -8.2, -10, -12, -14], 0.3, h, (x, z, y) => {
    const n = 0.85 + 0.15 * sin(x * 2.1 + z * 3) + 0.1 * sin(x * 7 - z * 5);
    const heath = smooth(-4, -7, z) * (0.5 + 0.5 * sin(x * 1.7 + z * 2.3)) * 0.55;
    const near = smooth(3.2, 0.6, Math.hypot((x - KX) * 0.8, z + 1.2));
    const base = mixc(mixc(mul(C.slate, 0.25), mul(ash, n), smooth(-0.06, 0.03, y)), mul(C.plum, 0.4), heath);
    return sea.out ? base : mixc(base, mul(C.ember, 0.3), near * 0.5);
  }, MAT.earth);
  for (let i = 0; i < 1100; i++) {
    const z = -3.2 - s.r() * 6;
    s.blade(s.r() * WRAP, z, 0.16 + s.r() * 0.16, mul(mixc(C.plum, C.dust, s.r()), 0.45 + s.r() * 0.4), 0);
  }
  // The old stones, walking down into the sea and going on standing under it.
  const stone = mul(C.dust, 0.62);
  for (const [cell, z, hh, w] of [[4, -3.4, 0.95, 0.3], [16, -4.4, 1.2, 0.34], [-8, -5.6, 0.7, 0.3], [27, -6.3, 1.35, 0.36], [-20, -8, 0.5, 0.3], [6, -8.4, 0.8, 0.32]]) s.stone(at(cell), z, hh, w, { c: mul(stone, 0.8) });
  for (const [cell, w, hh] of [[62, 0.36, 1.45], [75.5, 0.33, 1.25], [136, 0.38, 1.5], [167, 0.42, 1.75], [189, 0.34, 1.3]]) pressed(s, s.stone(at(cell), -2.35 - s.r() * 0.3, hh, w, { c: stone, lean: 0 }), w, w * 0.52, 0.35, hh * 0.78);
  // The third from where the gate was: Merrin Fenn's.
  const mf = s.stone(at(89.5), -2.2, 1.85, 0.5, { c: mul(stone, 1.05), lean: 0, yaw: 0 });
  word(mf, 'MERRIN', 0, 1.24, 0.272, 0.125, mul(C.ink, 0.7));
  word(mf, 'FENN', 0, 1.04, 0.274, 0.125, mul(C.ink, 0.7));
  if (sea.coil) for (let i = 0; i < 4; i++) mf.tube([[0.1, 0.04 + i * 0.035, 0.5], [0.1, 0.07 + i * 0.035, 0.5]], [0.16 - i * 0.02, 0.13 - i * 0.016], { c: mul(C.bone, 0.85), mat: MAT.cloth, seg: 10 });
  // The new stones: hip-high, cut since the Flood, as close as people at a market.
  for (let i = 0; i < 58; i++) {
    const x = at(48 + i * 3.1 + s.r() * 2);
    const row = i % 3;
    if (abs(x - at(89.5)) < 0.7 && row === 0) continue;
    const g = s.fig(x, [-1.75, -3.1, -3.9][row] - s.r() * 0.35, (s.r() - 0.5) * 0.35);
    const hh = 0.55 + s.r() * 0.2;
    const w = 0.13 + s.r() * 0.04;
    const y = h(x, g ? [-1.95, -3.3, -4.1][row] : 0);
    g.tube([[0, y - 0.1, 0], [0, y + hh * 0.8, 0], [0.01, y + hh * 0.95, 0], [0.01, y + hh, 0]], [[w, 0.075], [w * 0.95, 0.07], [w * 0.7, 0.05], [w * 0.2, 0.015]], { c: mul(mixc(C.slate, C.dust, s.r()), 0.55), mat: MAT.stone, seg: 9 });
    pressed(s, g, w, 0.074, y + hh * 0.42, y + hh * 0.78);
  }
  // The ring round the Kiln, a gap in it where hers was; and Hesk's.
  for (const [cell, z, hh] of [[212, -2.9, 1.15], [303, -2.8, 1.2], [226, -5.2, 1.3], [246, -6.4, 1.2], [276, -6.5, 1.35], [296, -5.4, 1.15]]) pressed(s, s.stone(at(cell), z, hh, 0.36, { c: mul(stone, 0.9), lean: 0 }), 0.36, 0.19, 0.4, hh * 0.78);
  if (sea.own) {
    const o = s.stone(at(231), -1.75, 0.34, 0.15, { c: mul(C.slate, 0.55), lean: 0, yaw: 0 });
    word(o, 'ODALYS', 0, 0.17, 0.085, 0.04, mul(C.ember, 0.8), 0.25);
  }
  if (sea.out) {
    const q = s.stone(at(240.5), -2.1, 1.2, 0.42, { c: mul(stone, 0.85), lean: 0, yaw: 0 });
    const lit = sea.hesk === 'asked';
    if (sea.hesk) for (const [i, line] of ['HESK', 'FENN'].entries()) word(q, line, 0, 0.82 - i * 0.2, 0.238, 0.13, lit ? mul(C.ember, 1.3) : mul(C.bone, 0.7), lit ? 0.9 : 0);
  }
  // The Great Kiln: fed until the brick split. Stood up and gone, a ring of broken brick; put out, one side of it and the drift.
  const brick = mul(mixc(mixc(C.rose, C.brass, 0.5), C.dust, 0.3), 0.4);
  const KZ = -3.7;
  if (!sea.out && !sea.up) {
    beehive(s, KX, KZ, 2.15, 2.75, 1.25);
    // The splits, with the fire standing in them.
    const k = s.fig(KX, KZ);
    for (const [e0, y0, y1] of [[0.72, 0.5, 2.1], [-0.8, 0.35, 1.8], [0.25, 1.35, 2.45], [-0.32, 1.3, 2.3], [1.15, 0.3, 1.3]]) {
      const pts: P3[] = [];
      for (let i = 0; i <= 7; i++) {
        const y = y0 + ((y1 - y0) * i) / 7;
        const R = 2.15 * Math.sqrt(max(0.02, 1 - ((y / 2.75) * 0.965) ** 2.3)) + 0.02;
        const e = e0 + 0.055 * sin(i * 2.4 + e0 * 9);
        pts.push([sin(e) * R, y, cos(e) * R]);
      }
      k.strip(pts, [0.02, 0.06, 0.09, 0.07, 0.1, 0.06, 0.05, 0.01], [cos(e0), 0.2, -sin(e0)], { c: mixc(mul(C.gold, 1.4), C.ember, 0.35), mat: MAT.wax, glow: 1.5, rim: 0 });
    }
    s.lamp([KX - 1.3, 1.7, KZ + 2.6], 2.6, [1.6, 0.62, 0.22]);
  } else {
    const k = s.fig(KX, KZ);
    // Out: standing to one side. Up: nothing left but its foot.
    brokenKiln(k, 2.1, 2.4, mul(brick, 1.05), (e, i) => (sea.out ? 11 * Math.max(0, Math.min(1, 0.5 + 0.62 * sin(e + 2.0))) + 1 : 1.6 + 1.4 * sin(i * 2.7)));
    if (sea.out) {
      // What stood up and came down: every brick a letter out of somebody's name.
      const heap = (x: number, z: number): number => 1.0 * smooth(1.9, 0.1, Math.hypot(x - KX - 0.4, (z - KZ - 0.9) * 1.25)) - 0.05 + 0.05 * sin(x * 9 + z * 7);
      s.rise(KX - 1.7, KX + 2.5, [KZ + 2.4, KZ + 1.8, KZ + 1.3, KZ + 0.9, KZ + 0.4, KZ - 0.2], 0.16, heap, (x, z) => mul(mixc(C.dust, C.bone, 0.5 + 0.5 * sin(x * 5 + z * 9)), 0.4), MAT.script);
      drift(s, KX + 0.4, KZ + 1.7, 70, 1.8, 0.75, mul(C.bone, 0.8), 0.15);
    }
  }
  // Tamsin's crate of jars.
  const j = s.fig(at(189.5), -1.05, 0.12);
  const box = mul(C.brass, 0.42);
  j.box([0, 0.17, 0], [0.3, 0.17, 0.17], { c: box, mat: MAT.wood });
  for (const y of [0.04, 0.17, 0.3]) j.box([0, y, 0.18], [0.31, 0.035, 0.012], { c: mul(box, 1.4), mat: MAT.wood });
  [C.teal, C.lilac, C.gold, C.rose].forEach((c, i) => {
    const x = -0.21 + i * 0.14;
    j.tube([[x, 0.33, 0.03], [x, 0.36, 0.03], [x, 0.46, 0.03], [x, 0.5, 0.03], [x, 0.53, 0.03]], [0.045, 0.055, 0.055, 0.028, 0.03], { c: mul(c, 0.75), mat: MAT.glass, seg: 9, glow: 0.1 });
    j.tube([[x, 0.53, 0.03], [x, 0.565, 0.03]], [0.026, 0.024], { c: mul(C.brass, 0.7), mat: MAT.wood, seg: 7 });
  });
  if (sea.seed) sapling(s, at(215), -0.85, 0.5, mixc(C.teal, C.sage, 0.4));
  return ({ m, lights, t, letter, disc }) => {
    quiet(m, at(13.5), -1.5, t, { yaw: 0.04 });
    if (!sea.out && !sea.up) {
      smoke([KX, 2.9, KZ], t, 0, 11, 1.5, mul(C.dust, 0.42), disc);
      const p = toPage([KX, 1.0, KZ + 2.2]);
      disc(p[0], p[1], 330, mul(C.ember, 0.2 + 0.03 * sin(t * 6)));
    } else if (sea.up && !sea.out) {
      // The bed of the fire it left.
      const g = new Fig(m, lights, [KX, 0, KZ + 0.4], 1, 1, 0, 0.055);
      for (let i = 0; i < 9; i++) {
        const x = -1.3 + i * 0.33;
        g.flame([x, 0.05, 0.4 * sin(i * 2.1)], 0.35 + 0.25 * rnd(i, 3), t, i * 1.3, i === 4 ? 4.2 : 0.1, 1.05);
      }
    }
    // Ash coming down, slowly, straight.
    for (let i = 0; i < (sea.out ? 16 : 40); i++) {
      const v = frac(t * (0.05 + rnd(i, 91) * 0.05) + rnd(i, 92));
      const x = frac(rnd(i, 93) - CAM.x * 0.05) * 1000 - 20;
      letter(x + 6 * sin(t * 0.8 + i), 28 + v * 360, 6 + 4 * rnd(i, 94), '.', mul(C.bone, 0.75 * sin(PI * min(1, v * 1.05))), 0, 0);
    }
    if (!sea.out) for (let i = 0; i < 26; i++) {
      const v = frac(t * (0.09 + 0.08 * rnd(i, 5)) + rnd(i, 6));
      const p = toPage([KX + (rnd(i, 7) - 0.5) * 2.4 + 0.3 * sin(t + i), 0.6 + v * 4, KZ + 1.6]);
      if (p[0] > -10 && p[0] < 970) letter(p[0], p[1], 6 + 3 * rnd(i, 8), v < 0.5 ? '*' : '.', mul(v < 0.4 ? C.gold : C.ember, 1.5 * sin(PI * v)), i, 0);
    }
  };
}

// ---------------------------------------------------------------- the Still

/** Every one the same height, the same white, the same distance from the next. */
const HOMES: Array<{ c: number; w: number; kind: 'house' | 'post' | 'bread' | 'school' | 'keeper' }> = [
  { c: 41, w: 1.95, kind: 'house' }, { c: 75, w: 1.95, kind: 'house' }, { c: 111, w: 2.2, kind: 'post' }, { c: 213, w: 2.2, kind: 'bread' },
  { c: 260, w: 1.8, kind: 'house' }, { c: 356, w: 1.8, kind: 'house' }, { c: 401, w: 2.9, kind: 'school' }, { c: 473, w: 1.95, kind: 'house' }, { c: 508, w: 2.05, kind: 'keeper' },
];
function still(s: Site, cells: number, light: string): Live {
  const { r, night } = s;
  const day = light === 'day';
  const k = night ? 0.66 : day ? 0.95 : 0.85;
  const white = mul(mixc(C.paper, C.bone, 0.3), k);
  const pale = mul(mixc(C.bone, C.dust, 0.3), k * 0.8);
  const x0 = at(-14);
  const x1 = at(566);
  // The street: pale, level, swept. It stands on a harbour wall, and the sea is flat behind it.
  const quay = at(26);
  const top = (x: number, z: number): number => (x < quay && z < -0.95 ? -0.3 : x < x0 + 0.1 || x > x1 - 0.1 ? -0.3 : 0.014);
  s.rise(x0, x1, [2.3, 1.6, 0.9, 0.3, -0.3, -0.9, -1.5, -2.2, -3, -4, -5.4], 0.27, top, (x, z) => {
    // Swept in the same strokes from one end to the other.
    const stroke = frac(x * 1.55 + z * 0.55) < 0.13 ? 0.82 : 1;
    return mul(pale, stroke * (0.9 + 0.1 * sin(x * 0.9 + z)));
  }, MAT.stone);
  // The face of the quay where the Quiet is tied up, and two posts for her.
  const q = s.fig(0, 0);
  q.box([(x0 + quay) / 2, -0.12, -0.93], [(quay - x0) / 2, 0.13, 0.05], { c: mul(white, 0.8), mat: MAT.stone });
  for (const c of [1, 21]) s.fig(at(c), -0.86).tube([[0, -0.2, 0], [0, 0.3, 0], [0, 0.33, 0]], [0.055, 0.05, 0.065], { c: mul(C.brass, 0.5), mat: MAT.wood, seg: 8 });
  // The harbour wall, the length of the street, behind the houses.
  q.box([(quay + x1) / 2, 0.2, -5.5], [(x1 - quay) / 2, 0.42, 0.13], { c: mul(white, 0.75), mat: MAT.stone });
  q.box([(quay + x1) / 2, 0.64, -5.5], [(x1 - quay) / 2, 0.035, 0.17], { c: mul(white, 0.95), mat: MAT.stone });
  const roof = mul(mixc(C.slate, C.dust, 0.45), night ? 0.5 : 0.55);
  for (const o of HOMES) {
    const x = at(o.c);
    const g = s.fig(x, -3.9);
    const w = o.w / 2;
    const H = o.kind === 'school' ? 2.75 : 2.35;
    const D = 0.85;
    g.box([0, H / 2, 0], [w, H / 2, D], { c: (u, v) => mul(white, 0.88 + 0.12 * v + 0.03 * sin(u * 9)), mat: MAT.stone });
    // A plain pitch, course on course of slate, and one chimney with no smoke.
    const rh = 0.62;
    for (let i = 0; i < 6; i++) {
      const a = i / 6;
      g.strip([[0, H - 0.08 + rh * a, D + 0.16 - (D + 0.16) * a], [0, H - 0.08 + rh * (a + 0.19), D + 0.16 - (D + 0.16) * (a + 0.17)]], o.w + 0.24, [1, 0, 0], { c: mul(roof, 0.78 + 0.07 * i + (i % 2) * 0.12), mat: MAT.stone });
    }
    for (const e of [-1, 1]) s.gable(g, w, H - 0.02, rh * 0.9, e * 0.02, white, MAT.stone, 0.085);
    g.box([w * 0.55, H + rh + 0.06, -0.1], [0.12, 0.26, 0.12], { c: mul(white, 0.8), mat: MAT.stone });
    // One window, one door, one step.
    const lit = o.kind === 'keeper' && !day;
    const frame = mul(C.dust, 0.7);
    const wx = o.kind === 'school' ? 0 : -w * 0.45;
    if (o.kind !== 'school') s.window(g, wx, o.kind === 'post' ? 1.75 : 1.5, D + 0.02, 0.24, 0.26, lit, frame);
    g.box([wx, (o.kind === 'post' ? 1.75 : 1.5) - 0.31, D + 0.05], [0.31, 0.03, 0.06], { c: mul(white, 1.05), mat: MAT.stone });
    if (lit) s.lamp([x + wx, 1.45, -2.4], 2.6, [1.9, 1.15, 0.5]);
    const dx = w * (o.kind === 'school' ? 0.72 : 0.5);
    const door = mul(o.kind === 'house' ? C.dust : o.kind === 'keeper' ? C.brass : C.teal, 0.55);
    g.box([dx, 0.84, D + 0.012], [0.31, 0.84, 0.02], { c: door, mat: MAT.wood });
    for (const e of [-0.15, 0.15]) g.box([dx + e, 0.95, D + 0.036], [0.105, 0.58, 0.008], { c: mul(door, 0.72), mat: MAT.wood });
    for (const e of [-1, 1]) g.box([dx + e * 0.34, 0.86, D + 0.03], [0.035, 0.88, 0.035], { c: mul(white, 0.85), mat: MAT.stone });
    g.box([dx, 1.75, D + 0.03], [0.375, 0.04, 0.04], { c: mul(white, 0.85), mat: MAT.stone });
    g.ball([dx + 0.23, 0.82, D + 0.05], 0.022, { c: C.brass, mat: MAT.metal, seg: 6 });
    g.box([dx, 0.05, D + 0.2], [0.42, 0.055, 0.17], { c: mul(white, 0.95), mat: MAT.stone });
    // A bracket for a lamp over every door, and nothing burning in any of them.
    g.rod([[dx - 0.42, 1.95, D], [dx - 0.42, 2.0, D + 0.24]], 0.012, { c: mul(C.slate, 0.7), mat: MAT.metal });
    g.tube([[dx - 0.42, 1.96, D + 0.24], [dx - 0.42, 1.92, D + 0.24], [dx - 0.42, 1.72, D + 0.24], [dx - 0.42, 1.7, D + 0.24]], [0.02, 0.085, 0.06, 0.065], { c: mul(C.frost, 0.2), mat: MAT.glass, seg: 8 });
    const sign = o.kind === 'post' ? 'POST' : o.kind === 'bread' ? 'BREAD' : o.kind === 'school' ? 'SCHOOL' : '';
    if (sign) {
      const sy = o.kind === 'school' ? 2.2 : 2.12;
      g.box([0, sy, D + 0.17], [sign.length * 0.088 + 0.09, 0.125, 0.02], { c: mul(C.teal, 0.3), mat: MAT.wood });
      word(g, sign, 0, sy, D + 0.2, 0.15, C.paper, 0.45);
    }
    if (o.kind === 'post') {
      // Pigeonholes through the open hatch, every one of them full.
      g.box([wx, 1.05, D + 0.008], [0.42, 0.34, 0.015], { c: mul(C.ink, 0.6), mat: MAT.wood });
      for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) g.box([wx - 0.34 + a * 0.136, 0.8 + b * 0.165, D + 0.035], [0.052, 0.03 + r() * 0.025, 0.012], { c: mul(r() > 0.5 ? C.bone : C.frost, 0.7), mat: MAT.paper });
      for (let b = 0; b < 5; b++) g.box([wx, 0.715 + b * 0.165, D + 0.04], [0.43, 0.012, 0.03], { c: mul(C.brass, 0.5), mat: MAT.wood });
      g.box([wx, 0.66, D + 0.13], [0.48, 0.025, 0.13], { c: mul(C.brass, 0.6), mat: MAT.wood });
      g.tube([[w - 0.1, 0, D + 0.3], [w - 0.1, 0.24, D + 0.3], [w - 0.1, 0.22, D + 0.3]], [0.1, 0.13, 0.115], { c: mul(C.dust, 0.6), mat: MAT.metal, seg: 10 });
    }
    if (o.kind === 'bread') {
      // Loaves on the sill board, all of a size.
      g.box([wx, 1.12, D + 0.14], [0.4, 0.022, 0.13], { c: mul(C.brass, 0.6), mat: MAT.wood });
      for (let a = 0; a < 5; a++) g.ball([wx - 0.31 + a * 0.155, 1.18, D + 0.15], [0.065, 0.045, 0.085], { c: mul(C.brass, 0.95), mat: MAT.skin, seg: 7 });
    }
    if (o.kind === 'school') {
      // Slates along the wall, chalked; and the bell over the door that nobody has to ring twice.
      for (const e of [-0.95, -0.32, 0.31]) {
        g.box([e, 1.5, D + 0.03], [0.24, 0.32, 0.02], { c: mul(C.brass, 0.5), mat: MAT.wood });
        g.box([e, 1.5, D + 0.045], [0.21, 0.29, 0.02], { c: mul(C.slate, 0.35), mat: MAT.stone });
        for (let a = 0; a < 4; a++) g.strip([[e - 0.16, 1.68 - a * 0.12, D + 0.07], [e + 0.05 + r() * 0.1, 1.68 - a * 0.12, D + 0.07]], 0.055, [0, 1, 0], { c: mul(C.paper, 0.8), mat: MAT.script, rim: 0, g: 0.6 });
      }
      g.rod([[-w - 0.02, 2.3, D], [-w - 0.02, 2.36, D + 0.3]], 0.018, { c: C.slate, mat: MAT.metal });
      g.tube([[-w - 0.02, 2.33, D + 0.28], [-w - 0.02, 2.28, D + 0.28], [-w - 0.02, 2.1, D + 0.28]], [0.02, 0.07, 0.12], { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 12 });
    }
  }
  // The market: three stalls under striped awnings.
  for (const c of [153, 171, 189]) {
    const g = s.fig(at(c), -2.35);
    const post = mul(C.brass, 0.45);
    for (const e of [-1, 1]) for (const z of [0, 0.62]) g.rod([[e * 0.5, 0, -z], [e * 0.5, z ? 1.85 : 1.62, -z]], 0.022, { c: post, mat: MAT.wood });
    for (let i = 0; i < 8; i++) {
      const x = -0.525 + i * 0.15;
      const cl = i % 2 ? white : mul(C.rose, night ? 0.4 : 0.55);
      g.strip([[x, 1.88, -0.68], [x, 1.78, -0.3], [x, 1.62, 0.1], [x, 1.5, 0.13]], [0.152, 0.152, 0.152, 0.09], [1, 0, 0], { c: cl, mat: MAT.cloth });
    }
    g.box([0, 0.72, -0.22], [0.52, 0.03, 0.26], { c: mul(C.brass, 0.6), mat: MAT.wood });
    g.box([0, 0.36, 0.02], [0.5, 0.34, 0.015], { c: mul(C.brass, 0.38), mat: MAT.wood });
    // The same six of everything.
    for (let i = 0; i < 12; i++) g.ball([-0.42 + (i % 6) * 0.165, 0.8, -0.1 - (i > 5 ? 0.2 : 0)], [0.062, 0.058, 0.062], { c: mul(c === 153 ? C.sage : c === 171 ? C.gold : mixc(C.rose, C.brass, 0.5), 0.7), mat: MAT.wax, seg: 7 });
    if (c === 171) {
      g.rod([[0.36, 0.76, -0.05], [0.36, 1.12, -0.05]], 0.012, { c: C.brass, mat: MAT.metal });
      g.rod([[0.22, 1.1, -0.05], [0.5, 1.1, -0.05]], 0.009, { c: C.brass, mat: MAT.metal });
      for (const e of [0.23, 0.49]) g.tube([[e, 0.93, -0.05], [e, 0.91, -0.05]], [0.06, 0.045], { c: C.brass, mat: MAT.metal, seg: 9 });
    }
  }
  // The two gardens: a low wall between, a blue gate, and the same kingcups down both sides of it.
  const [ga, gb, gm] = [at(278), at(345), at(310)];
  s.patch(ga, gb, -1.5, -3.2, 0.03, mul(mixc(C.brass, C.slate, 0.55), night ? 0.2 : 0.3), MAT.earth);
  s.wall(gm, gm + 0.02, -1.3, -3.2, 0.72, mul(white, 0.85), 0);
  const cup = (x: number, z: number, h: number, c: RGB): void => {
    const g = s.fig(x, z);
    g.hang = 0;
    g.give = 0.1;
    g.rod([[0, 0, 0], [0.01, h, 0]], 0.009, { c: mul(C.sage, 0.45), mat: MAT.leaf });
    for (const e of [-1, 1]) g.strip([[0, h * 0.2, 0], [e * 0.07, h * 0.5, 0.02], [e * 0.11, h * 0.46, 0.03]], [0.01, 0.045, 0.004], [0, 0.4, 1], { c: mul(C.sage, 0.4), mat: MAT.leaf });
    for (let i = 0; i < 5; i++) { const e = (i / 5) * TAU; g.strip([[0.01, h, 0.01], [0.01 + cos(e) * 0.045, h + sin(e) * 0.035 + 0.01, 0.035]], [0.016, 0.042], [-sin(e), cos(e), 0.2], { c, mat: MAT.wax, glow: 0.08 }); }
  };
  for (let row = 0; row < 3; row++) for (let i = 0; i < 26; i++) {
    const x = ga + 0.15 + i * ((gb - ga - 0.3) / 25);
    if (abs(x - gm) < 0.16) continue;
    const by = 1 - smooth(0.4, 1.4, abs(x - gm));
    cup(x, -1.75 - row * 0.55, 0.2 + 0.2 * by, mul(by > 0.3 ? C.gold : mixc(C.sage, C.gold, 0.3), night ? 0.55 : 0.85));
  }
  const gate = s.fig(at(270), -2.0);
  for (let i = 0; i < 6; i++) gate.box([-0.25 + i * 0.1, 0.42, 0], [0.036, 0.4 + 0.05 * sin((i / 5) * PI), 0.014], { c: mul(mixc(C.frost, C.teal, 0.3), 0.62), mat: MAT.wood });
  for (const y of [0.2, 0.62]) gate.box([0, y, 0.022], [0.3, 0.03, 0.012], { c: mul(mixc(C.frost, C.teal, 0.3), 0.75), mat: MAT.wood });
  for (const e of [-0.36, 0.36]) gate.box([e, 0.48, 0], [0.05, 0.5, 0.05], { c: white, mat: MAT.stone });
  // The well, its roof and its bucket, and a bench facing nothing in particular.
  const w = s.fig(at(446), -2.4);
  w.tube([[0, 0, 0], [0, 0.55, 0], [0, 0.58, 0], [0, 0.58, 0]], [0.42, 0.4, 0.44, 0.33], { c: (u, v) => mul(white, 0.72 + 0.2 * v + 0.1 * sin(u * 50)), mat: MAT.stone, seg: 18 }, false);
  w.ball([0, 0.55, 0], [0.36, 0.022, 0.36], { c: mul(C.ink, 0.25), mat: MAT.stone, seg: 12, rim: 0 });
  for (const e of [-1, 1]) w.rod([[e * 0.38, 0.5, 0], [e * 0.38, 1.6, 0]], 0.03, { c: mul(C.brass, 0.5), mat: MAT.wood });
  w.rod([[-0.4, 1.35, 0], [0.4, 1.35, 0]], 0.035, { c: mul(C.brass, 0.6), mat: MAT.wood });
  for (const e of [-1, 1]) w.strip([[0, 1.55, e * 0.42], [0, 1.85, 0]], 1.1, [1, 0, 0], { c: mul(roof, 1.1), mat: MAT.stone });
  w.rod([[0.08, 1.33, 0], [0.08, 0.92, 0]], 0.009, { c: C.brass, mat: MAT.cloth });
  w.tube([[0.08, 0.9, 0], [0.08, 0.72, 0]], [0.1, 0.075], { c: mul(C.brass, 0.6), mat: MAT.wood, seg: 9 });
  const b = s.fig(at(459), -2.0);
  b.box([0, 0.42, 0], [0.42, 0.022, 0.13], { c: mul(C.brass, 0.6), mat: MAT.wood });
  for (const e of [-0.34, 0.34]) b.box([e, 0.21, 0], [0.025, 0.21, 0.11], { c: mul(C.brass, 0.45), mat: MAT.wood });
  // The sea wall at the street's end, whitewashed, and after the Release a lamp on it that is not lit.
  const [wa, wb] = [at(533), at(566)];
  for (let j = 0; j < 4; j++) for (let x = wa + (j % 2) * 0.16; x < wb; x += 0.34) q.box([x, 0.11 + j * 0.17, -1.5], [0.165, 0.082, 0.16], { c: mul(white, 0.82 + r() * 0.16), mat: MAT.stone });
  q.box([(wa + wb) / 2, 0.74, -1.5], [(wb - wa) / 2 + 0.1, 0.04, 0.2], { c: white, mat: MAT.stone });
  if (sea.left) {
    const l = s.fig(at(550), -1.5, 0.3, 1, 0.78);
    const br = mul(mixc(C.brass, C.gold, 0.3), 0.7);
    l.box([0, 0.02, 0], [0.12, 0.02, 0.12], { c: br, mat: MAT.metal });
    for (const e of [-1, 1]) for (const f of [-1, 1]) l.rod([[e * 0.1, 0.04, f * 0.1], [e * 0.085, 0.33, f * 0.085]], 0.009, { c: br, mat: MAT.metal });
    l.tube([[0, 0.33, 0], [0, 0.4, 0], [0, 0.44, 0]], [0.135, 0.05, 0.02], { c: br, mat: MAT.metal, seg: 12 });
    l.tube([[0, 0.05, 0], [0, 0.16, 0]], [0.035, 0.03], { c: mul(C.bone, 0.8), mat: MAT.wax, seg: 8 });
  }
  void cells;
  return ({ m, t }) => quiet(m, at(10.5), -1.55, t * 0.5, { yaw: 0 });
}

// ---------------------------------------------------------------- the Ink Sea

function inksea(s: Site): Live {
  const x0 = at(-3);
  const x1 = at(299);
  const [ca, cb] = [at(167), at(187)];
  // Low islands of letters; between two of them the clear water, and only a spit of letters across it.
  const pinch = (x: number): number => smooth(ca - 0.5, ca + 0.15, x) * (1 - smooth(cb - 0.15, cb + 0.5, x));
  const edge: Edge = (x) => {
    const p = pinch(x);
    const n = smooth(at(26), at(17), x);
    return [(1.5 + 0.3 * sin(x * 0.8 + 1) + 0.1 * sin(x * 3.3)) * (1 - p) + 0.42 * p, (-2.7 + 0.35 * sin(x * 0.63)) * (1 - max(p, n)) + (-0.55 * p - 0.95 * n * (1 - p))];
  };
  const heap = (x: number, z: number): RGB => mul(mixc(mixc(C.slate, C.dust, 0.5 + 0.5 * sin(x * 1.9 + z * 2.6)), C.bone, 0.6 * (0.5 + 0.5 * sin(x * 4.3 - z * 3.1)) ** 2), 0.95);
  back(s, x0, x1, edge, (x, z, y) => mul(heap(x, z), 0.35 + 0.65 * smooth(-0.08, 0.04, y)), MAT.script, { bump: 0.16, high: 0.22, step: 0.2 });
  // The letters themselves, big enough to pick up, wracked along the back and the edge.
  for (let i = 0; i < 30; i++) {
    const x = x0 + 0.4 + (i / 30) * (x1 - x0 - 0.8);
    const p = pinch(x);
    if (p < 0.4 && x > at(24)) drift(s, x, -1.9 - 0.3 * sin(i), 13, 0.45, 0.42 + 0.2 * sin(i * 1.7), C.bone, 0.2);
    drift(s, x, 1.1 * (1 - p) + 0.2 * p, 4, 0.4, 0.05, C.bone, 0.13);
  }
  // Other islands, further out, and what is left of the ships that came to see.
  for (let i = 0; i < 9; i++) {
    const x = at(-60 + i * 48) + s.r();
    const z = -9 - (i % 3) * 5;
    const w = 1.6 + s.r() * 1.8;
    s.rise(x - w, x + w, [z + 0.9, z + 0.3, z - 0.3, z - 0.9], 0.3, (xx, zz) => 0.5 * smooth(1, 0, Math.hypot((xx - x) / w, (zz - z) / 1.0)) - 0.04 + 0.04 * sin(xx * 7), (xx, zz) => mul(heap(xx, zz), 0.7), MAT.script);
    drift(s, x, z + 0.4, 12, w * 0.7, 0.5, mul(C.bone, 0.7), 0.3);
  }
  for (const [cell, z, h, ln] of [[96, -7.5, 2.6, 0.5], [104, -7.8, 1.9, -0.2], [236, -11, 3.4, -0.7]]) {
    const g = s.fig(at(cell), z);
    const c = mul(C.slate, 0.3);
    g.tube([[0, -0.4, 0], [ln * 0.5, h * 0.55, 0], [ln, h, 0]], [0.09, 0.07, 0.035], { c, mat: MAT.wood, seg: 7 });
    g.rod([[ln * 0.6 - 0.75, h * 0.7, 0], [ln * 0.65 + 0.75, h * 0.62, 0]], 0.035, { c, mat: MAT.wood });
    g.strip([[ln * 0.6 - 0.3, h * 0.68, 0.03], [ln * 0.6 - 0.2, h * 0.45, 0.06], [ln * 0.6 - 0.33, h * 0.3, 0.05]], [0.7, 0.5, 0.2], [1, 0, 0], { c: mul(C.plum, 0.25), mat: MAT.cloth });
  }
  // The clear water: a window down, blue in the black, with steps of light going down into it.
  const mid = (ca + cb) / 2;
  for (const [a, b] of [[-0.62, -2.9], [1.75, 0.5]]) for (let i = 0; i < 5; i++) {
    const k = 1 - i / 5.5;
    const zc = (a + b) / 2;
    const hz = (abs(a - b) / 2) * k;
    s.fig(mid, zc).tube([[0, 0.006 + i * 0.004, 0], [0, 0.007 + i * 0.004, 0]], [[0.74 * k, hz], [0.002, 0.002]], { c: mul(mixc(C.teal, C.frost, i / 5), 0.4 + 0.14 * i), mat: MAT.water, glow: 0.5 + i * 0.2, seg: 22, rim: 0 }, false);
  }
  for (const [c, z] of [[34, -2.2], [92, -2.4], [146, -2.3], [214, -2.2], [262, -2.5]]) {
    const g = s.fig(at(c), z);
    g.tube([[0, -0.2, 0], [0.05, 0.7 + 0.3 * s.r(), 0], [0.05, 0.75 + 0.3 * s.r(), 0]], [0.08, 0.065, 0.03], { c: mul(C.brass, 0.4), mat: MAT.wood, seg: 8 });
  }
  s.lamp([mid, 0.35, -1.3], 2.2, [0.7, 1.25, 1.5]);
  return ({ m, lights, t, letter, disc }) => {
    quiet(m, at(8), -1.62, t * 0.6, { yaw: 0.03 });
    // The eclipse: a disc across the sun, and the light that gets round it.
    const [sx, sy] = [700 - CAM.x * 2.5, 86];
    const kz = metre(-36);
    const sun = new Fig(m, NONE, [CAM.x + (sx - 480) * kz, CAM.h - (sy - CAM.hz) * kz, -36], 1, 1, 0, 0.16);
    for (const [R, c, glow, z] of [[41, mul(C.ember, 1.1), 0.9, 0], [35.5, mul(C.gold, 1.3), 1.7, 0.1], [31.5, mul(C.ink, 0.1), 0, 0.2]] as Array<[number, RGB, number, number]>) {
      sun.ball([0, 0, z], [R * kz, R * kz, 0.04], { c, mat: MAT.wax, glow, seg: 24, rim: 0 });
    }
    for (let i = 0; i < 10; i++) disc(sx + cos(i * 0.628) * 74, sy + sin(i * 0.628) * 74, 116, mul(C.ember, 0.17 + 0.03 * sin(t * 1.3 + i * 2)));
    for (let i = 0; i < 22; i++) {
      const e = (i / 22) * TAU + t * 0.02;
      const R = 46 + 12 * rnd(i, 4) + 3 * sin(t * 1.3 + i * 2);
      letter(sx + cos(e) * R, sy + sin(e) * R, 9, i % 3 ? "'" : '*', mul(i % 2 ? C.ember : C.gold, 1.1), e + PI / 2, 0);
    }
    // Its light on the ink.
    for (let i = 0; i < 16; i++) {
      const y = 214 + i * i * 0.75;
      disc(sx + 9 * sin(t * 1.1 + i * 1.9) * (1 + i * 0.12), y, 34 + i * 3, mul(C.ember, 0.12 * (1 - i / 17)));
    }
    // What goes by under it: written coils, rising and going under a long way out.
    if (sea.humps) for (let k = 0; k < 4; k++) {
      const ph = t * 0.42 - k * 0.75;
      const up = 0.55 + 0.45 * sin(ph);
      const g = new Fig(m, NONE, [at(150) + k * 2.5 + 0.5 * sin(t * 0.15), -1.15 + 1.0 * up, -15], 1, 1, 0.12, 0.15);
      const pts: P3[] = [];
      const rr: number[] = [];
      for (let i = 0; i <= 14; i++) {
        const e = (i / 14) * PI;
        pts.push([-cos(e) * 1.25, sin(e) * 1.35 - 0.2, 0]);
        rr.push(0.44 - k * 0.055);
      }
      g.tube(pts, rr, { c: (u, v) => mul(u > 0.15 && u < 0.5 ? mixc(C.bone, C.lilac, 0.3) : mixc(C.plum, C.panel, 0.5), 0.55 + 0.25 * sin(v * 40)), mat: MAT.script, seg: 12, rim: 1.2 });
      for (let i = 2; i < 13; i += 2) g.strip([[pts[i][0], pts[i][1] + rr[i] * 0.9, 0], [pts[i][0] * 1.12, pts[i][1] + rr[i] + 0.34, 0]], [0.24, 0.02], [1, 0, 0], { c: mul(C.plum, 0.6), mat: MAT.script });
    }
    // And then all of it at once, standing up out of the ink over them.
    const g0 = since('leviathan', sea.great, t);
    if (sea.great) {
      const up = smooth(0, 3.2, g0);
      const g = new Fig(m, lights, [CAM.x + 1.6, -4.4 + 4.5 * up, -5.2], 2.0, -1, 0, 0.036);
      BODIES3.leviathan.draw(g, { t, pose: up < 1 ? 'windup' : 'idle', from: null, k: 1, wind: 0, flame: 0, palms: 0, weapon: '', seed: 1, going: 0, phase: 0, state: {} });
    }
  };
}

// ---------------------------------------------------------------- under it

function deep(s: Site): Live {
  // The floor: the first song, long pale lines laid one over another, like a stave nobody ever wrote notes on.
  lay(s, at(-90), at(390), [2.3, 1.4, 0.5, -0.4, -1.4, -2.6, -4, -6, -8.5, -12, -17, -24, -34], 0.6, (x, z) => 0.012 + 0.09 * smooth(-1.5, -6, z) * (1 + sin(x * 0.8 + z * 0.7)), (x, z) => mul(mixc(C.slate, C.teal, 0.25 + 0.2 * sin(x * 0.4 + z)), 0.3), MAT.earth);
  for (let i = 0; i < 46; i++) {
    const v = i / 46;
    const z = 1.9 - v * v * 24 - s.r() * 0.2;
    const w = (0.035 + s.r() * 0.05) * (1 + v * 3);
    const pts: P3[] = [];
    const N = 44;
    const a = 0.1 + v * 0.7;
    for (let k = 0; k <= N; k++) {
      const x = at(-90) + (k / N) * (at(390) - at(-90));
      pts.push([x, 0.05 + 0.1 * smooth(-1.5, -6, z) * (1 + sin(x * 0.8 + z * 0.7)) + v * 0.05, z + a * sin(x * 0.33 + i * 1.7) * 0.6 + 0.12 * sin(x * 1.1 + i)]);
    }
    new Fig(s.mesh, NONE, [0, 0, 0], 1, 1, 0, 0.066 * (1 + v * 1.4)).strip(pts, w, [0, 0.25, 1], { c: mul(mixc(C.frost, C.bone, s.r()), 0.6), mat: MAT.paper, glow: 0.4 + 0.45 * s.r(), rim: 0 });
  }
  const X = at(278);
  for (let i = 0; i < 5; i++) s.lamp([X - 6 + i * 2.6, 1.6, -3.6], 3.2, [0.9, 0.95, 1.2]);
  return ({ m, lights, t, letter, disc }) => {
    quiet(m, at(10), -1.55, t, { still: true, yaw: 0.1 });
    // The window they came down through, a long way up.
    const w = toPage([at(20) + CAM.x * 0.7, 9, -20]);
    disc(w[0], 34, 250, mul(C.teal, 0.28));
    disc(w[0], 30, 110, mul(C.frost, 0.3 + 0.03 * sin(t)));
    // It, asleep, along the floor of the aether: more of it than fits.
    const br = sin(t * 0.5);
    const p = toPage([X, 2.4, -7]);
    disc(p[0], p[1], 900 + 40 * br, mul(mixc(C.lilac, C.frost, 0.4), sea.lain ? 0.1 : 0.17 + 0.03 * br));
    const g = new Fig(m, lights, [X, -0.25, -8], 2.7, 1, 0, 0.04);
    BODIES3.firstname.draw(g, { t: t * (sea.lain ? 0.35 : 1), pose: 'idle', from: null, k: 1, wind: 0, flame: 0, palms: 0, weapon: '', seed: 1, going: 0, phase: 0, state: { sleep: 1 } });
    // Threads of light going up off it into the dark, thicker toward it; and letters going up like bubbles.
    for (let i = 0; i < 56; i++) {
      const x = X - 13 * rnd(i, 29) ** 1.4 + 5 * rnd(i, 30);
      const z = -4 - 9 * rnd(i, 31);
      const q = toPage([x + 0.25 * sin(t * 0.3 + i), 0, z]);
      if (q[0] < -10 || q[0] > 970) continue;
      const top = 20 + rnd(i, 33) * 150;
      const v = frac(t * 0.07 + rnd(i, 34));
      for (let k = 0; k < 15; k++) {
        const y = q[1] - (q[1] - top) * ((k + v) / 15);
        letter(q[0] + 4 * sin(y * 0.03 + t * 0.5 + i), y, 10, k % 3 ? ':' : "'", mul(i % 3 ? C.bone : C.gold, 1.15 * (1 - k / 17)), 0, 0);
      }
    }
    for (let i = 0; i < 34; i++) {
      const v = frac(t * (0.025 + rnd(i, 17) * 0.04) + rnd(i, 19));
      const x = frac(rnd(i, 11) - CAM.x * (0.03 + 0.03 * rnd(i, 13))) * 1000 - 20;
      letter(x + 8 * sin(t * 0.7 + i), 380 - v * 360, 9 + 5 * rnd(i, 18), 'AEILMNORSTUV'[i % 12], mul(rnd(i, 23) > 0.7 ? C.frost : C.dust, 0.8 * sin(PI * v)), 0.3 * sin(t * 0.5 + i), 0);
    }
  };
}

// ---------------------------------------------------------------- the Sea's Edge

function shoreEdge(s: Site): Live {
  const x0 = at(-3);
  const end = at(293);
  const held = sea.vell;
  const peb = held ? mul(mixc(C.dust, C.slate, 0.4), 0.75) : mul(mixc(C.dust, C.lilac, 0.35), 1.25);
  back(s, x0, held ? at(345) : end, (x) => [1.55 + 0.16 * sin(x * 1.3) + 0.06 * sin(x * 4), (held ? -1.55 : -2.75) + 0.2 * sin(x * 0.9) + 1.8 * smooth(at(27), at(18), x)], (x, z, y) => {
    const n = 0.75 + 0.25 * sin(x * 13 + z * 9) * sin(x * 7.7 - z * 15) + 0.12 * sin(x * 3 + z);
    // Toward the end of it the stones go pale and soft, the way a word does.
    const gone = held ? 0 : smooth(at(225), end, x);
    return mixc(mul(peb, n * (0.45 + 0.55 * smooth(-0.07, 0.03, y))), mul(mixc(C.lilac, C.paper, 0.5), 0.85), gone * 0.85);
  }, MAT.earth, { bump: 0.1, high: 0.1, step: 0.14, ends: [1.1, 0.9] });
  // Pebbles you could pick up.
  for (let i = 0; i < 190; i++) {
    const x = x0 + 0.5 + s.r() * (end - x0 - 0.9);
    if (x < at(28) && i % 2) continue;
    const z = i % 2 ? -1.0 - s.r() * 1.5 : 0.75 + s.r() * 0.6;
    const k = 0.03 + s.r() * 0.06;
    s.fig(x, z, s.r() * 3).ball([0, 0.03, 0], [k * 1.3, k * 0.7, k], { c: mul(mixc(peb, [C.bone, C.plum, C.teal][i % 3], 0.25), 0.7 + s.r() * 0.7), mat: MAT.stone, seg: 5, rim: 0.4 });
  }
  // Driftwood that was somebody's door.
  for (const [c, z, l, yaw] of [[72, -1.7, 0.7, 0.3], [140, -1.9, 0.9, -0.2], [186, -1.6, 0.6, 0.5], [122, 1.05, 0.4, 0.1]]) {
    const g = s.fig(at(c), z, yaw);
    g.tube([[-l, 0.05, 0], [-l * 0.3, 0.12, 0.03], [l * 0.5, 0.08, 0], [l, 0.16, 0.02]], [0.03, 0.055, 0.05, 0.02], { c: mul(C.brass, 0.38), mat: MAT.wood, seg: 7 });
    g.tube([[l * 0.3, 0.1, 0], [l * 0.5, 0.3, -0.05], [l * 0.45, 0.42, -0.04]], [0.025, 0.018, 0.006], { c: mul(C.brass, 0.38), mat: MAT.wood, seg: 5 });
  }
  if (held) {
    // Vell, across the water, exactly as it was on the evening of the Reading: lit, every window, every bracket.
    vell(s, at(-70), at(400), -19, 2.4, 1.0);
    vell(s, at(-110), at(440), -25, 4.0, 1.2);
    vell(s, at(-140), at(480), -31, 5.6, 1.5);
    // The clock tower, and the Court with its rose.
    const T = new Fig(s.mesh, NONE, [at(150), 0, -22], 1, 1, 0, 0.17);
    const stone = mul(mixc(C.slate, C.lilac, 0.3), 0.42);
    T.box([0, 3.7, 0], [0.75, 3.7, 0.7], { c: stone, mat: MAT.stone });
    T.box([0, 7.5, 0], [0.92, 0.14, 0.85], { c: mul(stone, 1.3), mat: MAT.stone });
    T.tube([[0, 7.6, 0], [0, 8.6, 0], [0, 10.4, 0]], [1.0, 0.6, 0.03], { c: mul(C.panel, 1.4), mat: MAT.stone, seg: 8 });
    T.ball([0, 6.2, 0.7], [0.52, 0.52, 0.06], { c: mul(C.gold, 1.2), mat: MAT.wax, glow: 1.4, seg: 14, rim: 0 });
    for (const [a, l] of [[0.5, 0.42], [2.4, 0.3]]) T.rod([[0, 6.2, 0.8], [sin(a) * l, 6.2 + cos(a) * l, 0.8]], 0.035, { c: C.ink, mat: MAT.metal });
    for (const y of [1.2, 2.6, 4.0]) T.box([0, y, 0.71], [0.12, 0.34, 0.02], { c: C.gold, mat: MAT.paper, glow: 1.25, rim: 0 });
    const K = new Fig(s.mesh, NONE, [at(222), 0, -23], 1, 1, 0, 0.17);
    K.box([0, 3.1, 0], [2.3, 3.1, 0.8], { c: stone, mat: MAT.stone });
    K.strip([[0, 6.15, 0.95], [0, 8.2, 0]], [4.8, 0.4], [1, 0, 0], { c: mul(C.panel, 1.4), mat: MAT.stone });
    K.ball([0, 4.75, 0.8], [0.85, 0.85, 0.06], { c: (u, v) => mixc(C.rose, C.gold, 0.5 + 0.5 * sin(u * 38) * sin(v * 9)), mat: MAT.glass, glow: 1.3, seg: 16, rim: 0 });
    for (const e of [-1.7, -1.25, 1.25, 1.7]) K.box([e, 4.2, 0.81], [0.12, 0.95, 0.02], { c: C.gold, mat: MAT.paper, glow: 1.2, rim: 0 });
    // The quay lamps, down at the water.
    for (let i = 0; i < 26; i++) {
      const g = new Fig(s.mesh, NONE, [at(-60 + i * 18), 0, -16.8], 1, 1, 0, 0.14);
      g.rod([[0, 0, 0], [0, 1.05, 0]], 0.04, { c: mul(C.slate, 0.4), mat: MAT.metal });
      g.ball([0, 1.15, 0], 0.13, { c: mul(C.gold, 1.5), mat: MAT.wax, glow: 1.6, seg: 7, rim: 0 });
    }
    // The Ferry Steps, going down into the river before her.
    for (let j = 0; j < 4; j++) s.fig(at(265), 0).box([0, -0.02 - j * 0.001, -1.75 - j * 0.42], [4.4, 0.13 - j * 0.036, 0.21], { c: mul(mixc(C.dust, C.slate, 0.4), 0.5 - j * 0.07), mat: MAT.stone });
  } else {
    // The end of the world: the aether standing up out of it in veils, right across the east and round behind.
    const sweep = (n: number, r0: number, z0: number, z1: number): Array<[number, number]> => {
      const p: Array<[number, number]> = [[end + 11, z0 + 0.6], [end + 7, z0 - 0.1], [end + 4, z0 + 0.4], [end + 2, z0]];
      for (let i = 0; i <= n; i++) {
        const v = i / n;
        p.push([end + 0.5 - r0 * smooth(0, 1, v) ** 1.6 * 14 + 0.35 * sin(i * 1.3 + r0), z0 + (z1 - z0) * v]);
      }
      return p;
    };
    curtain(s.mesh, sweep(16, 0.35, 1.9, -7), 4.6, mixc(C.paper, C.lilac, 0.35), 0.62, 0.1, 1);
    curtain(s.mesh, sweep(18, 0.8, -1, -13), 6.4, mixc(C.frost, C.lilac, 0.5), 0.62, 0.15, 3);
    curtain(s.mesh, sweep(22, 1.6, -4, -24), 8.5, mixc(C.lilac, C.rose, 0.35), 0.5, 0.24, 5);
    const far: Array<[number, number]> = [];
    for (let i = 0; i <= 34; i++) far.push([at(-120) + i * 1.5, -34 - 2 * sin(i * 0.6)]);
    curtain(s.mesh, far.reverse(), 5.5, mixc(C.lilac, C.plum, 0.3), 0.3, 0.3, 7, 0.8);
    for (const [c, z] of [[300, 0.6], [292, -2.6], [280, -5.4], [262, -9]]) s.lamp([at(c), 1.2, z], 3.0, [0.5, 0.47, 0.6]);
  }
  return ({ m, lights, t, letter, disc }) => {
    if (!held) quiet(m, at(8.5), -1.65, t, { yaw: 0.06 });
    else quiet(m, at(247), -4.3, t, { yaw: 0.2 });
    if (!held) {
      const over = since('aether', sea.over, t);
      const flood = smooth(0, 10, over);
      // Light, breathing, where it comes up.
      for (let i = 0; i < 7; i++) {
        const p = toPage([end + 0.6 - i * 0.12, 0.3 + i * 0.75, -0.5 - i * 1.2]);
        disc(p[0], p[1], 380 + 24 * sin(t * 0.7 + i), mul(mixc(C.paper, C.lilac, 0.45), (0.062 - i * 0.004) * (1 + flood * 2)));
      }
      if (flood > 0) {
        // The song goes out over the shore, and it comes up behind them, and past them.
        const across = (z: number): Array<[number, number]> => {
          const p: Array<[number, number]> = [];
          for (let i = 0; i <= 26; i++) p.push([CAM.x - 8.5 + i * 0.68, z + 0.3 * sin(i * 0.9 + t * 0.4)]);
          return p;
        };
        curtain(m, across(-3.4), 0.2 + 4.2 * flood, mixc(C.paper, C.lilac, 0.4), 0.6, 0.12, 1 + 0.12 * sin(t * 0.3), 0.02);
        if (flood > 0.55) curtain(m, across(1.35), 0.75 * (flood - 0.55) * 2.2, mixc(C.paper, C.frost, 0.3), 0.75, 0.08, 4 + 0.15 * sin(t * 0.4), 0.02);
      }
      if (flood > 0) for (let i = 0; i < 9; i++) disc(60 + i * 105, 400 - 90 * flood + 10 * sin(t * 0.6 + i), 420, mul(mixc(C.paper, C.frost, 0.4), 0.17 * flood));
      // Motes of it going up everywhere, thicker toward the end.
      for (let i = 0; i < 90; i++) {
        const x = at(rnd(i, 41) ** 0.6 * 420 - 60);
        const v = frac(t * (0.03 + 0.04 * rnd(i, 43)) + rnd(i, 47));
        const p = toPage([x + 0.15 * sin(t + i), v * 5.5, 0.4 - rnd(i, 53) * 9]);
        if (p[0] > -10 && p[0] < 970) letter(p[0], p[1], 7 + 6 * rnd(i, 59), rnd(i, 61) > 0.7 ? '*' : "'", mul(rnd(i, 61) > 0.6 ? C.paper : C.lilac, (0.9 + flood) * sin(PI * v)), sin(t + i) * 0.4, 0);
      }
      // Blooms opening in the air: a bud, then petals, then a whole flower of light.
      for (let i = 0; i < 26; i++) {
        const x = at(20 + rnd(i, 67) * 330);
        const z = -2.6 - rnd(i, 69) * 9;
        const y = 2.0 + rnd(i, 71) * 2.6 + 0.12 * sin(t * 0.4 + i);
        const q = toPage([x, y, z]);
        if (q[0] < -40 || q[0] > 1000) continue;
        const open = 0.5 + 0.5 * sin(t * 0.5 + i * 1.7);
        const g = new Fig(m, NONE, [x, y, z], 0.75 + rnd(i, 73) * 0.7, 1, 0, 0.06);
        const c = [C.paper, C.gold, C.rose, C.lilac, C.frost][i % 5];
        for (const [ring, R, lift] of [[0, 0.3, 0.05], [1, 0.19, 0.12]] as number[][]) for (let k = 0; k < 6; k++) {
          const e = (k / 6) * TAU + ring * 0.5 + i;
          const sp = 0.25 + 0.75 * open;
          const d = (rr: number, up: number): P3 => [cos(e) * rr * sp, sin(e) * rr * sp * 0.8 + (1 - open) * rr * 0.9, up];
          g.strip([d(0.03, 0), d(R * 0.6, lift), d(R, lift * 0.4)], [0.03, R * 0.5 * sp + 0.02, 0.01], [-sin(e), cos(e), 0.1], { c: mixc(C.gold, c, 0.35 + 0.65 * (1 - ring)), mat: MAT.wax, glow: 0.55 + 0.5 * open, rim: 0 });
        }
        g.ball([0, 0, 0.05], 0.035, { c: mul(C.gold, 1.4), mat: MAT.wax, glow: 1.4, seg: 5, rim: 0 });
        disc(q[0], q[1], 90 + 60 * open, mul(c, 0.05 + 0.12 * open));
      }
      // Everything nobody would put down.
      const e0 = since('everkept', sea.kept, t);
      if (sea.kept) {
        const up = smooth(0, 3.4, e0);
        const g = new Fig(m, lights, [at(287), -5.5 + 5.5 * up, -2.3], 2.0, -1, 0, 0.038);
        BODIES3.everkept.draw(g, { t, pose: 'idle', from: null, k: 1, wind: 0, flame: 0, palms: 0, weapon: '', seed: 1, going: 0, phase: 0, state: {} });
      }
    } else {
      // Every lamp twice, once up and once in the water.
      for (let i = 0; i < 26; i++) {
        const q = toPage([at(-60 + i * 18), 1.15, -16.8]);
        if (q[0] < -30 || q[0] > 990) continue;
        const f = 1 + 0.08 * sin(t * 6 + i * 3);
        disc(q[0], q[1], 46, mul(C.gold, 0.34 * f));
        for (let k = 0; k < 6; k++) disc(q[0] + 3 * sin(t * 1.4 + k * 2 + i), q[1] + 34 + k * 13, 18, mul(C.ember, 0.17 * f * (1 - k / 7)));
      }
      for (let i = 0; i < 5; i++) disc(100 + i * 190, 178, 420, mul(C.ember, 0.05));
      lights.push({ p: [CAM.x, 2.2, -3.2], r: 6, c: [0.75, 0.5, 0.26] });
    }
  };
}

// ---------------------------------------------------------------- the delta, a year on

const PETAL = [C.gold, C.paper, C.rose, C.frost, C.lilac];
/** An aetherbloom: a stem that gives in the wind, two leaves, and petals with a letter on each. */
function bloom(s: Site, x: number, z: number, h: number, c: RGB, k: number, plain: boolean): void {
  const g = s.fig(x, z, (s.r() - 0.5) * 0.8);
  g.hang = 0;
  g.give = 0.16;
  const ln = (s.r() - 0.5) * 0.18;
  const top: P3 = [ln, h, 0.05];
  g.tube([[0, -0.02, 0], [ln * 0.3, h * 0.55, 0], top], [0.013, 0.011, 0.009], { c: mul(C.sage, 0.45), mat: MAT.leaf, seg: 4 });
  if (!plain) for (const e of [-1, 1]) g.strip([[ln * 0.1, h * 0.28, 0], [e * 0.1, h * 0.28 + 0.1, 0.03], [e * 0.2, h * 0.28 + 0.06, 0.05]], [0.01, 0.06, 0.004], [0, 0.3, 1], { c: mul(C.sage, 0.42), mat: MAT.leaf });
  const R = (0.1 + s.r() * 0.06) * k;
  const n = plain ? 5 : 6;
  for (let i = 0; i < n; i++) {
    const e = (i / n) * TAU + ln * 20;
    const d: P3 = [cos(e), sin(e) * 0.72, sin(e) * -0.35];
    const p = (r: number, up: number): P3 => [top[0] + d[0] * r, top[1] + d[1] * r + up * 0.4, top[2] + d[2] * r + up];
    g.strip(plain ? [p(0.01, 0), p(R, 0.02)] : [p(0.02, 0), p(R * 0.62, 0.035), p(R, 0.012)], plain ? [0.03, R * 0.75] : [0.03, R * 0.78, 0.014], [-sin(e), cos(e) * 0.72, -cos(e) * 0.35], { c: (_u, v) => mul(mixc(C.gold, c, min(1, 0.35 + v * 1.5)), 0.72), mat: MAT.script, glow: 0.1, g: 0.75 });
  }
  g.ball([top[0], top[1] + 0.012, top[2] + 0.03], 0.028 * k, { c: mul(C.gold, 1.1), mat: MAT.wax, glow: 0.45, seg: 5 });
}

function delta(s: Site, cells: number, light: string): Live {
  const dusk = light !== 'day';
  const { r } = s;
  const lo = at(-10);
  const hi = at(cells) + 1;
  const LX = at(123);
  // New land: low, green, with a dip where the river was, going back to a line of hills.
  const land = (x: number, z: number): number => 0.02 + 0.03 * sin(x * 1.7 + z) + 0.28 * smooth(-7.5, -10, z) * (1 + sin(x * 0.35 + z * 0.2)) - 0.5 * smooth(-10.5, -13, z) * (1 - smooth(-14, -17, z)) + 1.7 * smooth(-17, -34, z) * (0.6 + 0.5 * sin(x * 0.16 + 1.3) + 0.2 * sin(x * 0.41));
  lay(s, at(-170), at(cells + 170), [2.3, 1.5, 0.8, 0, -0.8, -1.6, -2.6, -3.8, -5.2, -7, -9, -10.6, -12, -13.4, -15, -17.5, -21, -26, -32, -38], 0.55, land, (x, z, y) => {
    const n = 0.8 + 0.2 * sin(x * 2.1 + z * 1.3) + 0.12 * sin(x * 6.3 - z * 4.1);
    const far = smooth(-12, -36, z);
    void y;
    return mixc(mul(mixc(C.sage, C.teal, 0.45), (dusk ? 0.42 : 0.62) * n), dusk ? mul(C.plum, 0.5) : mul(mixc(C.teal, C.frost, 0.5), 0.8), far * 0.8);
  }, MAT.earth);
  // Grass, and the flowers past counting: heads of every colour on their own stalks.
  for (let i = 0; i < 3900; i++) {
    // (Every third of them a flower: a slow machine sows only the first part of the list.)
    if (i % 3 === 2) {
      s.blade(r() * WRAP, -3.0 - r() * 6.4, 0.4 + r() * 0.42, mul(PETAL[Math.floor(r() * 5)], 0.6 + r() * 0.35), 1);
      continue;
    }
    const v = r();
    const z = v < 0.8 ? -0.9 - r() * 8 : 0.75 + r() * 1.1;
    const y = z < -4 ? 1.2 : 1;
    s.blade(r() * WRAP, z, (0.16 + r() * 0.2) * y, mul(mixc(C.teal, C.sage, r()), (dusk ? 0.35 : 0.5) + r() * 0.4), 0);
  }
  for (let x = lo; x < hi; x += 0.105) {
    const row = r();
    const near = row > 0.8;
    const z = near ? 0.95 + r() * 0.75 : -0.75 - r() * 2.9;
    if (abs(x - LX) < 0.22 && z > -1.6 && z < 0) continue;
    bloom(s, x, z, near ? 0.2 + r() * 0.24 : 0.4 + r() * 0.75, PETAL[Math.floor(r() * 5)], near ? 0.95 : 1.25, z < -2);
  }
  // Where the Bellwold stood, a tree has grown.
  const T = s.fig(at(52), -8.5, 0, 1, land(at(52), -8.5));
  const bark = mul(mixc(C.brass, C.slate, 0.4), 0.4);
  T.hang = 0;
  T.give = 0.012;
  T.tube([[0, -0.2, 0], [0.05, 0.6, 0], [-0.05, 1.5, 0], [0.12, 2.4, 0], [0.1, 3.2, 0]], [0.42, 0.24, 0.19, 0.15, 0.08], { c: bark, mat: MAT.wood, seg: 10, fold: 0.12, folds: 6 });
  for (const [x, y, z] of [[-1.0, 2.6, 0.2], [1.15, 2.8, 0.1], [-0.5, 3.4, -0.2], [0.75, 3.5, 0.2], [1.6, 2.3, 0]]) T.tube([[0.02, 1.4 + y * 0.12, 0], [x * 0.55, y - 0.55, z * 0.5], [x, y, z]], [0.1, 0.06, 0.03], { c: bark, mat: MAT.wood, seg: 6 });
  for (let i = 0; i < 110; i++) {
    // Leaves in clumps, more air among them toward the outside.
    const e = i * 2.4;
    const v = Math.sqrt((i + 0.5) / 110);
    const R = 2.05 * v * (0.9 + 0.2 * r());
    const y = 3.25 + 0.95 * sin(e) * v + 0.3 * (1 - v);
    const k = 0.3 - 0.13 * v + 0.07 * r();
    const c = mul(mixc(mixc(C.teal, C.sage, r()), C.gold, 0.15 * r()), (dusk ? 0.3 : 0.42) + 0.3 * smooth(2.4, 4.2, y));
    T.ball([0.15 + cos(e) * R, y, 0.5 * (1 - v) + 0.4 * sin(e * 1.7)], [k * 1.2, k * 0.8, k], { c, mat: MAT.leaf, seg: 5, rim: 0.8, g: 0.75 });
  }
  if (sea.lamp) {
    // One new lamp, cut with a name you never see.
    const g = s.fig(LX, -0.75);
    const br = mul(mixc(C.brass, C.gold, 0.35), 0.8);
    g.tube([[0, -0.05, 0], [0, 0.05, 0], [0, 0.12, 0], [0, 0.2, 0], [0, 1.62, 0]], [0.16, 0.15, 0.07, 0.045, 0.034], { c: br, mat: MAT.metal, seg: 10 });
    for (const y of [0.5, 1.05]) g.tube([[0, y - 0.02, 0], [0, y + 0.02, 0]], [0.055, 0.055], { c: mul(br, 1.3), mat: MAT.metal, seg: 9 });
    g.rod([[-0.17, 1.46, 0], [0.17, 1.46, 0]], 0.014, { c: br, mat: MAT.metal });
    g.box([0, 1.65, 0], [0.13, 0.022, 0.13], { c: br, mat: MAT.metal });
    for (const e of [-1, 1]) for (const f of [-1, 1]) g.rod([[e * 0.105, 1.67, f * 0.105], [e * 0.15, 2.02, f * 0.15]], 0.011, { c: br, mat: MAT.metal });
    g.tube([[0, 2.02, 0], [0, 2.05, 0], [0, 2.16, 0], [0, 2.24, 0], [0, 2.3, 0]], [0.21, 0.2, 0.07, 0.045, 0.012], { c: mul(br, 1.1), mat: MAT.metal, seg: 12 });
  }
  return ({ m, lights, t, letter, disc }) => {
    if (!dusk) {
      // Morning: the light comes over the hills, and seeds go by on it.
      const [sx, sy] = [720 - CAM.x * 4, 120];
      disc(sx, sy, 1300, mul(mixc(C.frost, C.gold, 0.5), 0.13));
      disc(sx, sy, 520, mul(C.gold, 0.2));
      disc(sx, sy, 150, mul(C.paper, 0.9));
    }
    for (let i = 0; i < (dusk ? 30 : 22); i++) {
      const v = frac(t * (0.02 + 0.02 * rnd(i, 7)) + rnd(i, 8));
      const p = toPage([CAM.x - 6.5 + 13 * rnd(i, 9) + 0.4 * sin(t * 0.5 + i) + v * 1.2, 0.4 + 3.6 * v, 0.6 - 5 * rnd(i, 10)]);
      letter(p[0], p[1], 7 + 5 * rnd(i, 12), i % 3 ? "'" : '*', mul(i % 2 ? C.gold : C.paper, (sea.lamp ? 1.1 : 0.7) * sin(PI * v)), sin(t + i) * 0.5, 0);
    }
    if (sea.lamp) {
      const g = new Fig(m, lights, [LX, 0, -0.75], 1, 1, 0, 0.05);
      g.tube([[0, 1.68, 0], [0, 1.78, 0]], [0.034, 0.03], { c: C.bone, mat: MAT.wax, glow: 0.8, seg: 7 });
      g.flame([0, 1.78, 0], 0.17, t, 2, 0.1, 1.2);
      const f = 1 + 0.05 * sin(t * 3) + 0.03 * sin(t * 7.3);
      lights.push({ p: [LX, 1.75, -0.3], r: 4.6, c: mul([3.0, 1.85, 0.82], f) }, { p: [LX, 0.8, 0.9], r: 2.6, c: mul([1.1, 0.65, 0.28], f) }, { p: [LX, 1.6, -3.2], r: 4.2, c: mul([1.5, 0.9, 0.4], f) });
      const p = toPage([LX, 1.84, -0.75]);
      disc(p[0], p[1], 90, mul(C.gold, 0.75 * f));
      disc(p[0], p[1], 300, mul(C.gold, 0.2 * f));
      disc(p[0], p[1], 760, mul(C.ember, 0.085 * f));
    }
  };
}

// ---------------------------------------------------------------- building one

const water = (a: RGB): Land['ground'] => ({ kind: GROUND.water, a, b: [0.2, 0.3, 0.4], wet: 1 });
const GROUNDS: Record<string, Land['ground']> = {
  shoal: water([0.1, 0.15, 0.22]), shards: water([0.1, 0.15, 0.22]), kilnisle: water([0.2, 0.21, 0.25]), still: water([0.12, 0.24, 0.3]),
  inksea: water([0.012, 0.012, 0.024]), edge: water([0.34, 0.32, 0.5]), deep: { kind: GROUND.earth, a: [0.05, 0.08, 0.14], b: [0.08, 0.13, 0.2], wet: 0.2 },
  delta: { kind: GROUND.earth, a: [0.1, 0.16, 0.12], b: [0.16, 0.22, 0.16], wet: 0 },
};
const kept = new Shelf<Land>();
/** The place on the sea the walk is on, built when it is first asked for and again when something in it has changed. */
export function seaOf(street: string, light: string, cells: number, props: () => Mesh): Land {
  const q = sea;
  const key = `sea:${street}:${light}:${+q.taken1}${+q.taken2}${+q.seed}${+q.up}${+q.out}${q.hesk}${+q.own}${+q.coil}${+q.left}${+q.vell}${+q.lamp}`;
  const had = kept.get(key);
  if (had) return had;
  const bare = street === 'inksea' || street === 'edge' || street === 'delta' || street === 'deep';
  const s = new Site(bare ? new Mesh() : props(), [...street].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 97), light === 'night');
  const live = street === 'shoal' || street === 'shards' ? shoal(s, cells, street === 'shards', light) : street === 'kilnisle' ? kilnisle(s, cells) : street === 'still' ? still(s, cells, light)
    : street === 'inksea' ? inksea(s) : street === 'deep' ? deep(s) : street === 'edge' ? shoreEdge(s) : delta(s, cells, light);
  const ground = street === 'edge' && q.vell ? water([0.05, 0.07, 0.13]) : GROUNDS[street];
  return kept.put({ key, mesh: s.mesh, grass: new Float32Array(s.grass), lamps: s.lamps, live, z: -44, wrap: WRAP, ground });
}
