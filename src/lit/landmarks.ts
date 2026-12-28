// The places with names, as a fight at them sees them: the one thing each is known for, built whole and standing
// behind the field (place.ts builds the country round it).

import { MAT, Mesh, P3, PointLight, RGB, toPage } from './gl';
import { C, Fig, mixc, mul } from './body';
import { GROUND } from './ground';
import { type Place, type PlaceIn } from './place';

type Lamps = Array<PointLight & { seed: number; hang?: number }>;
const wood = mul(C.brass, 0.46);
const iron = mul(C.slate, 0.55);
const stoneC = mul(mixc(C.slate, C.dust, 0.45), 0.8);

/** A bell: shoulder, waist and lip, the crown it hangs by, and names cut round it. `tilt`: leaning over, radians. */
export function bell(g: Fig, x: number, y: number, k: number, c: RGB, tilt = 0): void {
  const sx = Math.sin(tilt) * k;
  const sy = Math.cos(tilt) * k;
  const p = (h: number): P3 => [x + sx * h, y + sy * h, 0];
  g.tube([1.95, 1.9, 1.6, 0.85, 0.3, 0.06, 0].map(p), [0.1, 0.5, 0.72, 0.86, 1.05, 1.28, 1.24].map((q) => q * k), { c: (_u, v) => mul(c, 0.62 + 0.5 * v), mat: MAT.metal, seg: 26 });
  g.tube([p(0), p(0.02)], [1.22 * k, 0.05], { c: [0.012, 0.012, 0.02], mat: MAT.metal, seg: 26, rim: 0 });
  for (const [h, r] of [[0.3, 1.06], [0.44, 1.01], [1.5, 0.775]]) g.tube([p(h), p(h + 0.075)], [r * k, (r - 0.018) * k], { c: mul(C.gold, 0.62), mat: MAT.script, seg: 26, g: 0.9, glow: 0.05 }, false);
  g.tube([p(1.9), p(2.2)], [0.15 * k, 0.11 * k], { c: iron, mat: MAT.metal, seg: 8 });
}

const frac = (x: number): number => x - Math.floor(x);
const rnd = (a: number, b: number): number => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
/**
 * A beehive kiln broken open: fired brick laid in rings, and how many rings are left standing all the way round
 * (`tall`, by the angle, 0 at the front). Every brick a little out of true, the broken edge worst.
 */
export function brokenKiln(g: Fig, R: number, H: number, brick: RGB, tall: (e: number, i: number) => number, mouth = 0.85): void {
  const rows = Math.round(H / 0.2);
  const n = Math.round(R * 17);
  for (let j = 0; j < rows; j++) {
    const at = 1 - ((j / (rows + 1)) * 0.95) ** 2.3;
    const rr = R * Math.sqrt(Math.max(0.02, at));
    const count = Math.max(8, Math.round((n * rr) / R));
    for (let i = 0; i < count; i++) {
      const e = ((i + (j % 2) * 0.5) / count) * Math.PI * 2;
      const left = tall(e, i) - j - rnd(i, j) * 1.8;
      if (left < 0 || (Math.cos(e) > mouth && j < 6)) continue;
      const loose = left < 1.6 ? 1 : 0.25;
      const out = rr + (rnd(i, j + 7) - 0.5) * 0.09 * loose;
      const tip = (rnd(i, j + 13) - 0.5) * 0.5 * loose;
      const a = e + (rnd(i, j + 19) - 0.5) * 0.05 * loose;
      g.box([Math.sin(a) * out, 0.1 + j * 0.2 - 0.03 * loose * rnd(i, j + 23), Math.cos(a) * out], [(Math.PI * rr) / count - 0.008, 0.09, 0.12], { c: mul(brick, 0.6 + rnd(i, j + 40) * 0.65), mat: MAT.stone }, [Math.cos(a), tip * 0.35, -Math.sin(a)]);
    }
  }
}

