// Vell's own streets, built: the houses of Lampwrights' Row and the Oil Market with their doors, windows, roofs and
// lamps, and the Ferry Steps with the river, the barges and the Court's front. The walk says what stands where (it is
// the same list the page is printed from); this stands it up, once a street and an hour, in front of the painted city.

import { C, Fig, mixc, mul } from './body';
import { CAM, LitGL, MAT, Mesh, P3, PointLight, RGB, metre, toPage } from './gl';
import { toScript } from '../render';

interface Front {
  x: number;
  w: number;
  h: number;
  ink: number;
  door?: number;
  sign?: string;
}
interface Post {
  x: number;
  y: number;
  gutter?: boolean;
}

/** What the walk tells the lit street, every frame it draws one of these. */
export const fronts = {
  /** This frame's street is built, and nothing of it is painted but the sky and the far city. */
  on: false,
  houses: [] as Front[],
  lamps: [] as Post[],
  width: 0,
  /** Everything past this cell has gone dark (the run). */
  dark: Infinity,
  /** The lamp whose wick wants trimming is down to its blue, this moment. */
  low: false,
  /** Nobody is up and no lamp is lit: the Row on the night after the Reading. */
  out: false,
  /** Pell's boat at the kerb: which cell it is at, and whether he is in it. Under 0, it isn't here. */
  boat: -99,
  pell: false,
  /** The barge with the drowned on it is burning. */
  pyre: false,
  /** How many letters of each house's sign have been read. */
  read: [] as number[],
};

/** Where a cell of the street is on the ground: the same place somebody standing at it stands. */
const at = (cell: number): number => (cell * 6 - 480) * metre(0);
/** The face of the houses, and the water's edge. */
const Z = -2.5;
const EDGE = -2.75;
/** How far back the painted city goes when a street is built. */
export const farSheet = (street: string): number => (street === 'steps' ? -20 : -9);
export const isBuilt = (street: string): boolean => street === 'row' || street === 'market' || street === 'steps';

const dice = (seed: number): (() => number) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
};

const IRON = mul(C.slate, 0.5);
const OAK = mul(mixc(C.brass, C.slate, 0.45), 0.42);
const STONE = mul(mixc(C.dust, C.slate, 0.45), 0.72);
const WALLS: RGB[] = [mul(mixc(C.slate, C.dust, 0.4), 0.72), mul(mixc(C.rose, C.slate, 0.72), 0.62), mul(mixc(C.dust, C.brass, 0.3), 0.6), mul(mixc(C.slate, C.plum, 0.45), 0.72)];
const PAINT: RGB[] = [mul(C.teal, 0.42), mul(C.plum, 0.6), mul(C.rose, 0.32), mul(mixc(C.brass, C.slate, 0.4), 0.4), mul(C.sage, 0.3)];
const TILES: RGB[] = [mul(C.slate, 0.62), mul(mixc(C.plum, C.slate, 0.5), 0.6), mul(mixc(C.rose, C.slate, 0.7), 0.52)];
const GLOW: RGB = [1.0, 0.56, 0.2];

/** Which way a house's roof runs, how high its eaves are, and what it is made of: the same every time it is asked. */
function shape(h: Front): { X: number; W: number; H: number; rise: number; gable: boolean; wall: RGB; roof: RGB; paint: RGB; r: () => number } {
  const r = dice(h.x + 311);
  r();
  const W = h.w * 6 * metre(0) + 0.16;
  const H = 2.62 + (h.h - 24) * 0.135;
  const gable = h.h < 28 || h.w > 40;
  return { X: at(h.x + h.w / 2), W, H, rise: gable ? Math.min(0.95, W * 0.36) : 0.72, gable, wall: WALLS[Math.floor(r() * WALLS.length)], roof: TILES[Math.floor(r() * TILES.length)], paint: PAINT[Math.floor(r() * PAINT.length)], r };
}

/** A flat face in the open: corners in order, looking the way it is told. */
function face(m: Mesh, p: P3[], n: P3, c: RGB, mat: number, gs: number): void {
  const ix = p.map((q) => m.vert(q, n, n[0] ? q[2] : q[0], -q[1], c, 0, mat, gs, 1, 0.2));
  for (let k = 2; k < ix.length; k++) m.tri(ix[0], ix[k - 1], ix[k]);
}

/** A window with its frame, its bars and its sill; shutters if there is room for them. */
function pane(g: Fig, x: number, y: number, w: number, h: number, lit: boolean, trim: RGB, shut: RGB | null, r: () => number): void {
  g.box([x, y, 0.004], [w, h, 0.012], lit ? { c: mul(GLOW, 0.62), mat: MAT.paper, glow: 0.95, g: 0.8 } : { c: mul(C.frost, 0.1), mat: MAT.glass });
  // Somebody's curtain, or the shadow of what is on the sill.
  if (lit && r() > 0.45) g.box([x + (r() > 0.5 ? 1 : -1) * w * 0.72, y, 0.022], [w * 0.28, h, 0.004], { c: mul(C.rose, 0.5), mat: MAT.cloth, glow: 0.25 });
  for (const s of [-1, 1]) {
    g.box([x + s * (w + 0.02), y, 0.03], [0.026, h + 0.04, 0.03], { c: trim, mat: MAT.wood });
    g.box([x, y + s * (h + 0.02), 0.03], [w + 0.045, 0.026, 0.03], { c: trim, mat: MAT.wood });
  }
  g.box([x, y, 0.026], [0.011, h, 0.012], { c: trim, mat: MAT.wood });
  g.box([x, y + h * 0.2, 0.026], [w, 0.011, 0.012], { c: trim, mat: MAT.wood });
  g.box([x, y - h - 0.06, 0.055], [w + 0.08, 0.028, 0.06], { c: STONE, mat: MAT.stone });
  if (shut) for (const s of [-1, 1]) {
    const q = 0.2 + r() * 0.45;
    g.box([x + s * (w + 0.045 + 0.1 * Math.cos(q)), y, 0.05 + 0.1 * Math.sin(q)], [0.1, h + 0.02, 0.012], { c: mul(shut, 0.8 + r() * 0.4), mat: MAT.wood }, [Math.cos(q), 0, s * Math.sin(q)]);
  }
}

