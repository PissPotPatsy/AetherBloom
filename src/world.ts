import { PRESETS, WeatherSet } from './weather';

/**
 * The whole world on one grid: the Lethe-Vell runs west to east from Vell, on its delta, to the sea
 * where the world's names began. Every cell has a region, a terrain, maybe a landmark, its own
 * climate, and what it becomes after the Flood (Act III on): low ground goes under, high ground
 * becomes islands. Battles are fought on the cell the party is standing in, and the battle's
 * background is built from that cell (see backdrops.ts), so no two places look alike.
 */

export const WORLD_W = 64;
export const WORLD_H = 36;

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
  | 'hamlet'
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
  hall: { x: 2, y: 18, name: "The Lamplighters' Hall", region: 'vell', terrain: 'street' },
  row: { x: 4, y: 16, name: "Lampwrights' Row", region: 'vell', terrain: 'street' },
  market: { x: 6, y: 22, name: 'The Oil Market', region: 'vell', terrain: 'canal' },
  steps: { x: 9, y: 21, name: 'The Ferry Steps', region: 'vell', terrain: 'quay' },
  court: { x: 10, y: 16, name: 'The Court of Names', region: 'vell', terrain: 'cathedral' },
  clock: { x: 6, y: 14, name: 'The Clock Tower', region: 'vell', terrain: 'tower' },
  bridge: { x: 4, y: 21, name: "The Lamplighters' Bridge", region: 'vell', terrain: 'canal' },
  tollhouse: { x: 16, y: 19, name: 'The Tollhouse', region: 'reedways', terrain: 'stilts' },
  reedways: { x: 16, y: 16, name: 'The Reedways', region: 'reedways', terrain: 'stilts' },
  kilnhold: { x: 22, y: 8, name: 'The Kilnhold', region: 'downs', terrain: 'stones' },
  greatkiln: { x: 24, y: 4, name: 'The Great Kiln', region: 'downs', terrain: 'kiln' },
  watchtower: { x: 27, y: 8, name: 'The Watchtower', region: 'downs', terrain: 'moor' },
  cinder: { x: 20, y: 4, name: "Cinder's Camp", region: 'downs', terrain: 'moor' },
  // The Old Places (oldplaces.ts), off the road.
  parish: { x: 24, y: 16, name: 'The Blank Parish', region: 'wilds', terrain: 'stones' },
  ring: { x: 26, y: 5, name: 'The Scattering Ring', region: 'downs', terrain: 'stones' },
  brinehouses: { x: 26, y: 26, name: 'The Brine-Houses', region: 'saltmere', terrain: 'brine' },
  saltmere: { x: 28, y: 28, name: 'Saltmere', region: 'saltmere', terrain: 'saltpan' },
  motherpane: { x: 34, y: 6, name: 'The Mother Pane', region: 'orchard', terrain: 'orchard' },
  orchard: { x: 32, y: 8, name: 'The Glass Orchard', region: 'orchard', terrain: 'orchard' },
  quire: { x: 40, y: 22, name: 'Quire', region: 'quire', terrain: 'glasscanal' },
  stacks: { x: 42, y: 19, name: 'The Stacks', region: 'quire', terrain: 'stacks' },
  lanternroom: { x: 40, y: 19, name: 'The Lantern Room', region: 'quire', terrain: 'stacks' },
  bellwold: { x: 46, y: 9, name: 'The Bellwold', region: 'bellwold', terrain: 'belltower' },
  everbell: { x: 48, y: 6, name: 'The Ever-Bell', region: 'bellwold', terrain: 'belltower' },
  choir: { x: 58, y: 18, name: 'The Drowned Choir', region: 'mouth', terrain: 'cathedral' },
  still: { x: 36, y: 30, name: 'The Still', region: 'still', terrain: 'island' },
  inksea: { x: 60, y: 27, name: 'The Ink Sea', region: 'inksea', terrain: 'inksea' },
  edge: { x: 62, y: 18, name: "The Sea's Edge", region: 'edge', terrain: 'edge' },
};

/** The hamlets of the river country between the regions, each a few cells of cottages. */
export const HAMLETS: Array<{ x: number; y: number; name: string; r: number }> = [
  { x: 21.5, y: 14.5, name: 'Wickham Lees', r: 1.4 },
  { x: 30.5, y: 14.0, name: 'Rushford', r: 1.3 },
  { x: 35.5, y: 24.5, name: 'Mill Hythe', r: 1.4 },
  { x: 50.5, y: 17.0, name: 'Thornbury', r: 1.5 },
  { x: 37.0, y: 13.5, name: 'Candle End', r: 1.2 },
  { x: 45.0, y: 26.5, name: 'Heron Bend', r: 1.3 },
  { x: 14.5, y: 28.5, name: 'Ferrow Green', r: 1.3 },
  { x: 54.5, y: 28.0, name: 'Gull Hythe', r: 1.2 },
  { x: 9.5, y: 5.5, name: 'Ashby Rood', r: 1.4 },
  { x: 6.5, y: 31.5, name: 'Low Sedge', r: 1.3 },
];

