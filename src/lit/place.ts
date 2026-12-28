// Where a fight stands, on the lit page. The world map still decides everything: the cell's terrain and region
// choose the ground, what grows on it and what is built along it, its seed lays them out, and the far country is
// the game's own painting of what lies behind that spot, hung at the horizon in haze.

import { GROUND } from './ground';
import { graftedTree } from './glass';
import { Air, CAM, Ground, LitGL, MAT, Mesh, P3, PointLight, RGB, VIEW_W, metre, toPage } from './gl';
import { HallFight, hallPlace } from './hall';
import { C, Fig, mixc, mul } from './body';
import { bell, deepPlace, landmark } from './landmarks';

export { GROUND };

export interface PlaceIn {
  terrain: string;
  region: string;
  landmark?: string;
  seed: number;
  light: 'night' | 'dusk' | 'dawn' | 'day';
  rain: number;
  fog: number;
  /** After the Flood, low ground is under water. */
  act: number;
  /** One of the two carved halls: that part of it. */
  hall?: HallFight;
  /** A room on a chapter's street, by the street's name: the map only knows the country over it. */
  room?: string;
  /** The morning after the Reading: no lamp lit, nobody home, and the river in the street. */
  gone?: boolean;
  /** On the floor of the Ink Sea; the Great Kiln, gone out. */
  deep?: boolean;
  cold?: boolean;
  /** Indoors: a hall, a tunnel. */
  indoor: boolean;
}

export interface Place {
  mesh: Mesh;
  grass: Float32Array;
  ground: Ground;
  air: Air;
  /** `hang`: how far below its hook, if it swings. */
  lamps: Array<PointLight & { seed: number; hang?: number }>;
  /** Where the moon hangs (metres, on the far sheet), if it is up: the clouds near it are lit by it. */
  moon?: P3;
  /** Where along itself the place is looked at (m), where it has no floor, and what moves in it (hall.ts). */
  eye?: number;
  gap?: P3;
  live?: (g: LitGL, lights: PointLight[], t: number, hid: (px: number, py: number) => boolean) => void;
}


function rng(seed: number): () => number {
  // (Kept in an array of its own: a hillside asks for a hundred thousand of these, and a loose number this big is rubbish each time.)
  const at = new Int32Array([(seed * 2654435761) >>> 0 || 1]);
  return () => {
    let s = at[0];
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    at[0] = s;
    return (s >>> 0) / 4294967296;
  };
}

const night: Air = { sunDir: [-0.42, 0.62, 0.52], sun: [1.02, 1.22, 1.75], amb: [0.085, 0.11, 0.2], fog: [0.10, 0.145, 0.27], fogK: 0.045, matteK: 0.62, tint: [1, 1, 1.02] };
export const AIR: Record<string, Air> = {
  night,
  dusk: { sunDir: [0.75, 0.4, 0.42], sun: [2.0, 1.12, 0.86], amb: [0.15, 0.12, 0.2], fog: [0.30, 0.17, 0.23], fogK: 0.04, matteK: 0.75, tint: [1.02, 1, 1] },
  dawn: { sunDir: [-0.7, 0.42, 0.45], sun: [1.75, 1.4, 1.22], amb: [0.16, 0.18, 0.25], fog: [0.30, 0.29, 0.35], fogK: 0.05, matteK: 0.8, tint: [1, 1, 1.01] },
  day: { sunDir: [-0.45, 0.75, 0.5], sun: [1.75, 1.68, 1.5], amb: [0.24, 0.29, 0.38], fog: [0.46, 0.54, 0.62], fogK: 0.032, matteK: 0.95, tint: [1, 1, 1] },
};

const g3 = (r: number, g: number, b: number): RGB => [r, g, b];

interface Kit {
  ground: Ground;
  /** Blades a square metre, their colours, height, and how many are reeds. */
  grass?: { n: number; a: RGB; b: RGB; h: number; reed?: number; back?: number };
  build: Array<'houses' | 'lamps' | 'posts' | 'stones' | 'trees' | 'glass' | 'columns' | 'shelves' | 'salt' | 'kilns' | 'reeds' | 'bells' | 'boats' | 'rubble'>;
}

const stone = g3(0.30, 0.33, 0.42);
const stoneB = g3(0.42, 0.42, 0.46);
const KITS: Record<string, Kit> = {
  street: { ground: { kind: 0, a: stone, b: stoneB, wet: 0.35 }, build: ['houses', 'lamps'], grass: { n: 5, a: C.teal, b: C.sage, h: 0.16 } },
  quay: { ground: { kind: 0, a: stone, b: stoneB, wet: 0.7 }, build: ['houses', 'lamps', 'posts', 'boats'], grass: { n: 7, a: C.teal, b: C.sage, h: 0.2 } },
  canal: { ground: { kind: 0, a: stone, b: stoneB, wet: 0.75 }, build: ['houses', 'lamps', 'posts'] },
  cathedral: { ground: { kind: 5, a: g3(0.24, 0.27, 0.40), b: g3(0.44, 0.44, 0.55), wet: 0.45 }, build: ['columns'] },
  tower: { ground: { kind: 2, a: g3(0.34, 0.24, 0.17), b: g3(0.46, 0.33, 0.22), wet: 0 }, build: ['columns'] },
  marsh: { ground: { kind: 1, a: g3(0.16, 0.22, 0.2), b: g3(0.24, 0.3, 0.24), wet: 0.8 }, grass: { n: 95, a: C.teal, b: C.sage, h: 0.8, reed: 0.3 }, build: ['posts'] },
  stilts: { ground: { kind: 2, a: g3(0.30, 0.25, 0.21), b: g3(0.42, 0.35, 0.28), wet: 0.35 }, grass: { n: 70, a: C.teal, b: C.sage, h: 0.95, reed: 0.35, back: 1 }, build: ['posts', 'lamps'] },
  moor: { ground: { kind: 1, a: g3(0.2, 0.2, 0.2), b: g3(0.32, 0.27, 0.25), wet: 0 }, grass: { n: 120, a: mixc(C.plum, C.dust, 0.5), b: mixc(C.sage, C.brass, 0.4), h: 0.42 }, build: ['stones'] },
  stones: { ground: { kind: 4, a: g3(0.26, 0.26, 0.3), b: g3(0.42, 0.40, 0.42), wet: 0 }, grass: { n: 45, a: C.dust, b: mixc(C.sage, C.dust, 0.5), h: 0.34 }, build: ['stones'] },
  kiln: { ground: { kind: 4, a: g3(0.26, 0.21, 0.21), b: g3(0.44, 0.34, 0.31), wet: 0 }, build: ['kilns', 'rubble'], grass: { n: 10, a: C.dust, b: C.brass, h: 0.25 } },
  saltpan: { ground: { kind: 4, a: g3(0.78, 0.80, 0.86), b: g3(1.0, 1.0, 1.0), wet: 0.05 }, build: ['salt'] },
  brine: { ground: { kind: 4, a: g3(0.5, 0.54, 0.6), b: g3(0.76, 0.77, 0.78), wet: 0.6 }, build: ['salt', 'houses'] },
  orchard: { ground: { kind: 1, a: g3(0.24, 0.2, 0.32), b: g3(0.36, 0.3, 0.44), wet: 0.2 }, grass: { n: 85, a: mixc(C.lilac, C.plum, 0.4), b: C.frost, h: 0.36 }, build: ['glass'] },
  stacks: { ground: { kind: 2, a: g3(0.36, 0.25, 0.17), b: g3(0.5, 0.36, 0.23), wet: 0 }, build: ['shelves', 'lamps'] },
  hill: { ground: { kind: 1, a: g3(0.18, 0.23, 0.2), b: g3(0.28, 0.32, 0.24), wet: 0 }, grass: { n: 150, a: C.teal, b: mixc(C.sage, C.gold, 0.2), h: 0.5 }, build: ['stones', 'trees'] },
  belltower: { ground: { kind: 0, a: stone, b: stoneB, wet: 0 }, grass: { n: 60, a: C.teal, b: C.sage, h: 0.4 }, build: ['bells', 'stones'] },
  fields: { ground: { kind: 1, a: g3(0.24, 0.22, 0.18), b: g3(0.34, 0.31, 0.22), wet: 0 }, grass: { n: 150, a: mixc(C.sage, C.teal, 0.4), b: mixc(C.gold, C.sage, 0.4), h: 0.62, reed: 0.15 }, build: ['posts'] },
  woods: { ground: { kind: 1, a: g3(0.17, 0.2, 0.18), b: g3(0.25, 0.25, 0.2), wet: 0.15 }, grass: { n: 85, a: C.teal, b: C.sage, h: 0.36 }, build: ['trees'] },
  road: { ground: { kind: 1, a: g3(0.28, 0.25, 0.23), b: g3(0.38, 0.34, 0.29), wet: 0.25 }, grass: { n: 80, a: C.teal, b: C.sage, h: 0.4, back: 0.5 }, build: ['posts', 'trees'] },
  hamlet: { ground: { kind: 1, a: g3(0.28, 0.25, 0.23), b: g3(0.38, 0.34, 0.29), wet: 0.25 }, grass: { n: 45, a: C.teal, b: C.sage, h: 0.34, back: 0.5 }, build: ['houses', 'lamps'] },
  shore: { ground: { kind: 4, a: g3(0.36, 0.35, 0.37), b: g3(0.52, 0.49, 0.46), wet: 0.55 }, grass: { n: 28, a: C.sage, b: C.brass, h: 0.5, back: 1 }, build: ['boats', 'posts'] },
  sea: { ground: { kind: 3, a: g3(0.13, 0.2, 0.3), b: stoneB, wet: 1 }, build: ['posts'] },
  reef: { ground: { kind: 3, a: g3(0.17, 0.2, 0.34), b: stoneB, wet: 1 }, build: ['glass'] },
  inksea: { ground: { kind: 3, a: g3(0.09, 0.09, 0.16), b: stoneB, wet: 1 }, build: ['rubble'] },
  edge: { ground: { kind: 3, a: g3(0.36, 0.36, 0.55), b: stoneB, wet: 1 }, build: [] },
  tunnel: { ground: { kind: 0, a: g3(0.24, 0.27, 0.34), b: stone, wet: 0.7 }, build: ['columns'] },
};
// The river's own bank: lower reeds than the marsh, so you can see there is water to go by.
KITS.river = { ...KITS.marsh, grass: { n: 60, a: C.teal, b: C.sage, h: 0.55, reed: 0.3 } };
// Quire: census-papered houses on Ledger Canal, under a roof of glass (dress() puts the roof on).
KITS.glasscanal = { ground: { kind: 0, a: stone, b: stoneB, wet: 0.7 }, build: ['houses'] };
KITS.shallows = { ...KITS.sea, build: ['posts', 'houses'] };
KITS.island = KITS.shore;
/** Under the streets after the Flood: over the ankles in it. */
const DROWNED: Kit = { ...KITS.tunnel, ground: { ...KITS.tunnel.ground, wet: 1 } };

/** A mass of leaves: uneven all round, dark underneath, and the light on its top. */
function leaves(g: Fig, at: P3, size: number, k: number): void {
  const c = mixc(C.teal, C.sage, k);
  const lit = mul(mixc(c, C.gold, 0.12), 1.05);
  const deep = mul(c, 0.32);
  g.ball(at, [size, size * 0.62, size * 0.8], { c: (u, v) => mixc(lit, deep, Math.min(1, Math.max(0, v * 1.5 - 0.25 + 0.16 * Math.sin(u * 31 + k * 40)))), mat: MAT.leaf, seg: 6 }, undefined, (n) => {
    const q = 1 + 0.2 * Math.sin(n[0] * 6 + k * 30) * Math.sin(n[1] * 7 + k * 17) + 0.14 * Math.sin(n[2] * 9 + n[0] * 5 + k * 50);
    return [n[0] * q, n[1] * q, n[2] * q];
  });
}

/** A tree: `h` high, leaning `b` by the top of it. */
function plant(g: Fig, h: number, b: number, r: () => number): void {
  const c = mixc(mul(C.brass, 0.5), C.slate, 0.4);
  g.hang = 0;
  g.give = 0.05;
  g.tube([[0, -0.1, 0], [b * 0.2, h * 0.4, 0], [b, h, 0]], [0.2, 0.13, 0.04], { c, mat: MAT.wood, seg: 9 });
  for (let j = 0; j < 9; j++) {
    const v = 0.36 + r() * 0.55;
    const q = r() * 6.28;
    const L = (1.5 - v) * (0.9 + r());
    const p: P3 = [b * v, h * v, 0];
    const e: P3 = [p[0] + Math.cos(q) * L, p[1] + L * 0.55, Math.sin(q) * L * 0.7];
    g.tube([p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 - 0.06, e[2] / 2], e], [0.05, 0.03, 0.01], { c, mat: MAT.wood, seg: 5 });
    leaves(g, e, 0.44 + r() * 0.24, r());
  }
  // And the crown over them.
  for (let j = 0; j < 3; j++) leaves(g, [b + (j - 1) * 0.45, h - 0.1 + 0.28 * (j % 2), (r() - 0.5) * 0.5], 0.5 + r() * 0.2, r());
}

/** Nothing tall may stand in front of anyone: things go behind the line they fight on. */
const BACK = -3.1;
/** Where the reeds stop and the river starts. */
const BANK = -5.4;

/** The rooms that are not what the cell they are in is: what each is built of. */
const ROOM: Record<string, { terrain: string; landmark?: string }> = {
  tower: { terrain: 'tower' }, clock: { terrain: 'tower' }, evertower: { terrain: 'tower' }, court: { terrain: 'cathedral' },
  stacks: { terrain: 'stacks', landmark: 'stacks' }, registry: { terrain: 'stacks', landmark: 'stacks' }, lanternroom: { terrain: 'stacks', landmark: 'lanternroom' },
  tollhouse: { terrain: 'stilts', landmark: 'tollhouse' }, cellars: { terrain: 'cellar' },
};