function house(mesh: Mesh, h: Front, light: string): void {
  const { X, W, H, rise, gable, wall: w0, roof: r0, paint: p0, r } = shape(h);
  // By day a wall is a wall; the dark hours are lit for themselves.
  const tone = { day: 2.7, dawn: 1.9, night: 1.15 }[light] ?? 1;
  const [wall, roof, paint] = [mul(w0, tone), mul(r0, tone), mul(p0, tone)];
  const g = new Fig(mesh, [], [X, 0, Z], 1, 1, 0, 0.07);
  const w = W / 2;
  const D = 1.5;
  const some = fronts.out ? 0 : ({ dusk: 0.8, night: 0.34, dawn: 0.18, day: 0 }[light] ?? 0.3);
  const trim = mul(mixc(C.brass, C.dust, 0.65), 0.46);
  g.box([0, H / 2, -D / 2], [w, H / 2, D / 2], { c: wall, mat: MAT.stone });
  // Bigger stones at the foot and up the corners, and a string course where the upper floor starts.
  g.box([0, 0.14, 0.02], [w + 0.015, 0.16, 0.035], { c: mul(STONE, 0.8), mat: MAT.stone });
  for (const s of [-1, 1]) for (let y = 0.42, k = 0; y < H - 0.1; y += 0.24, k++) g.box([s * (w - (k % 2 ? 0.055 : 0.085)), y, 0.01], [k % 2 ? 0.06 : 0.09, 0.1, 0.018], { c: mul(STONE, 0.85 + r() * 0.3), mat: MAT.stone });
  if (H > 3) g.box([0, 2.06, 0.02], [w, 0.035, 0.035], { c: STONE, mat: MAT.stone });

  // ---- the roof
  const tile = (k: number): RGB => mul(roof, 0.8 + 0.35 * ((k * 7) % 5) / 5);
  if (gable) {
    face(mesh, [[X - w, H, Z], [X + w, H, Z], [X, H + rise, Z]], [0, 0, 1], wall, MAT.stone, 0.07);
    const L = Math.hypot(w + 0.12, rise * (1 + 0.12 / w));
    const c = (w + 0.12) / L;
    const sn = Math.sqrt(1 - c * c);
    for (const s of [-1, 1]) {
      const mx = (s * (w + 0.12)) / 2;
      const my = H + rise - (sn * L) / 2;
      g.box([mx + s * sn * 0.035, my + c * 0.035, -D / 2 + 0.08], [L / 2, 0.035, D / 2 + 0.1], { c: tile(1), mat: MAT.stone, g: 0.9 }, [c, -s * sn, 0]);
      g.box([mx, my - 0.03, 0.17], [L / 2, 0.05, 0.02], { c: trim, mat: MAT.wood }, [c, -s * sn, 0]);
    }
    g.box([0, H + rise + 0.06, -D / 2 + 0.08], [0.06, 0.04, D / 2 + 0.12], { c: mul(roof, 1.3), mat: MAT.stone });
    if (rise > 0.6) pane(g, 0, H + rise * 0.3, 0.13, 0.17, r() < some, trim, null, r);
  } else {
    // Its slope looks at the street: courses of tile, each over the last.
    const p = Math.atan2(rise, D * 0.62);
    const n = 6;
    const len = Math.hypot(rise, D * 0.62) + 0.14;
    for (let k = 0; k < n; k++) {
      const q = -0.14 + ((k + 0.5) / n) * len;
      g.box([(k % 2 ? 0.03 : -0.03), H + Math.sin(p) * q + 0.05, 0.02 - Math.cos(p) * q], [w + 0.05, 0.022, len / n / 2 + 0.03], { c: tile(k), mat: MAT.stone, g: 0.85 }, [1, 0, 0], [0, Math.cos(p - 0.12), Math.sin(p - 0.12)]);
    }
    g.box([0, H + rise + 0.1, -D * 0.62], [w + 0.05, 0.045, 0.07], { c: mul(roof, 1.35), mat: MAT.stone });
    for (const s of [-1, 1]) face(mesh, [[X + s * w, H, Z], [X + s * w, H, Z - D], [X + s * w, H + rise, Z - D * 0.62]], [s, 0, 0], wall, MAT.stone, 0.07);
    // The gutter under the eaves.
    g.tube([[-w - 0.04, H - 0.01, 0.14], [w + 0.04, H - 0.01, 0.14]], [0.035, 0.035], { c: IRON, mat: MAT.metal, seg: 6 });
    if (r() > 0.4) {
      // A dormer, with whoever sleeps up there.
      const x = (r() - 0.5) * w * 0.8;
      g.box([x, H + 0.3, -0.34], [0.2, 0.24, 0.22], { c: mul(wall, 1.05), mat: MAT.stone });
      const d = new Fig(mesh, [], [X + x, H + 0.32, Z - 0.12], 1, 1, 0, 0.07);
      pane(d, 0, 0, 0.11, 0.13, r() < some, trim, null, r);
      for (const s of [-1, 1]) g.box([x + s * 0.125, H + 0.6, -0.3], [0.17, 0.025, 0.3], { c: tile(3), mat: MAT.stone }, [0.8, -s * 0.6, 0]);
    }
  }
  // Chimney stack and pots.
  const cx = (r() > 0.5 ? 1 : -1) * w * (gable ? 0.52 : 0.68);
  const cy = H + (gable ? rise * 0.55 : rise * 0.9);
  g.box([cx, cy + 0.1, -0.85], [0.15, 0.42, 0.13], { c: mul(mixc(C.rose, C.slate, 0.5), 0.5), mat: MAT.stone });
  g.box([cx, cy + 0.5, -0.85], [0.18, 0.035, 0.16], { c: STONE, mat: MAT.stone });
  for (const s of [-1, 1]) g.tube([[cx + s * 0.07, cy + 0.52, -0.85], [cx + s * 0.07, cy + 0.7, -0.85], [cx + s * 0.07, cy + 0.68, -0.85]], [0.05, 0.042, 0.03], { c: mul(mixc(C.rose, C.brass, 0.5), 0.5), mat: MAT.wax, seg: 7 });

  // ---- the door, its step and its lintel
  const dx = h.door === undefined ? NaN : at(h.x + h.door + 3.5) - X;
  if (dx === dx) {
    g.box([dx, 0.98, -0.02], [0.33, 0.96, 0.05], { c: paint, mat: MAT.wood });
    for (const s of [-1, 1]) {
      g.box([dx + s * 0.385, 0.99, 0.04], [0.055, 0.99, 0.055], { c: OAK, mat: MAT.wood });
      for (const y of [0.52, 1.24]) g.box([dx + s * 0.15, y, 0.034], [0.115, y > 1 ? 0.3 : 0.24, 0.01], { c: mul(paint, 1.35), mat: MAT.wood });
    }
    const on = r() < some + 0.15 && some > 0;
    g.box([dx, 1.83, 0.034], [0.28, 0.085, 0.01], on ? { c: mul(GLOW, 0.6), mat: MAT.paper, glow: 0.9 } : { c: mul(C.frost, 0.1), mat: MAT.glass });
    for (const s of [-1, 0, 1]) g.box([dx + s * 0.14, 1.83, 0.048], [0.01, 0.085, 0.008], { c: OAK, mat: MAT.wood });
    g.box([dx, 2.0, 0.07], [0.5, 0.05, 0.1], { c: mul(OAK, 1.15), mat: MAT.wood });
    g.ball([dx + 0.24, 0.92, 0.055], 0.028, { c: C.brass, mat: MAT.metal, seg: 6 });
    g.box([dx, 0.045, 0.26], [0.47, 0.05, 0.22], { c: mul(STONE, 1.1), mat: MAT.stone });
  }

  // ---- windows, a floor at a time, clear of the door and the lamp-posts at the corners
  const floors = H > 3 ? [1.24, 2.72] : [1.24];
  for (const y of floors) {
    const n = Math.max(1, Math.floor((W - 0.35) / 0.74));
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * ((W - 0.35) / n);
      if (y < 2 && dx === dx && Math.abs(x - dx) < 0.66) continue;
      if (y + 0.4 > H) continue;
      pane(g, x, y, 0.17, y < 2 ? 0.29 : 0.25, r() < some, trim, n * 0.74 + 0.1 < W || n < 4 ? paint : null, r);
    }
  }
  // Room beside a door that is off the middle: a window there too.
  if (dx === dx && floors.length === 1) for (const s of [-1, 1]) {
    const x = s > 0 ? (dx + 0.45 + w) / 2 : (dx - 0.45 - w) / 2;
    if (Math.abs(x - dx) > 0.74 && ![...Array(Math.max(1, Math.floor((W - 0.35) / 0.74))).keys()].some((k) => { const q = (k - (Math.max(1, Math.floor((W - 0.35) / 0.74)) - 1) / 2) * ((W - 0.35) / Math.max(1, Math.floor((W - 0.35) / 0.74))); return Math.abs(q - dx) >= 0.66 && Math.abs(q - x) < 0.5; })) pane(g, x, 1.24, 0.15, 0.27, r() < some, trim, null, r);
  }
  // A drainpipe down one corner.
  const px = (cx > 0 ? -1 : 1) * (w - 0.2);
  g.rod([[px, H - 0.03, 0.12], [px, H - 0.2, 0.06], [px, 0.25, 0.06], [px + 0.02, 0.1, 0.16]], 0.03, { c: IRON, mat: MAT.metal, seg: 6 });

  if (h.sign) {
    // The board its name is painted on.
    const half = h.sign.length * SIGN * 0.5 + 0.09;
    const sx = signX(h, X, half);
    g.box([sx - X, SIGN_Y, 0.075], [half, 0.12, 0.022], { c: mul(C.panel, 1.5), mat: MAT.wood });
    for (const s of [-1, 1]) g.box([sx - X, SIGN_Y + s * 0.13, 0.085], [half + 0.02, 0.018, 0.03], { c: mul(C.brass, 0.6), mat: MAT.wood });
  }
}
const SIGN = 0.09;
const SIGN_Y = 2.26;
/** Over the door, but kept on its own wall, and out from behind any lamp. */
const signX = (h: Front, X: number, half: number): number => {
  const w = h.w * 3 * metre(0);
  const dx = h.door === undefined ? 0 : at(h.x + h.door + 3.5) - X;
  let x = X + Math.max(-w + half + 0.12, Math.min(w - half - 0.12, dx));
  for (const l of fronts.lamps) {
    const d = x - at(l.x);
    if (Math.abs(d) < half + 0.2) x = Math.max(X - w + half + 0.1, Math.min(X + w - half - 0.1, at(l.x) + (d < 0 ? -1 : 1) * (half + 0.24)));
  }
  return x;
};

