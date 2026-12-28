// The dive on the lit page: the underside of the sea with the Quiet's keel in it, light coming down in shafts and giving
// out, and what lies on the bottom, built. Sera hangs on her rope in the middle of the page, as she always has; it is the
// water and the drowned place that go by. Her lantern is her breath: as it goes, what can be seen closes in.

import { BODIES } from './cast';
import { C, Fig, Rig, Skin, mixc, moving, mul, newRig } from './body';
import { CAM, LitGL, MAT, Mesh, P3, PointLight, RGB, VIEW_W, toPage } from './gl';
import { GROUND } from './ground';
import { lit } from './index';

export interface DiveView {
  t: number;
  kind: 'hamlet' | 'registry' | 'shards' | 'vell' | 'road' | 'deep';
  /** 0 at the keel, 1 on the bottom. */
  depth: number;
  /** The breath, 1 to 0. */
  light: number;
  /** The page columns of the street's lamps, and how brightly each burns (0 out; over 1 as it takes). */
  lamps: Array<{ x: number; on: number }>;
  /** Something still lying there to be brought up; and something in her hand. */
  purse: boolean;
  found: boolean;
}

const { sin, cos, floor, max, min, abs, PI, hypot } = Math;
const rnd = (a: number, b: number): number => {
  const n = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - floor(n);
};
/** The eye's line on the page, where the bottom prints under her feet, and how much water there is, all as the print has it. */
const HZ = 215;
const FOOT = 358;
const LOW = ((FOOT - HZ) * 14) / 1160;
const DROP = (630 * 14) / 1160;
const TOP = LOW + DROP + ((HZ - 180) * 14) / 1160;
const GREEN: RGB = [0.2, 0.52, 0.5];
const sea = (c: RGB, k = 0.35): RGB => mixc(mul(c, 0.85), GREEN, k);

/** A wall of cut stone, block by block, with holes left in it: [x0, x1, y0, y1]. */
function masonry(g: Fig, x0: number, x1: number, y0: number, y1: number, z: number, holes: Array<[number, number, number, number]>, c: RGB, bw = 0.62, bh = 0.3): void {
  const rows = Math.round((y1 - y0) / bh);
  const h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) {
    const y = y0 + (r + 0.5) * h;
    let runs: Array<[number, number]> = [[x0, x1]];
    for (const [a, b, lo, hi] of holes) if (y > lo && y < hi) runs = runs.flatMap(([p, q]): Array<[number, number]> => (b <= p || a >= q ? [[p, q]] : ([[p, a], [b, q]] as Array<[number, number]>).filter(([u, w]) => w - u > 0.04)));
    for (const [p, q] of runs) {
      let x = p;
      let n = 0;
      while (x < q - 0.01) {
        let w = bw * (0.75 + 0.5 * rnd(r + n * 7 + x0, z + r)) * (n === 0 && r % 2 ? 0.5 : 1);
        if (q - x - w < 0.16) w = q - x;
        const s = rnd(x * 3.1 + r, r * 5 + x0);
        g.box([x + w / 2, y, z - 0.02 * s], [w / 2 - 0.012, h / 2 - 0.011, 0.11], { c: mul(mixc(c, C.teal, 0.12 + 0.2 * rnd(r, x)), 0.62 + 0.6 * s), mat: MAT.stone, rim: 0.3 });
        x += w;
        n++;
      }
    }
  }
}

