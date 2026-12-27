import { COLS, INK, Screen, glyphIndex, grainAt, toScript } from './render';
import { Cell, HAMLETS, INDOORS, PLACES, Terrain, WORLD_H, WORLD_W, cellAt, landHeight, riverC, riverHalf, vnoise2 } from './world';
import { light, written } from './written';
import { weather } from './weather';
import type { DayLight, Vista } from './backdrops';

/**
 * What you can see from where you stand. Every battle cell looks out one way across the real land:
 * for each column of the screen a ray is walked over the world's height map, and whatever it meets
 * (the ground, roofs, woods, glass trees, water, the light at the world's edge) is drawn at the size
 * and haze its distance gives it. The story's landmarks stand where they are on the map, so the
 * Great Kiln smokes on the skyline from the moor, the Ever-Bell stands on its crown from all over the
 * east, and in Act IV the Drowned Choir rises out of the sea ahead of every island that faces it.
 * Nothing here is chosen at random: two cells see different things because they are somewhere else.
 */

/** The eight ways a fight can look, as compass bearings (0 north, 90 east). */
export const FACINGS = [0, 45, 90, 135, 180, 225, 270, 315];
export const FACING_NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

const HALF = 80; // the screen's middle column
const TAN_HALF = 1; // a 90° field of view
const S = 300; // rows per unit of height at one cell's distance
const D_MAX = 48;
/** The camera turns a little right of the facing, so what a fight faces stands over the enemies, not behind the party. */
const TURN = 24;
/** Rows below the horizon that still belong to the view: the land lying flat ahead, behind the fighters. */
export const NEAR = 9;
/** The camera looks a little down: eye level sits this many rows above the ground line, so the land recedes all the way to the party's feet. */
const PITCH = 6;

const rad = (deg: number): number => (deg * Math.PI) / 180;

function hsh(a: number, b: number, c = 0): number {
  let h = (Math.floor(a) * 374761393 + Math.floor(b) * 668265263 + c * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const frac = (v: number): number => v - Math.floor(v);

// ------------------------------------------------------------------ the land, as a surface

const enum M {
  Sky = 0,
  Water,
  Ink,
  GlassWater,
  Street,
  Field,
  Moor,
  Salt,
  GlassGround,
  Marsh,
  Hill,
  Shore,
  Scorch,
  Rock,
  Edge,
  Roof,
  Canopy,
  Glass,
  Tank,
  Reeds,
  Stacks,
  Hedge,
  Ruin,
  Board,
}

const WATER_T: Partial<Record<Terrain, true>> = { river: true, canal: true, sea: true, shallows: true, glasscanal: true, reef: true, inksea: true };

const grids = new Map<number, Terrain[]>();
function terrainGrid(act: number): Terrain[] {
  const key = act >= 3 ? 3 : 1;
  let g = grids.get(key);
  if (!g) {
    g = [];
    for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) g.push(cellAt(x, y, key).terrain);
    grids.set(key, g);
  }
  return g;
}

interface Surface {
  /** The height of what the ray meets here, ground plus anything standing on it. */
  top: number;
  ground: number;
  mat: M;
  /** Which roof, tree or block this is, so each keeps its own lit windows and edges. */
  block: number;
}

/** The water's level: the river and the sea before the Flood, the drowned world's sea after it. */
const seaLevel = (act: number): number => (act >= 3 ? 0.55 : 0);

function groundMat(tr: Terrain, act: number): M {
  switch (tr) {
    case 'street':
    case 'quay':
    case 'tower':
    case 'cathedral':
    case 'stacks':
      return M.Street;
    case 'moor':
    case 'stones':
      return M.Moor;
    case 'saltpan':
    case 'brine':
      return M.Salt;
    case 'orchard':
      return M.GlassGround;
    case 'marsh':
    case 'stilts':
      return M.Marsh;
    case 'hill':
    case 'belltower':
      return M.Hill;
    case 'shore':
      return M.Shore;
    case 'kiln':
      return M.Scorch;
    case 'island':
      return act >= 3 ? M.Rock : M.Hill;
    case 'edge':
      return M.Edge;
    default:
      return M.Field;
  }
}

/** The land at a point, as the rays see it. */
function surface(x: number, y: number, act: number, grid: Terrain[], bare = false): Surface {
  const cx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(x)));
  const cy = Math.max(0, Math.min(WORLD_H - 1, Math.floor(y)));
  const tr = grid[cy * WORLD_W + cx];
  const sea = seaLevel(act);
  if (x >= 62) {
    // The Sea's Edge: a wall of light where the world stops being written.
    const top = sea + 0.16 + 0.04 * Math.sin(y * 1.7) + 0.025 * Math.sin(y * 4.3);
    return { top, ground: sea, mat: M.Edge, block: 0 };
  }
  let e = landHeight(x, y);
  let water = !!WATER_T[tr];
  if (act < 3) {
    if (Math.abs(y - riverC(x)) < riverHalf(x) && x < 60) water = true;
    if (tr === 'stilts' || tr === 'canal') water = water || hsh(x * 2, y * 2, 3) < 0.5;
  } else {
    if (tr === 'island') water = false;
    else water = water || e < sea;
    if (tr === 'island') e = Math.max(e, sea + 0.03);
  }
  if (water) {
    const mat = tr === 'inksea' ? M.Ink : tr === 'glasscanal' || tr === 'reef' ? M.GlassWater : M.Water;
    let top = sea;
    let smat = mat;
    let block = 0;
    // Things standing in the water: drowned roofs, glass spikes of the reef, stilt houses.
    if (tr === 'shallows' && act >= 3) {
      const bx = Math.floor(x * 3);
      const by = Math.floor(y * 3);
      const r = hsh(bx, by, 37);
      if (r > 0.55 && frac(x * 3) > 0.2 && frac(y * 3) > 0.2) {
        top = sea + 0.008 + (1 - Math.abs(frac(x * 3) - 0.6) * 2.4) * 0.02;
        smat = M.Ruin;
        block = bx * 7919 + by;
      }
    } else if (tr === 'reef') {
      const bx = Math.floor(x * 2);
      const by = Math.floor(y * 2);
      const r = Math.hypot(frac(x * 2) - 0.5, frac(y * 2) - 0.5);
      if (hsh(bx, by, 41) > 0.4 && r < 0.3) {
        top = sea + (1 - r / 0.3) * 0.05;
        smat = M.Glass;
        block = bx * 7919 + by;
      }
    } else if (tr === 'stilts' && act < 3) {
      const bx = Math.floor(x * 2);
      const by = Math.floor(y * 2);
      if (hsh(bx, by, 43) > 0.55 && frac(x * 2) > 0.25 && frac(x * 2) < 0.85 && frac(y * 2) > 0.3) {
        top = sea + 0.055;
        smat = M.Board;
        block = bx * 7919 + by;
      }
    }
    return { top, ground: sea, mat: smat, block };
  }
  e = Math.max(e, sea + 0.015);
  const g = groundMat(tr, act);
  let s = 0;
  let mat = g;
  let block = 0;
  if (bare) return { top: e, ground: e, mat, block };
  switch (tr) {
    case 'street':
    case 'quay':
    case 'tower':
    case 'cathedral': {
      // Vell: tall narrow houses in blocks, with lanes between.
      const bx = Math.floor(x * 3);
      const by = Math.floor(y * 3);
      const fx = frac(x * 3);
      const fy = frac(y * 3);
      const r = hsh(bx, by, 31);
      if (fx > 0.14 && fy > 0.14 && r > (tr === 'quay' ? 0.55 : 0.1)) {
        const peak = 1 - Math.abs(fx - 0.57) * 2.3;
        s = (tr === 'quay' ? 0.035 : 0.05) + r * 0.08 + Math.max(0, peak) * 0.025;
        mat = M.Roof;
        block = bx * 7919 + by;
      }
      break;
    }
    case 'hamlet':
    case 'belltower': {
      const bx = Math.floor(x * 2);
      const by = Math.floor(y * 2);
      const fx = frac(x * 2);
      const fy = frac(y * 2);
      const r = hsh(bx, by, 33);
      if (r > (tr === 'hamlet' ? 0.45 : 0.3) && fx > 0.2 && fx < 0.8 && fy > 0.25 && fy < 0.85) {
        s = 0.03 + (1 - Math.abs(fx - 0.5) * 3.3) * 0.015;
        mat = M.Roof;
        block = bx * 7919 + by;
      } else if (hsh(bx, by, 34) > 0.72 && Math.hypot(fx - 0.5, fy - 0.5) < 0.3) {
        s = 0.04 * (1 - Math.hypot(fx - 0.5, fy - 0.5) / 0.3) + 0.01;
        mat = M.Canopy;
        block = bx * 7919 + by;
      }
      break;
    }
    case 'woods': {
      const n = vnoise2(x * 4.2, y * 4.2, 41);
      if (n > 0.3) {
        s = 0.04 + n * 0.04;
        mat = M.Canopy;
        block = Math.floor(x * 4) * 7919 + Math.floor(y * 4);
      }
      break;
    }
    case 'fields':
    case 'road':
    case 'hill': {
      if (tr !== 'hill' && frac(y * 2) < 0.1 && hsh(Math.floor(x * 2), Math.floor(y * 2), 45) > 0.45) {
        s = 0.012;
        mat = M.Hedge;
      } else {
        const n = vnoise2(x * 6, y * 6, 43);
        if (n > (tr === 'hill' ? 0.84 : 0.78)) {
          s = 0.02 + (n - 0.78) * 0.3;
          mat = M.Canopy;
          block = Math.floor(x * 6) * 7919 + Math.floor(y * 6);
        }
      }
      break;
    }
    case 'orchard': {
      const bx = Math.floor(x * 2);
      const by = Math.floor(y * 2);
      const r = Math.hypot(frac(x * 2) - 0.5, frac(y * 2) - 0.5);
      if (hsh(bx, by, 47) > 0.3 && r < 0.32) {
        s = (1 - r / 0.32) * 0.09;
        mat = M.Glass;
        block = bx * 7919 + by;
      }
      break;
    }
    case 'stacks': {
      const bx = Math.floor(x * 2);
      const by = Math.floor(y * 2);
      if (frac(x * 2) > 0.12 && frac(y * 2) > 0.12) {
        s = 0.1 + hsh(bx, by, 49) * 0.07;
        mat = M.Stacks;
        block = bx * 7919 + by;
      }
      break;
    }
    case 'brine': {
      const bx = Math.floor(x * 3);
      const by = Math.floor(y * 3);
      if (hsh(bx, by, 51) > 0.45 && frac(x * 3) > 0.2 && frac(y * 3) > 0.2) {
        s = 0.025;
        mat = M.Tank;
        block = bx * 7919 + by;
      }
      break;
    }
    case 'saltpan': {
      const bx = Math.floor(x * 2);
      const by = Math.floor(y * 2);
      if (hsh(bx, by, 53) > 0.86 && frac(x * 2) > 0.3 && frac(y * 2) > 0.4) {
        s = 0.022;
        mat = M.Roof;
        block = bx * 7919 + by;
      }
      break;
    }
    case 'marsh': {
      if (vnoise2(x * 8, y * 8, 55) > 0.52) {
        s = 0.012;
        mat = M.Reeds;
      }
      break;
    }
  }
  return { top: e + s, ground: e, mat, block };
}

