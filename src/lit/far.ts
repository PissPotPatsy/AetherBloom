// The far country, for the lit look: what the world map says lies behind a fight, looked at from a man's height and
// laid out dot by dot on the sheet hung at the horizon. Every ridge has its own hard edge and its own share of the
// haze, so the near ones stand in front of the far ones and nothing is seen through them. (Print keeps vista.ts's own
// painting of the same land. This is made from the same heights, roofs and landmarks, and faces the same way.)
//
// Nothing close by is on it: what stands within a cell or two of the fight is built (place.ts).

import { looksOut, type Vista } from '../backdrops';
import type { Steps } from './shelf';
import { WORLD_H, WORLD_W, landHeight } from '../world';
import { FACINGS, M, Mark, TURN, facingFor, marksFor, seaLevel, surface, terrainGrid, viewDistance, warmth } from '../vista';
import { RGB } from './gl';
import { C, mixc, mul } from './body';
import { AIR } from './place';

const W = 320;
const H = 152;
/** The row eye level is on; under it is the flat land between the horizon and where the built ground stops. */
const EYE = 107;
/** Rows to a unit of height, and columns to a unit across, one cell away. */
const UP = 1500;
const ACROSS = 160;
/** How far up the sheet the land may ever come: the higher it goes the harder it is pressed down. */
const MOST = 86;