/** A street lamp on its post, by the kerb. */
const LAMP_Z = -2.02;
function lampPost(mesh: Mesh, x: number, on: boolean): void {
  const g = new Fig(mesh, [], [x, 0, LAMP_Z], 1, 1, 0, 0.055);
  const c = mul(mixc(C.slate, C.brass, 0.25), 0.62);
  g.tube([[0, 0, 0], [0, 0.1, 0], [0, 0.22, 0], [0, 0.3, 0], [0, 2.05, 0]], [0.13, 0.115, 0.07, 0.045, 0.032], { c, mat: MAT.metal, seg: 9 });
  for (const y of [0.32, 1.5, 2.02]) g.tube([[0, y - 0.02, 0], [0, y + 0.02, 0]], [0.055, 0.055], { c: mul(c, 1.5), mat: MAT.metal, seg: 8 });
  // The bar a ladder leans on.
  g.rod([[-0.24, 1.86, 0], [0.24, 1.86, 0]], 0.017, { c, mat: MAT.metal });
  for (const s of [-1, 1]) g.ball([s * 0.25, 1.86, 0], 0.028, { c: mul(C.brass, 0.7), mat: MAT.metal, seg: 6 });
  g.tube([[0, 2.05, 0], [0, 2.1, 0]], [0.05, 0.1], { c, mat: MAT.metal, seg: 6 });
  g.tube([[0, 2.1, 0], [0, 2.36, 0]], [0.085, 0.125], on ? { c: GLOW, mat: MAT.paper, glow: 1.15, seg: 6 } : { c: mul(C.frost, 0.14), mat: MAT.glass, seg: 6 });
  if (on) g.ball([0, 2.21, 0.07], [0.04, 0.075, 0.05], { c: [1, 0.85, 0.5], mat: MAT.wax, glow: 2.2, seg: 7 });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.2832;
    g.rod([[Math.cos(a) * 0.09, 2.1, Math.sin(a) * 0.09], [Math.cos(a) * 0.132, 2.36, Math.sin(a) * 0.132]], 0.009, { c, mat: MAT.metal, seg: 4 });
  }
  g.tube([[0, 2.36, 0], [0, 2.4, 0], [0, 2.5, 0], [0, 2.56, 0], [0, 2.62, 0]], [0.165, 0.14, 0.05, 0.03, 0.004], { c: mul(c, 1.2), mat: MAT.metal, seg: 8 });
}

