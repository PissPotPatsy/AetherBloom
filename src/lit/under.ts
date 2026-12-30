// Under-Vell on the lit page: the same tunnels, tile for tile and where the print has them, built of brick and seen from
// above and a little to the south. The walls stand up at the back of a passage and are cut down at the front of it, so
// nobody is ever hidden. The lantern is worked out corner by corner: what a wall is in the way of stays dark, whoever
// stands near it throws a shadow, and what has not been found yet is black.

import { BODIES } from './cast';
import { C, Fig, Rig, mixc, moving, mul, newRig } from './body';
import { CAM, LitGL, MAT, Mesh, P3, PointLight, RGB, STRIDE, toPage } from './gl';
import { GROUND } from './ground';
import { lit } from './index';
import type { FolkStyle } from '../fine';
import { INK } from '../render';

type Way = 'up' | 'down' | 'left' | 'right';
export interface UnderWalker {
  key: string;
  x: number;
  y: number;
  dir: Way;
}
export interface UnderView {
  t: number;
  /** Changes when something built is not as it was: a lamp lit, a door open, a flask taken. */
  key: string;
  grid: string[][];
  wall: (ch: string | undefined) => boolean;
  light: Float32Array;
  seen: Uint8Array;
  drowned: boolean;
  /** The lines have been let go: the alcove lamps are out. */
  cut: boolean;
  door: boolean;
  /** A Waystone lit. */
  way: (ch: string) => boolean;
  /** A tag on the wall: its two letters, whether it has been read, and whether that name was let go. */
  tag: (ch: string) => { a: string; b: string; read: boolean; let: boolean } | null;
  lamps: Array<{ x: number; y: number; r: number; k: number; warm: number }>;
  /** 0 to 100, and how far the light goes, in tiles. */
  oil: number;
  reach: number;
  camX: number;
  camY: number;
  /** Sera first. */
  who: UnderWalker[];
}

/** A tile in metres, how high the floor is over the oil, where the map's top row lies, and a wall's full height in tiles. */
const T = 0.24;
const F0 = 0.05;
const Z0 = -6;
const TALL = 1.5;
/** The camera: a long lens a long way off, so every tile is the size the print gives it. */
export const CLOSE = 1.55;
const LENS = 6000 * CLOSE;
const FAR = 60;
const HIGH = 45;
/** How tall Sera stands, in metres. */
const SERA = 0.5;

const { sin, cos, floor, hypot, max, min, abs, PI } = Math;
const rnd = (a: number, b: number): number => {
  const n = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - floor(n);
};
const WARM: RGB = [1.25, 0.83, 0.42];
const COOL: RGB = [0.42, 0.62, 0.95];
const SEA: RGB = [0.66, 1.0, 0.8];

interface Block {
  v: Float32Array;
  i: Uint32Array;
  n: number;
  /** What the lamps that never move give each corner. */
  e: Float32Array;
  /** What the lantern gave each corner when it was last worked out, and which time that was. */
  s: Float32Array;
  when: number;
  /** Open floor, not wall: people throw their shadows on it. */
  floor: boolean;
}

const scratch = new Mesh();
const nolights: PointLight[] = [];
const blocks = new Map<number, Block | null>();
let builtFor = '';
let shone = new Uint8Array(0);
/** How everyone was standing last frame, for the walk of the feet. */
const rigs = new Map<string, Rig & { z: number }>();
let last = 0;
/** Where the lantern was and who stood round it, last time the light was worked out: standing still, it is the same light. */
const stood = new Float64Array(12);
let worked = 0;

/** Whether nothing stands between two spots of the plan (in tiles). The tile `ox`,`oy` itself does not count. */
function clear(v: UnderView, x0: number, y0: number, x1: number, y1: number, ox: number, oy: number): boolean {
  let cx = floor(x0);
  let cy = floor(y0);
  const ex = floor(x1);
  const ey = floor(y1);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const sx = dx > 0 ? 1 : -1;
  const sy = dy > 0 ? 1 : -1;
  const tx = dx ? abs(1 / dx) : 1e9;
  const ty = dy ? abs(1 / dy) : 1e9;
  let mx = dx ? (dx > 0 ? cx + 1 - x0 : x0 - cx) * tx : 1e9;
  let my = dy ? (dy > 0 ? cy + 1 - y0 : y0 - cy) * ty : 1e9;
  for (let n = 0; n < 40; n++) {
    if ((cx !== ox || cy !== oy) && v.wall(v.grid[cy]?.[cx])) return false;
    if (cx === ex && cy === ey) return true;
    if (mx < my) {
      mx += tx;
      cx += sx;
    } else {
      my += ty;
      cy += sy;
    }
  }
  return true;
}

/** How high a wall stands: as high as it can without hiding the floor behind it. */
function rise(v: UnderView, x: number, y: number): number {
  let n = 0;
  while (n < 3 && v.wall(v.grid[y - 1 - n]?.[x])) n++;
  return n >= 2 ? TALL : n === 1 ? 0.75 : 0.3;
}

const SPACE = 0.17;
const quad = (m: Mesh, a: P3, b: P3, c: P3, d: P3, n: P3, col: RGB | RGB[], mat: number): void => {
  const f = m.nv;
  const pts = [a, b, c, d];
  for (let i = 0; i < 4; i++) {
    const p = pts[i];
    m.vert(p, n, p[0], abs(n[1]) > 0.5 ? p[2] : -p[1], Array.isArray(col[0]) ? (col as RGB[])[i] : (col as RGB), 0, mat, SPACE * T, 1, 0.1);
  }
  m.tri(f, f + 1, f + 2);
  m.tri(f, f + 2, f + 3);
};

