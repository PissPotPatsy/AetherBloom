// Vell, small enough to lean over: the map of Act I as a model on a table by night. Nothing here is drawn from above;
// it is built, house by house, on a slab of land with the river cut through it, and looked down on. Every district is
// where the map has always had it, and has its own thing standing in it. The numbers are metres, on the table.

import { atOnce, type Steps } from './shelf';
import type { MapNode } from '../art';
import type { Model } from './index';
import { LitGL, MAT, Mesh, P3, PointLight, RGB, groundAt, toPage } from './gl';
import { C, Fig, mixc, mul } from './body';
import { TAU, frac, hoop, lerp, rnd, smooth, snug } from './cast3';
import { GROUND } from './ground';

const { sin, cos, max, min, abs, hypot, atan2, sqrt, round, floor, PI } = Math;

/** The eye: high over the table and looking down it at about forty-five degrees, uprights upright. */
const HZ = -919;
const EYE = 14;
/** The part of the page the map has (px). */
const PAGE = { x0: -26, x1: 640, y0: 6, y1: 566 };
/** How far the land stands out of the river. */
const BANK = 0.1;

/** Where the Lethe-Vell runs: a row for each column, as on the printed map (art.ts). */
export const riverRow = (c: number): number => 8 + c * 0.42 + sin(c / 9) * 4;
const riverAt = (px: number): number => (riverRow(px / 6) + 0.5) * 9;
const riverSlope = (px: number): number => (riverAt(px + 6) - riverAt(px - 6)) / 12;
/** Half as wide as this, in pixels: it broadens as it goes down to the sea. */
const riverHalf = (px: number): number => 23 + px * 0.022;

type Pt = [number, number];
const seg = (x: number, y: number, a: Pt, b: Pt): number => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const k = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return hypot(x - a[0] - dx * k, y - a[1] - dy * k);
};

/** The cuts that lead off the river: into the drowned quarter, and up behind the market. */
const canals = (court: Pt): Array<{ a: Pt; b: Pt; w: number }> => [
  { a: [court[0] + 62, court[1] + 10], b: [court[0] + 84, riverAt(court[0] + 84)], w: 8 },
  { a: [262, riverAt(262)], b: [228, 420], w: 7 },
  { a: [228, 420], b: [262, 580], w: 7 },
];
/** The middle of what stands in each district: a little above its name. */
const heart = (n: MapNode): Pt => [n.x * 6 + 3, n.y * 9 + 9];

/** How far from the water a spot on the page is, in pixels: below nothing, in it. */
function shoreOf(court: Pt): (px: number, py: number) => number {
  const cuts = canals(court);
  return (px, py) => {
    const s = riverSlope(px);
    let f = abs(py - riverAt(px)) / sqrt(1 + s * s) - riverHalf(px);
    const e = hypot((px - court[0]) / 74, (py - court[1] + 8) / 42);
    f = min(f, (e - 1) * 46);
    for (const c of cuts) f = min(f, seg(px, py, c.a, c.b) - c.w);
    return f;
  };
}
/** The ground is not flat: two low hills, and the streets go over them. Down to the bank at the water. */
const hill = (px: number, py: number, f: number): number => {
  const h = 0.3 * Math.exp(-(((px - 330) / 120) ** 2) - ((py - 90) / 70) ** 2) + 0.2 * Math.exp(-(((px - 340) / 90) ** 2) - ((py - 440) / 70) ** 2) + 0.14 * Math.exp(-(((px - 40) / 90) ** 2) - ((py - 480) / 80) ** 2);
  return BANK + h * smooth(max(0, min(1, (f - 6) / 40)));
};

interface City {
  mesh: Mesh;
  lamps: Array<PointLight & { seed: number }>;
  /** Chimneys with a fire under them. */
  smoke: P3[];
}