// ------------------------------------------------------------------------------------------- the Ferry Steps

/** The quay itself: long slabs, each laid a little out of true, a kerb along the water, and rings to tie up to. */
export function quay(mesh: Mesh, x0: number, x1: number): void {
  const r = dice(41);
  const N: P3 = [0, 1, 0];
  let row = 0;
  for (let z = EDGE; z < 2.4; z += 0.58, row++)
    for (let x = x0 - r() * 0.8; x < x1; ) {
      const w = 0.8 + r() * 0.6;
      const c = mul(mixc([0.36, 0.38, 0.45], [0.27, 0.3, 0.42], r()), 0.72 + r() * 0.5);
      const y = 0.004 + r() * 0.006;
      const t = (r() - 0.5) * 0.12;
      const u = (r() - 0.5) * 0.12;
      const q = [[x + 0.012, z + 0.57], [x + w - 0.012, z + 0.57], [x + w - 0.012, z + 0.012], [x + 0.012, z + 0.012]].map(([a, b]) => mesh.vert([a, y, b], [t, 1, u], a, b * 0.42, c, 0, MAT.stone, 0.05, 1, 0.25));
      mesh.tri(q[0], q[1], q[2]);
      mesh.tri(q[0], q[2], q[3]);
      x += w;
    }
  // What shows between them.
  const b = [[x0, 2.6], [x1, 2.6], [x1, EDGE], [x0, EDGE]].map(([a, z]) => mesh.vert([a, 0.002, z], N, a, z, mul(C.panel, 0.4), 0, MAT.earth, 0.05, 1, 0));
  mesh.tri(b[0], b[1], b[2]);
  mesh.tri(b[0], b[2], b[3]);
  const g = new Fig(mesh, [], [0, 0, EDGE], 1, 1, 0, 0.06);
  for (let x = x0; x < x1; ) {
    const w = 0.55 + r() * 0.4;
    g.box([x + w / 2, 0.06, -0.02], [w / 2 - 0.008, 0.07, 0.13], { c: mul(STONE, 0.85 + r() * 0.4), mat: MAT.stone });
    x += w;
  }
  for (let x = x0 + 1.3; x < x1; x += 2.3 + r() * 1.6) {
    // A bollard, with a turn of rope on it.
    g.tube([[x, 0.1, 0.02], [x, 0.32, 0.02], [x, 0.4, 0.02], [x, 0.46, 0.02], [x, 0.49, 0.02]], [0.09, 0.075, 0.12, 0.11, 0.03], { c: mul(IRON, 1.1), mat: MAT.metal, seg: 10 });
    if (r() > 0.4) for (let k = 0; k < 3; k++) g.tube([[x, 0.2 + k * 0.035, 0.02], [x, 0.228 + k * 0.035, 0.02]], [0.1, 0.1], { c: mul(C.brass, 0.7), mat: MAT.cloth, seg: 10 });
  }
}

/** The far side: roofs behind roofs, a spire here and there, and whoever is still up over there. */
function far(mesh: Mesh, z: number, x0: number, x1: number, lo: number, hi: number, light: string, seed: number): void {
  const r = dice(seed);
  const some = fronts.out ? 0 : ({ dusk: 0.42, night: 0.2, dawn: 0.06, day: 0 }[light] ?? 0.2);
  const k0 = { day: 1.7, dawn: 1.5, dusk: 0.62, night: 0.62 }[light] ?? 0.62;
  const big = -z * 0.012;
  for (let x = x0; x < x1; ) {
    const w = 0.5 + r() * 0.55;
    const H = lo + r() * (hi - lo);
    const c = mul(mixc(C.slate, [C.plum, C.dust, C.slate][Math.floor(r() * 3)], 0.4), k0 * (0.7 + r() * 0.4));
    const g = new Fig(mesh, [], [x + w, 0, z - r() * 0.8], 1, 1, 0, 0.13);
    g.box([0, H / 2, -0.4], [w, H / 2, 0.4], { c, mat: MAT.stone });
    const q = r();
    const top = mul(c, 0.72);
    if (q < 0.55) {
      const rise = w * (0.6 + r() * 0.5);
      const L = Math.hypot(w + 0.06, rise);
      face(mesh, [[x, H, g.at[2]], [x + 2 * w, H, g.at[2]], [x + w, H + rise, g.at[2]]], [0, 0, 1], c, MAT.stone, 0.13);
      for (const s of [-1, 1]) g.box([(s * (w + 0.06)) / 2, H + rise / 2, -0.35], [L / 2, 0.05, 0.42], { c: top, mat: MAT.stone }, [(w + 0.06) / L, (-s * rise) / L, 0]);
    } else if (q < 0.9) g.box([0, H + 0.24, -0.3], [w + 0.06, 0.34, 0.03], { c: top, mat: MAT.stone }, [1, 0, 0], [0, 0.8, -0.6]);
    else {
      g.box([0, H + 0.4, -0.4], [0.32, 0.5, 0.32], { c, mat: MAT.stone });
      g.tube([[0, H + 0.9, -0.4], [0, H + 2.5, -0.4]], [0.36, 0.02], { c: top, mat: MAT.stone, seg: 6 });
    }
    if (r() > 0.5) g.box([(r() - 0.5) * w, H + 0.45, -0.5], [0.09, 0.4, 0.09], { c, mat: MAT.stone });
    for (let y = 0.7; y < H - 0.2; y += 0.62) for (let u = -w + 0.3; u < w - 0.2; u += 0.42) if (r() < some) g.box([u, y, 0.01], [0.055 + big * 0.2, 0.09 + big * 0.2, 0.01], { c: mul(GLOW, 0.5), mat: MAT.paper, glow: 0.6 });
    x += 2 * w + (r() > 0.75 ? 0.3 : 0.02);
  }
}