export function buildPlace(o: PlaceIn): Place {
  if (o.hall) return hallPlace(o.hall);
  if (o.deep) return deepPlace(rng(7));
  if (o.indoor) {
    const inside = ROOM[o.room ?? ''] ?? (o.terrain === 'shallows' ? ROOM[o.landmark ?? ''] : undefined);
    if (inside) o = { ...o, landmark: undefined, ...inside };
  }
  const kit = o.indoor && !['cathedral', 'tower', 'stacks'].includes(o.terrain) ? (o.act >= 3 ? DROWNED : KITS.tunnel) : KITS[o.terrain] ?? KITS.street;
  const r = rng(Math.floor(o.seed * 99991) + o.terrain.length * 37 + 5);
  const mesh = new Mesh();
  const lamps: Place['lamps'] = [];
  const lights: PointLight[] = [];
  let moon: P3 | undefined;
  const at = (x: number, z: number, k = 1, face = 1, yaw = 0, gs = 0.062): Fig => new Fig(mesh, lights, [x, 0, z], k, face, yaw, gs);
  const base = AIR[o.light];
  const air: Air = { ...base, fogK: base.fogK * (1 + o.fog * 2.4 + o.rain * 0.4) };
  if (o.indoor) {
    air.sun = mul(base.sun, 0.35);
    air.amb = [0.075, 0.085, 0.13];
    air.fog = [0.035, 0.045, 0.08];
    air.fogK = 0.10;
  }
  if (o.region === 'inksea' && !o.indoor) {
    // The light that gets round the eclipse.
    air.sun = mixc(base.sun, [0.62, 0.26, 0.13], 0.75);
    air.amb = mixc(base.amb, [0.15, 0.075, 0.085], 0.7);
    air.fog = [0.13, 0.05, 0.05];
  }
  const dim = o.light === 'night' ? 1 : 0.8;
  const winOn = o.light === 'day' || o.gone ? 0 : 1;
  // The Lantern Room is a room of the Stacks with one lamp in it, and that is the one; the great things stand clear.
  const bare: Partial<Record<string, string[]>> = { lanternroom: ['lamps'], stacks: ['lamps'], everbell: ['bells'], motherpane: ['glass'], shoal: ['boats'], still: ['boats'], greatkiln: ['kilns', 'boats'], cinder: ['stones'], parish: ['stones'] };
  const named = (o.landmark && bare[o.landmark]) || [];
  const has = (k: Kit['build'][number]): boolean => kit.build.includes(k) && !named.includes(k);

  // Under Vell after the Flood: the tunnels are full to the roof, and the light comes down through the grates.
  const drowned = kit === DROWNED && o.terrain !== 'cellar' && !o.landmark?.match(/hall|tollhouse/);
  if (drowned) {
    air.amb = [0.075, 0.12, 0.17];
    air.fog = [0.03, 0.075, 0.11];
    air.fogK = 0.13;
    air.tint = [0.93, 1.01, 1.06];
    for (const x of [-4.6, 0.6, 5.6]) lamps.push({ p: [x, 3.1, BACK - 0.4], r: 4.2, c: [0.55, 1.15, 1.35], seed: x + 9 });
  }

  // The far country's sheet, at the horizon.
  const Z = -46;
  const m = metre(Z);
  const W = (VIEW_W / 2) * m * 1.02;
  const top = CAM.h + (CAM.hz - 27) * m;
  const bot = 0;
  if (!o.indoor) {
    // (Wider and taller than a fight ever shows: a picture on a page may look at any part of it.)
    const up = top + 330 * m;
    const over = up / top;
    const q = [[-W * 1.24, bot, -0.12, 1], [W * 1.24, bot, 1.12, 1], [W * 1.24, up, 1.12, 1 - over], [-W * 1.24, up, -0.12, 1 - over]].map(([x, y, u, v]) => mesh.vert([x, y, Z], [0, 0, 1], u, v, [1, 1, 1], 0, MAT.matte, 1, 1, 0));
    mesh.tri(q[0], q[1], q[2]);
    mesh.tri(q[0], q[2], q[3]);
  }

  // The moon, where its light comes from. (Over the Ink Sea it is behind a red eclipse: far.ts.)
  if (!o.indoor && o.light === 'night' && o.region !== 'inksea') {
    const mz = -44;
    const mm = metre(mz);
    const p: P3 = [(250 + r() * 130 - 480) * mm, CAM.h + (CAM.hz - 58) * mm, mz];
    moon = p;
    new Fig(mesh, lights, p, 1, 1, 0, 0.17).ball([0, 0, 0], 27 * mm, { c: (u, v) => mul(mixc(C.paper, C.lilac, Math.max(0, Math.min(0.75, 0.5 + 0.9 * Math.sin(u * 23 + 1) * Math.sin(v * 11 + u * 7)))), 1.15), mat: MAT.relief, glow: 1.25, seg: 18, rim: 0 });
  }

  const lamp = (x: number, z: number, h = 2.6): void => {
    const g = at(x, z);
    g.rod([[0, 0, 0], [0, h, 0]], 0.035, { c: mixc(C.slate, C.brass, 0.5), mat: MAT.metal });
    g.tube([[0, 0, 0], [0, 0.16, 0], [0, 0.3, 0]], [0.12, 0.1, 0.04], { c: C.slate, mat: MAT.metal, seg: 8 });
    g.rod([[0, h, 0], [0.18, h + 0.12, 0], [0.34, h + 0.02, 0]], 0.02, { c: mixc(C.slate, C.brass, 0.5), mat: MAT.metal });
    // The head hangs from the arm, and the wind has it.
    g.hang = h + 0.02;
    g.tube([[0.34, h + 0.02, 0], [0.34, h - 0.05, 0]], [0.02, 0.12], { c: C.brass, mat: MAT.metal, seg: 8 });
    if (winOn) {
      g.ball([0.34, h - 0.14, 0], [0.06, 0.09, 0.06], { c: mul(C.gold, 2.4), mat: MAT.wax, glow: 2.6, seg: 8, rim: 0 });
      lamps.push({ p: [x + 0.34, h - 0.16, z + 0.05], r: 3.4, c: [3.4, 2.0, 0.85], seed: r() * 9, hang: 0.18 });
    }
  };

  const tree = (g: Fig, h: number, b: number): void => plant(g, h, b, r);
  /** What the first hand put up, for the second to hang things on. */
  const homes: Home[] = [];
  const menhirs: Menhir[] = [];
  if (has('houses')) {
    // A row of fronts across the back of the street, no two the same height, lit where someone is home. Where the Flood
    // has been they stand in it to the upper windows, some further down than others, and nobody is.
    const sunk = o.terrain === 'shallows';
    const down = (q: number): number => (sunk ? -1.25 - 1.15 * Math.abs(Math.sin(q * 3.7 + o.seed)) : 0);
    let x = -12.5;
    const z0 = BACK - 3.6;
    while (x < 13) {
      const w = 1.8 + r() * 1.7;
      const h = 2.5 + r() * 2.0;
      const d = 1.6;
      const z = z0 - r() * 0.9;
      const dy = down(x);
      const g = new Fig(mesh, lights, [x + w / 2, dy, z - d / 2], 1, 1, sunk ? 0.05 * Math.sin(x * 5.1) : 0, 0.082);
      const wall = mul(mixc(mixc(stone, C.slate, r()), mixc(C.plum, C.brass, r()), 0.3), sunk ? 0.42 : 0.55);
      g.box([0, h / 2, 0], [w / 2, h / 2, d / 2], { c: wall, mat: MAT.stone, rim: 0 });
      // The roof: a pitched one with an overhang, or a stepped parapet.
      if (r() > 0.3) {
        const ry = h + w * 0.42;
        const roof = mixc(C.plum, C.slate, r() * 0.8);
        for (const s of [-1, 1]) g.strip([[s * (w / 2 + 0.16), h - 0.1, 0], [0, ry, 0]], d + 0.36, [0, 0, 1], { c: mul(roof, 0.95), mat: MAT.wood });
        const t = [[-w / 2, h, 0], [w / 2, h, w], [0, ry, w / 2]].map(([a, b, u]) => mesh.vert(g.out([a, b, d / 2]), [0, 0, 1], u, b - h, wall, 0, MAT.stone, 0.085, 1, 0));
        mesh.tri(t[0], t[1], t[2]);
        if (r() > 0.4) {
          // (Down to the slates, however steep they are.)
          const foot = ry - w * 0.24 * 0.88 - 0.12;
          g.box([w * 0.24, (ry + 0.38 + foot) / 2, -0.2], [0.13, (ry + 0.38 - foot) / 2, 0.13], { c: wall, mat: MAT.stone });
        }
      }
      // Beams, a door, windows.
      const f = d / 2 + 0.012;
      for (const bx of [-w / 2 + 0.06, w / 2 - 0.06]) g.box([bx, h / 2, f], [0.05, h / 2, 0.02], { c: mul(C.brass, 0.4), mat: MAT.wood });
      g.box([0, h * 0.52, f], [w / 2, 0.05, 0.02], { c: mul(C.brass, 0.4), mat: MAT.wood });
      const dx = (r() - 0.5) * w * 0.4;
      g.box([dx, 0.72, f], [0.3, 0.72, 0.03], { c: mul(C.brass, 0.3), mat: MAT.wood });
      for (let fl = 0; fl < Math.floor(h / 1.35); fl++)
        for (const wx of [-w * 0.27, w * 0.27]) {
          if (fl === 0 && Math.abs(wx - dx) < 0.55) continue;
          const on = winOn > 0 && r() > 0.58 && !sunk;
          const y = 0.95 + fl * 1.3;
          if (y > h - 0.4) continue;
          g.box([wx, y, f], [0.21, 0.29, 0.015], { c: on ? mul(mixc(C.gold, C.ember, r() * 0.5), 1.0) : [0.03, 0.04, 0.07], mat: on ? MAT.paper : MAT.glass, glow: on ? 0.75 : 0 });
          for (const s of [-1, 0, 1]) g.box([wx + s * 0.21, y, f + 0.02], [0.018, 0.31, 0.012], { c: mul(C.brass, 0.35), mat: MAT.wood });
          for (const s of [-1, 0, 1]) g.box([wx, y + s * 0.29, f + 0.02], [0.225, 0.018, 0.012], { c: mul(C.brass, 0.35), mat: MAT.wood });
          if (on && lamps.length < 3) lamps.push({ p: [x + w / 2 + wx, y, z + 0.7], r: 2.0, c: [1.5, 0.85, 0.36], seed: r() * 9 });
        }
      homes.push({ x: x + w / 2, w, h, z, dx });
      x += w + (r() > 0.75 ? 0.7 : 0.03);
    }
  }
  if (has('lamps')) {
    const xs = has('houses') ? [-2.2 + r() * 1.2, 6.6] : [-1.6 + r()];
    xs.forEach((x) => lamp(x, BACK - 0.3));
  }
  if (has('posts')) {
    for (let i = 0; i < 9; i++) {
      const x = -9 + i * 2.2 + (r() - 0.5) * 0.7;
      const z = BACK - r() * 1.4;
      const h = 0.6 + r() * 0.7;
      const g = at(x, z, 1, 1, 0, 0.07);
      g.tube([[0, -0.2, 0], [(r() - 0.5) * 0.12, h, 0]], [0.09, 0.075], { c: mul(C.brass, 0.6), mat: MAT.wood, seg: 8 });
      if (i < 8 && r() > 0.3) g.rod([[0, h * 0.86, 0], [0.7, h * 0.6, 0], [1.5, h * 0.6, 0], [2.2, h * 0.86, 0]], 0.015, { c: C.brass, mat: MAT.cloth });
    }
  }
  // (There is not a boat drawn up on every shore.)
  if (has('boats') && (o.terrain === 'quay' || o.seed % 5 < 3)) {
    const g = at(-5.8 + r() * 2, BACK - 0.4, 1, 1, 0.2, 0.07);
    g.tube([[-1.5, 0.52, 0], [-1.1, 0.3, 0], [0, 0.22, 0], [1.1, 0.3, 0], [1.6, 0.6, 0]], [0.03, [0.22, 0.34], [0.26, 0.44], [0.2, 0.32], 0.03], { c: mul(C.brass, 0.62), mat: MAT.wood, seg: 14 });
    g.rod([[0.2, 0.3, 0], [0.26, 2.3, 0]], 0.03, { c: C.brass, mat: MAT.wood });
  }
  if (has('stones')) {
    for (let i = 0; i < 11; i++) {
      const x = -9.5 + i * 1.95 + (r() - 0.5) * 1.1;
      const z = BACK - 0.4 - r() * 4.5;
      const h = 0.7 + r() * 1.7;
      const g = at(x, z, 1, 1, r() - 0.5, 0.075);
      const ln = (r() - 0.5) * 0.24;
      g.tube([[0, -0.1, 0], [ln * 0.4, h * 0.5, 0], [ln, h * 0.92, 0], [ln, h, 0]], [[0.34, 0.2], [0.3, 0.17], [0.22, 0.13], [0.08, 0.05]], { c: mixc(C.dust, C.bone, 0.2 + r() * 0.3), mat: MAT.stone, seg: 9 });
      menhirs.push({ g, h, ln });
    }
  }
  if (has('trees')) {
    for (let i = 0; i < 9; i++) {
      const x = -10 + i * 2.5 + (r() - 0.5) * 1.3;
      const z = BACK - 0.8 - r() * 4;
      const g = at(x, z, 1, 1, 0, 0.08);
      tree(g, 3.6 + r() * 2, (r() - 0.5) * 0.8);
    }
  }
  if (has('glass')) {
    for (let i = 0; i < 9; i++) {
      const x = -9.5 + i * 2.4 + (r() - 0.5) * 1.2;
      const z = BACK - 0.6 - r() * 3.6;
      // (Where the sea has come over the orchard they stand in it to the boughs, and lean.)
      const deep = o.terrain === 'reef' ? 0.75 + 0.5 * Math.abs(Math.sin(i * 2.3 + o.seed)) : 0;
      graftedTree(mesh, x, z, -deep, Math.floor(o.seed * 900) + i * 13, 2.7 + r() * 1.5, 15, o.light);
      if (i % 4 === 1) lamps.push({ p: [x, 1.6, z + 0.8], r: 2.4, c: [0.6, 0.7, 1.2], seed: r() * 9 });
    }
  }
  /** A lamp let down from the roof. (Under the sea they are only the glass.) */
  const hung = (x: number, z: number): void => {
    const g = at(x, z);
    g.hang = 6;
    g.give = 0.5;
    g.rod([[0, 6, 0], [0, 2.7, 0]], 0.01, { c: C.brass, mat: MAT.metal });
    g.ball([0, 2.6, 0], [0.08, 0.12, 0.08], drowned ? { c: [0.05, 0.07, 0.11], mat: MAT.glass, seg: 8 } : { c: mul(C.gold, 2), mat: MAT.wax, glow: 2.2, seg: 8, rim: 0 });
    if (!drowned) lamps.push({ p: [x, 2.5, z + 0.1], r: 3.2, c: [2.5, 1.5, 0.7], seed: r() * 9, hang: 1.75 });
  };
  if (has('columns')) {
    for (let i = 0; i < 7; i++) {
      const x = -9.3 + i * 3.1;
      for (const z of [BACK - 0.6, BACK - 5]) {
        const g = at(x, z, 1, 1, 0, 0.08);
        const c = mixc(stone, C.lilac, 0.25);
        g.tube([[0, 0, 0], [0, 0.25, 0], [0, 0.32, 0], [0, 4.4, 0], [0, 5.2, 0]], [0.5, 0.46, 0.33, 0.29, 0.6], { c, mat: MAT.stone, seg: 14 });
      }
      if (i % 2 === 1) hung(x - 1.5, BACK - 0.5);
    }
    const g = at(0, BACK - 7.5, 1, 1, 0, 0.1);
    g.box([0, 3, 0], [16, 3.4, 0.2], { c: mixc(stone, C.slate, 0.5), mat: MAT.stone });
  }
  if (has('shelves')) {
    if (o.landmark !== 'lanternroom') for (const x of [-3.2, 3.6]) hung(x, BACK - 0.5);
    for (let i = 0; i < 7; i++) {
      const x = -9.6 + i * 3.2;
      const g = at(x, BACK - 1.6 - (i % 2) * 1.2 - (o.landmark === 'lanternroom' ? 5 : 0), 1, 1, 0, 0.07);
      g.box([0, 2.3, -0.2], [1.4, 2.3, 0.1], { c: mul(C.brass, 0.35), mat: MAT.wood });
      for (let s = 0; s < 6; s++) {
        g.box([0, 0.2 + s * 0.78, 0], [1.4, 0.035, 0.26], { c: mul(C.brass, 0.6), mat: MAT.wood });
        let bx = -1.32;
        while (bx < 1.3) {
          const w = 0.05 + r() * 0.07;
          const h = 0.4 + r() * 0.24;
          if (r() > 0.12) g.box([bx + w / 2, 0.24 + s * 0.78 + h / 2, 0.02], [w / 2 - 0.004, h / 2, 0.17], { c: mixc([C.plum, C.brass, C.teal, C.rose, C.dust][Math.floor(r() * 5)], C.bone, r() * 0.25), mat: MAT.paper });
          bx += w;
        }
      }
    }
  }
  if (has('salt')) {
    for (let i = 0; i < 8; i++) {
      const g = at(-9 + i * 2.6 + r(), BACK - 0.5 - r() * 3.5, 1, 1, 0, 0.075);
      const h = 0.7 + r() * 1.1;
      g.tube([[0, h, 0], [0, h * 0.5, 0], [0, 0, 0]], [0.04, h * 0.5, h * 0.95], { c: C.paper, mat: MAT.earth, seg: 14, fold: 0.05, folds: 5 });
    }
  }
  if (has('kilns')) {
    for (let i = 0; i < 4; i++) {
      const x = -7.5 + i * 4.6 + r();
      const z = BACK - 3.2 - r() * 3;
      const g = at(x, z, 1, 1, 0, 0.08);
      const s = 0.95 + r() * 0.6;
      g.tube([[0, s * 1.9, 0], [0, s * 1.55, 0], [0, s * 0.9, 0], [0, 0, 0]], [0.2, s * 0.55, s * 0.95, s * 1.02], { c: mul(mixc(C.plum, C.brass, 0.45), 0.75), mat: MAT.stone, seg: 18 });
      // The mouth: an arch of brick with the fire deep in it, brightest at the bottom.
      g.tube([[-0.34, 0, s * 0.96], [-0.34, 0.5, s * 0.94], [-0.2, 0.74, s * 0.9], [0, 0.82, s * 0.88], [0.2, 0.74, s * 0.9], [0.34, 0.5, s * 0.94], [0.34, 0, s * 0.96]], [0.085], { c: mul(mixc(C.rose, C.brass, 0.6), 0.6), mat: MAT.stone, seg: 7 });
      for (let q = 0; q < 6; q++) g.box([0, 0.06 + q * 0.12, s * 0.93], [0.3 - Math.max(0, q - 3) * 0.075, 0.062, 0.03], { c: mixc(C.gold, mul(C.ember, 0.5), q / 5), mat: MAT.wax, glow: 1.0 * (1 - q / 5.5) ** 1.5, rim: 0 });
      lamps.push({ p: [x, 0.6, z + s + 0.4], r: 2.6, c: [1.9, 0.75, 0.28], seed: r() * 9 });
    }
  }
  if (has('bells')) {
    for (let i = 0; i < 3; i++) {
      const g = at(-7 + i * 6 + r(), BACK - 1 - r() * 1.5, 1, 1, 0, 0.075);
      for (const s of [-1, 1]) g.tube([[s * 0.75, 0, 0], [s * 0.6, 3, 0]], [0.1, 0.09], { c: mul(C.brass, 0.6), mat: MAT.wood, seg: 7 });
      g.tube([[-0.9, 3, 0], [0.9, 3, 0]], [0.09], { c: mul(C.brass, 0.6), mat: MAT.wood, seg: 7 });
      g.tube([[0, 2.9, 0], [0, 2.72, 0], [0, 2.3, 0], [0, 2.02, 0]], [0.06, 0.24, 0.31, 0.46], { c: C.brass, mat: MAT.metal, seg: 16 });
    }
  }
  if (has('rubble')) {
    for (let i = 0; i < 16; i++) at(-10 + r() * 20, BACK - r() * 3, 1, 1, r() * 3).ball([0, 0.05, 0], [0.2 + r() * 0.3, 0.12 + r() * 0.2, 0.2 + r() * 0.2], { c: mixc(C.dust, C.brass, r() * 0.5), mat: MAT.stone, seg: 6 });
  }

  if (o.landmark) landmark(o, mesh, lights, lamps, rng(Math.floor(o.seed * 3331) + 9));
  dress({ o, kit, mesh, lights, homes, menhirs, r: rng(Math.floor(o.seed * 77773) + o.terrain.length * 101 + 17) });

  if (kit.ground.kind === GROUND.water && !o.indoor) {
    // At sea the company fights from a deck: planks, a rail behind, a mooring post at the corner.
    const wood = mul(C.brass, 0.62);
    for (let i = 0; i < 9; i++) at(4.35, -1.72 + i * 0.36, 1, 1, 0, 0.062).box([(r() - 0.5) * 0.14, -0.045, 0], [3.35, 0.05, 0.172], { c: mul(wood, 0.8 + r() * 0.4), mat: MAT.wood, rim: 0 });
    for (const x of [1.15, 3.3, 5.4, 7.4]) at(x, -1.75, 1, 1, 0, 0.062).tube([[0, -0.4, 0], [0, 0.85, 0]], [0.055, 0.05], { c: wood, mat: MAT.wood, seg: 7 });
    at(0, -1.75, 1, 1, 0, 0.062).rod([[1.15, 0.8, 0], [3.3, 0.72, 0], [5.4, 0.74, 0], [7.4, 0.8, 0]], 0.02, { c: C.brass, mat: MAT.cloth });
    at(1.1, 1.0, 1, 1, 0, 0.062).tube([[0, -0.5, 0], [0, 0.34, 0], [0, 0.4, 0]], [0.09, 0.085, 0.05], { c: wood, mat: MAT.wood, seg: 8 });
  }

  // What grows. Thick behind the fighters, thin among them, and a few stalks close to whoever is watching.
  const gr = kit.grass;
  const n = gr ? Math.min(17000, Math.round(gr.n * 150)) : 0;
  const blades = new Float32Array(gr ? (n + 260) * 8 : 0);
  let nb = 0;
  if (gr) {
    const put = (x: number, z: number, hk: number): void => {
      const c = mul(mixc(gr.a, gr.b, r()), (0.55 + r() * 0.75) * dim);
      const reed = r() < (gr.reed ?? 0) ? 1 : 0;
      blades[nb] = x;
      blades[nb + 1] = z;
      blades[nb + 2] = gr.h * hk * (0.55 + r() * 0.8) * (1 + reed * 0.35);
      blades[nb + 3] = r();
      const q = reed && r() > 0.5 ? mixc(c, C.brass, 0.5) : c;
      blades[nb + 4] = q[0];
      blades[nb + 5] = q[1];
      blades[nb + 6] = q[2];
      blades[nb + 7] = reed;
      nb += 8;
    };
    for (let i = 0; i < n; i++) {
      const v = r();
      const z = 1.1 - v ** 1.35 * 15;
      const span = metre(z) * VIEW_W * 0.54;
      const x = (r() * 2 - 1) * span;
      // Past the bank of the river there is the river.
      if (o.terrain === 'river' && z < BANK + 0.35 * Math.sin(x * 0.8)) continue;
      // The trodden ground they fight on.
      const lane = z > -2.4 ? Math.min(1, Math.max(0.12, Math.abs(z + 0.4) / 2.1)) : 1;
      if (gr.back && z > -2.6 && r() < gr.back) continue;
      if (r() > lane) continue;
      put(x, z, z > -2.4 ? 0.35 + 0.65 * lane : 1);
    }
    if (!gr.back && gr.n > 40) for (let i = 0; i < 260; i++) put((r() * 2 - 1) * 5.6, 1.9 + r() * 1.3, 0.75);
  }
  lamps.push(...lights.map((l) => ({ ...l, seed: 1 })));
  return { mesh, grass: blades.slice(0, nb), ground: { ...kit.ground, wet: o.landmark === 'stacks' || o.gone ? 1 : Math.min(1, kit.ground.wet + o.rain * 0.45) }, air, lamps, moon, live: drowned ? underSea : undefined };
}