/** Where Act I's fights are. */
export const ENCOUNTER_PLACE: Record<string, string> = { ferry: 'steps', row: 'row', oil: 'market', court: 'court', wake: 'row', clock: 'clock', downs: 'kilnhold', old: 'parish', salt: 'saltmere', glass: 'orchard', quire: 'quire', bell: 'bellwold' };

function hash(x: number, y: number, z = 0): number {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise, for land that rolls instead of speckling. */
export function vnoise2(x: number, y: number, z = 0): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, z);
  const b = hash(x0 + 1, y0, z);
  const c = hash(x0, y0 + 1, z);
  const d = hash(x0 + 1, y0 + 1, z);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

const fbm = (x: number, y: number, z: number): number => vnoise2(x, y, z) * 0.6 + vnoise2(x * 2.1, y * 2.1, z + 1) * 0.3 + vnoise2(x * 4.3, y * 4.3, z + 2) * 0.1;

/** The river's middle line at column x (in cells, continuous): it bends, and widens toward the sea. */
export function riverC(x: number): number {
  const u = x / 2;
  return 2 * (9 + Math.sin(u * 0.33 + 0.6) * 1.6 + Math.sin(u * 0.11) * 0.8) + 0.5;
}

/** How far either side of its middle the river reaches, in cells. */
export const riverHalf = (x: number): number => 0.72 + (x / WORLD_W) * 0.9;

const onRiverAt = (x: number, y: number): boolean => Math.abs(y + 0.5 - riverC(x + 0.5)) < riverHalf(x);

const inBox = (x: number, y: number, x0: number, x1: number, y0: number, y1: number): boolean => x >= x0 && x <= x1 && y >= y0 && y <= y1;

function regionAt(x0: number, y0: number): Region {
  // Borders are not straight: each cell is judged from a point pushed about by a slow noise.
  const x = x0 + (vnoise2(x0 * 0.3, y0 * 0.3, 21) - 0.5) * 5;
  const y = y0 + (vnoise2(x0 * 0.3, y0 * 0.3, 22) - 0.5) * 5;
  if (x0 >= 62) return 'edge';
  if (x0 >= 60 && y0 >= 22) return 'inksea';
  if (x0 >= 59) return 'sea';
  if (x >= 62) return 'edge';
  if (x >= 60 && y >= 22) return 'inksea';
  if (x >= 58) return 'sea';
  if (x >= 54.5) return 'mouth';
  if (Math.hypot(x0 + 0.5 - 36.5, (y0 + 0.5 - 30.5) * 1.2) < 1.6) return 'still';
  if (inBox(x, y, 0, 13, 10, 27)) return 'vell';
  if (inBox(x, y, 14, 19, 12, 25)) return 'reedways';
  if (inBox(x, y, 18, 29, 0, 11)) return 'downs';
  if (inBox(x, y, 22, 32, 23, 35)) return 'saltmere';
  if (inBox(x, y, 30, 39, 0, 11)) return 'orchard';
  if (inBox(x, y, 38, 45, 15, 25)) return 'quire';
  if (inBox(x, y, 43, 55, 0, 13) || inBox(x, y, 46, 53, 29, 35)) return 'bellwold';
  return 'wilds';
}

/** Rises in the land: the downs, the Bellwold's two hill-countries, the orchard's slope, the Still. */
const BUMPS: Array<[number, number, number, number]> = [
  [24, 6, 9, 0.24],
  [24.5, 4.5, 2.2, 0.2],
  [49, 6, 10, 0.34],
  [48.5, 6.5, 2.6, 0.22],
  [50, 32, 6, 0.3],
  [34, 6, 7, 0.12],
  [34.5, 6.5, 2, 0.1],
  [36.5, 30.5, 1.8, 0.5],
  [26.5, 26.5, 2, 0.22],
  [16.5, 19.5, 1.2, 0.12],
  [27.5, 8.5, 1.5, 0.12],
];