function* build(nodes: MapNode[], paths: Array<[number, number]>): Steps<City> {
  const m = new Mesh();
  const none: PointLight[] = [];
  const lamps: City['lamps'] = [];
  const smoke: P3[] = [];
  const hearts = nodes.map(heart);
  const [ferry, row, oil, clock, court] = hearts;
  const shore = shoreOf(court);
  const spot = (px: number, py: number): P3 => {
    const g = groundAt(px, py);
    g[1] = hill(px, py, shore(px, py));
    return g;
  };
  const isLit = (i: number): boolean => nodes[i].state === 'lit';
  const isLost = (i: number): boolean => nodes[i].state === 'lost';
  const at = (p: P3, yaw = 0, gs = 0.05, k = 1): Fig => new Fig(m, none, p, k, 1, yaw, gs);
  const quad = (a: P3, b: P3, c: P3, d: P3, n: P3, uw: number, uh: number, col: RGB, glow: number, mat: number, gs: number, rim = 0.2): void => {
    const q0 = m.vert(a, n, 0, 0, col, glow, mat, gs, 1, rim);
    const q1 = m.vert(b, n, uw, 0, col, glow, mat, gs, 1, rim);
    const q2 = m.vert(c, n, uw, -uh, col, glow, mat, gs, 1, rim);
    const q3 = m.vert(d, n, 0, -uh, col, glow, mat, gs, 1, rim);
    m.tri(q0, q1, q2);
    m.tri(q0, q2, q3);
  };

  yield;
  // ---------------------------------------------------------------- the land, with the water cut out of it

  // Each way goes to a crossing of its own, straight over it, and on. (x: where on the page it crosses.)
  const CROSS: Record<string, number> = { '1,2': 118, '2,0': 268, '0,3': 446 };
  const roads = paths.map(([a, b]) => {
    const pts: Pt[] = [hearts[a]];
    const x = CROSS[`${a},${b}`];
    const over = hearts[a][1] < riverAt(hearts[a][0]) + 20 && a !== 2 ? 1 : -1;
    if (x) {
      const s = riverSlope(x);
      const l = hypot(s, 1);
      const reach = (riverHalf(x) + 13) * over;
      for (const e of [-1, 1]) pts.push([x - (s / l) * reach * e, riverAt(x) + (1 / l) * reach * e]);
    }
    pts.push(hearts[b]);
    return { pts, bridge: !!x, on: isLit(a) && nodes[b].state !== 'locked' && nodes[b].state !== 'lost' };
  });
  const roadOff = (px: number, py: number): number => {
    let d = 999;
    for (const r of roads) for (let i = 1; i < r.pts.length; i++) d = min(d, seg(px, py, r.pts[i - 1], r.pts[i]));
    return d;
  };
  {
    const S = 7;
    const nx = round((PAGE.x1 - PAGE.x0) / S);
    const ny = round((PAGE.y1 - PAGE.y0) / S);
    const F = new Float32Array((nx + 1) * (ny + 1));
    const ix = new Int32Array(F.length).fill(-1);
    const stone = mixc(C.slate, C.dust, 0.42);
    const vert = (px: number, py: number, f: number): number => {
      const g = groundAt(px, py);
      const y = hill(px, py, f);
      const e = 9;
      const sx = (hill(px + e, py, f) - y) / 0.1;
      const sz = (hill(px, py + e, f) - y) / 0.09;
      const l = hypot(sx, 1, sz);
      const road = roadOff(px, py);
      const worn = smooth(max(0, min(1, (15 - road) / 8)));
      const c = mul(mixc(mixc(stone, C.teal, 0.22 * rnd(floor(px / 40), floor(py / 40))), mixc(C.dust, C.bone, 0.3), 0.75 * worn), (0.42 + 0.16 * rnd(px, py)) * (1 + 0.5 * worn) * (f < 9 ? 1.35 : 1));
      return m.vert([g[0], y, g[2]], [-sx / l, 1 / l, -sz / l], g[0], g[2], c, 0, MAT.stone, 0.062, 1, 0.1);
    };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, i > nx && j % 12 === 11 ? yield : 0) F[j * (nx + 1) + i] = shore(PAGE.x0 + i * S, PAGE.y0 + j * S);
    const wall = mul(mixc(C.slate, C.dust, 0.5), 0.8);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (!i && j % 6 === 5) yield;
        const o = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i];
        const v = o.map((k) => F[k]);
        if (v[0] <= 0 && v[1] <= 0 && v[2] <= 0 && v[3] <= 0) continue;
        const P: Pt[] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [PAGE.x0 + a * S, PAGE.y0 + b * S]);
        const poly: number[] = [];
        const edge: Pt[] = [];
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4;
          if (v[k] > 0) {
            if (ix[o[k]] < 0) ix[o[k]] = vert(P[k][0], P[k][1], v[k]);
            poly.push(ix[o[k]]);
          }
          if (v[k] > 0 !== v[n] > 0) {
            const q = v[k] / (v[k] - v[n]);
            const e: Pt = [lerp(P[k][0], P[n][0], q), lerp(P[k][1], P[n][1], q)];
            edge.push(e);
            poly.push(vert(e[0], e[1], 0));
          }
        }
        for (let k = 2; k < poly.length; k++) m.tri(poly[0], poly[k - 1], poly[k]);
        if (edge.length === 2) {
          // The quay's face, going down into the water, and a pale coping along the top of it.
          const a = groundAt(...edge[0]);
          const b = groundAt(...edge[1]);
          const l = hypot(b[0] - a[0], b[2] - a[2]) || 1;
          let n: P3 = [(b[2] - a[2]) / l, 0, -(b[0] - a[0]) / l];
          const mid: Pt = [(edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2];
          if (shore(mid[0] + n[0] * 5, mid[1] + n[2] * 5) > shore(mid[0] - n[0] * 5, mid[1] - n[2] * 5)) n = [-n[0], 0, -n[2]];
          quad([a[0], -0.02, a[2]], [b[0], -0.02, b[2]], [b[0], BANK, b[2]], [a[0], BANK, a[2]], n, l, BANK, wall, 0, MAT.stone, 0.05);
          const t = 0.022;
          const up = BANK + 0.012;
          const w = (p: P3, k: number, y: number): P3 => [p[0] - n[0] * k, y, p[2] - n[2] * k];
          quad(w(a, 0, up), w(b, 0, up), w(b, t, up), w(a, t, up), [0, 1, 0], l, t, mul(C.lilac, 0.55), 0, MAT.stone, 0.05);
        }
      }
  }

  yield;
  // ---------------------------------------------------------------- houses

  /** One house: walls, a pitched roof with eaves, a chimney, and whatever windows look our way. */
  const house = (p: P3, yaw: number, w: number, d: number, h: number, pitch: number, wall: RGB, roof: RGB, glow: number, seed: number, flue = true): void => {
    const X: P3 = [cos(yaw), 0, sin(yaw)];
    const Z: P3 = [-sin(yaw), 0, cos(yaw)];
    const q = (x: number, y: number, z: number): P3 => [p[0] + X[0] * x + Z[0] * z, p[1] + y, p[2] + X[2] * x + Z[2] * z];
    const a = w / 2;
    const b = d / 2;
    const top = h + pitch * b;
    const gs = 0.05;
    const back = -0.12;
    // Its four walls, and the gables at the ends of the ridge.
    quad(q(-a, back, b), q(a, back, b), q(a, h, b), q(-a, h, b), Z, w, h - back, wall, 0, MAT.stone, gs);
    quad(q(a, back, -b), q(-a, back, -b), q(-a, h, -b), q(a, h, -b), [-Z[0], 0, -Z[2]], w, h - back, wall, 0, MAT.stone, gs);
    for (const s of [-1, 1]) {
      const n: P3 = [X[0] * s, 0, X[2] * s];
      quad(q(a * s, back, b), q(a * s, back, -b), q(a * s, h, -b), q(a * s, h, b), n, d, h - back, wall, 0, MAT.stone, gs);
      m.tri(m.vert(q(a * s, h, b), n, 0, 0, wall, 0, MAT.stone, gs, 1, 0), m.vert(q(a * s, h, -b), n, d, 0, wall, 0, MAT.stone, gs, 1, 0), m.vert(q(a * s, top, 0), n, b, top - h, wall, 0, MAT.stone, gs, 1, 0));
      // Each side of the roof, over the edge a little, the ridge catching what light there is.
      const e = 0.018;
      const l = hypot(b, top - h);
      const rn: P3 = [Z[0] * s * ((top - h) / l), b / l, Z[2] * s * ((top - h) / l)];
      quad(q(-a - e, h - e * pitch, s * (b + e)), q(a + e, h - e * pitch, s * (b + e)), q(a + e, top + 0.004, 0), q(-a - e, top + 0.004, 0), rn, w + e * 2, l + e, roof, 0, MAT.wood, 0.046, 0.5);
    }
    quad(q(-a - 0.02, top + 0.007, 0.009), q(a + 0.02, top + 0.007, 0.009), q(a + 0.02, top + 0.007, -0.009), q(-a - 0.02, top + 0.007, -0.009), [0, 1, 0], w, 0.02, mixc(roof, C.lilac, 0.5), 0, MAT.stone, 0.03, 0.4);
    if (flue) {
      const cx = a * (rnd(seed, 3) > 0.5 ? 0.6 : -0.6);
      const cz = b * 0.35;
      const y1 = top + 0.045;
      const s = 0.017;
      const c = mul(mixc(wall, C.plum, 0.4), 1.2);
      quad(q(cx - s, h, cz + s), q(cx + s, h, cz + s), q(cx + s, y1, cz + s), q(cx - s, y1, cz + s), Z, s * 2, y1 - h, c, 0, MAT.stone, 0.04);
      for (const e of [-1, 1]) quad(q(cx + s * e, h, cz + s), q(cx + s * e, h, cz - s), q(cx + s * e, y1, cz - s), q(cx + s * e, y1, cz + s), [X[0] * e, 0, X[2] * e], s * 2, y1 - h, c, 0, MAT.stone, 0.04);
      quad(q(cx - s, y1, cz + s), q(cx + s, y1, cz + s), q(cx + s, y1, cz - s), q(cx - s, y1, cz - s), [0, 1, 0], s * 2, s * 2, glow > 0.4 ? mul(C.ember, 0.6) : mul(C.ink, 0.6), glow > 0.4 ? 0.5 : 0, MAT.stone, 0.04);
      if (glow > 0.5 && rnd(seed, 4) > 0.55) smoke.push(q(cx, y1, cz));
    }
    // Windows: on the front, and on a gable that is turned to us. Warm where somebody is home; a shut dark pane if not.
    const pane = (along: P3, n: P3, half: number, off: number, wide: number): void => {
      const cols = max(1, floor(wide / 0.085));
      const rows = max(1, floor(h / 0.105));
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const on = rnd(seed + r * 3.7, c + 11 + off) < glow;
          const u = ((c + 0.5) / cols - 0.5) * wide;
          const y = 0.05 + r * 0.1;
          const o = q(0, y, 0);
          const v = (du: number, dy: number): P3 => [o[0] + along[0] * (u + du) + n[0] * (half + 0.003), o[1] + dy, o[2] + along[2] * (u + du) + n[2] * (half + 0.003)];
          const warm = mixc(C.gold, C.ember, 0.35 * rnd(seed, r + c));
          quad(v(-0.017, -0.004), v(0.017, -0.004), v(0.017, 0.042), v(-0.017, 0.042), n, 0.034, 0.046, on ? mul(warm, 0.8 + 0.7 * rnd(seed + c, r)) : mul(C.ink, 0.7), on ? 1.25 : 0, on ? MAT.paper : MAT.glass, 0.04, on ? 0 : 0.6);
        }
    };
    pane(X, Z, b, 0, w * 0.92);
    if (Z[2] < 0.96) pane(Z, [X[0] * (X[2] > 0 ? 1 : -1), 0, X[2] * (X[2] > 0 ? 1 : -1)], a, 5, d * 0.85);
  };
  const wallOf = (s: number): RGB => mul(mixc(mixc(C.slate, C.dust, rnd(s, 7)), mixc(C.plum, C.brass, rnd(s, 8)), 0.34 * rnd(s, 9)), 0.62 + 0.3 * rnd(s, 10));
  const roofOf = (s: number): RGB => mul([mixc(C.plum, C.slate, 0.35), mixc(C.slate, C.dust, 0.5), mixc(C.teal, C.slate, 0.62), mixc(C.plum, C.brass, 0.4)][floor(rnd(s, 5) * 4) % 4], 0.62 + 0.3 * rnd(s, 6));
  /** Kept clear, for what stands there: page px across and down from each heart. */
  const CLEAR: Pt[] = [[50, 34], [66, 28], [56, 36], [30, 34], [84, 54]];
  /** How much of a street is lit: all of it where a district holds its light, and thinning out from there. */
  const warmth = (px: number, py: number): [number, boolean] => {
    let w = 0;
    let lost = false;
    hearts.forEach((h, i) => {
      const d = hypot((px - h[0]) / 1.12, py - h[1]);
      if (isLit(i)) w = max(w, 0.92 * smooth(max(0, min(1, (138 - d) / 70))));
      if (isLost(i) && d < 72) lost = true;
    });
    return [w, lost && !w];
  };
  let n = 0;
  const w0 = groundAt(0, PAGE.y0 + 14)[2];
  const w1 = groundAt(0, PAGE.y1)[2];
  for (let zi = w0, k = 0; zi < w1; zi += k++ % 2 ? 0.44 : 0.33) {
    let x = -7.6 + rnd(k, 1) * 0.3;
    while (x < 2.7) {
      const s = k * 97 + n++;
      const w = 0.21 + 0.17 * rnd(s, 1) ** 1.4;
      const mx = x + w / 2;
      const z = zi + 0.24 * sin(mx * 0.62 + zi * 0.9) + 0.09 * sin(mx * 1.9 + zi * 2.3);
      const yaw = Math.atan(0.149 * cos(mx * 0.62 + zi * 0.9) + 0.171 * cos(mx * 1.9 + zi * 2.3));
      x += w + (rnd(s, 2) > 0.86 ? 0.17 : 0.014);
      const [px, py] = toPage([mx, 0, z]);
      if (px < PAGE.x0 + 8 || px > PAGE.x1 - 6) continue;
      const f = shore(px, py);
      if (f < 15 || shore(px - 9, py - 8) < 8 || shore(px + 9, py - 8) < 8 || shore(px, py + 8) < 8) continue;
      if (roadOff(px, py) < 15) continue;
      if (hearts.some((h, i) => hypot((px - h[0]) / CLEAR[i][0], (py - h[1] + 6) / CLEAR[i][1]) < 1)) continue;
      const p: P3 = [mx, hill(px, py, f), z];
      const v = rnd(s, 12);
      if (v < 0.055) {
        // A yard with a tree in it.
        tree(p, 0.75 + 0.6 * rnd(s, 13), s);
        continue;
      }
      const [warm, lost] = warmth(px, py);
      if (lost) {
        // The river has had this street: a wall end, and what fell off it.
        const g = at(p, rnd(s, 14) * 3);
        for (let q = 0; q < 3; q++) g.box([rnd(s, q) * 0.2 - 0.1, 0.02, rnd(s, q + 5) * 0.16 - 0.08], [0.03 + 0.03 * rnd(s, q + 8), 0.02 + 0.05 * rnd(s, q + 3) ** 3, 0.02], { c: mul(wallOf(s), 0.7), mat: MAT.stone }, [cos(q), 0.1, sin(q)]);
        continue;
      }
      // Taller toward the hills and the water, and now and then somebody's tall thin one.
      const h = 0.13 + 0.17 * rnd(s, 15) + (rnd(s, 16) > 0.9 ? 0.16 : 0);
      if (rnd(s, 17) > 0.62) house(p, yaw + PI / 2, 0.25 + 0.07 * rnd(s, 18), w, h, 1.05 + 0.5 * rnd(s, 19), wallOf(s), roofOf(s), warm, s);
      else house(p, yaw, w, 0.22 + 0.06 * rnd(s, 18), h, 0.8 + 0.4 * rnd(s, 19), wallOf(s), roofOf(s), warm, s);
    }
  }
  function tree(p: P3, k: number, s: number): void {
    const g = at(p, 0, 0.05, k);
    g.hang = 0;
    g.give = 0.12;
    g.tube([[0, -0.02, 0], [0.01, 0.09, 0]], [0.013, 0.01], { c: mul(C.plum, 0.5), mat: MAT.wood, seg: 4 }, false);
    const c = mul(mixc(C.teal, C.sage, rnd(s, 1)), 0.5);
    g.ball([0.01, 0.15, 0], [0.075, 0.08, 0.07], { c, mat: MAT.leaf, seg: 6 }, undefined, (q) => { const e = 1 + 0.22 * sin(q[0] * 7 + s) * cos(q[1] * 6 + q[2] * 5); return [q[0] * e, q[1] * e, q[2] * e]; });
  }
  /** A street lamp. It burns if the district holds its light. */
  const lamp = (p: P3, h: number, on: boolean, big = 1): void => {
    const g = at(p, 0, 0.035);
    g.rod([[0, -0.02, 0], [0, h, 0]], 0.0065 * big, { c: mul(C.dust, 0.8), mat: MAT.metal, seg: 4 });
    g.tube([[0, 0, 0], [0, 0.03, 0]], [0.018 * big, 0.008], { c: mul(C.dust, 0.7), mat: MAT.metal, seg: 5 }, false);
    g.tube([[0, h + 0.05 * big, 0], [0, h + 0.075 * big, 0]], [0.026 * big, 0.002], { c: on ? C.brass : mul(C.dust, 0.7), mat: MAT.metal, seg: 6 });
    g.ball([0, h + 0.022 * big, 0], [0.017 * big, 0.028 * big, 0.017 * big], { c: on ? mul(C.gold, 2.3) : mul(C.slate, 0.8), mat: on ? MAT.wax : MAT.glass, glow: on ? 2.2 : 0, seg: 5, rim: on ? 0 : 1 });
  };

  // The ways between the districts: lamps along them where they are open, and a bridge where they meet the river.
  roads.forEach((r, i) => {
    let along = 0;
    let next = 48;
    let k = 0;
    const whole = r.pts.reduce((sum, p, n) => sum + (n ? hypot(p[0] - r.pts[n - 1][0], p[1] - r.pts[n - 1][1]) : 0), 0);
    for (let n = 1; n < r.pts.length; n++) {
      const [a, b] = [r.pts[n - 1], r.pts[n]];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      for (; next < along + l && next < whole - 44; next += 24, k++) {
        const q = (next - along) / l;
        const nx = -(b[1] - a[1]) / l;
        const ny = (b[0] - a[0]) / l;
        const o = k % 2 ? 9 : -9;
        const px = lerp(a[0], b[0], q) + nx * o;
        const py = lerp(a[1], b[1], q) + ny * o;
        if (shore(px, py) < 7) continue;
        lamp(spot(px, py), 0.15, r.on);
        if (rnd(i, k) > 0.7) tree(spot(px + nx * o * 0.8, py + ny * o * 0.8), 0.7, k);
      }
      along += l;
    }
    if (r.bridge) span(r.pts[1], r.pts[2], 0.08, 0.14, 3, r.on);
  });
  function span(p0: Pt, p1: Pt, half: number, rise: number, piers: number, on: boolean): void {
    const a = groundAt(...p0);
    const b = groundAt(...p1);
    const L = hypot(b[0] - a[0], b[2] - a[2]);
    const X: P3 = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L];
    const Z: P3 = [-X[2], 0, X[0]];
    const N = 12;
    const y = (v: number): number => BANK + 0.012 + rise * sin(v * PI) ** 0.9;
    const P = (v: number, z: number, h: number): P3 => [a[0] + X[0] * L * v + Z[0] * z, h, a[2] + X[2] * L * v + Z[2] * z];
    const c = mul(mixc(C.dust, C.bone, 0.3), 0.75);
    for (let i = 0; i < N; i++) {
      const v = i / N;
      const w = (i + 1) / N;
      const sl = (y(w) - y(v)) / (L / N);
      const nn = hypot(sl, 1);
      quad(P(v, half, y(v)), P(w, half, y(w)), P(w, -half, y(w)), P(v, -half, y(v)), [(-X[0] * sl) / nn, 1 / nn, (-X[2] * sl) / nn], L / N, half * 2, c, 0, MAT.stone, 0.045);
      for (const e of [-1, 1]) {
        const nz: P3 = [Z[0] * e, 0, Z[2] * e];
        // Under the deck it is arched: open in the middle of each bay, down to the water at the piers.
        const arch = (q: number): number => max(-0.02, y(q) - 0.03 - (0.02 + 0.2 * (1 - abs(sin(q * PI * (piers - 1 + 1)))) ** 2));
        quad(P(v, half * e, arch(v)), P(w, half * e, arch(w)), P(w, half * e, y(w) + 0.045), P(v, half * e, y(v) + 0.045), nz, L / N, 0.16, mul(c, 0.85), 0, MAT.stone, 0.045);
        quad(P(v, half * e, y(v) + 0.045), P(w, half * e, y(w) + 0.045), P(w, half * e * 0.86, y(w) + 0.045), P(v, half * e * 0.86, y(v) + 0.045), [0, 1, 0], L / N, 0.02, mul(C.lilac, 0.6), 0, MAT.stone, 0.04);
      }
    }
    for (const v of [0.02, 0.98]) for (const e of [-1, 1]) lamp(P(v, half * e * 1.15, BANK), 0.16, on);
    lamp(P(0.5, -half * 0.95, y(0.5) + 0.04), 0.08, on);
  }

  yield;
  // ---------------------------------------------------------------- the Ferry Steps

  {
    const on = isLit(0);
    const px = ferry[0];
    // The bank here, straight down the page from the name's lamp.
    let edge = ferry[1] - 40;
    while (shore(px, edge) > 1 && edge < ferry[1] + 40) edge += 1;
    const s = Math.atan(riverSlope(px)) * 0.75;
    const top = groundAt(px, edge - 9);
    const g = at([top[0], 0, top[2]], s, 0.05);
    const c = mul(mixc(C.dust, C.bone, 0.45), 0.85);
    // Broad treads going down under the water, and the two piers with their fires.
    for (let i = 0; i < 6; i++) g.box([0, BANK + 0.01 - i * 0.026, 0.06 + i * 0.045], [0.4 - i * 0.004, 0.02, 0.05], { c: mul(c, 1 - i * 0.07), mat: MAT.stone });
    for (const e of [-1, 1]) {
      g.box([0.45 * e, 0.07, 0.12], [0.045, 0.11, 0.16], { c, mat: MAT.stone });
      g.box([0.45 * e, 0.19, 0.12], [0.055, 0.012, 0.17], { c: mul(C.lilac, 0.6), mat: MAT.stone });
      lamp(g.out([0.45 * e, 0.2, 0.2]), 0.14, on, 1.5);
    }
    // A gate at the head of them, where the names were read out: two posts and a beam with a bell.
    for (const e of [-1, 1]) g.box([0.2 * e, BANK + 0.17, -0.08], [0.02, 0.17, 0.02], { c: mul(C.dust, 0.9), mat: MAT.stone });
    g.box([0, BANK + 0.35, -0.08], [0.26, 0.018, 0.028], { c: mul(C.dust, 1.0), mat: MAT.stone });
    g.tube([[0, BANK + 0.33, -0.08], [0, BANK + 0.29, -0.08], [0, BANK + 0.24, -0.08]], [0.008, 0.026, 0.04], { c: C.brass, mat: MAT.metal, seg: 8 });
    // The ferryman's house, with its landing stage on legs.
    house(spot(px - 50, edge - 27), 0.15, 0.27, 0.2, 0.17, 1.1, mul(C.plum, 0.75), mul(mixc(C.brass, C.plum, 0.4), 0.75), on ? 1 : 0, 501);
    house(spot(px + 46, edge - 20), 0.35, 0.24, 0.19, 0.22, 1.0, mul(C.dust, 0.65), mul(C.plum, 0.75), on ? 1 : 0, 502);
    const st = at([...groundAt(px + 53, edge + 28)] as P3, s, 0.045);
    for (let i = 0; i < 6; i++) st.box([-0.2 + i * 0.075, 0.075, 0], [0.034, 0.008, 0.075], { c: mul(C.brass, 0.6 + 0.1 * (i % 2)), mat: MAT.wood });
    for (let i = 0; i < 3; i++) for (const e of [-1, 1]) st.rod([[-0.2 + i * 0.19, -0.03, 0.07 * e], [-0.2 + i * 0.19, 0.11, 0.07 * e]], 0.009, { c: mul(C.brass, 0.6), mat: MAT.wood, seg: 4 });
  }

  yield;
  // ---------------------------------------------------------------- Lampwrights' Row

  {
    const on = isLit(1);
    const glow = on ? 1 : 0;
    for (let i = 0; i < 7; i++) {
      const px = row[0] - 57 + i * 19;
      if (px < 2) continue;
      const p = spot(px, row[1] - 4);
      const h = 0.27 + 0.05 * ((i * 5) % 3);
      if (!on && i % 3 === 1) {
        // Half of it is still under: a house sunk to its eaves.
        house([p[0], p[1] - h * 0.72, p[2]], 0.08, 0.235, 0.24, h, 1.5, mul(C.dust, 0.6), mul(C.plum, 0.65), 0, 610 + i, false);
        continue;
      }
      house(p, PI / 2, 0.24, 0.235, h, 1.5, mul(mixc(C.lilac, C.plum, 0.35 + 0.15 * (i % 3)), 0.6), mul(mixc(C.plum, C.slate, 0.2 * (i % 3)), 0.8), glow, 600 + i, false);
      // Every one of them has its trade standing on the roof: a great glass lamp.
      const g = at([p[0], p[1] + h + 0.17, p[2] + 0.03], 0, 0.035);
      g.tube([[0, 0, 0], [0, 0.03, 0], [0, 0.1, 0], [0, 0.125, 0], [0, 0.15, 0]], [0.02, 0.032, 0.038, 0.045, 0.004], { c: (_, v) => (on && v > 0.2 && v < 0.7 ? mul(C.gold, 1.7) : mul(C.brass, 0.9)), mat: on ? MAT.glass : MAT.metal, glow: on ? 0.9 : 0, seg: 7 });
    }
    // The tall lamps they set before their doors.
    for (let i = 0; i < 6; i++) if (row[0] - 48 + i * 19 > 4) lamp(spot(row[0] - 48 + i * 19, row[1] + 7), 0.27, on, 1.5);
  }

  yield;
  // ---------------------------------------------------------------- the Oil Market

  {
    const on = isLit(2);
    for (const [dx, dy, r, h] of [[-26, -14, 0.135, 0.27], [2, -20, 0.155, 0.34], [30, -13, 0.125, 0.24]]) {
      const g = at(spot(oil[0] + dx, oil[1] + dy), 0, 0.045);
      const c = (u: number, v: number): RGB => mul(mixc(C.brass, C.plum, 0.35 + 0.25 * sin(u * 40)), 0.75 + 0.2 * v);
      g.tube([[0, -0.03, 0], [0, h * 0.5, 0], [0, h, 0]], [r * 0.94, r * 1.04, r * 0.95], { c, mat: MAT.wood, seg: 18 }, false);
      for (const y of [0.18, 0.78]) hoop(g, (e) => [cos(e) * r * 1.02, h * y, sin(e) * r * 1.02], 18, 0.008, { c: mul(C.dust, 1.1), mat: MAT.metal, seg: 4 });
      hoop(g, (e) => [cos(e) * r * 0.93, h, sin(e) * r * 0.93], 18, 0.013, { c: mul(C.brass, 0.9), mat: MAT.wood, seg: 4 });
      // The oil in it, holding the sky; or alight.
      g.tube([[0, h - 0.03, 0], [0, h - 0.028, 0]], [r * 0.9, r * 0.9], { c: on ? mul(C.gold, 1.2) : mul(C.teal, 0.35), mat: on ? MAT.wax : MAT.glass, glow: on ? 0.9 : 0, seg: 18 });
      g.rod([[r * 0.98, 0, 0.03], [r * 1.02, h + 0.03, 0.03]], 0.006, { c: mul(C.bone, 0.5), mat: MAT.wood, seg: 4 });
    }
    // Stalls round the square under striped cloth.
    const cloth: RGB[] = [C.ember, C.teal, C.rose, C.sage, C.gold];
    [[-46, 6], [-25, 13], [20, 13], [44, 5], [-48, -16], [52, -14]].forEach(([dx, dy], i) => {
      const g = at(spot(oil[0] + dx, oil[1] + dy), 0.3 * sin(i * 2), 0.04);
      for (const x of [-0.08, 0.08]) for (const z of [-0.05, 0.05]) g.rod([[x, -0.02, z], [x, 0.13, z]], 0.005, { c: mul(C.brass, 0.6), mat: MAT.wood, seg: 4 });
      for (let q = 0; q < 6; q++) {
        const x = -0.085 + q * 0.034;
        g.strip([[x, 0.115, 0.095], [x, 0.155, 0.0], [x, 0.14, -0.07]], 0.034, [1, 0, 0], { c: mul(q % 2 ? C.bone : cloth[i % 5], 0.62), mat: MAT.cloth });
      }
      g.box([0, 0.045, 0.02], [0.08, 0.02, 0.04], { c: mul(C.brass, 0.5), mat: MAT.wood });
      for (let q = 0; q < 4; q++) g.ball([-0.055 + q * 0.036, 0.075, 0.035], [0.011, 0.015, 0.011], { c: on ? mul(C.gold, 1.7) : mul(C.teal, 0.6), mat: on ? MAT.wax : MAT.glass, glow: on ? 1.3 : 0, seg: 4 });
    });
    for (const [dx, dy] of [[-12, -2], [16, -1]]) lamp(spot(oil[0] + dx, oil[1] + dy), 0.19, on, 1.4);
  }

  yield;
  // ---------------------------------------------------------------- the Clock Tower

  {
    const on = isLit(3);
    const g = at(spot(clock[0], clock[1] - 4), 0.16, 0.05);
    const c = mul(mixc(C.dust, C.lilac, 0.25), 0.82);
    const trim = mul(C.lilac, 0.75);
    g.box([0, 0.06, 0], [0.24, 0.09, 0.22], { c: mul(c, 0.8), mat: MAT.stone });
    g.box([0, 0.5, 0], [0.15, 0.42, 0.14], { c, mat: MAT.stone });
    for (const y of [0.16, 0.52, 0.86]) g.box([0, y, 0], [0.17, 0.014, 0.16], { c: trim, mat: MAT.stone });
    for (const x of [-1, 1]) g.box([0.145 * x, 0.5, 0.135], [0.022, 0.4, 0.022], { c: mul(c, 1.15), mat: MAT.stone });
    g.box([0, 1.02, 0], [0.165, 0.15, 0.155], { c: mul(c, 1.05), mat: MAT.stone });
    g.box([0, 1.18, 0], [0.19, 0.016, 0.18], { c: trim, mat: MAT.stone });
    // Its face, and the hands stopped at the hour the names went out.
    const z = 0.162;
    g.tube([[0, 1.02, z - 0.01], [0, 1.02, z + 0.006]], [0.118, 0.118], { c: on ? mul(C.paper, 1.15) : mul(C.lilac, 0.62), mat: MAT.paper, glow: on ? 1.05 : 0.16, seg: 22, g: 0.7 });
    hoop(g, (e) => [cos(e) * 0.122, 1.02 + sin(e) * 0.122, z + 0.006], 22, 0.011, { c: C.brass, mat: MAT.metal, seg: 5 });
    for (let i = 0; i < 12; i++) { const e = (i / 12) * TAU; g.box([cos(e) * 0.095, 1.02 + sin(e) * 0.095, z + 0.009], [0.012, 0.005, 0.003], { c: mul(C.ink, 0.6), mat: MAT.metal }, [cos(e), sin(e), 0], [-sin(e), cos(e), 0]); }
    for (const [e, l] of on ? [[1.9, 0.055], [0.5, 0.085]] : [[1.2, 0.055], [2.0, 0.085]]) g.box([cos(e) * l * 0.5, 1.02 + sin(e) * l * 0.5, z + 0.013], [l * 0.55, 0.008, 0.003], { c: mul(C.ink, 0.5), mat: MAT.metal }, [cos(e), sin(e), 0], [-sin(e), cos(e), 0]);
    // The belfry over it, and the spire.
    for (const x of [-1, 1]) for (const zz of [-1, 1]) g.box([0.13 * x, 1.29, 0.12 * zz], [0.022, 0.1, 0.022], { c, mat: MAT.stone });
    g.tube([[0, 1.36, 0], [0, 1.31, 0], [0, 1.24, 0]], [0.012, 0.045, 0.068], { c: C.brass, mat: MAT.metal, seg: 10 });
    g.box([0, 1.39, 0], [0.18, 0.014, 0.17], { c: trim, mat: MAT.stone });
    g.tube([[0, 1.4, 0], [0, 1.5, 0], [0, 1.82, 0]], [0.2, 0.125, 0.004], { c: mul(mixc(C.plum, C.slate, 0.3), 0.95), mat: MAT.wood, seg: 4 });
    g.rod([[0, 1.8, 0], [0, 1.92, 0]], 0.006, { c: C.brass, mat: MAT.metal });
    g.ball([0, 1.92, 0], 0.016, { c: C.gold, mat: MAT.metal, seg: 5 });
    for (let i = 0; i < 3; i++) g.box([0, 0.3 + i * 0.2, 0.142], [0.014, 0.045, 0.004], { c: on ? mul(C.gold, 1.4) : mul(C.ink, 0.7), mat: on ? MAT.paper : MAT.glass, glow: on ? 1.2 : 0 });
    house(spot(clock[0] - 28, clock[1] + 1), 0.1, 0.24, 0.2, 0.17, 1.1, mul(C.dust, 0.6), mul(C.plum, 0.7), on ? 1 : 0, 701);
    house(spot(clock[0] + 29, clock[1] - 1), 0.2, 0.25, 0.2, 0.2, 1.1, mul(C.plum, 0.6), mul(C.teal, 0.5), on ? 1 : 0, 702);
    for (const e of [-15, 15]) lamp(spot(clock[0] + e, clock[1] + 7), 0.17, on, 1.3);
  }

  yield;
  // ---------------------------------------------------------------- the Court of Names

  {
    const on = isLit(4);
    const p = groundAt(court[0], court[1] - 14);
    const g = at([p[0], -0.05, p[2]], 0.34, 0.05);
    const c = mul(mixc(C.dust, C.lilac, 0.45), 0.8);
    const roof = mul(mixc(C.plum, C.slate, 0.35), 0.95);
    const L = 0.62;
    // The nave runs away from us; the front, with its towers, is this end.
    g.box([0, 0.17, -L / 2 + 0.1], [0.19, 0.2, L / 2 + 0.1], { c, mat: MAT.stone });
    for (const e of [-1, 1]) {
      g.strip([[0.215 * e, 0.36, -L / 2 + 0.1], [0, 0.62, -L / 2 + 0.1]], L + 0.2, [0, 0, 1], { c: roof, mat: MAT.wood });
      // Aisles, and the buttresses standing off them in the water.
      g.box([0.27 * e, 0.08, -L / 2 + 0.05], [0.09, 0.12, L / 2], { c: mul(c, 0.85), mat: MAT.stone });
      g.strip([[0.37 * e, 0.19, -L / 2 + 0.05], [0.18 * e, 0.29, -L / 2 + 0.05]], L + 0.04, [0, 0, 1], { c: mul(roof, 0.9), mat: MAT.wood });
      for (let i = 0; i < 4; i++) {
        const z = -0.52 + i * 0.16;
        g.box([0.42 * e, 0.12, z], [0.018, 0.17, 0.018], { c, mat: MAT.stone });
        g.strip([[0.42 * e, 0.27, z], [0.31 * e, 0.36, z], [0.19 * e, 0.38, z]], 0.026, [0, 0, 1], { c: mul(c, 1.1), mat: MAT.stone });
        g.box([0.362 * e, 0.1, z + 0.08], [0.004, 0.06, 0.02], { c: on ? mul(C.gold, 1.4) : mul(C.lilac, 0.8), mat: MAT.glass, glow: on ? 1.2 : 0.34 });
        g.tube([[0.42 * e, 0.29, z], [0.42 * e, 0.36, z]], [0.02, 0.001], { c, mat: MAT.stone, seg: 4 }, false);
      }
      // Two towers. One of them has lost its spire.
      const h = 0.72;
      g.box([0.22 * e, h / 2, 0.15], [0.1, h / 2, 0.1], { c: mul(c, 1.05), mat: MAT.stone });
      for (const y of [0.24, 0.46, h]) g.box([0.22 * e, y, 0.15], [0.113, 0.011, 0.113], { c: mul(C.lilac, 0.75), mat: MAT.stone });
      for (const x of [-0.035, 0.035]) g.box([0.22 * e + x, 0.59, 0.252], [0.014, 0.075, 0.003], { c: mul(C.ink, 0.5), mat: MAT.glass });
      g.box([0.22 * e, 0.35, 0.252], [0.014, 0.06, 0.003], { c: on ? mul(C.gold, 1.4) : mul(C.ink, 0.5), mat: MAT.glass, glow: on ? 1.1 : 0 });
      if (e < 0) {
        g.tube([[0.22 * e, h, 0.15], [0.22 * e, h + 0.12, 0.15], [0.22 * e, h + 0.58, 0.15]], [0.135, 0.085, 0.003], { c: roof, mat: MAT.wood, seg: 8 });
        for (const x of [-1, 1]) g.tube([[0.22 * e + 0.09 * x, h, 0.24], [0.22 * e + 0.09 * x, h + 0.14, 0.24]], [0.018, 0.001], { c, mat: MAT.stone, seg: 4 }, false);
      } else for (let i = 0; i < 6; i++) g.box([0.22 * e + 0.085 * cos(i * 1.05), h + 0.03 + 0.05 * rnd(i, 3), 0.15 + 0.085 * sin(i * 1.05)], [0.028, 0.03 + 0.05 * rnd(i, 3), 0.024], { c, mat: MAT.stone });
    }
    // The front between them: a gable, the rose, and the door standing in the river.
    g.box([0, 0.2, 0.2], [0.13, 0.22, 0.02], { c: mul(c, 1.1), mat: MAT.stone });
    g.strip([[0, 0.40, 0.222], [0, 0.64, 0.222]], [0.27, 0.01], [1, 0, 0], { c: mul(c, 1.1), mat: MAT.stone });
    const ry = 0.42;
    const rose = on ? C.gold : mixc(C.lilac, C.rose, 0.25);
    g.tube([[0, ry, 0.216], [0, ry, 0.232]], [0.082, 0.082], { c: (u) => mul(rose, 1.1 + 0.5 * sin(u * TAU * 8)), mat: MAT.glass, glow: on ? 1.5 : 0.95, seg: 24, g: 0.6 });
    hoop(g, (e) => [cos(e) * 0.086, ry + sin(e) * 0.086, 0.232], 22, 0.009, { c: mul(C.lilac, 0.9), mat: MAT.stone, seg: 4 });
    for (let i = 0; i < 8; i++) { const e = (i / 8) * TAU; g.rod([[0, ry, 0.236], [cos(e) * 0.08, ry + sin(e) * 0.08, 0.236]], 0.004, { c: mul(C.lilac, 0.8), mat: MAT.stone, seg: 4 }); }
    g.box([0, 0.12, 0.222], [0.045, 0.1, 0.004], { c: mul(C.ink, 0.4), mat: MAT.wood });
    // What is left of its close: broken columns in the water, and the causeway.
    for (let i = 0; i < 9; i++) {
      const e = -0.4 + i * 0.5;
      const q = groundAt(court[0] + cos(e) * 60, court[1] - 8 + sin(e) * 30);
      const f = at([q[0], -0.03, q[2]], 0, 0.045);
      const h = 0.08 + 0.17 * rnd(i, 21);
      f.tube([[0, 0, 0], [0, h, 0]], [0.026, 0.022], { c: mul(c, 0.9), mat: MAT.stone, seg: 7 });
      if (rnd(i, 22) > 0.5) f.box([0, h + 0.01, 0], [0.034, 0.012, 0.034], { c: mul(C.lilac, 0.6), mat: MAT.stone });
    }
  }

  yield;
  // ---------------------------------------------------------------- the old wall, along the north

  {
    const c = mul(mixc(C.slate, C.dust, 0.6), 0.85);
    let last: P3 | null = null;
    for (let i = 0; i <= 13; i++) {
      const px = 178 + i * 19;
      const p = spot(px, 52 + 12 * sin(i * 0.5 + 0.6));
      if (last) {
        const g = at([(p[0] + last[0]) / 2, min(p[1], last[1]), (p[2] + last[2]) / 2], atan2(p[2] - last[2], p[0] - last[0]));
        const l = hypot(p[0] - last[0], p[2] - last[2]) / 2;
        if (i !== 7) {
          g.box([0, 0.08, 0], [l, 0.12, 0.024], { c, mat: MAT.stone });
          for (let q = 0; q < 4; q++) g.box([-l + (q + 0.5) * l * 0.5, 0.215, 0.012], [l * 0.13, 0.018, 0.012], { c: mul(c, 1.25), mat: MAT.stone });
        }
      }
      if (i % 3 === 0 || i === 7 || i === 6) {
        const g = at(p);
        g.tube([[0, -0.03, 0], [0, 0.3, 0]], [0.06, 0.055], { c, mat: MAT.stone, seg: 9 }, false);
        g.tube([[0, 0.29, 0], [0, 0.44, 0]], [0.075, 0.002], { c: mul(C.plum, 0.7), mat: MAT.wood, seg: 9 }, false);
      }
      last = p;
    }
  }

  // Boats made fast along the quays, and a mast or two.
  for (let i = 0; i < 9; i++) {
    const px = 30 + i * 66 + 20 * rnd(i, 31);
    if (abs(px - ferry[0]) < 66) continue;
    const s = i % 2 ? 1 : -1;
    const q = groundAt(px, riverAt(px) + s * (riverHalf(px) - 9) * 1.12);
    boat(at([q[0], 0, q[2]], Math.atan(riverSlope(px) * 0.9), 0.04, 0.8 + 0.5 * rnd(i, 32)), i % 3 === 0);
  }

  // The light each district that holds its own throws round it.
  const glowAt = (px: number, py: number, y: number, r: number, c: RGB): void => { const p = spot(px, py); lamps.push({ p: [p[0], p[1] + y, p[2] + 0.1], r, c, seed: px }); };
  hearts.forEach((h, i) => { if (isLit(i) && i !== 4) glowAt(h[0], h[1] + 2, 0.34, 0.95, [3.0, 1.75, 0.72]); });
  if (isLit(3)) glowAt(clock[0], clock[1], 1.05, 0.5, [1.8, 1.6, 1.2]);
  glowAt(court[0] + 6, court[1] + 4, 0.3, 0.62, isLit(4) ? [3.0, 1.9, 0.9] : [1.0, 0.95, 1.9]);
  return { mesh: snug(m), lamps, smoke };
}

