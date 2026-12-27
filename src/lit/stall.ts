// The two stalls, as rooms you could lean into: Nan Tolly's shelves in the Lamplighters' Hall, Tamsin Quill's boat with
// its awning, and the crate of jars she sells from on the Kiln Island after the Flood. Seen through the left-hand
// window of the shop's page. Metres; the middle of the stall is at MID.

import { MAT, Mesh, P3, PointLight, RGB } from './gl';
import { C, Fig, mixc, mul } from './body';
import { face } from './cast';
import { snug, TAU, frac, hoop, lerp, rnd, sheet } from './cast3';
import { AIR, GROUND } from './place';
import type { Model } from './index';

const { sin, cos } = Math;
export type Stall = 'nan' | 'boat' | 'crate';
/** The eye, and where on the page the middle of the window falls. */
const HZ = 190;
const EYE = 1.55;
const MID = -3.02;
const wood = (k: number, warm = 0.5): RGB => mul(mixc(C.brass, C.plum, 1 - warm), k);
const GLASS: RGB[] = [C.teal, C.lilac, C.gold, C.ember, C.sage, C.rose, C.frost];

/** Things on a shelf: jars with something lit in them, bottles, lamps, books, a folded coat. */
function thing(g: Fig, x: number, y: number, z: number, room: number, i: number): void {
  const c = GLASS[Math.floor(rnd(i, 1) * GLASS.length)];
  const kind = rnd(i, 2);
  if (kind < 0.52) {
    const r = room * (0.36 + 0.1 * rnd(i, 3));
    const h = 0.15 + 0.12 * rnd(i, 4);
    const lit = rnd(i, 5) < 0.42;
    g.tube([[x, y, z], [x, y + 0.02, z], [x, y + h * 0.45, z], [x, y + h * 0.8, z], [x, y + h * 0.92, z], [x, y + h, z]], [r * 0.82, r, r * 1.04, r * 0.9, r * 0.6, r * 0.62], { c: mul(c, lit ? 1.25 : 0.7), mat: MAT.glass, glow: lit ? 0.75 : 0, seg: 10 });
    g.tube([[x, y + h, z], [x, y + h + 0.03, z]], [r * 0.66, r * 0.6], { c: mul(C.brass, 0.8), mat: MAT.metal, seg: 9 });
    g.box([x, y + h * 0.42, z + r * 1.03], [r * 0.45, h * 0.13, 0.004], { c: mul(C.bone, 0.75), mat: MAT.paper });
  } else if (kind < 0.72) {
    const h = 0.22 + 0.07 * rnd(i, 4);
    g.tube([[x, y, z], [x, y + h * 0.55, z], [x, y + h * 0.72, z], [x, y + h, z]], [room * 0.28, room * 0.28, room * 0.1, room * 0.11], { c: mul(c, 0.75), mat: MAT.glass, seg: 9 });
    g.ball([x, y + h, z], [0.016, 0.02, 0.016], { c: wood(0.8), mat: MAT.wood, seg: 5 });
  } else if (kind < 0.88) {
    // Books, one of them leaning.
    for (let k = 0; k < 4; k++) {
      const h = 0.17 + 0.05 * rnd(i, 10 + k);
      const lean = k === 3 ? 0.22 : 0;
      g.box([x - room * 0.36 + k * room * 0.23 + lean * 0.06, y + h / 2, z], [room * 0.1, h / 2, 0.075], { c: mul(mixc(GLASS[(i + k) % 7], C.plum, 0.55), 0.62), mat: MAT.cloth }, [cos(lean), sin(lean), 0], [-sin(lean), cos(lean), 0]);
    }
  } else {
    for (let k = 0; k < 3; k++) g.box([x, y + 0.028 + k * 0.05, z], [room * (0.46 - k * 0.03), 0.024, 0.09], { c: mul(mixc(GLASS[(i + k * 2) % 7], C.slate, 0.5), 0.7), mat: MAT.cloth });
  }
}

