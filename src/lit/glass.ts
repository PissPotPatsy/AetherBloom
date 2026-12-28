// Saltmere and the Glass Orchard, built: the white pans, the Brine-House cellar with its tanks, the violet rows and the
// oldest grove; and the same four with the sea over them (chapters 18 and 20). The painted sheet is only their sky.
//
// The walk says how things stand (`grove`); while `grove.on`, its painters leave out whatever is built here.

import { Shelf } from './shelf';
import { CAM, MAT, Mesh, P3, PointLight, RGB, metre, toPage } from './gl';
import { C, Fig, Skin, mixc, mul } from './body';
import { GROUND } from './ground';
import { Land, Site } from './land';

export const grove = {
  on: false,
  /** The sea is over it: the reef, and Saltmere's island. */
  wet: false,
  /** The orchard was let go, and its trees are clear. */
  quiet: false,
  /** How far the Unmaking has gone through the oldest grove, 0 to 1 (and on, once it has gone by). */
  gone: 0,
  /** The trees weep more, where the grove was kept. */
  weep: false,
  /** Bryn's cake is back on its shelf. */
  cake: false,
  /** Grandfather Salt has been let go; and the fresh water going in over him, 0 to 1. */
  amosGone: false,
  pour: 0,
  /** Chapter 20: the salt-boxes are down there; which of them has a name in it just now (-1 none), and one that nearly has. */
  boxes: false,
  word: -1,
  faint: false,
  /** Sera's lantern gone up like a match: how far, and where along the street she is and which way she faces. */
  flare: 0,
  flareX: 0,
  /** The oar is off the Brine-House doors. */
  out: false,
  /** The Drowned Choir, out at the river's mouth: 0 under, 1 standing. */
  rise: 0,
  /** The last graft is still in Wren's wrist. */
  graft: false,
  /** Effie Harrow, with an empty blanket on her shoulder: where along the street (-1, not here). */
  effie: -1,
  /** A gardener the reef has kept. */
  gardener: false,
};
const HERE = new Set(['pans', 'cellars', 'orchard', 'motherpane']);
export const isGrove = (street: string): boolean => HERE.has(street);

