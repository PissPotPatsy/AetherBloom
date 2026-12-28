// From the top of the Clock Tower, through the louvres: Vell nearly all dark, roof behind roof, the river through the
// middle of it, forty-one streets still lit; the Court of Names with somebody very small on its roof; and far downriver
// the Downs burning along the edge of the sky. Seen from high up: everything is built small, as far off as it looks.

import { MAT, Mesh, P3, PointLight, RGB } from './gl';
import { C, Fig, mixc, mul } from './body';

const { sin, cos, abs, max, floor, hypot } = Math;
const F = 1160;
/** The eye: 14 out, 2.3 up, the edge of the world on line 204 of the page. */
const Z = (d: number): number => 14 - d;
const at = (px: number, d: number): number => ((px - 480) * d) / F;
const rnd = (a: number, b: number): number => {
  const v = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - floor(v);
};
/** The middle of the river and half its width, so far off. */
const river = (d: number): [number, number] => {
  const row = (204 + (F * 2.3) / d) / 9;
  return [at((132 - (row - 19) * 3.4 + sin(row * 0.45) * 5) * 6, d), at(480 + (1.3 + (row - 21) * 0.24) * 6, d)];
};
const COURT: P3 = [at(268, 27), 0, Z(27)];
const ROOF = 1.62;

function face(m: Mesh, p: [P3, P3, P3, P3], n: P3, c: RGB | [RGB, RGB, RGB, RGB], mat: number, glow = 0, gs = 0.05): void {
  const four = typeof c[0] === 'number' ? ([c, c, c, c] as RGB[]) : (c as RGB[]);
  const w = hypot(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
  const h = hypot(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]);
  const i = p.map((q, k) => m.vert(q, n, k === 1 || k === 2 ? w : 0, k > 1 ? -h : 0, four[k], glow, mat, gs, 1, 0.2));
  m.tri(i[0], i[1], i[2]);
  m.tri(i[0], i[2], i[3]);
}

/** A point of light: a lozenge facing us is all it needs to be, this far off. */
const dot = (m: Mesh, [x, y, z]: P3, r: number, c: RGB, glow: number): void => face(m, [[x - r, y, z], [x, y - r, z], [x + r, y, z], [x, y + r, z]], [0, 0, 1], c, MAT.wax, glow);

/** Where there is still a lamp in the street: the middle of each, how long, and whether it is one of the three. */
const LIT: Array<{ x: number; d: number; n: number; saved: boolean }> = [];
for (let j = 0; LIT.length < 41 && j < 400; j++) {
  const d = 13.2 + 34 * rnd(j, 1) ** 1.5;
  const x = at(40 + 880 * rnd(j, 2), d);
  const [rx, half] = river(d);
  if (abs(x - rx) < half + 1.1 || (abs(x - COURT[0]) < 1.5 && d > 22 && d < 31)) continue;
  LIT.push({ x, d, n: 4 + floor(rnd(j, 3) * 5), saved: LIT.length < 3 });
}

/** The nearest of them, which light the roofs about them. */
const NEAR = LIT.slice().sort((a, b) => a.d - b.d).slice(0, 7);