/** The Lamplighters' bridge, where the end of the Row goes over the water. */
export const BRIDGE = 257;
function bridge(mesh: Mesh): void {
  const r = dice(5);
  const g = new Fig(mesh, [], [0, 0, 0], 1, 1, 0, 0.06);
  const a = at(BRIDGE - 1);
  const b = at(320);
  for (let x = a; x < b; x += 0.2) g.box([x, 0.012 - Math.max(0, a + 0.6 - x) * 0.4, -0.35], [0.088, 0.025, 1.05], { c: mul(C.brass, 0.3 + r() * 0.14), mat: MAT.wood }, [1, (r() - 0.5) * 0.05, 0]);
  for (const z of [-1.4, 0.68]) {
    for (let x = a + 0.1; x < b; x += 1.15) g.tube([[x, -0.6, z], [x, z > 0 ? 0.32 : 0.82, z], [x, z > 0 ? 0.36 : 0.87, z]], [0.06, 0.055, 0.02], { c: mul(C.brass, 0.4), mat: MAT.wood, seg: 7 });
    g.rod([[a, z > 0 ? 0.24 : 0.74, z], [b, z > 0 ? 0.24 : 0.74, z]], 0.032, { c: mul(C.brass, 0.44), mat: MAT.wood });
  }
}

/** A hull seen from the side: tarred planks, a rail, and the rake of its two ends. */
export function hull(g: Fig, L: number, h: number, c: RGB): void {
  for (let k = 0; k < 4; k++) {
    const y = (k + 0.5) * (h / 4);
    const l = L * (0.8 + 0.055 * k);
    g.tube([[-l, y + 0.05 * k, -0.1], [-l * 0.86, y, 0.14 + 0.03 * k], [0, y - 0.02, 0.2 + 0.035 * k], [l * 0.86, y, 0.14 + 0.03 * k], [l, y + 0.05 * k, -0.1]], [0.035, h / 7, h / 7, h / 7, 0.035], { c: mul(c, 0.8 + 0.18 * ((k * 3) % 4)), mat: MAT.wood, seg: 7 });
  }
  g.rod([[-L * 1.02, h + 0.2, -0.1], [-L * 0.86, h + 0.05, 0.22], [0, h, 0.3], [L * 0.86, h + 0.05, 0.22], [L * 1.02, h + 0.2, -0.1]], 0.032, { c: mul(c, 1.7), mat: MAT.wood });
}

/** Bryn's salt barge, tied up: sacks amidships, a stump of a mast, a lantern on it. */
function barge(mesh: Mesh, x: number): void {
  const g = new Fig(mesh, [], [x, 0, EDGE - 0.85], 1, 1, 0, 0.06);
  hull(g, 1.5, 0.42, mul(C.brass, 0.42));
  g.box([0, 0.36, -0.15], [1.2, 0.03, 0.3], { c: OAK, mat: MAT.wood });
  for (let k = 0; k < 7; k++) {
    const q = -0.75 + (k % 4) * 0.34 + (k > 3 ? 0.17 : 0);
    const y = 0.4 + (k > 3 ? 0.24 : 0);
    g.tube([[q, y, 0], [q, y + 0.12, 0], [q, y + 0.26, 0], [q + 0.01, y + 0.32, 0], [q + 0.02, y + 0.38, 0]], [0.13, 0.17, 0.11, 0.035, 0.055], { c: mul(C.bone, 0.62), mat: MAT.cloth, seg: 10, fold: 0.05, folds: 6 });
  }
  g.rod([[0.95, 0.3, -0.1], [0.98, 2.1, -0.12]], 0.045, { c: mul(C.brass, 0.5), mat: MAT.wood });
  g.rod([[0.62, 1.75, -0.08], [1.36, 1.95, -0.1]], 0.026, { c: mul(C.brass, 0.5), mat: MAT.wood });
  g.tube([[0.64, 1.72, -0.06], [1.0, 1.72, -0.02], [1.34, 1.9, -0.06]], [0.05, 0.08, 0.05], { c: mul(C.bone, 0.5), mat: MAT.cloth, seg: 8 });
  g.rod([[-1.3, 0.5, 0.1], [-1.1, 0.24, 0.5], [-0.9, 0.36, 0.84]], 0.015, { c: C.brass, mat: MAT.cloth });
}