/** A cottage with its slates on: a door that stands open, a window with a table behind it. */
function cottage(g: Fig, x: number, z: number, n: number): void {
  const w = 1.85;
  const H = 2.25;
  const wall = sea(mixc(C.dust, C.bone, 0.3 + 0.2 * rnd(n, 1)), 0.2);
  const flip = n % 2 ? -1 : 1;
  const door: [number, number, number, number] = flip > 0 ? [x - 1.15, x - 0.3, 0, 1.95] : [x + 0.3, x + 1.15, 0, 1.95];
  const win: [number, number, number, number] = flip > 0 ? [x + 0.2, x + 1.35, 0.85, 1.85] : [x - 1.35, x - 0.2, 0.85, 1.85];
  masonry(g, x - w, x + w, 0, H, z, [door, win], wall);
  const wood = sea([0.34, 0.24, 0.16], 0.2);
  const wd = { c: wood, mat: MAT.wood } as const;
  // The room in there, and its table laid for four.
  g.box([x, H / 2, z - 2.2], [w, H / 2, 0.05], { c: mul(wall, 0.35), mat: MAT.stone, rim: 0 });
  for (const s of [-1, 1]) g.box([x + s * w, H / 2, z - 1.1], [0.08, H / 2, 1.05], { c: mul(wall, 0.6), mat: MAT.stone, rim: 0 });
  const wx = (win[0] + win[1]) / 2;
  g.box([wx, 0.92, z - 0.85], [0.52, 0.03, 0.42], { c: sea(C.bone, 0.1), mat: MAT.paper });
  g.box([wx, 0.8, z - 0.42], [0.52, 0.11, 0.015], { c: sea(C.bone, 0.2), mat: MAT.cloth });
  for (const [a, b] of [[-0.3, -0.65], [0.3, -0.65], [-0.3, -1.0], [0.3, -1.0]]) {
    g.tube([[wx + a, 0.95, z + b], [wx + a, 0.975, z + b]], [0.1, 0.13], { c: C.paper, mat: MAT.wax, seg: 9 });
    g.tube([[wx + a + 0.18, 0.95, z + b], [wx + a + 0.18, 1.08, z + b]], [0.035, 0.045], { c: C.frost, mat: MAT.glass, seg: 7 }, false);
  }
  // Frames; the bars of the window; the door leaf, standing open into the street.
  for (const [a, b, lo, hi] of [door, win]) {
    for (const s of [a, b]) g.box([s, (lo + hi) / 2, z + 0.08], [0.05, (hi - lo) / 2, 0.08], wd);
    g.box([(a + b) / 2, hi + 0.04, z + 0.09], [(b - a) / 2 + 0.1, 0.07, 0.1], wd);
  }
  g.box([wx, 0.84, z + 0.14], [0.68, 0.04, 0.12], wd);
  g.box([wx, 1.35, z + 0.06], [0.02, 0.5, 0.02], wd);
  g.box([wx, 1.38, z + 0.06], [0.57, 0.02, 0.02], wd);
  const hinge = flip > 0 ? door[0] : door[1];
  g.box([hinge - flip * 0.14, 0.97, z + 0.46], [0.4, 0.95, 0.03], { c: sea([0.3, 0.36, 0.42], 0.3), mat: MAT.wood }, [flip * 0.35, 0, -0.94]);
  g.box([(door[0] + door[1]) / 2, 0.04, z + 0.25], [0.55, 0.05, 0.2], { c: wall, mat: MAT.stone });
  // Slates, course over course, a few gone.
  const R = 1.55;
  for (let r = 0; r < 8; r++) {
    const v = r / 8;
    const y = H - 0.06 + v * R;
    const zz = z + 0.32 - v * 1.35;
    for (let i = 0; i < 11; i++) {
      if (rnd(i + n * 13, r) > 0.94) continue;
      const u = x - w - 0.16 + (i + (r % 2) * 0.5 + 0.25) * 0.36;
      if (u > x + w + 0.18) continue;
      g.box([u, y + 0.09, zz], [0.172, 0.13, 0.022], { c: mul(sea(mixc(C.plum, C.slate, 0.25 + 0.5 * rnd(i, r + n)), 0.15), 0.75 + 0.6 * rnd(r + n, i)), mat: MAT.stone, rim: 0.5 }, [1, 0, 0], [0, 0.76, -0.65]);
    }
  }
  g.box([x, H + R * 0.5, z - 0.62], [w + 0.05, R * 0.5, 0.02], { c: C.black, mat: MAT.wood, rim: 0 }, [1, 0, 0], [0, 0.76, -0.65]);
  g.tube([[x - w - 0.2, H + R, z - 1.02], [x + w + 0.2, H + R, z - 1.02]], [0.08], { c: sea(C.plum, 0.2), mat: MAT.stone, seg: 7 });
  masonry(g, x + flip * 1.05, x + flip * 1.05 + 0.55, H + 0.8, H + R + 0.75, z - 0.95, [], wall, 0.3, 0.2);
}

/** Which way the bottom of the bell goes: a piece of its side, as a bent sheet with a thickness. */
function shard(m: Mesh, at: P3, R: number, a0: number, a1: number, h: number, lean: number, yaw: number, c: RGB): void {
  const nu = 18;
  const nv = 12;
  const cl = cos(lean);
  const sl = sin(lean);
  const cy = cos(yaw);
  const sy = sin(yaw);
  const place = (u: number, v: number, out: number): [P3, P3] => {
    // A bell: nearly straight in the waist, flaring at the lip; broken along the top.
    const a = a0 + (a1 - a0) * u;
    const crack = 0.12 * sin(u * 19) + 0.09 * sin(u * 43 + 1);
    const y = v * h * (1 + crack);
    const flare = 1 + 0.42 * (1 - v) ** 4 - 0.1 * v;
    const r = R * flare + out;
    const p: P3 = [cos(a) * r, y, sin(a) * r];
    const n: P3 = [cos(a), 0.35 * (1 - v), sin(a)];
    const turn = (q: P3): P3 => {
      const y1 = q[1] * cl - q[2] * sl;
      const z1 = q[1] * sl + q[2] * cl;
      return [q[0] * cy + z1 * sy, y1, -q[0] * sy + z1 * cy];
    };
    const q = turn(p);
    return [[at[0] + q[0], at[1] + q[1], at[2] + q[2]], turn(n)];
  };
  for (const side of [1, -1]) {
    const f = m.nv;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const v = j / nv;
        const [p, n] = place(u, v, side > 0 ? 0.05 : -0.05);
        // Bands of raised work, and green where the sea has been at it.
        const band = abs(v - 0.09) < 0.03 || abs(v - 0.34) < 0.03 || abs(v - 0.42) < 0.02 ? 1.5 : 1;
        const k = mul(mixc(c, C.teal, 0.12 + 0.4 * rnd(i * 0.7 + at[0], j) * rnd(j, i)), band * (0.7 + 0.4 * rnd(i, j)));
        m.vert(p, [n[0] * side, n[1] * side, n[2] * side], u * (a1 - a0) * R, -v * h, k, 0, MAT.metal, 0.055, 1, 0.9);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = f + j * (nu + 1) + i;
        m.tri(a, a + 1, a + nu + 1);
        m.tri(a + 1, a + nu + 2, a + nu + 1);
      }
  }
}

const inkX = (col: number, z: number): number => ((col * 6 + 3 - VIEW_W / 2) * (14 - z)) / 1160;