export function topview(m: Mesh): void {
  const none: PointLight[] = [];
  const g = new Fig(m, none, [0, 0, 0], 1, 1, 0, 0.05);
  // The sky: the night, paler along its edge, and the fires of the Downs under it far downriver.
  const D = 86;
  const cols = 24;
  const rows = 12;
  const sky = (px: number, up: number): RGB => {
    const k = max(0, 1 - up * 3.2) ** 2;
    const base = mixc(mul(C.panel, 0.45), mul(C.slate, 1.15), k);
    const e = max(0, 1 - hypot((px - 828) / 250, up * 2.7));
    return mixc(base, mixc(C.plum, C.ember, Math.min(1, e * 1.5)), Math.min(1, e * 1.15));
  };
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const X = (k: number): number => (k / cols) * 1000 - 20;
    const up = (k: number): number => (k / rows) ** 1.4;
    const P = (k: number, q: number): P3 => [at(X(k), D), 2.3 + up(q) * 15.4 - 0.3, Z(D)];
    face(m, [P(i, r), P(i + 1, r), P(i + 1, r + 1), P(i, r + 1)], [0, 0, 1], [sky(X(i), up(r)), sky(X(i + 1), up(r)), sky(X(i + 1), up(r + 1)), sky(X(i), up(r + 1))], MAT.paper, 1.05, 0.42);
  }
  for (let i = 0; i < 90; i++) {
    const px = rnd(i, 21) * 960;
    const y = 2.9 + 12 * rnd(i, 22);
    if (px > 620 && y < 7) continue;
    dot(m, [at(px, D - 1), y, Z(D - 1)], 0.05 + 0.05 * rnd(i, 23), mul(C.bone, 0.6 + rnd(i, 24)), 1.4);
  }
  // The Downs themselves, black against it, and the kilns' mouths.
  for (let i = -36; i < 30; i++) {
    const h = (k: number): number => (0.16 + 0.84 * max(0, Math.min(1, (k + 4) / 12))) * (0.5 + 0.55 * sin(k * 0.5) ** 2 + 0.25 * rnd(k, 5));
    const X = (k: number): number => at(540 + k * 16, 80);
    face(m, [[X(i), 1.4, Z(80)], [X(i + 1), 1.4, Z(80)], [X(i + 1), 2.3 + h(i + 1), Z(80)], [X(i), 2.3 + h(i), Z(80)]], [0, 0, 1], mul(C.ink, 0.6), MAT.earth, 1.01);
    if (i > 6 && i % 3 === 1) g.ball([X(i), 2.35 + h(i) * 0.6, Z(79)], [0.16, 0.1, 0.05], { c: C.ember, mat: MAT.wax, glow: 2.4, seg: 6 });
  }
  // The city, row behind row of roofs, going round the river.
  let d = 11.6;
  for (let r = 0; d < 78; r++) {
    const step = 0.48 + (d - 11) * 0.036;
    const [rx, half] = river(d);
    const L = at(-30, d);
    const R = at(990, d);
    for (const [a, b] of [[L, rx - half], [rx + half, R]]) {
      if (b <= a) continue;
      face(m, [[a, 0.03, Z(d)], [b, 0.03, Z(d)], [b, 0.03, Z(d + step * 1.02)], [a, 0.03, Z(d + step * 1.02)]], [0, 1, 0], mul(C.panel, 0.55), MAT.stone, 0);
      // The quay it is walled with.
      const e = a === L ? b : a;
      g.box([e, 0.03, Z(d + step / 2)], [0.03, 0.05, step / 2], { c: mul(C.slate, 0.8), mat: MAT.stone });
    }
    // The river, the palest thing in it: what there is of the sky, lying in the streets.
    face(m, [[rx - half, 0.02, Z(d)], [rx + half, 0.02, Z(d)], [river(d + step)[0] + river(d + step)[1], 0.02, Z(d + step)], [river(d + step)[0] - river(d + step)[1], 0.02, Z(d + step)]], [0, 1, 0], mul(mixc(C.slate, C.frost, 0.25), 0.75 + 0.35 * rnd(r, 12)), MAT.water, 0.5);
    let x = L + rnd(r, 1) * 0.4;
    for (let i = 0; x < R; i++) {
      const w = (0.25 + 0.24 * rnd(r * 61 + i, 2)) * (1 + (d - 11) * 0.022);
      const gap = rnd(r * 61 + i, 3) > 0.86 ? 0.2 : 0.015;
      const x1 = x + w;
      const mid = x + w / 2;
      const [cx, , cz] = COURT;
      if (abs(mid - rx) > half + 0.1 && !(abs(mid - cx) < 1.35 && abs(Z(d) - cz) < 1.1)) {
        const h = (0.13 + 0.17 * rnd(r * 61 + i, 4)) * (1 + (d - 11) * 0.012);
        const deep = step * 0.72;
        const z0 = Z(d);
        const top = h + w * 0.42;
        const c = mul(mixc(C.slate, C.plum, 0.4 * rnd(i, r)), 0.95 + 0.8 * rnd(r * 61 + i, 5));
        const roof = mul(mixc(C.panel, C.slate, 0.4 + 0.6 * rnd(i, r + 6)), 2.2);
        if (rnd(i, r + 7) > 0.35) {
          // Gable to us.
          face(m, [[x, 0, z0], [x1, 0, z0], [x1, h, z0], [x, h, z0]], [0, 0.1, 1], c, MAT.stone);
          face(m, [[x, h, z0], [x1, h, z0], [mid, top, z0], [mid, top, z0]], [0, 0.1, 1], c, MAT.stone);
          face(m, [[x, h, z0], [mid, top, z0], [mid, top, z0 - deep], [x, h, z0 - deep]], [-0.7, 0.7, 0], roof, MAT.wood);
          face(m, [[mid, top, z0], [x1, h, z0], [x1, h, z0 - deep], [mid, top, z0 - deep]], [0.7, 0.7, 0], mul(roof, 0.7), MAT.wood);
        } else {
          face(m, [[x, 0, z0], [x1, 0, z0], [x1, h, z0], [x, h, z0]], [0, 0.1, 1], c, MAT.stone);
          face(m, [[x, h, z0 + 0.01], [x1, h, z0 + 0.01], [x1, top, z0 - deep / 2], [x, top, z0 - deep / 2]], [0, 0.75, 0.65], roof, MAT.wood);
        }
        if (d < 24 && rnd(i, r + 8) > 0.6) g.box([mid + w * 0.22, top, z0 - deep * 0.4], [0.018, 0.06, 0.018], { c, mat: MAT.stone });
      }
      x = x1 + gap;
    }
    d += step;
  }
  // The streets that still have a lamp in them.
  LIT.forEach((s, j) => {
    const c = s.saved ? mul(C.gold, 1.5) : mul(mixc(C.gold, C.brass, 0.5), 1.1);
    const gap = 0.17 + s.d * 0.004;
    const y = 0.3 + s.d * 0.006;
    const run = (rnd(j, 9) - 0.5) * 0.5;
    for (let i = 0; i < s.n; i++) {
      const x = s.x + (i - s.n / 2) * gap;
      const z = Z(s.d) + (i - s.n / 2) * gap * run;
      dot(m, [x, y, z], 0.02 + s.d * 0.0009, c, 2.6);
      // What it falls on, a house's height of it.
      face(m, [[x - gap / 2, 0.05, z - 0.03], [x + gap / 2, 0.05, z - 0.03], [x + gap / 2, y - 0.02, z - 0.03], [x - gap / 2, y - 0.02, z - 0.03]], [0, 0, 1], mul(C.brass, 0.42), MAT.stone, 0.75);
    }
  });
  // The Court of Names: steps, columns, a long roof, higher than anything round it.
  const [cx, , cz] = COURT;
  const c = mul(mixc(C.dust, C.lilac, 0.45), 1.5);
  for (let i = 0; i < 4; i++) g.box([cx, 0.06 + i * 0.1, cz - i * 0.02], [1.25 - i * 0.07, 0.055, 0.8 - i * 0.05], { c: mul(c, 0.8 + i * 0.07), mat: MAT.stone });
  g.box([cx, 0.85, cz - 0.15], [0.9, 0.45, 0.5], { c: mul(c, 0.12), mat: MAT.stone });
  for (let i = 0; i < 9; i++) g.tube([[cx - 0.92 + i * 0.23, 0.42, cz + 0.5], [cx - 0.92 + i * 0.23, 1.24, cz + 0.5]], [0.055, 0.045], { c: mul(c, 1.25), mat: MAT.stone, seg: 7, glow: 0.12 });
  g.box([cx, 1.3, cz], [1.05, 0.07, 0.62], { c: mul(c, 1.2), mat: MAT.stone });
  face(m, [[cx - 1.08, 1.37, cz + 0.63], [cx + 1.08, 1.37, cz + 0.63], [cx, ROOF + 0.06, cz + 0.63], [cx, ROOF + 0.06, cz + 0.63]], [0, 0, 1], mul(c, 1.05), MAT.stone);
  for (const s of [-1, 1]) face(m, [[cx + s * 1.1, 1.37, cz + 0.64], [cx, ROOF + 0.08, cz + 0.64], [cx, ROOF + 0.08, cz - 0.6], [cx + s * 1.1, 1.37, cz - 0.6]], [s * 0.3, 0.95, 0], mul(c, 0.8), MAT.stone);
  // The louvre they are looking through: stone at each side, a slat above and one below.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.box([s * (1.74 + (i % 2) * 0.012), 1.62 + i * 0.32, 10], [0.14, 0.152, 0.2], { c: mul(C.slate, 0.42 + 0.22 * rnd(i, s)), mat: MAT.stone });
  for (const y of [1.55, 3.02]) g.box([0, y, 10], [1.75, 0.022, 0.14], { c: mul(mixc(C.brass, C.panel, 0.5), 0.4), mat: MAT.wood }, [1, 0, 0], [0, 0.8, 0.6]);
}