/** The Court of Names, closing the Steps: two towers, a gable between them, the rose, and the great doors. */
function court(mesh: Mesh, x: number, light: string): void {
  const dark = light === 'night';
  const tone = { day: 2.4, dawn: 1.6 }[light] ?? 1;
  const g = new Fig(mesh, [], [x, 0, Z - 0.1], 1, 1, 0, 0.08);
  const wall = mul(mixc(C.slate, C.dust, 0.55), 0.6 * tone);
  const dress = mul(mixc(C.dust, C.bone, 0.3), 0.62 * tone ** 0.6);
  g.box([0, 1.9, -0.5], [2.35, 1.9, 0.5], { c: wall, mat: MAT.stone });
  face(mesh, [[x - 2.3, 3.8, Z - 0.1], [x + 2.3, 3.8, Z - 0.1], [x, 5.3, Z - 0.1]], [0, 0, 1], wall, MAT.stone, 0.08);
  for (const s of [-1, 1]) {
    // A tower, stepped in as it goes up, a buttress at each corner of it.
    g.box([s * 2.85, 3.2, -0.3], [0.52, 3.2, 0.5], { c: mul(wall, 0.92), mat: MAT.stone });
    for (const e of [-1, 1]) {
      g.box([s * 2.85 + e * 0.48, 1.2, 0.22], [0.09, 1.2, 0.13], { c: dress, mat: MAT.stone });
      g.box([s * 2.85 + e * 0.48, 2.95, 0.2], [0.075, 0.6, 0.07], { c: dress, mat: MAT.stone });
      g.box([s * 2.85 + e * 0.48, 2.42, 0.22], [0.1, 0.05, 0.15], { c: mul(dress, 1.2), mat: MAT.stone }, [1, 0, 0], [0, 0.8, 0.6]);
    }
    for (const y of [2.32, 3.62]) g.box([s * 2.85, y, 0.21], [0.42, 0.045, 0.04], { c: dress, mat: MAT.stone });
    // Tall lights in it, shut and dark, or with the family lamps behind them.
    for (const y of [1.35, 3.0]) {
      g.box([s * 2.85, y, 0.205], [0.13, 0.52, 0.012], dark ? { c: mul(C.lilac, 0.09), mat: MAT.glass } : { c: mul(GLOW, 0.42), mat: MAT.glass, glow: 0.55 });
      g.tube([[s * 2.85 - 0.16, y - 0.54, 0.22], [s * 2.85 - 0.16, y + 0.42, 0.22], [s * 2.85, y + 0.68, 0.22], [s * 2.85 + 0.16, y + 0.42, 0.22], [s * 2.85 + 0.16, y - 0.54, 0.22]], [0.032], { c: dress, mat: MAT.stone, seg: 5 });
      g.box([s * 2.85, y, 0.222], [0.012, 0.54, 0.012], { c: dress, mat: MAT.stone });
    }
    // Niches between the towers and the door: somebody holding a lamp, worn smooth.
    g.box([s * 1.66, 0.42, 0.1], [0.24, 0.42, 0.12], { c: dress, mat: MAT.stone });
    g.tube([[s * 1.66, 0.84, 0.1], [s * 1.66, 1.2, 0.1], [s * 1.66, 1.62, 0.1], [s * 1.66, 1.74, 0.1]], [0.19, 0.15, 0.14, 0.05], { c: mul(dress, 1.1), mat: MAT.stone, seg: 10, fold: 0.05, folds: 6 });
    g.ball([s * 1.66, 1.85, 0.1], [0.085, 0.11, 0.09], { c: mul(dress, 1.15), mat: MAT.stone, seg: 9 });
    g.tube([[s * 1.94, 0.86, 0.02], [s * 1.94, 1.9, 0.02], [s * 1.66, 2.3, 0.02], [s * 1.38, 1.9, 0.02], [s * 1.38, 0.86, 0.02]], [0.045], { c: dress, mat: MAT.stone, seg: 6 });
  }
  // The rose.
  const ry = 3.12;
  const ring = (R: number, k: number, c: RGB, z: number): void => {
    const p: P3[] = [];
    for (let i = 0; i <= 24; i++) p.push([Math.cos((i / 24) * 6.2832) * R, ry + Math.sin((i / 24) * 6.2832) * R, z]);
    g.tube(p, [k], { c, mat: MAT.stone, seg: 6 }, false);
  };
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832;
    const c = [C.lilac, C.rose, C.plum, C.frost][i % 4];
    for (const [R, k] of [[0.3, 0.115], [0.55, 0.13]]) g.ball([Math.cos(a + (R > 0.4 ? 0.26 : 0)) * R, ry + Math.sin(a + (R > 0.4 ? 0.26 : 0)) * R, 0.01], [k, k, 0.02], { c: mul(c, dark ? 0.14 : 0.55), mat: MAT.glass, glow: dark ? 0 : 0.7, seg: 7 });
    g.rod([[Math.cos(a) * 0.14, ry + Math.sin(a) * 0.14, 0.035], [Math.cos(a) * 0.7, ry + Math.sin(a) * 0.7, 0.035]], 0.017, { c: dress, mat: MAT.stone, seg: 4 });
  }
  ring(0.74, 0.06, dress, 0.03);
  ring(0.42, 0.02, dress, 0.035);
  ring(0.14, 0.035, dress, 0.035);
  // The great doors, standing open: lamplight, and the shape of the aisle going back into it.
  const warm = (k: number): { c: RGB; mat: number; glow: number } => (dark ? { c: mul(C.panel, 0.25), mat: MAT.stone, glow: 0 } : { c: mul(GLOW, k), mat: MAT.paper, glow: 0.8 });
  g.box([0, 0.85, 0.005], [0.72, 0.85, 0.012], warm(0.42));
  g.ball([0, 1.7, 0.005], [0.72, 0.42, 0.012], { ...warm(0.42), seg: 12 });
  g.box([0, 0.72, 0.02], [0.3, 0.7, 0.006], warm(0.8));
  for (const s of [-1, 1]) {
    for (const [q, w, h] of [[0.36, 0.03, 1.5], [0.52, 0.045, 1.72]]) g.box([s * q, h / 2, 0.026], [w, h / 2, 0.008], { c: mul(C.brass, dark ? 0.1 : 0.3), mat: MAT.wood });
    // The leaf, folded back against the wall.
    g.box([s * 0.98, 0.9, 0.2], [0.2, 0.9, 0.03], { c: OAK, mat: MAT.wood }, [0.75, 0, s * -0.66]);
    for (const y of [0.4, 1.4]) g.box([s * 0.99, y, 0.235], [0.19, 0.03, 0.012], { c: mul(IRON, 1.4), mat: MAT.metal }, [0.75, 0, s * -0.66]);
  }
  for (const [R, k, z] of [[0.8, 0.075, 0.06], [0.92, 0.05, 0.03]]) {
    g.tube([[-R, 0, z], [-R, 1.68, z], [-R * 0.72, 1.98, z], [0, 2.02 + R * 0.24, z], [R * 0.72, 1.98, z], [R, 1.68, z], [R, 0, z]], [k], { c: dress, mat: MAT.stone, seg: 7 });
  }
  for (let k = 0; k < 3; k++) g.box([0, 0.04 + k * 0.05, 0.62 - k * 0.2], [1.35 - k * 0.13, 0.05, 0.2], { c: mul(dress, 0.8 + k * 0.1), mat: MAT.stone });
  // The board over them.
  g.box([0, 2.33, 0.07], [0.98, 0.1, 0.03], { c: mul(C.panel, 1.4), mat: MAT.stone });
}
const COURT = 'THE COURT OF NAMES';
const COURT_X = 293;