/** What lies on the bottom, built once for each kind of place. */
function bottom(kind: DiveView['kind']): { mesh: Mesh; grass: Float32Array } {
  const m = new Mesh();
  const none: PointLight[] = [];
  const g = new Fig(m, none, [0, 0, 0], 1, 1, 0, 0.055);
  const stone = sea(mixc(C.dust, C.bone, 0.25), 0.3);
  if (kind === 'hamlet') {
    [-6.2, -1.95, 2.55, 6.9].forEach((x, i) => cottage(g, x, -3.9 - (i % 2) * 0.7, i));
    [-9, -4.2, 0.4, 5, 9.8].forEach((x, i) => cottage(g, x, -11 - (i % 3), i + 5));
    // Its street: worn flags half gone under the silt, a trough, a cart wheel against a wall.
    for (let i = 0; i < 40; i++) g.box([(rnd(i, 1) - 0.5) * 13, 0.005, -2.8 + rnd(i, 2) * 3.2], [0.2 + 0.16 * rnd(i, 3), 0.03, 0.13 + 0.08 * rnd(i, 4)], { c: mul(stone, 0.5 + 0.4 * rnd(i, 5)), mat: MAT.stone }, [1, 0, (rnd(i, 6) - 0.5) * 0.7]);
    const rim: P3[] = [];
    for (let i = 0; i <= 18; i++) rim.push([4.45 + cos((i / 18) * PI * 2) * 0.52, 0.55 + sin((i / 18) * PI * 2) * 0.52, -3.3 - sin((i / 18) * PI * 2) * 0.12]);
    g.tube(rim, [0.05], { c: sea([0.34, 0.24, 0.16], 0.25), mat: MAT.wood, seg: 7 }, false);
    for (let i = 0; i < 4; i++) g.rod([[4.45 + cos(i * 0.785) * 0.5, 0.55 + sin(i * 0.785) * 0.5, -3.3], [4.45 - cos(i * 0.785) * 0.5, 0.55 - sin(i * 0.785) * 0.5, -3.3]], 0.03, { c: sea([0.34, 0.24, 0.16], 0.25), mat: MAT.wood });
  } else if (kind === 'registry') {
    const wood = sea([0.36, 0.25, 0.15], 0.15);
    for (const [z, k0, k1] of [[-2.4, -7, 7], [-6.5, -8, 8]] as Array<[number, number, number]>)
      for (let b = k0; b < k1; b++) {
        const x = b * 1.5 + (z < -5 ? 0.6 : 0.1);
        g.box([x, 1.85, z], [0.06, 1.85, 0.24], { c: wood, mat: MAT.wood });
        g.box([x + 0.75, 1.85, z - 0.24], [0.75, 1.85, 0.02], { c: mul(wood, 0.3), mat: MAT.wood, rim: 0 });
        for (let r = 0; r <= 6; r++) {
          const y = 0.08 + r * 0.58;
          g.box([x + 0.75, y, z + 0.02], [0.7, 0.032, 0.25], { c: mul(wood, 1.25), mat: MAT.wood });
          if (r === 6) continue;
          let u = 0.1;
          let i = 0;
          while (u < 1.32) {
            const s = rnd(b * 31 + r, i + z);
            const open = s > 0.8;
            const w = open ? 0.17 : 0.035 + 0.05 * rnd(i + b, r);
            const hh = 0.17 + 0.07 * rnd(r + i, b);
            if (s > 0.12 || open) {
              if (open) {
                // Opened like a flower: leaves spread both ways from the spine.
                for (let q = -3; q <= 3; q++) g.strip([[x + u + w, y + 0.05, z + 0.12], [x + u + w + q * 0.032, y + 0.2, z + 0.2], [x + u + w + q * 0.055, y + 0.3 - abs(q) * 0.03, z + 0.26]], [0.2, 0.2, 0.17], [0, 0.3, 1], { c: sea(C.bone, 0.06 + 0.04 * abs(q)), mat: MAT.paper });
              } else g.box([x + u + w, y + 0.03 + hh, z + 0.03], [w, hh, 0.15], { c: mul(sea([C.plum, C.brass, C.slate, C.rose, C.teal][floor(s * 24) % 5], 0.22), 0.65 + 0.5 * s), mat: MAT.coat }, [1, (rnd(i, b) - 0.5) * 0.16, 0]);
            }
            u += w * 2 + 0.012;
            i++;
          }
        }
      }
    for (let i = 0; i < 34; i++) g.box([(rnd(i, 1) - 0.5) * 12, 0.03 + 0.02 * rnd(i, 7), -1.9 + rnd(i, 2) * 2.6], [0.13, 0.008 + 0.03 * floor(rnd(i, 3) * 1.4), 0.17], { c: sea(C.bone, 0.15 + 0.2 * rnd(i, 5)), mat: MAT.paper }, [1, 0, (rnd(i, 4) - 0.5) * 3]);
  } else if (kind === 'shards') {
    const bronze = mixc(C.brass, C.gold, 0.25);
    shard(m, [-3.4, -0.5, -4.6], 2.6, 0.1, 2.5, 3.6, -0.32, 0.25, bronze);
    shard(m, [3.5, -0.35, -3.9], 1.9, 0.5, 2.9, 2.7, -0.7, -0.5, mul(bronze, 0.9));
    shard(m, [0.6, -1.9, -8.6], 4.2, 0.2, 2.9, 6.2, -0.12, 0.1, mul(bronze, 0.8));
    shard(m, [-6.6, -0.6, -2.4], 1.5, 0.2, 2.2, 1.9, -1.1, 0.8, bronze);
    shard(m, [7.0, -1.2, -6.4], 2.8, 0.2, 2.6, 4.4, 0.25, -0.7, mul(bronze, 0.85));
    // The lip of it, by itself, and crumbs of bronze.
    const lip: P3[] = [];
    for (let i = 0; i <= 14; i++) lip.push([-0.7 + cos(0.4 + i * 0.15) * 2.0, 0.04 + 0.32 * sin(i * 0.22), -1.7 + sin(0.4 + i * 0.15) * 0.6]);
    g.tube(lip, [[0.13, 0.2]], { c: mul(mixc(C.brass, C.teal, 0.2), 0.75), mat: MAT.relief, seg: 14, g: 0.8 });
    for (let i = 0; i < 46; i++) g.box([(rnd(i, 1) - 0.5) * 13, 0.03, -3.2 + rnd(i, 2) * 3.8], [0.05 + 0.13 * rnd(i, 3), 0.03 + 0.05 * rnd(i, 4), 0.06 + 0.08 * rnd(i, 5)], { c: mul(mixc(bronze, C.teal, 0.5 * rnd(i, 6)), 0.8), mat: MAT.metal }, [1, rnd(i, 7) - 0.5, rnd(i, 8) - 0.5]);
  } else if (kind === 'vell') {
    // Two storeys of a street, shut up, from the kerb to as high as the light goes.
    const D = 3.68;
    for (let i = -3; i < 3; i++) {
      const x = i * D + 0.75;
      const z = -3.6 - (abs(i) % 2) * 0.35;
      const c = sea(mixc(mixc(C.dust, C.plum, 0.5 * rnd(i, 1)), C.bone, 0.18 * rnd(i, 2)), 0.2);
      const door: [number, number, number, number] = [x + 0.45, x + 1.4, 0, 2.1];
      const wins: Array<[number, number, number, number]> = [[x + 1.95, x + 3.05, 0.9, 2.1], [x + 0.45, x + 1.35, 3.0, 4.2], [x + 2.05, x + 2.95, 3.0, 4.2]];
      masonry(g, x, x + D - 0.05, 0, 5.1, z, [door, ...wins], c, 0.6, 0.3);
      g.box([x + D / 2, 2.6, z - 0.4], [D / 2, 2.6, 0.04], { c: [0.012, 0.02, 0.024], mat: MAT.wood, rim: 0 });
      g.box([(door[0] + door[1]) / 2, 1.03, z - 0.04], [0.45, 1.03, 0.04], { c: sea([[0.3, 0.16, 0.2], [0.16, 0.26, 0.34], [0.3, 0.24, 0.14]][abs(i) % 3] as RGB, 0.15), mat: MAT.wood });
      for (let q = 0; q < 4; q++) g.box([(door[0] + door[1]) / 2 + (q % 2 ? 0.2 : -0.2), 0.58 + floor(q / 2) * 0.9, z + 0.01], [0.14, 0.33, 0.02], { c: sea([0.2, 0.18, 0.2], 0.2), mat: MAT.wood });
      g.ball([door[1] - 0.12, 1.0, z + 0.05], 0.045, { c: C.brass, mat: MAT.metal, seg: 7 });
      for (const [a, b, lo, hi] of [door, ...wins]) {
        const fr = { c: mul(c, 1.35), mat: MAT.stone } as const;
        g.box([(a + b) / 2, hi + 0.09, z + 0.08], [(b - a) / 2 + 0.14, 0.09, 0.13], fr);
        if (lo > 0) {
          g.box([(a + b) / 2, lo - 0.05, z + 0.1], [(b - a) / 2 + 0.12, 0.05, 0.15], fr);
          for (let q = 1; q < 3; q++) g.box([a + ((b - a) * q) / 3, (lo + hi) / 2, z - 0.05], [0.018, (hi - lo) / 2, 0.02], { c: sea(C.bone, 0.3), mat: MAT.wood });
          g.box([(a + b) / 2, (lo + hi) / 2, z - 0.05], [(b - a) / 2, 0.018, 0.02], { c: sea(C.bone, 0.3), mat: MAT.wood });
        } else g.box([(a + b) / 2, 0.05, z + 0.3], [0.62, 0.06, 0.24], fr);
      }
      g.box([x + D / 2, 2.62, z + 0.08], [D / 2, 0.06, 0.12], { c: mul(c, 1.2), mat: MAT.stone });
    }
    g.box([0, 0.03, -2.72], [11, 0.05, 0.09], { c: stone, mat: MAT.stone });
  } else if (kind === 'road') {
    // The road, stone by stone, going off into the dark, and its milestones.
    for (let r = 0; r < 13; r++)
      for (let i = 0; i < 26; i++) {
        if (rnd(i, r) > 0.88) continue;
        g.box([-7.8 + i * 0.62 + (r % 2) * 0.3, 0.012 + 0.02 * rnd(r, i), 0.55 - r * 0.27], [0.28 - 0.03 * rnd(i, r + 3), 0.03, 0.12], { c: mul(stone, 0.4 + 0.45 * rnd(r + 5, i)), mat: MAT.stone }, [1, 0, (rnd(r, i + 9) - 0.5) * 0.12]);
      }
    for (const col of [0, 40, 81, 120, 160]) {
      const x = inkX(col, -3.0) + (col === 81 ? 1.5 : 0);
      g.box([x, 0.5, -3.0], [0.25, 0.52, 0.15], { c: sea(C.bone, 0.2), mat: MAT.stone });
      g.tube([[x, 1.0, -3.15], [x, 1.0, -2.85]], [0.25], { c: sea(C.bone, 0.2), mat: MAT.stone, seg: 14 });
      for (let q = 0; q < 3; q++) g.box([x, 0.86 - q * 0.17, -2.84], [0.15 - 0.03 * q, 0.022, 0.008], { c: [0.03, 0.05, 0.06], mat: MAT.stone, rim: 0 });
    }
    // The wall beside it, down in places, and what is left of the trees.
    for (const [a, b, h] of [[-9, -4.4, 0.9], [-3.1, 1.2, 0.6], [2.4, 9, 1.0]]) masonry(g, a, b, 0, h, -4.6, [], stone, 0.42, 0.2);
    [-6.4, -2.2, 4.8, 8.2].forEach((x, i) => {
      const z = -6 - (i % 2) * 1.6;
      const bark: Skin = { c: sea([0.24, 0.2, 0.2], 0.3), mat: MAT.wood, seg: 9 };
      g.tube([[x, 0, z], [x + 0.1, 1.4, z], [x - 0.12, 3.1, z], [x + 0.2, 4.6, z]], [0.32, 0.22, 0.15, 0.04], bark);
      for (let q = 0; q < 6; q++) {
        const s = q % 2 ? 1 : -1;
        const y = 1.7 + q * 0.42;
        g.tube([[x, y, z], [x + s * 0.7, y + 0.5, z + 0.2], [x + s * (1.2 + 0.4 * rnd(q, i)), y + 0.6 + 0.6 * rnd(i, q), z]], [0.09, 0.05, 0.012], { ...bark, seg: 6 });
      }
    });
  } else {
    // Nothing was built here: the floor of it, laid down line over line.
    for (let r = 0; r < 15; r++) {
      const z = 1.0 - r * 0.62;
      const pts: P3[] = [];
      for (let i = 0; i <= 44; i++) pts.push([-9.5 + i * 0.43, 0.01 + 0.03 * sin(i * 0.5 + r) + 0.012 * r * 0.4, z + 0.13 * sin(i * 0.33 + r * 1.7)]);
      g.tube(pts, [[0.05, 0.1 + 0.03 * (r % 3)]], { c: sea(mixc(C.dust, C.bone, 0.35 + 0.3 * rnd(r, 1)), 0.12), mat: MAT.script, seg: 7 });
    }
    // The shell, with a name worn smooth in it.
    for (let i = 0; i < 9; i++) {
      const a = -1.1 + i * 0.275;
      g.tube([[1.3, 0.06, 0.55], [1.3 + sin(a) * 0.17, 0.2 + cos(a) * 0.08, 0.5], [1.3 + sin(a) * 0.3, 0.12 + cos(a) * 0.26, 0.42]], [0.02, 0.042, 0.05], { c: mixc(C.bone, C.rose, 0.25), mat: MAT.wax, seg: 7 });
    }
  }
  // Loose stones; and weed, wherever anything stands to hold it.
  if (kind !== 'deep') for (let i = 0; i < 44; i++) g.ball([(rnd(i, 21) - 0.5) * 15, 0.02, 0.9 - rnd(i, 22) * 5], [0.05 + 0.13 * rnd(i, 23) ** 2, 0.03 + 0.07 * rnd(i, 24) ** 2, 0.07], { c: mul(stone, 0.4 + 0.5 * rnd(i, 25)), mat: MAT.stone, seg: 7 });
  const weed: number[] = [];
  const n = kind === 'deep' ? 140 : 900;
  for (let i = 0; i < n; i++) {
    // In clumps, along the foot of the walls and here and there in the open.
    const c = floor(rnd(i, 31) * 26);
    const x = (rnd(c, 32) - 0.5) * 15 + (rnd(i, 33) - 0.5) * 1.1;
    const z = (c % 3 ? -2.5 - rnd(c, 34) * 0.9 : 0.2 - rnd(c, 34) * 2) + (rnd(i, 35) - 0.5) * 0.4;
    if (abs(x) < 0.7 && z > -1.2) continue;
    const k = mul(mixc(C.teal, C.sage, rnd(i, 36)), 0.35 + 0.4 * rnd(i, 37));
    weed.push(x, z, (0.22 + 1.25 * rnd(i, 38) ** 3) * (kind === 'deep' ? 0.4 : 1), rnd(i, 39), k[0] * 0.7, k[1], k[2] * 0.85, 0);
  }
  m.v = m.v.slice(0, m.nv * 16);
  m.i = m.i.slice(0, m.ni);
  return { mesh: m, grass: new Float32Array(weed) };
}