/** One tile and what stands on it, built the first time it is looked at. */
function build(v: UnderView, x: number, y: number): Block | null {
  const ch = v.grid[y][x];
  const W = v.wall;
  const G = (dx: number, dy: number): string | undefined => v.grid[y + dy]?.[x + dx];
  const m = scratch;
  m.reset();
  const X = (u: number): number => (x + u) * T;
  const Z = (w: number): number => (y + w) * T + Z0;
  const wet = v.drowned;
  const under = (c: RGB): RGB => (wet ? mixc(mul(c, 0.8), [0.16, 0.42, 0.4], 0.42) : c);
  const fig = (): Fig => new Fig(m, nolights, [X(0.5), F0, Z(0.5)], T, 1, 0, SPACE);
  const brass = under(mixc(C.brass, C.gold, 0.15));
  const wood = under([0.36, 0.23, 0.14]);
  const pale = under(C.bone);
  if (W(ch)) {
    let near = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!W(G(dx, dy) ?? '#')) near = true;
    if (!near) return null;
    const h = rise(v, x, y);
    const top = F0 + h * T;
    // The cut of the wall: brick at the lip of the passage, and black further in.
    const lip = (cx: number, cy: number): boolean => !W(v.grid[y + cy - 1]?.[x + cx - 1] ?? '#') || !W(v.grid[y + cy - 1]?.[x + cx] ?? '#') || !W(v.grid[y + cy]?.[x + cx - 1] ?? '#') || !W(v.grid[y + cy]?.[x + cx] ?? '#');
    const tc = under(mixc(C.plum, C.slate, 0.35 + 0.3 * rnd(x, y)));
    const cap = (cx: number, cy: number): RGB => (lip(cx, cy) ? mul(tc, 0.55) : C.black);
    const inner = mul(tc, h < 1 && !W(G(0, -1) ?? '#') && !W(G(0, 1) ?? '#') ? 0.5 : 0.1);
    const up: P3 = [0, 1, 0];
    const c4 = [cap(0, 0), cap(1, 0), cap(1, 1), cap(0, 1)];
    const at: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let q = 0; q < 4; q++) {
      const [ax, ay] = at[q];
      const [bx, by] = at[(q + 1) % 4];
      const f = m.nv;
      m.vert([X(ax), top, Z(ay)], up, X(ax), Z(ay), c4[q], 0, MAT.stone, SPACE * T, 1, 0);
      m.vert([X(bx), top, Z(by)], up, X(bx), Z(by), c4[(q + 1) % 4], 0, MAT.stone, SPACE * T, 1, 0);
      m.vert([X(0.5), top, Z(0.5)], up, X(0.5), Z(0.5), inner, 0, MAT.stone, SPACE * T, 1, 0);
      m.tri(f, f + 1, f + 2);
    }
    const below = !W(G(0, 1) ?? '#');
    if (below) {
      // The face of it, brick by brick, in courses.
      const n: P3 = [0, 0, 1];
      const zf = Z(1);
      quad(m, [X(0), F0, zf], [X(1), F0, zf], [X(1), top, zf], [X(0), top, zf], n, [0.012, 0.012, 0.02], MAT.stone);
      const rows = max(1, Math.round(h / 0.3));
      const ch2 = h / rows;
      for (let r = 0; r < rows; r++) {
        const half = (r + y) % 2 ? 0.5 : 0;
        for (let q = -1; q < 2; q++) {
          const u0 = max(0, q * 1 + half) + (q * 1 + half <= 0 ? 0 : 0.035);
          const u1 = min(1, q * 1 + 1 + half) - (q * 1 + 1 + half >= 1 && half === 0 && q === 0 ? 0.035 : 0);
          if (u1 - u0 < 0.05) continue;
          const seed = rnd((x + q) * 2 + half * 3, y * 7 + r);
          const tilt = (rnd(x * 3 + q, r + y * 5) - 0.5) * 0.5;
          const col = under(mul(mixc(mixc(C.plum, C.rose, 0.22 + 0.3 * seed), C.slate, 0.28), 0.95 + 0.75 * rnd(x + q * 7, r * 3 + y)));
          const y0 = F0 + (r * ch2 + 0.03) * T;
          const y1 = F0 + ((r + 1) * ch2 - 0.02) * T;
          const l = hypot(tilt, 0.16, 1);
          // Damp has got into the lowest course.
          const lo = r === 0 ? mul(mixc(col, C.teal, 0.25), 0.6) : col;
          quad(m, [X(u0), y0, zf + 0.004], [X(u1), y0, zf + 0.004], [X(u1), y1, zf + 0.004], [X(u0), y1, zf + 0.004], [tilt / l, 0.16 / l, 1 / l], [lo, lo, col, col], MAT.stone);
        }
      }
    }
    // (With more wall this side of it there is no face to see: only that it is solid.)
    if (!below) quad(m, [X(0), F0, Z(1)], [X(1), F0, Z(1)], [X(1), top, Z(1)], [X(0), top, Z(1)], [0, 0, 1], C.black, MAT.stone);
    const g = fig();
    const face = 0.5;
    const pipe = (py: number, r: number, s: number): void => {
      g.tube([[-0.5, py, s], [0, py, s], [0.5, py, s]], [r], { c: brass, mat: MAT.metal, seg: 8, rim: 0.5 }, false);
      if (x % 3 === 0) g.tube([[-0.07, py, s], [0.07, py, s]], [r * 1.45], { c: mul(brass, 0.75), mat: MAT.metal, seg: 8 });
    };
    // Where nothing of its face is seen (the wall is this side of the passage), what is on it is laid along the top.
    const laid = !below;
    if (ch === '=' || ch === '+' || ch === '2' || (/[a-h]/.test(ch) && ch !== 'e')) {
      if (laid) {
        pipe(h + 0.06, 0.085, -0.3);
        pipe(h + 0.05, 0.07, 0.02);
      } else {
        pipe(0.2, 0.09, face + 0.09);
        if (ch !== '+') pipe(0.44, 0.075, face + 0.08);
      }
    }
    if (below && h > 1 && (ch === '#' || ch === '=') && x % 4 === 0) {
      // A rib of the vault, sprung from the floor and cut off where the roof would be.
      g.box([0, h * 0.42, face + 0.03], [0.13, h * 0.42, 0.06], { c: under(mul(mixc(C.plum, C.dust, 0.4), 0.85)), mat: MAT.stone });
      g.box([0, h * 0.86, face + 0.06], [0.21, 0.07, 0.1], { c: under(mul(C.dust, 0.9)), mat: MAT.stone });
      g.tube([[0, h * 0.9, face + 0.06], [0.14, h, face + 0.06]], [0.1], { c: under(mul(C.dust, 0.7)), mat: MAT.stone, seg: 6 }, false);
      g.tube([[0, h * 0.9, face + 0.06], [-0.14, h, face + 0.06]], [0.1], { c: under(mul(C.dust, 0.7)), mat: MAT.stone, seg: 6 }, false);
    }
    if (ch === '+') {
      const ly = laid ? h + 0.2 : 0.62;
      const ls = laid ? -0.3 : face + 0.12;
      if (!laid) {
        // Its alcove: an arch of brick with the dark in it.
        g.box([0, 0.78, face + 0.012], [0.27, 0.4, 0.008], { c: [0.02, 0.015, 0.02], mat: MAT.stone, rim: 0 });
        const arch: P3[] = [];
        for (let i = 0; i <= 8; i++) arch.push([cos(PI - (i / 8) * PI) * 0.31, 0.95 + sin((i / 8) * PI) * 0.31, face + 0.03]);
        g.tube([[-0.31, 0.4, face + 0.03], ...arch, [0.31, 0.4, face + 0.03]], [0.055], { c: under(mul(mixc(C.dust, C.plum, 0.4), 0.9)), mat: MAT.stone, seg: 6 }, false);
      }
      g.tube([[0, ly - 0.2, ls], [0, ly - 0.12, ls], [0, ly - 0.05, ls]], [0.05, 0.13, 0.1], { c: brass, mat: MAT.metal, seg: 8 });
      g.ball([0, ly + 0.06, ls], [0.1, 0.14, 0.1], v.cut ? { c: under(mul(C.slate, 0.8)), mat: MAT.glass, seg: 7 } : { c: mul(C.gold, 1.7), mat: MAT.wax, glow: 1.5, seg: 7, rim: 0 });
      g.tube([[0, ly + 0.18, ls], [0, ly + 0.26, ls]], [0.09, 0.02], { c: brass, mat: MAT.metal, seg: 7 });
    }
    const tag = v.tag(ch);
    if (tag) {
      const c = tag.read ? (tag.let ? under(mixc(C.lilac, C.bone, 0.5)) : pale) : mul(brass, 1.15);
      if (laid) g.box([0, h + 0.2, 0.2], [0.42, 0.24, 0.03], { c, mat: MAT.metal, glow: 0.16 }, [1, 0, 0], [0, 0.75, -0.66]);
      else {
        g.box([0, 1.0, face + 0.05], [0.44, 0.25, 0.025], { c, mat: MAT.metal, glow: 0.16 });
        for (const s of [-1, 1]) g.ball([s * 0.37, 1.0, face + 0.09], 0.03, { c: brass, mat: MAT.metal, seg: 5 });
      }
    }
    if (ch === 'D') {
      // The Keeper's door: iron-bound, in a frame of its own. Open, it is only the frame.
      const fr = { c: brass, mat: MAT.metal } as const;
      for (const s of [-1, 1]) g.box([0, h * 0.5, s * 0.46], [0.12, h * 0.5 + 0.1, 0.05], fr);
      if (!v.door) {
        g.box([0, h * 0.5, 0], [0.07, h * 0.5 + 0.06, 0.42], { c: wood, mat: MAT.wood });
        g.box([0, h + 0.08, 0], [0.12, 0.05, 0.46], fr);
        g.ball([-0.1, h * 0.55, 0.2], 0.09, { c: C.gold, mat: MAT.metal, seg: 8 });
      }
    } else if (ch === 'V') {
      // The drain: an iron mouth, and what goes out of it.
      for (let i = -2; i <= 2; i++) g.rod([[i * 0.17, h + 0.02, -0.5], [i * 0.17, h + 0.04, 0.1]], 0.035, { c: under(C.dust), mat: MAT.metal });
      g.box([0, h * 0.5, -0.52], [0.46, h * 0.5, 0.02], { c: [0.01, 0.02, 0.03], mat: MAT.water, rim: 0 });
      g.tube([[-0.46, h + 0.03, -0.42], [0.46, h + 0.03, -0.42]], [0.06], { c: under(C.frost), mat: MAT.metal, seg: 7 });
    } else if (ch === '1') {
      // The guild's board on its post, a step out from the wall, so it can be read from the room.
      g.box([0, 0.35, 0.2], [0.05, 0.35, 0.04], { c: wood, mat: MAT.wood });
      g.box([0, 0.9, 0.24], [0.46, 0.3, 0.04], { c: mul(wood, 1.3), mat: MAT.wood });
      g.box([0, 0.9, 0.29], [0.37, 0.22, 0.01], { c: pale, mat: MAT.paper });
    } else if (ch === '2') g.tube([[-0.2, h + 0.2, -0.12], [0.24, h + 0.24, -0.06]], [0.07], { c: pale, mat: MAT.paper, seg: 8 });
    else if (ch === '3') {
      // Chalk, at a child's height: a boat, a lamp in it, a sun.
      const s = face + 0.035;
      const k = { c: wet ? under(C.dust) : C.paper, mat: MAT.paper, glow: wet ? 0 : 0.12, rim: 0 } as const;
      g.rod([[-0.42, 0.5, s], [-0.26, 0.32, s], [0.18, 0.32, s], [0.34, 0.5, s], [-0.42, 0.5, s]], 0.026, k);
      g.rod([[-0.04, 0.5, s], [-0.04, 0.86, s]], 0.022, k);
      g.ball([-0.04, 0.72, s], [0.08, 0.1, 0.02], { ...k, seg: 6 });
      for (let i = 0; i < 9; i++) g.rod([[0.32 + cos(i * 0.7) * 0.07, 1.12 + sin(i * 0.7) * 0.07, s], [0.32 + cos(i * 0.7) * 0.17, 1.12 + sin(i * 0.7) * 0.17, s]], 0.018, k);
    } else if (ch === '4') {
      const k = { c: pale, mat: MAT.paper, glow: 0.06, rim: 0 } as const;
      const s = below ? face + 0.035 : 0;
      if (below) for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) g.rod(i < 4 ? [[-0.4 + i * 0.16, 0.35 + r * 0.38, s], [-0.38 + i * 0.16, 0.62 + r * 0.38, s]] : [[-0.44, 0.38 + r * 0.38, s + 0.01], [0.18, 0.6 + r * 0.38, s + 0.01]], 0.022, k);
      else for (let i = 0; i < 5; i++) g.rod(i < 4 ? [[-0.4 + i * 0.2, h + 0.03, -0.35], [-0.36 + i * 0.2, h + 0.03, 0.05]] : [[-0.46, h + 0.05, -0.28], [0.36, h + 0.05, -0.02]], 0.03, k);
    }
  } else {
    const oil = ch === '~';
    const g = fig();
    const drop = oil ? (wet ? -0.16 : NaN) : 0;
    if (drop === drop) {
      // A worn flag, a shade of its own, with its joint round it.
      const y0 = F0 + drop * T;
      const s0 = rnd(x, y);
      const base = under(mul(mixc(mixc(C.slate, C.plum, 0.12 + 0.25 * rnd(y, x)), mixc(C.dust, C.bone, 0.2), 0.3 * s0), 0.7 + 0.5 * s0));
      const up: P3 = [(rnd(x, y + 9) - 0.5) * 0.12, 1, (rnd(x + 9, y) - 0.5) * 0.12];
      quad(m, [X(0), y0 - 0.002, Z(1)], [X(1), y0 - 0.002, Z(1)], [X(1), y0 - 0.002, Z(0)], [X(0), y0 - 0.002, Z(0)], [0, 1, 0], mul(base, 0.12), MAT.stone);
      const f = m.nv;
      const N = 4;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const u = 0.03 + (i / N) * 0.94;
          const w = 0.04 + (j / N) * 0.92;
          const c = mul(base, 0.82 + 0.36 * rnd(x * 5 + i, y * 5 + j));
          m.vert([X(u), y0, Z(w)], up, X(u), Z(w), c, 0, MAT.stone, SPACE * T, 1, 0);
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const a = f + j * (N + 1) + i;
          m.tri(a, a + N + 1, a + 1);
          m.tri(a + 1, a + N + 1, a + N + 2);
        }
    }
    if (oil) {
      // The bank it runs between.
      if (G(0, -1) !== '~') {
        const c = under(mul(mixc(C.plum, C.slate, 0.4), 0.8));
        quad(m, [X(0), wet ? F0 - 0.16 * T : -0.002, Z(0) + 0.002], [X(1), wet ? F0 - 0.16 * T : -0.002, Z(0) + 0.002], [X(1), F0, Z(0) + 0.002], [X(0), F0, Z(0) + 0.002], [0, 0.2, 0.98], [mul(c, 0.5), mul(c, 0.5), c, c], MAT.stone);
      }
      if (G(0, -1) !== '~') g.box([0, 0.02, -0.52], [0.5, 0.03, 0.06], { c: under(mul(C.dust, 0.8)), mat: MAT.stone });
    }
    if (ch === '_') for (let i = 0; i < 4; i++) g.box([-0.375 + i * 0.25, 0.05, 0], [0.11, 0.035, 0.52], { c: mul(wood, 0.9 + 0.4 * rnd(x, i)), mat: MAT.wood });
    if (ch === '^') {
      // The street's light, through the bars of a grate up there, lying on the floor.
      const c = v.cut ? C.gold : mixc(C.frost, C.lilac, 0.4);
      for (let i = 0; i < 4; i++) g.box([-0.36 + i * 0.24, 0.012, 0], [0.07, 0.006, 0.4], { c, mat: MAT.paper, glow: 0.35, rim: 0 });
    }
    if ('opqr'.includes(ch)) {
      const c = mixc(brass, C.ember, 0.35);
      g.tube([[0, 0, 0.1], [0, 0.06, 0.1], [0, 0.34, 0.1], [0, 0.42, 0.1], [0, 0.5, 0.1]], [0.17, 0.2, 0.19, 0.08, 0.07], { c, mat: MAT.metal, seg: 10 });
      g.tube([[0, 0.5, 0.1], [0, 0.58, 0.1]], [0.055], { c: wood, mat: MAT.wood, seg: 6 });
      g.tube([[0, 0.14, 0.1], [0, 0.22, 0.1]], [0.21], { c: mul(C.gold, 1.2), mat: MAT.metal, glow: 0.12, seg: 10 }, false);
    } else if (ch === 'S') {
      for (let i = 0; i < 5; i++) g.box([0, 0.09 + i * 0.09, 0.4 - i * 0.2], [0.46, 0.09 + i * 0.09, 0.1], { c: under(mul(mixc(C.dust, C.bone, 0.2 + i * 0.06), 0.8)), mat: MAT.stone });
    } else if (ch === 'Y') {
      g.box([0, 0.012, 0], [0.48, 0.005, 0.48], { c: C.black, mat: MAT.stone, rim: 0 });
      for (let i = 0; i < 4; i++) g.box([-0.38 + i * 0.22, 0.02, 0], [0.09, 0.012, 0.42], { c: mul(mixc(C.teal, C.dust, 0.5), 0.75 - i * 0.18), mat: MAT.stone, rim: 0 });
      for (const s of [-1, 1]) g.box([0, 0.07, s * 0.5], [0.52, 0.07, 0.05], { c: under(C.dust), mat: MAT.stone });
    } else if (ch === 'U') {
      for (const s of [-1, 1]) g.rod([[s * 0.2, 0, 0.1], [s * 0.2, 2.6, -0.25]], 0.045, { c: brass, mat: MAT.wood });
      for (let i = 0; i < 9; i++) g.rod([[-0.2, 0.2 + i * 0.27, 0.075 - i * 0.036], [0.2, 0.2 + i * 0.27, 0.075 - i * 0.036]], 0.032, { c: brass, mat: MAT.wood });
    } else if ('LMN'.includes(ch)) {
      const on = v.way(ch);
      const c = on ? brass : under(C.dust);
      g.tube([[0, 0, 0.1], [0, 0.1, 0.1], [0, 0.2, 0.1]], [0.26, 0.2, 0.09], { c: under(mul(C.dust, 0.8)), mat: MAT.stone, seg: 9 });
      g.rod([[0, 0.1, 0.1], [0, 1.1, 0.1]], 0.05, { c, mat: MAT.metal });
      g.tube([[0, 1.06, 0.1], [0, 1.16, 0.1], [0, 1.2, 0.1]], [0.05, 0.2, 0.2], { c, mat: MAT.metal, seg: 8 });
      for (let i = 0; i < 4; i++) g.rod([[cos(i * 1.57 + 0.6) * 0.19, 1.2, 0.1 + sin(i * 1.57 + 0.6) * 0.19], [cos(i * 1.57 + 0.6) * 0.15, 1.6, 0.1 + sin(i * 1.57 + 0.6) * 0.15]], 0.022, { c, mat: MAT.metal });
      g.tube([[0, 1.58, 0.1], [0, 1.64, 0.1], [0, 1.82, 0.1]], [0.24, 0.2, 0.03], { c, mat: MAT.metal, seg: 8 });
      g.ball([0, 1.38, 0.1], [0.12, 0.17, 0.12], on ? { c: mul(C.gold, 1.9), mat: MAT.wax, glow: 1.9, seg: 8, rim: 0 } : { c: under(mul(C.slate, 0.7)), mat: MAT.glass, seg: 8 });
    } else if (ch === 'e') {
      // Tobin's: a stool, and a lamp small enough for one hand. (Drowned, the stool is up against the roof, and the lamp hangs from it.)
      const u = wet ? 1.5 : 0;
      for (const [a, b] of [[-0.2, -0.05], [0.2, -0.05], [-0.2, 0.25], [0.2, 0.25]]) g.rod([[a, u, b], [a * 0.8, u + 0.4, b]], 0.035, { c: wood, mat: MAT.wood });
      g.box([0, u + 0.42, 0.1], [0.28, 0.04, 0.2], { c: mul(wood, 1.3), mat: MAT.wood });
      const y1 = wet ? 1.0 : 0.46;
      if (wet) g.rod([[0, 1.4, 0.1], [0, 1.24, 0.1]], 0.015, { c: brass, mat: MAT.metal });
      g.tube([[0, y1, 0.1], [0, y1 + 0.05, 0.1]], [0.1, 0.08], { c: brass, mat: MAT.metal, seg: 8 });
      g.ball([0, y1 + 0.15, 0.1], [0.08, 0.11, 0.08], { c: mul(C.gold, 1.9), mat: MAT.wax, glow: 1.9, seg: 7, rim: 0 });
      g.tube([[0, y1 + 0.24, 0.1], [0, y1 + 0.3, 0.1]], [0.09, 0.02], { c: brass, mat: MAT.metal, seg: 7 });
    } else if (ch === '5') {
      g.tube([[0, 0, 0.05], [0, 0.08, 0.05], [0, 0.14, 0.05]], [0.24, 0.18, 0.06], { c: wood, mat: MAT.wood, seg: 8 });
      g.rod([[0, 0.1, 0.05], [0, 0.8, 0.05]], 0.05, { c: wood, mat: MAT.wood });
      const Y: P3 = [0, 0.8, -0.6];
      g.box([0, 0.88, 0.05], [0.42, 0.26, 0.04], { c: mul(wood, 1.2), mat: MAT.wood }, [1, 0, 0], Y);
      for (const s of [-1, 1]) g.box([s * 0.19, 0.95, 0.09], [0.175, 0.2, 0.02], { c: pale, mat: MAT.paper }, [1, s * 0.12, 0], Y);
    } else if (ch === '6') {
      g.tube([[0, 0, 0.1], [0, 0.18, 0.1], [0, 0.4, 0.1]], [0.26, 0.36, 0.42], { c: (u, w) => mul(under([0.5, 0.36, 0.2]), floor(u * 14) % 2 === floor(w * 4) % 2 ? 1 : 0.65), mat: MAT.wood, seg: 12 }, false);
      for (let i = 0; i < 12; i++) g.box([(rnd(i, 1) - 0.5) * 0.5, 0.36 + rnd(i, 2) * 0.1, 0.1 + (rnd(i, 3) - 0.5) * 0.4], [0.09, 0.012, 0.055], { c: mixc(brass, C.gold, rnd(i, 4)), mat: MAT.metal }, [cos(i * 2), 0.2, sin(i * 2)], [0, 1, 0.3]);
    } else if (ch === '7') {
      for (const [a, b] of [[-0.24, -0.12], [0.24, -0.12], [-0.24, 0.28], [0.24, 0.28]]) g.rod([[a, 0, b], [a, b < 0 ? 1.15 : 0.44, b]], 0.035, { c: wood, mat: MAT.wood });
      g.box([0, 0.46, 0.08], [0.28, 0.03, 0.24], { c: wood, mat: MAT.wood });
      for (const h of [0.75, 1.0]) g.box([0, h, -0.12], [0.25, 0.05, 0.02], { c: wood, mat: MAT.wood });
      g.box([0, 0.51, 0.1], [0.27, 0.04, 0.2], { c: under(mixc(C.rose, C.plum, 0.4)), mat: MAT.cloth });
      if (!wet) g.box([0.02, 0.58, 0.1], [0.15, 0.04, 0.12], { c: C.teal, mat: MAT.coat });
    } else if (ch === '8') {
      g.box([0, 0.3, 0.1], [0.34, 0.03, 0.24], { c: wood, mat: MAT.wood });
      for (const [a, b] of [[-0.28, -0.08], [0.28, -0.08], [-0.28, 0.28], [0.28, 0.28]]) g.rod([[a, 0, b], [a, 0.3, b]], 0.03, { c: wood, mat: MAT.wood });
      g.tube([[0, 0.335, 0.1], [0, 0.35, 0.1]], [0.14, 0.17], { c: pale, mat: MAT.wax, seg: 10 });
      g.tube([[0, 0.35, 0.1], [0, 0.42, 0.1], [0, 0.5, 0.1]], [0.06, 0.1, 0.105], { c: pale, mat: MAT.wax, seg: 9 }, false);
      g.ball([0, 0.46, 0.1], [0.09, 0.015, 0.09], { c: wood, mat: MAT.water, seg: 7 });
      g.rod([[0.18, 0.36, 0.2], [0.3, 0.36, 0.14]], 0.018, { c: C.frost, mat: MAT.metal });
    }
  }
  // A lamp set down on the bare floor (Ivy Ferrow's, once the sea is in).
  if (ch === '.' && v.lamps.some((l) => l.x === x && l.y === y)) {
    const g = fig();
    g.tube([[0, 0, 0.1], [0, 0.06, 0.1], [0, 0.12, 0.1]], [0.16, 0.15, 0.1], { c: brass, mat: MAT.metal, seg: 9 });
    g.ball([0, 0.3, 0.1], [0.1, 0.16, 0.1], { c: mul(C.gold, 1.9), mat: MAT.wax, glow: 1.9, seg: 8, rim: 0 });
    for (let i = 0; i < 4; i++) g.rod([[cos(i * 1.57 + 0.6) * 0.13, 0.12, 0.1 + sin(i * 1.57 + 0.6) * 0.13], [cos(i * 1.57 + 0.6) * 0.1, 0.5, 0.1 + sin(i * 1.57 + 0.6) * 0.1]], 0.02, { c: brass, mat: MAT.metal });
    g.tube([[0, 0.48, 0.1], [0, 0.54, 0.1], [0, 0.66, 0.1]], [0.15, 0.13, 0.02], { c: brass, mat: MAT.metal, seg: 8 });
  }
  const n = m.nv;
  const vv = m.v.slice(0, n * STRIDE);
  // What the lamps that stay where they are give each corner of it.
  const e = new Float32Array(n * 3);
  const wallTile = W(ch);
  for (const l of v.lamps) {
    if (abs(l.x - x) > l.r + 2 || abs(l.y - y) > l.r + 2) continue;
    const inWall = W(v.grid[l.y]?.[l.x]);
    const ly = inWall ? (W(v.grid[l.y + 1]?.[l.x] ?? '#') ? l.y - 0.12 : l.y + 1.18) : l.y + 0.6;
    const lx = l.x + 0.5;
    const col = l.warm > 0.5 ? WARM : COOL;
    for (let q = 0; q < n; q++) {
      const o = q * STRIDE;
      const px = vv[o] / T;
      const py = (vv[o + 2] - Z0) / T;
      const dx = lx - px;
      const dy = ly - py;
      const d = hypot(dx, dy);
      const R = l.r + 0.6;
      if (d >= R) continue;
      const kk = min(0.1, d * 0.5) / (d || 1);
      const own = l.x === x && l.y === y;
      if (!own && !clear(v, lx, ly, px + dx * kk, py + dy * kk, x, y)) continue;
      const dz = 0.75 - (vv[o + 1] - F0) / T;
      const nd = (vv[o + 3] * dx + vv[o + 4] * dz + vv[o + 5] * dy) / (hypot(d, dz) || 1);
      const s = l.k * (1 - (d / R) ** 1.4) * (own && !wallTile ? 1 : 0.25 + 0.75 * max(0, nd)) * 2.7;
      for (let k = 0; k < 3; k++) e[q * 3 + k] += col[k] * s * (wet ? [0.95, 1.35, 1.1][k] : 1);
    }
  }
  return { v: vv, i: m.i.slice(0, m.ni), n, e, s: new Float32Array(n), when: -1, floor: !wallTile };
}

