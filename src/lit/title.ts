// The first page, on the lit look: the gate of the drowned court by night, with the game's name standing on it in
// wrought brass. Sera has just come through it in somebody's boat. What never moves is built once (titlePlace); what
// does is built every frame (titleLive). The numbers are metres.

import { CAM, MAT, Mesh, P3, PointLight, RGB, VIEW_W, metre, swayAt } from './gl';
import { C, Fig, mix3, mixc, mul } from './body';
import { snug, TAU, bloom, frac, hoop, lerp, prof, rnd, sheet, smooth } from './cast3';
import { barnacle, line } from './cast4';

const { sin, cos, max, min, abs, sqrt } = Math;

/** Where the words that belong on the page go (cells), so the page and the scene agree. */
export const TITLE = { name: 21.4, court: 23.2, menu: 41.6, keys: 50.1 };

/** Somewhere on the page, as metres at a depth. */
const atPage = (px: number, py: number, z: number): P3 => [(px - VIEW_W / 2) * metre(z), CAM.h - (py - CAM.hz) * metre(z), z];

// ---------------------------------------------------------------- letters, cut from bar

type Pt = [number, number];
/** One stroke: where it goes, in letter heights, and how broad it is along the way. */
interface Stroke {
  p: Pt[];
  w: number[];
  shut?: boolean;
}
const THICK = 0.185;
const THIN = 0.1;
const bar = (a: Pt, b: Pt, w: number): Stroke => ({ p: [a, b], w: [w, w] });
/** Round a middle from one angle to another (degrees, 0 to the right, 90 up), broad at the sides and fine at the top. */
const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n: number, shut = false): Stroke => {
  const p: Pt[] = [];
  const w: number[] = [];
  for (let i = 0; i <= n; i++) {
    const q = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    p.push([cx + cos(q) * rx, cy + sin(q) * ry]);
    w.push(lerp(THIN, THICK, abs(cos(q)) ** 1.5));
  }
  return { p, w, shut };
};
const foot = (x: number, y: number, w = 0.34): Stroke => bar([x - w / 2, y], [x + w / 2, y], 0.055);
/** The capitals the name needs: how wide each is, and what it is made of. */
const CAPS: Record<string, { w: number; s: Stroke[] }> = {
  A: { w: 0.92, s: [bar([0.1, 0.02], [0.455, 0.99], THIN), bar([0.47, 0.99], [0.82, 0.02], THICK), bar([0.24, 0.34], [0.68, 0.34], 0.08), foot(0.1, 0.028, 0.26), foot(0.82, 0.028, 0.3)] },
  E: { w: 0.7, s: [bar([0.17, 0.02], [0.17, 0.98], THICK), bar([0.1, 0.945], [0.64, 0.945], THIN), bar([0.2, 0.52], [0.5, 0.52], 0.09), bar([0.1, 0.055], [0.68, 0.055], THIN), bar([0.63, 0.97], [0.63, 0.77], 0.055), bar([0.67, 0.03], [0.67, 0.25], 0.055), bar([0.5, 0.42], [0.5, 0.62], 0.05)] },
  T: { w: 0.82, s: [bar([0.41, 0.02], [0.41, 0.95], THICK), bar([0.03, 0.945], [0.79, 0.945], THIN), bar([0.045, 0.97], [0.045, 0.74], 0.055), bar([0.775, 0.97], [0.775, 0.74], 0.055), foot(0.41, 0.028)] },
  H: { w: 0.94, s: [bar([0.2, 0.02], [0.2, 0.98], THICK), bar([0.74, 0.02], [0.74, 0.98], THICK), bar([0.22, 0.52], [0.72, 0.52], 0.09), foot(0.2, 0.028), foot(0.74, 0.028), foot(0.2, 0.972), foot(0.74, 0.972)] },
  R: { w: 0.84, s: [bar([0.19, 0.02], [0.19, 0.98], THICK), bar([0.08, 0.945], [0.4, 0.945], THIN), arc(0.38, 0.72, 0.21, 0.225, 90, -90, 9), bar([0.2, 0.495], [0.4, 0.495], THIN), bar([0.4, 0.49], [0.76, 0.03], 0.165), foot(0.19, 0.028), foot(0.79, 0.028, 0.2)] },
  B: { w: 0.78, s: [bar([0.19, 0.02], [0.19, 0.98], THICK), bar([0.08, 0.945], [0.38, 0.945], THIN), arc(0.36, 0.745, 0.18, 0.2, 90, -90, 8), bar([0.2, 0.54], [0.4, 0.54], 0.09), arc(0.39, 0.295, 0.225, 0.24, 90, -90, 9), bar([0.08, 0.055], [0.4, 0.055], THIN)] },
  L: { w: 0.7, s: [bar([0.18, 0.02], [0.18, 0.98], THICK), bar([0.07, 0.055], [0.68, 0.055], THIN), bar([0.67, 0.03], [0.67, 0.27], 0.055), foot(0.18, 0.972)] },
  O: { w: 0.96, s: [arc(0.48, 0.5, 0.375, 0.45, 0, 360, 26, true)] },
  M: { w: 1.14, s: [bar([0.15, 0.02], [0.2, 0.98], THIN), bar([0.23, 0.98], [0.56, 0.1], THICK), bar([0.57, 0.1], [0.89, 0.98], THIN), bar([0.92, 0.98], [0.97, 0.02], THICK), foot(0.15, 0.028, 0.26), foot(0.97, 0.028, 0.3), foot(0.18, 0.972, 0.2), foot(0.93, 0.972, 0.2)] },
};