export function landmark(o: PlaceIn, mesh: Mesh, lights: PointLight[], lamps: Lamps, r: () => number): void {
  const at = (x: number, z: number, yaw = 0, y = 0, gs = 0.09, k = 1): Fig => new Fig(mesh, lights, [x, y, z], k, 1, yaw, gs);
  const flood = o.act >= 3;
  const dark = o.light !== 'day';
  switch (o.landmark) {
    case 'greatkiln': {
      // The Great Kiln: a hill of fired brick on its own steps, and the fire that has not been out in two hundred years.
      const [x, z] = [0.4, -12.6];
      const brick = mul(mixc(C.rose, C.brass, 0.5), 0.5);
      const k = 0.74;
      const g = at(x, z, 0, 0, 0.14, k);
      for (let i = 0; i < 3; i++) g.tube([[0, i * 0.28, 0], [0, i * 0.28 + 0.28, 0], [0, i * 0.28 + 0.28, 0]], [4.1 - i * 0.42, 4.1 - i * 0.42, 3.5 - i * 0.42], { c: mul(stoneC, 0.9 - 0.1 * i), mat: MAT.stone, seg: 26 });
      if (o.cold) {
        // It stood up, and was put down: one side of it is left, and the bricks.
        const half = at(x, z, 0, 0.62, 0.14, k);
        brokenKiln(half, 2.85, 5.0, brick, (e) => 21 * Math.max(0, Math.min(1, 0.45 + 0.62 * Math.sin(e + 2.2))) + 1.5, 0.9);
        for (let i = 0; i < 60; i++) {
          const e = (rnd(i, 3) - 0.5) * 3.4;
          const d = 2.6 + rnd(i, 4) * 1.9;
          g.box([Math.sin(e) * d, 0.66 + 0.1 * rnd(i, 5), Math.cos(e) * d], [0.17, 0.09, 0.12], { c: mul(brick, 0.5 + rnd(i, 6) * 0.6), mat: MAT.stone }, [Math.cos(i), (rnd(i, 8) - 0.5) * 0.5, Math.sin(i)]);
        }
        return;
      }
      g.tube([[0, 5.9, 0], [0, 5.2, 0], [0, 5.0, 0], [0, 4.4, 0], [0, 3.4, 0], [0, 2.1, 0], [0, 0.8, 0]], [0.42, 0.5, 0.72, 1.45, 2.25, 2.72, 2.85], { c: (_u, v) => mul(brick, 0.8 + 0.25 * Math.sin(v * 90)), mat: MAT.stone, seg: 28 });
      for (const y of [1.5, 2.9, 4.1]) g.tube([[0, y, 0], [0, y + 0.12, 0]], [y < 2 ? 2.84 : y < 3 ? 2.52 : 1.78], { c: iron, mat: MAT.metal, seg: 28 }, false);
      const f = 2.95;
      g.tube([[-0.82, 0.84, f], [-0.8, 1.7, f + 0.06], [-0.5, 2.25, f - 0.02], [0, 2.45, f - 0.1], [0.5, 2.25, f - 0.02], [0.8, 1.7, f + 0.06], [0.82, 0.84, f]], [0.17], { c: mul(stoneC, 0.9), mat: MAT.stone, seg: 7 });
      for (let i = 0; i < 9; i++) {
        const y = 0.93 + i * 0.17;
        g.box([0, y, f - 0.02], [0.72 * Math.sqrt(Math.max(0.04, 1 - Math.max(0, (i - 4) / 4.6) ** 2)), 0.088, 0.04], { c: mixc(C.gold, C.ember, Math.min(1, i / 5)), mat: MAT.wax, glow: 1.5 * (1 - i / 11), rim: 0 });
      }
      lamps.push({ p: [x, 1.2, z + f * k + 1.2], r: 5.2, c: [3.4, 1.35, 0.45], seed: 3 });
      return;
    }
    case 'motherpane': {
      // The first glass tree: two trunks grown together, boughs going up like hands, and panes hung in them.
      const [x, z] = [0.2, -11];
      const g = at(x, z, 0, flood ? -0.7 : 0, 0.13, 0.74);
      g.hang = 0;
      g.give = 0.012;
      const c = mixc(C.frost, C.lilac, 0.45);
      for (const s of [-1, 1]) g.tube([[s * 0.95, -0.1, 0], [s * 0.5, 0.7, 0.05], [s * 0.42, 1.8, 0.08], [s * 0.12, 3.0, 0], [s * 0.3, 4.2, 0]], [0.46, 0.36, 0.31, 0.3, 0.2], { c: mul(c, 0.75), mat: MAT.glass, seg: 11, glow: 0.09 });
      for (let i = 0; i < 17; i++) {
        const q = (i / 16 - 0.5) * 2.5;
        const L = 2.1 + r() * 1.5;
        const y0 = 2.7 + r() * 1.3;
        const d = (r() - 0.5) * 1.6;
        const a: P3 = [Math.sin(q) * 0.25, y0, 0];
        const b: P3 = [Math.sin(q) * L * 0.62, y0 + Math.cos(q) * L * 0.35 + 0.2, d * 0.5];
        const e: P3 = [Math.sin(q) * L * 1.12, y0 + Math.cos(q) * L * 0.95 + 0.45, d];
        g.tube([a, b, e], [0.13, 0.075, 0.015], { c, mat: MAT.glass, seg: 6, glow: 0.1 });
        for (let j = 0; j < 4; j++) {
          // A pane: long, sharp at both ends, and somebody in it.
          const k = 0.45 + j * 0.18;
          const p: P3 = k < 0.6 ? b : [b[0] + (e[0] - b[0]) * (k - 0.4) * 1.6, b[1] + (e[1] - b[1]) * (k - 0.4) * 1.6, b[2] + (e[2] - b[2]) * (k - 0.4) * 1.6];
          const h = 0.5 + r() * 0.5;
          const t = (r() - 0.5) * 0.5;
          g.strip([[p[0], p[1], p[2]], [p[0] + t * 0.4, p[1] - h * 0.42, p[2] + 0.05], [p[0] + t * 0.6, p[1] - h, p[2] + 0.02]], [0.02, 0.17 + r() * 0.12, 0.012], [1, 0, (r() - 0.5) * 1.2], { c: mul(mixc(C.paper, mixc(C.frost, C.rose, r() * 0.7), 0.6), 0.8), mat: MAT.glass, glow: 0.18 + 0.16 * r() });
        }
      }
      // Where the two trunks part there is a pane as tall as a woman.
      g.strip([[0, 0.5, 0.16], [0, 1.3, 0.2], [0, 2.35, 0.16]], [0.12, 0.62, 0.08], [1, 0, 0], { c: mul(C.paper, 0.7), mat: MAT.glass, glow: 0.42 });
      lamps.push({ p: [x, 1.8, z + 1.3], r: 4.4, c: [0.95, 1.15, 1.9], seed: 5 });
      return;
    }
    case 'watchtower': {
      if (flood) return;
      const g = at(-0.2, -14, 0.12, 0, 0.16, 0.68);
      g.tube([[0, 0, 0], [0, 0.6, 0], [0, 6.2, 0]], [2.0, 1.75, 1.3], { c: (u, v) => mul(stoneC, 0.85 + 0.2 * Math.sin(v * 60) * Math.sin(u * 40)), mat: MAT.stone, seg: 18 });
      g.tube([[0, 6.1, 0], [0, 6.35, 0], [0, 6.8, 0]], [1.3, 1.62, 1.62], { c: stoneC, mat: MAT.stone, seg: 18 });
      for (let i = 0; i < 12; i++) if (i % 2) g.box([Math.cos((i / 12) * 6.28) * 1.55, 6.98, Math.sin((i / 12) * 6.28) * 1.55], [0.2, 0.2, 0.2], { c: stoneC, mat: MAT.stone });
      g.box([0, 0.75, 1.72], [0.42, 0.75, 0.05], { c: mul(wood, 0.7), mat: MAT.wood });
      for (const [y, xx] of [[2.6, 0.25], [4.3, -0.3]]) g.box([xx, y, 1.62 - y * 0.07], [0.11, 0.36, 0.03], { c: dark ? mul(C.gold, 0.8) : [0.02, 0.025, 0.04], mat: dark ? MAT.paper : MAT.glass, glow: dark ? 0.6 : 0 });
      return;
    }
    case 'cinder': {
      if (flood) return;
      // The Nameburnt's camp: hides over poles, and a fire everyone sits with their back to the dark round.
      for (const [x, z, k, y] of [[-3.0, -8.2, 1.0, 0.2], [0.6, -9.3, 1.15, -0.1], [4.6, -8.6, 0.95, -0.25]]) {
        const g = at(x, z, y, 0, 0.085);
        for (let i = 0; i < 9; i++) {
          const q = (i / 9) * 6.283 + 0.35;
          g.rod([[Math.cos(q) * 1.25 * k, 0, Math.sin(q) * 1.05 * k], [-Math.cos(q) * 0.16, 2.5 * k, -Math.sin(q) * 0.12]], 0.03, { c: wood, mat: MAT.wood, seg: 5 });
        }
        g.tube([[0, 2.1 * k, 0], [0, 1.2 * k, 0], [0, 0.03, 0]], [0.16 * k, 0.62 * k, 1.22 * k], { c: (u, v) => mul(mixc(C.slate, C.brass, 0.35 + 0.25 * Math.sin(u * 19)), 0.42 + 0.12 * Math.sin(v * 21)), mat: MAT.cloth, seg: 15, fold: 0.06, folds: 9 }, false);
        g.strip([[0.02, 1.35 * k, 0.6 * k], [0, 0.7 * k, 0.92 * k], [0, 0.03, 1.2 * k]], [0.05, 0.34 * k, 0.62 * k], [1, 0, 0], { c: [0.02, 0.014, 0.012], mat: MAT.cloth, rim: 0 });
      }
      const f = at(1.9, -6.2, 0, 0, 0.07);
      for (let i = 0; i < 9; i++) f.ball([Math.cos(i * 0.7) * 0.5, 0.06, Math.sin(i * 0.7) * 0.36], [0.12, 0.09, 0.1], { c: mul(C.dust, 0.5), mat: MAT.stone, seg: 5 });
      for (let i = 0; i < 5; i++) f.rod([[Math.cos(i * 1.26) * 0.4, 0.05, Math.sin(i * 1.26) * 0.3], [0, 0.34, 0]], 0.045, { c: mul(C.brass, 0.22), mat: MAT.wood });
      for (let i = 0; i < 5; i++) f.ball([(i - 2) * 0.1, 0.24 + 0.1 * (2 - Math.abs(i - 2)), 0.04], [0.09, 0.2 + 0.07 * (2 - Math.abs(i - 2)), 0.08], { c: mixc(C.gold, C.ember, Math.abs(i - 2) / 2.4), mat: MAT.wax, glow: 1.5, seg: 6, rim: 0 });
      lamps.push({ p: [1.9, 0.7, -5.9], r: 4.6, c: [3.2, 1.5, 0.55], seed: 2 });
      return;
    }
    case 'everbell':
    case 'shoal': {
      if (flood) {
        // What is left of it, down on its lip in the shingle, split from the shoulder, and a piece that came away.
        const g = at(-0.9, -9.6, 0, -0.55, 0.1);
        bell(g, 0, 0, 1.55, mul(mixc(C.brass, C.teal, 0.28), 0.75), 0.42);
        g.strip([[0.2, 0.55, 1.98], [0.48, 1.15, 1.6], [0.42, 1.6, 1.4], [0.82, 2.15, 1.18], [0.9, 2.55, 1.02]], [0.34, 0.2, 0.15, 0.08, 0.01], [1, 0, 0], { c: [0.008, 0.008, 0.014], mat: MAT.metal, rim: 0 });
        at(3.0, -9.0, 0.6, -0.2, 0.1).tube([[-0.7, 0.1, 0], [-0.1, 0.75, 0.1], [0.35, 1.5, 0]], [[0.12, 0.6], [0.13, 0.5], [0.05, 0.16]], { c: mul(mixc(C.brass, C.teal, 0.28), 0.5), mat: MAT.metal, seg: 9 });
        return;
      }
      // The Ever-Bell in its frame, bigger than a house.
      const g = at(0.4, -14, 0, 0, 0.16, 0.68);
      for (const s of [-1, 1]) for (const q of [-1, 1]) g.tube([[s * 3.5, 0, q * 1.5], [s * 2.75, 6.5, q * 0.35]], [0.26, 0.21], { c: wood, mat: MAT.wood, seg: 8 });
      for (const y of [2.1, 4.4]) for (const s of [-1, 1]) g.rod([[s * (3.5 - y * 0.115), y, 1.5 - y * 0.177], [s * (3.5 - y * 0.115), y, -1.5 + y * 0.177]], 0.13, { c: wood, mat: MAT.wood });
      for (const s of [-1, 1]) g.rod([[s * 3.2, 2.6, 1.0], [s * 1.5, 6.35, 0.4]], 0.12, { c: wood, mat: MAT.wood });
      g.box([0, 6.6, 0], [3.4, 0.24, 0.42], { c: mul(wood, 1.15), mat: MAT.wood });
      bell(g, 0, 1.75, 2.05, C.brass);
      g.rod([[0, 3.2, 0.1], [0, 1.45, 0.1]], 0.07, { c: iron, mat: MAT.metal });
      g.ball([0, 1.35, 0.1], 0.26, { c: iron, mat: MAT.metal, seg: 8 });
      return;
    }
    case 'still': {
      // Pale stones stood in a ring, with a rose on each, and nobody visiting them.
      for (let i = 0; i < 7; i++) {
        const q = (i / 6 - 0.5) * 2.5;
        const h = 1.7 + 0.5 * Math.cos(q) + r() * 0.15;
        const g = at(0.6 + Math.sin(q) * 4.4, -10.6 + (1 - Math.cos(q)) * 2.6, -q * 0.4, 0, 0.09);
        g.tube([[0, -0.1, 0], [0, h * 0.94, 0], [0, h, 0]], [[0.36, 0.2], [0.3, 0.17], [0.22, 0.12]], { c: mul(C.bone, 0.62), mat: MAT.stone, seg: 10 });
        g.box([0, 0.06, 0.1], [0.5, 0.08, 0.36], { c: mul(C.bone, 0.45), mat: MAT.stone });
        for (let j = 0; j < 6; j++) g.ball([(r() - 0.5) * 0.34, h + 0.04 + r() * 0.14, 0.06 + r() * 0.1], [0.085, 0.07, 0.08], { c: mul(C.rose, 0.55 + 0.4 * r()), mat: MAT.leaf, seg: 5 });
        g.strip([[0.06, h, 0.16], [0.16, h * 0.7, 0.2], [0.08, h * 0.42, 0.2]], [0.08, 0.05, 0.01], [1, 0, 0.3], { c: mul(C.sage, 0.4), mat: MAT.leaf });
      }
      return;
    }
    case 'lanternroom': {
      if (flood) return;
      // The lamp the scribes read by, as big as a cart, with the city's own name on its shade; and their desks under it.
      const [x, z] = [0.1, -7.0];
      const g = at(x, z, 0, -0.1, 0.09, 0.86);
      for (const s of [-1, 0, 1]) g.rod([[s * 0.6, 6.2, 0], [s * 0.42, 4.15, 0]], 0.02, { c: iron, mat: MAT.metal });
      g.tube([[0, 4.3, 0], [0, 4.18, 0], [0, 2.75, 0], [0, 2.62, 0]], [0.42, 0.78, 1.35, 1.38], { c: (_u, v) => mul(mixc(C.gold, C.ember, 0.18 + 0.2 * v), 0.95), mat: MAT.paper, seg: 26, glow: 0.62 }, false);
      g.tube([[0, 3.62, 0], [0, 3.18, 0]], [1.03, 1.2], { c: mul(C.brass, 0.35), mat: MAT.script, seg: 26, g: 1.9 }, false);
      for (const [y, q] of [[4.2, 0.8], [2.64, 1.42]]) g.tube([[0, y, 0], [0, y + 0.07, 0]], [q], { c: C.brass, mat: MAT.metal, seg: 26 }, false);
      g.ball([0, 2.75, 0], [0.24, 0.32, 0.24], { c: mul(C.gold, 2.2), mat: MAT.wax, glow: 2.4, seg: 9, rim: 0 });
      lamps.push({ p: [x, 1.95, z + 0.6], r: 9.5, c: [11, 6.8, 3.0], seed: 1 });
      for (const [dx, dz] of [[-3.4, -4.7], [-1.0, -5.0], [1.4, -4.9]]) {
        const d = at(dx, dz, dx * 0.03, 0, 0.07);
        for (const s of [-0.62, 0.62]) d.box([s, 0.46, 0], [0.04, 0.46, 0.24], { c: wood, mat: MAT.wood });
        d.box([0, 0.98, 0.02], [0.74, 0.03, 0.34], { c: mul(wood, 1.25), mat: MAT.wood }, [1, 0, 0], [0, 0.93, -0.36]);
        for (const s of [-1, 1]) d.box([s * 0.19, 1.05, 0.05], [0.18, 0.012, 0.22], { c: mul(C.bone, 0.75), mat: MAT.script, g: 0.6 }, [1, s * 0.12, 0], [0, 0.93, -0.36]);
        d.rod([[0.52, 1.1, -0.1], [0.62, 1.42, -0.06]], 0.012, { c: C.bone, mat: MAT.paper });
        d.box([0, 0.42, 0.62], [0.26, 0.03, 0.18], { c: wood, mat: MAT.wood });
        for (const s of [-1, 1]) d.box([s * 0.2, 0.2, 0.62], [0.025, 0.2, 0.14], { c: wood, mat: MAT.wood });
      }
      return;
    }
  }
}


