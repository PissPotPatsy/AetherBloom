import { PRESETS, WeatherSet } from './weather';

/**
 * The whole world on one grid: the Lethe-Vell runs west to east from Vell, on its delta, to the sea
 * where the world's names began. Every cell has a region, a terrain, maybe a landmark, its own
 * climate, and what it becomes after the Flood (Act III on): low ground goes under, high ground
 * becomes islands. Battles are fought on the cell the party is standing in, and the battle's
 * background is built from that cell (see backdrops.ts), so no two places look alike.
 */

export const WORLD_W = 32;
export const WORLD_H = 18;

export type Region =
  | 'vell'
  | 'reedways'
  | 'downs'
  | 'saltmere'
  | 'orchard'
  | 'quire'
  | 'bellwold'
  | 'wilds'
  | 'mouth'
  | 'sea'
  | 'still'
  | 'inksea'
  | 'edge';

export type Terrain =
  | 'street'
  | 'quay'
  | 'canal'
  | 'cathedral'
  | 'tower'
  | 'river'
  | 'marsh'
  | 'stilts'
  | 'moor'
  | 'stones'
  | 'kiln'
  | 'saltpan'
  | 'brine'
  | 'orchard'
  | 'glasscanal'
  | 'stacks'
  | 'hill'
  | 'belltower'
  | 'fields'
  | 'woods'
  | 'road'
  | 'shore'
  | 'sea'
  | 'shallows'
  | 'island'
  | 'reef'
  | 'inksea'
  | 'edge';

export interface Cell {
  x: number;
  y: number;
  region: Region;
  terrain: Terrain;
  /** The place's name as the party would say it. */
  name: string;
  /** A story place, with its own set dressing. */
  landmark?: string;
  /** How high the ground is, 0 (river bed) to 1 (the Bellwold's crown). The Flood takes everything under 0.55. */
  height: number;
  /** A number only this cell has, for laying out its backdrop. */
  seed: number;
}

/** The story's places, where they are. */
export const PLACES: Record<string, { x: number; y: number; name: string; region: Region; terrain: Terrain }> = {
  hall: { x: 1, y: 9, name: "The Lamplighters' Hall", region: 'vell', terrain: 'street' },
  row: { x: 2, y: 8, name: "Lampwrights' Row", region: 'vell', terrain: 'street' },
  market: { x: 3, y: 10, name: 'The Oil Market', region: 'vell', terrain: 'canal' },
  steps: { x: 4, y: 9, name: 'The Ferry Steps', region: 'vell', terrain: 'quay' },
  court: { x: 5, y: 8, name: 'The Court of Names', region: 'vell', terrain: 'cathedral' },
  clock: { x: 3, y: 7, name: 'The Clock Tower', region: 'vell', terrain: 'tower' },
  bridge: { x: 2, y: 10, name: "The Lamplighters' Bridge", region: 'vell', terrain: 'canal' },
  tollhouse: { x: 8, y: 9, name: 'The Tollhouse', region: 'reedways', terrain: 'stilts' },
  reedways: { x: 8, y: 8, name: 'The Reedways', region: 'reedways', terrain: 'stilts' },
  kilnhold: { x: 11, y: 4, name: 'The Kilnhold', region: 'downs', terrain: 'stones' },
  greatkiln: { x: 12, y: 2, name: 'The Great Kiln', region: 'downs', terrain: 'kiln' },
  watchtower: { x: 13, y: 4, name: 'The Watchtower', region: 'downs', terrain: 'moor' },
  cinder: { x: 10, y: 2, name: "Cinder's Camp", region: 'downs', terrain: 'moor' },
  brinehouses: { x: 13, y: 13, name: 'The Brine-Houses', region: 'saltmere', terrain: 'brine' },
  saltmere: { x: 14, y: 14, name: 'Saltmere', region: 'saltmere', terrain: 'saltpan' },
  motherpane: { x: 17, y: 3, name: 'The Mother Pane', region: 'orchard', terrain: 'orchard' },
  orchard: { x: 16, y: 4, name: 'The Glass Orchard', region: 'orchard', terrain: 'orchard' },
  quire: { x: 20, y: 9, name: 'Quire', region: 'quire', terrain: 'glasscanal' },
  stacks: { x: 21, y: 8, name: 'The Stacks', region: 'quire', terrain: 'stacks' },
  lanternroom: { x: 20, y: 8, name: 'The Lantern Room', region: 'quire', terrain: 'stacks' },
  bellwold: { x: 23, y: 4, name: 'The Bellwold', region: 'bellwold', terrain: 'belltower' },
  everbell: { x: 24, y: 3, name: 'The Ever-Bell', region: 'bellwold', terrain: 'belltower' },
  choir: { x: 29, y: 9, name: 'The Drowned Choir', region: 'mouth', terrain: 'cathedral' },
  still: { x: 18, y: 15, name: 'The Still', region: 'still', terrain: 'island' },
  inksea: { x: 30, y: 13, name: 'The Ink Sea', region: 'inksea', terrain: 'inksea' },
  edge: { x: 31, y: 9, name: "The Sea's Edge", region: 'edge', terrain: 'edge' },
};