/** A bar of metal along a line, its front edges taken off, so light catches it all the way round. */
function forge(m: Mesh, o: P3, S: number, s: Stroke, deep: number, hue: (y: number) => RGB, gs: number): void {
  const n = s.p.length;
  const E = 0.034;
  const nor: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = s.p[i ? i - 1 : s.shut ? n - 2 : 0];
    const b = s.p[i < n - 1 ? i + 1 : s.shut ? 1 : n - 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    nor.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]);
  }
  // Across the bar: the back, a side, the bevel, the face, the other bevel, the other side.
  const cut = (w: number): Array<[number, number, number, number]> => {
    const e = min(E, w * 0.3);
    return [[-w / 2, -deep, -1, 0], [-w / 2, deep - e, -1, 0], [-w / 2, deep - e, -0.72, 0.7], [-w / 2 + e, deep, -0.72, 0.7], [-w / 2 + e, deep, 0, 1], [w / 2 - e, deep, 0, 1], [w / 2 - e, deep, 0.72, 0.7], [w / 2, deep - e, 0.72, 0.7], [w / 2, deep - e, 1, 0], [w / 2, -deep, 1, 0]];
  };
  const rows: number[][] = [];
  let along = 0;
  for (let i = 0; i < n; i++) {
    if (i) along += Math.hypot(s.p[i][0] - s.p[i - 1][0], s.p[i][1] - s.p[i - 1][1]);
    const [x, y] = s.p[i];
    const [nx, ny] = nor[i];
    rows.push(cut(s.w[i]).map(([a, d, na, nd]) => m.vert([o[0] + (x + nx * a) * S, o[1] + (y + ny * a) * S, o[2] + d * S], [nx * na, ny * na, nd], a * S + (nd < 0.1 ? d * S : 0), along * S, hue(y), 0.55, MAT.metal, gs, 1, 0.9)));
  }
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 10; k += 2) {
    m.tri(rows[i][k], rows[i][k + 1], rows[i + 1][k]);
    m.tri(rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
  }
  if (!s.shut) for (const i of [0, n - 1]) {
    // The ends.
    const a = s.p[i];
    const b = s.p[i ? i - 1 : 1];
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const N: P3 = [(a[0] - b[0]) / l, (a[1] - b[1]) / l, 0];
    const q = [0, 1, 3, 5, 7, 9].map((k) => {
      const c = cut(s.w[i])[k];
      return m.vert([o[0] + (a[0] + nor[i][0] * c[0]) * S, o[1] + (a[1] + nor[i][1] * c[0]) * S, o[2] + c[1] * S], N, c[0] * S, c[1] * S, hue(a[1]), 0.4, MAT.metal, gs, 1, 0.5);
    });
    for (let k = 1; k + 1 < q.length; k++) m.tri(q[0], q[k], q[k + 1]);
  }
}

// ---------------------------------------------------------------- what stands there

const NAME = 'AETHERBLOOM';
const NAME_Z = -4;
const GATE = { x: 0, y: 0, S: 0 };

export interface TitlePlace {
  mesh: Mesh;
  lamps: Array<PointLight & { seed: number }>;
  moon: P3;
  sky: Uint8Array;
}