/** The street, built. Its people, its rain and its light are somebody else's. */
export function buildFronts(mesh: Mesh, street: string, light: string): Mesh {
  if (street === 'steps') {
    quay(mesh, at(-22), at(fronts.width + 22));
    barge(mesh, at(80));
    court(mesh, at(COURT_X), light);
    far(mesh, -12.5, -15, 30, 1.5, 3.4, light, 17);
    far(mesh, -17, -19, 34, 2.7, light === 'dawn' || light === 'day' ? 4.3 : 5.4, light, 29);
    new Fig(mesh, [], [8, 0, -12], 1, 1, 0, 0.12).box([0, 0.14, 0], [26, 0.16, 0.3], { c: mul(STONE, 0.5), mat: MAT.stone });
    // The last house of the Market, where the street comes down to the water.
    house(mesh, { x: -32, w: 28, h: 29, ink: 0, door: 10 }, light);
  } else {
    // Vell doesn't stop at the end of the street.
    for (const h of [...fronts.houses, { x: -31, w: 30, h: 28, ink: 0, door: 11 }, { x: fronts.width + 3, w: 30, h: 27, ink: 0, door: 10 }]) house(mesh, h, light);
    far(mesh, -6, -12, 26, 2.8, 4.6, light, 7);
    if (fronts.out) bridge(mesh);
    // Yard walls across the gaps, so the backs of things are the backs of things.
    const hs = [...fronts.houses].sort((a, b) => a.x - b.x);
    for (let i = 0; i + 1 < hs.length; i++) {
      const a = at(hs[i].x + hs[i].w);
      const b = at(hs[i + 1].x);
      const g = new Fig(mesh, [], [(a + b) / 2, 0, Z - 0.9], 1, 1, 0, 0.07);
      g.box([0, 0.95, 0], [(b - a) / 2 + 0.1, 0.95, 0.08], { c: mul(STONE, 0.7), mat: MAT.stone });
      g.box([0, 1.93, 0.02], [(b - a) / 2 + 0.1, 0.04, 0.12], { c: STONE, mat: MAT.stone });
    }
  }
  for (const l of fronts.lamps) lampPost(mesh, at(l.x), light !== 'day' && !fronts.out);
  return mesh;
}

/** Doors, lamps and the Court's steps: nothing is left standing in front of them. */
export function clearOf(street: string, x: number): boolean {
  for (const h of fronts.houses) if (h.door !== undefined && Math.abs(x - at(h.x + h.door + 3.5)) < 0.56) return false;
  for (const l of fronts.lamps) if (Math.abs(x - at(l.x)) < 0.36) return false;
  if (street === 'steps' && (Math.abs(x - at(COURT_X)) < 3.5 || Math.abs(x - at(80)) < 0.4)) return false;
  return true;
}

/** The lamps near enough to light anything, this moment. */
export function frontLights(out: PointLight[], street: string, light: string, t: number): void {
  if (light === 'day' || fronts.out) return;
  let n = 0;
  for (const l of fronts.lamps) {
    const x = at(l.x);
    if (Math.abs(x - CAM.x) > 8.5 || l.x > fronts.dark || n > 4) continue;
    n++;
    const f = (1 + 0.05 * Math.sin(t * 7.3 + l.x) + 0.04 * Math.sin(t * 13.1 + l.x * 3)) * (l.gutter && fronts.low ? 0.35 : 1) * (light === 'dawn' ? 0.55 : 1);
    out.push({ p: [x, 2.18, LAMP_Z + 0.32], r: 3.1, c: [3.3 * f, 1.95 * f, 0.82 * f] });
  }
  if (street === 'steps' && light !== 'night' && Math.abs(at(COURT_X) - CAM.x) < 10) out.push({ p: [at(COURT_X), 1.1, Z + 0.9], r: 3, c: [2.8, 1.5, 0.55] });
}

/** Whoever poles a boat: a coat, a hood, and the pole going down through the water. */
function poler(g: Fig, x: number, s: number, coat: RGB): void {
  const lean = s * 0.05;
  g.tube([[x, 0.2, 0], [x + 0.03, 0.7, 0], [x + 0.09 + lean, 1.22, 0], [x + 0.11 + lean, 1.36, 0]], [[0.2, 0.16], [0.17, 0.14], [0.16, 0.12], 0.06], { c: coat, mat: MAT.coat, seg: 10, fold: 0.05, folds: 6 });
  g.ball([x + 0.13 + lean, 1.46, 0.01], [0.105, 0.125, 0.105], { c: mul(coat, 1.2), mat: MAT.cloth, seg: 9 });
  g.ball([x + 0.18 + lean, 1.45, 0.03], [0.065, 0.085, 0.075], { c: mul(C.ink, 0.5), mat: MAT.cloth, seg: 7 });
  g.rod([[x + 0.09 + lean, 1.2, 0.1], [x + 0.26 + s * 0.08, 1.02, 0.2], [x + 0.38 + s * 0.12, 1.12, 0.2]], 0.048, { c: coat, mat: MAT.coat });
  g.rod([[x + 0.55 + s * 0.2, 2.1, 0.2], [x - 0.1 - s * 0.1, -0.05, 0.24]], 0.018, { c: mul(C.brass, 0.7), mat: MAT.wood });
}