/** Under the Ink Sea: no water and no sky, only the floor of it, which is the first song, laid down line over line. */
export function deepPlace(r: () => number): Place {
  const mesh = new Mesh();
  for (let i = 0; i < 52; i++) {
    const v = i / 52;
    const z = 1.9 - v * v * 30 - r() * 0.2;
    const pts: P3[] = [];
    const a = 0.1 + v * 0.7;
    const far = 7 + v * 13;
    for (let k = 0; k <= 30; k++) {
      const x = -far + (k / 30) * far * 2;
      pts.push([x, 0.03 + v * 0.55 * (1 + Math.sin(x * 0.5 + i * 0.13)) * 0.5, z + a * Math.sin(x * 0.33 + i * 1.7) * 0.6 + 0.12 * Math.sin(x * 1.1 + i)]);
    }
    new Fig(mesh, [], [0, 0, 0], 1, 1, 0, 0.066 * (1 + v * 1.4)).strip(pts, (0.035 + r() * 0.05) * (1 + v * 3), [0, 0.25, 1], { c: mul(mixc(C.frost, C.bone, r()), 0.55), mat: MAT.paper, glow: 0.24 + 0.3 * r(), rim: 0 });
  }
  // Names that came all the way down, standing where they settled.
  for (let i = 0; i < 9; i++) {
    const h = 0.7 + r() * 1.5;
    const g = new Fig(mesh, [], [-9 + i * 2.3 + r(), 0, -6 - r() * 7], 1, 1, (r() - 0.5) * 0.8, 0.13);
    const t = (r() - 0.5) * 0.5;
    g.box([t * h * 0.5, h * 0.45, 0], [0.24 + r() * 0.12, h * 0.5, 0.07], { c: mul(mixc(C.slate, C.lilac, r()), 0.42), mat: MAT.script, glow: 0.06, g: 1.5 }, [1, -t, 0], [t, 1, 0]);
  }
  const lamps: Place['lamps'] = [];
  for (let i = 0; i < 4; i++) lamps.push({ p: [-6 + i * 3.4, 1.6, -3.4], r: 3.4, c: [0.55, 0.62, 0.9], seed: i * 2.3 });
  return {
    mesh,
    grass: new Float32Array(0),
    ground: { kind: GROUND.earth, a: [0.05, 0.08, 0.14], b: [0.08, 0.13, 0.2], wet: 0.2 },
    air: { sunDir: [-0.15, 0.95, 0.25], sun: [0.34, 0.46, 0.62], amb: [0.07, 0.1, 0.16], fog: [0.02, 0.035, 0.07], fogK: 0.085, matteK: 0.6, tint: [0.97, 1, 1.05] },
    lamps,
    live: (g, _lights, t) => {
      // The hole they came down through, a long way up.
      g.disc(560, 26, 420, mul(C.teal, 0.12));
      g.disc(560, 20, 150, mul(C.frost, 0.2 + 0.02 * Math.sin(t)));
      for (let i = 0; i < 46; i++) {
        const p = toPage([-9 + 18 * rnd(i, 3), 0, -3 - 8 * rnd(i, 4)]);
        const e = frac(t * (0.03 + 0.03 * rnd(i, 5)) + rnd(i, 6));
        g.letter(p[0] + 7 * Math.sin(t * 0.7 + i), p[1] - e * 230, 7 + 5 * rnd(i, 7), String.fromCharCode(0xe000 + (i % 26)), mul(mixc(C.lilac, C.frost, rnd(i, 8)), 0.8 * Math.sin(Math.PI * e)));
      }
    },
  };
}