function shelf(g: Fig, y: number, z: number, x0: number, x1: number, n: number, seed: number): void {
  const mid = (x0 + x1) / 2;
  g.box([mid, y - 0.022, z], [(x1 - x0) / 2, 0.022, 0.13], { c: (u: number) => mul(wood(0.62), 0.85 + 0.2 * sin(u * 31)), mat: MAT.wood });
  for (const x of [x0 + 0.12, x1 - 0.12]) g.strip([[x, y - 0.04, z + 0.1], [x, y - 0.17, z - 0.1]], 0.035, [1, 0, 0], { c: mul(C.brass, 0.6), mat: MAT.metal });
  const room = (x1 - x0) / n;
  for (let i = 0; i < n; i++) thing(g, x0 + room * (i + 0.5) + room * 0.12 * (rnd(seed + i, 7) - 0.5), y, z + 0.02 * (rnd(seed + i, 8) - 0.5), room, seed * 13 + i);
}

function build(kind: Stall): { mesh: Mesh; lamps: Array<PointLight & { seed: number }> } {
  const mesh = new Mesh();
  const none: PointLight[] = [];
  const lamps: Array<PointLight & { seed: number }> = [];
  const g = new Fig(mesh, none, [MID, 0, 0], 1, 1, 0, 0.04);
  const L = -1.45;
  const R = 1.45;
  if (kind === 'nan') {
    // The hall's own wall: courses of dressed stone, damp to the height the river has been.
    const b = 0.31;
    for (let r = 0; r * b < 3.6; r++) for (let c = -4; c <= 4; c++) {
      const x = c * 0.62 + (r % 2 ? 0.31 : 0);
      const d = rnd(r, c + 20);
      const wet = r * b < 1.1 ? 0.6 : 1;
      g.box([x, r * b + b / 2, 2.3 + 0.03 * d], [0.3, b / 2 - 0.008, 0.1], { c: mul(mixc(mixc(C.slate, C.dust, 0.3 + 0.4 * d), C.teal, r * b < 1.1 ? 0.25 : 0), 0.5 * wet), mat: MAT.stone, rim: 0.4 });
    }
    [1.32, 1.86, 2.4].forEach((y, i) => shelf(g, y, 2.6, L, R, 8, 3 + i * 7));
    // Coats on hooks at the end of the bottom shelf; a coil of wick.
    for (let i = 0; i < 2; i++) {
      const x = 1.0 + i * 0.32;
      g.rod([[x, 1.24, 2.62], [x, 1.2, 2.72]], 0.012, { c: C.brass, mat: MAT.metal });
      g.tube([[x, 1.2, 2.7], [x, 1.08, 2.7], [x, 0.7, 2.72], [x, 0.3, 2.74]], [[0.04, 0.03], [0.14, 0.07], [0.15, 0.08], [0.18, 0.09]], { c: mul(i ? C.plum : C.teal, 0.6), mat: MAT.coat, seg: 14, folds: 5, fold: 0.12 });
    }
  } else if (kind === 'boat') {
    // The awning, striped, on hoops; the boat's far side; reeds past it and lights over the water.
    sheet(g, (u, v) => { const a = lerp(-0.2, Math.PI + 0.2, u); return [cos(a) * -1.5, 1.55 + sin(a) * 1.2 - 0.05 * sin(v * 9) * sin(u * 25), lerp(2.1, 5.2, v)]; }, 26, 8, { c: (u, v) => mul(Math.floor(u * 13) % 2 ? mixc(C.plum, C.rose, 0.4) : mixc(C.brass, C.bone, 0.35), 0.5 + 0.1 * sin(v * 20)), mat: MAT.cloth, rim: 0.5 });
    for (const z of [2.2, 3.6]) hoop(g, (e) => [cos(e / 2) * -1.46, 1.55 + sin(e / 2) * 1.16, z], 18, 0.022, { c: wood(0.7), mat: MAT.wood, seg: 6 });
    for (let i = 0; i < 6; i++) g.box([0, 0.14 + i * 0.15, 2.32], [1.6, 0.07, 0.03], { c: mul(wood(0.5), 0.85 + 0.3 * rnd(i, 4)), mat: MAT.wood });
    [1.28, 1.74, 2.16].forEach((y, i) => shelf(g, y, 2.6, L + i * 0.14, R - i * 0.14, 8 - i, 40 + i * 7));
    for (let i = 0; i < 9; i++) { const x = -1.2 + i * 0.3; g.rod([[x, 2.05 + 0.42 * sin(((i + 1) / 10) * Math.PI), 3.4], [x, 1.98 + 0.42 * sin(((i + 1) / 10) * Math.PI), 3.4]], 0.004, { c: C.brass, mat: MAT.metal }); }
  } else {
    // Out in the open on the Kiln Island: crates on crates, and the Kiln's last heat behind.
    for (const [x, y, z, s, a] of [[-0.95, 0, 2.5, 0.42, 0.1], [0.0, 0, 2.4, 0.44, -0.12], [0.95, 0, 2.5, 0.42, 0.2], [-0.6, 0.86, 2.5, 0.38, -0.2], [0.5, 0.88, 2.45, 0.4, 0.14], [1.2, 0.84, 2.3, 0.3, 0], [0.0, 1.66, 2.45, 0.34, 0.3]] as Array<[number, number, number, number, number]>) {
      const X: P3 = [cos(a), 0, sin(a)];
      for (let k = 0; k < 4; k++) g.box([x, y + s * (0.25 + k * 0.5), z], [s, s * 0.23, s * 0.8], { c: mul(wood(0.55), 0.8 + 0.4 * rnd(k, x * 9 + 3)), mat: MAT.wood }, X);
      for (const e of [-1, 1]) g.box([x + X[0] * s * 0.86 * e, y + s, z + s * 0.82 + X[2] * s * 0.86 * e], [0.035, s, 0.02], { c: wood(0.7), mat: MAT.wood }, X);
      const n = 3 + Math.floor(s * 5);
      for (let i = 0; i < n; i++) thing(g, x + (i - (n - 1) / 2) * ((s * 1.7) / n), y + s * 2, z + 0.1, (s * 1.8) / n, 90 + i + Math.floor(x * 7 + y * 11));
    }
    for (let i = 0; i < 5; i++) g.tube([[-2.6 + i * 1.35, 0, -2 - i % 2], [-2.6 + i * 1.35, 1.6, -2 - i % 2], [-2.6 + i * 1.35, 2.4 + 0.5 * rnd(i, 3), -2 - i % 2]], [0.62, 0.5, 0.2], { c: mul(mixc(C.plum, C.ember, 0.35), 0.35), mat: MAT.stone, seg: 12 });
    lamps.push({ p: [MID, 0.8, -0.6], r: 4.2, c: [1.9, 0.62, 0.22], seed: 4 });
  }
  // The counter: planks, worn pale along the top, with a cloth over one end.
  const Z = 4.75;
  for (let i = 0; i < 9; i++) g.box([-1.44 + i * 0.36, 0.46, Z], [0.174, 0.46, 0.045], { c: mul(wood(0.5, 0.45), 0.8 + 0.4 * rnd(i, 6)), mat: MAT.wood }, [1, 0, 0]);
  g.box([0, 0.94, Z - 0.16], [1.7, 0.026, 0.3], { c: (u: number, v: number) => mul(wood(0.85, 0.75), 0.85 + 0.25 * sin(u * 40 + 3 * sin(v * 9))), mat: MAT.wood });
  const runner = kind === 'nan' ? C.teal : C.rose;
  sheet(g, (u, v) => { const x = -0.98 + u * 0.72; return v < 0.45 ? [x, 0.972, lerp(Z - 0.42, Z + 0.145, v / 0.45)] : [x + 0.012 * sin(u * 22), lerp(0.965, 0.5, (v - 0.45) / 0.55) - 0.03 * Math.abs(sin(u * 11)), Z + 0.15 + 0.012 * sin(u * 26)]; }, 16, 10, { c: (u, v) => mul(v > 0.9 || Math.abs(u - 0.5) > 0.44 ? C.brass : runner, 0.7), mat: MAT.cloth });
  // On it: scales, a stack of marks, a book of who owes what, a lamp for sale, two small jars.
  const T = 0.968;
  const brass = mul(mixc(C.brass, C.gold, 0.4), 0.95);
  const sx = 0.62;
  g.tube([[sx, T, Z - 0.12], [sx, T + 0.03, Z - 0.12], [sx, T + 0.05, Z - 0.12]], [0.09, 0.08, 0.02], { c: brass, mat: MAT.metal, seg: 12 });
  g.rod([[sx, T, Z - 0.12], [sx, T + 0.36, Z - 0.12]], 0.011, { c: brass, mat: MAT.metal });
  g.rod([[sx - 0.2, T + 0.36, Z - 0.12], [sx, T + 0.345, Z - 0.12], [sx + 0.2, T + 0.32, Z - 0.12]], 0.009, { c: brass, mat: MAT.metal });
  for (const [e, y] of [[-0.2, 0.36], [0.2, 0.32]]) {
    for (let k = 0; k < 3; k++) g.rod([[sx + e, T + y, Z - 0.12], [sx + e + 0.075 * cos((k / 3) * TAU), T + y - 0.2, Z - 0.12 + 0.075 * sin((k / 3) * TAU)]], 0.0035, { c: brass, mat: MAT.metal });
    g.tube([[sx + e, T + y - 0.195, Z - 0.12], [sx + e, T + y - 0.215, Z - 0.12], [sx + e, T + y - 0.225, Z - 0.12]], [0.082, 0.06, 0.01], { c: brass, mat: MAT.metal, seg: 12 });
  }
  for (let i = 0; i < 6; i++) g.tube([[0.17 + (i > 3 ? 0.075 : 0), T + (i % 4) * 0.013, Z], [0.17 + (i > 3 ? 0.075 : 0), T + 0.012 + (i % 4) * 0.013, Z]], [0.03, 0.03], { c: mul(C.gold, 0.9), mat: MAT.metal, seg: 9 });
  g.box([-0.2, T + 0.018, Z - 0.06], [0.13, 0.016, 0.1], { c: mul(C.bone, 0.85), mat: MAT.paper }, [cos(0.2), 0, sin(0.2)]);
  g.box([-0.2, T + 0.006, Z - 0.06], [0.14, 0.008, 0.11], { c: mul(C.plum, 0.7), mat: MAT.cloth }, [cos(0.2), 0, sin(0.2)]);
  thing(g, 1.08, T, Z - 0.2, 0.2, 5);
  thing(g, -1.2, T, Z - 0.18, 0.2, 21);
  // Light from the jars themselves, and from low in front, off the page.
  lamps.push({ p: [MID - 0.9, 2.0, 3.3], r: 1.9, c: [0.42, 0.62, 0.72], seed: 1 });
  lamps.push({ p: [MID + 0.6, 1.5, 6.3], r: 3.6, c: [1.75, 1.34, 0.94], seed: 2 });
  return { mesh: snug(mesh), lamps };
}