export function titlePlace(): TitlePlace {
  const mesh = new Mesh();
  const none: PointLight[] = [];
  const lamps: TitlePlace['lamps'] = [];
  const at = (x: number, z: number, y = 0, yaw = 0, gs = 0.08): Fig => new Fig(mesh, none, [x, y, z], 1, 1, yaw, gs);
  const stone = mixc(C.slate, C.dust, 0.35);
  const pale = mixc(C.dust, C.bone, 0.25);

  // The sky's own sheet, a shade lighter toward the horizon. The clouds are hung on it by the renderer.
  const SW = 320;
  const SH = 76;
  const sky = new Uint8Array(SW * SH * 4);
  for (let y = 0; y < SH; y++) {
    const v = y / (SH - 1);
    const c = mixc(mixc([0.012, 0.018, 0.045], [0.05, 0.07, 0.17], smooth(v)), [0.2, 0.18, 0.3], v ** 5 * 0.75);
    for (let x = 0; x < SW; x++) {
      const near = Math.exp(-(((x / SW - 0.8) * 2.6) ** 2) - ((v - 0.2) * 1.6) ** 2);
      for (let k = 0; k < 3; k++) sky[(y * SW + x) * 4 + k] = 255 * min(1, c[k] * (1 + 1.1 * near) + 0.02 * near);
      sky[(y * SW + x) * 4 + 3] = 255;
    }
  }
  const Z = -46;
  const W = (VIEW_W / 2) * metre(Z) * 1.02;
  const top = CAM.h + (CAM.hz + 4) * metre(Z);
  const q = [[-W, 0, 0, 1], [W, 0, 1, 1], [W, top, 1, 0], [-W, top, 0, 0]].map(([x, y, u, v]) => mesh.vert([x, y, Z], [0, 0, 1], u, v, [1, 1, 1], 0, MAT.matte, 1, 1, 0));
  mesh.tri(q[0], q[1], q[2]);
  mesh.tri(q[0], q[2], q[3]);

  // The moon.
  const moon = atPage(742, 62, -44);
  new Fig(mesh, none, moon, 1, 1, 0, 0.17).ball([0, 0, 0], 41 * metre(-44), { c: (u, v) => mul(mixc(C.paper, C.lilac, max(0, min(0.75, 0.5 + 0.9 * sin(u * 23 + 1) * sin(v * 11 + u * 7)))), 1.1), mat: MAT.relief, glow: 1.25, seg: 22, rim: 0 });

  // Vell, a long way back: gables to the roofline in the water, and somebody still up.
  for (let i = 0; i < 24; i++) {
    const w = 1.5 + 1.6 * rnd(i, 1);
    const h = 1.6 + 2.2 * rnd(i, 2) + (abs(i - 11.5) > 8 ? 1.2 : 0);
    const x = -21 + i * 1.85;
    const z = -24 - 4 * rnd(i, 3);
    const g = at(x, z, 0, 0, 0.14);
    const wall = mul(mixc(C.slate, C.plum, 0.5 * rnd(i, 4)), 0.42);
    g.box([0, h / 2, 0], [w / 2, h / 2, 0.8], { c: wall, mat: MAT.stone, rim: 0 });
    for (const s of [-1, 1]) g.strip([[s * (w / 2 + 0.12), h - 0.08, 0], [0, h + w * 0.55, 0]], 1.7, [0, 0, 1], { c: mul(C.plum, 0.5), mat: MAT.wood });
    const t = [mesh.vert([x - w / 2, h, z + 0.8], [0, 0, 1], 0, 0, wall, 0, MAT.stone, 0.14, 1, 0), mesh.vert([x + w / 2, h, z + 0.8], [0, 0, 1], w, 0, wall, 0, MAT.stone, 0.14, 1, 0), mesh.vert([x, h + w * 0.55, z + 0.8], [0, 0, 1], w / 2, w * 0.5, wall, 0, MAT.stone, 0.14, 1, 0)];
    mesh.tri(t[0], t[1], t[2]);
    for (let k = 0; k < 3; k++) if (rnd(i, 6 + k) > 0.55) g.box([(k - 1) * w * 0.28, 0.6 + 0.75 * Math.floor(rnd(i, 9 + k) * (h / 0.9)), 0.82], [0.13, 0.2, 0.02], { c: mixc(C.gold, C.ember, rnd(i, 12)), mat: MAT.paper, glow: 0.9 });
  }

  // The court's own arcade, standing in it to the springing of the arches; some have gone.
  const AZ = -12;
  const pier = 1.62;
  for (let i = 0; i < 15; i++) {
    const x = -11.3 + i * pier;
    const g = at(x, AZ, 0, 0, 0.085);
    const c = mul(mixc(stone, C.lilac, 0.15 + 0.2 * rnd(i, 1)), 0.75);
    const gone = i === 4 || i === 11;
    g.tube([[0, -0.2, 0], [0, 0.12, 0], [0, 0.17, 0], [0, gone ? 0.7 : 1.38, 0], [0, gone ? 0.74 : 1.5, 0]], [[0.2, 0.2], [0.2, 0.2], [0.14, 0.14], [0.125, 0.125], gone ? [0.09, 0.05] : [0.22, 0.22]], { c, mat: MAT.stone, seg: 10 });
    if (gone || i === 3 || i === 10 || i === 14) continue;
    // A pointed arch to the next, with a wall over it.
    const arch = (k: number): P3[] => line(10, (v) => { const e = v * 2 - 1; const r = pier / 2; return [r + e * r * k, 1.5 + 0.86 * (1 - abs(e) ** 1.7) * k, 0]; });
    g.tube(arch(1), [0.09], { c: mul(c, 1.15), mat: MAT.stone, seg: 7 }, false);
    const A = arch(1.0);
    for (let j = 0; j < 10; j++) {
      const a = A[j];
      const b = A[j + 1];
      const yT = 2.72;
      const vs = [[a[0], a[1]], [b[0], b[1]], [b[0], yT], [a[0], yT]].map(([px, py]) => mesh.vert([x + px, py, AZ], [0, 0, 1], px, -py, mul(c, 0.8), 0, MAT.stone, 0.085, 1, 0));
      mesh.tri(vs[0], vs[1], vs[2]);
      mesh.tri(vs[0], vs[2], vs[3]);
    }
    g.box([pier / 2, 2.78, 0.02], [pier / 2 + 0.02, 0.07, 0.17], { c: mul(c, 1.2), mat: MAT.stone });
    if (i % 2) g.ball([pier / 2, 2.46, 0.0], [0.13, 0.13, 0.05], { c: mul(C.gold, 0.8), mat: MAT.glass, glow: 0.4, seg: 8 });
    // Ivy, or what ivy turns into under water, off the cornice.
    if (rnd(i, 5) > 0.35) {
      const h = at(x + 0.3 + rnd(i, 6), AZ + 0.2, 0, 0, 0.07);
      h.hang = 2.8;
      h.give = 0.35;
      for (let k = 0; k < 6; k++) h.strip(line(4, (v) => [k * 0.09 + 0.05 * sin(v * 5 + k), 2.8 - (0.35 + 0.6 * rnd(i, k + 20)) * v, 0]), [0.09, 0.1, 0.08, 0.06, 0.01], [1, 0, 0], { c: mul(mixc(C.teal, C.sage, rnd(k, i)), 0.6), mat: MAT.leaf });
    }
  }
  // Light, a long way in.
  for (const [x, k] of [[-5.4, 1], [2.8, 0.7], [6.6, 0.8]]) {
    const g = at(x, AZ - 2.6);
    g.box([0, 0.95, 0], [0.24, 0.55, 0.02], { c: mul(C.gold, k), mat: MAT.paper, glow: 1.0 * k, rim: 0 });
    for (const s of [-1, 0, 1]) g.box([s * 0.24, 0.95, 0.03], [0.02, 0.57, 0.02], { c: mul(C.brass, 0.3), mat: MAT.wood });
    lamps.push({ p: [x, 1.0, AZ - 1.2], r: 2.6, c: mul([2.2, 1.3, 0.55], k), seed: x });
  }

  // The two bell towers of the Court of Names, one either side of the page.
  for (const [px, s, H] of [[64, -1, 6.1], [902, 1, 5.5]]) {
    const z = -9.5;
    const g = at((px - VIEW_W / 2) * metre(z), z, 0, 0.12 * -s, 0.085);
    const c = mul(mixc(stone, C.lilac, 0.2), 0.62);
    const w = 0.78;
    g.box([0, H * 0.36, 0], [w, H * 0.36, w], { c, mat: MAT.stone, rim: 0.3 });
    for (const x of [-1, 1]) for (let k = 0; k < 3; k++) g.box([x * w, (0.5 + k * 0.62) * H * 0.24 + 0.1, w], [0.13 - 0.025 * k, H * 0.15, 0.13 - 0.02 * k], { c: mul(c, 1.15), mat: MAT.stone });
    for (const y of [0.3, 0.52, 0.72]) g.box([0, y * H, 0], [w + 0.07, 0.05, w + 0.07], { c: mul(c, 1.35), mat: MAT.stone });
    // The belfry, open, with a bell in it.
    for (const x of [-1, 1]) for (const e of [-1, 1]) g.box([x * (w - 0.12), H * 0.81, e * (w - 0.12)], [0.12, H * 0.09, 0.12], { c, mat: MAT.stone });
    g.box([0, H * 0.905, 0], [w + 0.06, 0.06, w + 0.06], { c: mul(c, 1.35), mat: MAT.stone });
    const b = at((px - VIEW_W / 2) * metre(z), z, 0, 0, 0.06);
    b.hang = H * 0.89;
    b.give = 0.9;
    b.tube([[0, H * 0.885, 0], [0, H * 0.87, 0], [0, H * 0.83, 0], [0, H * 0.775, 0], [0, H * 0.752, 0]], [0.05, 0.18, 0.24, 0.31, 0.4], { c: mul(C.brass, 0.95), mat: MAT.metal, seg: 14, glow: 0.12 }, false);
    // The spire.
    const tip: P3 = [0, H * 1.32, 0];
    const base = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as Pt[]).map(([x, e]): P3 => [x * (w + 0.03), H * 0.92, e * (w + 0.03)]);
    for (let k = 0; k < 4; k++) sheet(g, (u, v) => mix3(tip, mix3(base[(k + 1) % 4], base[k], u), 0.01 + 0.99 * v), 4, 9, { c: (u, v) => mul(mixc(C.slate, C.plum, 0.4), 0.62 + 0.16 * (Math.floor(v * 9 + u * 2) % 2)), mat: MAT.stone, rim: 0.6 });
    // Lancets, some of them lit.
    for (let k = 0; k < 3; k++) {
      const y = H * (0.14 + 0.23 * k);
      const on = k !== (s > 0 ? 1 : 0);
      g.box([0, y, w + 0.012], [0.12, 0.27, 0.012], { c: on ? mixc(C.gold, C.ember, 0.3 * k) : [0.02, 0.03, 0.06], mat: on ? MAT.paper : MAT.glass, glow: on ? 0.95 : 0 });
      for (const e of [-1, 1]) g.box([e * 0.14, y, w + 0.03], [0.025, 0.31, 0.03], { c: mul(c, 1.4), mat: MAT.stone });
      g.tube([[-0.14, y + 0.3, w + 0.03], [0, y + 0.44, w + 0.03], [0.14, y + 0.3, w + 0.03]], [0.03], { c: mul(c, 1.4), mat: MAT.stone, seg: 5 });
    }
  }

  // The gate. Two posts out of the water, a beam between, and the name standing on the beam.
  const S = 1.12;
  const gap = 0.1;
  const wide = [...NAME].reduce((n, ch) => n + CAPS[ch].w + gap, -gap) * S;
  const left = -wide / 2;
  const y0 = atPage(0, 176, NAME_Z)[1];
  Object.assign(GATE, { x: left, y: y0, S });
  const hue = (y: number): RGB => mul(mixc(mul(C.brass, 0.95), C.gold, smooth(max(0, min(1, y * 1.15)))), 1.02);
  let x = left;
  for (const ch of NAME) {
    for (const s of CAPS[ch].s) forge(mesh, [x, y0, NAME_Z], S, s, 0.085, hue, 0.052);
    x += (CAPS[ch].w + gap) * S;
  }
  const G = at(0, NAME_Z, 0, 0, 0.05);
  const iron = mixc(C.dust, C.brass, 0.4);
  const ends = wide / 2 + 0.22;
  G.box([0, y0 - 0.055, 0], [ends + 0.12, 0.035, 0.12], { c: mul(iron, 1.05), mat: MAT.metal });
  for (const s of [-1, 1]) G.box([s * (ends + 2.02) / 2, y0 - 0.2, 0], [(ends - 2.02) / 2, 0.018, 0.05], { c: mul(iron, 0.95), mat: MAT.metal });
  // Scrolls between the two rails.
  for (let i = 0; i < 30; i++) {
    const cx = lerp(-ends + 0.2, ends - 0.2, i / 29);
    if (abs(cx) < 1.95) continue;
    G.tube(line(8, (v) => { const a = v * TAU * 0.85 + (i % 2 ? 0 : 3.1); return [cx + cos(a) * (0.075 - 0.05 * v), y0 - 0.128 + sin(a) * (0.055 - 0.035 * v), 0]; }), [0.0095], { c: mul(C.brass, 0.85), mat: MAT.metal, seg: 5 }, false);
  }
  for (const s of [-1, 1]) {
    const px = s * (ends - 0.06);
    G.tube([[px, -0.3, 0], [px, 0.25, 0], [px, 0.3, 0], [px, y0 - 0.32, 0], [px, y0 - 0.27, 0], [px, y0 - 0.06, 0]], [0.12, 0.12, 0.066, 0.056, 0.09, 0.075], { c: mul(iron, 0.95), mat: MAT.metal, seg: 9 });
    // A bracket, curling in under the beam, and a finial for the birds.
    G.tube(line(16, (v) => { const a = v * 5.2; const r = 0.3 * (1 - 0.68 * v); return [px - s * (0.36 - 0.3 + r * cos(a) * -1 + 0.3), y0 - 0.56 + r * sin(a), 0]; }), [0.022, 0.021, 0.02, 0.019, 0.018, 0.017, 0.016, 0.015, 0.014, 0.013, 0.012], { c: mul(C.brass, 0.95), mat: MAT.metal, seg: 6 }, false);
    G.ball([px, y0 + 0.06, 0], 0.085, { c: mul(C.gold, 0.9), mat: MAT.metal, seg: 9 });
    G.tube([[px, y0 + 0.13, 0], [px, y0 + 0.3, 0]], [0.03, 0.003], { c: mul(C.gold, 0.9), mat: MAT.metal, seg: 7 });
    for (let k = 0; k < 6; k++) barnacle(at(px, NAME_Z), [0.1 * cos(k * 1.3), 0.05 + 0.03 * k, 0.1 * abs(sin(k * 1.3)) + 0.03], 0.03, [cos(k * 1.3), 0.2, abs(sin(k * 1.3))]);
  }
  lamps.push({ p: [0, y0 - 0.5, NAME_Z + 1.1], r: 3.2, c: [0.9, 0.7, 0.42], seed: 4 });
  // Under the middle of it, the board that says what kind of book this is. (The words are the page's.)
  const b0 = atPage(480 - 128, 183, NAME_Z);
  const b1 = atPage(480 + 128, 224, NAME_Z);
  const mid: P3 = [0, (b0[1] + b1[1]) / 2, 0.02];
  const hw = (b1[0] - b0[0]) / 2;
  const hh = (b0[1] - b1[1]) / 2;
  G.box(mid, [hw, hh, 0.03], { c: mul(C.panel, 0.75), mat: MAT.wood, rim: 0 });
  for (const s of [-1, 1]) {
    G.box([0, mid[1] + s * hh, 0.04], [hw + 0.03, 0.016, 0.035], { c: mul(C.brass, 1.0), mat: MAT.metal, glow: 0.12 });
    G.box([s * hw, mid[1], 0.04], [0.016, hh, 0.035], { c: mul(C.brass, 1.0), mat: MAT.metal, glow: 0.12 });
    for (const e of [-1, 1]) G.ball([s * hw, mid[1] + e * hh, 0.07], 0.034, { c: C.gold, mat: MAT.metal, seg: 7, glow: 0.12 });
  }

  // The one who sat in judgement here, up to the waist, with weed on her, still holding the list.
  const zS = 1.6;
  const J = at((806 - VIEW_W / 2) * metre(zS), zS, -0.42, 0, 0.05);
  J.turn(2.35);
  const carved = (u: number, v: number): RGB => mul(mixc(mul(pale, 1.0), mul(C.teal, 0.62), max(0, min(1, (v - 0.52) * 2.6 + 0.35 * sin(u * 23 + v * 9)))), 0.92 + 0.12 * sin(u * 31));
  J.tube(line(12, (v) => [0.02 - 0.03 * v, 1.36 - 1.4 * v, 0]), line(12, () => [0, 0, 0]).map((_, i): [number, number] => { const e = prof([[0, 0.07, 0.09], [0.07, 0.13, 0.21], [0.3, 0.15, 0.18], [0.5, 0.19, 0.22], [1, 0.3, 0.33]], i / 12); return [e[0], e[1]]; }), { c: carved, mat: MAT.stone, fold: 0.13, folds: 11, seg: 34, rim: 1.2 }, false);
  const hd: P3 = [0.08, 1.54, 0];
  J.tube([[0.0, 1.3, 0], [0.05, 1.45, 0]], [0.075, 0.062], { c: mul(pale, 0.9), mat: MAT.stone, seg: 9 });
  J.ball(hd, [0.092, 0.128, 0.088], { c: mul(pale, 1.05), mat: MAT.stone, seg: 13 });
  J.ball([hd[0] + 0.092, hd[1] - 0.012, 0], [0.02, 0.034, 0.013], { c: mul(pale, 1.05), mat: MAT.stone, seg: 6 });
  for (const s of [-1, 1]) J.ball([hd[0] + 0.078, hd[1] + 0.022, s * 0.034], [0.012, 0.011, 0.02], { c: mul(pale, 0.45), mat: MAT.stone, seg: 6, rim: 0 });
  J.strip([[hd[0] + 0.09, hd[1] - 0.066, -0.026], [hd[0] + 0.096, hd[1] - 0.068, 0], [hd[0] + 0.09, hd[1] - 0.066, 0.026]], 0.011, [0, 1, 0], { c: mul(pale, 0.5), mat: MAT.stone, rim: 0 });
  // Her veil, falling to the shoulders.
  sheet(J, (u, v) => { const a = lerp(0.62, TAU - 0.62, u); const e = prof([[0, 0.03, 0.155], [0.3, 0.13, 0.09], [0.6, 0.135, -0.05], [1, 0.21, -0.24]], v); return [hd[0] - 0.03 * v + cos(a) * e[0] * 0.95, hd[1] + e[1], sin(a) * e[0]]; }, 22, 9, { c: (u, v) => mul(carved(u, 0.2 * v), 1.05 + 0.2 * sin(u * 60)), mat: MAT.stone, rim: 1.2 });
  for (const s of [-1, 1]) J.arm([0.03, 1.27, s * 0.19], [0.3, 1.02, s * 0.12], { c: (u, v) => carved(u, v * 0.4), mat: MAT.stone }, { cuff: 0.05, skin: mul(pale, 0.8) });
  const X: P3 = [0.55, 0.83, 0];
  J.box([0.32, 1.12, 0], [0.24, 0.018, 0.2], { c: mul(pale, 0.7), mat: MAT.stone }, X, [-0.83, 0.55, 0]);
  J.box([0.306, 1.135, 0], [0.21, 0.012, 0.17], { c: mul(C.frost, 0.95), mat: MAT.script, glow: 0.8 }, X, [-0.83, 0.55, 0]);
  J.hang = 1.3;
  J.give = 0.25;
  for (let i = 0; i < 9; i++) J.strip(line(4, (v) => [0.1 * cos(i * 0.9) + 0.02 * sin(v * 5 + i), 1.3 - 0.08 * (i % 3) - (0.25 + 0.3 * rnd(i, 2)) * v, 0.2 * sin(i * 0.9) + 0.05]), [0.03, 0.035, 0.03, 0.02, 0.003], [0.3, 0, 1], { c: mul(C.teal, 0.55), mat: MAT.leaf });

  // The menu's stone: low, square, a threshold with the water over its step.
  const zM = 9.1;
  const M = at(0, zM, 0, 0, 0.0165);
  const m0 = atPage(480 - 178, 364, zM);
  const m1 = atPage(480 + 178, 482, zM);
  const mw = (m1[0] - m0[0]) / 2;
  const my = (m0[1] + m1[1]) / 2;
  const mh = (m0[1] - m1[1]) / 2;
  const slab = mul(mixc(C.panel, C.slate, 0.5), 0.8);
  M.box([0, my, -0.05], [mw, mh, 0.05], { c: slab, mat: MAT.stone, rim: 0 });
  for (const s of [-1, 1]) {
    M.box([0, my + s * (mh - 0.014), 0.004], [mw - 0.014, 0.0045, 0.006], { c: C.brass, mat: MAT.metal, glow: 0.2 });
    M.box([s * (mw - 0.014), my, 0.004], [0.0045, mh - 0.014, 0.006], { c: C.brass, mat: MAT.metal, glow: 0.2 });
    for (const e of [-1, 1]) M.ball([s * (mw - 0.014), my + e * (mh - 0.014), 0.008], 0.011, { c: C.gold, mat: MAT.metal, seg: 7, glow: 0.2 });
    // Its shoulders, weathered, with moss in the corners.
    M.box([s * (mw + 0.035), my - 0.01, -0.06], [0.036, mh - 0.004, 0.07], { c: mul(mixc(stone, C.dust, 0.3), 0.62), mat: MAT.stone, rim: 0.6 });
    M.box([s * (mw + 0.035), my + mh + 0.008, -0.06], [0.05, 0.016, 0.085], { c: mul(mixc(stone, C.dust, 0.5), 0.72), mat: MAT.stone, rim: 0.6 });
    for (let k = 0; k < 7; k++) M.ball([s * (mw + 0.01 + 0.05 * rnd(k, 3 + s)), my - mh + 0.02 + 0.05 * rnd(k, 4 + s), 0.012], [0.022, 0.014, 0.014], { c: mul(mixc(C.teal, C.sage, rnd(k, 5)), 0.75), mat: MAT.leaf, seg: 6 });
  }
  M.box([0, my + mh + 0.006, -0.05], [mw, 0.012, 0.066], { c: mul(mixc(stone, C.dust, 0.4), 0.7), mat: MAT.stone, rim: 0.6 });
  M.box([0, 0.0, 0.05], [mw + 0.16, 0.016, 0.2], { c: mul(mixc(stone, C.teal, 0.3), 0.5), mat: MAT.stone, rim: 0.6 });

  // Posts and a chain, to say where the way through was.
  for (const [px, z, h] of [[388, -2, 0.42], [560, -1.2, 0.5], [664, 0.4, 0.46]]) {
    const g = at((px - VIEW_W / 2) * metre(z), z, 0, 0, 0.06);
    g.tube([[0, -0.2, 0], [0.02, h, 0], [0.02, h + 0.05, 0]], [0.075, 0.065, 0.03], { c: mul(C.brass, 0.5), mat: MAT.wood, seg: 8 });
    hoop(g, (e) => [0.02 + cos(e) * 0.074, h - 0.09, sin(e) * 0.074], 10, 0.012, { c: mul(C.slate, 1.1), mat: MAT.metal });
  }
  return { mesh: snug(mesh), lamps, moon, sky };
}