/** Whoever is standing or walking here. Returns where their feet are, for their shadow. */
function person(g: LitGL, lights: PointLight[], v: UnderView, w: UnderWalker, body: string, style: FolkStyle | undefined, dt: number, flame: number, dim: number): void {
  const X = (w.x + 0.5) * T;
  const Z = (w.y + 0.85) * T + Z0;
  let rig = rigs.get(w.key);
  const fresh = !rig || abs(rig.x - X) + abs(rig.z - Z) > T * 2.5;
  const total = { right: 0.62, down: 1.3, left: PI - 0.62, up: -PI / 2 + 0.3 }[w.dir];
  if (!rig) rigs.set(w.key, (rig = Object.assign(newRig(), { z: Z, lay: 0 })));
  if (fresh) {
    rig.x = X;
    rig.z = Z;
    rig.face = total;
  }
  const k = SERA / BODIES.sera.h;
  const gone = hypot(X - rig.x, Z - rig.z);
  rig.x = X;
  rig.z = Z;
  if (dt > 0) rig.going += ((gone > 0.0005 ? 1 : 0) - rig.going) * (1 - Math.exp(-dt * 14));
  rig.phase += min(0.42, gone / (0.26 * k));
  let turn = total - rig.face;
  while (turn > PI) turn -= PI * 2;
  while (turn < -PI) turn += PI * 2;
  rig.face += turn * (1 - Math.exp(-dt * 14));
  const seed = w.key.length * 1.7 + w.key.charCodeAt(0);
  const float = v.drowned ? 0.012 + 0.008 * sin(v.t * 1.7 + seed) : 0;
  const m = g.dyn;
  const from = m.nv;
  const f = new Fig(m, lights, [X, F0 + 0.004 + float, Z], k, 1, 0, 0.1);
  // Every body turns itself this far toward us; the rest of the way is ours.
  f.spin = rig.face - 0.62;
  const sway = v.drowned ? 0.5 + 0.35 * sin(v.t * 1.1 + seed) : 0.06;
  f.air = sway + rig.going * 0.5;
  moving.rig = rig;
  moving.dt = dt;
  moving.t = v.t;
  moving.seed = seed;
  BODIES[body].draw(f, { t: v.t + seed, pose: rig.going > 0.3 ? 'walk' : 'idle', from: null, k: 1, wind: sway + rig.going * 0.6, flame, palms: 0, weapon: '', seed, style, going: rig.going, phase: rig.phase });
  moving.rig = null;
  const a = m.v;
  for (let o = from * STRIDE; o < m.nv * STRIDE; o += STRIDE) {
    a[o + 8] *= dim;
    a[o + 9] *= dim * (v.drowned ? 1.08 : 1);
    a[o + 10] *= dim * (v.drowned ? 1.05 : 1);
  }
}