/**
 * Whoever is behind the counter, turned to whoever is in front of it: Nan, who is seventy and has a lamplighter's
 * shoulders, and Tamsin, who is all shawl and hair. `said` is how long ago they last opened their mouth.
 */
function keeper(m: Mesh, lights: PointLight[], t: number, said: number, nan: boolean): void {
  const breath = sin(t * 1.6) * 0.007;
  // Looking from the customer to the scales and back, never quite still.
  const look = 0.16 * sin(t * 0.37) + 0.1 * sin(t * 0.83 + 2);
  const talking = said < 2.6 ? Math.abs(sin(said * 13) * sin(said * 7.3 + 1)) * Math.min(1, (2.6 - said) * 2) : 0;
  const nod = said < 0.9 ? 0.05 * sin((said / 0.9) * Math.PI) : 0;
  const g = new Fig(m, lights, [MID - 0.34, 0, 3.95], 1.06, 1, 1.12, 0.034);
  const coat = nan ? mixc(C.slate, C.lilac, 0.3) : mixc(C.plum, C.lilac, 0.18);
  const trim = nan ? C.brass : C.gold;
  const apron = nan ? C.brass : C.lilac;
  const skin = mixc(C.bone, C.ember, 0.16);
  const wide = nan ? 0.2 : 0.18;
  g.tube([[0, 0.6, 0], [0, 0.88, 0], [0.01, 1.08, 0], [0.01, 1.24 + breath, 0], [0, 1.34 + breath, 0], [0, 1.4 + breath, 0]], [[0.19, 0.22], [0.155, 0.185], [0.165, wide], [0.15, wide + 0.02], [0.11, 0.15], [0.06, 0.07]], {
    c: (u, v) => { const d = Math.abs(u - 0.5); return d < 0.16 && v < 0.6 ? mul(apron, d > 0.145 ? 0.6 : 0.95) : d < 0.02 ? trim : coat; }, mat: MAT.coat, fold: 0.05, folds: 9, seg: 22 });
  if (nan) {
    // Apron straps, a lamplighter's kerchief, and the brass badge of the hall.
    for (const s of [-1, 1]) g.strip([[0.17, 1.02, s * 0.09], [0.165, 1.2, s * 0.1], [0.1, 1.36 + breath, s * 0.11]], 0.03, [0, 0.2, 1], { c: mul(C.brass, 0.8), mat: MAT.cloth });
    g.tube([[0.005, 1.33 + breath, 0], [0.01, 1.395 + breath, 0]], [[0.12, 0.13], [0.075, 0.078]], { c: mul(C.ember, 0.75), mat: MAT.cloth, seg: 14 }, false);
    g.strip([[0.1, 1.36, 0.02], [0.15, 1.27, 0.03], [0.165, 1.19, 0.035]], [0.05, 0.06, 0.004], [0, 0.2, 1], { c: mul(C.ember, 0.7), mat: MAT.cloth });
    g.ball([0.165, 1.235, 0.115], [0.012, 0.024, 0.024], { c: mul(C.gold, 1.2), mat: MAT.metal, seg: 8 });
  } else {
    // The shawl, round her shoulders and crossed, with its fringe.
    sheet(g, (u, v) => { const a = lerp(-2.5, 2.5, u); const r = lerp(0.1, 0.235, v ** 0.8); return [cos(a) * r * 0.86 + 0.01, 1.385 + breath - 0.27 * v - 0.05 * cos(a) * v + 0.008 * sin(u * 40) * v, sin(a) * r * 1.12]; }, 30, 8, { c: (u, v) => mul(v > 0.86 ? C.gold : Math.floor(u * 24) % 3 === 0 && v > 0.55 ? C.lilac : C.plum, 0.85), mat: MAT.cloth, rim: 0.8 });
    for (let i = 0; i < 3; i++) g.ball([0.13 - i * 0.004, 1.335 - i * 0.01, (i - 1) * 0.045], 0.014, { c: mul(GLASS[i + 1], 1.1), mat: MAT.glass, seg: 6 });
  }
  // The head, on its own turn.
  const h: P3 = [0.035 + nod * 0.4, 1.545 + breath - nod * 0.35, look * 0.12];
  const H = new Fig(m, lights, g.out([0, 0, 0]), 1.06, 1, 1.12 + look, 0.026);
  g.tube([[0.005, 1.37, 0], [0.02, 1.46 + breath, look * 0.05]], [0.05, 0.046], { c: mul(skin, 0.85), mat: MAT.skin, seg: 9 });
  face(H, h, { r: 0.104, c: skin });
  // The mouth, when they are talking.
  H.ball([h[0] + 0.094, h[1] - 0.052, h[2]], [0.012, 0.005 + 0.014 * talking, 0.024], { c: mul(C.ember, 0.35), mat: MAT.skin, seg: 6, rim: 0 });
  if (nan) {
    const hair = mul(C.bone, 0.95);
    H.ball([h[0] - 0.025, h[1] + 0.03, h[2]], [0.112, 0.124, 0.114], { c: hair, mat: MAT.hair, seg: 14 }, (q) => (q[0] < 0.42 && q[1] > -0.6) || q[1] > 0.62);
    H.ball([h[0] - 0.075, h[1] + 0.145, h[2]], [0.062, 0.055, 0.062], { c: hair, mat: MAT.hair, seg: 10 });
    H.rod([[h[0] - 0.1, h[1] + 0.2, h[2] - 0.09], [h[0] - 0.05, h[1] + 0.1, h[2] + 0.1]], 0.006, { c: C.gold, mat: MAT.metal });
    // Spectacles, pushed down her nose.
    for (const s of [-1, 1]) hoop(H, (e) => [h[0] + 0.108, h[1] - 0.006 + 0.025 * sin(e), h[2] + s * 0.037 + 0.028 * cos(e)], 14, 0.0035, { c: C.gold, mat: MAT.metal, seg: 4 });
  } else {
    // Hair the colour of a banked fire, a great deal of it, that moves when she does.
    H.ball([h[0] - 0.03, h[1] + 0.035, h[2]], [0.122, 0.13, 0.126], { c: (u, v) => mul(mixc(C.ember, C.brass, 0.3 + 0.3 * sin(u * 30 + v * 9)), 0.85), mat: MAT.hair, seg: 14 }, (q) => (q[0] < 0.4 && q[1] > -0.8) || q[1] > 0.55);
    for (let i = 0; i < 9; i++) {
      const s = (i - 4) / 4;
      const sway = 0.012 * sin(t * 1.3 + i) + look * 0.05;
      H.tube([[h[0] - 0.05 - 0.05 * (1 - s * s), h[1] + 0.04, s * 0.105], [h[0] - 0.06 - 0.06 * (1 - s * s), h[1] - 0.09, s * 0.135], [h[0] - 0.05 - 0.05 * (1 - s * s), h[1] - 0.2, s * 0.145 + sway], [h[0] - 0.02 - 0.04 * (1 - s * s), h[1] - 0.29, s * 0.15 + sway * 2]], [0.03, 0.036, 0.03, 0.006], { c: (_u, v) => mul(mixc(C.ember, C.brass, 0.2 + 0.5 * v), 0.85), mat: MAT.hair, seg: 6 });
    }
    for (const s of [-1, 1]) H.ball([h[0] + 0.01, h[1] - 0.075, h[2] + s * 0.108], [0.011, 0.018, 0.011], { c: mul(C.teal, 1.4), mat: MAT.glass, glow: 0.4, seg: 6 });
  }
  // One hand flat on the boards; the other tapping, or turning a coin.
  const tap = 0.014 * Math.max(0, sin(t * 5.2)) * (sin(t * 0.6) > 0.2 ? 1 : 0);
  const sleeve = { c: (_u: number, v: number): RGB => (v > 0.88 ? trim : coat), mat: MAT.coat };
  const y = 0.965 / 1.06 + 0.03;
  const near: P3 = [0.42, y + tap, 0.21];
  const far: P3 = [0.34, y, -0.3];
  g.arm([0, 1.27 + breath, 0.175], near, sleeve, { r: 0.056, skin, cuff: 0.014, hint: [-0.4, -0.7, 0.9], palm: 0.034 });
  g.arm([0, 1.27 + breath, -0.175], far, sleeve, { r: 0.056, skin, cuff: 0.014, hint: [-0.4, -0.7, -0.9], palm: 0.034 });
  for (const [p, s] of [[near, 1], [far, -1]] as Array<[P3, number]>) for (let i = 0; i < 4; i++) g.tube([[p[0] + 0.02, p[1], p[2] + (i - 1.5) * 0.016], [p[0] + 0.055, p[1] + 0.004, p[2] + (i - 1.5) * 0.019], [p[0] + 0.082, p[1] - 0.012, p[2] + (i - 1.5) * 0.02]], [0.011, 0.01, 0.007], { c: skin, mat: MAT.skin, seg: 5 });
}