/** A river boat, about a hand long. */
function boat(g: Fig, mast: boolean): void {
  const L = 0.17;
  const hull = (e: number): P3[] => Array.from({ length: 7 }, (_, i) => { const v = i / 6; return [lerp(-L, L, v), 0.035 + 0.04 * (2 * v - 1) ** 2, e * 0.05 * sin(PI * min(1, 0.06 + v * 0.94)) ** 0.7] as P3; });
  for (const e of [-1, 1]) {
    const top = hull(e);
    g.strip(top.map((p): P3 => [p[0] * 0.96, p[1] - 0.022, p[2] * 0.85]), 0.05, [0, 0.9, e * 0.45], { c: mul(C.brass, 0.62), mat: MAT.wood });
    g.tube(top, [0.006], { c: mul(C.brass, 0.95), mat: MAT.wood, seg: 4 }, false);
  }
  g.box([0, 0.012, 0], [L * 0.8, 0.004, 0.038], { c: mul(C.plum, 0.4), mat: MAT.wood });
  g.box([-0.04, 0.03, 0], [0.012, 0.005, 0.045], { c: mul(C.brass, 0.7), mat: MAT.wood });
  if (mast) {
    g.rod([[0.02, 0.01, 0], [0.02, 0.3, 0]], 0.005, { c: mul(C.brass, 0.8), mat: MAT.wood, seg: 4 });
    g.tube([[-0.09, 0.09, 0], [0.13, 0.1, 0]], [0.014, 0.011], { c: mul(C.bone, 0.55), mat: MAT.cloth, seg: 5 });
  }
}