const HESPER: FolkStyle = { coat: INK.slate, trim: INK.brass, head: 'shawl', hair: INK.bone };

function live(g: LitGL, lights: PointLight[], v: UnderView): void {
  const dt = max(0, min(0.1, v.t - last));
  last = v.t;
  if (builtFor !== v.key || blocks.size > 2600) {
    builtFor = v.key;
    blocks.clear();
    // Every tile a lamp shines on, so that its light goes out by degrees and not at the edge of a tile.
    const w = v.grid[0].length;
    shone = new Uint8Array(w * v.grid.length);
    for (const l of v.lamps) {
      const back = v.wall(v.grid[l.y]?.[l.x]);
      const ly = back ? (v.wall(v.grid[l.y + 1]?.[l.x] ?? '#') ? l.y - 0.12 : l.y + 1.18) : l.y + 0.6;
      const n = Math.ceil(l.r + 1);
      for (let y = max(0, l.y - n); y <= min(v.grid.length - 1, l.y + n); y++)
        for (let x = max(0, l.x - n); x <= min(w - 1, l.x + n); x++) if (hypot(x + 0.5 - l.x - 0.5, y + 0.5 - ly) < l.r + 1 && clear(v, l.x + 0.5, ly, x + 0.5, y + 0.5, x, y)) shone[y * w + x] = 1;
    }
  }
  const m = g.dyn;
  const sera = v.who[0];
  const near: PointLight[] = [];
  const oil = v.oil / 100;
  const flame = v.oil <= 0 ? 0.05 : 0.45 + 0.55 * oil;
  // People first: what they hide is then never worked out.
  for (const w of v.who) {
    const n0 = near.length;
    person(g, near, v, w, w.key, undefined, dt, w === sera ? flame : 0, w.key === 'bryn' ? 1.1 : 1.6);
    if (w !== sera) near.length = n0;
  }
  // The lantern itself: where it hangs from her hand. Its light is hers alone to give.
  const lamp = near[0];
  const LX = lamp ? lamp.p[0] / T : sera.x + 0.8;
  const LY = lamp ? (lamp.p[2] - Z0) / T : sera.y + 0.95;
  // (Held over a wall's lip she is standing against, it still shines from her side of it.)
  const shut = v.wall(v.grid[floor(LY)]?.[floor(LX)]);
  // (To the twentieth of a tile: a lantern only swinging in her hand is not worth working it all out again.)
  const cxs = shut ? sera.x + 0.5 : Math.round(LX * 20) / 20;
  const cys = shut ? sera.y + 0.6 : Math.round(LY * 20) / 20;
  near.length = 0;
  const breath = 1 + 0.05 * sin(v.t * 9.3) + 0.04 * sin(v.t * 5.1 + 1);
  const R = v.reach + 0.7;
  const power = 0.55 + 0.45 * oil;
  if (lamp) {
    lamp.r = T * (1.1 + v.reach * 0.3);
    lamp.c = mul(v.drowned ? [1.0, 1.05, 0.7] : [1.5, 0.9, 0.42], power * breath);
    lights.push(lamp);
  }
  // Who stands where, for the shadows the lantern throws of them.
  const feet: Array<[number, number]> = v.who.map((w) => [w.x + 0.5, w.y + 0.85]);

  let moved = false;
  const now = (i: number, n: number): void => {
    if (stood[i] === n) return;
    stood[i] = n;
    moved = true;
  };
  now(0, cxs);
  now(1, cys);
  now(2, R);
  now(3, feet.length);
  feet.forEach(([px, py], i) => {
    now(4 + i * 2, px);
    now(5 + i * 2, py);
  });
  if (moved) worked++;

  const x0 = max(0, floor(v.camX) - 1);
  const x1 = min(v.grid[0].length, x0 + 43);
  const y0 = max(0, floor(v.camY) - 2);
  const y1 = min(v.grid.length, y0 + 28);
  const wide = v.grid[0].length;
  const cold: RGB = v.drowned ? [0.09, 0.2, 0.21] : [0.14, 0.16, 0.27];
  const cover = (a: number, b: number, y: number, here = 1): void => {
    // Rock, and whatever has not been seen: black, over the oil's level.
    const f = m.nv;
    for (const [px, pz] of [[a, y + 1], [b, y + 1], [b, y], [a, y]]) m.vert([px * T, F0 + 0.001, pz * T + Z0], [0, 1, 0], px * T, pz * T, C.black, 0, MAT.stone, 0.03, here, 0);
    m.tri(f, f + 1, f + 2);
    m.tri(f, f + 2, f + 3);
  };
  for (let y = y0; y < y1; y++) {
    let run = -1;
    for (let x = x0; x <= x1; x++) {
      let b: Block | null = null;
      if (x < x1) {
        const i = y * wide + x;
        const d = hypot(x + 0.5 - cxs, y + 0.5 - cys);
        if (v.seen[i] || v.light[i] > 0.02 || shone[i] || d < R + 1) {
          const got = blocks.get(i);
          if (got === undefined) blocks.set(i, (b = build(v, x, y)));
          else b = got;
        }
      }
      // Oil nobody has light on is covered up like the rest.
      const oily = !!b && !v.drowned && v.grid[y][x] === '~';
      const shine = oily ? min(1, v.light[y * wide + x] * 2.4) : 1;
      const dark = !b || shine < 0.03;
      if (oily && !dark && shine < 1) cover(x, x + 1, y, 1 - shine);
      if (dark && x < x1) {
        if (run < 0) run = x;
      } else if (run >= 0) {
        cover(run, x, y);
        run = -1;
      }
      if (!b || dark) continue;
      const i = y * wide + x;
      const known = v.seen[i] ? 1 : 0;
      const at = m.nv;
      const o0 = m.room(b.n);
      m.v.set(b.v, o0);
      m.nv += b.n;
      for (let q = 0; q < b.i.length; q += 3) m.tri(at + b.i[q], at + b.i[q + 1], at + b.i[q + 2]);
      const a = m.v;
      const reach = hypot(x + 0.5 - cxs, y + 0.5 - cys) < R + 1;
      const fl = 1 + 0.05 * sin(v.t * 7.1 + x * 1.7);
      const glow = breath * (0.7 + 0.3 * oil);
      for (let q = 0; q < b.n; q++) {
        const o = o0 + q * STRIDE;
        const px = a[o] / T;
        const py = (a[o + 2] - Z0) / T;
        const h = (a[o + 1] - F0) / T;
        let s = b.when === worked ? b.s[q] : 0;
        if (reach && b.when !== worked) {
          const dx = cxs - px;
          const dy = cys - py;
          const d = hypot(dx, dy);
          if (d < R) {
            const kk = min(0.1, d * 0.5) / (d || 1);
            if (clear(v, cxs, cys, px + dx * kk, py + dy * kk, x, y)) {
              const nd = (a[o + 3] * dx + a[o + 4] * (0.9 - h) + a[o + 5] * dy) / (hypot(d, 0.9 - h) || 1);
              s = (1 - (d / R) ** 2.1) * (0.22 + 0.78 * max(0, nd + 0.12)) * 4.6;
              if (b.floor && h < 0.12)
                for (let w = 0; w < feet.length; w++) {
                  // Along the line from the flame to here, how near it passes to them.
                  const [wx, wy] = feet[w];
                  const l2 = dx * dx + dy * dy || 1;
                  const u = ((wx - cxs) * (px - cxs) + (wy - cys) * (py - cys)) / l2;
                  if (u <= 0.02 || u > 1.05) continue;
                  const off = hypot(cxs + (px - cxs) * u - wx, cys + (py - cys) * u - wy);
                  const soft = 0.12 + 0.12 * d * (1 - min(1, u));
                  s *= 1 - (w ? 0.74 : 0.5) * max(0, min(1, (0.3 + soft - off) / (0.12 + soft))) * max(0, 1 - d / (R * 1.1));
                }
            }
          }
        }
        if (b.floor && h < 0.12 && b.when !== worked) for (const [wx, wy] of feet) {
          const c = hypot((px - wx) * 1.1, (py - wy) * 1.5);
          if (c < 0.42) s *= 0.4 + 0.6 * (c / 0.42);
        }
        b.s[q] = s;
        s *= glow;
        if (v.drowned && s > 0.01) {
          // The light comes to it through moving water.
          const c1 = sin(px * 3.1 + v.t * 1.3 + sin(py * 2.3 - v.t * 0.9) * 1.4) * sin(py * 3.7 - v.t * 1.1 + sin(px * 1.9 + v.t * 0.7) * 1.5);
          s *= 0.72 + 0.75 * max(0, 1 - abs(c1) * 2.6) + 0.16 * c1;
        }
        const e = q * 3;
        const wr = v.drowned ? SEA : WARM;
        a[o + 8] *= b.e[e] * fl + wr[0] * s + cold[0] * known;
        a[o + 9] *= b.e[e + 1] * fl + wr[1] * s + cold[1] * known;
        a[o + 10] *= b.e[e + 2] * fl + wr[2] * s + cold[2] * known;
      }
      b.when = worked;
    }
    if (run >= 0) cover(run, x1, y);
  }

  // Beyond the edge of the map there is only rock.
  const tall = v.grid.length;
  for (const [a, b, c, d] of [[-8, 0, -8, tall + 8], [wide, wide + 8, -8, tall + 8], [0, wide, -8, 0], [0, wide, tall, tall + 8]]) {
    const f = m.nv;
    for (const [px, pz] of [[a, d], [b, d], [b, c], [a, c]]) m.vert([px * T, F0 + 0.001, pz * T + Z0], [0, 1, 0], 0, 0, C.black, 0, MAT.stone, 0.04, 1, 0);
    m.tri(f, f + 1, f + 2);
    m.tri(f, f + 2, f + 3);
  }

  const seenAt = (x: number, y: number): boolean => v.light[y * wide + x] >= 0.06;
  // What moves, and what has light in it.
  const others: PointLight[] = [];
  for (const l of v.lamps) {
    if (l.x < x0 - 3 || l.x > x1 + 3 || l.y < y0 - 3 || l.y > y1) continue;
    const ch = v.grid[l.y]?.[l.x];
    const laid = v.wall(v.grid[l.y + 1]?.[l.x] ?? '#');
    const spot: P3 = ch === '+'
      ? [(l.x + 0.5) * T, F0 + (laid ? rise(v, l.x, l.y) + 0.28 : 0.7) * T, (l.y + (laid ? 0.2 : 1.12)) * T + Z0]
      : [(l.x + 0.5) * T, F0 + (ch === 'e' ? (v.drowned ? 1.15 : 0.6) : ch === 'H' ? 1.2 : ch === 'C' ? 1.5 : ch === '.' ? 0.3 : 1.38) * T, (l.y + 0.6) * T + Z0];
    const [px, py] = toPage(spot);
    const c = l.warm > 0.5 ? C.gold : mixc(C.frost, C.lilac, 0.4);
    const f = 1 + 0.12 * sin(v.t * 6 + l.x) + 0.07 * sin(v.t * 11 + l.x * 3);
    if (ch === '^') {
      // The street's light coming down.
      const [gx, gy] = toPage([(l.x + 0.5) * T, F0, (l.y + 0.5) * T + Z0]);
      const k = (v.cut ? 0.1 : 0.075) * (1 + 0.12 * sin(v.t * 0.9 + l.x));
      for (let i = -1; i <= 1; i++) g.streak(gx + i * 7 + 10, gy - 44, 104, 13, -PI / 2 + 0.2, mul(v.cut ? C.gold : mixc(C.frost, C.lilac, 0.5), k));
      g.disc(gx, gy, 46, mul(c, k * 0.9));
      for (let i = 0; i < 4; i++) {
        const u = (v.t * 0.13 + rnd(i, l.x)) % 1;
        g.letter(gx + 18 * (1 - u) + (rnd(i, 4) - 0.5) * 18 + sin(v.t + i) * 2, gy - 84 + u * 84, 4.5, '.', mul(c, 0.7 * sin(u * PI)));
      }
    } else if (ch && ch !== 'C' && ch !== 'H') {
      g.disc(px, py, (ch === '+' ? 34 : 60) * f, mul(v.drowned ? mixc(c, C.sage, 0.4) : c, (ch === '+' ? 0.2 : 0.3) * f * (v.drowned ? 0.7 : 1)));
      if (ch !== '+') g.disc(px, py, 18, mul(c, 0.5 * f));
    }
    others.push({ p: spot, r: l.r * T * 0.42, c: mul(l.warm > 0.5 ? [1.9, 1.1, 0.5] : [0.6, 0.85, 1.2], l.k * 1.3 * f) });
  }
  const sx = (sera.x + 0.5) * T;
  const sz = (sera.y + 0.8) * T + Z0;
  others.sort((a, b) => hypot(a.p[0] - sx, a.p[2] - sz) - hypot(b.p[0] - sx, b.p[2] - sz));
  for (const l of others) if (lights.length < 7) lights.push(l);

  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const ch = v.grid[y][x];
      if (ch === 'H' && seenAt(x, y)) {
        const wax = v.drowned && !v.cut;
        const n0 = near.length;
        person(g, near, v, { key: 'hesper', x, y, dir: 'right' }, wax ? 'wickman' : 'folk', HESPER, dt, 1, 1.35);
        near.length = n0;
        // Her own lamp, at her belt.
        const hf = new Fig(m, nolights, [(x + 0.86) * T, F0, (y + 1.0) * T + Z0], T, 1, 0, SPACE);
        hf.ball([0, 0.75, 0], [0.08, 0.12, 0.08], { c: mul(C.gold, 1.8), mat: MAT.wax, glow: 1.8, seg: 7, rim: 0 });
        hf.tube([[0, 0.86, 0], [0, 0.94, 0]], [0.09, 0.02], { c: C.brass, mat: MAT.metal, seg: 7 });
        const [px, py] = toPage(hf.out([0, 0.75, 0]));
        g.disc(px, py, 46, mul(C.gold, 0.28));
        if (lights.length < 9) lights.push({ p: hf.out([0.1, 0.8, 0.5]), r: 0.45, c: [1.7, 1.0, 0.45] });
      } else if (ch === 'W' && seenAt(x, y)) wheel(m, v, x);
      else if (ch === 'C' && seenAt(x, y)) corin(g, lights, v, x, y);
      if (!v.wall(ch) && ch !== '4') continue;
      const tag = v.tag(ch);
      if (!tag || !(v.light[y * wide + x] > 0.06)) continue;
      // The letters on it, sharp, unless somebody's head is in front of them.
      const laid = v.wall(v.grid[y + 1]?.[x] ?? '#');
      const p = toPage([(x + 0.5) * T, F0 + (laid ? rise(v, x, y) + 0.24 : 1.0) * T, (y + (laid ? 0.72 : 1.08)) * T + Z0]);
      if (v.who.some((w) => abs(w.x - x) < 0.8 && w.y - y > 0.2 && w.y - y < 0.95)) continue;
      const L = min(1, v.light[y * wide + x] + 0.25);
      const col = tag.read ? (tag.let ? mul(C.plum, 0.4) : C.black) : mul(C.black, 1);
      for (const s of [0, 1]) g.letter(p[0] + (s * 9 - 4.5) * CLOSE, p[1], 10.5 * CLOSE, s ? tag.b : tag.a, tag.read ? col : mul(C.paper, 0.9 * L), 0, 0.95);
    }

  if (v.drowned) {
    // Breath going up from whoever still has it, and what the lantern finds hanging in the water.
    const [px, py] = toPage([sx, F0 + 0.42, sz]);
    for (let n = 0; n < 9; n++) {
      const u = (v.t * 0.33 + n * 0.137) % 1;
      g.letter(px + 6 + sin(v.t * 2 + n * 1.9) * (3 + u * 7) * CLOSE, py - u * 78 * CLOSE, (5 + 4 * u + (n % 3)) * CLOSE, n % 2 ? 'o' : '.', mul(C.frost, 0.75 * sin(PI * min(1, u * 1.2))));
    }
    const span = v.reach * 24 * CLOSE;
    const [lx, ly] = toPage([cxs * T, F0 + 0.2, cys * T + Z0]);
    for (let n = 0; n < 46; n++) {
      const wx = ((rnd(n, 1) * 2400 + sin(v.t * 0.31 + n) * 16 - CAM.x * 100 * 0.94) % 960 + 960) % 960;
      const wy = ((rnd(n, 2) * 900 + v.t * (3 + rnd(n, 3) * 5) - v.camY * 17) % 390 + 390) % 390 + 27;
      const d = hypot(wx - lx, (wy - ly) * 1.25) / span;
      if (d > 1) continue;
      g.letter(wx, wy, 4 + rnd(n, 5) * 4, n % 5 ? '.' : '~', mul(C.sage, 0.55 * (1 - d)), sin(v.t * 0.5 + n));
    }
  }
  if (lamp) {
    const [px, py] = toPage(lamp.p);
    g.disc(px, py, 58 * CLOSE * breath, mul(v.drowned ? mixc(C.gold, C.sage, 0.5) : C.gold, 0.2 * power * breath));
  }
}