const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number): number => {
  const k = c01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
function hsh(a: number, b: number, c = 0): number {
  let h = (Math.floor(a) * 374761393 + Math.floor(b) * 668265263 + Math.floor(c) * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Noise with no steps in it. */
function drift(x: number, y: number, s: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = x - x0;
  const v = y - y0;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  return (hsh(x0, y0, s) * (1 - a) + hsh(x0 + 1, y0, s) * a) * (1 - b) + (hsh(x0, y0 + 1, s) * (1 - a) + hsh(x0 + 1, y0 + 1, s) * a) * b;
}
/** The lie of the land, worked out once at every eighth of a cell anyone has looked at, and read off between. */
const GX = (WORLD_W + 2) * 8;
const lay = new Float32Array(GX * (WORLD_H + 2) * 8).fill(-1);
const spot = (i: number, j: number): number => {
  const k = j * GX + i;
  return lay[k] >= 0 ? lay[k] : (lay[k] = landHeight(i / 8 - 1, j / 8 - 1));
};
function land(x: number, y: number): number {
  const u = Math.max(0, Math.min(GX - 2, (x + 1) * 8));
  const v = Math.max(0, Math.min((WORLD_H + 2) * 8 - 2, (y + 1) * 8));
  const i = Math.floor(u);
  const j = Math.floor(v);
  const a = u - i;
  const b = v - j;
  return (spot(i, j) * (1 - a) + spot(i + 1, j) * a) * (1 - b) + (spot(i, j + 1) * (1 - a) + spot(i + 1, j + 1) * a) * b;
}
const row = (up: number): number => EYE - (up > 0 ? MOST * Math.tanh(up / MOST) : up);

/** What each kind of ground is the colour of, before the light and the haze have had it. */
function body(m: M): RGB {
  switch (m) {
    case M.Water: return mixc(C.slate, C.teal, 0.35);
    case M.GlassWater: return mixc(C.slate, C.lilac, 0.4);
    case M.Ink: return mul(C.slate, 0.35);
    case M.Street: return mixc(C.slate, C.dust, 0.4);
    case M.Field: return mul(mixc(C.sage, C.brass, 0.25), 0.62);
    case M.Moor: return mixc(C.plum, C.dust, 0.35);
    case M.Salt: return mul(C.bone, 0.85);
    case M.GlassGround: return mul(C.lilac, 0.75);
    case M.Marsh: return mul(mixc(C.teal, C.sage, 0.3), 0.6);
    case M.Hill: return mul(mixc(C.teal, C.sage, 0.5), 0.6);
    case M.Shore: return mul(mixc(C.bone, C.brass, 0.4), 0.7);
    case M.Scorch: return mixc(C.plum, C.ember, 0.2);
    case M.Rock: return mul(C.dust, 0.8);
    case M.Roof: return mul(mixc(C.plum, C.slate, 0.6), 0.9);
    case M.Canopy: return mul(mixc(C.teal, C.slate, 0.4), 0.55);
    case M.Glass: return mul(C.frost, 0.85);
    case M.Tank: return mul(C.brass, 0.5);
    case M.Reeds: return mul(C.sage, 0.5);
    case M.Stacks: return mixc(C.slate, C.lilac, 0.25);
    case M.Hedge: return mul(C.teal, 0.4);
    case M.Ruin: return mul(mixc(C.plum, C.slate, 0.7), 0.7);
    case M.Board: return mul(C.brass, 0.45);
    default: return C.lilac;
  }
}

/** The sky's colours from the top of it to the horizon, away from the sun and toward it. */
const SKY: Record<Vista['light'], { cold: RGB[]; warm: RGB[] }> = {
  night: { cold: [mul(C.ink, 0.7), mul(C.panel, 1.1), mixc(C.panel, C.slate, 0.55)], warm: [mul(C.ink, 0.7), mul(C.panel, 1.1), mixc(C.panel, C.slate, 0.55)] },
  dusk: { cold: [C.ink, mixc(C.panel, C.plum, 0.18), mixc(C.panel, C.plum, 0.6)], warm: [mul(C.panel, 1.2), mixc(C.plum, C.panel, 0.3), mixc(C.rose, C.ember, 0.45)] },
  dawn: { cold: [mixc(C.slate, C.panel, 0.3), mixc(C.slate, C.lilac, 0.5), mixc(C.lilac, C.frost, 0.5)], warm: [mixc(C.slate, C.panel, 0.2), mixc(C.lilac, C.rose, 0.45), mixc(C.rose, C.gold, 0.6)] },
  day: { cold: [mul(C.frost, 0.62), mixc(C.frost, C.bone, 0.45), mul(C.bone, 0.95)], warm: [mul(C.frost, 0.62), mixc(C.frost, C.bone, 0.45), mul(C.bone, 0.95)] },
};
const ramp = (l: RGB[], k: number): RGB => (k < 0.55 ? mixc(l[0], l[1], k / 0.55) : mixc(l[1], l[2], (k - 0.55) / 0.45));

/** What is painted, dot by dot, front to back or back to front, and how far off each dot is. */
class Sheet {
  readonly c = new Float32Array(W * H * 3);
  /** How much of the dot is something other than sky. */
  readonly solid = new Float32Array(W * H);
  readonly z = new Float32Array(W * H).fill(1e9);

  over(i: number, c: RGB, k: number, z?: number): void {
    for (let q = 0; q < 3; q++) this.c[i * 3 + q] += (c[q] - this.c[i * 3 + q]) * k;
    if (z === undefined) return;
    this.solid[i] += (1 - this.solid[i]) * k;
    if (k > 0.5) this.z[i] = z;
  }
  /** Fill a shape (in dots) behind whatever is nearer than `z`. Its edges are soft by no more than a dot. */
  shape(x0: number, y0: number, x1: number, y1: number, z: number, inside: (x: number, y: number) => boolean, c: (x: number, y: number) => RGB): void {
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) {
        const i = y * W + x;
        if (this.z[i] < z) continue;
        let n = 0;
        for (let q = 0; q < 6; q++) if (inside(x + ((q % 3) + 0.5) / 3, y + ((q > 2 ? 1 : 0) + 0.5) / 2)) n++;
        if (n) this.over(i, c(x + 0.5, y + 0.5), n / 6, z);
      }
  }
  /** Light, on top of whatever is there; it is hidden by nearer things. */
  glow(x: number, y: number, r: number, c: RGB, z: number): void {
    for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(H - 1, y + r); yy++)
      for (let xx = Math.max(0, Math.floor(x - r / 2)); xx <= Math.min(W - 1, x + r / 2); xx++) {
        const d = Math.hypot((xx + 0.5 - x) * 2, yy + 0.5 - y) / r;
        const i = yy * W + xx;
        if (d >= 1 || this.z[i] < z) continue;
        const k = (1 - d) ** 2;
        for (let q = 0; q < 3; q++) this.c[i * 3 + q] += c[q] * k;
      }
  }
}

export interface Far {
  key: string;
  rgba: Uint8Array;
}
const kept: Far[] = [];

const farKey = (v: Vista): string => `${v.cell.x},${v.cell.y},${v.act >= 4 ? 4 : v.act >= 3 ? 3 : 1},${v.light},${Math.round(v.outside.fog * 6)},${Math.round(v.outside.rain * 4)},${facingFor(v)}`;

/** The sheet for a view, or null where there is none (indoors, underground). Made once and kept, and a piece at a time. */
export function* farCountry(v: Vista): Steps<Far | null> {
  if (!looksOut(v)) return null;
  const key = farKey(v);
  let f = kept.find((q) => q.key === key);
  if (!f) {
    f = { key, rgba: yield* paint(v) };
    kept.unshift(f);
    if (kept.length > 4) kept.pop();
  }
  return f;
}

function* paint(v: Vista): Steps<Uint8Array> {
  const s = new Sheet();
  const { cell, light, act } = v;
  const { fog, rain } = v.outside;
  const dark = light === 'night' || light === 'dusk';
  const cloud = Math.min(1, rain * 1.1 + fog * 0.5);
  const air = AIR[light];
  const warm = light === 'dawn' ? warmth(v, 90) : light === 'dusk' ? warmth(v, 270) : 0;
  // The side the light is on (gl.ts, sunDir), so a hill is lit from where the fighters are.
  const side = Math.sign(air.sunDir[0]);

  // ---- the sky
  const grey = mul(light === 'day' ? mixc(C.dust, C.frost, 0.35) : light === 'dawn' ? mixc(C.slate, C.lilac, 0.35) : light === 'dusk' ? mixc(C.panel, C.plum, 0.25) : mixc(C.ink, C.slate, 0.3), 0.8);
  const ink = cell.region === 'inksea';
  const sky = SKY[light];
  const skyAt = (x: number, y: number): RGB => {
    const k = c01(y / EYE);
    // Over the Ink Sea there is no hour: red, up from the edge of it, and black overhead.
    if (ink) return k < 0.55 ? mixc(mul(C.ink, 0.6), mul(C.plum, 0.5), (k / 0.55) ** 1.6) : mixc(mul(C.plum, 0.5), mul(mixc(C.ember, C.rose, 0.35), 0.55), ((k - 0.55) / 0.45) ** 1.2);
    const toward = c01(warm * 1.5 - 0.3) * (0.65 + 0.35 * side * (x / W - 0.5) * 2);
    return mixc(mixc(ramp(sky.cold, k), ramp(sky.warm, k), toward), grey, cloud * (0.9 - 0.45 * k));
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) s.over(y * W + x, skyAt(x + 0.5, y + 0.5), 1);
    if (y % 24 === 23) yield;
  }
  if (dark && cloud < 0.35 && !ink) for (let i = 0; i < 90; i++) {
    const y = hsh(i, cell.seed, 5) ** 1.4 * 84;
    s.over(Math.floor(y) * W + Math.floor(hsh(i, cell.seed, 6) * W), C.bone, (0.16 + 0.5 * hsh(i, cell.seed, 7) ** 3) * (1 - y / 100) * (light === 'dusk' ? 0.6 : 1));
  }
  if (ink) {
    // A red eclipse: a dark disc with a burning rim.
    const ex = 60 + hsh(cell.seed, 1) * 200;
    const ey = 34;
    for (let y = 0; y < 80; y++) for (let x = Math.floor(ex - 36); x < ex + 36; x++) {
      if (x < 0 || x >= W) continue;
      const d = Math.hypot((x + 0.5 - ex) * 3, y + 0.5 - ey);
      const i = y * W + x;
      // (Marked as no part of the sky, or the clouds would go over it.)
      if (d < 40) s.solid[i] = c01((40 - d) / 12);
      if (d < 24.5) s.over(i, mul(C.ink, 0.3), c01(24.5 - d));
      else s.over(i, d < 28 ? mixc(C.paper, C.gold, c01((d - 24.5) / 2)) : mixc(C.gold, C.ember, c01((d - 28) / 6)), d < 28 ? 1 : 0.9 * Math.exp(-(d - 28) / 3) + 0.22 * Math.exp(-(d - 28) / 22));
    }
  }

  // ---- where it is looked at from
  const grid = terrainGrid(act);
  const b = ((FACINGS[facingFor(v)] + TURN) * Math.PI) / 180;
  const fx = Math.sin(b);
  const fy = -Math.cos(b);
  const ex = cell.x + 0.5 - fx * 0.9;
  const ey = cell.y + 0.5 - fy * 0.9;
  const sea = seaLevel(act);
  const at = surface(ex, ey, act, grid, true, land).ground;
  // On a height the eye comes down toward the land in front, or the valley would be out of sight under the ground.
  const lie: number[] = [];
  for (let a = -0.7; a <= 0.71; a += 0.2) for (const d of [4, 7]) lie.push(surface(ex + Math.sin(b + a) * d, ey - Math.cos(b + a) * d, act, grid, true, land).ground);
  lie.sort((m, n) => m - n);
  const eye = Math.max(sea + 0.05, Math.min(at + 0.05, lie[lie.length >> 1] + 0.055));
  const flat = eye - 0.05;
  const far = viewDistance(v);
  const thick = (1 + fog * 5 + rain * 1.2) / (light === 'night' ? 11 : light === 'day' ? 17 : 13);
  // What distance fades into: the sky just over the land there, and low down the mist lying on the flat.
  const mist = ink ? mul(mixc(C.plum, C.ember, 0.45), 0.34) : mul(air.fog, light === 'night' ? 0.62 : light === 'dusk' ? 0.85 : 1.0);
  const lit = light === 'day' ? 1.05 : light === 'dawn' ? 0.72 : light === 'dusk' ? 0.42 : 0.24;
  const tint = mixc([1, 1, 1], air.sun.map((c) => c / Math.max(...air.sun)) as RGB, 0.6);
  const fade = (c: RGB, z: number, x: number, up: number): RGB => {
    const k = 1 - Math.exp(-(z - 1.5) * thick);
    const low = Math.exp(-Math.max(0, up) / 9) * c01(z / 5) * 0.75;
    const hz = mixc(skyAt(x, EYE - 6), mist, 0.45);
    return mixc(mixc(c, hz, c01(k * 0.86)), mist, low);
  };
  const paintOf = (c: RGB, k: number): RGB => [c[0] * tint[0] * k * lit, c[1] * tint[1] * k * lit, c[2] * tint[2] * k * lit];

  // ---- the land, column by column, from here outward
  const steps: number[] = [];
  for (let d = 1.35; d < Math.min(46, far * 1.15); d *= 1.034) steps.push(d);
  const was = new Float32Array(steps.length).fill(NaN);
  const inkOf = new Map<number, RGB>();
  const drawn: Array<[number, number, number, RGB, boolean?]> = [];
  const wall = cell.region === 'edge';
  const shines = new Float32Array(W);
  for (let x = 0; x < W && !wall; x++) {
    if (x % 8 === 7) yield;
    const a = Math.atan((x + 0.5 - W / 2) / ACROSS);
    const dx = Math.sin(b + a);
    const dy = -Math.cos(b + a);
    const ca = Math.cos(a);
    let low = H;
    let ground0 = NaN;
    drawn.length = 0;
    let wallTop = H;
    let wallAt = 0;
    for (let q = 0; q < steps.length; q++) {
      const d = steps[q];
      const px = ex + dx * d;
      const py = ey + dy * d;
      if (px < -0.5 || py < -0.5 || px > WORLD_W + 0.5 || py > WORLD_H + 0.5) break;
      let z = d * ca;
      const sf = surface(px, py, act, grid, z < 3.8, land);
      // (The wall at the end of the world is a straight one, wherever a step happens to land past it.)
      if (sf.mat === M.Edge && dx > 0) z = Math.min(z, ((62 - ex) / dx) * ca);
      // Underfoot it is flat, and level with where the fight stands; the land has its own shape by a few cells off.
      const own = smooth(1.6, 5.5, z);
      const gr = flat + (sf.ground - flat) * own;
      const high = (sf.top - sf.ground) * (sf.mat === M.Canopy || sf.mat === M.Glass ? 0.75 : 1);
      const slope = Number.isNaN(ground0) ? 0 : (sf.ground - ground0) / (d * 0.033);
      const lean = Number.isNaN(was[q]) ? 0 : (sf.ground - was[q]) / (d / ACROSS);
      ground0 = sf.ground;
      was[q] = sf.ground;
      const top = row(((gr + high - eye) * UP) / z);
      if (top >= low - 0.01) continue;
      const stands = high > 0.004;
      const water = sf.mat === M.Water || sf.mat === M.GlassWater || sf.mat === M.Ink;
      let base = inkOf.get(sf.mat);
      if (!base) inkOf.set(sf.mat, (base = body(sf.mat)));
      const edge = sf.mat === M.Edge;
      const blk = stands ? sf.block : 0;
      if (edge) {
        // Light, not land: it is laid over the column afterwards, down to where the sea the fight is on begins.
        if (!shines[x]) { shines[x] = 1 - smooth(5, 10, z); wallAt = z; }
        wallTop = Math.min(wallTop, top);
        continue;
      }
      // The windows of a near house are further apart than a far one's.
      const wide = Math.max(2, Math.round(9 / z));
      const tall = Math.max(4, Math.round(26 / z));
      // A hillside is lit by how it faces the light; a house keeps its own shade of the street's colour.
      const face = water ? 1 : stands ? 0.62 + 0.5 * hsh(blk, 3, 1) : c01(0.72 + slope * 1.1 - side * lean * 1.5) * (0.78 + 0.44 * drift(px * 5, py * 5, 3));
      for (let r = Math.max(0, Math.floor(top)); r < Math.min(H, Math.ceil(low)); r++) {
        const k = Math.min(r + 1, low) - Math.max(r, top);
        if (k <= 0) continue;
        const up = EYE - r - 0.5;
        let c: RGB;
        if (water) c = mixc(paintOf(base, 1.1), skyAt(x, Math.max(0, EYE - (r - EYE) * 1.4)), 0.62 + 0.25 * drift(x * 0.09, r * 1.7, 4));
        else {
          let f = face;
          // Whatever stands is darker toward its foot.
          if (stands) f *= 1.05 - 0.35 * c01((r - top) / Math.max(4, low - top));
          c = paintOf(base, f);
        }
        c = fade(c, z, x, up);
        // Somebody home.
        if (dark && act < 3 && stands && low - top > 4 && (sf.mat === M.Roof || sf.mat === M.Stacks || sf.mat === M.Board) && r > top + 2 && r % tall < tall * 0.4 && x % wide < wide * 0.5 && hsh(blk, r / tall, 90 + x / wide) < (cell.region === 'vell' ? 0.12 : 0.26))
          c = mixc(c, mul(C.gold, 1.05), 0.9 * Math.exp(-z * thick * 0.5));
        drawn.push([r, k, z, c, water]);
      }
      low = top;
      if (low <= 0) break;
    }
    // Laid down from the back, so each dot is shared out rightly where two edges meet in it.
    const cov = new Map<number, number>();
    for (const [r, k, z, c] of drawn) {
      const i = r * W + x;
      const had = cov.get(r) ?? 0;
      if (!had) s.c[i * 3] = s.c[i * 3 + 1] = s.c[i * 3 + 2] = 0;
      for (let q = 0; q < 3; q++) s.c[i * 3 + q] += c[q] * k;
      cov.set(r, had + k);
      if (k > 0.5) s.z[i] = z;
    }
    for (const [r, k] of cov) {
      const i = r * W + x;
      const c = skyAt(x + 0.5, r + 0.5);
      for (let q = 0; q < 3; q++) s.c[i * 3 + q] += c[q] * Math.max(0, 1 - k);
      s.solid[i] = Math.min(1, k);
    }
    // The end of the world, seen from out at sea: light that goes up in folds and is lost in the sky.
    if (shines[x] > 0.01) {
      const front = new Set<number>();
      for (const q of drawn) if (!q[4] && q[2] < wallAt) front.add(q[0]);
      for (let r = Math.max(0, Math.floor(wallTop)); r < H; r++) {
        if (front.has(r)) continue;
        const i = r * W + x;
        const h = c01((r + 0.5 - wallTop) / Math.max(2, EYE - wallTop));
        const fold = 0.35 + 0.65 * drift(x * 0.13 + ey * 2, r * 0.03, 9);
        const k2 = c01(h ** 0.8 * (0.45 + 0.75 * fold)) * shines[x];
        const had: RGB = s.solid[i] > 0 ? [s.c[i * 3], s.c[i * 3 + 1], s.c[i * 3 + 2]] : skyAt(x, r);
        const c = mixc(had, mixc(C.lilac, C.paper, 0.25 + 0.6 * h * fold), k2);
        for (let q = 0; q < 3; q++) s.c[i * 3 + q] = c[q];
        s.solid[i] = Math.max(s.solid[i], k2);
      }
    }
  }

  yield;
  // ---- the landmarks, far to near, each behind whatever stands in front of it
  if (!wall) {
    const ms: Array<[Mark, number, number]> = [];
    for (const m of marksFor(act)) {
      const dx = m.x - ex;
      const dy = m.y - ey;
      const z = dx * fx + dy * fy;
      if (z < 2.6 || z > Math.min(46, far * 1.1) || (Math.floor(m.x) === cell.x && Math.floor(m.y) === cell.y)) continue;
      const x = W / 2 + (ACROSS * (-dx * fy + dy * fx)) / z;
      const w = (m.w * ACROSS) / z;
      if (x > -w && x < W + w) ms.push([m, z, x]);
    }
    ms.sort((m, n) => n[1] - m[1]);
    for (const [m, z, x] of ms) {
      const g = flat + (Math.max(surface(m.x, m.y, act, grid, true, land).ground, sea) - flat) * smooth(1.6, 5.5, z);
      const foot = ((g - eye) * UP) / z;
      const y1 = row(foot);
      // (Thin things are given a little more height than is due to them, or they would be lost.)
      const slim = m.kind === 'kiln' ? 1.9 : m.w < 0.6 ? 1.45 : 1.15;
      const y0 = row(foot + (m.h * slim * UP) / z);
      landmark(s, m, x, y0, y1, Math.max(1.2, (m.w * (m.kind === 'motherpane' ? 0.55 : m.kind === 'kiln' ? 0.42 : 1) * ACROSS) / z), z, { dark, act, light, wind: v.outside.wind, tint: (c, k, up) => fade(paintOf(c, k), z, x, up), far: Math.exp(-(z - 1.5) * thick * 0.55), smoke: fade(paintOf(C.bone, 0.55), z + 2, x, 40) });
    }
  } else {
    // The Sea's Edge: a wall of light where the world stops being written, hanging in folds.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const up = c01((EYE + 10 - y) / 110);
      const bend = x * 0.045 + 1.3 * drift(x * 0.016, y * 0.012, 21);
      const fold = Math.abs(Math.sin(bend * 2.2 + cell.seed)) ** 2.4 * 0.6 + drift(x * 0.4, y * 0.02, 22) * 0.4;
      const k = (1 - up) ** 1.7 * (0.5 + 0.7 * fold);
      let c = mixc(mixc(mul(C.plum, 0.4), mul(C.lilac, 0.75), 1 - up), C.paper, Math.min(1, k * 0.95));
      if (hsh(x, y, 23) > 0.9965 - 0.002 * (1 - up)) c = mixc(c, C.paper, 0.8);
      s.over(y * W + x, mul(c, light === 'day' || light === 'dawn' ? 1 : 0.85), 1, 5);
    }
  }

  // Every ridge catches a little light along its top, where it stands clear of what is behind it.
  if (!wall) for (let y = EYE - 1; y > 0; y--) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (s.solid[i] > 0.4 && s.z[i] > 0.5 && s.z[i] < s.z[i - W] * 0.8) for (let q = 0; q < 3; q++) s.c[i * 3 + q] = Math.min(1, s.c[i * 3 + q] * 1.35 + 0.006);
  }

  // The nearest land runs into the ground the fight is on: the same haze, by the bottom row.
  const wet = ['sea', 'shallows', 'reef', 'inksea', 'river'].includes(cell.terrain);
  const near = mul(mist, light === 'night' ? 0.8 : wet ? 0.6 : 0.5);
  if (!wall) for (let y = EYE + 3; y < H; y++) for (let x = 0; x < W; x++) s.over(y * W + x, near, (0.9 - 0.65 * shines[x]) * smooth(EYE + 3, H - 5, y));

  // (It is printed in letters with dark between them: a little over what it should come out as.)
  // (A picture that looks higher than the sheet goes draws its top edge on up: nothing in that edge but sky.)
  for (let q = 0; q < 3; q++) {
    const v = [0, 1, 2, 3].flatMap((y) => Array.from({ length: W }, (_, x) => s.c[(y * W + x) * 3 + q])).sort((a, b) => a - b);
    const cap = v[Math.floor(v.length * 0.9)] * 1.05;
    for (let i = 0; i < W * 4; i++) s.c[i * 3 + q] = Math.min(cap, s.c[i * 3 + q]);
  }
  const print = light === 'day' ? 1.4 : light === 'dawn' ? 1.35 : 1.3;
  const out = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    for (let q = 0; q < 3; q++) out[i * 4 + q] = Math.round(255 * c01(s.c[i * 3 + q] * print));
    out[i * 4 + 3] = Math.round(255 * (1 - s.solid[i]));
  }
  return out;
}