/** The sea in the tunnels: shafts of what light there is, leaning with the swell, and breath going up. */
function underSea(g: LitGL, _lights: PointLight[], t: number): void {
  for (const [i, x] of [-4.6, 0.6, 5.6].entries()) {
    const p = toPage([x, 0, BACK - 0.6]);
    const lean = 0.16 + 0.03 * Math.sin(t * 0.5 + i);
    for (let k = -1; k < 2; k++) g.streak(p[0] + 26 * k + 30, 130, 260, 26, Math.PI / 2 - lean, mul(C.teal, 0.05 + 0.02 * Math.sin(t * 0.8 + i * 2 + k)));
  }
  for (let i = 0; i < 26; i++) {
    const a = (i * 0.618) % 1;
    const e = (t * (0.07 + 0.05 * a) + i * 0.37) % 1;
    g.letter(40 + ((i * 97) % 880) + 8 * Math.sin(t * 1.3 + i), 300 - e * 270, 5 + 4 * a, 'o', mul(C.frost, 0.6 * Math.sin(Math.PI * e)));
  }
}

// ---------------------------------------------------------------- what a place is for

interface Home {
  /** Its middle, its size, the plane of its front, and where along the front its door is. */
  x: number;
  w: number;
  h: number;
  z: number;
  dx: number;
}
interface Menhir {
  g: Fig;
  h: number;
  ln: number;
}
interface Dress {
  o: PlaceIn;
  kit: Kit;
  mesh: Mesh;
  lights: PointLight[];
  homes: Home[];
  menhirs: Menhir[];
  r: () => number;
}

/**
 * The second hand on a place: a little that says what it is for. All of it stands behind BACK, dim and low where
 * the fighters' heads are, and it draws its luck from its own well, so nothing the first hand put up moves.
 */