// ---------------------------------------------------------------- what moves

/** Where Sera's feet are on the page, in cells, and how tall she is there. */
export const SERA_AT = { x: 27.5, foot: 42.6, tall: 17.5 };

export function titleLive(m: Mesh, lights: PointLight[], t: number, wind: number, gust: [number, number, number], letter: (x: number, y: number, size: number, i: number, c: RGB, turn: number) => void): void {
  // The boat, going up and down on what there is of a swell.
  const fy = SERA_AT.foot * 9;
  const w = (CAM.f * CAM.h) / (fy - CAM.hz);
  const z = CAM.d - w;
  const k = metre(z) * 92;
  const bob = 0.014 * sin(t * 1.1) + 0.008 * sin(t * 1.9 + 1);
  const g = new Fig(m, lights, [(SERA_AT.x * 6 - VIEW_W / 2) * metre(z), bob * k, z], k, 1, 0.22, (4.4 * metre(z)) / k);
  const pitch = 0.018 * sin(t * 0.9 + 0.6);
  const P = (f: number, y: number, s: number): P3 => [f * cos(pitch) - y * sin(pitch), y * cos(pitch) + f * sin(pitch), s];
  const hull = (v: number): [number, number, number] => { const e = prof([[0, 0.0, 0.42, 0.06], [0.1, 0.18, 0.33, 0.02], [0.5, 0.34, 0.26, -0.06], [0.86, 0.22, 0.34, 0.0], [1, 0.0, 0.56, 0.16]], v); return [e[0], e[1], e[2]]; };
  const L = 1.25;
  for (const out of [1, 0.9]) sheet(g, (u, v) => {
    const [b, gun, keel] = hull(v);
    const q = (u - 0.5) * Math.PI;
    return P(lerp(-L, L, v) + 0.05, lerp(keel - (out < 1 ? -0.03 : 0), gun, 1 - cos(q) ** 0.8), sin(q) * b * out);
  }, 12, 14, { c: (u, v) => mul(mixc(C.brass, C.plum, 0.25), (out < 1 ? 0.42 : 0.68) * (sin(u * 56) > 0.75 ? 0.55 : 1) * (0.9 + 0.1 * sin(v * 60))), mat: MAT.wood, rim: 0.9 });
  for (const s of [-1, 1]) g.tube(line(12, (v) => { const [b, gun] = hull(v); return P(lerp(-L, L, v) + 0.05, gun + 0.01, s * b); }), [0.02], { c: mul(C.brass, 0.85), mat: MAT.wood, seg: 6 });
  for (const f of [-0.72, 0.62]) g.box(P(f, 0.27, 0), [0.09, 0.014, 0.27], { c: mul(C.brass, 0.6), mat: MAT.wood });
  g.tube([P(1.28, 0.55, 0), P(1.4, 0.72, 0), P(1.36, 0.8, 0), P(1.3, 0.76, 0)], [0.03, 0.026, 0.022, 0.014], { c: mul(C.brass, 0.8), mat: MAT.wood, seg: 7 });
  // An oar, shipped; a coil of line; somebody's bundle.
  g.tube([P(-1.35, 0.52, 0.16), P(0.5, 0.36, 0.24)], [0.018], { c: mul(C.brass, 0.75), mat: MAT.wood, seg: 6 });
  g.strip([P(-1.35, 0.52, 0.16), P(-1.7, 0.55, 0.14)], [0.05, 0.13], [0, 0.3, 1], { c: mul(C.brass, 0.7), mat: MAT.wood });
  g.ball(P(-0.78, 0.37, 0.02), [0.16, 0.11, 0.14], { c: mul(C.rose, 0.55), mat: MAT.cloth, seg: 9 });

  // Two lanterns let down on chains from somewhere above the page, close to.
  for (const [px, py, s] of [[58, 252, 0], [905, 268, 2.1]]) {
    const zl = 3.4;
    const mm = metre(zl);
    const at = atPage(px, py, zl);
    const hang = CAM.h + (CAM.hz + 40) * mm - at[1];
    const [dx, dy] = swayAt(at[0] + s, min(6, hang) * 0.55, gust);
    const q = dx / hang;
    const G = new Fig(m, lights, [at[0] + dx, at[1] + dy, zl], 1, 1, 0.35 + 0.12 * sin(t * 0.5 + s), 0.034);
    const T = (f: number, y: number, e = 0): P3 => [f * cos(q) + y * -sin(q), y * cos(q) + f * sin(q), e];
    G.air = wind * 0.5 + dx * 2;
    // The chain, link by link.
    for (let i = 0; i < 26; i++) {
      const y = 0.44 + i * 0.072;
      if (at[1] + y > CAM.h + (CAM.hz + 10) * mm) break;
      hoop(G, (e) => (i % 2 ? T(cos(e) * 0.016, y + sin(e) * 0.043) : T(0, y + sin(e) * 0.043, cos(e) * 0.016)), 8, 0.0055, { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 4 });
    }
    const brass = (u: number, v: number): RGB => mul(mixc(C.brass, C.gold, 0.3 + 0.3 * sin(u * 9 + v * 4)), 0.9);
    G.tube([T(0, 0.42), T(0, 0.38), T(0, 0.33), T(0, 0.26), T(0, 0.235)], [0.016, 0.03, 0.055, 0.135, 0.15], { c: brass, mat: MAT.metal, seg: 14 });
    G.tube([T(0, -0.13), T(0, -0.155), T(0, -0.19), T(0, -0.22)], [0.125, 0.15, 0.09, 0.02], { c: brass, mat: MAT.metal, seg: 14 });
    for (let i = 0; i < 6; i++) { const e = (i / 6) * TAU; G.rod([T(cos(e) * 0.128, 0.235, sin(e) * 0.128), T(cos(e) * 0.122, -0.13, sin(e) * 0.122)], 0.0085, { c: brass, mat: MAT.metal }); }
    for (const y of [0.06]) hoop(G, (e) => T(cos(e) * 0.128, y, sin(e) * 0.128), 16, 0.006, { c: brass, mat: MAT.metal });
    G.tube([T(0, -0.13), T(0, -0.045)], [0.046, 0.042], { c: C.bone, mat: MAT.wax, glow: 0.3, seg: 9 });
    G.flame(T(0, -0.045), 0.19, t, s + 1.3, 3.1, 1.15);
    // Sparks off the cap.
    for (let i = 0; i < 4; i++) { const life = frac(t * 0.35 + i / 4 + s); G.ball(T(0.07 * sin(i * 2 + t * 1.3) - wind * 0.2 * life, 0.42 + 0.6 * life), 0.006 * bloom(life) + 0.0003, { c: mul(C.ember, 1.6), mat: MAT.wax, glow: 1.4, seg: 4, rim: 0 }); }
  }

  // A moth of light going round the name. Where it passes, the brass takes it up.
  const q = t * 0.42;
  const half = -GATE.x;
  const M: P3 = [half * 0.96 * sin(q), GATE.y + 0.62 + 0.5 * sin(q * 2.3 + 0.7), NAME_Z + 0.5 + 0.22 * cos(q * 1.7)];
  const F = new Fig(m, lights, M, 1, cos(q) >= 0 ? 1 : -1, 0.7, 0.03);
  const beat = sin(t * 17);
  for (const s of [-1, 1]) F.strip([[0.02, 0, 0], [0.0, 0.05 + 0.045 * beat, s * 0.09], [-0.03, 0.075 + 0.08 * beat, s * 0.14]], [0.05, 0.12, 0.03], [1, 0, 0], { c: mul(C.gold, 1.5), mat: MAT.paper, glow: 1.6 });
  F.ball([0, 0, 0], [0.045, 0.018, 0.018], { c: mul(C.paper, 1.5), mat: MAT.wax, glow: 1.8, seg: 5, rim: 0 });
  lights.push({ p: [M[0], M[1], M[2] + 0.25], r: 1.5, c: [3.4, 2.5, 1.2] });

  // Names, letting go of the water. (Kept off the words.)
  for (let i = 0; i < 34; i++) {
    const life = frac(t * (0.035 + 0.03 * rnd(i, 1)) + rnd(i, 2));
    const x = 960 * rnd(i, 3) + 16 * sin(t * 0.5 + i) - 26 * wind * life;
    const y = lerp(500 - 200 * rnd(i, 4), 235 - 190 * rnd(i, 5), life);
    if (y > 344 && x > 236 && x < 724) continue;
    const e = bloom(life) ** 1.4 * (0.35 + 0.5 * rnd(i, 6));
    letter(x, y, 9 + 5 * rnd(i, 7), i, mul(i % 4 ? C.lilac : C.gold, 1.15 * e), 0.25 * sin(t * 0.7 + i));
  }
}

/** Stars, where there is sky: off the name, the moon and the towers. */
export function titleStars(t: number, put: (x: number, y: number, size: number, ch: string, c: RGB) => void): void {
  for (let i = 0; i < 70; i++) {
    const x = 130 + 700 * rnd(i, 31);
    const y = 6 + 92 * rnd(i, 32) ** 1.3;
    if (Math.hypot(x - 742, y - 62) < 66) continue;
    if (y > 88) continue;
    const e = 0.25 + 0.5 * rnd(i, 33) * sqrt(0.5 + 0.5 * sin(t * (0.6 + 1.4 * rnd(i, 34)) + i * 2));
    put(x, y, 6 + 4 * rnd(i, 35), i % 9 ? '.' : '+', mul(mixc(C.frost, C.paper, rnd(i, 36)), e));
  }
}