interface Hand {
  dark: boolean;
  act: number;
  light: Vista['light'];
  wind: number;
  tint: (c: RGB, k: number, up: number) => RGB;
  /** How much of a light gets here through the haze. */
  far: number;
  smoke: RGB;
}

/** One landmark: `x` its middle, `y0` its top, `y1` its foot, `w` its width, all in dots. */
function landmark(s: Sheet, m: Mark, x: number, y0: number, y1: number, w: number, z: number, h: Hand): void {
  const tall = Math.max(1, y1 - y0);
  const stoneC = mul(mixc(C.slate, C.dust, 0.45), 1);
  /** Lit down one side and dark down the other: a thing with a back to it. */
  const round = (c: RGB, cx: number, half: number) => (xx: number, yy: number): RGB => h.tint(c, 1.0 - 0.45 * c01(((xx - cx) / half) * 0.5 + 0.5) - 0.12 * c01((yy - y0) / tall), 107 - yy);
  const box = (cx: number, half: number, a: number, b: number, c: RGB): void => s.shape(cx - half, a, cx + half, b, z, (xx, yy) => Math.abs(xx - cx) <= half && yy >= a && yy <= b, round(c, cx, half));
  /** Narrowing upward, straight-sided. */
  const cone = (cx: number, half: number, a: number, b: number, c: RGB, top = 0): void => s.shape(cx - half, a, cx + half, b, z, (xx, yy) => yy >= a && yy <= b && Math.abs(xx - cx) <= half * (top + (1 - top) * ((yy - a) / (b - a))), round(c, cx, half));
  const dome = (cx: number, half: number, a: number, b: number, c: RGB): void => s.shape(cx - half, a, cx + half, b, z, (xx, yy) => yy >= a && yy <= b && ((xx - cx) / half) ** 2 + ((b - yy) / (b - a)) ** 2 <= 1, round(c, cx, half));
  const lamp = (cx: number, cy: number, r: number, c = C.gold): void => {
    if (h.dark) s.glow(cx, cy, Math.max(1.6, r), mul(c, 0.9 * h.far), z - 0.01);
  };
  const plume = (cx: number, cy: number, size: number): void => {
    for (let i = 0; i < 26; i++) {
      const k = i / 26;
      const yy = cy - k * 34 * Math.min(1, size / 6);
      const xx = cx + (h.wind || 0.2) * k * k * 34 + Math.sin(k * 7) * 0.8;
      const r = 1 + k * size;
      for (let q = Math.max(0, Math.floor(yy - r)); q <= Math.min(H - 1, yy + r); q++) for (let p = Math.max(0, Math.floor(xx - r / 2)); p <= Math.min(W - 1, xx + r / 2); p++) {
        const d = Math.hypot((p + 0.5 - xx) * 2, q + 0.5 - yy) / r;
        if (d < 1 && s.z[q * W + p] >= z) s.over(q * W + p, h.smoke, 0.13 * (1 - d) * (1 - k * 0.7));
      }
    }
  };
  switch (m.kind) {
    case 'clock':
      box(x, w * 0.24, y0 + tall * 0.14, y1, stoneC);
      box(x, w * 0.3, y0 + tall * 0.13, y0 + tall * 0.17, stoneC);
      cone(x, w * 0.27, y0 - tall * 0.04, y0 + tall * 0.13, mul(C.plum, 0.7));
      // Its face, stopped at the hour the lamps went out.
      if (w > 7) dome(x, w * 0.14, y0 + tall * 0.2, y0 + tall * 0.29, C.bone);
      if (w > 7) s.shape(x - w * 0.14, y0 + tall * 0.29, x + w * 0.14, y0 + tall * 0.38, z, (xx, yy) => ((xx - x) / (w * 0.14)) ** 2 + ((yy - y0 - tall * 0.29) / (tall * 0.09)) ** 2 <= 1, round(C.bone, x, w * 0.14));
      break;
    case 'court':
    case 'choir': {
      const c = m.kind === 'choir' ? mixc(stoneC, C.lilac, 0.25) : stoneC;
      box(x, w * 0.36, y0 + tall * 0.46, y1, c);
      cone(x, w * 0.36, y0 + tall * 0.28, y0 + tall * 0.46, mul(C.plum, 0.6), 0.55);
      for (const q of [-1, 1]) {
        box(x + q * w * 0.4, w * 0.1, y0 + tall * 0.18, y1, c);
        cone(x + q * w * 0.4, w * 0.1, y0 - tall * 0.04, y0 + tall * 0.18, mul(C.plum, 0.7));
      }
      // The rose window.
      if (h.dark || m.kind === 'choir') s.glow(x, y0 + tall * 0.66, Math.max(2, tall * 0.2), mul(m.kind === 'choir' ? mixc(C.rose, C.paper, 0.4) : C.lilac, 0.75 * h.far), z - 0.01);
      break;
    }
    case 'hall':
      box(x, w * 0.44, y0 + tall * 0.45, y1, stoneC);
      cone(x, w * 0.5, y0, y0 + tall * 0.45, mul(C.plum, 0.65), 0.5);
      if (h.act < 3) for (const q of [-0.25, 0, 0.25]) lamp(x + q * w, y0 + tall * 0.7, tall * 0.12);
      break;
    case 'tollhouse':
      for (const q of [-0.4, -0.13, 0.13, 0.4]) box(x + q * w, Math.max(0.5, w * 0.022), y0 + tall * 0.6, y1, mul(C.brass, 0.4));
      box(x, w * 0.46, y0 + tall * 0.3, y0 + tall * 0.64, mul(mixc(C.brass, C.slate, 0.5), 0.6));
      cone(x, w * 0.55, y0, y0 + tall * 0.32, mul(C.plum, 0.6), 0.45);
      lamp(x, y0 + tall * 0.47, tall * 0.14);
      break;
    case 'watchtower':
      cone(x, w * 0.4, y0 + tall * 0.2, y1, stoneC, 0.7);
      box(x, w * 0.42, y0 + tall * 0.12, y0 + tall * 0.22, stoneC);
      if (h.dark) {
        lamp(x, y0 + tall * 0.08, Math.max(3, tall * 0.2), C.ember);
        lamp(x, y0 + tall * 0.08, Math.max(1.6, tall * 0.08));
      }
      break;
    case 'kiln': {
      const brick = mul(mixc(C.rose, C.plum, 0.5), 0.75);
      dome(x, w * 0.5, y0 + tall * 0.06, y1, brick);
      box(x, w * 0.1, y0 - tall * 0.06, y0 + tall * 0.12, brick);
      const mouth = tall * 0.3;
      s.shape(x - w * 0.12, y1 - mouth, x + w * 0.12, y1, z, (xx, yy) => ((xx - x) / (w * 0.1)) ** 2 + ((y1 - yy) / mouth) ** 2 <= 1, (_x, yy) => mixc(h.tint(C.ember, 1, 107 - yy), mixc(C.ember, C.gold, 0.4), 0.75 * h.far));
      if (h.dark) s.glow(x, y1 - mouth * 0.4, mouth * 1.8, mul(C.ember, 0.5 * h.far), z - 0.01);
      plume(x, y0 - tall * 0.05, Math.min(16, w * 0.35));
      break;
    }
    case 'everbell': {
      const wood = mul(C.brass, 0.5);
      for (const q of [-0.4, 0.4]) box(x + q * w, Math.max(0.6, w * 0.05), y0, y1, wood);
      box(x, w * 0.48, y0, y0 + Math.max(1, tall * 0.07), wood);
      const a = y0 + tall * 0.12;
      const b = y0 + tall * 0.72;
      s.shape(x - w * 0.3, a, x + w * 0.3, b, z, (xx, yy) => {
        const k = (yy - a) / (b - a);
        return k >= 0 && k <= 1 && Math.abs(xx - x) <= w * (0.1 + 0.08 * Math.sin(Math.min(1, k * 1.6) * 1.57) + 0.1 * k ** 4);
      }, (xx, yy) => mixc(round(mul(C.gold, 0.85), x, w * 0.3)(xx, yy), C.gold, h.dark ? 0.12 : 0.05));
      break;
    }
    case 'motherpane': {
      // One tree of glass far bigger than the rest, its boughs going up and out, and light in the panes.
      const c = mixc(C.frost, C.lilac, 0.35);
      cone(x, Math.max(0.7, w * 0.05), y0 + tall * 0.2, y1, mul(C.lilac, 0.8), 0.3);
      for (let i = 0; i < 15; i++) {
        const q = (i / 14 - 0.5) * 2;
        const L = 1 - 0.35 * Math.abs(q) - 0.18 * hsh(i, m.seed, 2);
        const tx = x + q * w * 0.5;
        const ty = y1 - tall * (0.32 + 0.68 * L);
        const bx = x + q * w * 0.06;
        const by = y1 - tall * (0.3 + 0.25 * (1 - Math.abs(q)));
        // Each a long pane, sharp at both ends.
        s.shape(Math.min(tx, bx) - 2, ty, Math.max(tx, bx) + 2, by, z, (xx, yy) => {
          const k = (by - yy) / (by - ty);
          return k >= 0 && k <= 1 && Math.abs(xx - bx - (tx - bx) * k) <= w * 0.05 * Math.sin(Math.min(1, k * 1.35) * Math.PI) ** 0.7 + 0.12;
        }, (xx, yy) => mixc(h.tint(c, 0.75 + 0.5 * hsh(i, 1, m.seed) - 0.3 * c01((xx - x) / w + 0.5), 107 - yy), C.paper, (h.dark ? 0.06 : 0.14) * h.far));
      }
      break;
    }
    case 'stacks':
      box(x, w * 0.5, y0 + tall * 0.34, y1, mixc(C.slate, C.plum, 0.3));
      for (let i = 0; i < 5; i++) dome(x + (i - 2) * w * 0.2, w * 0.1, y0, y0 + tall * 0.36, mul(C.frost, 0.7));
      if (h.act < 3) for (let i = 0; i < 9; i++) if (hsh(i, m.seed, 4) > 0.4) lamp(x + (i - 4) * w * 0.105, y0 + tall * 0.55, Math.max(1.4, tall * 0.05));
      break;
    case 'pump': {
      cone(x, w * 0.24, y0, y1, mul(C.bone, 0.5), 0.2);
      const R = tall * 0.42;
      for (let i = 0; i < 4; i++) {
        const q = 0.5 + (i * Math.PI) / 2;
        const ux = Math.cos(q);
        const uy = Math.sin(q);
        s.shape(x - R, y0 - R, x + R, y0 + R, z, (xx, yy) => {
          const px = (xx - x) * 3;
          const py = yy - y0;
          const k = (px * ux + py * uy) / R;
          return k > 0.12 && k < 1 && Math.abs(-px * uy + py * ux) < R * 0.13 * (0.4 + k);
        }, round(C.bone, x, R));
      }
      break;
    }
    case 'still':
      for (let i = 0; i < 5; i++) cone(x + (i - 2) * w * 0.2, w * 0.06, y0 + tall * 0.25 * Math.abs(i - 2), y1, C.bone, 0.5);
      break;
    case 'shoal':
      dome(x, w * 0.5, y0, y1, mul(C.dust, 0.6));
      break;
    case 'spireWreck':
      // Where the Clock Tower stood: its top, leaning out of the water.
      s.shape(x - w, y0, x + w, y1, z, (xx, yy) => {
        const k = (y1 - yy) / tall;
        return k >= 0 && k <= 1 && Math.abs(xx - x - k * w * 0.35) <= w * 0.24 * (k < 0.55 ? 1 : (1 - k) / 0.45);
      }, round(stoneC, x, w * 0.4));
      break;
    case 'bell':
    case 'church':
    case 'spire': {
      const hw = Math.max(0.8, w * 0.42);
      const cap = m.kind === 'bell' ? 0.24 : m.kind === 'church' ? 0.42 : 0.4;
      if (m.kind === 'church') {
        box(x + hw * 2.2, hw * 2, y1 - tall * 0.34, y1, stoneC);
        cone(x + hw * 2.2, hw * 2.3, y1 - tall * 0.52, y1 - tall * 0.34, mul(C.plum, 0.6), 0.6);
      }
      box(x, hw, y0 + tall * cap, y1, stoneC);
      cone(x, hw * 1.15, y0, y0 + tall * cap, mul(C.plum, 0.65));
      if (m.kind === 'bell' && hw > 2) s.shape(x - hw * 0.5, y0 + tall * 0.3, x + hw * 0.5, y0 + tall * 0.46, z, (xx) => Math.abs(xx - x) <= hw * 0.5, (_x, yy) => h.tint(mixc(C.ink, C.brass, 0.25), 0.7, 107 - yy));
      if (m.kind === 'church') lamp(x, y1 - tall * 0.3, tall * 0.1);
      break;
    }
    case 'shard':
      s.shape(x - w, y0, x + w, y1, z, (xx, yy) => {
        const k = (y1 - yy) / tall;
        return k >= 0 && k <= 1 && xx - x > -w * 0.5 + k * w * 0.7 && xx - x < w * 0.5 - k * k * w * 0.1;
      }, round(mul(C.brass, 0.8), x, w * 0.5));
      break;
    case 'stones':
      for (let i = 0; i < 4 + (m.seed % 3); i++) {
        const q = (hsh(i, m.seed, 8) - 0.5) * w;
        const t = tall * (0.55 + 0.45 * hsh(i, m.seed, 9));
        cone(x + q, Math.max(0.5, tall * 0.06), y1 - t, y1, C.dust, 0.55);
      }
      break;
    case 'chimney':
      cone(x, Math.max(0.7, w * 0.4), y0, y1, mul(C.rose, 0.45), 0.6);
      plume(x, y0, Math.min(9, 2 + w * 0.5));
      break;
    case 'barrow':
      dome(x, w * 0.5, y0, y1, mul(C.plum, 0.7));
      break;
  }
}