/** The height of the land at any point (in cells, continuous): this is what the far views are cut from. */
export function landHeight(x: number, y: number): number {
  const d = Math.abs(y - riverC(x));
  let h = Math.min(1, Math.max(0, d - riverHalf(x)) / 13) * 0.42 + fbm(x * 0.16, y * 0.16, 7) * 0.16;
  for (const [cx, cy, r, a] of BUMPS) {
    const q = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r);
    if (q < 4) h += a * Math.exp(-q * 1.2);
  }
  // The land runs down to the sea in the east.
  if (x > 52) h *= Math.max(0, 1 - (x - 52) / 7);
  return Math.max(0, Math.min(1, h));
}

const NAMES: Record<Region, string[]> = {
  vell: ['Wick Lane', 'Brass Court', 'Chandlers’ Walk', 'Shade Alley', 'Oriel Steps', 'Ferrow Yard', 'Tallow Street', 'the Narrows', 'Lantern Close', 'the Quay Wall', 'Soot Row', 'the Gutters'],
  reedways: ['Reed Flats', 'the Moorings', 'Stilt Row', 'the Eel Weir', 'the Fare Channel'],
  downs: ['the High Moor', 'Ashfield', 'the Cinder Path', 'Stone Ring', 'Barrow Hill', 'the Long Down', 'Ember Combe'],
  saltmere: ['the White Pans', 'Brine Lane', 'the Crystal Beds', 'Salt Road', 'the Drying Racks', 'the Bitterns'],
  orchard: ['the Violet Rows', 'Prism Grove', 'Graft Walk', 'the Old Panes', 'the Clear Slope'],
  quire: ['Ledger Canal', 'the Glass Arcade', 'Census Street', 'the Ink Locks', 'the Index'],
  bellwold: ['Toll Hill', 'the Ringers’ Walk', 'Clapper Lane', 'the Steeples', 'Wax-Ear Town', 'Hush Combe'],
  wilds: ['the Water Meadows', 'Ferry Wood', 'the Long Fields', 'Heron Reach', 'Thorn Hedge', 'the Old Coppice', 'Willow Holt', 'the Barley Strips'],
  mouth: ['the Delta Sands', 'the Bar', 'Gull Spit', 'the Last Shingle'],
  sea: ['the Grey Water', 'the Open Sea'],
  still: ['the Still'],
  inksea: ['the Ink Sea'],
  edge: ["the Sea's Edge"],
};

/** The roads, as lines through the cells: the River Road along the north bank, and its branches. */
const ROADS: Array<{ name: string; pts: Array<[number, number]> }> = [
  { name: 'the River Road', pts: Array.from({ length: 12 }, (_, i) => [13 + i * 4, riverC(13 + i * 4) - 3.6] as [number, number]) },
  { name: 'the Cinder Path', pts: [[22.5, 15], [22.5, 11], [22.5, 8.5], [21, 5]] },
  { name: 'the Salt Road', pts: [[25, riverC(25) - 3.6], [25.5, 21], [26.5, 26]] },
  { name: 'the Ringers’ Road', pts: [[45, riverC(45) - 3.6], [46.5, 13], [46.5, 9.5]] },
  { name: 'the Orchard Lane', pts: [[33, riverC(33) - 3.6], [32.5, 9]] },
];

function roadAt(x: number, y: number): string | null {
  const px = x + 0.5;
  const py = y + 0.5;
  for (const r of ROADS) {
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const [ax, ay] = r.pts[i];
      const [bx, by] = r.pts[i + 1];
      const vx = bx - ax;
      const vy = by - ay;
      const k = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
      if (Math.hypot(px - ax - vx * k, py - ay - vy * k) < 0.62) return r.name;
    }
  }
  return null;
}

function hamletAt(x: number, y: number): (typeof HAMLETS)[number] | null {
  for (const hm of HAMLETS) if (Math.hypot(x + 0.5 - hm.x, (y + 0.5 - hm.y) * 1.2) < hm.r) return hm;
  return null;
}

/** Terrain comes in patches, not speckle: judged on a coarse noise. */
const patch = (x: number, y: number, z: number): number => vnoise2(x * 0.45, y * 0.45, z);