/** The great wheel, turning while the lines are fed. */
function wheel(m: Mesh, v: UnderView, x: number): void {
  const y = v.grid.findIndex((r) => r[x] === 'W');
  const g = new Fig(m, nolights, [(x + 1) * T, F0, (y + 0.5) * T + Z0], T, 1, 0, SPACE);
  const a0 = v.cut ? 0.2 : v.t * 0.55;
  const c = v.drowned ? mixc(C.brass, C.teal, 0.35) : mixc(C.brass, C.gold, 0.35);
  const lit = mul(c, 0.8);
  const R = 0.92;
  const rim: P3[] = [];
  for (let i = 0; i <= 20; i++) rim.push([cos((i / 20) * PI * 2) * R, 1.05 + sin((i / 20) * PI * 2) * R, 0.1]);
  g.tube([[0, 0, -0.1], [0, 1.05, -0.1]], [0.12, 0.09], { c: mul(C.dust, 0.6), mat: MAT.metal, seg: 8 });
  g.tube(rim, [0.075], { c: lit, mat: MAT.metal, seg: 7 }, false);
  for (let i = 0; i < 6; i++) {
    const a = a0 + (i / 6) * PI * 2;
    g.rod([[0, 1.05, 0.1], [cos(a) * (R + 0.14), 1.05 + sin(a) * (R + 0.14), 0.1]], 0.05, { c: lit, mat: MAT.metal });
    g.ball([cos(a) * (R + 0.16), 1.05 + sin(a) * (R + 0.16), 0.1], 0.075, { c: mul(C.gold, 0.9), mat: MAT.metal, seg: 6 });
  }
  g.ball([0, 1.05, 0.14], 0.17, { c: mul(C.gold, 0.9), mat: MAT.metal, seg: 9 });
}