type Live = Land['live'];
const { sin, cos, PI, max, min, abs, floor } = Math;
const TAU = PI * 2;
const NONE: PointLight[] = [];
const at = (cell: number): number => (cell * 6 - 480) * metre(0);
const frac = (v: number): number => v - floor(v);
const rnd = (i: number, k: number): number => frac(sin(i * 127.1 + k * 311.7) * 43758.5453);
const smooth = (a: number, b: number, v: number): number => {
  const k = max(0, min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** Where somebody drawn at this cell of the page stands, `z` back from the eye's own line: people keep to the page. */
const personAt = (cell: number, z: number, exact: number): number => CAM.x + ((cell - exact) * 6 - 480) * metre(z);
const seen = (x: number, z: number, r = 1): boolean => abs(x - CAM.x) < 480 * metre(z) + r;

// ---------------------------------------------------------------- glass

interface Glass {
  hi: RGB;
  mid: RGB;
  low: RGB;
  /** How much of it is there to be seen: 1 clouded or coloured, 0.2 clear. */
  here: number;
  glow: number;
  /** Light along its cut edges, for the near ones. */
  edge?: number;
}
/** One cut stone of glass: a point up, a point down, and flat sides, the ones to the left pale and the ones to the right deep. */
function gem(m: Mesh, p: P3, r: number, h: number, n: number, turn: number, lean: number, k: Glass): void {
  const gs = (0.066 * (CAM.d - p[2])) / CAM.d;
  const top: P3 = [p[0] + lean, p[1] + h * 0.56, p[2]];
  const foot: P3 = [p[0] - lean * 0.6, p[1] - h * 0.44, p[2]];
  const side = (i: number): P3 => {
    const e = turn + (i / n) * TAU;
    return [p[0] + cos(e) * r, p[1] + 0.08 * h * sin(i * 2.4 + turn), p[2] + sin(e) * r * 0.86];
  };
  for (let i = 0; i < n; i++) {
    const a = side(i);
    const b = side(i + 1);
    // (The ones that face away are never seen.)
    if ((a[2] + b[2]) / 2 < p[2] - r * 0.45) continue;
    for (const tip of [top, foot]) {
      const u: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v: P3 = [tip[0] - a[0], tip[1] - a[1], tip[2] - a[2]];
      const N: P3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = (Math.hypot(...N) || 1) * (N[2] < 0 ? -1 : 1);
      N[0] /= l;
      N[1] /= l;
      N[2] /= l;
      const f = -N[0] * 0.7 + N[1] * 0.75;
      const c = f > 0.15 ? mixc(k.mid, k.hi, min(1, f)) : mixc(k.mid, k.low, min(1, 0.25 - f));
      const wide = Math.hypot(u[0], u[2]);
      const w = [[a, 0, 0], [b, wide, 0], [tip, wide / 2, tip === top ? h * 0.56 : -h * 0.44]] as Array<[P3, number, number]>;
      const q = w.map(([at3, uu, vv]) => m.vert(at3, N, uu, -vv, tip === top || at3 !== tip ? c : mul(c, 0.8), k.glow, MAT.glass, gs, k.here, 1));
      m.tri(q[0], q[1], q[2]);
    }
    if (!k.edge) continue;
    // The cut edges, where light runs: a thread from the point to the girdle, and along it.
    for (const [e, f, w] of [[top, a, 1], [foot, a, 0.6], [a, b, 0.8]] as Array<[P3, P3, number]>) {
      const dx = f[0] - e[0];
      const dy = f[1] - e[1];
      const l = Math.hypot(dx, dy) || 1;
      const t = 0.0062 * w * (0.6 + r * 1.6);
      const ox = (-dy / l) * t;
      const oy = (dx / l) * t;
      const q = [[e, 1], [e, -1], [f, 1], [f, -1]].map(([c, s2]) => { const c3 = c as P3; const g = s2 as number; return m.vert([c3[0] + ox * g, c3[1] + oy * g, c3[2] + 0.012], [-0.4, 0.5, 0.77], 0.5, 0.5, mul(k.hi, 0.68), k.edge!, MAT.wax, gs, 1, 0); });
      m.tri(q[0], q[1], q[2]);
      m.tri(q[1], q[2], q[3]);
    }
  }
}

const VIOLET: Glass = { hi: mul(C.frost, 1.1), mid: mul(mixc(C.lilac, C.frost, 0.2), 0.95), low: mul(mixc(C.plum, C.lilac, 0.35), 0.75), here: 1, glow: 0.24 };
const ROSY: Glass = { hi: mul(C.paper, 0.95), mid: mul(mixc(C.rose, C.lilac, 0.5), 0.95), low: mul(mixc(C.plum, C.lilac, 0.3), 0.75), here: 1, glow: 0.12 };
const MILK: Glass = { hi: mul(C.paper, 0.72), mid: mul(mixc(C.bone, C.lilac, 0.35), 0.55), low: mul(C.dust, 0.6), here: 1, glow: 0.06 };
// (Clear glass is its edges, and a shine on it here and there.)
const CLEAR: Glass = { hi: mul(C.frost, 0.95), mid: mul(mixc(C.frost, C.lilac, 0.4), 0.7), low: mul(mixc(C.frost, C.slate, 0.4), 0.7), here: 0.07, glow: 0.12 };

/** Somebody's face in the glass of a tree, for whatever about it moves. */
interface Face {
  p: P3;
  k: number;
  seed: number;
  tears: number;
}
interface Tree {
  h: number;
  w: number;
  n: number;
  glass: Glass;
  face?: boolean;
  tears?: number;
  /** Clear: nobody in it. */
  quiet?: boolean;
  y?: number;
}
/** A grafted tree: a trunk of glass run and cooled, limbs, and a crown of cut stones about one big one. */
function glassTree(s: Site, x: number, z: number, seed: number, o: Tree, faces?: Face[]): void {
  const { h, w, n } = o;
  // The near ones are cut finely enough to see the light on their edges; clear ones have nothing else to be seen by.
  const glass: Glass = n > 12 ? { ...o.glass, edge: o.quiet ? 0.34 : 0.3 } : o.quiet ? { ...o.glass, edge: 0.2 } : o.glass;
  const Y = o.y ?? 0;
  const g = s.fig(x, z, 0, 1, Y);
  const j = (k: number): number => rnd(seed, k) - 0.5;
  const fork = h * 0.42;
  const r = h * 0.036 + 0.015;
  const bow = j(1) * h * 0.06;
  // The trunk stays solid whatever the crown has done: it is what holds it up.
  const bark: Skin = { c: (u, v) => mul(mixc(o.quiet ? glass.hi : glass.mid, u > 0.28 && u < 0.72 ? glass.hi : glass.low, 0.5 + 0.3 * sin(v * 17 + u * 9)), o.quiet ? 0.5 : 0.78), mat: MAT.glass, glow: 0.03, seg: n > 12 ? 11 : 6 };
  g.tube([[0, -0.12, 0], [0, 0.03, 0], [bow * 0.3, h * 0.1, 0], [bow, h * 0.27, 0], [bow * 0.6, fork, 0], [0, h * 0.6, 0]], [r * 2.7, r * 2.1, r * 1.3, r, r * 1.12, r * 0.5], bark);
  if (n > 12) {
    // Runs of glass down it, and roots of it let into the ground.
    for (let i = 0; i < 5; i++) {
      const e = -0.4 + (i / 5) * TAU + j(i + 40);
      g.tube([[cos(e) * r * 1.2 + bow * 0.8, h * 0.24, sin(e) * r], [cos(e) * r * 1.6 + bow * 0.2, h * 0.08, sin(e) * r * 1.4], [cos(e) * r * 3.4, 0.03, sin(e) * r * 2.6], [cos(e) * r * 6, -0.05, sin(e) * r * 4]], [r * 0.3, r * 0.42, r * 0.5, r * 0.12], { ...bark, seg: 5 });
    }
  }
  const mid = h * 0.67;
  const R = w / 2;
  // The stone at its heart; you do not see through the middle of a tree that has somebody in it.
  if (!o.quiet) gem(s.mesh, [x, Y + mid, z - R * 0.12], R * 0.66, h * 0.55, 7, j(2) * 3, j(3) * 0.1, { ...glass, hi: mul(glass.hi, 0.8), mid: mul(glass.mid, 0.72), low: mul(glass.low, 0.8) });
  for (let i = 0; i < n; i++) {
    // Set round the crown by the golden angle, the small ones at the top.
    const v = (i + 0.5) / n;
    const e = i * 2.39996 + seed;
    const ring = Math.sqrt(1 - (v * 1.75 - 0.8) ** 2 * 0.86) * (0.86 + 0.2 * rnd(i, seed));
    const p: P3 = [cos(e) * R * 0.76 * ring, mid + (v * 1.75 - 0.8) * h * 0.27, sin(e) * R * 0.52 * ring];
    if (n > 8 && p[2] < -R * 0.3) continue;
    const q = R * (0.36 - 0.13 * v) * (0.72 + 0.55 * rnd(i, seed + 9));
    // Clear, a stone still hangs on something.
    if (o.quiet && n <= 12) g.rod([[bow * 0.6, fork, 0], [p[0] * 0.45, fork + (p[1] - fork) * 0.6, p[2] * 0.4], p], r * 0.3, { ...bark, seg: 4 });
    if (n > 12 && i % 3 === 0) g.tube([[bow * 0.6, fork, 0], [p[0] * 0.4, fork + (p[1] - fork) * 0.55, p[2] * 0.4], p], [r * 0.62, r * 0.42, r * 0.2], { ...bark, seg: 5 });
    gem(s.mesh, [x + p[0], Y + p[1], z + p[2]], q, q * (1.9 + 0.9 * rnd(i, seed + 4)), n > 12 ? 6 : 5, e, p[0] * 0.12, glass);
    // Leaves run out to threads and hung there.
    if (n > 12 && i % 2 === 0 && p[1] < mid) {
      const l = 0.12 + 0.26 * rnd(i, seed + 6);
      const d = s.fig(x + p[0] * 1.06, z + p[2] + 0.05, 0, 1, Y);
      d.hang = p[1];
      d.give = 0.35;
      d.tube([[0, p[1] - q * 0.5, 0], [0, p[1] - q * 0.7 - l * 0.6, 0], [0, p[1] - q * 0.7 - l, 0]], [0.007, 0.024, 0.003], { c: glass.hi, mat: MAT.glass, glow: 0.1, seg: 4 });
    }
  }
  if (o.face && !o.quiet) {
    const k = h / 3.6;
    const p: P3 = [x + R * 0.06 * j(8), Y + mid - h * 0.055, z + R * 0.6];
    const f = new Fig(s.mesh, NONE, p, k, 1, j(7) * 0.5, 0.05);
    const pale: Skin = { c: (_u, v) => mul(mixc(glass.hi, glass.mid, abs(v - 0.45) * 0.7), 1.0), mat: MAT.wax, glow: 0.1, g: 0.75 };
    f.ball([0, 0, -0.02], [0.2, 0.275, 0.13], { ...pale, seg: 13 });
    // The brow, the nose, the cheeks: pressed up out of the glass from behind.
    f.tube([[-0.13, 0.07, 0.075], [-0.05, 0.09, 0.105], [0.05, 0.09, 0.105], [0.13, 0.07, 0.075]], [0.02, 0.026, 0.026, 0.02], { ...pale, seg: 6 });
    f.tube([[0, 0.08, 0.1], [0, 0.01, 0.135], [0, -0.035, 0.135], [0, -0.05, 0.1]], [0.016, 0.021, 0.028, 0.02], { ...pale, seg: 6 });
    for (const q of [-1, 1]) {
      f.ball([q * 0.078, 0.035, 0.088], [0.043, 0.026, 0.022], { c: mul(C.ink, 0.7), mat: MAT.wax, seg: 7, rim: 0 });
      f.ball([q * 0.095, -0.05, 0.075], [0.045, 0.036, 0.03], { ...pale, seg: 7 });
    }
    faces?.push({ p: f.out([0, -0.115, 0.108]), k, seed, tears: o.tears ?? 2 });
  }
}
/** One of the orchard's trees, for a fight in the orchard. */
export function graftedTree(mesh: Mesh, x: number, z: number, y: number, seed: number, h: number, n: number, light: string): void {
  const s = { mesh, fig: (fx: number, fz: number, yaw = 0, k = 1, fy = 0) => new Fig(mesh, NONE, [fx, fy, fz], k, 1, yaw, 0.066) } as Site;
  glassTree(s, x, z, seed, { h, w: h * 0.73, n, glass: light === 'dawn' ? ROSY : VIOLET, y });
}
/** What moves about a face: a mouth that asks, and what runs down from under the eyes. */
function ask(m: Mesh, f: Face, t: number): void {
  if (!seen(f.p[0], f.p[2])) return;
  const g = new Fig(m, NONE, f.p, f.k, 1, 0, 0.05);
  const say = max(0, sin(t * 2.2 + f.seed)) * (0.7 + 0.3 * sin(t * 7.1 + f.seed));
  g.ball([0, 0, 0], [0.046 - say * 0.012, 0.009 + say * 0.036, 0.018], { c: mul(C.ink, 0.6), mat: MAT.wax, seg: 7, rim: 0 });
  for (let i = 0; i < f.tears; i++) {
    const k = frac(t * (0.13 + 0.07 * rnd(i, 5)) + rnd(i, f.seed));
    const q = i % 2 ? 1 : -1;
    g.ball([q * (0.082 + 0.03 * k + 0.012 * floor(i / 2)), 0.13 - k * k * 0.75, 0.1 + 0.02 * sin(k * 9)], [0.009, 0.02, 0.009], { c: C.paper, mat: MAT.glass, glow: 0.45, seg: 4 });
  }
}
/** What each of them is asking, going up off the glass. */
function asking(faces: Face[], t: number, letter: Parameters<Live>[0]['letter']): void {
  for (const f of faces) {
    const k = frac(t * 0.16 + f.seed * 0.37);
    if (k > 0.75 || !seen(f.p[0], f.p[2])) continue;
    const [x, y] = toPage([f.p[0] + 0.26, f.p[1] + 0.02 + k * 0.55, f.p[2] + 0.1]);
    for (let i = 0; i < 6; i++) letter(x + i * 7.4 + sin(t * 1.3 + i * 0.6) * 2, y - sin(i * 0.5 + t) * 2, 11, 'please'[i], mul(C.paper, 1.15 * sin((k / 0.75) * PI)), 0, 0.3);
  }
}
/** Glass petals coming down the slope on the wind. */
function petals(t: number, n: number, letter: Parameters<Live>[0]['letter']): void {
  for (let i = 0; i < n; i++) {
    const k = frac(t * (0.05 + rnd(i, 91) * 0.05) + rnd(i, 92));
    const x = ((rnd(i, 93) + k * 0.4) * 1000 + sin(t + i) * 14) % 1000 - 20;
    const v = sin(PI * min(1, k * 1.05)) * (0.35 + 0.65 * max(0, sin(t * 3 + i * 2)));
    letter(x, 40 + k * 340, 7 + 3 * rnd(i, 94), sin(t * 3 + i) > 0 ? "'" : ',', mul([C.paper, C.frost, C.rose][i % 3], v), t * 1.3 + i, 0);
  }
}

// ---------------------------------------------------------------- the Violet Rows

function orchard(s: Site, cells: number, light: string): Live {
  const { r } = s;
  const wet = grove.wet;
  const quiet = grove.quiet;
  const glass = quiet ? CLEAR : light === 'dawn' ? ROSY : VIOLET;
  const x0 = at(0) - 9;
  const x1 = at(cells) + 9;
  // The slope the rows go up; under the sea, only the top of it stands clear.
  const drop = wet ? 0.95 : 0;
  const hill = (x: number, z: number): number => smooth(-3.0, -17, z) * 2.5 + smooth(-15, -30, z) * 1.9 + (0.16 * sin(x * 0.55 + z * 0.4) + 0.1 * sin(x * 1.3 + 2)) * smooth(-3, -7, z) - 0.05 - drop;
  const sod = mul(mixc(C.plum, C.lilac, 0.25), s.night ? 0.6 : 0.8);
  s.turf = sod;
  s.rise(x0 - 14, x1 + 14, [-3.0, -4.6, -7, -10.5, -15, -21, -30], 0.9, hill, (x, z, y) => mul(mixc(sod, mul(C.lilac, 0.55), smooth(0, 4, y) * 0.8), 0.78 + 0.3 * sin(x * 2.1 + z) * sin(x * 0.7 - z * 1.7)), MAT.earth);
  // Rows of them, further and further up.
  const rows: Array<[number, number, number, number, number]> = [[-5.2, 2.7, 2.6, 1.95, 9], [-8.6, 3.6, 2.7, 2.0, 7], [-13.5, 4.0, 2.6, 1.9, 5], [-20, 4.6, 2.5, 1.9, 4]];
  rows.forEach(([z, gap, h, w, n], k) => {
    const more = (-z / 14) * 5;
    for (let x = x0 - more + r() * gap; x < x1 + more; x += gap * (0.8 + r() * 0.45)) {
      // The oldest went clear and let go: gaps in the rows, with open water in them.
      if (wet && quiet && r() < 0.42) continue;
      const zz = z - r() * 0.7;
      const kk = 0.85 + r() * 0.35;
      const dim = 1 - k * 0.1;
      glassTree(s, x, zz, floor(x * 7 + k * 100), { h: h * kk, w: w * kk, n, glass: { ...glass, hi: mul(glass.hi, dim), mid: mul(glass.mid, dim), low: mul(glass.low, dim) }, quiet, y: hill(x, zz) });
    }
  });
  // The near ones, along the row, each someone.
  const faces: Face[] = [];
  for (const [c, h, w, seed] of [[30, 3.45, 2.5, 1], [104, 3.8, 2.7, 2], [170, 3.3, 2.35, 3], [270, 3.8, 2.7, 4]]) glassTree(s, at(c), -2.25, seed, { h, w, n: 24, glass, face: true, tears: grove.weep ? 6 : 2, quiet, y: wet ? -0.5 : 0 }, faces);
  // The empty bed: a ring of stones, turned earth, a grey stake with a label wired to it, nothing in it.
  const b = s.fig(at(200), -1.45, 0, 1, wet ? -0.12 : 0);
  if (!wet) b.ball([0, 0, 0], [0.42, 0.055, 0.24], { c: mul(C.plum, 0.24), mat: MAT.earth, seg: 9, rim: 0 });
  for (let i = 0; i < 13; i++) {
    const e = (i / 13) * TAU;
    b.ball([cos(e) * 0.5, 0.05, sin(e) * 0.31], [0.1 + 0.03 * rnd(i, 2), 0.075 + 0.03 * rnd(i, 3), 0.085], { c: mul(mixc(C.dust, C.bone, rnd(i, 4) * 0.5), 0.65), mat: MAT.stone, seg: 6 });
  }
  b.tube([[0.02, -0.1, 0], [0, 0.72, 0], [0, 0.74, 0]], [0.026, 0.022, 0.01], { c: mul(C.dust, 0.75), mat: MAT.wood, seg: 6 });
  b.box([0.09, 0.56, 0.03], [0.09, 0.05, 0.006], { c: mul(C.bone, 0.8), mat: MAT.paper, g: 0.6 }, [1, -0.12, 0]);
  // The path up at the end of the row: worn steps, a rail, the way gone pale.
  for (let i = 0; i < 9; i++) {
    const z = -2.7 - i * 0.62;
    // (The sea goes up it too, as far as the third step.)
    const y = max(hill(at(312) + i * 0.1, z), wet ? -0.1 + i * 0.055 : 0.02 + i * 0.02);
    s.fig(at(313) + i * 0.12, z, 0.08 * sin(i), 1, y).box([0, 0.02, 0], [0.52 - i * 0.015, 0.05, 0.25], { c: mul(mixc(C.bone, C.lilac, 0.35), 0.5 + 0.12 * r()), mat: MAT.stone }, [1, 0.03 * sin(i * 3), 0]);
  }
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) {
    const z = -2.6 - i * 1.5;
    s.fig(at(313) + q * 0.72 + i * 0.28, z, 0, 1, max(hill(at(313), z), wet ? -0.15 : 0)).tube([[0, -0.1, 0], [0.02, 0.62, 0], [0.02, 0.65, 0]], [0.038, 0.032, 0.02], { c: mul(C.brass, 0.4), mat: MAT.wood, seg: 6 });
  }
  if (wet) {
    if (quiet) {
      // Seedlings in the open water, two leaves each: nobody planted them.
      for (const [i, c] of [104, 112, 116, 127, 188, 193, 236, 241].entries()) {
        const g = s.fig(at(c) + 0.5 + (r() - 0.5) * 0.2, -1.35 + (r() - 0.5) * 0.5, r() - 0.5);
        const h = 0.22 + r() * 0.12;
        const cc = mul(i % 3 ? C.frost : C.sage, 1.1);
        g.tube([[0, -0.1, 0], [0.012, h * 0.6, 0], [0, h, 0]], [0.014, 0.011, 0.007], { c: cc, mat: MAT.glass, glow: 0.35, seg: 5 });
        for (const q of [-1, 1]) g.strip([[0, h * 0.9, 0], [q * 0.06, h + 0.07, 0.02], [q * 0.15, h + 0.09, 0.03]], [0.02, 0.062, 0.004], [0, 0.5, 0.86], { c: cc, mat: MAT.glass, glow: 0.45 });
        if (i % 2 === 0) s.lamp([at(c) + 0.5, 0.5, -1.0], 1.1, [0.32, 0.5, 0.5]);
      }
    }
    // Coral begun on whatever stands: heads and fans of it at the waterline.
    for (let i = 0; i < (quiet ? 26 : 46); i++) {
      const x = x0 + r() * (x1 - x0);
      const z = -2.0 - r() * 3.2;
      const g = s.fig(x, z, r() * 3);
      const c = mul([C.rose, C.lilac, C.ember, C.frost][floor(r() * 3.4)], 0.55 + r() * 0.3);
      if (r() > 0.5) for (let k = 0; k < 4; k++) g.ball([(r() - 0.5) * 0.3, 0.03 + r() * 0.07, (r() - 0.5) * 0.16], 0.06 + r() * 0.07, { c: mul(c, 0.8 + r() * 0.4), mat: MAT.earth, seg: 6 });
      else for (let k = 0; k < 6; k++) {
        const e = (k - 2.5) * 0.34;
        const l = 0.2 + r() * 0.2;
        g.tube([[0, -0.08, 0], [sin(e) * l * 0.55, cos(e) * l * 0.6, 0], [sin(e * 1.3) * l * 1.05, cos(e) * l * 1.1, 0.02]], [0.024, 0.018, 0.012], { c, mat: MAT.earth, seg: 4 });
      }
    }
  } else {
    for (let i = 0; i < 3000; i++) {
      const v = r();
      s.blade(r() * 24, v < 0.72 ? -1.25 - r() * 2.1 : 0.75 + r() * 1.2, (0.12 + r() * 0.2) * (v < 0.72 ? 1 : 0.8), mul(mixc(mixc(C.lilac, C.plum, 0.55), C.frost, r() * r()), 0.42 + r() * 0.5));
    }
  }
  return ({ m, lights, t, letter }) => {
    for (const f of faces) ask(m, f, t);
    asking(faces, t, letter);
    for (const f of faces) if (lights.length < 8 && seen(f.p[0], f.p[2])) lights.push({ p: [f.p[0], f.p[1], f.p[2] + 0.8], r: 1.7, c: mul(C.lilac, 0.55 + 0.12 * sin(t * 1.1 + f.seed)) });
    if (grove.gardener) coralOn(m, 72, CAM.x / (6 * metre(0)));
    if (!quiet) petals(t, 18, letter);
  };
}

/** Coral on the sleeves of the gardener who stands at this cell of the page. */
function coralOn(m: Mesh, cell: number, exact: number): void {
  const x = personAt(cell + 6, -0.8, exact);
  if (!seen(x, -0.8)) return;
  const g = new Fig(m, NONE, [x, -0.4, -0.62], 1, 1, 0, 0.05);
  for (let i = 0; i < 17; i++) {
    const q = i % 2 ? 1 : -1;
    const y = 0.72 + 0.8 * rnd(i, 342);
    g.ball([q * (0.2 + 0.07 * rnd(i, 341)) * (y > 1.35 ? 0.8 : 1), y, 0.02 + 0.06 * rnd(i, 344)], 0.034 + 0.034 * rnd(i, 343), { c: mul([C.rose, C.lilac, C.ember][i % 3], 0.75), mat: MAT.earth, seg: 5 });
  }
}

// ---------------------------------------------------------------- the oldest grove

const PANE = 212;
function motherpane(s: Site, cells: number): Live {
  const { r } = s;
  const wet = grove.wet;
  const x0 = at(0) - 9;
  const x1 = at(cells) + 9;
  const drop = wet ? 0.3 : 0;
  const reached = (cell: number): boolean => grove.gone > 0 && grove.gone * 300 > 300 - cell;
  const hill = (x: number, z: number): number => smooth(-3.0, -12, z) * 1.5 + smooth(-14, -28, z) * 2.2 + 0.2 * sin(x * 0.42 + z * 0.3) * smooth(-3, -8, z) - 0.05 - drop;
  const sod = mul(mixc(C.slate, C.lilac, 0.3), 0.75);
  s.rise(x0 - 12, x1 + 12, [-3.0, -4.8, -7.4, -11, -16, -28], 0.9, hill, (x, z) => mul(sod, 0.8 + 0.3 * sin(x * 1.9 + z) * sin(x * 0.6 - z * 1.4)), MAT.earth);
  for (const [z, gap, h, w, n] of [[-5.4, 3.3, 3.3, 2.4, 9], [-9.5, 4.0, 3.6, 2.6, 7], [-15.5, 4.6, 3.8, 2.8, 5]]) {
    for (let x = x0 - 3 + r() * gap; x < x1 + 3; x += gap * (0.8 + r() * 0.45)) {
      const zz = z - r() * 0.9;
      const kk = 0.85 + r() * 0.4;
      const q = reached((x / metre(0) + 480) / 6);
      const seed = floor(x * 7 + z * 50);
      // (The same throw of the dice whether it has gone clear or not, so it stays the same tree.)
      if (abs(x - at(PANE)) < 1.9 && z > -6) continue;
      const old = seed % 3 === 0 ? MILK : VIOLET;
      glassTree(s, x, zz, seed, { h: h * kk, w: w * kk, n, glass: q ? CLEAR : { ...old, hi: mul(old.hi, 0.8), mid: mul(old.mid, 0.75), low: mul(old.low, 0.75) }, quiet: q, y: hill(x, zz) });
    }
  }
  const faces: Face[] = [];
  // The first gardeners, gone milky with age.
  for (const [c, h, w, seed] of [[56, 3.5, 2.4, 11], [122, 3.75, 2.55, 12]]) glassTree(s, at(c), -2.25, seed, { h, w, n: 24, glass: reached(c) ? CLEAR : MILK, face: true, tears: 2, quiet: reached(c), y: wet ? -0.3 : 0 }, faces);

  // The Mother Pane: taller than a house, its trunk two trunks grown together round the glass with the woman in it.
  const clear = grove.gone > 0.95;
  const X = at(PANE);
  const Z = -2.5;
  const g = s.fig(X, Z, 0, 1, wet ? -0.2 : 0);
  const gl: Glass = { ...(clear ? CLEAR : VIOLET), edge: 0.32 };
  const bark: Skin = { c: (u, v) => mul(mixc(clear ? C.bone : C.lilac, u > 0.25 && u < 0.7 ? C.frost : mul(C.plum, 0.8), 0.5 + 0.35 * sin(v * 23 + u * 8)), clear ? 0.55 : 0.78), mat: MAT.glass, glow: 0.05, seg: 9 };
  for (const q of [-1, 1]) {
    // Each side of the frame: three stems, wound.
    for (let k = 0; k < 3; k++) {
      const p: P3[] = [];
      const rr: number[] = [];
      for (let i = 0; i <= 9; i++) {
        const v = i / 9;
        const e = v * 5.2 * q + k * 2.1;
        const out = 0.62 - 0.1 * sin(v * PI) + 0.35 * max(0, 0.16 - v) * 4 - 0.42 * smooth(0.72, 1, v);
        p.push([q * out + cos(e) * 0.09, -0.12 + v * 2.95, sin(e) * 0.11]);
        rr.push((0.135 - 0.035 * v) * (1 + 0.7 * max(0, 0.12 - v) * 6));
      }
      g.tube(p, rr, bark);
    }
    // Roots going out into the ground, glass too.
    for (let k = 0; k < 4; k++) {
      const l = 0.9 + 0.5 * rnd(k, q + 3);
      g.tube([[q * 0.62, 0.3, 0.05], [q * (0.75 + l * 0.3), 0.12, 0.1 + k * 0.1], [q * (0.7 + l * 0.75), 0.05, 0.05 + k * 0.17], [q * (0.7 + l * 1.2), -0.06, k * 0.22 - 0.1]], [0.13, 0.095, 0.06, 0.015], { ...bark, seg: 6 });
    }
  }
  g.tube([[-0.3, 2.62, 0], [0, 2.86, 0.02], [0, 3.5, 0], [0.05, 4.3, 0]], [0.16, 0.34, 0.24, 0.1], bark);
  // Limbs, and a crown that fills the sky.
  const limbs: Array<[number, number, number]> = [[-1.75, 3.55, 0.1], [1.8, 3.7, 0.05], [-1.05, 4.35, -0.2], [1.1, 4.45, -0.15], [-2.3, 3.0, 0.25], [2.35, 3.1, 0.2], [0, 4.7, -0.1]];
  for (const p of limbs) g.tube([[0, 2.85, 0], [p[0] * 0.45, 2.85 + (p[1] - 2.85) * 0.75, p[2]], p], [0.15, 0.1, 0.05], { ...bark, seg: 7 });
  limbs.forEach((p, i) => {
    if (!clear) gem(s.mesh, [X + p[0], p[1] - (wet ? 0.2 : 0), Z + p[2] - 0.15], 0.56, 1.05, 7, i, 0.05, { ...gl, mid: mul(gl.mid, 0.75), low: mul(gl.low, 0.85) });
    for (let k = 0; k < 9; k++) {
      const e = k * 2.4 + i;
      const v = k / 9;
      gem(s.mesh, [X + p[0] + cos(e) * 0.56, p[1] - 0.45 + v * 1.0 - (wet ? 0.2 : 0), Z + p[2] + 0.12 + sin(e) * 0.34], 0.2 + 0.14 * rnd(k, i), 0.5 + 0.35 * rnd(k, i + 5), 6, e, 0.03 * p[0], gl);
      if (k % 2 === 0) {
        const d = s.fig(X + p[0] + cos(e) * 0.6, Z + p[2] + 0.3, 0, 1);
        const y = p[1] - 0.6;
        const l = 0.2 + 0.4 * rnd(k, i + 7);
        d.hang = y;
        d.give = 0.3;
        d.tube([[0, y, 0], [0, y - l * 0.7, 0], [0, y - l, 0]], [0.007, 0.026, 0.003], { c: gl.hi, mat: MAT.glass, glow: 0.12, seg: 4 });
      }
    }
  });
  const lift = wet ? -0.2 : 0;
  if (!clear) {
    // The pane in its heart: deep glass, and Ysolde in it to the waist, her hair down either side of her, hands folded.
    const w = 0.5;
    const back: P3[] = [[0, 0.32, -0.14], [0, 0.9, -0.17], [0, 1.6, -0.17], [0, 2.2, -0.15], [0, 2.62, -0.1]];
    g.strip(back, [w * 1.9, w * 2.1, w * 2.05, w * 1.8, w * 0.8], [1, 0, 0], { c: (_u, v) => mixc(mul(C.plum, 0.16), mul(C.teal, 0.1), v), mat: MAT.glass, glow: 0.05, rim: 0 });
    const y = s.fig(X, Z - 0.02, 0, 1, lift);
    const cloth: Skin = { c: (u, v) => mul(mixc(C.lilac, C.frost, 0.4 + 0.3 * sin(u * 30 + v * 6)), 0.5 + 0.25 * v), mat: MAT.cloth, glow: 0.05, fold: 0.05, folds: 9, seg: 14 };
    y.tube([[0, 0.3, 0], [0, 0.75, 0], [0, 1.15, 0], [0, 1.45, 0], [0, 1.58, 0], [0, 1.63, 0]], [[0.12, 0.34], [0.12, 0.27], [0.11, 0.21], [0.11, 0.25], [0.09, 0.19], [0.05, 0.07]].map(([a, b]) => [b, a] as [number, number]), cloth);
    const skin: Skin = { c: (_u, v) => mixc(mul(C.paper, 0.95), mul(C.frost, 0.9), abs(v - 0.5)), mat: MAT.wax, glow: 0.22, g: 0.7 };
    for (const q of [-1, 1]) {
      y.tube([[q * 0.22, 1.5, 0], [q * 0.29, 1.28, 0.05], [q * 0.24, 1.06, 0.13], [q * 0.05, 1.03, 0.19]], [0.07, 0.066, 0.055, 0.035], { ...cloth, fold: 0 });
      y.ball([q * 0.028, 1.045, 0.2], [0.05, 0.028, 0.024], { ...skin, seg: 7 });
      // Her hair, long, down the glass either side of her face.
      for (let k = 0; k < 4; k++) y.tube([[q * 0.03, 2.03, 0.02], [q * (0.13 + k * 0.012), 1.9, 0.05 - k * 0.02], [q * (0.17 + k * 0.03), 1.6, 0.06], [q * (0.2 + k * 0.05 + 0.02 * sin(k * 3)), 1.2, 0.07], [q * (0.17 + k * 0.075), 0.72 - 0.06 * k, 0.05]], [0.05, 0.06, 0.05, 0.036, 0.008], { c: mul(mixc(C.plum, C.lilac, 0.2 + k * 0.15), 0.62), mat: MAT.hair, seg: 6 });
    }
    y.tube([[0, 1.58, 0.0], [0, 1.72, 0.01]], [0.055, 0.052], { ...skin, seg: 8 }, false);
    y.ball([0, 1.85, 0.02], [0.112, 0.15, 0.115], { ...skin, seg: 14 });
    y.ball([0, 1.93, -0.015], [0.135, 0.13, 0.13], { c: mul(mixc(C.plum, C.lilac, 0.3), 0.62), mat: MAT.hair, seg: 12 }, (n) => n[2] < 0.35 || n[1] > 0.62);
    y.tube([[0, 1.885, 0.128], [0, 1.835, 0.15], [0, 1.815, 0.14]], [0.01, 0.014, 0.012], { ...skin, seg: 5 });
    for (const q of [-1, 1]) y.rod([[q * 0.022, 1.905, 0.13], [q * 0.05, 1.913, 0.125], [q * 0.078, 1.9, 0.105]], 0.006, { c: mul(C.plum, 0.6), mat: MAT.hair, rim: 0 });
    // The front of the pane: only the light down either edge of it.
    for (const q of [-1, 1]) y.strip([[q * 0.4, 0.5, 0.2], [q * 0.43, 1.3, 0.24], [q * 0.36, 2.0, 0.2], [q * 0.22, 2.4, 0.15]], [0.006, 0.02, 0.016, 0.004], [1, 0, 0], { c: C.frost, mat: MAT.wax, glow: 0.45, rim: 0 });
    s.lamp([X, 1.7 + lift, Z + 0.95], 1.9, [1.0, 1.05, 1.6]);
  }
  if (wet) {
    for (let i = 0; i < 26; i++) {
      const c = s.fig(x0 + r() * (x1 - x0), -2.0 - r() * 3, r() * 3);
      for (let k = 0; k < 4; k++) c.ball([(r() - 0.5) * 0.3, 0.02 + r() * 0.07, (r() - 0.5) * 0.16], 0.05 + r() * 0.07, { c: mul([C.rose, C.lilac, C.frost][floor(r() * 3)], 0.45 + r() * 0.3), mat: MAT.earth, seg: 6 });
    }
  } else
    for (let i = 0; i < 2600; i++) {
      const v = r();
      s.blade(r() * 24, v < 0.72 ? -1.25 - r() * 2.0 : 0.75 + r() * 1.2, (0.1 + r() * 0.18) * (v < 0.72 ? 1 : 0.8), mul(mixc(mixc(C.slate, C.lilac, 0.4), C.frost, r() * r()), 0.45 + r() * 0.5));
    }
  return ({ m, lights, t, letter }) => {
    for (const f of faces) ask(m, f, t);
    asking(faces, t, letter);
    for (const f of faces) if (seen(f.p[0], f.p[2])) lights.push({ p: [f.p[0], f.p[1], f.p[2] + 0.8], r: 1.7, c: mul(C.frost, 0.45 + 0.1 * sin(t * 1.1 + f.seed)) });
    if (!clear && seen(X, Z, 3)) {
      // Her eyes are shut, and she hums; at the very end, once, they open.
      const y = new Fig(m, NONE, [X, lift, Z - 0.02], 1, 1, 0, 0.035);
      const open = grove.gone > 0.85;
      for (const q of [-1, 1]) {
        if (open) {
          y.ball([q * 0.047, 1.872, 0.112], [0.02, 0.013, 0.014], { c: C.paper, mat: MAT.wax, glow: 0.3, seg: 6 });
          y.ball([q * 0.047, 1.872, 0.122], [0.009, 0.011, 0.008], { c: C.teal, mat: MAT.wax, glow: 0.4, seg: 6 });
        } else y.rod([[q * 0.026, 1.872, 0.126], [q * 0.047, 1.864, 0.128], [q * 0.07, 1.872, 0.114]], 0.005, { c: mul(C.plum, 0.4), mat: MAT.hair, rim: 0 });
      }
      const hum = 0.5 + 0.5 * sin(t * 3.1);
      y.ball([0, 1.772, 0.118], [0.026 - hum * 0.007, 0.007 + hum * 0.006, 0.01], { c: mul(C.rose, 0.7), mat: MAT.wax, seg: 6, rim: 0 });
      // The four notes of it, rising off the glass.
      for (let i = 0; i < 4; i++) {
        const k = frac(t * 0.17 + i / 4);
        const [px, py] = toPage([X + 0.35 + sin(k * 6 + i) * 0.12, 1.8 + lift + k * 1.3, Z + 0.3]);
        letter(px, py, 11, 'oo.o'[i], mul([C.lilac, C.frost, C.paper, C.lilac][i], 1.3 * sin(PI * k)), sin(t + i) * 0.4, 0);
      }
      for (let i = 0; i < (grove.weep ? 12 : 5); i++) {
        const k = frac(t * (0.1 + 0.06 * rnd(i, 5)) + rnd(i, 6));
        y.ball([(rnd(i, 7) - 0.5) * 0.85, 2.5 - k * k * 2.2, 0.27], [0.009, 0.024, 0.009], { c: C.paper, mat: MAT.glass, glow: 0.5, seg: 4 });
      }
    }
    if (grove.gone > 0 && grove.gone < 1.4) {
      // The Unmaking: notes going out through the grove, and the colour coming off the trees as dust.
      for (let i = 0; i < 46; i++) {
        const k = frac(t * 0.6 + rnd(i, 41));
        const [px] = toPage([at(300 - grove.gone * 300) + (rnd(i, 42) - 0.5) * 3.4, 1, -2]);
        letter(px, 50 + rnd(i, 43) * 280 + k * 54, 13 - k * 5, k < 0.5 ? String.fromCharCode(0xe000 + (i % 26)) : '.', mul(k < 0.5 ? C.lilac : C.dust, 1.7 * sin(PI * k)), i, 0);
      }
    }
    if (grove.graft) graftOn(m, lights, 172, CAM.x / (6 * metre(0)), t);
    if (!clear) petals(t, 10, letter);
  };
}
/** The last graft: from the Pane into Wren's wrist, clear as a vein, until she closes her hand on it. `cell`: where she stands. */
function graftOn(m: Mesh, lights: PointLight[], cell: number, exact: number, t: number): void {
  const x = personAt(cell + 7, -0.4, exact);
  const X = at(PANE) - 0.5;
  if (!seen(x, 0, 2)) return;
  const a: P3 = [x + 0.04, 0.9, -0.22];
  const g = new Fig(m, NONE, [0, 0, 0], 1, 1, 0, 0.045);
  const p: P3[] = [];
  const rr: number[] = [];
  for (let i = 0; i <= 12; i++) {
    const v = i / 12;
    p.push([a[0] + (X - a[0]) * v, a[1] + (1.05 - a[1]) * v - 0.3 * sin(v * PI) + 0.03 * sin(v * 19), a[2] + (-2.2 - a[2]) * v]);
    // Something goes along it toward her.
    rr.push(0.02 + 0.026 * v + 0.012 * max(0, sin(v * 14 + t * 3)));
  }
  g.tube(p, rr, { c: (_u, v) => mixc(C.lilac, C.paper, 0.5 + 0.5 * sin(v * 14 + t * 3)), mat: MAT.glass, glow: 0.45, seg: 7 });
  for (let k = 0; k < 3; k++) g.tube([[a[0] - 0.05, a[1] + 0.02, a[2] + 0.06], [a[0] + 0.05 + k * 0.04, a[1] + 0.07 - k * 0.06, a[2]], p[1 + k]], [0.006, 0.012, 0.016], { c: C.frost, mat: MAT.glass, glow: 0.4, seg: 5 });
  lights.push({ p: [a[0], a[1] + 0.1, a[2] + 0.4], r: 1.2, c: mul(C.frost, 0.6 + 0.2 * sin(t * 3)) });
}

// ---------------------------------------------------------------- the White Pans

const DOORS = 303;
const salt = (k: number): RGB => mul(C.paper, k);
/** A cone of raked salt, slumped where it has been shovelled at. */
function heap(s: Site, x: number, z: number, h: number, seed: number, rake = false): void {
  const g = s.fig(x, z, seed);
  g.tube([[0.02, h, 0], [0.01, h * 0.9, 0], [0, h * 0.5, 0], [0, h * 0.16, 0], [0, -0.03, 0]], [0.02, h * 0.17, h * 0.58, h * 0.98, h * 1.28], { c: (u, v) => salt(0.66 + 0.12 * sin(u * 25 + seed) - 0.12 * v), mat: MAT.earth, seg: z > -2.4 ? 15 : 9, fold: 0.05, folds: 6 });
  for (let i = 0; i < (z > -2.4 ? 3 : 0); i++) g.ball([cos(i * 2.6 + seed) * h * (1.1 + 0.3 * rnd(i, seed)), 0.02, sin(i * 2.6 + seed) * h * 0.9], [0.05 + 0.06 * rnd(i, 3), 0.03, 0.05], { c: salt(0.62), mat: MAT.earth, seg: 4 });
  if (!rake) return;
  const wood: Skin = { c: mul(C.brass, 0.45), mat: MAT.wood };
  g.tube([[h * 0.85, 0.02, 0.25], [h * 0.2, h * 1.75, -0.02]], [0.02, 0.018], { ...wood, seg: 6 });
  g.box([h * 0.18, h * 1.78, -0.03], [0.25, 0.025, 0.03], wood, [1, 0.42, 0]);
  for (let i = 0; i < 6; i++) g.rod([[h * 0.18 + (i - 2.5) * 0.08, h * 1.78 + (i - 2.5) * 0.034, -0.03], [h * 0.18 + (i - 2.5) * 0.08 - 0.035, h * 1.78 + (i - 2.5) * 0.034 + 0.085, -0.03]], 0.008, wood);
}

function pans(s: Site, cells: number, light: string): Live {
  const { r } = s;
  const wet = grove.wet;
  const night = s.night;
  const x0 = at(0) - 9;
  const x1 = at(cells) + 10;
  const pale = night ? 0.72 : light === 'dusk' ? 1.05 : 0.85;
  const bank = (z: number): Skin => ({ c: (u, v) => salt(pale * (0.72 + 0.2 * sin(v * 60 + z) * sin(v * 23) + 0.12 * sin(u * 9))), mat: MAT.earth, seg: 7 });
  const wood = mul(mixc(C.brass, C.dust, 0.3), 0.42);
  // The way along the pans: trodden salt from the end of the jetty to the Brine-House. Under the sea, only its last rise is clear.
  const start = wet ? at(266) : at(21);
  const shore = (x: number): number => smooth(start - 0.5, start + 0.35, x + 0.12 * sin(x * 7));
  const lie = (x: number, z: number): number => {
    const edge = smooth(-2.62 - 0.1 * sin(x * 1.7), -2.3, z);
    return -0.14 + 0.14 * min(edge, shore(x)) + 0.012 * (sin(x * 3.1 + z * 2) * sin(x * 1.3 - z * 4)) + 0.0105;
  };
  s.rise(start - 0.8, x1, [-2.75, -2.45, -2.2, -1.5, -0.8, 0, 1.0, 2.3], 0.3, lie, (x, z) => salt(pale * (0.78 + 0.22 * sin(x * 1.1 + z * 1.9) * sin(x * 0.43 - z) - 0.2 * smooth(-1.4, -0.5, z) * smooth(1.2, 0.3, z))), MAT.earth);
  // The pans: low banks going away in rows, and across them to the sea; a finger of water in each, or a white crust where one has dried.
  const rows = [-4.0, -6.0, -8.9, -13, -19, -27];
  if (!wet) {
    rows.forEach((z, i) => {
      const W = (x1 - x0) / 2 + abs(z) * 0.45;
      const m = (x0 + x1) / 2;
      const p: P3[] = [];
      for (let k = 0; k <= 26; k++) p.push([m - W + (k / 26) * W * 2, 0.0 + 0.012 * sin(k * 2.2 + i), z + 0.09 * sin(k * 1.7 + i)]);
      s.fig(0, 0).tube(p, [[0.045 + i * 0.012, 0.11 + i * 0.03]], bank(z));
    });
    for (let x = x0 - 6; x < x1 + 6; x += 3.18) s.fig(0, 0).tube([[x, 0.0, -2.6], [x + 0.06, 0.01, -4], [x - 0.04, 0.0, -8], [x, 0.0, -14], [x, 0.0, -27]], [[0.1, 0.05], [0.1, 0.05], [0.11, 0.05], [0.13, 0.06], [0.17, 0.07]], { ...bank(x), seg: 6 });
    for (let i = 0; i < 9; i++) {
      const row = floor(r() * 4);
      const x = x0 + 1.6 + floor(r() * ((x1 - x0) / 3.18)) * 3.18 - 6;
      const za = row ? rows[row - 1] : -2.7;
      const zb = rows[row];
      s.patch(x - 1.35, x + 1.35, zb + 0.3, za - 0.3, 0.012, salt(pale * (0.62 + 0.2 * r())), MAT.earth);
      heap(s, x + (r() - 0.5) * 1.3, (za + zb) / 2, 0.24 + r() * 0.2, r() * 6);
      if (r() > 0.4) heap(s, x + (r() - 0.5) * 1.8, (za + zb) / 2 - 0.4, 0.2 + r() * 0.14, r() * 6);
    }
  } else {
    // What the sea has not covered: the tops of the sluices, and the white of a bank here and there at low water.
    for (let i = 0; i < 18; i++) {
      const x = x0 + r() * (x1 - x0);
      const z = rows[floor(r() * 4)];
      const l = 0.4 + r() * 0.8;
      s.fig(x, z).tube([[-l, -0.06, 0], [-l * 0.4, 0.02, 0], [l * 0.4, 0.025, 0.05], [l, -0.06, 0]], [[0.05, 0.12]], bank(x));
    }
  }
  // Sluices, where one pan lets into the next.
  for (let x = x0 + 1.4; x < x1; x += 3.18 * (1 + floor(r() * 2))) {
    const z = rows[floor(r() * 2.6)];
    const g = s.fig(x, z + 0.1, 0, 1, wet ? -0.3 : 0);
    for (const q of [-1, 1]) g.box([q * 0.3, 0.34, 0], [0.045, 0.42, 0.05], { c: wood, mat: MAT.wood });
    g.box([0, 0.3 + 0.14 * r(), 0], [0.26, 0.2, 0.02], { c: mul(wood, 1.3), mat: MAT.wood });
    g.box([0, 0.72, 0], [0.37, 0.035, 0.06], { c: wood, mat: MAT.wood });
  }
  // The heaps along the way, white, with whoever's rake is in them.
  for (const [i, c] of [40, 92, 172, 262].entries()) if (!wet || c > 266) heap(s, at(c), -1.95, 0.66 + 0.16 * rnd(i, 3), i * 2, i % 2 === 0);
  if (!wet) for (const [i, c] of [52, 104, 214].entries()) heap(s, at(c), -2.15, 0.34 + 0.1 * i, i + 9);
  // Drying racks: a pole frame, shelves of it going white.
  if (!wet) for (const c of [136, 222]) {
    const g = s.fig(at(c), -3.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.rod([[sx * 0.7, -0.1, sz * 0.25], [sx * 0.66, 1.35, sz * 0.2]], 0.028, { c: wood, mat: MAT.wood });
    for (const y of [0.45, 0.85, 1.25]) {
      g.box([0, y, 0], [0.76, 0.02, 0.27], { c: mul(wood, 1.4), mat: MAT.wood });
      for (let i = 0; i < 5; i++) g.ball([-0.56 + i * 0.28, y + 0.05, 0.02], [0.13, 0.05 + 0.03 * r(), 0.17], { c: salt(pale), mat: MAT.earth, seg: 6 });
    }
  }
  // The wind-pump: a lattice of old timber over its well, and a pipe down to the first pan. (Its sails turn: see below.)
  const PX = at(114);
  const PZ = -5.0;
  const g = s.fig(PX, PZ, 0.25);
  const TOP = 4.0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.tube([[sx * 0.72, -0.2, sz * 0.6], [sx * 0.13, TOP, sz * 0.12]], [0.062, 0.042], { c: mul(wood, sz > 0 ? 1.2 : 0.8), mat: MAT.wood, seg: 6 });
  const W = (y: number): number => 0.72 - 0.59 * (y / TOP);
  for (let i = 0; i < 5; i++) {
    const y = 0.35 + i * 0.78;
    const y2 = min(TOP - 0.1, y + 0.78);
    for (const sz of [-1, 1]) {
      g.rod([[-W(y), y, sz * W(y) * 0.83], [W(y), y, sz * W(y) * 0.83]], 0.028, { c: wood, mat: MAT.wood, seg: 5 });
      g.rod([[-W(y), y, sz * W(y) * 0.83], [W(y2), y2, sz * W(y2) * 0.83]], 0.018, { c: mul(wood, 0.85), mat: MAT.wood, seg: 4 });
      g.rod([[W(y), y, sz * W(y) * 0.83], [-W(y2), y2, sz * W(y2) * 0.83]], 0.018, { c: mul(wood, 0.85), mat: MAT.wood, seg: 4 });
    }
    for (const sx of [-1, 1]) g.rod([[sx * W(y), y, -W(y) * 0.83], [sx * W(y), y, W(y) * 0.83]], 0.024, { c: wood, mat: MAT.wood, seg: 4 });
  }
  g.box([0, TOP + 0.05, 0], [0.22, 0.06, 0.24], { c: wood, mat: MAT.wood });
  g.rod([[0, -0.1, 0], [0, TOP, 0]], 0.022, { c: mul(C.dust, 0.6), mat: MAT.metal });
  g.tube([[0, -0.1, 0], [0, 0.62, 0]], [0.13, 0.12], { c: mul(C.brass, 0.5), mat: MAT.metal, seg: 9 });
  g.rod([[0, 0.5, 0], [0.5, 0.48, 0.7], [0.62, 0.3, 1.0]], 0.05, { c: mul(C.brass, 0.5), mat: MAT.metal });
  // Far Brine-Houses along the shore.
  for (const [c, z, w] of [[20, -33, 5.4], [205, -36, 6.6]] as Array<[number, number, number]>) {
    const f = s.fig(at(c), z, 0.1);
    f.box([0, 0.9, 0], [w / 2, 1.0, 1.2], { c: mul(mixc(C.bone, C.lilac, 0.25), pale * 0.6), mat: MAT.stone });
    f.strip([[0, 1.8, 1.45], [0, 3.0, 0]], [w + 0.5, w * 0.86], [1, 0, 0], { c: mul(C.slate, 0.8), mat: MAT.wood });
    for (const q of [-0.28, 0.24]) f.box([q * w, 3.05, 0], [0.2, 0.3, 0.2], { c: mul(C.dust, 0.5), mat: MAT.wood });
    for (const q of [-0.3, 0, 0.3]) f.box([q * w, 0.95, 1.22], [0.18, 0.24, 0.02], { c: light === 'day' ? [0.03, 0.035, 0.06] : mul(C.gold, 0.8), mat: MAT.paper, glow: light === 'day' ? 0 : 0.8 });
  }
  // The Brine-House: whitewashed with salt, crusted with it where the sea spits, and one pair of doors.
  const H = s.fig(at(DOORS), -4.15);
  const wall = mul(mixc(C.bone, C.frost, 0.25), pale * 0.95);
  const w = 2.5;
  const h = 2.75;
  const d = 1.35;
  H.box([0, h / 2 - 0.1, 0], [w, h / 2 + 0.1, d], { c: wall, mat: MAT.stone });
  for (const q of [-1, 1]) for (let i = 0; i < 9; i++) H.box([q * (w - 0.02), 0.12 + i * 0.31, d - 0.03], [i % 2 ? 0.24 : 0.17, 0.145, 0.09], { c: mul(mixc(C.dust, C.bone, 0.45), pale * (0.7 + 0.25 * r())), mat: MAT.stone });
  // Boards let into the wash, and the salt grown up over them from the ground.
  for (let i = 0; i < 38; i++) {
    const f = (r() - 0.5) * 2 * (w - 0.35);
    if (abs(f) < 0.95) continue;
    const low = i < 28;
    H.ball([f, low ? 0.05 + r() * 0.55 : 0.4 + r() * 2, d], [0.1 + r() * 0.2, 0.05 + r() * (low ? 0.24 : 0.09), 0.05], { c: salt(pale * (0.85 + r() * 0.3)), mat: MAT.earth, seg: 5 });
  }
  const slate = mul(mixc(C.slate, C.plum, 0.25), night ? 0.8 : 0.72);
  for (let i = 0; i < 6; i++) {
    // Slates in courses, each lying over the one below.
    const v0 = i / 6;
    const v1 = (i + 1.18) / 6;
    const yy = (v: number): number => h - 0.12 + v * 1.45;
    const zz = (v: number): number => d + 0.32 - v * (d + 0.25);
    H.strip([[0, yy(v0), zz(v0) + 0.035], [0, yy(min(1, v1)), zz(min(1, v1))]], [(w + 0.3 - v0 * 0.55) * 2, (w + 0.3 - v1 * 0.55) * 2], [1, 0, 0], { c: (u) => mul(slate, 0.75 + 0.3 * sin(u * 60 + i * 2) + i * 0.04), mat: MAT.wood });
  }
  H.box([0, h - 0.17, d + 0.3], [w + 0.32, 0.06, 0.05], { c: mul(wood, 0.9), mat: MAT.wood });
  H.box([0, h + 1.36, 0.05], [w - 0.24, 0.07, 0.1], { c: mul(slate, 0.7), mat: MAT.stone });
  // Vents on the ridge, slatted, breathing.
  for (const q of [-1.2, 1.1]) {
    H.box([q, h + 1.62, 0.05], [0.26, 0.28, 0.24], { c: mul(wood, 0.55), mat: MAT.wood });
    for (let i = 0; i < 4; i++) H.box([q, h + 1.44 + i * 0.12, 0.32], [0.27, 0.03, 0.05], { c: mul(wood, 1.4), mat: MAT.wood }, [1, 0, 0], [0, 0.8, 0.6]);
    H.strip([[0, h + 1.88, 0.42], [0, h + 2.08, 0.05]].map(([, y, z]) => [q, y, z] as P3), [0.7, 0.5], [1, 0, 0], { c: slate, mat: MAT.wood });
  }
  // The doors: tall, two leaves, strapped with iron, salt eating at the feet of them, on a step.
  H.box([0, 1.16, d + 0.02], [0.86, 1.2, 0.03], { c: [0.02, 0.022, 0.035], mat: MAT.wood });
  for (const q of [-1, 1]) {
    for (let i = 0; i < 4; i++) H.box([q * (0.1 + i * 0.185), 1.12, d + 0.07], [0.086, 1.08, 0.025], { c: mul(mixc(C.brass, C.dust, 0.35), 0.4 + 0.14 * r()), mat: MAT.wood });
    for (const y of [0.5, 1.75]) H.box([q * 0.4, y, d + 0.1], [0.36, 0.04, 0.015], { c: mul(C.slate, 0.7), mat: MAT.metal });
    H.tube([[q * 0.1, 0.98, d + 0.11], [q * 0.1, 1.1, d + 0.17], [q * 0.1, 1.22, d + 0.11]], [0.018], { c: mul(C.brass, 0.8), mat: MAT.metal, seg: 6 });
    H.box([q * 0.9, 1.18, d + 0.08], [0.1, 1.26, 0.1], { c: mul(wood, 1.15), mat: MAT.wood });
    H.ball([q * 0.55, 0.08, d + 0.12], [0.3, 0.13, 0.08], { c: salt(pale), mat: MAT.earth, seg: 7 });
  }
  H.box([0, 2.5, d + 0.09], [1.08, 0.11, 0.13], { c: mul(wood, 1.3), mat: MAT.wood });
  H.box([0, -0.02, d + 0.42], [1.15, 0.075, 0.36], { c: mul(mixc(C.dust, C.bone, 0.5), pale * 0.7), mat: MAT.stone });
  for (const q of [-1.72, 1.72]) s.window(H, q, 1.6, d + 0.02, 0.24, 0.3, light !== 'day', mul(wood, 1.2));
  if (wet && !grove.out) {
    // An oar through the handles, against every tide.
    H.tube([[-1.3, 1.02, d + 0.15], [0.95, 1.14, d + 0.15]], [0.034, 0.032], { c: mul(C.brass, 0.75), mat: MAT.wood, seg: 7 });
    H.tube([[0.95, 1.14, d + 0.15], [1.15, 1.15, d + 0.15], [1.6, 1.175, d + 0.15], [1.68, 1.18, d + 0.15]], [[0.032, 0.03], [0.1, 0.02], [0.12, 0.016], [0.05, 0.012]], { c: mul(C.brass, 0.85), mat: MAT.wood, seg: 7 });
  }
  if (light !== 'day') {
    const L = s.fig(at(DOORS) + 1.22, -4.15 + d + 0.32);
    L.rod([[0, 2.35, -0.3], [0, 2.4, 0]], 0.02, { c: C.slate, mat: MAT.metal });
    L.tube([[0, 2.36, 0], [0, 2.26, 0]], [0.03, 0.1], { c: mul(C.slate, 0.8), mat: MAT.metal, seg: 8 });
    L.tube([[0, 2.26, 0], [0, 2.05, 0]], [0.066, 0.066], { c: mul(C.gold, 1.4), mat: MAT.wax, glow: 1.4, seg: 8, rim: 0 });
    L.tube([[0, 2.05, 0], [0, 2.02, 0]], [0.085, 0.085], { c: mul(C.slate, 0.8), mat: MAT.metal, seg: 8 });
    s.lamp([at(DOORS) + 1.22, 2.1, -4.15 + d + 0.7], 2.8, [1.9, 1.1, 0.46]);
  }
  // The jetty they came in by. In Chapter 20 there is only the tops of its posts.
  for (let i = 0; i < 9; i++) for (const z of [-1.3, 0.95]) {
    const x = at(20) - i * 1.05;
    s.fig(x, z).tube([[0, -0.6, 0], [0.01, 0.42, 0], [0.01, 0.45, 0]], [0.085, 0.075, 0.04], { c: mul(wood, 0.85), mat: MAT.wood, seg: 7 });
    if (i % 3 === 0) for (let k = 0; k < 3; k++) s.fig(x, z).tube([[0.01, 0.27 + k * 0.04 - 0.017, 0], [0.01, 0.27 + k * 0.04 + 0.017, 0]], [0.1, 0.1], { c: mul(C.brass, 0.8), mat: MAT.cloth, seg: 8 });
  }
  if (!wet) for (let x = at(24); x > x0 - 3; x -= 0.235) s.fig(x, -0.18, (r() - 0.5) * 0.02).box([0, -0.03, 0], [0.107, 0.034, 1.14 + r() * 0.05], { c: mul(wood, 0.95 + r() * 0.5), mat: MAT.wood });

  const boatX = at(8);
  return ({ m, lights, t, wind, letter, disc }) => {
    // The sails: eight of them, canvas on poles, always turning.
    if (seen(PX, PZ, 3)) {
      const q = new Fig(m, NONE, [PX, TOP + 0.02, PZ + 0.42], 1, 1, 0.12, 0.08);
      const sail = mul(mixc(C.bone, C.rose, light === 'dusk' ? 0.35 : 0.1), night ? 0.6 : 0.72);
      for (let i = 0; i < 6; i++) {
        const e = -t * (0.55 + 0.5 * abs(wind)) + (i / 6) * TAU;
        const X: P3 = [-sin(e), cos(e), 0.32];
        q.rod([[0, 0, 0], [cos(e) * 1.5, sin(e) * 1.5, 0]], 0.02, { c: wood, mat: MAT.wood, seg: 4 });
        q.strip([[cos(e) * 0.42 - sin(e) * 0.09, sin(e) * 0.42 + cos(e) * 0.09, 0.03], [cos(e) * 1.45 - sin(e) * 0.17, sin(e) * 1.45 + cos(e) * 0.17, 0.05]], [0.2, 0.42], X, { c: sail, mat: MAT.cloth });
      }
      q.ball([0, 0, 0.04], 0.1, { c: C.brass, mat: MAT.metal, seg: 8 });
      q.rod([[0, 0, -0.1], [0, 0, -0.9]], 0.03, { c: wood, mat: MAT.wood });
      q.strip([[0.02, 0, -0.75], [0.02, 0, -1.4]], [0.2, 0.55], [0, 1, 0], { c: sail, mat: MAT.cloth });
    }
    for (const q of [-1.2, 1.1]) breathe([at(DOORS) + q, h + 2.05, -4.1], t + q * 3, wind, disc);
    for (const c of [20, 205]) breathe([at(c) + 1.4, 3.4, -34], t + c, wind, disc);
    // The Quiet: a clinker hull and a stub mast, rising and settling.
    if (seen(boatX, -2.4, 2)) boat(m, [boatX, 0.03 * sin(t * 1.5), wet ? -1.9 : -2.35], 0.02 * sin(t * 1.1), night);
    if (grove.rise > 0) choir(m, letter, disc, t);
    if (grove.effie >= 0) {
      // Over her shoulder, damp at one end, and nobody in it.
      const b = new Fig(m, NONE, [personAt(grove.effie + 6, -0.75, CAM.x / (6 * metre(0))), wet ? -0.42 : 0, -0.62], 1, 1, 0, 0.045);
      const y = 1.54;
      b.strip([[-0.1, y - 0.62, 0.23], [-0.09, y - 0.3, 0.24], [-0.07, y - 0.06, 0.19], [-0.05, y + 0.03, 0.06], [-0.05, y - 0.04, -0.12], [-0.07, y - 0.4, -0.2]], [0.2, 0.22, 0.23, 0.22, 0.2, 0.18], [1, 0, 0], { c: (_u, v) => mul(frac(v * 11) < 0.3 ? C.teal : mixc(C.bone, C.frost, 0.6), v < 0.2 ? 0.45 : 0.85), mat: MAT.cloth, glow: 0.05 });
      for (let i = 0; i < 6; i++) b.rod([[-0.19 + i * 0.036, y - 0.62, 0.23], [-0.19 + i * 0.036, y - 0.68, 0.235]], 0.006, { c: mul(C.frost, 0.5), mat: MAT.cloth });
    }
  };
}
/** Damp breath off a vent. */
function breathe(p: P3, t: number, wind: number, disc: Parameters<Live>[0]['disc']): void {
  const [x, y] = toPage(p);
  if (x < -80 || x > 1040) return;
  const px = 1 / metre(p[2]);
  for (let i = 0; i < 5; i++) {
    const k = frac(t * 0.1 + i / 5);
    disc(x + k * k * (0.7 + wind) * px, y - k * px * 1.1, (0.3 + k * 1.1) * px, mul(C.bone, 0.10 * sin(PI * k)));
  }
}
/** A small clinker boat, side on. */
function boat(m: Mesh, p: P3, roll: number, night: boolean): void {
  const g = new Fig(m, NONE, p, 1, 1, 0.1, 0.066);
  const k = night ? 0.45 : 0.55;
  const L = 1.35;
  const Y: P3 = [roll, 1, 0];
  for (const z of [1, -1]) for (let i = 0; i < 4; i++) {
    // Planks, each lapping the one below.
    const q: P3[] = [];
    for (let j = 0; j <= 6; j++) {
      const u = (j / 6) * 2 - 1;
      const full = Math.sqrt(max(0, 1 - u * u * 0.96));
      q.push([u * L * (0.84 + i * 0.055), 0.02 + i * 0.105 + u * u * (0.1 + i * 0.03) + roll * u, z * full * (0.24 + i * 0.065)]);
    }
    g.strip(q, 0.13, [0, 1, z * 0.35], { c: mul(mixc(C.brass, i === 3 ? C.gold : C.slate, 0.25), k * (0.7 + i * 0.14)), mat: MAT.wood });
  }
  g.strip([[-L * 0.85, 0.16, 0], [L * 0.85, 0.16, 0]], 0.6, [0, 0, 1], { c: mul(C.brass, 0.16), mat: MAT.wood });
  for (const x of [-0.6, 0.25]) g.box([x, 0.34, 0], [0.1, 0.02, 0.36], { c: mul(C.brass, k), mat: MAT.wood }, [1, roll, 0], Y);
  g.tube([[0.05, 0.1, 0], [0.05 - roll * 2, 1.75, 0]], [0.035, 0.022], { c: mul(C.brass, k), mat: MAT.wood, seg: 6 });
  g.tube([[-0.5, 1.5, 0.03], [0, 1.54, 0.05], [0.62, 1.62, 0.03]], [0.045, 0.075, 0.03], { c: mul(C.bone, k), mat: MAT.cloth, seg: 7 });
  g.tube([[0.95, 0.36, 0.1], [0.2, 0.4, 0.35], [-1.2, 0.52, 0.42]], [0.02, 0.018, 0.022], { c: mul(C.brass, k * 1.2), mat: MAT.wood, seg: 5 });
}
/** The Drowned Choir standing up out of the sea: a roof the length of a town, three towers, and a window still lit. */
function choir(m: Mesh, letter: Parameters<Live>[0]['letter'], disc: Parameters<Live>[0]['disc'], t: number): void {
  const k = min(1, grove.rise);
  const Z = -33;
  // It is as far off as a thing can be: it hardly moves as they walk.
  const X = CAM.x * 0.9 + 0.9;
  const Y = -8.2 * (1 - k) - 0.2;
  const g = new Fig(m, NONE, [X, Y, Z], 1, 1, 0, 0.2);
  const stone = mul(mixc(C.plum, C.lilac, 0.25), 0.62);
  const dark = mul(stone, 0.62);
  g.box([0, 1.3, 0], [9.2, 1.4, 1], { c: stone, mat: MAT.stone });
  g.strip([[0, 2.6, 1.25], [0, 3.8, 0]], [18.8, 17.6], [1, 0, 0], { c: mul(C.slate, 0.75), mat: MAT.wood });
  for (let i = -8; i <= 8; i++) {
    if (abs(i) < 2 || abs(abs(i) - 6) < 1) continue;
    g.box([i * 1.08, 1.25, 1.1], [0.13, 1.4, 0.35], { c: mul(stone, 1.2), mat: MAT.stone });
    g.strip([[i * 1.08 + 0.54, 0.7, 1.03], [i * 1.08 + 0.54, 1.7, 1.03], [i * 1.08 + 0.54, 2.05, 1.03]], [0.34, 0.34, 0.02], [1, 0, 0], { c: mul(C.lilac, 0.9), mat: MAT.glass, glow: 0.4 + 0.25 * sin(t * 0.9 + i) });
  }
  for (const [x, w, h] of [[-6.4, 0.85, 4.4], [0, 1.35, 5.6], [6.4, 0.85, 4.8]]) {
    g.box([x, h / 2, 0.5], [w, h / 2, w], { c: mul(stone, 1.08), mat: MAT.stone });
    for (const q of [-1, 1]) {
      g.box([x + q * w, h * 0.48, 0.5 + w], [0.16, h * 0.5, 0.2], { c: mul(stone, 1.25), mat: MAT.stone });
      g.tube([[x + q * w, h * 0.98, 0.5 + w], [x + q * w, h + 0.75, 0.5 + w]], [0.2, 0.02], { c: dark, mat: MAT.stone, seg: 4 });
    }
    g.tube([[x, h, 0.5], [x, h + 0.2, 0.5], [x, h + w * 1.9, 0.5]], [w * 1.25, w * 1.05, 0.03], { c: dark, mat: MAT.stone, seg: 4 });
    for (const q of [-0.35, 0.35]) g.box([x + q * w, h * 0.82, 0.52 + w], [w * 0.14, h * 0.09, 0.02], { c: [0.02, 0.02, 0.04], mat: MAT.glass });
  }
  // The rose window: the only light out there, and it breathes.
  const beat = 0.5 + 0.5 * sin(t * 1.3);
  const c: P3 = [0, 3.0, 1.95];
  g.ball(c, [0.86, 0.86, 0.06], { c: mul(C.lilac, 1.1), mat: MAT.glass, glow: 0.7 + 0.3 * beat, seg: 12, rim: 0 });
  g.ball([0, 3.0, 2.0], [0.28, 0.28, 0.06], { c: C.paper, mat: MAT.glass, glow: 1.0 + 0.5 * beat, seg: 9, rim: 0 });
  for (let i = 0; i < 8; i++) {
    const e = (i / 8) * TAU;
    g.rod([[cos(e) * 0.28, 3 + sin(e) * 0.28, 2.06], [cos(e) * 0.88, 3 + sin(e) * 0.88, 2.04]], 0.045, { c: dark, mat: MAT.stone, seg: 4 });
  }
  const ring: P3[] = [];
  for (let i = 0; i <= 18; i++) ring.push([cos((i / 18) * TAU) * 0.9, 3 + sin((i / 18) * TAU) * 0.9, 2.02]);
  g.rod(ring, 0.09, { c: mul(stone, 1.3), mat: MAT.stone, seg: 5 });
  const [wx, wy] = toPage([X, Y + 3, Z + 2]);
  if (Y + 3 > 0) disc(wx, wy, 150 + beat * 30, mul(C.lilac, 0.2 + 0.1 * beat));
  // The sea running off its roofs, and white where it stands.
  for (let i = 0; i < 70; i++) {
    const d = (rnd(i, 311) - 0.5) * 19;
    const top = abs(d) < 1.3 ? 6 : abs(abs(d) - 6.4) < 0.9 ? 4.6 : 3;
    const f = frac(t * (k < 1 ? 0.7 : 0.3) + rnd(i, 313));
    const y = Y + top * (1 - f);
    if (y > 0 && (k < 1 || i % 3 === 0)) {
      const [px, py] = toPage([X + d, y, Z + 2.2]);
      letter(px, py, 8, "'", mul(C.frost, 0.75 * (1 - f * 0.5)), 0, 0);
    }
    const [bx, by] = toPage([X + d, 0.05, Z + 2.6]);
    letter(bx + sin(t * 3 + i) * 3, by - abs(sin(t * 4 + i * 1.7)) * (k < 1 ? 7 : 3), 8, i % 2 ? '~' : 'o', mul(C.frost, 0.35 + 0.4 * max(0, sin(t * 5 + i * 1.7))), 0, 0);
  }
}

// ---------------------------------------------------------------- the Brine-House cellar

/** The tanks: how far along the street each begins, and how wide it is, in cells. The last is Grandfather Salt's. */
export const TANKS: Array<[number, number]> = [[80, 16], [114, 16], [148, 16], [182, 16], [216, 16], [254, 20]];
/** How far back an elder stands to stand in one. */
const TANK_Z = -2.05;
const BOXES = [98, 132, 166, 200, 234];

function cellars(s: Site, cells: number): Live {
  const { r } = s;
  const BACK = -2.95;
  const x0 = at(0) - 1.6;
  const x1 = at(cells) + 1.0;
  const mid = (x0 + x1) / 2;
  const stone = mul(mixc(C.slate, C.dust, 0.45), 1.15);
  // The wall, and the vault coming over from it. Blocks stand out of it where the salt has pushed them.
  const g = s.fig(0, 0);
  g.strip([[mid, -0.1, BACK], [mid, 2.7, BACK], [mid, 3.5, BACK + 0.16], [mid, 4.2, BACK + 0.65], [mid, 4.7, BACK + 1.5], [mid, 4.95, BACK + 2.9], [mid, 5.0, 1.5]], x1 - x0, [1, 0, 0], { c: (_u, v) => mul(stone, 0.62 - v * 0.2), mat: MAT.stone, rim: 0 });
  for (let i = 0; i < 230; i++) {
    const row = floor(r() * 11);
    const w = 0.2 + r() * 0.16;
    g.box([x0 + r() * (x1 - x0), 0.14 + row * 0.27, BACK], [w, 0.123, 0.03 + r() * 0.035], { c: mul(mixc(stone, C.lilac, r() * 0.12), 0.5 + r() * 0.55), mat: MAT.stone, rim: 0.4 });
  }
  for (const x of [x0, x1]) g.box([x + (x < 0 ? -0.2 : 0.2), 2.5, -1], [0.25, 2.7, 2.2], { c: mul(stone, 0.45), mat: MAT.stone });
  // Pillars between the tanks, and the ribs that spring from them: along the wall, and out over your head.
  const piers = [3, 23, 71, 105, 139, 173, 207, 245, 285].map(at);
  const rib: Skin = { c: (_u, v) => mul(stone, 0.95 + 0.25 * sin(v * 90)), mat: MAT.stone, seg: 7 };
  piers.forEach((x, i) => {
    const p = s.fig(x, BACK + 0.2);
    p.box([0, 0.14, 0], [0.25, 0.16, 0.25], { c: mul(stone, 1.15), mat: MAT.stone });
    for (let k = 0; k < 6; k++) p.box([0, 0.5 + k * 0.4, 0], [0.175, 0.193, 0.18], { c: mul(stone, 0.85 + r() * 0.4), mat: MAT.stone });
    p.box([0, 2.78, 0], [0.24, 0.09, 0.24], { c: mul(stone, 1.3), mat: MAT.stone });
    p.tube([[0, 2.85, 0.05], [0, 3.5, 0.16], [0, 4.15, 0.6], [0, 4.62, 1.5], [0, 4.86, 2.9], [0, 4.9, 4.2]], [[0.13, 0.13]], rib);
    // The salt has come down each one where it weeps.
    for (let k = 0; k < 4; k++) p.ball([(r() - 0.5) * 0.36, r() * 0.2 + 0.02 * k, 0.2], [0.07 + r() * 0.08, 0.06 + r() * 0.1, 0.08], { c: salt(0.46 + r() * 0.2), mat: MAT.earth, seg: 5 });
    const n = piers[i + 1];
    if (n === undefined) return;
    const W = (n - x) / 2;
    const arc: P3[] = [];
    for (let k = 0; k <= 10; k++) arc.push([x + W - cos((k / 10) * PI) * W, 2.82 + sin((k / 10) * PI) * min(1.2, W * 0.95), BACK + 0.12 + sin((k / 10) * PI) * 0.12]);
    s.fig(0, 0).tube(arc, [0.1], rib);
    for (let k = 0; k < 4; k++) {
      // Salt hanging from the arch, and dripping.
      const e = (0.15 + 0.7 * r()) * PI;
      const l = 0.12 + r() * 0.3;
      const y = 2.76 + sin(e) * min(1.2, W * 0.95);
      s.fig(x + W - cos(e) * W, BACK + 0.24).tube([[0, y, 0], [0, y - l * 0.5, 0], [0, y - l, 0]], [0.05, 0.028, 0.004], { c: salt(0.55), mat: MAT.earth, seg: 5 });
    }
  });
  // Salt come white down the stone in runs, and stood in a crust along the foot of it.
  for (let i = 0; i < 34; i++) {
    const x = x0 + r() * (x1 - x0);
    const y = 1.9 + r() * 0.9;
    const l = 0.9 + r() * 1.5;
    const w = 0.05 + r() * 0.09;
    for (let k = 0; k < 3; k++) {
      const q = x + (k - 1) * w * 0.8;
      s.fig(q, BACK + 0.085 - 0.01 * k).strip([[0, y, 0], [0.01, y - l * 0.3, 0], [-0.01, y - l * 0.7, 0.01], [0, y - l * (0.8 + 0.4 * r()), 0]], [w * 0.4, w * 1.2, w * 0.6, 0.008], [1, 0, 0], { c: salt(0.5 + r() * 0.2), mat: MAT.earth, rim: 0 });
    }
  }
  s.fig(0, BACK + 0.12).tube([x0, x0 + 4, mid - 3, mid + 2, x1 - 4, x1].map((x, k) => [x, 0.02, 0.03 * sin(k * 3)] as P3), [[0.12, 0.14]], { c: (u, v) => salt(0.42 + 0.12 * sin(v * 140) * sin(u * 9)), mat: MAT.earth, seg: 6 });
  // The steps up, and what light there is coming down them.
  for (let i = 0; i < 7; i++) s.fig(at(15) - i * 0.27, -2.1).box([0, 0.11 + i * 0.13, 0], [0.16, 0.11 + i * 0.13, 0.62], { c: mul(mixc(C.dust, C.bone, 0.2), 0.42 + r() * 0.12), mat: MAT.stone });
  s.lamp([at(6), 2.6, -1.5], 2.6, [0.55, 0.42, 0.5]);
  // The shelf by the steps: three boards of salt-cakes, a name pressed into each.
  const sx = at(42.5);
  const S = s.fig(sx, BACK + 0.36);
  const board = mul(C.brass, 0.5);
  for (const q of [-1, 0, 1]) S.box([q * 0.88, 1.12, -0.06], [0.04, 1.14, 0.17], { c: mul(board, 0.85), mat: MAT.wood });
  [1.98, 1.32, 0.66].forEach((y, row) => {
    S.box([0, y, 0], [0.96, 0.03, 0.23], { c: mul(board, 1.2), mat: MAT.wood });
    for (let k = 0; k < 6; k++) {
      const bryns = row === 0 && k === 2;
      if (bryns && !grove.cake) continue;
      const x = -0.74 + k * 0.296;
      cake(S, x, y + 0.03, bryns ? 1.0 : 0.68 + r() * 0.12, r() * 9);
    }
    if (row === 1 && !grove.cake) cake(S, -0.74 + 2 * 0.296, y + 0.03, 0.9, 4, 0.06);
  });
  S.box([0, 2.28, -0.04], [1.0, 0.03, 0.2], { c: board, mat: MAT.wood });
  if (grove.cake) s.lamp([sx - 0.15, 2.15, BACK + 1.0], 1.2, [0.6, 0.55, 0.5]);

  // The tanks: brass, on a stone kerb. The back of each is brine with a light in it; the front is only where glass catches the light.
  const brass: Skin = { c: (u, v) => mul(mixc(C.brass, C.gold, 0.25 + 0.2 * sin(u * 30 + v * 9)), 0.72), mat: MAT.metal };
  TANKS.forEach(([c, wide], i) => {
    const big = wide > 16;
    const x = at(c + wide / 2);
    const w = big ? 0.8 : 0.62;
    const h = big ? 3.12 : 2.66;
    const T = s.fig(x, TANK_Z);
    const gone = big && grove.amosGone;
    const water = gone ? C.frost : C.teal;
    const lip = 0.24;
    T.box([0, lip / 2 - 0.02, 0], [w + 0.13, lip / 2 + 0.02, 0.55], { c: mul(stone, 1.05), mat: MAT.stone });
    // Deep in, the light in the brine: brightest low down, darker to the sides.
    T.strip([[0, lip, -0.5], [0, h * 0.4, -0.5], [0, h * 0.75, -0.5], [0, h - 0.16, -0.5]], w * 2, [1, 0, 0], { c: (_u, v) => mul(water, 0.8 - 0.42 * v), mat: MAT.water, glow: 0.95, rim: 0 });
    for (const q of [-1, 1]) T.strip([[q * (w - 0.02), lip, -0.05], [q * (w - 0.02), h - 0.16, -0.05]], 0.9, [0, 0, 1], { c: mul(water, 0.34), mat: MAT.water, glow: 0.7, rim: 0 });
    for (const q of [-1, 1]) for (const z of [-0.5, 0.46]) {
      T.tube([[q * w, 0.1, z], [q * w, h, z]], [0.05, 0.05], { ...brass, seg: 8 });
      T.ball([q * w, h + 0.05, z], 0.075, { ...brass, seg: 5 });
    }
    for (const y of [lip + 0.03, h * 0.5, h - 0.05]) {
      if (y !== h * 0.5) T.box([0, y, 0.46], [w + 0.06, y > 1 ? 0.075 : 0.055, 0.035], brass);
      for (const q of [-1, 1]) T.box([q * w, y, -0.02], [0.03, 0.045, 0.48], brass);
      for (let k = -3; k <= 3; k++) if (y !== h * 0.5) T.box([(k / 3) * (w - 0.06), y, 0.5], [0.016, 0.016, 0.012], { c: C.gold, mat: MAT.metal });
    }
    T.box([0, h + 0.02, 0], [w + 0.05, 0.03, 0.5], { c: mul(C.brass, 0.4), mat: MAT.metal });
    // The brim of the brine.
    T.strip([[0, h - 0.2, -0.48], [0, h - 0.2, 0.43]], w * 1.94, [1, 0, 0], { c: mul(C.frost, 0.5), mat: MAT.water, glow: 0.35 });
    T.rod([[-w, h - 0.2, 0.44], [w, h - 0.2, 0.44]], 0.012, { c: C.frost, mat: MAT.water, glow: 0.6 });
    if (!gone) {
      // What an elder sits in: a bank of it, up to the lap.
      T.tube([[0, lip + 0.62, -0.06], [0, lip + 0.52, 0], [0, lip + 0.26, 0.02], [0, lip - 0.02, 0.04]], [[0.2, 0.16], [0.36, 0.28], [w - 0.16, 0.38], [w - 0.05, 0.42]], { c: (u, v) => mixc(salt(0.62 + 0.1 * sin(u * 30)), mul(C.teal, 0.5), 0.25 + 0.2 * v), mat: MAT.earth, seg: 13, fold: 0.05, folds: 5 });
      for (let k = 0; k < 7; k++) T.ball([(r() < 0.5 ? -1 : 1) * (w - 0.08), lip + r() * 1.5, 0.3 * (r() - 0.6)], [0.05 + r() * 0.05, 0.05 + r() * 0.12, 0.07], { c: salt(0.5), mat: MAT.earth, seg: 5 });
    }
    // A plate with who it is.
    T.box([0, lip * 0.45, 0.565], [big ? 0.3 : 0.2, 0.065, 0.012], { c: C.brass, mat: MAT.metal });
    T.strip([[-(big ? 0.24 : 0.15), lip * 0.45, 0.58], [big ? 0.24 : 0.15, lip * 0.45, 0.58]], 0.08, [0, 1, 0], { c: mul(C.ink, 0.8), mat: MAT.script });
    // Where the front of it catches the light: a thread down the glass, inside the post.
    for (const [q, l] of [[-0.9, 0.7], [0.9, 0.34]]) T.strip([[q * w, h * 0.9, 0.45], [q * w, h * (0.9 - l * 0.5), 0.46], [q * w, h * (0.9 - l), 0.45]], [0.004, 0.018, 0.003], [1, 0, 0], { c: C.frost, mat: MAT.wax, glow: 0.5, rim: 0 });
    // A pipe up into the vault, with its wheel.
    if (i % 2 === 0) {
      T.rod([[w * 0.5, h, -0.2], [w * 0.5, h + 0.5, -0.2], [w * 0.62, h + 0.72, -0.45], [w * 0.62, 5, -0.6]], 0.045, { c: mul(C.brass, 0.5), mat: MAT.metal });
      T.box([w * 0.5, h + 0.3, -0.12], [0.1, 0.02, 0.03], brass);
    }
    s.lamp([x, 1.55, TANK_Z + 0.62], 2.5, gone ? [0.75, 0.95, 1.1] : [0.4, 0.95, 0.9]);
  });
  if (grove.boxes) BOXES.forEach((c) => saltBox(s, c));
  return ({ m, lights, t, letter, disc }) => {
    TANKS.forEach(([c, wide], i) => {
      const x = at(c + wide / 2);
      if (!seen(x, -2)) return;
      const big = wide > 16;
      const w = big ? 0.8 : 0.62;
      const h = big ? 3.12 : 2.66;
      const T = new Fig(m, NONE, [x, 0, TANK_Z], 1, 1, 0, 0.05);
      // Slow bubbles.
      if (!(big && grove.amosGone)) for (let k = 0; k < 4; k++) {
        const v = frac(t * 0.13 + k * 0.29 + i * 0.37);
        T.ball([-w * 0.68 + 0.09 * k + 0.03 * sin(t * 2 + k), 0.4 + v * (h - 0.7), 0.24], 0.016 + 0.012 * v, { c: C.paper, mat: MAT.glass, glow: 0.4, seg: 5 });
      }
      if (!big || grove.pour <= 0 || grove.pour > 2.4) return;
      // Fresh water going in over him: a clear light coming up the tank from the foot, and the salt coming off him and rising.
      const up = min(1, grove.pour);
      T.strip([[0, 0.24, -0.47], [0, 0.24 + (h - 0.44) * up, -0.47]], w * 1.96, [1, 0, 0], { c: mul(C.frost, 0.5), mat: MAT.water, glow: 0.6, rim: 0 });
      T.tube([[w * 0.5, h, -0.2], [w * 0.5, 0.5, -0.1]], [0.035, 0.06], { c: C.frost, mat: MAT.water, glow: 0.5, seg: 6 });
      const n = 34 * up * (grove.pour > 1.6 ? max(0, 2.2 - grove.pour) / 0.6 : 1);
      for (let k = 0; k < n; k++) {
        const v = frac(t * (0.16 + 0.12 * rnd(k, 92)) + rnd(k, 93));
        T.ball([(rnd(k, 91) - 0.5) * w * 1.6 + 0.05 * sin(t * 3 + k), 0.5 + v * (h - 0.75), 0.05 + 0.3 * rnd(k, 94)], 0.018 + 0.016 * rnd(k, 95), { c: C.paper, mat: MAT.earth, glow: 0.35, seg: 4 });
      }
      lights.push({ p: [x, 0.5 + up * 1.6, TANK_Z + 0.5], r: 2.6, c: mul(C.frost, 1.1 * up) });
    });
    if (grove.boxes) BOXES.forEach((c, i) => child(m, lights, c, i, t));
    if (grove.flare > 0.36) {
      // The lantern gone up like a struck match: rays as the word is said, thinning to what it keeps.
      const x = personAt(grove.flareX, -0.1, CAM.x / (6 * metre(0)));
      const k = grove.flare;
      const [px, py] = toPage([x, 0.95, 0.1]);
      disc(px, py, 130 + 330 * k, mul(C.gold, 0.3 * k));
      disc(px, py, 60 + 90 * k, mul(C.paper, 0.4 * k));
      for (let a = 0; a < 22; a++) {
        const e = (a / 22) * TAU + sin(t * 2 + a) * 0.05;
        const L = (40 + 210 * k) * (0.7 + 0.3 * rnd(a, floor(t * 7)));
        for (let q = 26; q < L; q += 13) letter(px + cos(e) * q, py + sin(e) * q * 0.85, 11 - (q / L) * 5, q < L * 0.4 ? '*' : q < L * 0.75 ? '+' : '.', mul(q < L * 0.5 ? C.paper : C.gold, 1.3 * k * (1 - q / L)), e, 0);
      }
      lights.unshift({ p: [x, 1.0, 0.5], r: 4 + 5 * k, c: mul([1.7, 1.1, 0.55], k * 1.2) });
    }
  };
}
/** A cake of salt with a name pressed in it. */
function cake(g: Fig, x: number, y: number, k: number, seed: number, sweat = 0): void {
  g.tube([[x, y, 0.02], [x, y + 0.03, 0.02], [x, y + 0.22, 0.02], [x, y + 0.25, 0.02]], [[0.09, 0.075], [0.105, 0.09], [0.1, 0.085], [0.075, 0.06]], { c: salt(k), mat: MAT.earth, seg: 9 });
  g.strip([[x - 0.066, y + 0.14, 0.112], [x + 0.066, y + 0.145 + 0.004 * sin(seed), 0.112]], 0.085, [0, 1, 0], { c: mul(C.slate, 0.55), mat: MAT.script, g: 0.8 });
  if (sweat) for (let i = 0; i < 5; i++) g.ball([x - 0.07 + i * 0.035, y + 0.05 + 0.03 * (i % 3), 0.105], [0.008, 0.016, 0.008], { c: C.frost, mat: MAT.glass, glow: 0.6, seg: 4 });
}
const BOX_Z = 0.42;
const boxAt = (c: number): number => at(c + 6.5);
/** A salt-box for a cradle, on rockers, its hood to the left. */
function saltBox(s: Site, c: number): void {
  const g = s.fig(boxAt(c), BOX_Z, 0.12, 1.18);
  const wood = (k: number): Skin => ({ c: mul(mixc(C.brass, C.bone, 0.45), k), mat: MAT.wood });
  for (const x of [-0.34, 0.34]) {
    const p: P3[] = [];
    for (let i = 0; i <= 6; i++) p.push([x, 0.02 + ((i / 3 - 1) ** 2) * 0.07, (i / 3 - 1) * 0.27]);
    g.tube(p, [[0.022, 0.03]], { ...wood(0.4), seg: 5 });
  }
  g.box([0, 0.075, 0], [0.45, 0.018, 0.17], wood(0.35));
  // (The near side is cut low, for getting a child out of.)
  g.box([0, 0.15, 0.2], [0.47, 0.075, 0.014], wood(0.56), [1, 0, 0], [0, 1, 0.18]);
  g.box([0, 0.21, -0.2], [0.47, 0.135, 0.014], wood(0.4), [1, 0, 0], [0, 1, -0.18]);
  for (const q of [-1, 1]) g.box([q * 0.47, 0.2, 0], [0.014, q < 0 ? 0.22 : 0.13, 0.2], wood(0.46));
  // Its salt still white in the joints, and the hood.
  for (const y of [0.1, 0.222]) g.rod([[-0.46, y, 0.222], [0.46, y, 0.222]], 0.007, { c: salt(0.75), mat: MAT.earth, seg: 4 });
  const arc: P3[] = [];
  for (let i = 0; i <= 8; i++) arc.push([-0.4, 0.27 + sin((i / 8) * PI) * 0.27, -cos((i / 8) * PI) * 0.21]);
  g.strip(arc, 0.17, [1, 0, 0], wood(0.6));
}
/** Who is in it: a child as clear as water, asleep, and the blanket, which has a colour for as long as a name holds. */
function child(m: Mesh, lights: PointLight[], c: number, i: number, t: number): void {
  const x = boxAt(c);
  if (!seen(x, BOX_Z)) return;
  const lit = grove.word === i;
  const near = !lit && grove.faint && i === 4;
  const g = new Fig(m, NONE, [x, 0.05, BOX_Z], 1.18, 1, 0.12, 0.036);
  const b = sin(t * 1.9 + i) * 0.008;
  const wool = lit ? C.rose : near ? mixc(C.sage, C.rose, 0.35) : mixc(C.sage, C.slate, 0.45);
  g.tube([[-0.06, 0.24, 0.02], [0.02, 0.27 + b, 0.02], [0.17, 0.28 + b, 0.02], [0.33, 0.23, 0.02], [0.42, 0.16, 0.02]], [[0.05, 0.14], [0.085, 0.175], [0.09, 0.18], [0.07, 0.17], [0.03, 0.12]], { c: (_u, v) => mul(wool, frac(v * 9) < 0.3 ? 1.15 : 0.8), mat: MAT.cloth, glow: lit ? 0.35 : 0.04, seg: 11 });
  g.tube([[-0.08, 0.24, 0.17], [-0.07, 0.345 + b, 0.03], [-0.08, 0.26, -0.15]], [0.026], { c: mul(C.bone, 0.75), mat: MAT.cloth, seg: 6 });
  g.ball([-0.22, 0.215, 0], [0.15, 0.06, 0.16], { c: mul(C.bone, 0.6), mat: MAT.cloth, seg: 9 });
  // You can see the pillow through her: only where the light finds an edge.
  const head: Skin = lit ? { c: mixc(C.bone, C.rose, 0.2), mat: MAT.skin, glow: 0.22, seg: 11 } : { c: mul(C.frost, near ? 1 : 0.9), mat: MAT.glass, glow: 0.18, seg: 11 };
  const q = lit ? g : new Fig(m, NONE, [x, 0.05, BOX_Z], 1.18, 1, 0.12, 0.024, near ? 0.8 : 0.6);
  q.ball([-0.19, 0.325 + b, 0.05], [0.096, 0.088, 0.09], head);
  // One fist up by her ear.
  q.ball([-0.1, 0.335 + b, 0.135], 0.034, { ...head, seg: 7 });
  g.rod([[-0.19, 0.335 + b, 0.139], [-0.172, 0.328 + b, 0.142], [-0.15, 0.335 + b, 0.134]], 0.004, { c: lit ? mul(C.brass, 0.5) : C.paper, mat: MAT.hair, glow: lit ? 0 : 0.5, rim: 0 });
  if (lit) lights.unshift({ p: [x, 0.75, BOX_Z + 0.4], r: 2.0, c: mul([1.7, 1.0, 0.85], 0.9 + 0.1 * sin(t * 4)) });
  else if (lights.length < 9) lights.push({ p: [x - 0.2, 0.6, BOX_Z + 0.35], r: 0.85, c: mul(C.frost, 0.5) });
}

// ---------------------------------------------------------------- building one

const SALT_GROUND = { kind: GROUND.water, a: [0.16, 0.22, 0.31] as RGB, b: [0.22, 0.31, 0.4] as RGB, wet: 1 };
const kept = new Shelf<Land>();
/** Which of its stages the grove is built at: the Unmaking takes it a few trees at a time. */
const stageOf = (): number => (grove.gone > 0.95 ? 9 : grove.gone > 0 ? 1 + floor(grove.gone * 7.5) : 0);
export function groveOf(street: string, light: string, cells: number, props: () => Mesh): Land {
  const key = `glass:${street}:${light}:${+grove.wet}:` + (street === 'pans' ? +grove.out : street === 'cellars' ? `${+grove.cake}${+grove.amosGone}${+grove.boxes}` : street === 'orchard' ? `${+grove.quiet}${+grove.weep}` : `${stageOf()}${+grove.weep}`);
  const had = kept.get(key);
  if (had) return had;
  const s = new Site(props(), [...street].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 91), light === 'night');
  const live = street === 'pans' ? pans(s, cells, light) : street === 'cellars' ? cellars(s, cells) : street === 'orchard' ? orchard(s, cells, light) : motherpane(s, cells);
  return kept.put({ key, mesh: s.mesh, grass: new Float32Array(s.grass), lamps: s.lamps, live, z: street === 'cellars' ? -6 : -40, wrap: 24, ground: street === 'pans' || grove.wet ? SALT_GROUND : undefined });
}
/** Where the small things that stand along the way may not: on a tank, in a doorway, under a tree. */
export function groveClear(street: string, x: number): boolean {
  if (street === 'cellars') return ![...TANKS.map(([c, w]) => [c + w / 2, 1.05]), [42, 1.25], [10, 1.4]].some(([c, w]) => abs(x - at(c)) < w);
  if (street === 'pans') return !grove.wet && x > at(26) && ![[DOORS, 1.5], [40, 1], [92, 1], [172, 1], [262, 1], [52, 0.6], [104, 0.6], [214, 0.6]].some(([c, w]) => abs(x - at(c)) < w);
  if (street === 'orchard') return !grove.wet && ![[30, 0.6], [104, 0.6], [170, 0.6], [270, 0.6], [200, 0.9], [313, 1]].some(([c, w]) => abs(x - at(c)) < w);
  return !grove.wet && ![[56, 0.6], [122, 0.6], [PANE, 2.4]].some(([c, w]) => abs(x - at(c)) < w);
}