/** What stirs: the lantern over the counter, the light in the jars going up and down, dust, and a moth at it. */
function live(m: Mesh, lights: PointLight[], t: number, wind: number, kind: Stall, letter: (x: number, y: number, size: number, ch: string, c: RGB) => void): void {
  const a = 0.05 * sin(t * 1.25) + 0.03 * sin(t * 2.1 + 1) + wind * (kind === 'nan' ? 0.03 : 0.12);
  const top = 2.95;
  const len = 0.62;
  const z = 4.05;
  const G = new Fig(m, lights, [MID + 0.72, top, z], 1, 1, 0.3, 0.03);
  G.air = wind * 0.4 + a;
  const T = (x: number, y: number, s = 0): P3 => [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), s];
  const brass = mul(mixc(C.brass, C.gold, 0.35), 0.9);
  G.rod([T(0, 0), T(0, -len)], 0.008, { c: brass, mat: MAT.metal });
  G.tube([T(0, -len + 0.02), T(0, -len - 0.02), T(0, -len - 0.08)], [0.02, 0.05, 0.11], { c: brass, mat: MAT.metal, seg: 12 });
  for (let i = 0; i < 5; i++) { const e = (i / 5) * TAU; G.rod([T(cos(e) * 0.1, -len - 0.08, sin(e) * 0.1), T(cos(e) * 0.095, -len - 0.33, sin(e) * 0.095)], 0.007, { c: brass, mat: MAT.metal }); }
  G.tube([T(0, -len - 0.33), T(0, -len - 0.35), T(0, -len - 0.38)], [0.11, 0.115, 0.04], { c: brass, mat: MAT.metal, seg: 12 });
  G.tube([T(0, -len - 0.33), T(0, -len - 0.27)], [0.036, 0.034], { c: C.bone, mat: MAT.wax, glow: 0.3, seg: 8 });
  G.flame(T(0, -len - 0.27), 0.14, t, 2.3, 3.0, 1.0);
  // A moth of paper round it.
  const q = t * 1.3;
  const M = new Fig(m, lights, [MID + 0.72 + 0.3 * sin(q), top - len - 0.18 + 0.16 * sin(q * 1.7), z + 0.24 * cos(q)], 1, cos(q) > 0 ? 1 : -1, 0.6, 0.02);
  const beat = sin(t * 19);
  for (const s of [-1, 1]) M.strip([[0, 0, 0], [0, 0.02 + 0.025 * beat, s * 0.045], [-0.01, 0.03 + 0.04 * beat, s * 0.07]], [0.025, 0.055, 0.015], [1, 0, 0], { c: mul(C.bone, 1.1), mat: MAT.paper, glow: 0.35 });
  // Motes in the light, letters if you look.
  for (let i = 0; i < 12; i++) {
    const v = frac(t * (0.02 + 0.02 * rnd(i, 1)) + rnd(i, 2));
    letter(22 + 220 * rnd(i, 3) + 8 * sin(t * 0.4 + i), 330 - 270 * v, 6, 'aeiloprstuvn'[i], mul(kind === 'crate' ? C.ember : C.gold, 0.32 * sin(v * Math.PI)));
  }
}

export function stallModel(kind: Stall, f: { t: number; wind: number; up: number; said: number }): Model {
  const air = AIR.night;
  return {
    key: `stall:${kind}`, hz: HZ, h: EYE, build: () => build(kind), t: f.t, wind: f.wind, up: f.up,
    live: (g, lights) => {
      keeper(g.dyn, lights, f.t, f.said, kind === 'nan');
      live(g.dyn, lights, f.t, f.wind, kind, (x, y, size, ch, c) => g.letter(x, y, size, ch, c, 0, 0));
    },
    air: { ...air, sunDir: [-0.45, 0.6, 0.66], sun: mul(air.sun, kind === 'nan' ? 0.2 : 0.34), amb: [0.085, 0.09, 0.14], fog: kind === 'crate' ? [0.2, 0.09, 0.08] : [0.05, 0.07, 0.13], fogK: 0.05 },
    ground: { kind: kind === 'nan' ? GROUND.flags : kind === 'boat' ? GROUND.water : GROUND.drift, a: [0.2, 0.22, 0.3], b: [0.3, 0.3, 0.36], wet: kind === 'boat' ? 1 : 0 },
  };
}