/** The third wick-man, asleep against nothing, knees up, his wick burning low. */
function corin(gl: LitGL, lights: PointLight[], v: UnderView, x: number, y: number): void {
  const g = new Fig(gl.dyn, lights, [(x + 0.5) * T, F0, (y + 0.75) * T + Z0], SERA / 1.86, 1, 0.75, 0.1);
  const b = sin(v.t * 1.1) * 0.012;
  const coat = mul(mixc(C.dust, C.lilac, 0.3), 0.8);
  g.tube([[-0.12, 0.02, 0], [-0.13, 0.3, 0], [-0.06, 0.62 + b, 0], [0.02, 0.82 + b, 0]], [[0.3, 0.32], [0.24, 0.28], [0.19, 0.24], [0.08, 0.1]], { c: coat, mat: MAT.coat, fold: 0.1, folds: 7, seg: 16 });
  for (const s of [-1, 1]) {
    g.tube([[-0.02, 0.16, s * 0.14], [0.36, 0.52, s * 0.13], [0.44, 0.06, s * 0.13]], [0.12, 0.1, 0.09], { c: mul(coat, 0.85), mat: MAT.coat, seg: 9 });
    g.ball([0.52, 0.05, s * 0.13], [0.14, 0.06, 0.07], { c: C.slate, mat: MAT.coat, seg: 7 });
    g.tube([[0, 0.7 + b, s * 0.2], [0.2, 0.5, s * 0.24], [0.4, 0.55, s * 0.06]], [0.075, 0.07, 0.06], { c: coat, mat: MAT.coat, seg: 8 });
  }
  g.ball([0.13, 0.95 + b, 0], [0.13, 0.19, 0.13], { c: mul(C.paper, 0.85), mat: MAT.wax, seg: 12, glow: 0.1 });
  g.rod([[0.16, 1.12 + b, 0], [0.17, 1.18 + b, 0]], 0.012, { c: C.ink, mat: MAT.cloth });
  g.air = 0.05;
  const n = lights.length;
  g.flame([0.17, 1.15 + b, 0], 0.15, v.t, 3, 0.35, 0.7);
  if (lights.length > n) lights[n].r = 0.3;
}