// ------------------------------------------------------------------ colours

type Look = [body: number, edge: number, edgeCh: string, tex: number, texCh: string];

function look(mat: M, l: DayLight): Look {
  const day = l === 'day' || l === 'dawn';
  switch (mat) {
    case M.Water:
      return day ? [INK.teal, INK.frost, '~', INK.frost, '~'] : [INK.panel, INK.slate, '~', INK.slate, '~'];
    case M.Ink:
      return [INK.ink, INK.rose, '~', INK.plum, '~'];
    case M.GlassWater:
      return day ? [INK.lilac, INK.frost, '~', INK.frost, '~'] : [INK.plum, INK.lilac, '~', INK.lilac, '~'];
    case M.Street:
      return day ? [INK.slate, INK.dust, '_', INK.dust, '.'] : [INK.panel, INK.slate, '_', INK.slate, '.'];
    case M.Field:
      return day ? [INK.sage, INK.teal, '"', INK.teal, ',.'] : [INK.panel, INK.slate, '"', INK.slate, ',.'];
    case M.Moor:
      return day ? [INK.plum, INK.rose, '"', INK.rose, '",'] : [INK.plum, INK.slate, '"', INK.slate, '",'];
    case M.Salt:
      return day ? [INK.paper, INK.bone, '-', INK.bone, '-_'] : [INK.dust, INK.bone, '-', INK.slate, '-_'];
    case M.GlassGround:
      return day ? [INK.lilac, INK.frost, "'", INK.frost, "'."] : [INK.plum, INK.lilac, "'", INK.lilac, "'."];
    case M.Marsh:
      return day ? [INK.teal, INK.sage, ',', INK.sage, ',|'] : [INK.panel, INK.teal, ',', INK.slate, ',|'];
    case M.Hill:
      return day ? [INK.teal, INK.sage, '"', INK.sage, '",'] : [INK.slate, INK.dust, '"', INK.panel, '",'];
    case M.Shore:
      return day ? [INK.bone, INK.brass, '.', INK.brass, '.~'] : [INK.slate, INK.dust, '.', INK.dust, '.'];
    case M.Scorch:
      return [INK.plum, INK.ember, '`', INK.ember, '.`'];
    case M.Rock:
      return day ? [INK.dust, INK.bone, 'n', INK.slate, '.,'] : [INK.slate, INK.dust, 'n', INK.panel, '.,'];
    case M.Edge:
      return [INK.lilac, INK.paper, '*', INK.bone, "*'."];
    case M.Roof:
      return day ? [INK.dust, INK.slate, '^', INK.slate, '#'] : [INK.panel, INK.dust, '^', INK.slate, '#'];
    case M.Canopy:
      return day ? [INK.teal, INK.sage, '&', INK.panel, '&o'] : [INK.panel, INK.teal, '&', INK.ink, '&o'];
    case M.Glass:
      return day ? [INK.frost, INK.paper, '^', INK.lilac, '*/'] : [INK.lilac, INK.frost, '^', INK.plum, '*/'];
    case M.Tank:
      return day ? [INK.teal, INK.frost, '_', INK.frost, 'o'] : [INK.slate, INK.teal, '_', INK.teal, 'o'];
    case M.Reeds:
      return day ? [INK.sage, INK.teal, '|', INK.teal, '|/'] : [INK.panel, INK.teal, '|', INK.slate, '|'];
    case M.Stacks:
      return day ? [INK.slate, INK.frost, '=', INK.dust, '|'] : [INK.panel, INK.frost, '=', INK.brass, '|'];
    case M.Hedge:
      return day ? [INK.teal, INK.sage, '"', INK.sage, '"'] : [INK.ink, INK.teal, '"', INK.panel, '"'];
    case M.Ruin:
      return day ? [INK.dust, INK.bone, '^', INK.slate, '#'] : [INK.slate, INK.dust, '^', INK.panel, '#'];
    case M.Board:
      return day ? [INK.brass, INK.bone, '_', INK.plum, '|'] : [INK.ink, INK.brass, '_', INK.brass, '|'];
    default:
      return [INK.ink, INK.ink, ' ', INK.ink, ' '];
  }
}

/** The colour of distance: what far land fades into, by the light and the weather. */
function hazeOf(v: Vista): { far: number; near: number } {
  const fog = v.outside.fog;
  if (fog > 0.35) return v.light === 'day' ? { far: INK.bone, near: INK.dust } : v.light === 'dawn' ? { far: INK.lilac, near: INK.dust } : { far: INK.slate, near: INK.panel };
  switch (v.light) {
    case 'day':
      return { far: INK.frost, near: INK.lilac };
    case 'dawn':
      return { far: INK.rose, near: INK.lilac };
    case 'dusk':
      return { far: INK.plum, near: INK.slate };
    default:
      return { far: INK.slate, near: INK.panel };
  }
}

/** The track the party is on, from under their feet to the horizon, in the material of the place. */
type Track = 'cobbles' | 'dirt' | 'trail' | 'dike' | 'glass' | 'boards' | 'sand' | null;
function trackOf(t: Terrain): Track {
  switch (t) {
    case 'street':
    case 'quay':
    case 'canal':
    case 'tower':
    case 'stacks':
      return 'cobbles';
    case 'fields':
    case 'road':
    case 'hamlet':
    case 'hill':
    case 'woods':
    case 'belltower':
      return 'dirt';
    case 'moor':
    case 'stones':
    case 'kiln':
      return 'trail';
    case 'saltpan':
    case 'brine':
      return 'dike';
    case 'orchard':
      return 'glass';
    case 'marsh':
    case 'stilts':
      return 'boards';
    case 'shore':
    case 'island':
      return 'sand';
    default:
      return null;
  }
}
/** Where the track runs: a little left of the middle, and how wide it is, in the world's units. */
const TRACK_LAT = -0.3;
const TRACK_HALF = 0.26;

/** Ground that takes marks laid out in the world. */
const GROUND_TEX = new Set<M>([M.Street, M.Field, M.Moor, M.Salt, M.GlassGround, M.Marsh, M.Hill, M.Shore, M.Scorch, M.Rock, M.Hedge]);

/**
 * A mark on the ground at a point of the world, or none. Laid on the land, so cobble seams, furrows
 * and salt dikes run back toward the horizon and spread apart as they come near.
 */