function terrainAt(x: number, y: number, r: Region): Terrain {
  const onRiver = onRiverAt(x, y);
  const nearRiver = Math.abs(y + 0.5 - riverC(x + 0.5)) - riverHalf(x);
  const p = patch(x, y, 3);
  switch (r) {
    case 'vell':
      if (onRiver) return hash(x, y, 3) > 0.45 ? 'canal' : 'quay';
      return p > 0.72 ? 'canal' : 'street';
    case 'reedways':
      if (onRiver) return 'stilts';
      return nearRiver < 2.5 ? (p > 0.5 ? 'marsh' : 'stilts') : p > 0.35 ? 'marsh' : 'fields';
    case 'downs':
      return p > 0.7 ? 'stones' : 'moor';
    case 'saltmere':
      return p > 0.68 ? 'brine' : 'saltpan';
    case 'orchard':
      return 'orchard';
    case 'quire':
      return onRiver ? 'glasscanal' : p > 0.45 ? 'stacks' : 'glasscanal';
    case 'bellwold':
      return p > 0.55 ? 'belltower' : 'hill';
    case 'mouth':
      return onRiver ? 'river' : 'shore';
    case 'sea':
      return 'sea';
    case 'still':
      return 'island';
    case 'inksea':
      return 'inksea';
    case 'edge':
      return 'edge';
    default:
      if (onRiver) return 'river';
      if (hamletAt(x, y)) return 'hamlet';
      if (roadAt(x, y)) return 'road';
      if (nearRiver < 1.6) return p > 0.6 ? 'marsh' : 'fields';
      return fbm(x * 0.22, y * 0.22, 9) > 0.56 ? 'woods' : 'fields';
  }
}

function nameAt(x: number, y: number, region: Region, terrain: Terrain): string {
  if (terrain === 'hamlet') return hamletAt(x, y)!.name;
  if (terrain === 'road' || (region !== 'vell' && region !== 'quire' && roadAt(x, y))) return roadAt(x, y) ?? 'the Road';
  if (terrain === 'river') return 'the Lethe-Vell';
  // Neighbours share a name: names are given over patches of about four cells by three.
  const names = NAMES[region];
  return names[Math.floor(hash(Math.floor(x / 4), Math.floor(y / 3), 11 + region.length) * names.length)];
}

const cache = new Map<number, Cell>();

/** A cell as it stands in a given act: from Act III the Flood has taken everything low. */
export function cellAt(x: number, y: number, act = 1): Cell {
  x = Math.max(0, Math.min(WORLD_W - 1, Math.floor(x)));
  y = Math.max(0, Math.min(WORLD_H - 1, Math.floor(y)));
  const key = (act >= 3 ? WORLD_W * WORLD_H : 0) + y * WORLD_W + x;
  const hit = cache.get(key);
  if (hit) return hit;
  const place = Object.entries(PLACES).find(([, p]) => p.x === x && p.y === y);
  let region: Region = place?.[1].region ?? regionAt(x, y);
  let terrain: Terrain = place?.[1].terrain ?? terrainAt(x, y, region);
  const height = landHeight(x + 0.5, y + 0.5);
  let name = place?.[1].name ?? nameAt(x, y, region, terrain);
  let landmark = place?.[0];
  if (act >= 3) {
    // After the Flood: the sea of islands.
    if (place?.[0] === 'everbell') {
      terrain = 'island';
      name = 'The Shoal';
      landmark = 'shoal';
    } else if (place?.[0] === 'tollhouse') {
      terrain = 'island';
      name = 'The Tollhouse, on its stilts';
    } else if (place?.[0] === 'brinehouses' || place?.[0] === 'saltmere') {
      terrain = 'island';
      name = 'Saltmere Island';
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
      terrain = height > 0.6 ? 'island' : height > 0.45 ? 'shallows' : 'sea';
      if (terrain === 'sea') name = 'The Unwritten Sea';
      else if (terrain === 'shallows' && hamletAt(x, y)) name = `Drowned ${hamletAt(x, y)!.name}`;
    }
    if (region === 'mouth' || region === 'sea') region = 'sea';
  }
  const cell: Cell = { x, y, region, terrain, name, landmark, height, seed: Math.floor(hash(x, y, 5) * 1e9) };
  cache.set(key, cell);
  return cell;
}

/** Story places that are fought indoors. */
export const INDOORS = ['hall', 'tollhouse', 'lanternroom', 'clock', 'court', 'choir', 'stacks'];
/** Under a roof. (Where the Flood has come over it there is no roof: the fight is out on the water.) */
export const indoorsAt = (cell: Cell): boolean => !!cell.landmark && INDOORS.includes(cell.landmark) && cell.terrain !== 'shallows';

/**
 * The climate of a cell: the weather it tends to have. The story sets the weather of the world, and
 * where you are shapes it: the same storm is mist on the Ferry Steps and a gale on the moor.
 */
export function climateOf(cell: Cell, story: StoryWeather): WeatherSet {
  const base = PRESETS[story];
  // Indoors: the weather is on the windows, not on you. (Under the sea there is no indoors: over it, the Quiet is out in the rain.)
  if (indoorsAt(cell)) return { wind: 0, rain: 0, fog: 0, storm: false };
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