/** The water's own colour, and what shines on it: never darker than the water behind. */
const glint = (haze: RGB, b: number, white: number): RGB => {
  const c = mixc(GREEN, C.frost, white);
  return [haze[0] + c[0] * b, haze[1] + c[1] * b, haze[2] + c[2] * b];
};

const rig: Rig = newRig();
let last = 0;
let went = 0;
let sway = 0;

function live(g: LitGL, lights: PointLight[], v: DiveView): void {
  const { t, depth } = v;
  const dt = max(0, min(0.1, t - last));
  last = t;
  const speed = dt > 0 ? (depth - went) / dt : 0;
  went = depth;
  sway += (max(-1, min(1, speed * 4)) - sway) * (1 - Math.exp(-dt * 4));
  const m = g.dyn;
  const none: PointLight[] = [];
  const up = DROP * (1 - depth);
  const float = depth > 0.985 ? 0 : 1;
  // Her: the water has her cloak and her hair, and the rope has her.
  const y = up + float * (0.03 + 0.03 * sin(t * 0.9)) + 0.005;
  const roll = 0.05 * sin(t * 0.7) * float;
  const mine: PointLight[] = [];
  const k = 154 / 83 / BODIES.sera.h;
  const f = new Fig(m, mine, [0, y, 0], k, -1, 0, (4.1 * 14) / 1160 / k);
  f.bend = roll + sway * 0.1;
  const flow = 0.45 + 0.3 * sin(t * 0.8) + 0.15 * sin(t * 1.9 + 1);
  f.air = 0.2;
  rig.going += ((float ? 0.55 : 0) - rig.going) * (1 - Math.exp(-dt * 3));
  // Treading water, slower the stiller she hangs.
  rig.phase += dt * (1.6 + abs(sway) * 3) * float;
  moving.rig = rig;
  moving.dt = dt;
  moving.t = t;
  moving.seed = 1;
  const low = v.light < 0.25;
  const gut = low ? 0.78 + 0.22 * sin(t * 13) * sin(t * 7.3) : 1 + 0.04 * sin(t * 3.1);
  BODIES.sera.draw(f, { t, pose: 'idle', from: null, k: 1, wind: flow, flame: max(0.06, v.light), palms: 0, weapon: '', seed: 1, going: rig.going, phase: rig.phase });
  moving.rig = null;
  const lamp = mine[0];
  const L = v.light;
  if (lamp) {
    lamp.r = 1.0 + 3.0 * L;
    lamp.c = mul(low ? [2.3, 1.05, 0.5] : [2.1, 1.65, 0.85], (0.45 + 0.75 * L) * gut);
    lights.push(lamp);
    // What of it gets past her, to the walls.
    lights.push({ p: [lamp.p[0], y + 1.3, -1.5], r: 1.6 + 3.6 * L, c: mul(low ? [2.0, 1.2, 0.7] : [2.0, 1.85, 1.2], (0.35 + 0.9 * L) * gut) });
    // The same light, come back off the water in front of her, so she is not a dark shape against her own lamp.
    lights.push({ p: [lamp.p[0] * 0.4, y + 1.25 * k, 1.5], r: 0.9 + 0.5 * L, c: mul([1.15, 1.2, 1.0], 0.4 + 0.6 * L) });
  }

  // The rope: from the keel, down over her shoulder, made fast round her.
  const rope: Skin = { c: (_u, w) => mul(C.bone, floor(w * 90) % 2 ? 0.95 : 0.55), mat: MAT.cloth, seg: 6 };
  const pts: P3[] = [];
  const reach = min(TOP - 0.1, y + 7);
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const yy = reach + (y + 1.72 * k - reach) * u;
    pts.push([0.4 + 0.05 * sin(t * 0.8 + yy * 0.7) * sin(u * PI) - 0.18 * u ** 5, yy, -0.16 + 0.03 * cos(t * 0.6 + yy)]);
  }
  pts.push([0.17, y + 1.45 * k, 0.05], [0.12, y + 1.2 * k, 0.17], [0.08, y + 1.03 * k, 0.2]);
  const rg = new Fig(m, none, [0, 0, 0], 1, 1, 0, 0.05);
  rg.tube(pts, [0.021], rope);
  const loop: P3[] = [];
  for (let i = 0; i <= 14; i++) loop.push([cos((i / 14) * PI * 2) * 0.19, y + 1.0 * k + 0.02 * sin(i), sin((i / 14) * PI * 2) * 0.235]);
  rg.tube(loop, [0.024], rope, false);
  rg.tube([[0.08, y + 1.02 * k, 0.22], [0.12, y + 0.86 * k, 0.27], [0.09 + 0.05 * sin(t), y + 0.62 * k, 0.27]], [0.02], rope);

  const day = (1 - depth) ** 1.3;
  // The water itself, as far as it can be seen into: green overhead, and nothing further down. (No letters in it: it is
  // only a colour.)
  const bk = m.nv;
  for (let j = 0; j <= 10; j++) {
    const py = -10 + j * 56;
    const e = max(0, 1 - py / 470) ** 1.6;
    const c = mixc(mul(GREEN, 0.035 + 0.05 * day), mixc(GREEN, C.frost, 0.25 * day), e * (0.12 + 0.5 * day));
    for (const s of [-1, 1]) m.vert([s * 22, CAM.h - ((py - HZ) * 50) / 1160, -36], [0, 0, 1], 0, 0, mul(c, 1.7), 1.01, MAT.water, 0.4, 1, 0);
    if (j) {
      const a = bk + j * 2;
      m.tri(a - 2, a, a - 1);
      m.tri(a - 1, a, a + 1);
    }
  }
  // The sea from underneath, and the Quiet sitting in it.
  // (Going down, it is lost by degrees in the green over her.)
  const lost = max(0, min(1, (depth - 0.2) / 0.38));
  if (lost < 1) {
    const haze = mul(mixc(GREEN, C.frost, 0.25 * day), (0.12 + 0.5 * day) * 0.78);
    const s = m.nv;
    const NX = 34;
    const NZ = 20;
    const wave = (x: number, z: number): number => 0.07 * sin(x * 1.3 + t * 0.9) + 0.06 * sin(z * 1.7 - t * 0.7 + x * 0.5) + 0.03 * sin(x * 3.1 - z * 2.3 + t * 1.6);
    for (let j = 0; j <= NZ; j++) {
      const z = 12.3 - (j / NZ) ** 1.7 * 48;
      const half = ((14.5 - z) * VIEW_W) / 1160 / 1.85;
      for (let i = 0; i <= NX; i++) {
        const x = (i / NX - 0.5) * 2 * half;
        const w = wave(x, z);
        const nx = (wave(x + 0.1, z) - w) / 0.1;
        const nz = (wave(x, z + 0.1) - w) / 0.1;
        // Bright straight up, where the sky gets in; a green mirror everywhere else.
        const ring = Math.exp(-(((x - 0.4) / 3.4) ** 2) - ((z + 1.5) / 4.2) ** 2);
        const sp = max(0, 1 - abs(sin(x * 2.1 + t * 0.8 + sin(z * 1.4 - t * 0.6) * 1.6)) * 2.1);
        const b = (0.1 + 0.62 * ring + (0.18 + 0.5 * ring) * sp + 0.6 * max(0, nx + nz)) * (0.25 + 0.75 * day);
        m.vert([x, TOP + w, z], [-nx, -1, -nz], x, z, glint(haze, b * (1 - lost) * max(0, 1 + (z + 4) / 34), min(1, ring + sp * 0.5)), 1.01, MAT.water, 0.075, 1, 0);
      }
    }
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const a = s + j * (NX + 1) + i;
        m.tri(a, a + 1, a + NX + 1);
        m.tri(a + 1, a + NX + 2, a + NX + 1);
      }
    const roll2 = 0.03 * sin(t * 0.7);
    const h = new Fig(m, none, [0.2, TOP + 0.02 * sin(t * 0.9), -1.35], 1, 1, 0, 0.055);
    const plank = (u: number, w: number): RGB => mul(sea([0.36, 0.25, 0.17], 0.3), (floor(w * 15) % 2 ? 0.5 : 0.8) * (0.8 + 0.3 * sin(u * 31)));
    h.ball([0, 0.12, 0], [2.7, 0.74, 0.95], { c: plank(0.3, 0.1), mat: MAT.wood, seg: 26 }, (n) => n[1] < 0.35, (n) => [n[0], n[1] * (1 - 0.35 * n[0] * n[0]) + n[0] * roll2, n[2] * (1 - 0.55 * abs(n[0]) ** 3)]);
    for (let i = -2; i <= 2; i++) h.tube([[-2.45 + abs(i) * 0.3, -0.05 - 0.02 * i, i * 0.16 + 0.3], [-1.2, -0.42 + abs(i) * 0.06, i * 0.24 + 0.2], [0.3, -0.49 + abs(i) * 0.07, i * 0.26 + 0.2], [1.6, -0.36 + abs(i) * 0.06, i * 0.22 + 0.2], [2.45 - abs(i) * 0.3, -0.05, i * 0.14 + 0.25]], [0.028], { c: sea([0.22, 0.15, 0.11], 0.3), mat: MAT.wood, seg: 6 }, false);
    h.tube([[-2.5, 0.0, 0], [-1.2, -0.5, 0], [0.4, -0.56, 0], [1.9, -0.44, 0], [2.6, 0.0, 0]], [[0.05, 0.05]], { c: sea([0.3, 0.2, 0.14], 0.25), mat: MAT.wood, seg: 7 });
    h.box([-2.3, -0.1, 0], [0.2, 0.26, 0.05], { c: sea([0.3, 0.2, 0.14], 0.3), mat: MAT.wood });
  }

  // The street's lamps, on their brackets, where they always hang.
  const Z = -2.3;
  const headY = LOW - ((250 - HZ) * (14 - Z)) / 1160;
  for (const q of v.lamps) {
    const x = inkX(q.x, Z);
    const l = new Fig(m, none, [x, 0, Z], 1, 1, 0, 0.05);
    const on = q.on > 0;
    const iron: Skin = { c: on ? mixc(C.brass, C.teal, 0.25) : sea(C.dust, 0.35), mat: MAT.metal };
    l.tube([[0, 0, -0.16], [0, 0.12, -0.16], [0, 0.2, -0.16]], [0.17, 0.14, 0.06], { ...iron, seg: 9 });
    l.rod([[0, 0.1, -0.16], [0, headY + 0.52, -0.16]], 0.036, iron);
    l.rod([[0, headY + 0.5, -0.16], [0, headY + 0.6, -0.08], [0, headY + 0.52, 0], [0, headY + 0.26, 0]], 0.022, iron);
    l.tube([[0, headY + 0.27, 0], [0, headY + 0.2, 0], [0, headY + 0.13, 0]], [0.02, 0.1, 0.17], { ...iron, seg: 9 });
    l.tube([[0, headY - 0.17, 0], [0, headY - 0.2, 0]], [0.12, 0.1], { ...iron, seg: 9 });
    for (let i = 0; i < 4; i++) l.rod([[cos(i * 1.57 + 0.7) * 0.14, headY + 0.13, sin(i * 1.57 + 0.7) * 0.14], [cos(i * 1.57 + 0.7) * 0.1, headY - 0.18, sin(i * 1.57 + 0.7) * 0.1]], 0.011, iron);
    const fl = on ? (q.on > 1 ? q.on : 1 + 0.08 * sin(t * 6 + q.x) + 0.05 * sin(t * 11 + q.x)) : 0;
    l.ball([0, headY - 0.02, 0], [0.075, 0.12, 0.075], on ? { c: mul(C.gold, 1.7 * fl), mat: MAT.wax, glow: 1.6 * fl, seg: 9, rim: 0 } : { c: sea(C.slate, 0.4), mat: MAT.glass, seg: 8 });
    if (!on) continue;
    const [px, py] = toPage([x, headY, Z]);
    if (px < -60 || px > VIEW_W + 60 || py > 560) continue;
    g.disc(px, py, 150 * min(2, fl), mul(mixc(C.gold, C.sage, 0.35), 0.24 * fl));
    g.disc(px, py, 44, mul(C.gold, 0.5 * fl));
    if (lights.length < 9) lights.push({ p: [x, headY, Z + 0.3], r: 1.5, c: mul([1.9, 1.25, 0.55], fl) });
  }

  // What someone lost: a purse under a stone, till it is in her hand.
  if (v.purse) {
    const p = new Fig(m, none, [-0.95, 0, 0.35], 1, 1, 0, 0.045);
    const st: Skin = { c: [0.2, 0.24, 0.27], mat: MAT.stone };
    p.box([0.2, 0.11, -0.05], [0.2, 0.12, 0.14], st, [1, 0.22, 0.1], [-0.2, 1, 0]);
    p.box([0.05, 0.21, -0.08], [0.17, 0.07, 0.13], { ...st, c: [0.26, 0.3, 0.33] }, [1, -0.3, 0.2], [0.3, 1, 0]);
    const hide: Skin = { c: [0.3, 0.19, 0.11], mat: MAT.coat, seg: 10, fold: 0.16, folds: 5 };
    p.tube([[-0.12, 0.0, 0.08], [-0.12, 0.04, 0.08], [-0.13, 0.1, 0.08], [-0.15, 0.15, 0.08], [-0.17, 0.2, 0.08]], [0.08, 0.11, 0.09, 0.03, 0.055], hide);
    p.tube([[-0.146, 0.142, 0.08], [-0.153, 0.158, 0.08]], [0.04], { c: C.gold, mat: MAT.metal, seg: 8 }, false);
    p.ball([-0.27, 0.015, 0.13], [0.03, 0.01, 0.03], { c: C.gold, mat: MAT.metal, glow: 0.3, seg: 7 });
  }

  // Pages, going down more slowly than she is.
  for (let i = 0; i < 9; i++) {
    const span = 7.4;
    const yy = ((((rnd(i, 51) * span - t * (0.07 + 0.05 * rnd(i, 52))) - CAM.h) % span) + span) % span + CAM.h - span * 0.56;
    if (yy < 0.05 || yy > TOP - 0.1) continue;
    const x = (rnd(i, 53) - 0.5) * 9 + 0.3 * sin(t * 0.5 + i * 2);
    const z = -2.0 + rnd(i, 54) * 2.6;
    if (abs(x) < 0.7 && z > -0.5) continue;
    const a = t * (0.3 + 0.3 * rnd(i, 55)) + i;
    rg.strip([[x - 0.13, yy + 0.05 * sin(a * 2), z], [x, yy, z], [x + 0.13, yy + 0.05 * sin(a * 2 + 2), z]], 0.19, [0, cos(a), sin(a)], { c: sea(C.bone, 0.15), mat: MAT.paper });
  }

  // Shafts of what light gets down, moving as the surface does.
  const shine = 0.03 + 0.12 * day;
  for (let i = 0; i < 8; i++) {
    const x = 60 + i * 124 + 26 * sin(t * 0.17 + i * 1.9);
    const kk = shine * (0.55 + 0.45 * sin(t * 0.43 + i * 2.6));
    g.streak(x - 40, 170, 620, 50 + 46 * rnd(i, 61), PI / 2 + 0.2 + (i - 3.5) * 0.045, mul(mixc(GREEN, C.frost, 0.35), kk));
  }
  // Silt: near and far, and only as bright as the light that finds it.
  const [lx, ly] = lamp ? toPage(lamp.p) : [480, 280];
  const span = 90 + 260 * L;
  for (let i = 0; i < 130; i++) {
    const par = 0.55 + 0.75 * rnd(i, 71);
    const x = ((rnd(i, 72) * 980 + 14 * sin(t * 0.3 + i) + t * 3 * par) % 980 + 980) % 980 - 10;
    const yy = ((rnd(i, 73) * 420 - depth * 630 * par + t * 4 * par) % 420 + 420) % 420 + 20;
    const d = hypot(x - lx, yy - ly) / span;
    const b = 0.1 * day + 0.75 * max(0, 1 - d) ** 1.5;
    if (b > 0.02) g.letter(x, yy, (3 + 4 * rnd(i, 74)) * par, i % 7 ? '.' : '~', mul(mixc(C.sage, C.bone, 0.4), b), sin(t * 0.4 + i));
  }
  // Her breath, going up in threes.
  const [bx, by] = toPage([-0.12, y + 1.55 * k, 0.1]);
  for (let i = 0; i < 12; i++) {
    const c = floor(i / 4);
    const u = ((t * 0.28 + c * 0.34 + (i % 4) * 0.035) % 1 + 1) % 1;
    const yy = by - u * 230;
    g.letter(bx - 8 + (i % 4) * 5 + sin(t * 2.3 + i * 1.7) * (3 + 9 * u), yy, 6 + 8 * u + (i % 3) * 2, i % 3 ? 'o' : '.', mul(C.frost, 0.7 * sin(PI * min(1, u * 1.15)) * (0.5 + 0.5 * L)));
  }
  if (lamp) {
    g.disc(lx, ly, (130 + 260 * L) * gut, mul(low ? C.ember : mixc(C.gold, C.sage, 0.4), 0.13 + 0.1 * L));
    g.disc(lx, ly, 40, mul(C.gold, 0.35 * gut));
  }
  if (v.kind === 'deep' && depth > 0.6)
    // Letters that drifted into the ripples, and stayed.
    for (let i = 0; i < 26; i++) {
      const [x, yy] = toPage([(rnd(i, 81) - 0.5) * 11, 0.08, 0.7 - rnd(i, 82) * 3.4]);
      const d = hypot(x - lx, yy - ly) / (span * 1.3);
      if (d < 1 && yy < 430) g.letter(x, yy, 9 + 4 * rnd(i, 83), 'AEILNORSTV'[floor(rnd(i, 84) * 10)], mul(C.frost, 1.0 * (1 - d)), (rnd(i, 85) - 0.5) * 1.4);
    }
}

/** Draw it under the page. The caller leaves the rows it shows through clear. */
export function drawDive(v: DiveView): void {
  const day = (1 - v.depth) ** 1.3;
  const h = LOW + DROP * (1 - v.depth);
  lit.start();
  lit.model({
    key: `dive:${v.kind}`, hz: HZ, h,
    build: () => bottom(v.kind),
    live: (g, lights) => live(g, lights, v),
    air: {
      sunDir: [0.14, 0.93, 0.34], sun: mul([0.34, 0.8, 0.78], 0.5 + 0.8 * day), amb: [0.11 + 0.08 * day, 0.23 + 0.16 * day, 0.25 + 0.16 * day],
      fog: [0.008 + 0.02 * day, 0.034 + 0.1 * day, 0.04 + 0.11 * day], fogK: 0.055 + 0.2 * day * day, matteK: 1, tint: [1, 1, 1],
    },
    ground: { kind: GROUND.drift, a: [0.14, 0.24, 0.23], b: [0.3, 0.4, 0.35], wet: 0 },
    t: v.t, wind: 0.22 + 0.1 * sin(v.t * 0.4),
  });
}