function groundMark(mat: M, wx: number, wy: number, z: number, l: DayLight): [string, number] | null {
  const day = l === 'day' || l === 'dawn';
  const fine = Math.max(0, 1 - z / 6);
  const f = (v: number): number => v - Math.floor(v);
  const n = hsh(Math.floor(wx * 23), Math.floor(wy * 23), 97);
  switch (mat) {
    case M.Street: {
      // Cobbles: courses across, joints staggered course by course.
      const row = Math.floor(wy * 7);
      if (f(wy * 7) < 0.22 * fine + 0.04) return ['_', day ? INK.dust : INK.slate];
      if (f(wx * 7 + (row % 2) * 0.5) < 0.12 * fine) return ['|', day ? INK.dust : INK.slate];
      return n < 0.04 ? ['.', INK.dust] : null;
    }
    case M.Field:
    case M.Hedge:
      // Furrows, and tufts between them.
      if (f(wx * 5) < 0.12 * fine + 0.02) return [',', day ? INK.teal : INK.slate];
      return n < 0.07 ? ['"', day ? INK.teal : INK.panel] : null;
    case M.Hill:
      return n < 0.1 ? ['"', day ? INK.sage : INK.dust] : n < 0.13 ? [',', INK.teal] : null;
    case M.Moor:
      // Heather in clumps, and the odd stone.
      if (n < 0.12) return ['"', day ? INK.rose : INK.slate];
      return n > 0.985 ? ['o', INK.dust] : null;
    case M.Salt:
      // The pans, ruled into squares by their dikes.
      if (f(wx * 3) < 0.06 + 0.06 * fine || f(wy * 3) < 0.06 + 0.06 * fine) return ['=', day ? INK.dust : INK.slate];
      return n < 0.06 ? ['.', INK.paper] : null;
    case M.GlassGround:
      return n < 0.08 ? [n < 0.04 ? '/' : '\\', INK.frost] : n > 0.98 ? ['*', INK.paper] : null;
    case M.Marsh:
      return n < 0.14 ? ['|', day ? INK.sage : INK.teal] : n < 0.2 ? ['~', INK.slate] : null;
    case M.Shore:
      if (f(wy * 2 + Math.sin(wx * 3) * 0.2) < 0.05 + 0.05 * fine) return ['~', INK.bone];
      return n < 0.07 ? ['.', INK.brass] : null;
    case M.Scorch:
      return n < 0.1 ? ['`', n < 0.04 ? INK.ember : INK.slate] : null;
    case M.Rock:
      return n < 0.06 ? ['/', INK.slate] : n < 0.1 ? ['.', INK.dust] : null;
  }
  return null;
}

/** The look of the track at a point on it: lat across it, fwd along it. */
function trackLook(track: Exclude<Track, null>, lat: number, fwd: number, z: number, l: DayLight): [string, number, number] {
  const day = l === 'day' || l === 'dawn';
  const f = (v: number): number => v - Math.floor(v);
  const edge = Math.abs(lat) > TRACK_HALF - 0.025 - z * 0.002;
  const fine = z < 5;
  switch (track) {
    case 'cobbles': {
      if (edge) return ['|', INK.bone, day ? INK.slate : INK.dust];
      const course = Math.floor(fwd * 9);
      if (fine && f(fwd * 9) < 0.25) return ['_', day ? INK.bone : INK.dust, day ? INK.dust : INK.slate];
      if (fine && f(lat * 14 + (course % 2) * 0.5) < 0.14) return ['|', day ? INK.bone : INK.dust, day ? INK.dust : INK.slate];
      return [' ', INK.dust, day ? INK.dust : INK.slate];
    }
    case 'dirt': {
      const rut = Math.abs(Math.abs(lat) - 0.07) < 0.012 + z * 0.003;
      if (rut) return ['=', day ? INK.plum : INK.ink, day ? INK.brass : INK.plum];
      if (edge) return ['"', day ? INK.teal : INK.slate, day ? INK.brass : INK.plum];
      return [hsh(Math.floor(lat * 40), Math.floor(fwd * 30), 5) < 0.06 ? '.' : ' ', INK.plum, day ? INK.brass : INK.plum];
    }
    case 'trail':
      if (edge) return ['"', day ? INK.rose : INK.dust, day ? INK.plum : INK.slate];
      return [hsh(Math.floor(lat * 40), Math.floor(fwd * 30), 6) < 0.1 ? '.' : ' ', INK.bone, day ? INK.dust : INK.slate];
    case 'dike':
      if (edge) return ['=', INK.bone, day ? INK.slate : INK.panel];
      return [f(fwd * 6) < 0.2 && fine ? '-' : ' ', INK.bone, day ? INK.dust : INK.slate];
    case 'glass':
      if (edge) return ['|', INK.frost, INK.lilac];
      return [hsh(Math.floor(lat * 30), Math.floor(fwd * 20), 7) < 0.1 ? '*' : ' ', INK.paper, day ? INK.frost : INK.lilac];
    case 'boards':
      // Planks across the boardwalk, closer together as they go away.
      if (fine && f(fwd * 12) < 0.3) return ['=', day ? INK.plum : INK.ink, INK.brass];
      return [edge ? '|' : ' ', INK.plum, day ? INK.brass : INK.plum];
    case 'sand':
      return [hsh(Math.floor(lat * 40), Math.floor(fwd * 30), 8) < 0.08 ? '.' : ' ', INK.brass, day ? INK.bone : INK.slate];
  }
}

/** Which band of distance a point is in: 0 near, 1 middle, 2 far, 3 farthest. */
function bandOf(z: number, dView: number): number {
  return z < Math.max(4, dView * 0.16) ? 0 : z < dView * 0.36 ? 1 : z < dView * 0.66 ? 2 : 3;
}

/** The middle distance: most land goes one step into the haze; pale land keeps a little of itself. */
function midOf(mat: M, l: DayLight, haze: { far: number; near: number }): number {
  const day = l === 'day' || l === 'dawn';
  switch (mat) {
    case M.Salt:
      return day ? INK.bone : INK.dust;
    case M.Glass:
    case M.GlassGround:
      return day ? INK.frost : INK.lilac;
    case M.Moor:
    case M.Scorch:
      return INK.plum;
    case M.Field:
    case M.Hill:
    case M.Canopy:
    case M.Hedge:
    case M.Marsh:
      return day ? INK.teal : INK.panel;
    case M.Shore:
      return day ? INK.bone : INK.slate;
    default:
      return day ? INK.dust : haze.near;
  }
}

/** A rim one step lighter than the land it edges, catching the sky. */
function rimOf(bg: number, l: DayLight): number {
  const up: Partial<Record<number, number>> = { [INK.ink]: INK.slate, [INK.panel]: INK.slate, [INK.slate]: INK.dust, [INK.dust]: INK.lilac, [INK.plum]: INK.rose, [INK.teal]: INK.sage, [INK.lilac]: INK.frost, [INK.sage]: INK.bone, [INK.frost]: INK.paper, [INK.rose]: INK.gold, [INK.bone]: INK.paper };
  return up[bg] ?? (l === 'day' ? INK.paper : INK.dust);
}

/** Water far off takes the colour of the sky low down. */
function waterSheen(l: DayLight): number {
  return l === 'day' ? INK.frost : l === 'dawn' ? INK.rose : l === 'dusk' ? INK.plum : INK.slate;
}

/** How far you can see: a long way on a clear day, a few cells in fog. */
export function viewDistance(v: Vista): number {
  const o = v.outside;
  return Math.max(6, D_MAX * (1 - o.fog * 0.85) * (1 - o.rain * 0.35) * (v.light === 'night' ? 0.8 : 1));
}

// ------------------------------------------------------------------ landmarks

interface Mark {
  x: number;
  y: number;
  /** How high it stands above its ground, and how wide it is, in the world's units. */
  h: number;
  w: number;
  kind: string;
  /** How much a fight would rather look toward it. */
  pull: number;
  seed: number;
}

const marks = new Map<number, Mark[]>();
function marksFor(act: number): Mark[] {
  const key = act >= 4 ? 4 : act >= 3 ? 3 : 1;
  const hit = marks.get(key);
  if (hit) return hit;
  const flood = key >= 3;
  const out: Mark[] = [];
  const at = (id: string): [number, number] => [PLACES[id].x + 0.5, PLACES[id].y + 0.5];
  const add = (id: string, kind: string, h: number, w: number, pull: number): void => {
    const [x, y] = at(id);
    out.push({ x, y, h, w, kind, pull, seed: Math.floor(hsh(x * 7, y * 7, 9) * 1e6) });
  };
  if (!flood) {
    add('clock', 'clock', 0.3, 0.55, 2.5);
    add('court', 'court', 0.22, 1.3, 2);
    add('hall', 'hall', 0.12, 0.9, 0.6);
    add('tollhouse', 'tollhouse', 0.16, 0.7, 1);
    add('watchtower', 'watchtower', 0.16, 0.3, 1.5);
    add('stacks', 'stacks', 0.2, 1.8, 1.5);
    add('everbell', 'everbell', 0.24, 1, 3);
    add('motherpane', 'motherpane', 0.36, 1.5, 3);
    add('saltmere', 'pump', 0.16, 0.4, 0.8);
  } else {
    add('everbell', 'shoal', 0.05, 1.2, 1.2);
    add('motherpane', 'motherpane', 0.36, 1.3, 2.2);
    add('clock', 'spireWreck', 0.1, 0.4, 1.4);
  }
  add('greatkiln', 'kiln', 0.12, 1.1, 3);
  if (key >= 4) add('choir', 'choir', 0.32, 2.4, 5);
  add('still', 'still', 0.04, 1.4, 0.8);
  // The many: bell towers, standing stones, hamlet spires, brine chimneys, Vell's spires.
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const c = cellAt(x, y, key);
      const r = hsh(x, y, 61);
      const px = x + 0.25 + hsh(x, y, 62) * 0.5;
      const py = y + 0.25 + hsh(x, y, 63) * 0.5;
      const seed = Math.floor(r * 1e6);
      if (c.landmark) continue;
      if (c.terrain === 'belltower' && !flood) out.push({ x: px, y: py, h: 0.08 + r * 0.06, w: 0.12, kind: 'bell', pull: 0.12, seed });
      else if (c.region === 'bellwold' && flood && (c.terrain === 'island' || c.terrain === 'shallows') && r > 0.4) out.push({ x: px, y: py, h: 0.05 + r * 0.05, w: 0.12, kind: 'shard', pull: 0.1, seed });
      else if (c.terrain === 'stones') out.push({ x: px, y: py, h: 0.035, w: 0.5, kind: 'stones', pull: 0.15, seed });
      else if (c.terrain === 'brine' && r > 0.3) out.push({ x: px, y: py, h: 0.07, w: 0.08, kind: 'chimney', pull: 0.1, seed });
      else if (!flood && (c.terrain === 'street' || c.terrain === 'quay') && r > 0.9) out.push({ x: px, y: py, h: 0.2 + r * 0.06, w: 0.07, kind: 'spire', pull: 0.3, seed });
      else if (!flood && c.region === 'downs' && c.terrain === 'moor' && r > 0.93) out.push({ x: px, y: py, h: 0.05, w: 0.3, kind: 'barrow', pull: 0.1, seed });
    }
  }
  for (const hm of HAMLETS) {
    if (flood && landHeight(hm.x, hm.y) < 0.55) continue;
    out.push({ x: hm.x, y: hm.y, h: 0.11, w: 0.1, kind: 'church', pull: 0.5, seed: Math.floor(hsh(hm.x, hm.y, 64) * 1e6) });
  }
  marks.set(key, out);
  return out;
}