/** What moves on the river: ferrymen poling past, reading the windows; Pell's boat; the pyre. */
export function ferrymen(m: Mesh, lights: PointLight[], t: number): void {
  for (let i = 0; i < 2; i++) {
    const x = at(((t * (2.4 + i) + i * 190) % 430) - 45);
    if (Math.abs(x - CAM.x) > 11) continue;
    const g = new Fig(m, [], [x, Math.sin(t * 1.2 + i) * 0.02 - 0.03, -6.2 - i * 2.2], 1, 1, 0, 0.09);
    hull(g, 1.15, 0.26, mul(C.brass, 0.32));
    poler(g, -0.45, Math.sin(t * 0.9 + i * 2), mul(C.slate, 0.7));
    g.box([0.72, 0.42, 0.05], [0.05, 0.08, 0.05], { c: GLOW, mat: MAT.paper, glow: 1.1 });
  }
  const bx = at(fronts.boat);
  if (fronts.boat > -40 && Math.abs(bx - CAM.x) < 10) {
    const g = new Fig(m, [], [bx, Math.sin(t * 1.1) * 0.02 - 0.02, EDGE - 0.7], 1.25, 1, 0, 0.06);
    hull(g, 1.2, 0.3, mul(mixc(C.slate, C.brass, 0.4), 0.42));
    for (const x of [-0.1, 0.42]) g.box([x, 0.28, 0], [0.09, 0.02, 0.24], { c: OAK, mat: MAT.wood });
    if (fronts.pell) poler(g, -0.62, Math.sin(t * 0.9) * (fronts.boat < 128 ? 1 : 0.3), mul(C.panel, 2.2));
    else g.rod([[-1.0, 0.34, 0.1], [1.05, 0.5, -0.02]], 0.018, { c: mul(C.brass, 0.7), mat: MAT.wood });
    // His lamp, on the bow.
    g.rod([[0.98, 0.35, 0], [1.05, 0.85, 0], [1.16, 0.88, 0]], 0.016, { c: IRON, mat: MAT.metal });
    g.box([1.16, 0.76, 0], [0.05, 0.08, 0.05], { c: GLOW, mat: MAT.paper, glow: 1.2 });
    lights.push({ p: [bx + 1.45, 1, EDGE - 0.4], r: 1.6, c: [1.5, 0.85, 0.35] });
  }
  const px = at(108);
  if (fronts.pyre && Math.abs(px - CAM.x) < 11) {
    const g = new Fig(m, lights, [px, Math.sin(t * 0.8) * 0.015 - 0.02, EDGE - 2.1], 1.15, 1, 0, 0.07);
    hull(g, 1.15, 0.34, mul(C.brass, 0.2));
    // Laid crosswise, and the ones who are on it, wrapped.
    for (let k = 0; k < 6; k++) g.rod([[-0.85 + k * 0.32, 0.4 + (k % 2) * 0.09, -0.2], [-0.7 + k * 0.32, 0.42 + (k % 2) * 0.09, 0.26]], 0.05, { c: mul(C.brass, 0.18), mat: MAT.wood });
    for (let k = 0; k < 3; k++) g.tube([[-0.72 + k * 0.06, 0.6 + k * 0.13, 0.14 - k * 0.1], [-0.4, 0.63 + k * 0.13, 0.14 - k * 0.1], [0.3, 0.63 + k * 0.13, 0.14 - k * 0.1], [0.68 - k * 0.06, 0.6 + k * 0.13, 0.14 - k * 0.1]], [0.07, 0.115, 0.09, 0.05], { c: mul(C.bone, 0.3), mat: MAT.cloth, seg: 8 });
    for (let k = 0; k < 6; k++) g.flame([-0.78 + k * 0.31, 0.62 + (k % 3) * 0.1, 0.05 - (k % 2) * 0.12], 0.42 + 0.28 * ((k * 5) % 4) / 3, t, k * 3.1 + 1, k === 2 ? 4.2 : 0.01, k === 2 ? 1.5 : 0.01);
  }
}

/** The names over the doors: Vellish, until somebody stands near enough to read them. */
export function frontSigns(g: LitGL, street: string, hidden: (px: number, py: number) => boolean, ink: (i: number) => RGB): void {
  const word = (x: number, y: number, z: number, text: string, n: number, step: number): void => {
    for (let k = 0; k < text.length; k++) {
      if (text[k] === ' ') continue;
      const [px, py] = toPage([x + (k - (text.length - 1) / 2) * step, y, z]);
      if (px < -8 || px > 968 || hidden(px, py)) continue;
      g.letter(px, py, 10.5, k < n ? text[k] : toScript(text[k]), mul(k < n ? ink(k >= n - 1 && n < text.length ? 14 : 13) : ink(12), 0.95));
    }
  };
  if (street === 'steps') {
    word(at(COURT_X), 2.33, Z + 0.02, COURT, COURT.length, 0.1);
    return;
  }
  fronts.houses.forEach((h, i) => {
    if (!h.sign) return;
    const X = at(h.x + h.w / 2);
    word(signX(h, X, h.sign.length * SIGN * 0.5 + 0.09), SIGN_Y, Z + 0.1, h.sign, Math.floor(fronts.read[i] ?? 0), SIGN);
  });
}

/** Whether a cell of the page has a house in front of the sky in it (lightning goes behind them). */
export function housed(street: string, cx: number, cy: number): boolean {
  const px = cx * 6 + 3;
  const py = cy * 9 + 4;
  const over = (x0: number, x1: number, top: number): boolean => px > toPage([x0, top, Z])[0] && px < toPage([x1, top, Z])[0] && py > toPage([x0, top, Z])[1];
  if (street === 'steps') return over(at(COURT_X) - 3.4, at(COURT_X) + 3.4, 5);
  return fronts.houses.some((h) => {
    const X = at(h.x + h.w / 2);
    const w = h.w * 3 * metre(0);
    const H = 2.62 + (h.h - 24) * 0.135;
    return over(X - w, X + w, H + 0.3) || over(X - w * 0.5, X + w * 0.5, H + 0.7);
  });
}