// ---------------------------------------------------------------- what moves

const LAST = { x: -1, y: 0, t: 0 };
/** Whose chimneys are smoking, by the model's key: one that was kept is not built again to say. */
const SMOKE = new Map<string, P3[]>();
const REACH: Pt[] = [[60, 26], [70, 24], [66, 28], [44, 22], [84, 34]];
/** How high over its street the lantern hangs, in metres: clear of the tower, and of the spire. */
const HIGH = [0.62, 0.72, 0.62, 0.62, 0.62];
const word = (i: number): string => String.fromCharCode(0xe000 + ((i * 7) % 20));

function live(g: LitGL, lights: PointLight[], f: { t: number; wind: number; rain: number; nodes: MapNode[] }, key: string): void {
  const { t, wind, rain, nodes } = f;
  const m = g.dyn;
  const hearts = nodes.map(heart);
  const [ferry, , , , court] = hearts;

  // The lantern goes to whichever district is being looked at, and the page is read by it.
  const pick = max(0, nodes.findIndex((n) => n.selected));
  const to = hearts[pick];
  const dt = max(0, min(0.1, t - LAST.t));
  const jump = LAST.x < 0 || abs(t - LAST.t) > 1.5;
  LAST.t = t;
  const e = jump ? 1 : 1 - Math.exp(-dt * 6);
  LAST.x += (to[0] - LAST.x) * e;
  LAST.y += (to[1] - LAST.y) * e;
  const gone = hypot(to[0] - LAST.x, to[1] - LAST.y);
  const off = min(1, gone / 60);
  const P = groundAt(LAST.x, LAST.y);
  const side = pick === 3 || pick === 4 ? 0.42 : 0;
  const L: P3 = [P[0] - side * (1 - off) + 0.05 * sin(t * 0.9), BANK + HIGH[pick] + 0.12 * sin(off * PI) + 0.025 * sin(t * 1.7), P[2] + 0.12];
  const flick = 1 + 0.06 * sin(t * 11) + 0.05 * sin(t * 17.3);
  lights.push({ p: L, r: 0.92, c: mul([4.2, 2.7, 1.25], flick) });
  const F = new Fig(m, lights, L, 0.3, 1, 0.3 * sin(t * 0.7), 0.13);
  F.tube([[0, 0.4, 0], [0, 0.34, 0], [0, 0.22, 0]], [0.02, 0.07, 0.17], { c: C.brass, mat: MAT.metal, seg: 8 });
  F.tube([[0, -0.13, 0], [0, -0.19, 0]], [0.16, 0.08], { c: C.brass, mat: MAT.metal, seg: 8 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5; F.rod([[cos(a) * 0.14, 0.22, sin(a) * 0.14], [cos(a) * 0.14, -0.13, sin(a) * 0.14]], 0.014, { c: C.brass, mat: MAT.metal, seg: 4 }); }
  F.ball([0.01 * sin(t * 9), 0.03, 0], [0.06, 0.12, 0.06], { c: mul(C.gold, 2.6), mat: MAT.wax, glow: 2.8, seg: 6, rim: 0 });
  const [lx, ly] = toPage(L);
  g.disc(lx, ly, 96, mul([0.32, 0.2, 0.08], flick));
  // A ring of small lights round the streets it is over.
  const R = REACH[pick];
  const here = 1 - off;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + t * 0.22;
    const k = here * (0.35 + 0.65 * max(0, sin(a * 3 - t * 2.2)));
    g.disc(LAST.x + cos(a) * R[0], LAST.y - 5 + sin(a) * R[1], 7, mul(C.gold, 0.75 * k));
  }

  // Odalys Fenn's barge, off the steps. It burns until the street is hers.
  const bx = ferry[0] + 22;
  const q = groundAt(bx, riverAt(bx) - 8);
  const B = new Fig(m, lights, [q[0], 0.012 * sin(t * 1.2), q[2]], 1.35, 1, Math.atan(riverSlope(bx)) * 0.7, 0.035);
  boat(B, false);
  const burn = nodes[0].state !== 'lit';
  for (let i = 0; i < 4; i++) B.rod([[-0.08, 0.05 + (i % 2) * 0.016, -0.03 + i * 0.02], [0.08, 0.05 + (i % 2) * 0.016, -0.03 + i * 0.02]], 0.009, { c: mul(burn ? C.ember : C.plum, burn ? 0.7 : 0.5), mat: MAT.wood, glow: burn ? 0.4 : 0, seg: 4 });
  if (burn) {
    B.air = wind;
    for (const [x, h, s] of [[-0.045, 0.1, 0], [0.01, 0.15, 2], [0.055, 0.09, 4]]) B.flame([x, 0.07, 0], h, t, s, 0, 0);
    const o = B.out([0, 0.2, 0]);
    lights.push({ p: o, r: 0.55, c: mul([2.6, 1.15, 0.4], 1 + 0.12 * sin(t * 13) + 0.09 * sin(t * 7.7)) });
    const [x0, y0] = toPage(o);
    for (let i = 0; i < 16; i++) {
      const life = frac(t * 0.16 + i / 16);
      const h = rnd(i, 1);
      g.letter(x0 + (h - 0.5) * 26 * life + wind * 60 * life * life + 5 * sin(t + i * 2), y0 - 95 * life, 9 + 5 * life, i % 3 ? '~' : 'o', mul(life < 0.2 ? C.ember : C.dust, 0.5 * sin(PI * life)), sin(t * 0.7 + i) * 0.7, 0);
    }
  }

  // Someone rowing down to the sea with a lamp in the bow.
  {
    const v = frac(t * 0.011 + 0.1);
    const px = lerp(-30, 650, v);
    const p = groundAt(px, riverAt(px) - 6 + 4 * sin(px * 0.02));
    const b = new Fig(m, lights, [p[0], 0.008 * sin(t * 1.4), p[2]], 0.95, 1, Math.atan(riverSlope(px) * 0.9), 0.035);
    boat(b, false);
    const pull = sin(t * 2.1);
    b.tube([[-0.02, 0.03, 0], [-0.03 + 0.012 * pull, 0.09, 0]], [0.026, 0.012], { c: mul(C.slate, 0.9), mat: MAT.cloth, seg: 6 });
    b.ball([-0.028 + 0.014 * pull, 0.107, 0], 0.015, { c: mul(C.bone, 0.7), mat: MAT.skin, seg: 4 });
    for (const s of [-1, 1]) b.rod([[-0.02 + 0.02 * pull, 0.065, s * 0.03], [0.02 - 0.05 * pull, 0.01, s * 0.13]], 0.004, { c: C.brass, mat: MAT.wood, seg: 4 });
    b.ball([0.15, 0.1, 0], 0.012, { c: mul(C.gold, 2.4), mat: MAT.wax, glow: 2.4, seg: 4, rim: 0 });
    if (lights.length < 7) lights.push({ p: b.out([0.15, 0.13, 0]), r: 0.3, c: [1.5, 0.95, 0.4] });
  }

  // Smoke from whichever hearths are lit.
  const smoke = SMOKE.get(key) ?? [];
  for (let i = 0; i < min(12, smoke.length); i++) {
    const s = smoke[(i * 7) % smoke.length];
    const [x, y] = toPage(s);
    for (let k = 0; k < 4; k++) {
      const life = frac(t * 0.13 + k / 4 + i * 0.37);
      g.letter(x + wind * 46 * life * life + 3 * sin(t * 0.9 + i + k), y - 3 - 34 * life, 6 + 5 * life, '~', mul(C.lilac, 0.3 * sin(PI * min(1, life * 1.1))), sin(i + k * 2 + t * 0.4), 0);
    }
  }
  // What the river took, coming up off it a letter at a time; more of it about the drowned court.
  for (let i = 0; i < 40; i++) {
    const life = frac(t * (0.05 + 0.04 * rnd(i, 1)) + rnd(i, 2));
    const by2 = i % 3 === 0;
    const px = by2 ? court[0] + (rnd(i, 3) - 0.5) * 130 : 620 * rnd(i, 3);
    const py = by2 ? court[1] + 4 + (rnd(i, 4) - 0.5) * 40 : riverAt(px) + (rnd(i, 4) - 0.5) * 34;
    g.letter(px + 7 * sin(t * 0.6 + i), py - 46 * life, 7 + 4 * rnd(i, 5), word(i), mul(i % 5 ? C.lilac : C.gold, 0.75 * sin(PI * life) ** 1.3), 0.5 * sin(t * 0.4 + i), 0);
  }
  // Birds, going over in a loose line, and the shadow they have on the roofs.
  {
    const v = frac(t * 0.021 + 0.35);
    for (let i = 0; i < 6; i++) {
      const x = lerp(-90, 760, v) - i * 17 - (i % 2) * 6;
      const y = 150 + 170 * v + (i % 2 ? 1 : -1) * i * 8 + 8 * sin(t * 0.6 + i);
      const p = groundAt(x, y);
      const b = new Fig(m, lights, [p[0], 0.75, p[2]], 1, 1, 0.35, 0.04);
      const beat = sin(t * 7 + i * 1.7) * (0.5 + 0.5 * sin(t * 0.8 + i));
      for (const s of [-1, 1]) b.strip([[0, 0, 0], [-0.005, 0.02 + 0.02 * beat, s * 0.035], [-0.03, 0.01 + 0.05 * beat, s * 0.075]], [0.03, 0.026, 0.006], [1, 0, 0], { c: mul(C.bone, 0.8), mat: MAT.paper });
    }
  }
  // Rain, over the whole of it.
  if (rain > 0.05) {
    const n = round(300 * rain);
    for (let i = 0; i < n; i++) {
      const d = 1 + (i % 3);
      const y = frac(rnd(i, 8) + (t * 1.15) / d) * 580 - 20;
      const x = frac(rnd(i, 9) + y * wind * 0.0003) * 660 - 20;
      g.letter(x, y, 12 / sqrt(d), wind > 0.35 ? '/' : '|', mul([0.3, 0.42, 0.62], 0.5 / d), 0, 0);
    }
  }
}

/** The map of Vell, for lit.model. */
export function cityModel(f: { t: number; wind: number; rain: number; nodes: MapNode[]; paths: Array<[number, number]> }): Model {
  // (The prologue's city has no roads cut in it; with every street lit the map would else be handed that one.)
  const key = `vell:${f.nodes.map((n) => n.state).join(',')}:${f.paths.join(';')}`;
  const steps = function* (): Steps<City> {
    const city = yield* build(f.nodes, f.paths);
    SMOKE.set(key, city.smoke);
    return city;
  };
  return {
    key,
    hz: HZ,
    h: EYE,
    build: () => atOnce(steps()),
    steps,
    live: (g, lights) => live(g, lights, f, key),
    air: { sunDir: [-0.5, 0.62, 0.4], sun: [1.55, 1.78, 2.45], amb: [0.17, 0.2, 0.35], fog: [0.07, 0.1, 0.2], fogK: 0.035, matteK: 1, tint: [1, 1, 1.02] },
    ground: { kind: GROUND.water, a: [0.1, 0.15, 0.24], b: [0.2, 0.3, 0.4], wet: 1 },
    t: f.t,
    wind: f.wind,
    rain: f.rain,
    cloud: 0.4,
  };
}