/** Somebody veiled, very small and very still, on the Court's roof; the lamps nearest; smoke over the kilns. */
export function topviewMoves(m: Mesh, lights: PointLight[], t: number): void {
  const [cx, , cz] = COURT;
  const v = new Fig(m, lights, [cx + 0.02, ROOF + 0.07, cz + 0.6], 1, 1, 0, 0.02);
  const sway = 0.012 * sin(t * 0.8);
  v.tube([[0, 0, 0], [0, 0.1, 0], [sway * 0.5, 0.2, 0], [sway, 0.27, 0], [sway, 0.31, 0]], [0.085, 0.055, 0.04, 0.034, 0.01], { c: mul(C.lilac, 1.3), mat: MAT.cloth, seg: 9, glow: 0.75, fold: 0.2, folds: 5 });
  for (const s of [-1, 1]) v.strip([[sway, 0.24, 0], [s * 0.05 + sway, 0.14, -0.01], [s * 0.1 + sway * 3 * cos(t * 0.7), 0.05, -0.02]], [0.01, 0.05, 0.02], [0, 0, 1], { c: C.lilac, mat: MAT.cloth, glow: 0.6 });
  NEAR.forEach((s, i) => lights.push({ p: [s.x, 0.7, Z(s.d) + 0.25], r: 0.9, c: mul([2.2, 1.35, 0.55], 0.9 + 0.1 * sin(t * 3 + i * 2)) }));
  lights.push({ p: [at(828, 70), 3.5, Z(70)], r: 16, c: mul([1.6, 0.6, 0.3], 0.9 + 0.1 * sin(t * 0.9)) });
}