/**
 * The things standing close by, in this cell and the cells around it, by terrain: lamp posts and
 * bollards on the quays, standing stones on the moor, glass trees, salt cones, tanks, reeds, stilts,
 * cottages, fence posts, rocks. Each stands at its own place on the land, so they recede in rows.
 */
function nearMarks(cell: Cell, act: number): Mark[] {
  const out: Mark[] = [];
  const flood = act >= 3;
  for (let y = cell.y - 4; y <= cell.y + 4; y++) {
    for (let x = cell.x - 4; x <= cell.x + 4; x++) {
      if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H) continue;
      const c = cellAt(x, y, flood ? 3 : 1);
      if (c.landmark && c !== cell) continue;
      const add = (n: number, kind: string, h: number, w: number): void => {
        for (let i = 0; i < n; i++) {
          const r = hsh(x * 13 + i, y * 7, 131);
          out.push({ x: x + 0.12 + hsh(x, y, 140 + i) * 0.76, y: y + 0.12 + hsh(x, y, 150 + i) * 0.76, h: h * (0.8 + r * 0.4), w, kind, pull: 0, seed: Math.floor(r * 1e6) });
        }
      };
      switch (c.terrain) {
        case 'street':
          add(2, 'post', 0.085, 0.05);
          break;
        case 'quay':
        case 'canal':
          add(1, 'post', 0.085, 0.05);
          add(3, 'bollard', 0.022, 0.06);
          break;
        case 'moor':
          if (hsh(x, y, 160) > 0.6) add(1, 'stone', 0.035, 0.08);
          break;
        case 'stones':
          add(3, 'stone', 0.04, 0.09);
          break;
        case 'orchard':
          add(2, 'gtree', 0.075, 0.3);
          break;
        case 'reef':
          add(2, 'spike', 0.035, 0.12);
          break;
        case 'saltpan':
          add(2, 'cone', 0.016, 0.12);
          break;
        case 'brine':
          add(1, 'tank', 0.03, 0.3);
          break;
        case 'marsh':
          add(3, 'reeds', 0.018, 0.12);
          break;
        case 'stilts':
          add(2, 'stilt', 0.05, 0.25);
          break;
        case 'fields':
        case 'road':
          add(2, 'fence', 0.014, 0.03);
          if (hsh(x, y, 161) > 0.7) add(1, 'tree', 0.06, 0.25);
          break;
        case 'woods':
          add(3, 'tree', 0.07, 0.25);
          break;
        case 'hamlet':
          add(1, 'cottage', 0.04, 0.35);
          add(2, 'fence', 0.014, 0.03);
          break;
        case 'hill':
        case 'belltower':
          if (hsh(x, y, 162) > 0.5) add(1, 'tree', 0.05, 0.22);
          break;
        case 'shore':
        case 'island':
          add(2, 'rock', 0.018, 0.14);
          break;
        case 'shallows':
          if (c.region === 'vell' || hsh(x, y, 163) > 0.7) add(1, 'post', 0.04, 0.05);
          break;
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------ which way a fight looks

const facingCache = new Map<string, number>();

/** The way a fight in this cell looks: toward what is worth seeing from here, a little toward the sea. */
export function facingOf(cell: Cell, act: number): number {
  const key = `${cell.x},${cell.y},${act}`;
  const hit = facingCache.get(key);
  if (hit !== undefined) return hit;
  const grid = terrainGrid(act);
  const ex = cell.x + 0.5;
  const ey = cell.y + 0.5;
  const eye = surface(ex, ey, act, grid).ground + 0.05;
  let best = 2;
  let bestScore = -1e9;
  for (let i = 0; i < 8; i++) {
    const b = rad(FACINGS[i]);
    const fx = Math.sin(b);
    const fy = -Math.cos(b);
    let score = 0.18 * Math.cos(b - Math.PI / 2) + (hsh(cell.x, cell.y, 70 + i) - 0.5) * 0.3;
    for (const m of marksFor(act)) {
      const dx = m.x - ex;
      const dy = m.y - ey;
      const z = dx * fx + dy * fy;
      if (z < 1.2) continue;
      const side = Math.abs(-dx * fy + dy * fx);
      if (side > z * 0.75) continue;
      score += (m.pull * (1 - side / (z * 0.75))) / (1 + z / 14);
    }
    // A view down over lower land, or out over water, is worth facing.
    let drop = 0;
    let wet = 0;
    for (let k = 3; k <= 12; k += 3) {
      const sf = surface(ex + fx * k, ey + fy * k, act, grid);
      drop += Math.max(0, eye - sf.top);
      if (sf.ground <= seaLevel(act) + 0.001) wet++;
    }
    score += drop * 1.5 + wet * 0.08;
    // Never stare into a wall: a house or a hill right in front blocks the view.
    const wall = surface(ex + fx * 1.5, ey + fy * 1.5, act, grid);
    if (wall.top - eye > 0.08) score -= 0.6;
    if (ex + fx * 6 < 0 || ex + fx * 6 > WORLD_W || ey + fy * 6 < 0 || ey + fy * 6 > WORLD_H) score -= 0.8;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  facingCache.set(key, best);
  return best;
}

// ------------------------------------------------------------------ the view, drawn once and kept

export interface Pano {
  key: string;
  /** Eye level on the screen: lower when standing in a valley, higher when looking down from a hill. */
  horizon: number;
  hz: number;
  g: Uint16Array;
  fg: Uint8Array;
  bg: Uint8Array;
  depth: Float32Array;
  /** Water cells that catch the light, lit windows, smoke, fires, turning blades. */
  glints: number[];
  lamps: number[];
  smoke: Array<[x: number, y: number, size: number]>;
  fires: Array<[x: number, y: number, size: number]>;
  blades: Array<[x: number, y: number, size: number]>;
  blooms: [number, number] | null;
  ink: [number, number] | null;
  facing: number;
}

const panos: Pano[] = [];

/** Whether this cell's fights have a view at all: indoors they do not. */
export function hasView(cell: Cell): boolean {
  // Quire's halls stand open to the sky once the Flood has taken their roofs.
  if (cell.landmark && INDOORS.includes(cell.landmark)) return cell.terrain === 'shallows' && (cell.landmark === 'stacks' || cell.landmark === 'lanternroom');
  return cell.terrain !== 'cathedral' && cell.terrain !== 'tower';
}

/** The facing used by a vista: its own if it asks for one, otherwise the cell's own way. */
export const facingFor = (v: Vista): number => v.facing ?? facingOf(v.cell, v.act);

function build(v: Vista, hz: number): Pano {
  const facing = facingFor(v);
  const key = `${v.cell.x},${v.cell.y},${v.act},${v.light},${Math.round(v.outside.fog * 5)},${Math.round(v.outside.rain * 3)},${facing},${hz}`;
  const N = COLS * (hz + NEAR);
  const p: Pano = {
    key,
    horizon: hz,
    hz,
    g: new Uint16Array(N),
    fg: new Uint8Array(N),
    bg: new Uint8Array(N).fill(255),
    depth: new Float32Array(N).fill(Infinity),
    glints: [],
    lamps: [],
    smoke: [],
    fires: [],
    blades: [],
    blooms: null,
    ink: null,
    facing,
  };
  const act = v.act;
  const grid = terrainGrid(act);
  const b = rad(FACINGS[facing] + TURN);
  const fx = Math.sin(b);
  const fy = -Math.cos(b);
  // Stand a little back from the middle of the cell, so the cell itself is the ground underfoot.
  const ex = v.cell.x + 0.5 - fx * 0.9;
  const ey = v.cell.y + 0.5 - fy * 0.9;
  const under = surface(ex, ey, act, grid);
  const onWater = under.ground <= seaLevel(act) + 0.001;
  const eye = (onWater ? seaLevel(act) : under.ground) + 0.05;
  const dView = viewDistance(v);
  const haze = hazeOf(v);
  const night = v.light === 'night' || v.light === 'dusk';

  // Eye level: if the land falls away in front, look down at it, so the valley is in the picture.
  const drops: number[] = [];
  for (let c = 8; c < COLS; c += 16) {
    const a = Math.atan(((c - HALF) / HALF) * TAN_HALF);
    const sf = surface(ex + Math.sin(b + a) * 5, ey - Math.cos(b + a) * 5, act, grid);
    drops.push(((eye - sf.ground) * S) / (5 * Math.cos(a)));
  }
  drops.sort((m, n) => m - n);
  const horizon = Math.round(hz - PITCH - Math.max(0, Math.min(10, drops[Math.floor(drops.length / 2)] - 8)));
  p.horizon = horizon;

  const steps: number[] = [];
  for (let d = 0.3; d < Math.min(D_MAX, dView * 1.15); d *= 1.03) steps.push(d);
  const mats = new Uint8Array(N);
  const blocks = new Int32Array(N);
  // Where on the land each cell of the picture is, for textures laid in the world, not on the screen.
  const wxs = new Float32Array(N);
  const wys = new Float32Array(N);
  const edge = new Uint8Array(N);
  let edgeMin = COLS;
  let edgeMax = -1;
  let inkMin = COLS;
  let inkMax = -1;

  for (let c = 0; c < COLS; c++) {
    const a = Math.atan(((c + 0.5 - HALF) / HALF) * TAN_HALF);
    const dx = Math.sin(b + a);
    const dy = -Math.cos(b + a);
    const ca = Math.cos(a);
    let ymin = hz + NEAR; // rows below this belong to the ground underfoot
    for (const d of steps) {
      const x = ex + dx * d;
      const y = ey + dy * d;
      if (x < -0.5 || y < -0.5 || x > WORLD_W + 0.5 || y > WORLD_H + 0.5) break;
      const own = Math.floor(x) === v.cell.x && Math.floor(y) === v.cell.y;
      const sf = surface(x, y, act, grid, own || d < 2.2);
      const z = d * ca;
      const top = Math.floor(horizon + ((eye - sf.top) * S) / z);
      if (top >= ymin) continue;
      const from = Math.max(3, top);
      for (let r = from; r < ymin; r++) {
        const i = r * COLS + c;
        mats[i] = sf.mat;
        blocks[i] = sf.block;
        p.depth[i] = z;
        wxs[i] = x;
        wys[i] = y;
        // A rim only where something stands up off the land, not on every row of flat ground.
        edge[i] = r === top && (ymin - top >= 2 || sf.top - sf.ground > 0.005) ? 1 : 0;
      }
      if (sf.mat === M.Edge) {
        edgeMin = Math.min(edgeMin, c);
        edgeMax = Math.max(edgeMax, c);
      }
      if (sf.mat === M.Ink) {
        inkMin = Math.min(inkMin, c);
        inkMax = Math.max(inkMax, c);
      }
      ymin = from;
      if (ymin <= 3) break;
    }
  }
  if (edgeMax >= 0) p.blooms = [edgeMin, edgeMax];
  if (inkMax >= 0 && inkMax - inkMin > 6) p.ink = [inkMin, inkMax];

  // Paint in flat bands of distance: near in the land's own colours, then each band a step further
  // into the haze. Water keeps the sky's colour all the way out, so rivers and the sea shine.
  const lit = v.act === 1 && v.cell.region === 'vell' ? 0.14 : 0.4;
  const sheen = waterSheen(v.light);
  const track = trackOf(v.cell.terrain);
  const rxv = Math.cos(b);
  const ryv = Math.sin(b);
  for (let r = 3; r < hz + NEAR; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      const mat = mats[i] as M;
      if (mat === M.Sky) continue;
      const z = p.depth[i];
      const band = bandOf(z, dView);
      const [body, edgeInk, edgeCh, tex, texCh] = look(mat, v.light);
      const isWater = mat === M.Water || mat === M.GlassWater || mat === M.Ink;
      const glow = mat === M.Edge;
      const blk = blocks[i];
      let bg: number;
      if (glow) bg = band <= 1 ? (grainAt(c >> 2, r) < 0.3 ? INK.paper : INK.lilac) : band === 2 ? (grainAt(c >> 2, r) < 0.12 ? INK.frost : INK.lilac) : v.light === 'day' ? INK.frost : INK.lilac;
      else if (isWater) bg = mat === M.Ink ? INK.ink : mat === M.GlassWater ? (band < 2 ? body : sheen) : band === 0 ? body : sheen;
      else bg = band === 0 ? body : band === 1 ? midOf(mat, v.light, haze) : band === 2 ? haze.near : haze.far;
      p.bg[i] = bg;
      const rim = edge[i] && !isWater;
      // The track: laid on the land in front of the party, so it narrows away to the horizon.
      if (track && r >= horizon && !rim && GROUND_TEX.has(mat) && z < 14) {
        const dx = wxs[i] - ex;
        const dy = wys[i] - ey;
        const lat = dx * rxv + dy * ryv - TRACK_LAT;
        const fwd = dx * fx + dy * fy;
        if (Math.abs(lat) < TRACK_HALF && fwd > 0.3) {
          const tk = trackLook(track, lat, fwd, z, v.light);
          p.bg[i] = band >= 2 ? haze.near : tk[2];
          p.g[i] = glyphIndex(tk[0]);
          p.fg[i] = tk[1];
          continue;
        }
      }
      if (rim && band <= 1) {
        let ch = edgeCh;
        if (mat === M.Roof || mat === M.Ruin || mat === M.Glass || mat === M.Stacks || mat === M.Board) {
          const left = c > 0 && mats[i - 1] === mat && blocks[i - 1] === blk;
          const right = c < COLS - 1 && mats[i + 1] === mat && blocks[i + 1] === blk;
          const upL = c > 0 && r > 3 && mats[i - COLS - 1] === mat && blocks[i - COLS - 1] === blk;
          const upR = c < COLS - 1 && r > 3 && mats[i - COLS + 1] === mat && blocks[i - COLS + 1] === blk;
          if (mat === M.Stacks) ch = left && right ? '=' : '|';
          else ch = upR && !upL ? '/' : upL && !upR ? '\\' : left && right ? '_' : edgeCh;
        } else if (mat === M.Canopy) ch = band === 0 ? (hsh(c, r, blk) > 0.5 ? '&' : 'o') : '.';
        else if (band === 1 && mat !== M.Salt) ch = hsh(c, r, 7) > 0.6 ? edgeCh : ' ';
        p.g[i] = glyphIndex(ch);
        p.fg[i] = band === 0 ? edgeInk : rimOf(bg, v.light);
      } else if (rim) {
        // Far ridges: no marks, only a thin lit rim along the top so each ridge stands off the next.
        p.g[i] = glyphIndex(band === 2 ? '_' : ' ');
        p.fg[i] = rimOf(bg, v.light);
      } else if (glow) {
        const q = hsh(c, r, 80);
        if (q > (band <= 1 ? 0.86 : 0.95)) {
          p.g[i] = glyphIndex(texCh[Math.floor(q * 97) % texCh.length]);
          p.fg[i] = q > 0.95 ? INK.paper : tex;
        }
      } else if (band === 0 && !isWater && GROUND_TEX.has(mat) && z < 7) {
        // Near ground: marks laid out on the land itself, so their lines run back to the horizon.
        const g = groundMark(mat, wxs[i], wys[i], z, v.light);
        if (g) {
          p.g[i] = glyphIndex(g[0]);
          p.fg[i] = g[1];
        }
      } else if (band <= 1 && !isWater) {
        const q = hsh(c * 3 + blk, r, mat);
        const dens = (mat === M.Roof || mat === M.Stacks ? 0.3 : 0.1) * (band === 0 ? 1 : 0.35);
        if (q < dens) {
          p.g[i] = glyphIndex(texCh[Math.floor(q * 997) % texCh.length]);
          p.fg[i] = band === 0 ? tex : rimOf(bg, v.light);
        }
      }
      // Lit windows in the dark: few in Vell the night its lamps went out, more elsewhere.
      if (night && !rim && band <= 2 && (mat === M.Roof || mat === M.Stacks || mat === M.Board) && (c + (blk & 3)) % 3 === 0 && r % 2 === 0 && hsh(blk, r, 90 + c) < (mat === M.Stacks ? 0.25 : lit)) {
        p.g[i] = glyphIndex(band === 0 ? ':' : '.');
        p.fg[i] = INK.gold;
        if (band === 0) p.bg[i] = INK.brass;
        p.lamps.push(i);
      }
      if (isWater && band <= 2 && hsh(c, r, 91) < (z < 4 ? 0.35 : 0.2)) p.glints.push(i);
    }
  }

  // The landmarks, far to near, each kept behind whatever stands in front of it.
  const ms: Array<[Mark, number, number]> = [];
  // Along the track's edges: whatever lines a way in this place, receding in two rows.
  const lining: Record<string, [string, number, number]> = {
    cobbles: ['post', 0.085, 0.05],
    dirt: ['fence', 0.016, 0.03],
    trail: ['stone', 0.03, 0.07],
    dike: ['cone', 0.018, 0.12],
    glass: ['gtree', 0.06, 0.25],
    boards: ['reeds', 0.02, 0.1],
    sand: ['rock', 0.014, 0.1],
  };
  const edges: Mark[] = [];
  const tr = trackOf(v.cell.terrain);
  if (tr) {
    const [kind, mh, mw] = lining[tr];
    const rxv = Math.cos(b);
    const ryv = Math.sin(b);
    const gap = kind === 'post' ? 1.6 : kind === 'fence' ? 0.7 : 1.1;
    for (let z = 0.9; z < 12; z += gap * (1 + z * 0.04)) {
      for (const side of [-1, 1]) {
        const lat = TRACK_LAT + side * (TRACK_HALF + 0.04 + (kind === 'gtree' ? 0.18 : 0));
        const x = ex + fx * z + rxv * lat;
        const y = ey + fy * z + ryv * lat;
        const sf = surface(x, y, act, grid, true);
        if (sf.ground <= seaLevel(act) + 0.001) continue;
        edges.push({ x, y, h: mh, w: mw, kind, pull: 0, seed: Math.floor(hsh(Math.round(z * 10), side, 17) * 1e6) });
      }
    }
  }
  for (const m of [...marksFor(act), ...nearMarks(v.cell, act), ...edges]) {
    const dx = m.x - ex;
    const dy = m.y - ey;
    const z = dx * fx + dy * fy;
    if (m.pull === 0 && (z < 0.55 || z > 9)) continue;
    if (m.pull === 0 && tr && !edges.includes(m)) {
      const lat = -dx * fy + dy * fx - TRACK_LAT;
      if (Math.abs(lat) < TRACK_HALF + 0.08) continue;
    }
    // Nothing stands beyond where the land is drawn: no landmark floats in an empty sky.
    if ((m.pull > 0 && z < 2.4) || z > Math.min(D_MAX, dView * 1.1)) continue;
    if (m.pull > 0 && Math.floor(m.x) === v.cell.x && Math.floor(m.y) === v.cell.y) continue;
    const side = -dx * fy + dy * fx;
    const col = HALF + (HALF * (side / z)) / TAN_HALF;
    // (screen x grows to the right; the right of the view is clockwise of the facing)
    if (col < -m.w * 90 || col > COLS + m.w * 90) continue;
    ms.push([m, z, col]);
  }
  ms.sort((m, n) => n[1] - m[1]);
  for (const [m, z, col] of ms) {
    const sf = surface(m.x, m.y, act, grid);
    const base = Math.max(sf.ground, seaLevel(act));
    const baseRow = horizon + ((eye - base) * S) / z;
    drawMark(p, v, m, col, baseRow, z, bandOf(z, dView), haze, night);
  }
  return p;
}

// ------------------------------------------------------------------ drawing the landmarks

type Put = (x: number, y: number, ch: string, fg: number, bg?: number) => void;

function drawMark(p: Pano, v: Vista, m: Mark, cx: number, base: number, z: number, k: number, haze: { far: number; near: number }, night: boolean): void {
  const hz = p.hz;
  let keep = false; // lights and fire show through any distance
  const put: Put = (x, y, ch, fg, bg) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || x >= COLS || y < 3 || y >= hz + NEAR) return;
    const i = y * COLS + x;
    if (p.depth[i] < z) return;
    p.depth[i] = z;
    p.g[i] = glyphIndex(k >= 2 && ch !== ' ' && !keep ? ' ' : ch);
    p.fg[i] = k >= 3 && !keep ? haze.far : fg;
    if (bg !== undefined) p.bg[i] = k >= 3 && !keep ? haze.far : k >= 2 && !keep ? haze.near : bg;
  };
  const glow: Put = (x, y, ch, fg, bg) => {
    keep = k < 3 || night;
    put(x, y, ch, fg, bg);
    keep = false;
  };
  const rows = Math.min(m.pull === 0 ? 30 : 22, (m.h * S) / z); // its height on screen
  const cols = (m.w * HALF) / z / TAN_HALF; // its width on screen
  const top = base - rows;
  const rect = (x0: number, y0: number, w: number, hh: number, bg: number, ch = ' ', fg = INK.ink): void => {
    for (let y = Math.round(y0); y < Math.round(y0 + hh); y++) for (let x = Math.round(x0); x < Math.round(x0 + w); x++) put(x, y, ch, fg, bg);
  };
  const dark = night ? INK.ink : INK.slate;
  const mid = night ? INK.panel : INK.dust;
  const small = rows < 2.5;
  switch (m.kind) {
    case 'clock': {
      // The Clock Tower: a tall shaft, its face stopped at the hour the lamps went out.
      const w = Math.max(1, cols * 0.5);
      rect(cx - w / 2, top, w, rows + 1, dark);
      put(cx, top - 1, '^', mid);
      if (!small) {
        const fy = top + rows * 0.2;
        if (w >= 3) for (let c = -1; c <= 1; c++) put(cx + c, fy, c ? '-' : '+', INK.bone, INK.ink);
        else put(cx, fy, 'o', INK.bone, INK.ink);
      }
      break;
    }
    case 'court': {
      // The Court of Names: two towers and the nave between, the rose window lilac.
      const tw = Math.max(1, cols * 0.18);
      rect(cx - cols / 2, top, tw, rows + 1, dark);
      rect(cx + cols / 2 - tw, top, tw, rows + 1, dark);
      rect(cx - cols / 2 + tw, top + rows * 0.45, cols - tw * 2, rows * 0.55 + 1, dark);
      put(cx - cols / 2 + tw / 2, top - 1, '^', mid);
      put(cx + cols / 2 - tw / 2, top - 1, '^', mid);
      if (!small) glow(cx, top + rows * 0.62, '*', night ? INK.lilac : INK.plum, INK.ink);
      break;
    }
    case 'hall':
      rect(cx - cols / 2, top, cols, rows + 1, dark);
      for (let c = 0; c < cols; c++) put(cx - cols / 2 + c, top - 1, c < cols / 2 ? '/' : '\\', mid);
      if (night && !small) {
        glow(cx, top + rows * 0.6, ':', INK.gold, INK.brass);
        p.lamps.push(Math.round(top + rows * 0.6) * COLS + Math.round(cx));
      }
      break;
    case 'tollhouse': {
      const hh = rows * 0.55;
      rect(cx - cols / 2, top, cols, hh, dark);
      for (let c = 0; c < cols; c++) put(cx - cols / 2 + c, top - 1, c < cols / 2 ? '/' : '\\', mid);
      for (let y = top + hh; y <= base; y++) {
        put(cx - cols / 2 + 1, y, '|', INK.brass);
        put(cx + cols / 2 - 2, y, '|', INK.brass);
      }
      if (night) glow(cx, top + hh / 2, ':', INK.gold, INK.brass);
      break;
    }
    case 'watchtower': {
      const w = Math.max(1, cols * 0.6);
      rect(cx - w / 2, top, w, rows + 1, dark);
      put(cx, top - 1, '^', mid);
      if (night) p.fires.push([Math.round(cx), Math.round(top - 1), Math.max(1, Math.min(4, cols))]);
      break;
    }
    case 'kiln': {
      // The Great Kiln: a dome of fired brick on its hill, a mouth of fire, smoke going downwind.
      const half = cols / 2;
      for (let r = 0; r <= rows; r++) {
        const q = 1 - r / Math.max(1, rows);
        const w = half * Math.sqrt(Math.max(0, 1 - q * q));
        for (let c = -w; c <= w; c++) put(cx + c, base - rows + r, ' ', INK.ember, (Math.round(c) + r) % 3 ? INK.plum : INK.rose);
      }
      (night ? glow : put)(cx, base - 1, '*', INK.gold, INK.ember);
      p.smoke.push([Math.round(cx), Math.round(base - rows - 1), Math.max(1, Math.min(6, cols / 3))]);
      if (night || v.light === 'dawn') p.fires.push([Math.round(cx), Math.round(base - 1), Math.max(1, Math.min(5, cols / 3))]);
      break;
    }
    case 'everbell': {
      // The Ever-Bell on the crown, in its frame: you can see it from half the world.
      const w = Math.max(3, cols);
      for (let y = top; y <= base; y++) {
        put(cx - w / 2, y, '|', INK.brass, dark);
        put(cx + w / 2, y, '|', INK.brass, dark);
      }
      for (let c = -w / 2; c <= w / 2; c++) put(cx + c, top, '=', INK.brass, dark);
      const bh = Math.max(1, rows * 0.55);
      for (let r = 0; r < bh; r++) {
        const bw = (w * 0.2 + (w * 0.25 * r) / bh) / 1;
        for (let c = -bw; c <= bw; c++) glow(cx + c, top + 1 + r, ' ', INK.gold, Math.abs(c) > bw - 1 ? INK.ember : INK.brass);
      }
      break;
    }
    case 'motherpane': {
      // The Mother Pane: one tree of glass far bigger than the rest.
      for (let r = 0; r < rows * 0.75; r++) {
        const w = (cols / 2) * (r / Math.max(1, rows * 0.75));
        for (let c = -w; c <= w; c++) {
          const ch = Math.abs(c - -w) < 1 ? '/' : Math.abs(c - w) < 1 ? '\\' : ' ';
          put(cx + c, top + r, ch, INK.paper, (Math.round(c) + r) % 3 ? INK.lilac : INK.frost);
        }
      }
      for (let y = top + rows * 0.75; y <= base; y++) put(cx, y, '|', INK.lilac, INK.plum);
      p.blades.push([Math.round(cx), Math.round(top + rows * 0.35), -Math.max(1, Math.min(8, cols / 2))]);
      break;
    }
    case 'stacks': {
      // The Stacks of Quire: a long hall under a glass roof, census pages pasted on its walls.
      rect(cx - cols / 2, top + rows * 0.3, cols, rows * 0.7 + 1, night ? INK.panel : INK.slate);
      for (let c = 0; c < cols; c++) {
        const k2 = (c % Math.max(3, cols / 4)) / Math.max(3, cols / 4);
        put(cx - cols / 2 + c, top + rows * 0.3 - Math.sin(k2 * Math.PI) * rows * 0.3, '_', INK.frost);
      }
      break;
    }
    case 'pump': {
      for (let y = top; y <= base; y++) put(cx, y, '|', INK.brass);
      p.blades.push([Math.round(cx), Math.round(top), Math.max(1, Math.min(6, rows / 2))]);
      break;
    }
    case 'choir': {
      // The Drowned Choir, risen: two towers out of the sea, the rose window burning between them.
      const body = night ? INK.slate : INK.dust;
      const tw = Math.max(1, cols * 0.16);
      rect(cx - cols / 2, top, tw, rows + 1, body);
      rect(cx + cols / 2 - tw, top, tw, rows + 1, body);
      rect(cx - cols / 2 + tw, top + rows * 0.4, cols - tw * 2, rows * 0.6 + 1, body);
      for (let c = 0; c < cols - tw * 2; c++) put(cx - cols / 2 + tw + c, top + rows * 0.4 - 1, '^', INK.lilac);
      put(cx - cols / 2 + tw / 2, top - 1, '^', INK.lilac);
      put(cx + cols / 2 - tw / 2, top - 1, '^', INK.lilac);
      for (let y = top; y <= base; y += 2) {
        put(cx - cols / 2 + tw / 2, y, ':', INK.lilac, body);
        put(cx + cols / 2 - tw / 2, y, ':', INK.lilac, body);
      }
      const rr = Math.max(1, rows * 0.16);
      for (let r = -rr; r <= rr; r++) for (let c = -rr * 1.7; c <= rr * 1.7; c++) if ((c / 1.7) ** 2 + r * r <= rr * rr) glow(cx + c, top + rows * 0.66 + r, (Math.round(c) + Math.round(r)) % 2 ? '*' : 'o', INK.paper, (c / 1.7) ** 2 + r * r > rr * rr * 0.5 ? INK.plum : INK.lilac);
      break;
    }
    case 'still': {
      for (let i = 0; i < 4; i++) {
        const x = cx - cols / 2 + (i * cols) / 4;
        rect(x, base - rows, Math.max(1, cols / 6), rows + 1, INK.bone);
        put(x + cols / 12, base - rows - 1, '^', INK.rose);
      }
      break;
    }
    case 'shoal':
      for (let c = -cols / 2; c <= cols / 2; c++) put(cx + c, base - Math.round(Math.sin(((c + cols / 2) / cols) * Math.PI) * rows), '_', INK.dust, INK.slate);
      break;
    case 'spireWreck':
      // Where the Clock Tower stood: its top, leaning out of the water.
      for (let r = 0; r < rows + 1; r++) put(cx + r * 0.3, base - r, r === Math.ceil(rows) ? '^' : '/', INK.dust, dark);
      break;
    case 'bell': {
      const w = Math.max(1, cols);
      rect(cx - w / 2, top, w, rows + 1, dark);
      put(cx, top - 1, rows > 3 ? 'A' : '^', INK.brass);
      if (rows > 4) put(cx, top + 1, 'o', night ? INK.gold : INK.brass);
      break;
    }
    case 'shard':
      put(cx, base - Math.max(1, rows), '/', INK.brass, dark);
      for (let y = base - rows + 1; y < base; y++) put(cx, y, ' ', INK.brass, dark);
      break;
    case 'stones': {
      const n = 3 + (m.seed % 3);
      for (let i = 0; i < n; i++) {
        const x = cx - cols / 2 + (i + 0.5) * (cols / n);
        const hh = rows * (0.7 + ((m.seed >> i) % 4) * 0.12);
        rect(x, base - hh, Math.max(1, cols / (n * 2.5)), hh + 1, night ? INK.slate : INK.dust);
      }
      break;
    }
    case 'chimney':
      rect(cx, top, Math.max(1, cols), rows + 1, night ? INK.slate : INK.dust);
      p.smoke.push([Math.round(cx), Math.round(top - 1), 1]);
      break;
    case 'spire':
      rect(cx - Math.max(1, cols) / 2, top + rows * 0.3, Math.max(1, cols), rows * 0.7 + 1, dark);
      for (let r = 0; r < rows * 0.3; r++) put(cx, top + r, r === 0 ? '|' : '^', mid, dark);
      break;
    case 'church':
      rect(cx - Math.max(1, cols) / 2, top + rows * 0.35, Math.max(1, cols), rows * 0.65 + 1, dark);
      put(cx, top + rows * 0.35 - 1, '^', mid);
      put(cx, top + rows * 0.35 - 2, '+', mid);
      if (night && rows > 3) glow(cx, top + rows * 0.7, ':', INK.gold, INK.brass);
      p.smoke.push([Math.round(cx + cols), Math.round(top + rows * 0.5), 1]);
      break;
    case 'post': {
      // A lamp post: iron pole, a lamp head, lit or dark.
      // Thin iron, however close: one stroke, two when it is right beside you.
      const w = cols > 3 ? 2 : 1;
      for (let y = Math.round(top + 1); y <= base; y++) for (let c = 0; c < w; c++) put(cx + c - w / 2, y, '|', c ? INK.slate : INK.brass);
      const lit = night && m.seed % 3 !== 0 && v.act < 3;
      if (rows > 4) {
        put(cx - 1, top, '_', INK.brass);
        put(cx + 1, top, '_', INK.brass);
      }
      (lit ? glow : put)(cx, top, 'o', lit ? INK.gold : INK.slate, lit && rows > 8 ? INK.brass : undefined);
      if (lit) p.lamps.push(Math.round(top) * COLS + Math.round(cx));
      break;
    }
    case 'bollard':
      for (let y = Math.round(top); y <= base; y++) put(cx, y, y === Math.round(top) ? 'n' : '|', INK.dust, rows > 3 ? INK.slate : undefined);
      break;
    case 'stone': {
      const w = Math.max(1, Math.round(cols));
      for (let y = Math.round(top); y <= base; y++) for (let c = 0; c < w; c++) put(cx + c - w / 2, y, y === Math.round(top) ? (c === Math.floor(w / 2) ? 'n' : ' ') : hsh(c, y, m.seed) > 0.85 ? ',' : ' ', INK.sage, night ? INK.slate : INK.dust);
      break;
    }
    case 'gtree': {
      // A glass tree: a crown of facets on a lilac stem.
      const crown = rows * 0.7;
      for (let r = 0; r < crown; r++) {
        const w = (cols / 2) * (r / Math.max(1, crown));
        for (let c = -w; c <= w; c++) {
          const edgeL = c - -w < 1;
          const edgeR = w - c < 1;
          const g = Math.sin(v.light === 'day' ? m.seed + r + c : m.seed * 0.1 + r * 0.7 + c) > 0.85;
          put(cx + c, top + r, edgeL ? '/' : edgeR ? '\\' : g ? '*' : ' ', g ? INK.paper : INK.frost, (Math.round(c) + r) % 2 ? INK.lilac : INK.frost);
        }
      }
      for (let y = Math.round(top + crown); y <= base; y++) put(cx, y, '|', INK.lilac);
      break;
    }
    case 'spike':
      for (let r = 0; r <= rows; r++) {
        const w = (cols / 2) * (r / Math.max(1, rows));
        for (let c = -w; c <= w; c++) put(cx + c, top + r, ' ', INK.frost, r < rows * 0.3 ? INK.frost : INK.lilac);
      }
      break;
    case 'cone':
      for (let r = 0; r <= rows; r++) {
        const w = (cols / 2) * (r / Math.max(1, rows));
        for (let c = -w; c <= w; c++) put(cx + c, top + r, c - -w < 1 ? '/' : w - c < 1 ? '\\' : ' ', INK.bone, INK.paper);
      }
      break;
    case 'tank':
      rect(cx - cols / 2, top, cols, rows + 1, INK.teal);
      for (let c = 0; c < cols; c++) put(cx - cols / 2 + c, top, '_', INK.frost);
      if (rows > 3) put(cx, top + rows / 2, 'o', INK.bone);
      break;
    case 'reeds':
      for (let c = -cols / 2; c <= cols / 2; c += 1) {
        const hh = rows * (0.6 + hsh(Math.round(c), m.seed, 3) * 0.4);
        for (let y = Math.round(base - hh); y <= base; y++) put(cx + c, y, hsh(Math.round(c), y, m.seed) > 0.5 ? '|' : '/', night ? INK.teal : INK.sage);
      }
      break;
    case 'stilt': {
      // A stilt house: a hut on legs.
      const hut = rows * 0.45;
      rect(cx - cols / 2, top, cols, hut, night ? INK.panel : INK.dust);
      for (let c = 0; c < cols; c++) put(cx - cols / 2 + c, top - 1, c < cols / 2 ? '/' : '\\', INK.brass);
      for (let y = Math.round(top + hut); y <= base; y++) {
        put(cx - cols / 2 + 1, y, '|', INK.brass);
        put(cx + cols / 2 - 2, y, '|', INK.brass);
      }
      if (night && rows > 6) glow(cx, top + hut / 2, ':', INK.gold, INK.brass);
      break;
    }
    case 'fence':
      put(cx, top, '+', INK.brass);
      for (let y = Math.round(top) + 1; y <= base; y++) put(cx, y, '|', INK.brass);
      break;
    case 'tree': {
      // A round tree on a trunk.
      const crown = rows * 0.65;
      const rr = Math.max(1, crown / 2);
      for (let r = -rr; r <= rr; r++) for (let c = -cols / 2; c <= cols / 2; c++) if ((c / (cols / 2)) ** 2 + (r / rr) ** 2 <= 1) put(cx + c, top + rr + r, hsh(Math.round(c), Math.round(r), m.seed) > 0.7 ? '&' : ' ', INK.teal, night ? INK.panel : (Math.round(c + r) % 3 ? INK.teal : INK.sage));
      for (let y = Math.round(top + crown); y <= base; y++) put(cx, y, '|', INK.brass, rows > 10 ? INK.plum : undefined);
      break;
    }
    case 'cottage': {
      const wall = rows * 0.55;
      rect(cx - cols / 2, top + rows - wall, cols, wall + 1, night ? INK.panel : INK.bone);
      for (let r = 0; r < rows - wall; r++) {
        const w = (cols / 2) * (r / Math.max(1, rows - wall)) + 1;
        for (let c = -w; c <= w; c++) put(cx + c, top + r, c - -w < 1 ? '/' : w - c < 1 ? '\\' : '_', INK.brass, INK.plum);
      }
      if (night) glow(cx - cols / 4, top + rows - wall / 2, ':', INK.gold, INK.brass);
      else put(cx - cols / 4, top + rows - wall / 2, ' ', INK.ink, INK.slate);
      break;
    }
    case 'rock':
      for (let c = -cols / 2; c <= cols / 2; c++) {
        const hh = Math.round(Math.sqrt(Math.max(0, 1 - (c / (cols / 2)) ** 2)) * rows);
        for (let r = 0; r <= hh; r++) put(cx + c, base - r, r === hh ? '_' : ' ', INK.sage, night ? INK.slate : INK.dust);
      }
      break;
    case 'barrow':
      for (let c = -cols / 2; c <= cols / 2; c++) {
        const hh = Math.round(Math.sqrt(Math.max(0, 1 - (c / (cols / 2)) ** 2)) * rows);
        for (let r = 0; r <= hh; r++) put(cx + c, base - r, r === hh ? '"' : ' ', INK.rose, INK.plum);
      }
      break;
  }
}

// ------------------------------------------------------------------ each frame

/** The view from this cell, built the first time it is needed and kept; null indoors. */
export function viewFor(v: Vista, hz: number): Pano | null {
  if (!hasView(v.cell)) return null;
  const facing = facingFor(v);
  const key = `${v.cell.x},${v.cell.y},${v.act},${v.light},${Math.round(v.outside.fog * 5)},${Math.round(v.outside.rain * 3)},${facing},${hz}`;
  let p = panos.find((q) => q.key === key);
  if (!p) {
    p = build(v, hz);
    panos.unshift(p);
    if (panos.length > 6) panos.pop();
  }
  return p;
}

function blit(s: Screen, p: Pano, from: number, to: number): void {
  for (let i = from; i < to; i++) {
    if (p.bg[i] === 255 && p.g[i] === 0) continue;
    if (p.bg[i] !== 255) s.bg[i] = p.bg[i];
    s.g[i] = p.g[i];
    s.fg[i] = p.fg[i];
  }
}

/** The land lying flat ahead, laid over the top rows of the ground, after the ground is drawn. */
export function drawViewNear(s: Screen, p: Pano, v: Vista, t: number): void {
  blit(s, p, COLS * p.hz, COLS * (p.hz + NEAR));
  for (let k = 0; k < p.glints.length; k++) {
    const i = p.glints[k];
    if (i < COLS * p.hz) continue;
    if (Math.sin(t * 1.3 + k * 2.7) > 0.7) {
      s.g[i] = glyphIndex('~');
      s.fg[i] = v.light === 'day' ? INK.frost : INK.teal;
    }
  }
}

/** Lay the view down, with its moving parts: glints, windows, smoke, fires, blades, blooms. */
export function drawView(s: Screen, p: Pano, v: Vista, t: number): void {
  const hz = p.hz;
  blit(s, p, COLS * 3, COLS * hz);
  // Water catching the light.
  for (let k = 0; k < p.glints.length; k++) {
    const i = p.glints[k];
    if (i >= COLS * hz) continue;
    if (Math.sin(t * 1.3 + k * 2.7) > 0.82) {
      s.g[i] = glyphIndex('~');
      s.fg[i] = v.light === 'day' ? INK.frost : v.cell.region === 'inksea' || p.bg[i] === INK.ink ? INK.slate : INK.teal;
    }
  }
  // Windows, now and then going out and coming back.
  for (let k = 0; k < p.lamps.length; k++) {
    const i = p.lamps[k];
    // (Not one with something nearer standing in front of it, or the post would go red for the window.)
    if (Math.sin(t * 0.7 + k * 5.1) < -0.97 && p.fg[i] === INK.gold) s.fg[i] = INK.ember;
    if (written.on && k % 3 === 0) light.add(i % COLS, Math.floor(i / COLS), 4, 0.25);
  }
  const wind = weather.wind || 0.1;
  // Smoke and steam, going the way the wind goes.
  for (const [x, y, size] of p.smoke) {
    for (let i = 0; i < 4 + size * 2; i++) {
      const age = (t * (0.9 + size * 0.15) + i * 0.7) % (3 + size * 1.5);
      const py = y - age * (1.4 + size * 0.3) * (1 - Math.min(0.7, Math.abs(wind) * 0.6));
      const px = x + age * wind * (3 + size) + Math.sin(t + i) * 0.6;
      const ch = age < 1 ? 'o' : age < 2.5 ? '~' : '.';
      if (py >= 3 && py < hz) s.set(Math.round(px), Math.round(py), ch, v.light === 'day' ? INK.slate : INK.dust);
    }
  }
  for (const [x, y, size] of p.fires) {
    for (let i = 0; i < size + 1; i++) {
      const px = x + Math.round(Math.sin(t * 9 + i * 2) * size * 0.4);
      const py = y - Math.floor(((t * 6 + i * 1.7) % 2) * Math.min(2, size));
      if (py >= 3 && py < hz) s.set(px, py, i % 2 ? '*' : '^', i % 3 ? INK.ember : INK.gold);
    }
    if (written.on) light.add(x, y, 6 + size * 4, 0.7, 0.1 * Math.sin(t * 8));
  }
  // The wind-pump turns; the Mother Pane's facets wink.
  for (const [x, y, size] of p.blades) {
    if (size > 0) {
      for (let k = 0; k < 4; k++) {
        const a = t * 2 + (k * Math.PI) / 2;
        for (let r = 1; r <= size; r++) {
          const px = Math.round(x + Math.cos(a) * r * 1.7);
          const py = Math.round(y + Math.sin(a) * r);
          if (py >= 3 && py < hz) s.set(px, py, '*', INK.bone);
        }
      }
    } else {
      const sz = -size;
      for (let k = 0; k < 3; k++) {
        const px = Math.round(x + Math.sin(t * 0.9 + k * 2.1) * sz * 0.6);
        const py = Math.round(y + Math.cos(t * 0.7 + k * 1.3) * sz * 0.4);
        if (py >= 3 && py < hz && Math.sin(t * 2.3 + k) > 0.3) s.set(px, py, '*', INK.paper);
      }
    }
  }
  // At the Sea's Edge: blooms of light lifting off the wall of the world.
  if (p.blooms) {
    const [a, b] = p.blooms;
    for (let i = 0; i < Math.min(30, (b - a) / 2); i++) {
      const x = a + Math.floor(hsh(i, 3, 7) * (b - a + 1));
      const y = Math.round(hz - 2 - ((t * (1.5 + hsh(i, 4, 7) * 2) + hsh(i, 5, 7) * 20) % (hz - 6)));
      if (y >= 3) s.set(x, y, '*', [INK.paper, INK.gold, INK.bone, INK.lilac][i % 4]);
    }
  }
  // Over the Ink Sea: loose letters, the Leviathan's back, rising and going under.
  if (p.ink) {
    const [a, b] = p.ink;
    for (let k = 0; k < (b - a) * 0.8; k++) {
      const x = a + k * 1.2;
      const y = p.horizon - 2 - Math.sin(k * 0.12 + t * 0.4) * 4;
      if (y < p.horizon && y >= 3 && x < COLS) s.set(Math.round(x), Math.round(y), toScript('abcdefghijklmnopqrstuvwxyz'[k % 26]), k % 7 ? INK.slate : INK.rose);
    }
  }
}

/** Where the sun or moon stands, as a column on screen, or null if it is behind you. */
export function skyColumn(v: Vista, azimuth: number): number | null {
  let d = azimuth - FACINGS[facingFor(v)] - TURN;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  if (Math.abs(d) > 42) return null;
  return Math.round(HALF + (HALF * Math.tan(rad(d))) / TAN_HALF);
}

/** How much of the warm end of the sky is in front of you at dawn or dusk, 0 to 1. */
export function warmth(v: Vista, azimuth: number): number {
  let d = Math.abs(azimuth - FACINGS[facingFor(v)] - TURN) % 360;
  if (d > 180) d = 360 - d;
  return Math.max(0, Math.cos(rad(d)) * 0.5 + 0.5);
}