/** Where Act I's fights are. */
export const ENCOUNTER_PLACE: Record<string, string> = { ferry: 'steps', oil: 'market', court: 'court' };

function hash(x: number, y: number, z = 0): number {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The river's middle row at column x: it bends, and widens toward the sea. */
export function riverY(x: number): number {
  return 9 + Math.round(Math.sin(x * 0.33 + 0.6) * 1.6 + Math.sin(x * 0.11) * 0.8);
}

const inBox = (x: number, y: number, x0: number, x1: number, y0: number, y1: number): boolean => x >= x0 && x <= x1 && y >= y0 && y <= y1;

function regionAt(x0: number, y0: number): Region {
  // Borders are not straight: each cell is judged from a point nudged a little off its own.
  const x = x0 + Math.round((hash(x0, y0, 21) - 0.5) * 2.2);
  const y = y0 + Math.round((hash(x0, y0, 22) - 0.5) * 2.2);
  if (x0 >= 31) return 'edge';
  if (x0 >= 30 && y0 >= 11) return 'inksea';
  if (x0 >= 29) return 'sea';
  if (x >= 31) return 'edge';
  if (x >= 30 && y >= 11) return 'inksea';
  if (x >= 29) return 'sea';
  if (x >= 27) return 'mouth';
  if (inBox(x, y, 0, 6, 5, 13)) return 'vell';
  if (inBox(x, y, 7, 9, 6, 12)) return 'reedways';
  if (inBox(x, y, 9, 14, 0, 6)) return 'downs';
  if (inBox(x, y, 11, 16, 11, 17)) return 'saltmere';
  if (inBox(x, y, 15, 19, 0, 6)) return 'orchard';
  if (inBox(x, y, 19, 22, 6, 12)) return 'quire';
  if (inBox(x, y, 22, 27, 0, 7) || inBox(x, y, 22, 26, 12, 16)) return 'bellwold';
  return 'wilds';
}

function heightAt(x: number, y: number, r: Region): number {
  const d = Math.abs(y - riverY(x));
  const base = Math.min(1, d / 7) * 0.5 + hash(x, y, 7) * 0.12;
  const rise: Partial<Record<Region, number>> = { downs: 0.25, bellwold: 0.35, orchard: 0.12, saltmere: 0.02, still: 0.4 };
  let h = base + (rise[r] ?? 0);
  if (x === 24 && y === 3) h = 1; // the Bellwold's crown: the Shoal after the Flood
  if (x === 12 && (y === 2 || y === 3)) h = 0.8; // the Kiln's hill
  if (x === 13 && y === 13) h = 0.62; // Saltmere's brine-houses stand on a rise
  if (x === 8 && y === 9) h = 0.6; // the Tollhouse on its tall stilts
  if (x === 18 && y === 15) h = 0.7; // the Still
  if (x >= 29) h = 0;
  return Math.max(0, Math.min(1, h));
}

const NAMES: Record<Region, string[]> = {
  vell: ['Wick Lane', 'Brass Court', 'Chandlers’ Walk', 'Shade Alley', 'Oriel Steps', 'Ferrow Yard', 'Tallow Street', 'the Narrows', 'Lantern Close', 'the Quay Wall'],
  reedways: ['Reed Flats', 'the Moorings', 'Stilt Row', 'the Eel Weir'],
  downs: ['the High Moor', 'Ashfield', 'the Cinder Path', 'Stone Ring', 'Barrow Hill', 'the Long Down'],
  saltmere: ['the White Pans', 'Brine Lane', 'the Crystal Beds', 'Salt Road', 'the Drying Racks'],
  orchard: ['the Violet Rows', 'Prism Grove', 'Graft Walk', 'the Old Panes'],
  quire: ['Ledger Canal', 'the Glass Arcade', 'Census Street', 'the Ink Locks'],
  bellwold: ['Toll Hill', 'the Ringers’ Walk', 'Clapper Lane', 'the Steeples', 'Wax-Ear Town'],
  wilds: ['the River Road', 'the Water Meadows', 'Ferry Wood', 'the Long Fields', 'Heron Bend', 'the Towpath', 'Thorn Hedge', 'the Old Bridge'],
  mouth: ['the Delta Sands', 'the Bar', 'Gull Spit'],
  sea: ['the Grey Water', 'the Open Sea'],
  still: ['the Still'],
  inksea: ['the Ink Sea'],
  edge: ["the Sea's Edge"],
};

function terrainAt(x: number, y: number, r: Region): Terrain {
  const ry = riverY(x);
  const onRiver = y === ry || (x > 18 && y === ry + 1);
  const h = hash(x, y, 3);
  switch (r) {
    case 'vell':
      if (onRiver) return h > 0.5 ? 'canal' : 'quay';
      return h > 0.75 ? 'canal' : 'street';
    case 'reedways':
      return onRiver ? 'stilts' : h > 0.5 ? 'marsh' : 'stilts';
    case 'downs':
      return h > 0.8 ? 'stones' : 'moor';
    case 'saltmere':
      return h > 0.7 ? 'brine' : 'saltpan';
    case 'orchard':
      return 'orchard';
    case 'quire':
      return onRiver ? 'glasscanal' : h > 0.6 ? 'stacks' : 'glasscanal';
    case 'bellwold':
      return h > 0.45 ? 'belltower' : 'hill';
    case 'mouth':
      return onRiver ? 'river' : 'shore';
    case 'sea':
      return 'sea';
    case 'inksea':
      return 'inksea';
    case 'edge':
      return 'edge';
    default:
      if (onRiver) return 'river';
      if (Math.abs(y - ry) === 1) return h > 0.5 ? 'road' : 'fields';
      return h > 0.6 ? 'woods' : h > 0.25 ? 'fields' : 'road';
  }
}

const cache = new Map<string, Cell>();

/** A cell as it stands in a given act: from Act III the Flood has taken everything low. */
export function cellAt(x: number, y: number, act = 1): Cell {
  x = Math.max(0, Math.min(WORLD_W - 1, x));
  y = Math.max(0, Math.min(WORLD_H - 1, y));
  const key = `${x},${y},${act >= 3 ? 'f' : 'd'}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const place = Object.entries(PLACES).find(([, p]) => p.x === x && p.y === y);
  let region: Region = place?.[1].region ?? regionAt(x, y);
  let terrain: Terrain = place?.[1].terrain ?? terrainAt(x, y, region);
  const height = heightAt(x, y, region);
  const names = NAMES[region];
  let name = place?.[1].name ?? names[Math.floor(hash(x, y, 11) * names.length)];
  let landmark = place?.[0];
  if (act >= 3) {
    // After the Flood: the sea of islands.
    if (place?.[0] === 'everbell') {
      terrain = 'island';
      name = 'The Shoal';
      landmark = 'shoal';
    } else if (place?.[0] === 'greatkiln' || place?.[0] === 'kilnhold') {
      terrain = 'island';
      name = 'The Kiln Island';
    } else if (place?.[0] === 'quire' || place?.[0] === 'stacks' || place?.[0] === 'lanternroom') {
      terrain = 'shallows';
      name = 'The Drowned Registry';
    } else if (region === 'orchard') {
      terrain = 'reef';
      name = place?.[0] === 'motherpane' ? 'The Mother Pane' : 'The Glass Reef';
    } else if (region === 'bellwold' && terrain === 'belltower') {
      terrain = height > 0.55 ? 'island' : 'shallows';
      name = 'The Bell Shards';
      landmark = landmark ?? 'shards';
    } else if (region === 'vell') {
      terrain = 'shallows';
      name = 'Drowned Vell';
    } else if (region !== 'still' && region !== 'inksea' && region !== 'edge' && terrain !== 'cathedral') {
      terrain = height > 0.6 ? 'island' : height > 0.4 ? 'shallows' : 'sea';
      if (terrain === 'sea') name = 'The Unwritten Sea';
    }
    if (region === 'mouth' || region === 'sea') region = 'sea';
  }
  const cell: Cell = { x, y, region, terrain, name, landmark, height, seed: Math.floor(hash(x, y, 5) * 1e9) };
  cache.set(key, cell);
  return cell;
}

/**
 * The climate of a cell: the weather it tends to have. The story sets the weather of the world, and
 * where you are shapes it: the same storm is mist on the Ferry Steps and a gale on the moor.
 */
export function climateOf(cell: Cell, story: StoryWeather): WeatherSet {
  const base = PRESETS[story];
  // Indoors: the weather is on the windows, not on you.
  if (cell.landmark && ['hall', 'tollhouse', 'lanternroom', 'clock', 'court', 'choir', 'stacks'].includes(cell.landmark)) return { wind: 0, rain: 0, fog: 0, storm: false };
  const local = { ...base };
  switch (cell.terrain) {
    case 'quay':
    case 'river':
    case 'canal':
    case 'stilts':
    case 'marsh':
    case 'glasscanal':
      local.fog = Math.min(1, base.fog + 0.2);
      break;
    case 'moor':
    case 'stones':
    case 'hill':
    case 'belltower':
    case 'shore':
    case 'island':
      local.wind = Math.sign(base.wind || 1) * Math.min(1, Math.abs(base.wind) + 0.3);
      break;
    case 'cathedral':
    case 'stacks':
      // Indoors: the weather is on the windows, not on you.
      return { wind: 0, rain: 0, fog: 0, storm: false };
  }
  if (cell.region === 'inksea' || cell.region === 'edge') return { wind: 0.4, rain: 0, fog: 0.1 };
  return local;
}

/** The weather the story is having: in Act I it rains all night over the drowning city. */
export type StoryWeather = keyof typeof PRESETS;

/**
 * Where the party is in the story right now: the act, the time of day and the weather the story is
 * having. Every fight is fought in this weather and this light, on the cell it happens in.
 */
export const world: { act: number; light: 'night' | 'dusk' | 'dawn' | 'day'; story: StoryWeather; at: { x: number; y: number } } = {
  act: 1,
  light: 'night',
  story: 'rain',
  at: { x: PLACES.steps.x, y: PLACES.steps.y },
};