const still = { mesh: new Mesh() };
/** Draw it under the page. The caller leaves rows 3 to 45 clear. */
export function drawUnder(v: UnderView): void {
  const f = CAM.f;
  const d = CAM.d;
  const X = (v.camX + 20) * T;
  CAM.f = LENS;
  CAM.d = (v.camY + 10.5) * T + Z0 + FAR;
  try {
    lit.start();
    lit.model({
      key: 'under', hz: 225 - (LENS * HIGH) / FAR, h: HIGH + F0,
      build: () => still,
      live: (g, lights) => live(g, lights, v),
      // (Asked for as the page's x that nothing lies at: the camera goes along the tunnels, not the tunnels past it.)
      x: 480 - (X * LENS) / CAM.d,
      air: { sunDir: [0.2, 0.9, 0.4], sun: [0.05, 0.06, 0.09], amb: v.drowned ? [0.44, 0.56, 0.56] : [0.52, 0.5, 0.54], fog: [0.02, 0.022, 0.03], fogK: 0, matteK: 1, tint: [1, 1, 1] },
      // (Drowned, there is no oil lying in the channel to shine.)
      ground: v.drowned ? { kind: GROUND.earth, a: C.black, b: C.black, wet: 0 } : { kind: GROUND.water, a: [0.42, 0.23, 0.07], b: [0.3, 0.2, 0.1], wet: 1 },
      t: v.t, wind: 0, heads: true,
    });
  } finally {
    CAM.f = f;
    CAM.d = d;
  }
}