function dress(d: Dress): void {
  const { o, mesh, lights, homes, menhirs, r } = d;
  // Away from the houses, each place is laid out its own way round and a step to one side, so that one field is not
  // the field before it.
  const free = !homes.length && !o.indoor && o.terrain !== 'stones';
  const f = free && r() < 0.5 ? -1 : 1;
  const step = free ? (r() - 0.5) * 2.2 : 0;
  const at = (x: number, z: number, yaw = 0, y = 0, gs = 0.075): Fig => new Fig(mesh, lights, [x * f + step, y, z], 1, f, yaw, gs);
  const tree = (g: Fig, h: number, b: number): void => plant(g, h, b, r);
  const some = (k: number): boolean => r() < k;
  const wood = mul(C.brass, 0.46);
  const pale = mul(mixc(C.brass, C.dust, 0.6), 0.62);
  const iron = mul(C.slate, 0.55);
  const wall = mul(mixc(stone, C.slate, 0.4), 0.8);
  const pick = <T,>(l: T[]): T => l[Math.min(l.length - 1, Math.floor(r() * l.length))];
  const flood = o.act >= 3;

  // ------------------------------ things that turn up in more than one country
  const barrel = (x: number, z: number, h = 0.72, c: RGB = wood): void => {
    const g = at(x, z);
    g.tube([[0, 0, 0], [0, h * 0.5, 0], [0, h, 0], [0, h, 0]], [h * 0.3, h * 0.37, h * 0.3, h * 0.27], { c: (_u, v) => (Math.abs(v - 0.2) < 0.08 || Math.abs(v - 0.8) < 0.08 ? iron : c), mat: MAT.wood, seg: 11 });
    for (const y of [0.24, 0.76]) g.tube([[0, h * y - 0.02, 0], [0, h * y + 0.02, 0]], [h * 0.36], { c: iron, mat: MAT.metal, seg: 11 }, false);
  };
  const crate = (x: number, z: number, s: number, y = 0, yaw = r() - 0.5): void => {
    const g = at(x, z, yaw, y);
    g.box([0, s / 2, 0], [s / 2, s / 2, s / 2], { c: mul(wood, 0.9), mat: MAT.wood });
    for (const k of [-1, 1]) g.box([0, s / 2 + k * s * 0.42, s / 2], [s / 2 + 0.015, s * 0.06, 0.02], { c: mul(wood, 1.3), mat: MAT.wood });
  };
  /** A run of posts and rails. */
  const fence = (x0: number, x1: number, z: number, z1 = z, h = 0.85, c: RGB = wood): void => {
    const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 1.5));
    const top: P3[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const lean = (r() - 0.5) * 0.14;
      const y = h * (0.9 + r() * 0.25);
      const x = x0 + (x1 - x0) * k;
      const zz = z + (z1 - z) * k;
      at(x, zz).tube([[0, -0.1, 0], [lean, y, 0]], [0.05, 0.042], { c, mat: MAT.wood, seg: 6 });
      top.push([x + lean * 0.8, y * 0.86, zz]);
    }
    const g = at(0, 0);
    for (let i = 0; i < n; i++) {
      if (r() < 0.14) continue;
      g.rod([top[i], top[i + 1]], 0.024, { c, mat: MAT.wood, seg: 5 });
      if (r() > 0.2) g.rod([[top[i][0], top[i][1] * 0.52, top[i][2]], [top[i + 1][0], top[i + 1][1] * (r() < 0.12 ? 0.05 : 0.5), top[i + 1][2]]], 0.022, { c, mat: MAT.wood, seg: 5 });
    }
  };
  /** A wall without mortar, down in places. */
  const drystone = (x0: number, x1: number, z0: number, z1: number, h: number, c: RGB = wall): void => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(L / 0.8));
    const X: P3 = [(x1 - x0) / L, 0, (z1 - z0) / L];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const hh = h * (r() < 0.12 ? 0.45 : 0.82 + r() * 0.3);
      const g = at(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k);
      const t = mul(c, 0.75 + r() * 0.4);
      g.box([0, hh * 0.45, 0], [L / n / 2 + 0.02, hh * 0.45, 0.17], { c: t, mat: MAT.stone }, X);
      for (let j = 0; j < 2; j++) g.ball([X[0] * (j - 0.5) * 0.4, hh * 0.92, X[2] * (j - 0.5) * 0.4], [0.24, 0.1, 0.15], { c: t, mat: MAT.stone, seg: 5 });
    }
  };
  /** Washing, nets, bunting: cloths on a sagging line. */
  const line = (a: P3, b: P3, n: number, sag: number, cloth: (i: number) => { w: number; h: number; c: RGB } | null): void => {
    const g = at(0, 0);
    const p = (k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
    g.rod([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(p), 0.01, { c: pale, mat: MAT.cloth, seg: 4 });
    for (let i = 0; i < n; i++) {
      const c = cloth(i);
      if (!c) continue;
      const q = p((i + 0.7) / (n + 0.4));
      const f = (r() - 0.5) * 0.12;
      g.hang = q[1];
      g.give = 1.6;
      g.strip([q, [q[0] + f * 0.4, q[1] - c.h * 0.5, q[2] + 0.04], [q[0] + f, q[1] - c.h, q[2] + 0.02]], [c.w, c.w * 0.96, c.w * 1.02], [1, -(b[1] - a[1]) * 0.1, 0.15], { c: c.c, mat: MAT.cloth });
    }
  };
  /** A hull with a mast, at anchor a long way off or drawn up near. */
  const hull = (x: number, z: number, L: number, y: number, yaw: number, mast: number, c: RGB): void => {
    const g = at(x, z, yaw, y, 0.075 + Math.max(0, -z - 8) * 0.006);
    g.tube([[-L, L * 0.34, 0], [-L * 0.72, L * 0.16, 0], [0, L * 0.09, 0], [L * 0.72, L * 0.16, 0], [L * 1.06, L * 0.42, 0]], [0.02, [L * 0.16, L * 0.2], [L * 0.18, L * 0.27], [L * 0.15, L * 0.19], 0.02], { c, mat: MAT.wood, seg: 11 });
    if (mast > 0) {
      g.rod([[0, 0, 0], [0.05, mast, 0]], 0.022 * L, { c, mat: MAT.wood });
      g.rod([[-L * 0.5, mast * 0.62, 0], [L * 0.45, mast * 0.86, 0]], 0.013 * L, { c, mat: MAT.wood });
      g.tube([[-L * 0.46, mast * 0.64, 0.02], [0, mast * 0.73, 0.03], [L * 0.42, mast * 0.86, 0.02]], [0.045 * L, 0.06 * L, 0.04 * L], { c: mul(C.bone, 0.32), mat: MAT.cloth, seg: 6 });
    }
  };
  /** A roof with the water up to its eaves, and what is left of the house under it. */
  const drownedRoof = (x: number, z: number, w: number, yaw: number, chimney: boolean, lift = 0.2): void => {
    const g = at(x, z, yaw, lift, 0.09);
    const c = mul(mixc(C.plum, C.slate, 0.3 + r() * 0.6), 0.62);
    const H = w * 0.44;
    const D = w * 0.62;
    for (const s of [-1, 1]) g.strip([[0, H, s * 0.02], [0, H * 0.46, s * D * 0.6], [0, -0.35, s * D * 1.12]], w * 1.12, [1, 0, 0], { c, mat: MAT.wood });
    g.rod([[-w * 0.57, H, 0], [w * 0.57, H * (0.94 + r() * 0.08), 0]], 0.05, { c: mul(c, 1.3), mat: MAT.wood });
    for (const s of [-1, 1]) g.strip([[s * w * 0.5, H, 0], [s * w * 0.5, H * 0.5, 0], [s * w * 0.5, -0.4, 0]], [0.02, D * 1.1, D * 2.1], [0, 0, 1], { c: wall, mat: MAT.stone });
    if (chimney) g.box([w * 0.28, H + 0.12, -0.1], [0.16, 0.36, 0.15], { c: mul(wall, 1.1), mat: MAT.stone });
    // Slates off, laths showing.
    for (let i = 0; i < 4; i++) g.box([(r() - 0.5) * w * 0.8, H * (0.35 + 0.3 * r()), D * (0.4 + 0.2 * r())], [0.12 + r() * 0.12, 0.05, 0.03], { c: [0.02, 0.025, 0.04], mat: MAT.glass }, [1, 0, 0], [0, 0.7, -0.7]);
  };
  /** A pole in the water that says the channel goes this side of it. */
  const withy = (x: number, z: number, h: number, mark: number): void => {
    const g = at(x, z, 0, 0, 0.075 + Math.max(0, -z - 8) * 0.004);
    const l = (r() - 0.5) * 0.3;
    g.rod([[0, -0.3, 0], [l, h, 0]], 0.035, { c: wood, mat: MAT.wood });
    if (mark === 1) g.tube([[l, h + 0.02, 0], [l, h - 0.3, 0]], [0.03, 0.2], { c: mul(C.rose, 0.4), mat: MAT.wood, seg: 7 });
    if (mark === 2) for (const s of [-1, 1]) g.rod([[l - s * 0.2, h - 0.3, 0], [l + s * 0.2, h + 0.06, 0]], 0.03, { c: mul(C.bone, 0.45), mat: MAT.wood });
  };
  const sandbar = (x: number, z: number, L: number, reeds: number, c: RGB): void => {
    const g = at(x, z, 0, 0, 0.1);
    g.ball([0, -0.05, 0], [L, 0.2, L * 0.22], { c, mat: MAT.earth, seg: 9 }, (n) => n[1] > -0.1);
    for (let i = 0; i < reeds; i++) {
      const q = (r() - 0.5) * 1.6 * L;
      const h = (0.5 + r() * 0.7) * (1 - Math.abs(q) / L * 0.5);
      const f = (r() - 0.4) * 0.3;
      g.strip([[q, 0.05, 0], [q + f * 0.35, h * 0.6, 0], [q + f, h, 0]], [0.045, 0.035, 0.008], [1, 0, 0], { c: mul(mixc(C.sage, C.brass, r()), 0.5), mat: MAT.leaf });
    }
  };
  const pile = (x: number, z: number, n: number, L: number, c: RGB): void => {
    const g = at(x, z, 0.3);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 4);
      g.rod([[-L / 2 + (r() - 0.5) * 0.1, 0.07 + row * 0.12, -0.2 + (i % 4) * 0.13 + (row % 2) * 0.06], [L / 2 + (r() - 0.5) * 0.1, 0.07 + row * 0.12, -0.2 + (i % 4) * 0.13 + (row % 2) * 0.06]], 0.065, { c: mul(c, 0.75 + r() * 0.5), mat: MAT.wood });
    }
  };

  /** A front that is lived in: a step, shutters, a drainpipe, and here and there a sign out over the door. */
  const lived = (shutters: RGB, signs: number, papered = false): void => {
    let hung = 0;
    for (const m of homes) {
      if (Math.abs(m.x) > 11) continue;
      const g = at(m.x, m.z, 0, 0, 0.078);
      const wide = 0.42 + r() * 0.1;
      g.box([m.dx, 0.06, 0.24], [wide, 0.06, 0.24], { c: mul(stoneB, 0.5), mat: MAT.stone });
      if (r() > 0.5) g.box([m.dx, 0.16, 0.13], [wide * 0.8, 0.05, 0.13], { c: mul(stoneB, 0.6), mat: MAT.stone });
      // A lintel over the door, and a latch to it.
      g.box([m.dx, 1.5, 0.05], [0.37, 0.05, 0.05], { c: mul(C.brass, 0.42), mat: MAT.wood });
      g.ball([m.dx + 0.2, 0.74, 0.06], 0.026, { c: mul(C.brass, 0.9), mat: MAT.metal, seg: 4 });
      if (r() > 0.35) {
        const px = (r() > 0.5 ? 1 : -1) * (m.w / 2 - 0.16);
        g.rod([[px, m.h - 0.05, 0.07], [px, 0.24, 0.07], [px + 0.02, 0.12, 0.16]], 0.035, { c: iron, mat: MAT.metal, seg: 6 });
        for (const y of [0.35, 0.72]) g.box([px, m.h * y, 0.06], [0.055, 0.03, 0.04], { c: iron, mat: MAT.metal });
      }
      if (r() > 0.35) for (let fl = 0; fl < Math.floor(m.h / 1.35); fl++) for (const wx of [-m.w * 0.27, m.w * 0.27]) {
        const y = 0.95 + fl * 1.3;
        if ((fl === 0 && Math.abs(wx - m.dx) < 0.62) || y > m.h - 0.4 || r() < 0.25) continue;
        for (const s of [-1, 1]) {
          const q = 0.25 + r() * 0.5;
          g.box([wx + s * (0.23 + 0.1 * Math.cos(q)), y, 0.045 + 0.1 * Math.sin(q)], [0.1, 0.29, 0.012], { c: mul(shutters, 0.7 + r() * 0.4), mat: MAT.wood }, [Math.cos(q), 0, s * Math.sin(q)]);
        }
      }
      if (papered) for (let i = 0; i < 9; i++) {
        // The census, pasted up a page at a time.
        const x = (r() - 0.5) * (m.w - 0.3);
        const y = 0.5 + r() * (m.h - 0.8);
        const t = (r() - 0.5) * 0.12;
        g.box([x, y, 0.036], [0.13, 0.18, 0.004], { c: mul(mixc(C.bone, C.paper, r()), 0.42), mat: MAT.paper, g: 0.75 }, [1, t, 0]);
      }
      if (hung < signs && Math.abs(m.x) > 1.2 && r() > 0.4) {
        hung++;
        const y = Math.min(2.15, m.h * 0.52 + 0.45);
        const x = m.dx + (r() > 0.5 ? 0.55 : -0.55);
        g.rod([[x, y, 0], [x, y + 0.03, 0.55]], 0.022, { c: iron, mat: MAT.metal });
        g.rod([[x, y - 0.3, 0.02], [x, y, 0.36]], 0.014, { c: iron, mat: MAT.metal });
        const c = pick([C.teal, C.plum, C.rose, C.brass]);
        const X: P3 = [0.55, 0, 0.83];
        g.hang = y - 0.08;
        g.give = 0.8;
        g.box([x + 0.06, y - 0.3, 0.42], [0.25, 0.2, 0.02], { c: mul(c, 0.55), mat: MAT.wood }, X);
        g.ball([x + 0.075, y - 0.3, 0.445], [0.09, 0.11, 0.02], { c: mul(C.gold, 0.7), mat: MAT.metal, seg: 6 });
        g.hang = NaN;
        g.give = 1;
      }
    }
  };
  /** A line of washing across from one house to the next, where there is a gap to dry in. */
  const washing = (): void => {
    const m = homes.filter((q) => q.x > -7.5 && q.x < 7).sort((a, b) => Math.abs(Math.abs(a.x) - 5) - Math.abs(Math.abs(b.x) - 5))[0];
    if (!m) return;
    const z = m.z + 0.5;
    const y = Math.min(2.75, m.h - 0.15);
    line([m.x - m.w * 0.5, y, z], [m.x + m.w * 0.55 + 1.2, y + 0.1, z], 6, 0.12, (i) => (r() < 0.12 ? null : { w: 0.2 + r() * 0.22, h: 0.34 + r() * 0.4, c: mul([C.bone, C.lilac, C.teal, C.dust, C.rose][i % 5], 0.42) }));
  };

  if (o.indoor && !['cathedral', 'tower', 'stacks'].includes(o.terrain)) {
    if (o.landmark === 'hall') {
      // The Lamplighters' Hall: a hook for every lamp on the round, and the poles racked under them.
      const g = at(0, -7.2, 0, 0, 0.08);
      for (const y of [2.75, 1.95]) {
        g.box([0, y + 0.22, 0], [8.4, 0.05, 0.05], { c: wood, mat: MAT.wood });
        for (let i = 0; i < 22; i++) {
          if (r() < 0.25) continue;
          const x = -8.1 + i * 0.77;
          g.rod([[x, y + 0.2, 0.06], [x, y + 0.08, 0.08]], 0.01, { c: iron, mat: MAT.metal, seg: 4 });
          g.tube([[x, y + 0.08, 0.08], [x, y + 0.02, 0.08], [x, y - 0.18, 0.08], [x, y - 0.2, 0.08]], [0.02, 0.085, 0.075, 0.08], { c: (_u, v) => (v > 0.3 && v < 0.85 ? [0.14, 0.18, 0.26] : mul(C.brass, 1.0)), mat: MAT.metal, seg: 7 });
        }
      }
      for (let i = 0; i < 9; i++) at(-7.6 + i * 1.95 + r() * 0.5, -6.9).rod([[0, 0, 0.2], [0.1 + r() * 0.16, 2.5, -0.1]], 0.02, { c: wood, mat: MAT.wood });
      for (const x of [-6.6, 0.4, 7.0]) {
        const b = at(x, -4.6);
        b.box([0, 0.45, 0], [1.1, 0.035, 0.18], { c: wood, mat: MAT.wood });
        for (const s of [-0.9, 0.9]) b.box([s, 0.22, 0], [0.04, 0.22, 0.15], { c: wood, mat: MAT.wood });
      }
      return;
    }
    if (o.landmark === 'tollhouse') {
      // The Tollhouse, papered with fares: nobody has ever been let off one.
      const g = at(0, -7.3, 0, 0, 0.08);
      g.box([0, 1.9, -0.06], [8.8, 1.9, 0.04], { c: mul(wood, 0.62), mat: MAT.wood });
      for (let i = 0; i < 110; i++) {
        const t = (r() - 0.5) * 0.2;
        g.box([-8 + r() * 16, 0.6 + r() * 2.9, 0.01 + r() * 0.03], [0.11 + r() * 0.06, 0.13 + r() * 0.07, 0.004], { c: mul(mixc(C.bone, C.brass, r() * 0.5), 0.36), mat: MAT.paper, g: 0.7 }, [1, t, 0]);
      }
      const c = at(0.4, -5.2);
      c.box([0, 0.5, 0], [1.9, 0.5, 0.26], { c: mul(wood, 0.8), mat: MAT.wood });
      c.box([0, 1.03, 0], [2.02, 0.04, 0.34], { c: wood, mat: MAT.wood });
      for (let i = 0; i < 9; i++) c.rod([[-1.8 + i * 0.45, 1.05, 0.05], [-1.8 + i * 0.45, 1.95, 0.05]], 0.016, { c: iron, mat: MAT.metal, seg: 4 });
      c.rod([[-1.9, 1.95, 0.05], [1.9, 1.95, 0.05]], 0.03, { c: iron, mat: MAT.metal });
      return;
    }
    if (o.terrain === 'cellar') {
      // Under the Brine-Houses: the elders, each in a tank of green water with a brass lid, and a stool by it for feast days.
      for (let i = 0; i < 6; i++) {
        const x = -7.6 + i * 3.05 + (r() - 0.5) * 0.4;
        const z = -5.4 - (i % 2) * 0.9;
        const g = at(x, z, 0, 0, 0.08);
        g.tube([[0, 0, 0], [0, 0.24, 0], [0, 0.3, 0]], [0.78, 0.76, 0.66], { c: mul(C.brass, 0.6), mat: MAT.metal, seg: 16 });
        g.tube([[0, 0.3, 0], [0, 2.35, 0]], [0.64], { c: (_u, v) => mul(mixc(C.teal, C.sage, v), 0.42), mat: MAT.glass, seg: 18, glow: 0.2 }, false);
        g.tube([[0, 2.72, 0], [0, 2.6, 0], [0, 2.45, 0], [0, 2.32, 0]], [0.1, 0.42, 0.7, 0.72], { c: mul(C.brass, 0.7), mat: MAT.metal, seg: 16 });
        for (const y of [0.95, 1.65]) g.tube([[0, y, 0], [0, y + 0.05, 0]], [0.665], { c: mul(C.brass, 0.6), mat: MAT.metal, seg: 16 }, false);
        // Whoever it is, seen through it: standing, with the head a little down.
        const n = (r() - 0.5) * 0.12;
        const c = mul(mixc(C.bone, C.teal, 0.45), 0.42);
        g.tube([[0, 0.42, 0.655], [0, 1.0, 0.66], [n * 0.5, 1.55, 0.66], [n * 0.6, 1.66, 0.655]], [[0.26, 0.012], [0.22, 0.014], [0.2, 0.014], [0.07, 0.012]], { c, mat: MAT.skin, seg: 8, glow: 0.12 });
        g.ball([n, 1.84, 0.66], [0.125, 0.155, 0.02], { c: mul(c, 1.25), mat: MAT.skin, seg: 7, glow: 0.14 });
        if (i % 2) lights.push({ p: [x, 1.4, z + 1.1], r: 2.3, c: [0.35, 0.95, 0.8] });
        else barrel(x + 1.35, z + 0.5, 0.5, pale);
      }
      return;
    }
    // Under the streets: brick ribs, the oil lines and the wheels that shut them, and what comes through the roof.
    for (let i = 0; i < 6; i++) {
      const x = -7.75 + i * 3.1;
      at(x, -8.1, 0, 0, 0.085).tube([-1.55, -1.32, -0.75, 0, 0.75, 1.32, 1.55].map((q, j) => [q, 2.7 + [0, 0.62, 1.2, 1.42, 1.2, 0.62, 0][j], 0] as P3), [0.2], { c: mul(wall, 0.9), mat: MAT.stone, seg: 7 });
    }
    const oil = o.region === 'vell';
    if (oil) for (const [y, z, w] of [[2.62, -7.6, 0.12], [2.25, -7.6, 0.08], [0.5, -4.25, 0.075]]) {
      const g = at(0, z, 0, 0, 0.085);
      g.tube([[-13, y, 0], [-4, y - 0.02, 0], [4, y - 0.05, 0], [13, y - 0.06, 0]], [w], { c: mul(mixc(C.brass, C.teal, 0.25), 0.6), mat: MAT.metal, seg: 8 });
      for (let i = 0; i < 6; i++) g.tube([[-11 + i * 4.3, y - 0.04, 0], [-10.88 + i * 4.3, y - 0.04, 0]], [w * 1.45], { c: mul(C.brass, 0.55), mat: MAT.metal, seg: 8 });
    }
    if (oil) for (const x of [-6.2, 0.4, 5.9]) {
      const g = at(x, -4.1);
      g.tube([[0, 0, -0.1], [0, 0.5, -0.1], [0, 0.95, -0.1]], [0.07, 0.06, 0.06], { c: mul(C.brass, 0.6), mat: MAT.metal, seg: 7 });
      const p: P3[] = [];
      for (let i = 0; i <= 14; i++) p.push([Math.cos((i / 14) * 6.283) * 0.27, 1.0 + Math.sin((i / 14) * 6.283) * 0.27, 0.04]);
      g.tube(p, [0.028], { c: mul(C.rose, 0.45), mat: MAT.metal, seg: 5 }, false);
      for (let i = 0; i < 3; i++) g.rod([[Math.cos(i * 1.05) * 0.26, 1 + Math.sin(i * 1.05) * 0.26, 0.04], [-Math.cos(i * 1.05) * 0.26, 1 - Math.sin(i * 1.05) * 0.26, 0.04]], 0.016, { c: mul(C.rose, 0.4), mat: MAT.metal });
      // Whose line it is, on a tag.
      g.box([0.16, 0.42, 0.03], [0.1, 0.06, 0.008], { c: mul(C.brass, 0.8), mat: MAT.script, g: 0.6 });
    }
    for (let i = 0; i < 16; i++) {
      const L = 0.25 + r() * 0.6;
      at(-9 + r() * 18, -4 - r() * 5.5).tube([[0, 4.9, 0], [0, 4.7 - L * 0.4, 0], [0.02, 4.5 - L, 0]], [0.09, 0.05, 0.008], { c: mul(stoneB, 0.55), mat: MAT.stone, seg: 5 });
    }
    return;
  }

  switch (o.terrain) {
    case 'street':
      lived(mixc(C.teal, C.slate, 0.4), 2);
      washing();
      barrel(-7.6, BACK - 1.6, 0.8);
      break;
    case 'hamlet': {
      lived(mixc(C.sage, C.slate, 0.4), 1);
      washing();
      pile(6.9, BACK - 1.2, 11, 1.3, wood);
      fence(-8.6, -4.6, BACK - 1.1, BACK - 1.6, 0.8);
      // The well: everyone's.
      const g = at(0.2, BACK - 1.7);
      g.tube([[0, 0, 0], [0, 0.62, 0], [0, 0.7, 0], [0, 0.7, 0], [0, 0.35, 0]], [0.62, 0.58, 0.63, 0.5, 0.48], { c: mul(wall, 1.0), mat: MAT.stone, seg: 14 });
      for (const s of [-1, 1]) g.box([s * 0.55, 1.05, 0], [0.045, 0.75, 0.05], { c: wood, mat: MAT.wood });
      g.rod([[-0.66, 1.36, 0], [0.76, 1.36, 0], [0.76, 1.18, 0]], 0.04, { c: wood, mat: MAT.wood });
      for (const s of [-1, 1]) g.strip([[0, 2.12, 0], [0, 1.72, s * 0.5]], 1.5, [1, 0, 0], { c: mul(C.plum, 0.45), mat: MAT.wood });
      g.rod([[0.1, 1.34, 0], [0.1, 0.86, 0.02]], 0.01, { c: pale, mat: MAT.cloth });
      g.tube([[0.1, 0.92, 0.02], [0.1, 0.72, 0.02]], [0.11, 0.085], { c: wood, mat: MAT.wood, seg: 8 });
      break;
    }
    case 'quay': {
      lived(mixc(C.teal, C.slate, 0.4), 2);
      for (const [x, z, s, y] of [[-7.3, -4.4, 0.62, 0], [-6.6, -4.7, 0.5, 0], [-7.1, -4.5, 0.44, 0.62], [6.9, -4.3, 0.56, 0]]) crate(x, z, s, y);
      barrel(6.2, -4.5);
      barrel(7.55, -4.7, 0.8);
      // The hoist, with somebody's crate still on the hook.
      const g = at(2.0, -5.3, Math.PI);
      g.tube([[0, 0, 0], [0, 3.1, 0]], [0.11, 0.09], { c: wood, mat: MAT.wood, seg: 8 });
      g.rod([[-0.7, 3.35, 0], [0, 2.95, 0], [1.75, 3.7, 0]], 0.065, { c: wood, mat: MAT.wood });
      g.rod([[0, 1.7, 0], [1.05, 3.36, 0]], 0.045, { c: wood, mat: MAT.wood });
      g.rod([[1.7, 3.66, 0.02], [1.7, 2.32, 0.02]], 0.02, { c: pale, mat: MAT.cloth });
      for (const e of [-0.24, 0.24]) g.rod([[1.7, 2.36, 0.02], [1.7 + e, 2.04, 0.02]], 0.014, { c: pale, mat: MAT.cloth });
      crate(2.0 - 1.7, -5.32, 0.52, 1.52, 0.25);
      // The kerb, and rope left coiled on it.
      for (let i = 0; i < 10; i++) at(-9 + i * 2, -3.55).box([0, 0.06, 0], [0.98, 0.07, 0.17], { c: mul(stoneB, 0.55 + r() * 0.2), mat: MAT.stone });
      for (let k = 0; k < 3; k++) {
        const p: P3[] = [];
        for (let i = 0; i <= 12; i++) p.push([-3.4 + Math.cos((i / 12) * 6.283) * (0.26 - k * 0.03), 0.17 + k * 0.05, -3.6 + Math.sin((i / 12) * 6.283) * (0.2 - k * 0.02)]);
        at(0, 0).tube(p, [0.032], { c: pale, mat: MAT.cloth, seg: 5 }, false);
      }
      break;
    }
    case 'canal': {
      lived(mixc(C.plum, C.slate, 0.4), 1);
      // The water itself, along the foot of the houses, with its kerb and a coal barge asleep in it.
      const g = at(0, 0, 0, 0, 0.09);
      for (let i = 0; i < 6; i++) g.strip([[-12, 0.012, -4.35 - i * 0.36], [0, 0.012, -4.35 - i * 0.36], [12, 0.012, -4.35 - i * 0.36]], 0.37, [0, 0, 1], { c: mul([0.10, 0.16, 0.27], 0.9 + 0.35 * (i % 2)), mat: MAT.water });
      for (let i = 0; i < 12; i++) at(-11 + i * 2, -4.12).box([0, 0.09, 0], [0.985, 0.1, 0.14], { c: mul(stoneB, 0.5 + r() * 0.25), mat: MAT.stone });
      for (const x of [-7.6, -0.5, 5.4]) {
        const q = at(x, -4.02);
        q.tube([[0, 0.12, 0], [0, 0.42, 0], [0, 0.48, 0]], [0.09, 0.075, 0.11], { c: iron, mat: MAT.metal, seg: 8 });
      }
      hull(-3.6, -5.3, 1.75, -0.14, 0.05, 0, mul(mixc(C.slate, C.brass, 0.35), 0.7));
      const b = at(-3.9, -5.2);
      b.box([0, 0.52, 0], [0.95, 0.17, 0.3], { c: mul(C.plum, 0.4), mat: MAT.cloth });
      // Over it, the way across.
      const arch: P3[] = [];
      for (let i = 0; i <= 8; i++) arch.push([5.0 + (i / 8) * 4.4, 0.35 + Math.sin((i / 8) * Math.PI) * 0.85, -5.35]);
      at(0, 0).tube(arch, [[0.16, 0.85]], { c: mul(wall, 0.95), mat: MAT.stone, seg: 9 });
      at(0, 0).rod(arch.map((q) => [q[0], q[1] + 0.75, -4.62] as P3), 0.03, { c: iron, mat: MAT.metal });
      arch.forEach((q, i) => (i % 2 ? 0 : at(0, 0).rod([[q[0], q[1], -4.62], [q[0], q[1] + 0.75, -4.62]], 0.022, { c: iron, mat: MAT.metal })));
      break;
    }
    case 'glasscanal': {
      lived(mixc(C.plum, C.lilac, 0.3), 0, true);
      // The roof of glass over Quire, seen from under: its iron arches, bay after bay, and the lights in them.
      for (const [z, k] of [[-4.7, 1], [-6.2, 0.72]]) for (let bay = 0; bay < 3; bay++) {
        const g = at(-7.2 + bay * 7.2, z, 0, 0, 0.09);
        const R = 3.52;
        const y0 = 2.95;
        const top = (q: number): number => y0 + 0.16 + Math.sqrt(Math.max(0, 1 - q * q)) * 1.25;
        const p: P3[] = [];
        for (let i = 0; i <= 16; i++) {
          const q = -Math.cos((i / 16) * Math.PI);
          p.push([q * R, top(q), 0]);
        }
        g.tube(p, [0.055 * k], { c: iron, mat: MAT.metal, seg: 6 }, false);
        g.box([0, y0, 0], [R + 0.08, 0.05, 0.05], { c: iron, mat: MAT.metal });
        if (k === 1) {
          for (let i = 0; i < 10; i++) {
            const q0 = -1 + i * 0.2;
            const q1 = q0 + 0.2;
            const m0 = (q0 + q1) / 2;
            const h = top(m0) - y0 - 0.1;
            // Here and there a light has been propped open.
            if (r() > 0.1) g.box([m0 * R, y0 + 0.05 + h / 2, -0.02], [0.32, h / 2, 0.006], { c: mul(mixc(C.slate, mixc(C.frost, C.lilac, r()), 0.3 + r() * 0.25), 0.5), mat: MAT.glass, glow: 0.06 });
            if (i) g.box([q0 * R, y0 + (top(q0) - y0) / 2, 0.01], [0.018, (top(q0) - y0) / 2, 0.018], { c: iron, mat: MAT.metal });
          }
          g.box([0, y0 + 0.66, 0.012], [R * 0.86, 0.014, 0.014], { c: iron, mat: MAT.metal });
          for (const s of [-1, 1]) g.tube([[s * 3.6, 0, 0], [s * 3.6, 0.2, 0], [s * 3.6, 0.3, 0], [s * 3.6, 2.8, 0], [s * 3.6, 2.98, 0]], [0.13, 0.12, 0.06, 0.055, 0.12], { c: iron, mat: MAT.metal, seg: 7 });
        }
      }
      for (let i = 0; i < 12; i++) at(-11 + i * 2, -4.1).box([0, 0.08, 0], [0.985, 0.09, 0.13], { c: mul(stoneB, 0.5 + r() * 0.2), mat: MAT.stone });
      for (let i = 0; i < 5; i++) at(0, 0, 0, 0, 0.09).strip([[-12, 0.012, -4.4 - i * 0.36], [0, 0.012, -4.4 - i * 0.36], [12, 0.012, -4.4 - i * 0.36]], 0.37, [0, 0, 1], { c: mul([0.13, 0.15, 0.28], 0.9 + 0.35 * (i % 2)), mat: MAT.water });
      // The Registry's barge, loaded with registers.
      hull(3.4, -5.2, 1.6, -0.12, -0.04, 0, mul(mixc(C.plum, C.brass, 0.4), 0.6));
      for (let i = 0; i < 9; i++) at(2.5 + (i % 5) * 0.42, -5.15).box([0, 0.5 + (i > 4 ? 0.2 : 0), (i % 2) * 0.08], [0.17, 0.09, 0.13], { c: mul(pick([C.plum, C.teal, C.brass]), 0.5), mat: MAT.paper }, [1, 0, r() * 0.3]);
      break;
    }
    case 'cathedral': {
      const choir = o.landmark === 'choir';
      // Tall windows in the far wall, and pointed arches from pier to pier in front of them.
      for (let i = 0; i < 6; i++) {
        const x = -7.75 + i * 3.1;
        const g = at(x, -10.32, 0, 0, 0.09);
        const lancet = (k: number): P3[] => [[-0.72 * k, 0.9, 0], [-0.72 * k, 3.3, 0], [-0.52 * k, 4.0, 0], [0, 4.62 * (0.9 + 0.1 * k), 0], [0.52 * k, 4.0, 0], [0.72 * k, 3.3, 0], [0.72 * k, 0.9, 0]];
        g.tube(lancet(1.08), [0.09], { c: mul(wall, 1.15), mat: MAT.stone, seg: 6 });
        const c = mixc(C.slate, C.frost, 0.4);
        for (let j = 0; j < 6; j++) for (const s of [-1, 1]) {
          const y = 1.22 + j * 0.56;
          const w = j < 5 ? 0.33 : 0.22;
          g.box([s * (w + 0.02), y, 0.02], [w, 0.26, 0.012], { c: mul(mixc(c, pick([C.teal, C.plum, C.rose, C.gold]), 0.25 + 0.35 * r()), 0.75), mat: MAT.glass, glow: 0.30 });
        }
        g.box([0, 0.82, 0.08], [0.86, 0.07, 0.12], { c: mul(wall, 1.15), mat: MAT.stone });
        at(x, -8.1, 0, 0, 0.085).tube([[-1.5, 2.9, 0], [-1.3, 3.7, 0], [-0.75, 4.35, 0], [0, 4.85, 0], [0.75, 4.35, 0], [1.3, 3.7, 0], [1.5, 2.9, 0]], [0.13], { c: mul(mixc(stone, C.lilac, 0.25), 0.8), mat: MAT.stone, seg: 7 });
      }
      // Pews, some still in their rows.
      const pew = (x: number, z: number, yaw: number, over: boolean): void => {
        const g = at(x, z, yaw);
        const U: P3 = over ? [0, 0.25, 0.97] : [0, 1, 0];
        const V: P3 = over ? [0, 0.97, -0.25] : [0, 0, -1];
        const q = (a: number, u: number, v: number): P3 => [a, U[1] * u + V[1] * v + (over ? 0.12 : 0), U[2] * u + V[2] * v];
        g.box(q(0, 0.42, 0), [1.05, 0.03, 0.2], { c: wood, mat: MAT.wood }, [1, 0, 0], U);
        g.box(q(0, 0.72, 0.22), [1.05, 0.26, 0.025], { c: wood, mat: MAT.wood }, [1, 0, 0], U);
        for (const s of [-1, 1]) g.box(q(s * 1.05, 0.5, 0.05), [0.035, 0.5, 0.25], { c: mul(wood, 1.15), mat: MAT.wood }, [1, 0, 0], U);
      };
      pew(-6.4, -4.7, 0.05, false);
      pew(-6.2, -5.9, -0.03, false);
      pew(6.6, -4.9, -0.12, false);
      pew(1.5, -5.4, 0.35, true);
      pew(-2.6, -6.2, -0.2, true);
      if (choir) {
        // The organ in the loft: it is most of the back wall, and it is full of water.
        for (let i = 0; i < 17; i++) {
          const k = Math.abs(i - 8) / 8;
          const h = 3.6 - 1.5 * k + (i % 2) * 0.12;
          at(-2.6 + i * 0.32, -9.7, 0, 0, 0.085).tube([[0, 1.0, 0], [0, 1.25, 0], [0, 1.3, 0], [0, 1.0 + h * 0.98, 0], [0, 1.0 + h, 0]], [0.03, 0.12, 0.13, 0.13, 0.11], { c: mul(mixc(C.brass, C.lilac, 0.35), 0.62), mat: MAT.metal, seg: 7 });
        }
        at(0, -9.6).box([0, 0.62, 0], [2.9, 0.4, 0.26], { c: mul(wood, 0.8), mat: MAT.wood });
      } else {
        // The names on the Court's walls, a tablet to a street.
        for (let i = 0; i < 7; i++) for (const y of [0.55]) at(-9.3 + i * 3.1, -7.66, 0, 0, 0.07).box([0, y + 1.1, 0], [0.23, 0.42, 0.05], { c: mul(C.bone, 0.32), mat: MAT.script });
      }
      break;
    }
    case 'tower': {
      // The works of the clock, stopped; and the back of its face.
      const wheel = (x: number, y: number, z: number, R: number, teeth: number, c: RGB): void => {
        const g = at(x, z, 0, 0, 0.085);
        const p: P3[] = [];
        for (let i = 0; i <= 26; i++) p.push([Math.cos((i / 26) * 6.2832) * R, y + Math.sin((i / 26) * 6.2832) * R, 0]);
        g.tube(p, [R * 0.075], { c, mat: MAT.metal, seg: 6 }, false);
        for (let i = 0; i < teeth; i++) {
          const q = (i / teeth) * 6.2832;
          g.box([Math.cos(q) * R * 1.1, y + Math.sin(q) * R * 1.1, 0], [R * 0.06, R * 0.05, 0.05], { c, mat: MAT.metal }, [Math.cos(q), Math.sin(q), 0], [-Math.sin(q), Math.cos(q), 0]);
        }
        for (let i = 0; i < 4; i++) g.rod([[Math.cos(i * 0.785) * R, y + Math.sin(i * 0.785) * R, 0], [-Math.cos(i * 0.785) * R, y - Math.sin(i * 0.785) * R, 0]], R * 0.045, { c: mul(c, 0.85), mat: MAT.metal });
        g.tube([[0, y, -0.2], [0, y, 0.12]], [R * 0.14], { c: mul(c, 1.2), mat: MAT.metal, seg: 8 });
      };
      if (o.room === 'evertower') {
        // Inside the Ever-Bell's tower: the lip of it, overhead, and slits of the night.
        bell(at(0.2, -9.0, 0, 0, 0.12), 0, 3.05, 1.7, C.brass);
        for (const x of [-7.4, -4.2, 4.6, 7.6]) {
          at(x, -10.28, 0, 0, 0.09).box([0, 2.6, 0], [0.13, 0.85, 0.02], { c: mul(C.lilac, 0.5), mat: MAT.glass, glow: 0.5 });
          at(x, -10.3, 0, 0, 0.09).box([0, 2.6, 0], [0.24, 1.0, 0.015], { c: mul(wall, 1.3), mat: MAT.stone });
        }
      } else {
        const brass = mul(C.brass, 1.0);
        wheel(-4.6, 2.5, -9.9, 1.35, 24, brass);
        wheel(-2.75, 1.35, -9.8, 0.72, 14, mul(brass, 1.15));
        wheel(4.6, 1.9, -9.9, 1.0, 18, brass);
        wheel(6.1, 3.3, -9.8, 0.7, 13, mul(brass, 1.1));
        // The dial, seen from the wrong side: glass, numerals, and the shadow of the hands.
        const g = at(0.6, -10.25, 0, 0, 0.09);
        const ring: P3[] = [];
        for (let i = 0; i <= 28; i++) ring.push([Math.cos((i / 28) * 6.2832) * 1.55, 2.85 + Math.sin((i / 28) * 6.2832) * 1.55, 0.04]);
        g.tube(ring, [0.09], { c: brass, mat: MAT.metal, seg: 6 }, false);
        for (let i = 0; i < 12; i++) {
          const q = (i / 12) * 6.2832;
          const q2 = ((i + 1) / 12) * 6.2832;
          for (const [a, b] of [[0.06, 0.78], [0.8, 1.46]]) {
            const m0: P3 = [Math.cos((q + q2) / 2) * a, 2.85 + Math.sin((q + q2) / 2) * a, 0.02];
            const m1: P3 = [Math.cos((q + q2) / 2) * b, 2.85 + Math.sin((q + q2) / 2) * b, 0.02];
            g.strip([m0, m1], [a * 0.5, b * 0.5], [-Math.sin((q + q2) / 2), Math.cos((q + q2) / 2), 0], { c: mul(mixc(C.bone, C.frost, 0.5), 0.3 + 0.08 * (i % 2)), mat: MAT.glass, glow: 0.42 });
          }
          g.box([Math.cos(q) * 1.2, 2.85 + Math.sin(q) * 1.2, 0.05], [0.13, 0.022, 0.012], { c: [0.01, 0.012, 0.02], mat: MAT.metal, rim: 0 }, [Math.cos(q), Math.sin(q), 0], [-Math.sin(q), Math.cos(q), 0]);
        }
        g.rod([[0, 2.85, 0.06], [-0.55, 3.45, 0.06]], 0.045, { c: [0.01, 0.012, 0.02], mat: MAT.metal });
        g.rod([[0, 2.85, 0.06], [0.15, 4.05, 0.06]], 0.03, { c: [0.01, 0.012, 0.02], mat: MAT.metal });
      }
      // Beams across, bell-ropes down through them, a ladder to where the ringers stood.
      for (const [z, y] of [[-6.4, 3.75], [-8.6, 3.95]]) at(0, z, 0, 0, 0.085).box([0, y, 0], [12, 0.15, 0.13], { c: mul(wood, 0.9), mat: MAT.wood });
      for (const x of [-6.6, -1.4, 2.9, 7.2]) {
        const q = at(x, -5.6 - r() * 1.6);
        const e = 0.9 + r() * 0.7;
        q.tube([[0, 5.6, 0], [0.02, 3, 0], [0.05, e + 0.62, 0], [0.05, e + 0.55, 0], [0.05, e + 0.12, 0], [0.05, e, 0], [0.09, e - 0.4, 0]], [0.02, 0.02, 0.02, 0.05, 0.05, 0.022, 0.026], { c: (_u, v) => (v > 0.72 && v < 0.92 ? mul(C.rose, 0.42) : mul(C.bone, 0.4)), mat: MAT.cloth, seg: 6 });
      }
      const ld = at(-7.9, -5.0, 0.2);
      for (const s of [-0.24, 0.24]) ld.rod([[s, 0, 0], [s + 0.5, 4.8, -0.7]], 0.032, { c: wood, mat: MAT.wood });
      for (let i = 1; i < 11; i++) ld.rod([[-0.24 + i * 0.047, i * 0.44, -i * 0.064], [0.24 + i * 0.047, i * 0.44, -i * 0.064]], 0.02, { c: wood, mat: MAT.wood });
      crate(6.8, -4.4, 0.6);
      break;
    }
    case 'marsh':
    case 'river': {
      // Duckboards on their trestles, which is the only way anyone gets about here dry.
      let x = -9;
      while (x < 8.6) {
        const z = BACK - 0.55 + Math.sin(x * 0.5) * 0.28;
        const g = at(x + 0.8, z, (r() - 0.5) * 0.14, 0, 0.07);
        const y = (o.terrain === 'river' ? 0.42 : 0.62) + (r() - 0.5) * 0.08;
        for (const s of [-1, 0, 1]) g.box([0, y, s * 0.17], [0.8, 0.022, 0.07], { c: mul(pale, 0.7 + r() * 0.5), mat: MAT.wood }, [1, (r() - 0.5) * 0.05, 0]);
        for (const s of [-0.62, 0.62]) for (const q of [-1, 1]) g.rod([[s, -0.1, q * 0.24], [s, y + 0.05, q * 0.2]], 0.032, { c: wood, mat: MAT.wood, seg: 5 });
        x += 1.62 + (r() < 0.14 ? 0.7 : 0);
      }
      // An eel trap hung up to dry: withies woven to a throat.
      const trap = (tx: number, tz: number): void => {
        const g = at(tx, tz, 0.3);
        g.tube([[0, -0.1, 0], [0, 1.45, 0]], [0.05, 0.04], { c: wood, mat: MAT.wood, seg: 6 });
        g.tube([[-0.55, 1.12, 0.1], [-0.42, 1.1, 0.1], [0.05, 1.12, 0.1], [0.42, 1.18, 0.1], [0.62, 1.22, 0.1]], [0.21, 0.16, 0.18, 0.1, 0.05], { c: (u, v) => mul(C.brass, 0.4 + 0.25 * (Math.sin(u * 44) * Math.sin(v * 40) > 0 ? 1 : 0)), mat: MAT.wood, seg: 12 }, false);
      };
      trap(-6.9, BACK - 1.7);
      trap(7.2, BACK - 1.5);
      if (o.terrain === 'river') {
        // The Lethe-Vell, going by.
        const w = at(0, 0, 0, 0, 0.12);
        for (let i = 0, z = BANK - 0.1; i < 13; i++) {
          const d = 0.5 * 1.32 ** i;
          const hw = metre(z - d) * VIEW_W * 0.62;
          w.strip([[-hw, 0.014, z - d / 2], [-hw * 0.33, 0.014, z - d / 2], [hw * 0.33, 0.014, z - d / 2], [hw, 0.014, z - d / 2]], d * 1.02, [0, 0, 1], { c: mul(o.light === 'day' ? [0.3, 0.4, 0.48] : [0.17, 0.25, 0.38], 1 + 0.22 * Math.sin(i * 2.1)), mat: MAT.water, g: 1 + i * 0.3 });
          z -= d;
        }
        hull(0.4, -7.4, 1.5, -0.06, 0.1, 0, mul(C.brass, 0.42));
        at(1.55, -7.4).rod([[0, -0.2, 0], [0.24, 2.5, 0]], 0.03, { c: wood, mat: MAT.wood });
        for (let i = 0; i < 4; i++) withy(-7 + i * 4.4, -9 - r() * 3, 1.0 + r() * 0.5, i % 2 ? 2 : 0);
      } else {
        // A pollard or two, and the old causeway stakes going away.
        for (const [px, pz] of [[0.7, -8.4], [-9.0, -9.8]]) {
          const g = at(px, pz, 0, 0, 0.085);
          g.tube([[0, -0.1, 0], [0.06, 0.9, 0], [0, 1.5, 0], [0, 1.72, 0]], [0.3, 0.24, 0.33, 0.2], { c: mul(mixc(C.brass, C.slate, 0.5), 0.5), mat: MAT.wood, seg: 9 });
          for (let i = 0; i < 22; i++) {
            // Up out of the crown, and over with their own weight.
            const q = (r() - 0.5) * 2.6;
            const L = 0.75 + r() * 0.6;
            const e = Math.sin(q);
            const z = (r() - 0.5) * 0.7;
            g.strip([[e * 0.18, 1.6, 0], [e * L * 0.42, 1.68 + L * 0.62, z * 0.5], [e * L * 0.85, 1.68 + L * 0.72, z * 0.8], [e * L * 1.2, 1.6 + L * 0.42, z]], [0.03, 0.06, 0.085, 0.01], [0.3, 0.6, 0.6], { c: mul(mixc(C.sage, C.brass, 0.2 + r() * 0.5), 0.5), mat: MAT.leaf });
          }
        }
        for (let i = 0; i < 7; i++) withy(-1 + i * 0.9, -7 - i * 1.7, 0.85 + r() * 0.3, 0);
      }
      break;
    }
    case 'stilts': {
      // The rest of the town, standing in its channel on legs a little longer every spring.
      for (const [hx, hz, w, up] of [[-6.4, -9.2, 2.3, 1.35], [-1.2, -12.5, 2.1, 1.5], [4.4, -9.8, 2.5, 1.25], [8.9, -13, 2.2, 1.6]]) {
        const g = at(hx, hz, (r() - 0.5) * 0.24, 0, 0.095);
        const h = 1.35 + r() * 0.4;
        const c = mul(mixc(C.brass, C.slate, 0.25 + r() * 0.4), 0.42);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.tube([[sx * w * 0.46 * 1.06, -0.2, sz * 0.62], [sx * w * 0.44, up, sz * 0.55]], [0.07, 0.06], { c: wood, mat: MAT.wood, seg: 6 });
        for (const s of [-1, 1]) g.rod([[-w * 0.47 * s, 0.15, 0.6], [w * 0.44 * s, up - 0.1, 0.57]], 0.035, { c: wood, mat: MAT.wood });
        g.box([0, up, 0], [w * 0.62, 0.06, 0.95], { c: mul(wood, 1.1), mat: MAT.wood });
        g.box([0, up + h / 2, -0.1], [w / 2, h / 2, 0.65], { c, mat: MAT.wood });
        for (const s of [-1, 1]) g.strip([[s * (w / 2 + 0.26), up + h - 0.18, -0.1], [0, up + h + w * 0.4, -0.1]], 1.75, [0, 0, 1], { c: mul(mixc(C.sage, C.brass, 0.5), 0.42), mat: MAT.leaf });
        const y0 = up + h;
        const t = [[-w / 2, y0 - 0.1], [w / 2, y0 - 0.1], [0, y0 + w * 0.38]].map(([x, y]) => mesh.vert(g.out([x, y, 0.552]), [0, 0, 1], x, -y, c, 0, MAT.wood, 0.095, 1, 0));
        mesh.tri(t[0], t[1], t[2]);
        g.box([-w * 0.2, up + 0.56, 0.56], [0.24, 0.54, 0.02], { c: mul(c, 0.5), mat: MAT.wood });
        const lit = o.light !== 'day' && r() > 0.35;
        g.box([w * 0.24, up + 0.75, 0.56], [0.2, 0.22, 0.015], { c: lit ? mul(C.gold, 0.7) : [0.04, 0.05, 0.08], mat: lit ? MAT.paper : MAT.glass, glow: lit ? 0.5 : 0 });
        g.rod([[-w * 0.6, up + 0.55, 0.92], [w * 0.6, up + 0.55, 0.92]], 0.025, { c: wood, mat: MAT.wood });
        for (const q of [-1, -0.33, 0.33, 1]) g.rod([[q * w * 0.6, up, 0.92], [q * w * 0.6, up + 0.55, 0.92]], 0.022, { c: wood, mat: MAT.wood, seg: 4 });
        g.rod([[w * 0.52, up, 0.95], [w * 0.62, 0, 1.15]], 0.028, { c: wood, mat: MAT.wood });
      }
      // The walk between them, on rope.
      const p: P3[] = [];
      for (let i = 0; i <= 10; i++) p.push([-5.1 + i * 0.85, 1.38 - Math.sin((i / 10) * Math.PI) * 0.34, -8.7]);
      at(0, 0, 0, 0, 0.09).strip(p, 0.5, [0, 0.25, 1], { c: mul(pale, 0.8), mat: MAT.wood });
      for (const dy of [0.5]) at(0, 0).rod(p.map((q) => [q[0], q[1] + dy, -8.4] as P3), 0.016, { c: pale, mat: MAT.cloth });
      p.forEach((q, i) => (i % 2 ? at(0, 0).rod([[q[0], q[1], -8.45], [q[0], q[1] + 0.5, -8.4]], 0.011, { c: pale, mat: MAT.cloth, seg: 4 }) : 0));
      hull(1.2, -5.3, 1.25, -0.1, 0.25, 0, mul(C.brass, 0.4));
      break;
    }
    case 'moor': {
      drystone(-10, -1.4, -7.6, -9.4, 0.72);
      drystone(1.2, 11, -9.6, -7.9, 0.66);
      // Gorse, and a thorn the wind has had for a hundred years.
      for (let i = 0; i < 9; i++) {
        const g = at(-9.5 + i * 2.3 + r(), BACK - 1.2 - r() * 4);
        const c = mixc(C.teal, C.brass, 0.3 + r() * 0.3);
        for (let j = 0; j < 3; j++) g.ball([(r() - 0.5) * 0.7, 0.2 + r() * 0.12, (r() - 0.5) * 0.4], [0.36 + r() * 0.2, 0.28 + r() * 0.14, 0.3], { c: mul(j === 2 ? mixc(c, C.gold, 0.45) : c, 0.55), mat: MAT.leaf, seg: 6 }, (n) => n[1] > -0.5);
      }
      const g = at(-6.6, -6.4, 0, 0, 0.085);
      const c = mul(mixc(C.brass, C.slate, 0.5), 0.5);
      g.tube([[0, -0.1, 0], [0.12, 0.8, 0], [0.55, 1.5, 0], [1.2, 1.95, 0]], [0.17, 0.12, 0.09, 0.04], { c, mat: MAT.wood, seg: 7 });
      for (let i = 0; i < 9; i++) {
        const k = 0.35 + r() * 0.6;
        const y = 0.8 + k * 1.0;
        const f = 0.1 + k * 0.95;
        const L = 0.6 + r() * 0.9;
        g.tube([[f, y, 0], [f + L * 0.6, y + 0.22 + r() * 0.2, (r() - 0.5) * 0.4], [f + L * 1.25, y + 0.16 + r() * 0.3, (r() - 0.5) * 0.7]], [0.035, 0.022, 0.005], { c, mat: MAT.wood, seg: 4 });
      }
      // Turves, cut and stacked to dry.
      for (const [px, pz] of [[4.7, -5.3], [6.0, -5.9]]) for (let i = 0; i < 9; i++) {
        const row = i < 4 ? 0 : i < 7 ? 1 : 2;
        const k = i < 4 ? i - 1.5 : i < 7 ? i - 5 : i - 7.5;
        at(px + k * 0.3, pz, 0.12).box([0, 0.09 + row * 0.17, 0], [0.13, 0.075, 0.26], { c: mul(mixc(C.brass, C.slate, 0.55), 0.3 + r() * 0.15), mat: MAT.earth }, [1, (r() - 0.5) * 0.12, 0]);
      }
      break;
    }
    case 'stones': {
      // Ash-names, pressed from the ground to as high as a woman can reach. The Blank Parish and the ring have none.
      const blank = o.landmark === 'parish' || o.landmark === 'ring';
      if (!blank) for (const { g, h, ln } of menhirs) {
        const n = Math.floor(Math.min(h * 0.8, 1.5) / 0.17);
        for (let i = 0; i < n; i++) {
          const y = 0.16 + i * 0.17;
          const k = y / h;
          const w = 0.10 + 0.09 * r();
          if (r() < 0.15) continue;
          const R = 0.335 - 0.12 * k * k;
          g.strip([[ln * k * 0.8 + (r() - 0.5) * 0.05 - w * 0.6, y, R * 0.56], [ln * k * 0.8 + w * 0.6, y, R * 0.56 + 0.012]], 0.12, [0, 1, 0], { c: mul(mixc(C.ember, C.bone, 0.35 + 0.4 * r()), 0.55), mat: MAT.script, glow: 0.10, g: 0.8, rim: 0 });
        }
      }
      for (let i = 0; i < 5; i++) {
        // Cairns: a stone for a visit.
        const g = at(-8.4 + i * 4.1 + r(), BACK - 0.7 - r() * 2.6);
        let y = 0;
        for (let j = 0; j < 4; j++) {
          const w = 0.26 - j * 0.055;
          g.ball([(r() - 0.5) * 0.05, y + w * 0.36, 0], [w, w * 0.4, w * 0.85], { c: mul(mixc(C.dust, C.bone, r() * 0.4), 0.6), mat: MAT.stone, seg: 6 });
          y += w * 0.66;
        }
      }
      if (o.landmark === 'parish') {
        // The street of it: a row of house-feet, the hearths still in the back walls, and the dusk-stone at the end.
        const stone = mul(mixc(C.dust, C.bone, 0.45), 0.72);
        for (const [x, w, k] of [[-7.3, 3.0, 0], [-3.3, 2.5, 1], [0.9, 3.1, 2], [5.4, 2.6, 0]] as Array<[number, number, number]>) {
          const z = BACK - 1.9 - k * 0.35;
          drystone(x - w / 2, x - 0.45, z + 1.1, z + 1.1, 0.34 + k * 0.06, stone);
          drystone(x + 0.45, x + w / 2, z + 1.1, z + 1.1, 0.44, stone);
          drystone(x - w / 2, x - w / 2 + 0.02, z - 1.1, z + 1.1, 0.62, mul(stone, 0.8));
          drystone(x + w / 2, x + w / 2 + 0.02, z - 1.1, z + 1.1, 0.55, mul(stone, 0.8));
          drystone(x - w / 2, x + w / 2, z - 1.1, z - 1.1, 1.0 + k * 0.24, stone);
          const g = at(x + w * 0.2, z - 0.75, 0);
          for (const q of [-1, 1]) for (let j = 0; j < 4; j++) g.box([q * 0.42, 0.13 + j * 0.24, 0], [0.13, 0.115, 0.2], { c: mul(stone, 0.9 + r() * 0.4), mat: MAT.stone }, [1, (r() - 0.5) * 0.06, 0]);
          g.box([0, 1.1, 0], [0.66, 0.11, 0.22], { c: mul(stone, 1.3), mat: MAT.stone });
          g.box([0, 0.5, -0.12], [0.32, 0.5, 0.04], { c: [0.01, 0.01, 0.016], mat: MAT.stone });
        }
        const g = at(8.6, BACK - 1.6, 0);
        g.tube([[0, -0.1, 0], [0.03, 1.1, 0], [0.1, 2.3, 0], [0.16, 2.9, 0]], [[0.62, 0.3], [0.58, 0.28], [0.42, 0.22], [0.12, 0.08]], { c: mul(stone, 0.95), mat: MAT.stone, seg: 11 });
        g.ball([0.02, 1.25, 0.27], [0.13, 0.17, 0.05], { c: [0.01, 0.01, 0.016], mat: MAT.stone, seg: 9, rim: 0 });
      }
      if (blank) drystone(-9.5, -3.2, -9.4, -10.2, 0.5, mul(stoneB, 0.6));
      break;
    }
    case 'kiln': {
      const brick = mul(mixc(C.rose, C.brass, 0.55), 0.5);
      const stack = (x: number, z: number, cols: number, rows: number): void => {
        const g = at(x, z, 0.1, 0, 0.07);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j > rows - 3 ? 1 + (j > rows - 2 ? 1 : 0) : 0); i++)
          g.box([(i - cols / 2) * 0.31 + (j % 2) * 0.08, 0.075 + j * 0.145, (r() - 0.5) * 0.04], [0.145, 0.065, 0.16], { c: mul(brick, 0.7 + r() * 0.6), mat: MAT.stone });
      };
      stack(-6.3, BACK - 0.9, 5, 5);
      stack(5.4, BACK - 1.1, 4, 6);
      pile(0.6, BACK - 1.0, 12, 1.5, mul(C.brass, 0.42));
      // The barrow, left with its handles up.
      const g = at(-2.2, BACK - 0.7, 0.35);
      g.tube([[-0.42, 0.5, 0], [0, 0.42, 0], [0.5, 0.52, 0]], [[0.10, 0.26], [0.16, 0.3], [0.1, 0.24]], { c: wood, mat: MAT.wood, seg: 8 });
      for (const s of [-1, 1]) {
        g.rod([[-0.95, 0.62, s * 0.26], [-0.2, 0.4, s * 0.24], [0.72, 0.24, s * 0.08]], 0.028, { c: wood, mat: MAT.wood });
        g.rod([[-0.25, 0.4, s * 0.24], [-0.32, 0.0, s * 0.26]], 0.026, { c: wood, mat: MAT.wood });
      }
      const p: P3[] = [];
      for (let i = 0; i <= 12; i++) p.push([0.74 + Math.cos((i / 12) * 6.283) * 0.2, 0.22 + Math.sin((i / 12) * 6.283) * 0.2, 0]);
      g.tube(p, [0.03], { c: iron, mat: MAT.metal, seg: 5 }, false);
      g.ball([0.02, 0.56, 0], [0.4, 0.13, 0.22], { c: mul(C.slate, 0.5), mat: MAT.earth, seg: 6 });
      // Ash, raked out in heaps, and the rakes.
      for (const [hx, hz, s] of [[7.4, -5.2, 0.7], [-8.4, -5.6, 0.8]]) at(hx, hz).tube([[0, s * 0.62, 0], [0, s * 0.3, 0], [0, 0, 0]], [0.06, s * 0.6, s * 1.05], { c: mul(C.dust, 0.5), mat: MAT.earth, seg: 11 });
      at(7.4, -4.6).rod([[-0.5, 0, 0.2], [0.35, 1.7, -0.3]], 0.024, { c: wood, mat: MAT.wood });
      break;
    }
    case 'saltpan': {
      // Pan after pan, each with its low clay wall and its sluice, going away to where they are only lines.
      const clay = mul(mixc(C.dust, C.bone, 0.5), 0.75);
      const rows = [-3.75, -5.7, -8.4, -12, -17];
      rows.forEach((z, i) => {
        const g = at(0, z, 0, 0, 0.08 - z * 0.002);
        const W = 9 - z * 0.62;
        g.tube([[-W, 0.0, 0], [-W * 0.4, 0.03, 0.05], [W * 0.2, 0.02, -0.04], [W, 0, 0]], [[0.12, 0.2]], { c: mul(clay, 0.9 + 0.1 * (i % 2)), mat: MAT.earth, seg: 8 });
        // A finger of water on every one.
        const z1 = rows[i + 1] ?? z - 6;
        const m = (z + z1) / 2;
        const dz = Math.abs(z1 - z) - 0.5;
        g.strip([[-W, 0.016, m - z], [-W * 0.33, 0.016, m - z], [W * 0.33, 0.016, m - z], [W, 0.016, m - z]], dz, [0, 0, 1], { c: mul(mixc(C.frost, C.paper, 0.4), 0.42 - i * 0.03), mat: MAT.water });
      });
      for (let i = 0; i < 4; i++) {
        const x = [-6.9, -1.9, 3.2, 7.6][i];
        const g = at(x, -5.7);
        for (const s of [-1, 1]) g.box([s * 0.3, 0.32, 0.12], [0.045, 0.34, 0.05], { c: wood, mat: MAT.wood });
        g.box([0, 0.28 + 0.12 * (i % 2), 0.12], [0.26, 0.2, 0.02], { c: pale, mat: MAT.wood });
        g.box([0, 0.66, 0.12], [0.36, 0.035, 0.06], { c: wood, mat: MAT.wood });
      }
      const rake = (x: number, z: number, l: number, h: number): void => {
        const g = at(x, z);
        g.rod([[0, 0.05, 0], [l, h, -0.1]], 0.02, { c: pale, mat: MAT.wood });
        g.box([l, h, -0.1], [0.27, 0.028, 0.03], { c: wood, mat: MAT.wood }, [h, -l, 0]);
        for (let i = 0; i < 5; i++) g.rod([[l + (i - 2) * 0.1 * h * 0.6, h - (i - 2) * 0.1 * l * 0.6, -0.1], [l + (i - 2) * 0.1 * h * 0.6 + l * 0.08, h - (i - 2) * 0.1 * l * 0.6 + h * 0.06, -0.1]], 0.01, { c: wood, mat: MAT.wood, seg: 4 });
      };
      rake(-5.3, -4.4, 0.35, 1.6);
      rake(-5.0, -4.5, -0.28, 1.5);
      rake(6.3, -4.5, -0.4, 1.55);
      // Drying racks: a pole frame, shelves of it going white.
      for (const x of [0.3, 1.9]) {
        const g = at(x, -6.6);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.rod([[sx * 0.7, 0, sz * 0.25], [sx * 0.66, 1.25, sz * 0.2]], 0.026, { c: wood, mat: MAT.wood });
        for (const y of [0.42, 0.8, 1.18]) {
          g.box([0, y, 0], [0.76, 0.018, 0.26], { c: pale, mat: MAT.wood });
          for (let i = 0; i < 4; i++) g.ball([-0.52 + i * 0.35, y + 0.05, 0.02], [0.15, 0.06 + 0.03 * r(), 0.16], { c: mul(C.paper, 0.7), mat: MAT.earth, seg: 5 });
        }
      }
      // The wind-pump, far out.
      const g = at(-3.4, -19, 0, 0, 0.17);
      for (const s of [-1, 1]) g.tube([[s * 0.85, 0, 0], [s * 0.22, 4.1, 0]], [0.09, 0.06], { c: pale, mat: MAT.wood, seg: 5 });
      for (const y of [1.2, 2.4, 3.5]) g.rod([[-0.85 + y * 0.154, y, 0], [0.85 - y * 0.154, y, 0]], 0.05, { c: pale, mat: MAT.wood });
      for (let i = 0; i < 4; i++) {
        const q = 0.4 + (i / 4) * 6.283;
        const X: P3 = [-Math.sin(q), Math.cos(q), 0];
        g.strip([[Math.cos(q) * 0.3, 4.2 + Math.sin(q) * 0.3, 0.2], [Math.cos(q) * 1.9, 4.2 + Math.sin(q) * 1.9, 0.2]], [0.22, 0.6], X, { c: mul(C.bone, 0.6), mat: MAT.cloth });
      }
      break;
    }
    case 'brine': {
      lived(mixc(C.dust, C.sage, 0.4), 0);
      // Vats, tubs, and the poles things are lifted out by.
      const vat = (x: number, z: number, s: number): void => {
        const g = at(x, z);
        g.tube([[0, 0, 0], [0, s * 0.95, 0], [0, s, 0], [0, s, 0], [0, s * 0.86, 0], [0, s * 0.85, 0]], [s * 0.72, s * 0.78, s * 0.79, s * 0.7, s * 0.69, 0.01], { c: (_u, v) => (v > 0.78 ? mul(C.frost, 0.3) : v > 0.6 ? mul(C.paper, 0.55) : mul(pale, 0.8)), mat: MAT.wood, seg: 16 });
        for (const y of [0.2, 0.72]) g.tube([[0, s * y - 0.03, 0], [0, s * y + 0.03, 0]], [s * 0.785], { c: iron, mat: MAT.metal, seg: 16 }, false);
      };
      vat(-6.2, -4.9, 0.95);
      vat(-4.3, -5.4, 0.85);
      vat(5.5, -5.1, 1.0);
      const g = at(0.6, -5.2);
      for (const s of [-1, 1]) for (const q of [-1, 1]) g.rod([[s * 1.1 + q * 0.28, 0, 0], [s * 1.1 - q * 0.05, 1.75, 0]], 0.035, { c: wood, mat: MAT.wood });
      g.rod([[-1.35, 1.7, 0], [1.35, 1.7, 0]], 0.035, { c: wood, mat: MAT.wood });
      for (let i = 0; i < 7; i++) {
        const x = -0.96 + i * 0.32;
        g.rod([[x, 1.7, 0.03], [x, 1.5, 0.03]], 0.008, { c: pale, mat: MAT.cloth, seg: 4 });
        // Split fish, white with it.
        g.strip([[x, 1.52, 0.03], [x, 1.3, 0.04], [x, 0.98 + r() * 0.1, 0.03], [x, 0.9, 0.03]], [0.03, 0.16, 0.1, 0.17], [1, 0, 0.2], { c: mul(C.bone, 0.55), mat: MAT.skin });
      }
      barrel(7.3, -4.6, 0.7, pale);
      break;
    }
    case 'orchard': {
      // It already says what it is. A grafter's ladder against a trunk, and a basket.
      const g = at(-7.3, BACK - 0.5, 0.2);
      for (const s of [-1, 1]) g.rod([[s * 0.22, 0, 0.2], [s * 0.13, 2.1, -0.4]], 0.024, { c: pale, mat: MAT.wood });
      for (let i = 1; i < 7; i++) g.rod([[-0.21 + i * 0.011, i * 0.3, 0.2 - i * 0.086], [0.21 - i * 0.011, i * 0.3, 0.2 - i * 0.086]], 0.017, { c: pale, mat: MAT.wood, seg: 4 });
      g.tube([[0.75, 0, 0.2], [0.75, 0.26, 0.2], [0.75, 0.3, 0.2]], [0.2, 0.27, 0.28], { c: wood, mat: MAT.wood, seg: 10 }, false);
      for (let i = 0; i < 6; i++) g.ball([0.75 + (r() - 0.5) * 0.3, 0.28 + r() * 0.06, 0.2 + (r() - 0.5) * 0.26], [0.055, 0.08, 0.055], { c: mixc(C.rose, C.frost, r()), mat: MAT.glass, seg: 4, glow: 0.12 });
      break;
    }
    case 'stacks': {
      if (o.landmark !== 'lanternroom') {
        const g = at(-3.3, BACK - 1.0, 0);
        for (const s of [-1, 1]) g.rod([[s * 0.25 - 0.35, 0, 0.42], [s * 0.21 + 0.15, 4.4, -0.4]], 0.028, { c: mul(C.brass, 0.62), mat: MAT.wood });
        for (let i = 1; i < 12; i++) {
          const k = (i * 0.36) / 4.4;
          g.rod([[-0.6 + 0.5 * k + 0.04 * k, i * 0.36, 0.42 - 0.82 * k], [-0.1 + 0.5 * k - 0.04 * k, i * 0.36, 0.42 - 0.82 * k]], 0.018, { c: mul(C.brass, 0.62), mat: MAT.wood, seg: 4 });
        }
      }
      for (const [x, z, n] of [[4.9, -3.5, 6], [-6.9, -3.6, 4], [0.9, -3.9, 3]]) {
        const p = at(x, z, 0, 0, 0.065);
        for (let i = 0; i < n; i++) {
          const q = r() * 1.4 - 0.7;
          p.box([(r() - 0.5) * 0.08, 0.045 + i * 0.085, 0], [0.2 + r() * 0.05, 0.038, 0.15], { c: mul(pick([C.plum, C.brass, C.teal, C.rose, C.dust]), 0.55), mat: MAT.paper }, [Math.cos(q), 0, Math.sin(q)]);
        }
        // One come down open.
        for (const s of [-1, 1]) p.box([0.5 + s * 0.11, 0.05, 0.12], [0.11, 0.012, 0.15], { c: mul(C.bone, 0.5), mat: MAT.paper }, [1, s * 0.25, 0.2]);
      }
      break;
    }
    case 'hill': {
      // A fold: a ring of wall with a gate in it, and the hill's own bell towers a long way behind.
      const X = 3.6;
      drystone(X - 3.2, X - 1.2, -7.2, -6.2, 0.7);
      drystone(X + 0.2, X + 2.6, -6.1, -6.9, 0.7);
      drystone(X - 3.2, X - 1.0, -7.2, -9.3, 0.62);
      drystone(X - 1.0, X + 2.7, -9.3, -8.9, 0.62);
      drystone(X + 2.7, X + 2.6, -8.9, -6.9, 0.62);
      const g = at(X - 0.5, -6.1);
      for (const y of [0.22, 0.45, 0.68]) g.box([0, y, 0], [0.62, 0.03, 0.02], { c: pale, mat: MAT.wood });
      g.box([0, 0.45, 0.02], [0.72, 0.028, 0.018], { c: pale, mat: MAT.wood }, [0.85, 0.4, 0], [-0.4, 0.85, 0]);
      drystone(-10, -4.4, -8.6, -10.4, 0.6);
      belfry(at(0.7, -21, 0, 0, 0.18), 4.8, 1.5);
      belfry(at(14.2, -25, 0, 0, 0.2), 5.6, 1.7);
      break;
    }
    case 'belltower':
      if (o.landmark !== 'everbell') belfry(at(2.0, -15, 0, 0, 0.14), 5.2, 1.5);
      belfry(at(-9.0, -18, 0, 0, 0.16), 5.6, 1.7);
      belfry(at(12.4, -21, 0, 0, 0.18), 5.6, 1.8);
      belfry(at(-5.4, -27, 0, 0, 0.21), 5.6, 1.9);
      drystone(-9.4, -2.2, -8.2, -8.9, 0.6);
      drystone(0.4, 9.6, -8.8, -8.0, 0.6);
      break;
    case 'fields': {
      fence(-10, 10.5, -7.6, -8.6, 0.95, pale);
      // Ricks, with their thatch on, and the field's one resident. Not every field has every one of them.
      const ricks = some(0.6);
      const kept = some(0.55);
      if (ricks) for (const [x, z, s] of [[-7.4, -11, 1.3], [-4.6, -12.6, 1.15], [9.1, -11.6, 1.35]]) {
        if (some(0.2)) continue;
        const g = at(x, z, 0, 0, 0.1);
        g.tube([[0, s * 1.75, 0], [0, s * 1.25, 0], [0, s * 0.98, 0], [0, s * 0.9, 0], [0, s * 0.4, 0], [0, 0, 0]], [0.05, s * 0.55, s * 0.92, s * 0.78, s * 0.8, s * 0.72], { c: (u, v) => mul(mixc(C.gold, C.brass, 0.5 + 0.3 * Math.sin(u * 50)), v < 0.42 ? 0.42 : 0.5), mat: MAT.leaf, seg: 14 });
        g.rod([[0, s * 1.7, 0], [0, s * 2.0, 0]], 0.03, { c: wood, mat: MAT.wood });
      }
      if (kept) {
        const g = at(1.4, -10.6, 0.1, 0, 0.09);
        const rag = mul(mixc(C.plum, C.slate, 0.5), 0.6);
        g.rod([[0, 0, 0], [0.04, 1.75, 0]], 0.04, { c: wood, mat: MAT.wood });
        g.rod([[-0.72, 1.24, 0], [0.74, 1.32, 0]], 0.03, { c: wood, mat: MAT.wood });
        g.tube([[0.03, 1.42, 0], [0.03, 1.2, 0], [0.02, 0.85, 0], [0, 0.6, 0]], [[0.08, 0.06], [0.24, 0.1], [0.23, 0.11], [0.3, 0.13]], { c: rag, mat: MAT.cloth, seg: 11, fold: 0.15, folds: 5 }, false);
        for (const s of [-1, 1]) g.strip([[s * 0.2, 1.3, 0], [s * 0.45, 1.24, 0.02], [s * 0.7, 1.12, 0]], [0.2, 0.22, 0.3], [0, 1, 0], { c: rag, mat: MAT.cloth });
        g.ball([0.05, 1.62, 0], [0.13, 0.16, 0.13], { c: mul(C.bone, 0.45), mat: MAT.cloth, seg: 7 });
        g.tube([[0.05, 1.96, 0], [0.05, 1.76, 0], [0.05, 1.73, 0]], [0.06, 0.13, 0.27], { c: mul(C.brass, 0.42), mat: MAT.leaf, seg: 10 });
      }
      if (!ricks || some(0.3)) tree(at(-6.2 - r() * 2, -9.6 - r() * 2, 0, 0, 0.09), 4.2 + r() * 1.2, (r() - 0.5) * 0.7);
      if (!kept) {
        // A plough, left at the end of its furrow, and the furrows.
        const g = at(0.9, -6.6, 0.25);
        g.tube([[-1.5, 0.36, 0], [-0.5, 0.42, 0], [0.7, 0.46, 0]], [0.05, 0.06, 0.045], { c: wood, mat: MAT.wood, seg: 7 });
        for (const q of [-1, 1]) g.rod([[-0.35, 0.4, q * 0.05], [-1.0, 0.7, q * 0.2], [-1.75, 0.98, q * 0.27]], 0.032, { c: wood, mat: MAT.wood });
        g.strip([[-0.3, 0.38, 0.04], [0.05, 0.14, 0.1], [0.42, 0.02, 0.05]], [0.2, 0.26, 0.05], [0.3, 0.9, 0.3], { c: iron, mat: MAT.metal });
        const p: P3[] = [];
        for (let i = 0; i <= 12; i++) p.push([0.72 + Math.cos((i / 12) * 6.283) * 0.24, 0.26 + Math.sin((i / 12) * 6.283) * 0.24, 0.08]);
        g.tube(p, [0.026], { c: wood, mat: MAT.wood, seg: 5 }, false);
        for (let i = 0; i < 3; i++) g.rod([p[i * 2], p[i * 2 + 6]], 0.016, { c: wood, mat: MAT.wood, seg: 4 });
      }
      // Sheaves left standing.
      if (some(0.6)) for (let i = 0; i < 7; i++) {
        const q = at(-9 + i * 2.9 + r(), -9 - r() * 2.4, 0, 0, 0.085);
        q.tube([[0, 0, 0], [0, 0.36, 0], [0, 0.78, 0]], [0.22, 0.09, 0.24], { c: mul(mixc(C.gold, C.brass, 0.4), 0.5), mat: MAT.leaf, seg: 9 });
      }
      break;
    }
    case 'woods': {
      const bark = mul(mixc(C.brass, C.slate, 0.55), 0.46);
      // One that came down in some winter nobody remembers, with moss to show for it.
      const g = at(-3.6, BACK - 1.9, 0.12, 0, 0.08);
      g.tube([[-2.2, 0.34, 0], [-1.2, 0.36, 0], [0.4, 0.3, 0], [2.2, 0.24, 0.1], [3.4, 0.2, 0.2]], [0.36, 0.31, 0.27, 0.2, 0.1], { c: (u, v) => (Math.cos((u - 0.5) * 6.283) > 0.2 + 0.3 * Math.sin(v * 31) ? mul(mixc(C.sage, C.teal, 0.5), 0.5) : bark), mat: MAT.wood, seg: 11 });
      for (let i = 0; i < 9; i++) {
        const q = (i / 9) * 6.283;
        g.rod([[-2.2, 0.36, 0], [-2.42 - r() * 0.12, 0.36 + Math.sin(q) * (0.4 + r() * 0.3), Math.cos(q) * 0.5]], 0.04, { c: bark, mat: MAT.wood, seg: 4 });
      }
      for (const [f, L] of [[0.9, 0.7], [2.0, 0.55]]) g.tube([[f, 0.4, 0], [f + 0.15, 0.4 + L * 0.7, 0.1], [f + 0.4, 0.4 + L, 0.2]], [0.06, 0.04, 0.012], { c: bark, mat: MAT.wood, seg: 5 });
      if (some(0.45)) pile(3.2, -6.6, 11, 1.7, bark);
      else if (some(0.55)) {
        // A charcoal-burner's hut: poles and turf, and nobody in it.
        const q = at(2.6, -9.2, 0, 0, 0.085);
        for (let i = 0; i < 13; i++) {
          const w = (i / 13) * 6.283;
          q.rod([[Math.cos(w) * 1.25, 0, Math.sin(w) * 0.9], [Math.cos(w) * -0.12, 2.35 + r() * 0.3, Math.sin(w) * -0.1]], 0.05, { c: bark, mat: MAT.wood, seg: 5 });
        }
        q.tube([[0, 2.0, 0], [0, 1.2, 0], [0, 0, 0]], [[0.12, 0.1], [0.62, 0.46], [1.2, 0.86]], { c: mul(mixc(C.sage, C.brass, 0.5), 0.34), mat: MAT.earth, seg: 13 });
        q.strip([[0.05, 1.25, 0.66], [0, 0.02, 0.9]], [0.1, 0.62], [1, 0, 0], { c: [0.012, 0.012, 0.02], mat: MAT.wood, rim: 0 });
      }
      // Fern and bramble, thickest where the light gets in.
      for (let i = 0; i < 17; i++) {
        const q = at(-9.6 + i * 1.2 + r() * 0.7, BACK - 0.8 - r() * 4.6);
        const c = mul(mixc(C.teal, C.sage, r()), 0.5);
        const s = 0.55 + r() * 0.45;
        for (let j = 0; j < 7; j++) {
          const w = (j / 7) * 6.283 + r() * 0.5;
          q.strip([[0, 0.02, 0], [Math.cos(w) * s * 0.4, s * 0.62, Math.sin(w) * s * 0.3], [Math.cos(w) * s * 0.85, s * 0.66, Math.sin(w) * s * 0.6], [Math.cos(w) * s * 1.1, s * 0.42, Math.sin(w) * s * 0.75]], [0.03, 0.17, 0.13, 0.008], [-Math.sin(w), 0.1, Math.cos(w)], { c, mat: MAT.leaf });
        }
      }
      // Stumps, with what grows on stumps.
      for (const [x, z] of [[4.3, -4.7], [7.2, -5.6]]) {
        const q = at(x, z);
        q.tube([[0, 0, 0], [0, 0.15, 0], [0, 0.46, 0], [0, 0.47, 0]], [0.44, 0.33, 0.3, 0.27], { c: (_u, v) => (v > 0.9 ? mul(C.bone, 0.4) : bark), mat: MAT.wood, seg: 10 });
        for (let i = 0; i < 4; i++) q.ball([0.3 * Math.cos(i * 0.7 + 0.4), 0.14 + i * 0.075, 0.3 * Math.sin(i * 0.7 + 0.4)], [0.1, 0.025, 0.09], { c: mul(C.bone, 0.55), mat: MAT.skin, seg: 5 });
      }
      break;
    }
    case 'road': {
      // The River Road: which way, how far, and whose field it is not.
      const g = at(-5.7, BACK - 0.6, 0.12);
      g.tube([[0, -0.1, 0], [0.03, 2.25, 0]], [0.06, 0.05], { c: wood, mat: MAT.wood, seg: 7 });
      for (const [y, s, w] of [[2.02, 1, 0.52], [1.74, -1, 0.46], [1.46, 1, 0.4]]) {
        g.box([s * w * 0.72, y, 0.05], [w * 0.8, 0.095, 0.018], { c: mul(pale, 1.05), mat: MAT.script, g: 0.7 }, [1, 0, s * 0.12]);
        g.box([s * w * 1.5, y, 0.05 + s * 0.06], [0.07, 0.07, 0.018], { c: mul(pale, 1.05), mat: MAT.wood }, [0.7, 0.7, 0], [-0.7, 0.7, 0]);
      }
      const q = at(5.9, BACK - 0.5, -0.15);
      q.box([0, 0.27, 0], [0.2, 0.3, 0.1], { c: mul(stoneB, 0.75), mat: MAT.stone });
      q.tube([[0, 0.57, -0.1], [0, 0.57, 0.1]], [0.2], { c: mul(stoneB, 0.75), mat: MAT.stone, seg: 14 });
      q.box([0, 0.4, 0.105], [0.13, 0.09, 0.006], { c: mul(C.slate, 0.4), mat: MAT.script, g: 0.8 });
      drystone(-10.5, -6.0, -6.7, -7.0, 0.62);
      drystone(0.6, 10.4, -7.3, -6.7, 0.62);
      // A cart that did not get there.
      const c = at(0.4, -5.5, 0.18);
      c.box([0, 0.62, 0], [0.85, 0.05, 0.42], { c: wood, mat: MAT.wood }, [1, 0.13, 0]);
      c.box([0, 0.82, 0.42], [0.85, 0.15, 0.025], { c: wood, mat: MAT.wood }, [1, 0.13, 0]);
      for (const [wx, wy, lay] of [[-0.35, 0.42, 0], [0.98, 0.1, 1]]) {
        const p: P3[] = [];
        for (let i = 0; i <= 14; i++) p.push(lay ? [wx + Math.cos((i / 14) * 6.283) * 0.4, wy + 0.12 * Math.sin((i / 14) * 6.283 + 1), 0.7 + Math.sin((i / 14) * 6.283) * 0.4] : [wx + Math.cos((i / 14) * 6.283) * 0.42, wy + Math.sin((i / 14) * 6.283) * 0.42, 0.5]);
        c.tube(p, [0.035], { c: mul(wood, 1.2), mat: MAT.wood, seg: 5 }, false);
        for (let i = 0; i < 4; i++) c.rod([p[i * 1 + i], p[Math.min(14, i * 2 + 7)]], 0.018, { c: mul(wood, 1.1), mat: MAT.wood, seg: 4 });
      }
      break;
    }
    case 'shore':
    case 'island': {
      const downs = o.region === 'downs';
      // (A named place has its own thing standing here: landmarks.ts.)
      const great = o.landmark === 'greatkiln' || o.landmark === 'still' || o.landmark === 'shoal';
      const kind = r();
      if (great) void 0;
      else if (o.terrain === 'shore' || kind < 0.3) {
        // Nets on their poles.
        const g = at(0.1, BACK - 1.3);
        for (const x of [-1.7, 0, 1.7]) g.rod([[x, 0, 0], [x + 0.05, 1.7, 0]], 0.032, { c: wood, mat: MAT.wood });
        for (let i = 0; i < 9; i++) {
          const x = -1.65 + i * 0.41;
          g.rod([[x, 1.62 - 0.14 * Math.sin(((x + 1.7) % 1.7) / 1.7 * Math.PI), 0.02], [x + 0.2, 1.0, 0.05], [x + 0.05, 0.42 + r() * 0.15, 0.03]], 0.008, { c: pale, mat: MAT.cloth, seg: 3 });
          g.rod([[x + 0.36, 1.62 - 0.14 * Math.sin(((x + 2.06) % 1.7) / 1.7 * Math.PI), 0.02], [x + 0.16, 1.0, 0.05], [x + 0.3, 0.42 + r() * 0.15, 0.03]], 0.008, { c: pale, mat: MAT.cloth, seg: 3 });
        }
        g.rod([-1.7, -1.13, -0.57, 0, 0.57, 1.13, 1.7].map((x) => [x, 1.62 - 0.14 * Math.sin((((x + 1.7) % 1.7) / 1.7) * Math.PI), 0.02] as P3), 0.014, { c: pale, mat: MAT.cloth, seg: 4 });
      } else if (kind < 0.62) {
        // The top of somebody's hill: the hearth of the house that was on it, and the corner it stood in.
        const g = at(0.9, -7.6, 0.12, 0, 0.09);
        g.box([0, 1.0, 0], [0.62, 1.05, 0.36], { c: mul(stoneB, 0.62), mat: MAT.stone });
        g.box([0, 2.7, -0.04], [0.32, 0.75, 0.26], { c: mul(stoneB, 0.56), mat: MAT.stone });
        g.box([0, 3.48, -0.04], [0.39, 0.06, 0.33], { c: mul(stoneB, 0.7), mat: MAT.stone });
        g.box([0, 0.42, 0.355], [0.36, 0.42, 0.02], { c: [0.012, 0.012, 0.02], mat: MAT.stone, rim: 0 });
        g.box([0, 0.9, 0.4], [0.5, 0.06, 0.08], { c: wood, mat: MAT.wood });
        drystone(-3.4, 0.2, -8.2, -8.0, 1.0, mul(stoneB, 0.6));
        drystone(-3.5, -3.6, -8.1, -6.4, 0.7, mul(stoneB, 0.6));
        for (let i = 0; i < 6; i++) at(-2.6 + r() * 5, -6.6 - r(), r()).box([0, 0.08, 0], [0.18 + r() * 0.14, 0.09, 0.13], { c: mul(stoneB, 0.5 + r() * 0.2), mat: MAT.stone });
      } else {
        // Bare rock, coming up through the turf, and one tree that had the sense to grow on it.
        for (const [x, z, k] of [[-0.4, -9.4, 1.5], [1.7, -10.4, 1.15], [-2.3, -10.2, 0.95], [6.3, -11.5, 1.3]]) {
          const c = mul(mixc(C.dust, C.slate, 0.3 + r() * 0.4), 0.7);
          const q = r() * 6;
          at(x, z, 0, -0.15, 0.09).ball([0, k * 0.35, 0], [k * 1.15, k * 0.95, k * 0.8], { c: (_u, v) => mul(c, 1.25 - 0.8 * v), mat: MAT.stone, seg: 7 }, undefined, (n) => {
            const w = 0.86 + 0.2 * Math.sin(n[0] * 4.3 + q) * Math.sin(n[1] * 5.1 + q * 2) + 0.12 * Math.sin(n[2] * 7 + q);
            return [n[0] * w, n[1] * w, n[2] * w];
          });
        }
        tree(at(-0.9, -9.0, 0, 0.7, 0.09), 2.6 + r() * 0.6, 1.3);
      }
      if (!great && some(0.5)) {
        // A wreck's ribs, further down the tideline.
        const w = at(7.9, -8.6, 0.25, 0, 0.09);
        w.tube([[-2.4, 0.1, 0], [0, 0.02, 0], [2.6, 0.3, 0]], [0.12, 0.14, 0.09], { c: wood, mat: MAT.wood, seg: 7 });
        for (let i = 0; i < 8; i++) {
          const x = -2 + i * 0.56;
          const h = (1.15 - Math.abs(i - 3.5) * 0.12) * (r() < 0.25 ? 0.5 : 1);
          for (const s of [-1, 1]) w.tube([[x, 0.05, 0], [x, h * 0.35, s * 0.55], [x + 0.03, h, s * 0.62]], [0.065, 0.055, 0.03], { c: wood, mat: MAT.wood, seg: 5 });
        }
      }
      for (let i = 0; i < 6; i++) {
        const q = at(-8.6 + i * 3.1 + r(), BACK - 0.7 - r() * 3.4, r() * 3);
        if (i % 3 === 0) q.tube([[-0.7, 0.07, 0], [0, 0.1, 0.1], [0.75, 0.06, 0]], [0.05, 0.085, 0.02], { c: mul(C.bone, 0.42), mat: MAT.wood, seg: 6 });
        else q.ball([0, 0.08, 0], [0.24 + r() * 0.2, 0.16, 0.2], { c: mul(mixc(stoneB, C.slate, r()), 0.8), mat: MAT.stone, seg: 6 });
      }
      for (const x of [-7.4, -6.8]) {
        const p = at(x, BACK - 1.0, r());
        for (let i = 0; i < 5; i++) p.rod([[-0.24 + i * 0.12, 0, -0.17], [-0.24 + i * 0.12, 0.3, 0], [-0.24 + i * 0.12, 0, 0.17]], 0.012, { c: wood, mat: MAT.wood, seg: 4 });
        for (const [y, z] of [[0.05, -0.16], [0.3, 0], [0.05, 0.16]]) p.rod([[-0.26, y, z], [0.26, y, z]], 0.014, { c: wood, mat: MAT.wood, seg: 4 });
      }
      // The Downs walk into the sea with their stones still standing.
      if (downs) for (let i = 0; i < 7; i++) {
        const q = at(-8 + i * 2.7 + r(), -6 - i * 0.4 - r() * 4, r() - 0.5, 0, 0.085);
        const h = 0.8 + r() * 1.3;
        const l = (r() - 0.5) * 0.4;
        q.tube([[0, -0.1, 0], [l * 0.4, h * 0.5, 0], [l, h * 0.92, 0], [l, h, 0]], [[0.3, 0.18], [0.27, 0.16], [0.2, 0.12], [0.07, 0.05]], { c: mul(mixc(C.dust, C.bone, 0.2 + r() * 0.2), 0.75), mat: MAT.stone, seg: 8 });
      }
      if (flood) drownedRoof(-9.2, -13, 2.2, 0.3, true);
      break;
    }
    case 'sea':
      withy(-6.6, -6.4, 1.5, 1);
      withy(-1.4, -9.2, 1.4, 2);
      withy(-0.4, -13.5, 1.5, 1);
      withy(3.2, -19, 1.7, 2);
      hull(flood ? 13.4 : 1.3, -17, 2.0, -0.18, 0.2, 4.0, mul(C.slate, 0.5));
      sandbar(-7.8, -14.5, 2.5, 26, mul(mixc(C.brass, C.dust, 0.6), 0.45));
      if (flood) {
        // What the water came over: a ridge, a chimney, the top of somebody's elm.
        if (some(0.6)) drownedRoof(1.0, -11.5, 2.3, -0.25, some(0.6), 0.12);
        else {
          // A church, as far as it still goes up.
          const q = at(0.9, -12.5, 0.2, -0.3, 0.1);
          q.box([0, 0.75, 0], [0.55, 0.95, 0.5], { c: mul(wall, 0.9), mat: MAT.stone });
          q.box([0, 1.72, 0], [0.64, 0.06, 0.6], { c: mul(wall, 1.15), mat: MAT.stone });
          q.box([0, 1.2, 0.5], [0.15, 0.24, 0.02], { c: [0.015, 0.02, 0.035], mat: MAT.glass });
          q.tube([[0, 3.3, 0], [0, 1.78, 0]], [0.03, 0.82], { c: mul(C.plum, 0.5), mat: MAT.wood, seg: 4 });
          q.rod([[0, 3.25, 0], [0, 3.62, 0]], 0.022, { c: iron, mat: MAT.metal });
          q.rod([[-0.13, 3.5, 0], [0.13, 3.5, 0]], 0.02, { c: iron, mat: MAT.metal });
          drownedRoof(2.7, -12.7, 1.5, 0.1, false, -0.05);
        }
        const g = at(8.8, -11, 0, 0, 0.1);
        g.tube([[0, -0.3, 0], [0.1, 0.7, 0], [0.28, 1.5, 0]], [0.13, 0.09, 0.03], { c: wood, mat: MAT.wood, seg: 6 });
        for (let i = 0; i < 8; i++) {
          const y = 0.2 + r() * 1.1;
          const L = 0.5 + r() * 0.6;
          const s = i % 2 ? 1 : -1;
          g.tube([[0.1 * y, y, 0], [s * L * 0.6, y + L * 0.36, (r() - 0.5) * 0.4], [s * L, y + L * 0.85, (r() - 0.5) * 0.5]], [0.035, 0.02, 0.005], { c: wood, mat: MAT.wood, seg: 4 });
        }
      } else {
        // Before the water rose they still fished it.
        hull(-12.6, -22, 1.7, -0.15, -0.3, 3.2, mul(C.slate, 0.5));
        for (let i = 0; i < 6; i++) at(-3.6 + i * 0.75, -7.4 - i * 0.12).ball([0, 0.03, 0], [0.09, 0.075, 0.09], { c: mul(i % 2 ? C.brass : C.rose, 0.6), mat: MAT.wood, seg: 5 });
      }
      break;
    case 'shallows': {
      const vell = o.region === 'vell';
      const quire = o.region === 'quire';
      drownedRoof(0.4, -5.7, 2.0, 0.22, true, 0.02);
      if (!vell) drownedRoof(5.6, -12.5, 2.6, -0.2, false, 0.1);
      // Lamps with nobody to light them, up to their necks.
      for (const [x, z, l] of vell || quire ? [[-5.4, -4.6, 0.16], [2.1, -5.2, -0.1], [7.2, -5.6, 0.2]] : [[-5.4, -4.8, 0.2]]) {
        const g = at(x, z);
        g.rod([[0, -0.4, 0], [l, 1.25, 0], [l + 0.16, 1.36, 0], [l + 0.3, 1.27, 0]], 0.03, { c: mixc(iron, C.brass, 0.25), mat: MAT.metal });
        g.tube([[l + 0.3, 1.27, 0], [l + 0.3, 1.2, 0]], [0.02, 0.11], { c: mul(C.brass, 0.6), mat: MAT.metal, seg: 7 });
        g.ball([l + 0.3, 1.11, 0], [0.055, 0.085, 0.055], { c: [0.05, 0.07, 0.11], mat: MAT.glass, seg: 6 });
      }
      if (quire) for (let i = 0; i < 12; i++) {
        // The registers got out.
        const x = -8 + r() * 15;
        const z = -4 - r() * 6;
        at(x, z, r() * 3).box([0, 0.015, 0], [0.13, 0.006, 0.18], { c: mul(C.bone, 0.5), mat: MAT.paper, g: 0.7 }, [1, (r() - 0.5) * 0.12, 0]);
      }
      if (o.region === 'bellwold') {
        const g = at(-7, -9.5, 0, 0, 0.1);
        g.tube([[0.25, 0.95, 0], [0.2, 0.8, 0], [0.06, 0.3, 0], [0, -0.1, 0]], [0.1, 0.34, 0.5, 0.75], { c: mul(C.brass, 0.6), mat: MAT.metal, seg: 14 });
      }
      for (let i = 0; i < 4; i++) {
        const g = at(-7 + i * 4.3 + r(), -4.2 - r() * 3, r() * 2);
        g.box([0, 0.02, 0], [0.55, 0.018, 0.09], { c: mul(pale, 0.7), mat: MAT.wood }, [1, (r() - 0.5) * 0.06, 0]);
      }
      sandbar(8.6, -8.4, 1.7, 14, mul(mixc(C.brass, C.dust, 0.6), 0.4));
      break;
    }
    case 'reef': {
      // The orchard's rows, under it now: tips and fans of glass where the crowns break the water, in lines.
      for (let i = 0; i < 26; i++) {
        const row = i % 3;
        const x = -11 + Math.floor(i / 3) * 2.7 + r() * 0.8;
        const g = at(x, -8 - row * 3.4 - r(), 0, 0, 0.09 + row * 0.02);
        const c = mul(mixc(C.lilac, C.frost, r()), 0.5);
        const h = 0.35 + r() * 0.6;
        for (let j = 0; j < 5; j++) {
          const q = (j - 2) * 0.42 + (r() - 0.5) * 0.2;
          g.tube([[0, -0.15, 0], [Math.sin(q) * h * 0.6, Math.cos(q) * h * 0.55, 0], [Math.sin(q) * h * 0.9, Math.cos(q) * h * 1.15, 0]], [0.045, 0.028, 0.004], { c, mat: MAT.glass, seg: 4, glow: 0.05 }, false);
        }
      }
      sandbar(-5.6, -6.6, 1.5, 0, mul(mixc(C.lilac, C.dust, 0.5), 0.4));
      sandbar(6.8, -7.4, 1.9, 0, mul(mixc(C.lilac, C.dust, 0.5), 0.4));
      for (let i = 0; i < 10; i++) {
        const g = at((i < 5 ? -5.6 : 6.8) + (r() - 0.5) * 2, (i < 5 ? -6.5 : -7.3) + (r() - 0.5) * 0.3, r() * 3);
        g.ball([0, 0.16, 0], [0.09 + r() * 0.06, 0.06, 0.07], { c: mul(mixc(C.rose, C.frost, r()), 0.7), mat: MAT.glass, seg: 4, glow: 0.12 });
      }
      break;
    }
    case 'inksea': {
      // Something large that was once a ship, and what has washed up against it.
      const c = mul(mixc(C.slate, C.plum, 0.4), 0.34);
      const g = at(-6.2, -10.5, 0.3, 0, 0.1);
      g.tube([[-2.6, 0.9, 0], [-1.2, 0.15, 0], [1.4, 0.0, 0], [3, 0.5, 0]], [0.12, 0.16, 0.15, 0.08], { c, mat: MAT.wood, seg: 7 });
      for (let i = 0; i < 8; i++) {
        const x = -2.1 + i * 0.6;
        const h = 1.9 - Math.abs(i - 3) * 0.2 - (r() < 0.3 ? 0.8 : 0);
        for (const s of [-1, 1]) g.tube([[x, 0.1, 0], [x, h * 0.4, s * 0.75], [x + 0.1, h, s * 0.8]], [0.085, 0.07, 0.03], { c, mat: MAT.wood, seg: 5 });
      }
      g.rod([[0.3, 0, 0], [1.1, 3.5, 0.2]], 0.06, { c, mat: MAT.wood });
      g.rod([[0.1, 2.3, 0.1], [1.9, 2.75, 0.1]], 0.035, { c, mat: MAT.wood });
      // Name-stones, to the shoulder in it, and pages that will not sink.
      for (const [x, z, h, l] of [[4.4, -7.2, 0.75, 0.16], [8.7, -9.4, 0.95, -0.2], [1.3, -12.4, 0.8, 0.1], [9.6, -13.6, 1.1, 0.12]]) {
        const q = at(x, z, 0, 0, 0.09);
        q.box([0, h * 0.42, 0], [0.3, h * 0.5, 0.1], { c: mul(C.slate, 0.5), mat: MAT.stone }, [1, -l, 0], [l, 1, 0]);
        for (let i = 0; i < 3; i++) q.strip([[-0.2 + l * h * 0.5, h * (0.72 - i * 0.18), 0.108], [0.2 + l * h * 0.5, h * (0.72 - i * 0.18), 0.108]], 0.1, [0, 1, 0], { c: mul(C.lilac, 0.4), mat: MAT.script, glow: 0.05, rim: 0 });
      }
      for (let i = 0; i < 14; i++) at(-9 + r() * 18, -4 - r() * 9, r() * 3).box([0, 0.014, 0], [0.12, 0.005, 0.17], { c: mul(C.bone, 0.38), mat: MAT.paper, g: 0.7 }, [1, (r() - 0.5) * 0.12, 0]);
      break;
    }
    case 'edge':
      // Somebody marked the way this far. One line of posts, going out until there is nothing to stand them in.
      for (let i = 0; i < 9; i++) {
        const z = -5.4 - i * 1.9 - i * i * 0.32;
        const x = -1.2 + i * 0.36 + (r() - 0.5) * 0.2;
        const h = 1.15 + r() * 0.35;
        const l = (r() - 0.5) * 0.2;
        const g = at(x, z, 0, 0, 0.08 + i * 0.012);
        g.tube([[0, -0.4, 0], [l, h, 0]], [0.06, 0.05], { c: mul(C.dust, 0.55), mat: MAT.wood, seg: 6 });
        if (i % 3 === 0) {
          g.rod([[l, h - 0.05, 0], [l + 0.26, h + 0.05, 0]], 0.02, { c: iron, mat: MAT.metal });
          g.ball([l + 0.26, h - 0.09, 0], [0.06, 0.09, 0.06], { c: [0.06, 0.08, 0.12], mat: MAT.glass, seg: 6 });
        }
      }
      break;
  }

  /** A stone tower with its bells showing, a long way off. */
  function belfry(g: Fig, h: number, w: number): void {
    const c = mul(wall, 0.85);
    g.box([0, h * 0.36, 0], [w / 2, h * 0.36, w / 2], { c, mat: MAT.stone });
    for (const s of [-1, 1]) for (const q of [-1, 1]) g.box([s * w * 0.41, h * 0.84, q * w * 0.41], [w * 0.09, h * 0.12, w * 0.09], { c, mat: MAT.stone });
    g.box([0, h * 0.735, 0], [w * 0.57, 0.07, w * 0.57], { c: mul(c, 1.2), mat: MAT.stone });
    g.box([0, h * 0.965, 0], [w * 0.57, 0.08, w * 0.57], { c: mul(c, 1.2), mat: MAT.stone });
    g.tube([[0, h * 1.26, 0], [0, h * 0.98, 0]], [0.03, w * 0.74], { c: mul(C.plum, 0.5), mat: MAT.wood, seg: 4 });
    g.tube([[0, h * 0.94, 0], [0, h * 0.91, 0], [0, h * 0.83, 0], [0, h * 0.775, 0]], [0.05, w * 0.15, w * 0.2, w * 0.3], { c: mul(C.brass, 0.7), mat: MAT.metal, seg: 9 });
    g.box([0, h * 0.4, w / 2 + 0.01], [w * 0.08, h * 0.07, 0.01], { c: [0.02, 0.03, 0.05], mat: MAT.glass });
  }
}
